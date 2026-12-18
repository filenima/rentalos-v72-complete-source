import { NextRequest, NextResponse } from "next/server";
import { getTenant, auditLog } from "@/lib/auth";
import { db } from "@/lib/db";
import { getZarinpalMerchant, getPaymentSettings } from "@/lib/system-settings";
// FIX(PAY-6): تأیید پرداخت باید به همان محیطی برود که پرداخت در آن ساخته شده (سندباکس/تولیدی)
import { zarinpalUrls } from "@/lib/zarinpal";
// FIX(9-a): پلن/قیمت مؤثر — ویرایش‌های سوپرادمین در تسویه اعمال می‌شود
import { getEffectivePlan, getEffectiveLicenseDefaults, type PlanId } from "@/lib/plans";
// v32 — فیکس باگ بررسی مبلغ در verify: پشتیبانی ردیف‌های تخفیف‌دار
// (کد تخفیف + تخفیف خودکار) + ثبت استفادهٔ کد پس از صدور لایسنس
import {
 verifyAmountCheck,
 recordCouponRedemption,
 type StoredDiscountInfo,
} from "@/lib/coupons";
import { createUserSession } from "@/lib/session";
import { nextDocumentNumber } from "@/lib/document-sequence";

export const runtime = "nodejs";

// POST /api/integrations/payment/verify — تأیید پرداخت از طریق API واقعی زرین‌پال
// body: { authority, status?, planId?, amount? }
// - authority: کد بازگشتی از زرین‌پال (الزامی)
// - status: "OK" یا "NOK" — اگر NOK باشد، کاربر لغو کرده
// - planId/amount: اختیاری — اگر ارسال شوند اولویت دارند؛ در غیر این‌صورت از Integration.lookup می‌خوانیم
export async function POST(req: NextRequest) {
 try {
 const tenant = await getTenant(req);
 if (!tenant) {
 return NextResponse.json(
 { success: false, error: "تنانت یافت نشد" },
 { status: 401 }
 );
 }

 const body = await req.json().catch(() => ({}));
 const { authority, status } = body as {
 authority?: string;
 status?: string;
 };

 if (!authority) {
 return NextResponse.json(
 { success: false, error: "کد authority الزامی است" },
 { status: 400 }
 );
 }

 // جستجوی رکورد پرداخت ذخیره‌شده در Integration برای بازیابی metadata
 // FIX(SECURITY-C1): نوع SUBSCRIPTION هم جستجو می‌شود تا اشتراک‌ها تسویه شوند
 const integrationRecord = await db.integration.findFirst({
 where: {
 tenantId: tenant.id,
 type: { in: ["PAYMENT", "SUBSCRIPTION"] },
 config: { contains: authority },
 },
 orderBy: { createdAt: "desc" },
 });

 // FIX(SECURITY-C1 — بحرانی): رکورد ذخیره‌شده منبع یگانه حقیقت است.
 // قبلاً planId/amount از body قابل بازنویسی بود → هرکسی با پرداخت ۱۰هزار تومانی
 // می‌توانست لایسنس enterprise یک‌ساله صادر کند. اکنون:
 // ۱) بدون رکورد Integration → فعال‌سازی لایسنس مطلقاً ممنوع
 // ۲) planId فقط از رکورد ذخیره‌شده خوانده می‌شود
 // ۳) amount فقط از رکورد ذخیره‌شده (بدون بازنویسی body)
 if (!integrationRecord) {
 return NextResponse.json(
 {
 success: false,
 error:
 "تراکنش یافت نشد — فعال‌سازی پلن فقط از طریق رکورد پرداخت معتبر انجام می‌شود",
 },
 { status: 404 }
 );
 }

 let storedAmountRial = 0;
 let storedAmountToman = 0;
 let storedPlanId: string | null = null;
 let storedDescription = "";
 let storedPeriod: "monthly" | "yearly" = "yearly";
 let storedDiscount: StoredDiscountInfo = {};
 let storedCouponCode: string | null = null;
 let storedCouponDiscountToman = 0;
 let storedPaymentId: string | null = null;
 let storedEmail: string | null = null;
 // v36 (Task 4): فلو اقساط — تسویهٔ قسط به‌جای صدور مستقیم لایسنس
 let cfgFlow: string | null = null;
 let cfgInstallmentId: string | null = null;
 let cfgInstallmentIds: string[] | null = null;
 try {
 const cfg = JSON.parse(integrationRecord.config) as {
 amountRial?: number;
 amountToman?: number;
 planId?: string | null;
 description?: string;
 period?: "monthly" | "yearly";
 paymentId?: string | null;
 email?: string | null;
 flow?: string | null;
 installmentId?: string | null;
 installmentIds?: string[] | null;
 } & StoredDiscountInfo;
 storedAmountRial = cfg.amountRial?? 0;
 storedAmountToman = cfg.amountToman?? 0;
 storedPlanId = cfg.planId?? null;
 storedDescription = cfg.description?? "";
 storedPeriod = cfg.period?? "yearly";
 storedDiscount = {
 baseAmountToman: cfg.baseAmountToman ?? null,
 autoDiscountToman: cfg.autoDiscountToman ?? null,
 couponCode: cfg.couponCode ?? null,
 couponDiscountToman: cfg.couponDiscountToman ?? null,
 totalDiscountToman: cfg.totalDiscountToman ?? null,
 discountApplied: (cfg.discountApplied as { discountToman?: number } | null) ?? null,
 };
 storedCouponCode = cfg.couponCode ?? null;
 storedCouponDiscountToman = Number(cfg.couponDiscountToman ?? 0) || 0;
 storedPaymentId = cfg.paymentId ?? null;
 storedEmail = cfg.email ?? null;
 cfgFlow = cfg.flow ?? null;
 cfgInstallmentId = cfg.installmentId ?? null;
 cfgInstallmentIds = Array.isArray(cfg.installmentIds) ? cfg.installmentIds : null;
 } catch {
 // ignore JSON parse error
 }

 const planId = storedPlanId || undefined;
 const amountToman = storedAmountToman || 0;
 const amountRial =
 storedAmountRial > 0
? storedAmountRial
: amountToman > 0
? amountToman * 10
: 0;

 // v36 (Task 4): فلوهای اقساطی — تسویهٔ قسط/تسویهٔ زودهنگام
 const isInstallmentFlow = cfgFlow === "installments" &&!!cfgInstallmentId;
 const isPayoffFlow = cfgFlow === "installments-payoff" &&!!cfgInstallmentIds && cfgInstallmentIds.length > 0;

 if (amountRial <= 0) {
 return NextResponse.json(
 {
 success: false,
 error: "مبلغ تراکنش در رکورد پرداخت ذخیره نشده است — با پشتیبانی تماس بگیرید",
 },
 { status: 400 }
 );
 }

 // اگر status از سمت زرین‌پال NOK باشد کاربر لغو کرده
 if (status && status!== "OK" && status!== "SUCCESS") {
 await auditLog({
 tenantId: tenant.id,
 action: "PAYMENT_VERIFY_FAILED",
 entity: "Payment",
 changes: { authority, reason: `USER_STATUS_${status}` },
 req,
 });
 return NextResponse.json({
 success: true,
 verified: false,
 refId: null,
 message: "پرداخت توسط کاربر لغو شد",
 });
 }

 // دریافت کد پذیرنده
 const merchantId = await getZarinpalMerchant();
 if (!merchantId) {
 return NextResponse.json(
 {
 success: false,
 error:
 "درگاه پرداخت در حال حاضر پیکربندی نشده است. لطفاً با مدیر پلتفرم تماس بگیرید.",
 errorCode: "MERCHANT_NOT_CONFIGURED",
 },
 { status: 503 }
 );
 }

 // فراخوانی API تأیید زرین‌پال — FIX(PAY-6): URL از تنظیم سندباکس
 const verifyUrls = zarinpalUrls((await getPaymentSettings()).zarinpal.sandbox === true);
 const verifyRes = await fetch(
 verifyUrls.verify,
 {
 method: "POST",
 headers: {
 "Content-Type": "application/json",
 Accept: "application/json",
 },
 body: JSON.stringify({
 merchant_id: merchantId,
 authority,
 amount: amountRial,
 }),
 }
 );

 const vpData = (await verifyRes.json().catch(() => null)) as {
 data?: {
 code?: number;
 ref_id?: number;
 fee_type?: string;
 card_pan?: string;
 card_hash?: string;
 message?: string;
 };
 errors?: { code?: number; message?: string } | null;
 } | null;

 // code 100 = تأیید موفق، code 101 = قبلاً تأیید شده
 const code = vpData?.data?.code;
 const verified = code === 100 || code === 101;
 const refId = verified
? String(vpData?.data?.ref_id?? `IR${Date.now()}`)
: null;

 if (!verified) {
 const errCode = vpData?.errors?.code?? verifyRes.status;
 const errMsg =
 vpData?.errors?.message || vpData?.data?.message || `HTTP ${verifyRes.status}`;
 console.error("Zarinpal verify failed:", errCode, errMsg);

 await auditLog({
 tenantId: tenant.id,
 action: "PAYMENT_VERIFY_FAILED",
 entity: "Payment",
 changes: { authority, code, errCode, errMsg },
 req,
 });

 // به‌روزرسانی رکورد Integration به ERROR
 if (integrationRecord) {
 try {
 await db.integration.update({
 where: { id: integrationRecord.id },
 data: { status: "ERROR" },
 });
 } catch {
 // ignore
 }
 }

 return NextResponse.json({
 success: true,
 verified: false,
 refId: null,
 message: `تأیید پرداخت ناموفق بود (${errCode}). در صورت کسر مبلغ، حداکثر پس از ۷۲ ساعت بازمی‌گردد.`,
 });
 }

 // ============ فعال‌سازی لایسنس برای پلن خریداری‌شده (تسویه خودکار) ============
 // IDEMPOTENT (۲۱-e): اگر رکورد Integration قبلاً CONNECTED شده باشد، یعنی این
 // تراکنش قبلاً تسویه شده (callback دوباره آمده) — دوباره اعمال نمی‌شود تا
 // لایسنس تکراری ساخته نشود و مبلغی دوبار ثبت نشود.
 let licenseKey: string | null = null;
 let activatedPlanId: string | null = null;

 const alreadySettled =
 integrationRecord?.status === "CONNECTED" ||
 integrationRecord?.status === "ACTIVE"? true: false;

 // FIX(B8 — اتمیک‌سازی POST): قبلاً تسویه POST فقط status را می‌خواند و بعد
 // بی‌گارد لایسنس می‌ساخت — دو callback هم‌زمان هر دو لایسنس می‌ساختند.
 // حالا با claim اتمیک (updateMany گارد status) فقط یکی صاحب تسویه می‌شود.
 // ترتیب مهم است: برای فلو استاندارد claim بعد از priceCheck انجام می‌شود
 // تا خطای مبلغ، رکورد را «تسویه‌شده» علامت نزند و retry ممکن بماند؛
 // برای فلوهای اقساطی مبلغ با خود رکورد DB در settle تطبیق می‌شود.
 let claimed = true;
 if (
!alreadySettled &&
 (isInstallmentFlow || isPayoffFlow) &&
 integrationRecord
 ) {
 const claim = await db.integration.updateMany({
 where: {
 id: integrationRecord.id,
 status: { not: integrationRecord.type === "SUBSCRIPTION"? "ACTIVE": "CONNECTED" },
 },
 data: {
 status: integrationRecord.type === "SUBSCRIPTION"? "ACTIVE": "CONNECTED",
 },
 });
 claimed = claim.count > 0;
 }

 // ============ v36 (Task 4): فلو اقساط — تسویهٔ قسط از طریق API ============
 // مبلغ از رکورد ذخیره‌شده (DB) خوانده شده و داخل settleInstallmentOnVerify
 // با مبلغ خود قسط تطبیق داده می‌شود؛ صدور لایسنس در قسط ۱، تکمیل پلن در
 // قسط آخر، و ACTIVE شدن لایسنس معلق خودکار انجام می‌شود.
 let installmentMessage: string | null = null;
 if ((isInstallmentFlow || isPayoffFlow) &&!alreadySettled && claimed) {
 const { settleInstallmentOnVerify, settlePayoffOnVerify } = await import(
 "@/lib/installments"
 );
 if (isPayoffFlow) {
 const res = await settlePayoffOnVerify({
 installmentIds: cfgInstallmentIds!,
 tenantId: tenant.id,
 refId,
 expectedTotalToman: amountToman,
 });
 installmentMessage = res.message;
 if (res.settled && res.licenseKey) licenseKey = res.licenseKey;
 } else {
 const res = await settleInstallmentOnVerify({
 installmentId: cfgInstallmentId!,
 tenantId: tenant.id,
 refId,
 amountToman,
 });
 installmentMessage = res.message;
 if (res.settled && res.licenseKey) licenseKey = res.licenseKey;
 }
 }

 if (planId &&!alreadySettled &&!isInstallmentFlow &&!isPayoffFlow) {
 const plan = await getEffectivePlan(planId as PlanId);
 if (plan) {
 // FIX(v32 — باگ بحرانی): تطبیق مبلغ پرداختی با قیمت پلن — ردیف‌های
 // تخفیف‌دار (کد تخفیف / تخفیف خودکار) قبلاً با تطبیقِ سخت‌گیرانهٔ «قیمت
 // کامل» شکست می‌خوردند و لایسنس هیچ‌وقت صادر نمی‌شد. حالا:
 // ۱) ردیف تخفیف‌دار → اعتبارسنجی در برابر «مبلغ ذخیره‌شدهٔ خود رکورد»
 //    با کنترل‌های سلامت (۰ < مبلغ ≤ قیمت کامل × ۱٫۰۰۱ و base−تخفیف≈مبلغ)
 // ۲) ردیف legacy بدون تخفیف → همان تطبیق سخت‌گیرانهٔ قیمت کامل (قبل‌تر)
 const priceCheck = verifyAmountCheck({
 amountRial,
 period: storedPeriod,
 fullPriceToman: plan.priceToman,
 stored: storedDiscount,
 });
 if (!priceCheck.ok) {
 await auditLog({
 tenantId: tenant.id,
 action: "PAYMENT_VERIFY_AMOUNT_MISMATCH",
 entity: "Payment",
 changes: {
 authority,
 planId: plan.id,
 amountRial,
 expected: priceCheck.expectedRial,
 mode: priceCheck.mode,
 reason: priceCheck.reasonFa,
 },
 req,
 });
 return NextResponse.json(
 {
 success: false,
 verified: false,
 error:
 "مبلغ پرداخت با جزئیات تخفیف ثبت‌شده مطابقت ندارد — لایسنس صادر نشد. با پشتیبانی تماس بگیرید.",
 },
 { status: 400 }
 );
 }
 activatedPlanId = plan.id;
 // FIX(B8 ادامه): claim اتمیک بعد از priceCheck و قبل از تراکنش —
 // فقط یکی از callbackهای هم‌زمان صاحب صدور لایسنس می‌شود
 if (integrationRecord) {
 const claim = await db.integration.updateMany({
 where: {
 id: integrationRecord.id,
 status: { not: integrationRecord.type === "SUBSCRIPTION"? "ACTIVE": "CONNECTED" },
 },
 data: {
 status: integrationRecord.type === "SUBSCRIPTION"? "ACTIVE": "CONNECTED",
 },
 });
 if (claim.count === 0) {
 // دیگری هم‌زمان تسویه کرد — این اجرا فقط گزارش می‌دهد
 return NextResponse.json({
 success: true,
 verified,
 refId,
 planId,
 licenseKey: null,
 message: "این تراکنش هم‌زمان از مسیر دیگری تسویه شد",
 });
 }
 }
 const { generateLicenseKey, hashLicenseKey } = await import(
 "@/lib/license-security"
 );
 // FIX(v18-لایسنس): سهمیه‌ها و features ماشینی از منبع واحد plans.ts —
 // قبلاً maxInvoices:-1 هاردکد و features = متن فارسی (با توکن‌های بقیه سیستم ناسازگار) بود.
 const defaults = await getEffectiveLicenseDefaults(plan.id);
 licenseKey = generateLicenseKey();
 const endDate = new Date();
 // FIX(A2-1): دوره اشتراک از رکورد ذخیره‌شده — ماهانه = ۱ ماه، سالانه = ۱ سال
 if (storedPeriod === "monthly") {
 endDate.setMonth(endDate.getMonth() + 1);
 } else {
 endDate.setFullYear(endDate.getFullYear() + 1);
 }

 // v35.3 (پیشنهاد ۲): قیمت قفل‌شدهٔ مالک — مبلغ پرداختی نرمال‌شده به معادل سالانه
 // (پرداخت ماهانه X → قفل سالانه X×۱۲؛ پرداخت سالانه → همان عدد)
 const storedLockBaseToman =
 storedPeriod === "monthly"? storedAmountToman * 12: storedAmountToman;

 // تسویه اتمیک: ساخت لایسنس + فعال‌سازی tenant در یک تراکنش —
 // اگر هر کدام شکست بخورد هیچ‌کدام اعمال نمی‌شود
 await db.$transaction(async (tx) => {
 await tx.license.create({
 data: {
 key: licenseKey!,
 keyHash: hashLicenseKey(licenseKey!),
 tenantId: tenant.id,
 plan: plan.id,
 maxUsers: defaults.maxUsers,
 maxInvoices: defaults.maxInvoices,
 maxWarehouses: defaults.maxWarehouses,
 features: JSON.stringify(defaults.features),
 source: "purchase",
 status: "ACTIVE",
 startDate: new Date(),
 endDate,
 // v35.3 (پیشنهاد ۲): قیمت قفل‌شدهٔ مالک — مبلغ پرداختی امروز، قیمت همیشگی تمدید
 amountToman: storedAmountToman > 0? storedAmountToman: null,
 priceLockedAt: storedLockBaseToman > 0? new Date(): null,
 priceLockedToman: storedLockBaseToman > 0? storedLockBaseToman: null,
 },
 });

 // به‌روزرسانی پلن تنانت
 await tx.tenant.update({
 where: { id: tenant.id },
 data: { plan: plan.id },
 });

 // FIX(B11 — v36): خرید موفق → ریست isTrial/trialEndsAt کاربران تریال
 // سازمان — قبلاً بعد از خرید، UI همچنان «حساب تریال» و شمارش معکوس
 // روزهای باقیمانده را نشان می‌داد.
 await tx.user.updateMany({
 where: { tenantId: tenant.id, isTrial: true },
 data: { isTrial: false, trialEndsAt: null },
 });
 });

 // v32: ثبت استفادهٔ موفق کد تخفیف (افزایش usedCount + رکورد
 // CouponRedemption) — non-blocking؛ خطا جریان تسویه را نمی‌شکند
 if (storedCouponCode) {
 await recordCouponRedemption(db, {
 couponCode: storedCouponCode,
 tenantId: tenant.id,
 userEmail: storedEmail,
 amountToman: storedCouponDiscountToman,
 invoiceNumber: storedPaymentId,
 });
 }
 }
 }

 // به‌روزرسانی رکورد Integration برای رکوردهای بدون پلن (مبلغ مستقیم) —
 // با گارد اتمیک تا دو callback هم‌زمان هر دو CONNECTED ننویسند (B8)
 if (integrationRecord &&!planId &&!isInstallmentFlow &&!isPayoffFlow) {
 try {
 await db.integration.updateMany({
 where: {
 id: integrationRecord.id,
 status: { not: "CONNECTED" },
 },
 data: {
 status: integrationRecord.type === "SUBSCRIPTION"? "ACTIVE": "CONNECTED",
 },
 });
 } catch {
 // ignore
 }
 }

 // FIX(Task 3-c — دقت رفرال): کاربرِ «موجود» (تریالی که با کد دعوت آمده)
 // پس از خرید اشتراک هنگامِ ورود‌به‌حساب باید رکورد SIGNED_UP خود را به
 // REWARDED + پاداش ۱م تومانی دعوت‌کننده تبدیل کند — قبلاً فقط فلو
 // register-and-pay (کاربر جدید) پاداش می‌داد و این مسیر گم می‌شد.
 // v36: فلوهای اقساطی رفرال را settleInstallment خودش می‌گیرد.
 if (
 planId &&
!alreadySettled &&
!isInstallmentFlow &&
!isPayoffFlow
 ) {
 try {
 const { rewardReferralsOnPaidConversion } = await import("@/lib/referral-engine");
 await rewardReferralsOnPaidConversion(db, {
 tenantId: tenant.id,
 planId: activatedPlanId || planId,
 });
 } catch (e) {
 console.warn("[referral] paid-conversion reward failed (non-blocking):", e);
 }
 }

 await auditLog({
 tenantId: tenant.id,
 action: alreadySettled? "PAYMENT_VERIFY": "PAYMENT_VERIFY_SUCCESS",
 entity: "Payment",
 changes: {
 authority,
 verified,
 refId,
 planId: activatedPlanId,
 amountRial,
 licenseKey: licenseKey? "REDACTED": null,
 alreadySettled,
 flow: cfgFlow || "checkout",
 installmentSettled: (isInstallmentFlow || isPayoffFlow) &&!!installmentMessage,
 },
 req,
 });

 return NextResponse.json({
 success: true,
 verified,
 refId,
 planId: activatedPlanId,
 licenseKey,
 flow: cfgFlow || "checkout",
 installmentSettled: (isInstallmentFlow || isPayoffFlow) &&!!installmentMessage,
 message: installmentMessage
? installmentMessage
: alreadySettled
? "این تراکنش قبلاً تأیید و تسویه شده است"
: verified
? "پرداخت با موفقیت تأیید شد و لایسنس پلن فعال گردید"
: "تراکنش یافت نشد یا قبلاً تأیید شده",
 });
 } catch (error) {
 console.error("Payment verify error:", error);
 return NextResponse.json(
 { success: false, error: "خطا در تأیید پرداخت" },
 { status: 500 }
 );
 }
}

// GET /api/integrations/payment/verify — هندلر redirect بازگشتی زرین‌پال
// زرین‌پال کاربر را با query string:?Authority=xxx&Status=OK به callback_url برمی‌گرداند
// این هندلر تراکنش را تأیید کرده، لایسنس را فعال می‌کند و یک صفحه HTML نمایش می‌دهد
export async function GET(req: NextRequest) {
 const url = new URL(req.url);
 const authority = url.searchParams.get("Authority");
 const status = url.searchParams.get("Status");

 if (!authority) {
 return new NextResponse(
 renderHtmlPage("خطا", "کد Authority یافت نشد. لطفاً با پشتیبانی تماس بگیرید.", false),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 if (status!== "OK") {
 return new NextResponse(
 renderHtmlPage(
 "پرداخت لغو شد",
 "پرداخت توسط شما لغو شد یا ناموفق بود. در صورت کسر مبلغ، حداکثر پس از ۷۲ ساعت بازمی‌گردد.",
 false
 ),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 // جستجوی رکورد پرداخت ذخیره‌شده در Integration برای بازیابی tenant و metadata
 // FIX(A2-1): اشتراک‌های SUBSCRIPTION هم پیدا و تسویه می‌شوند
 const integrationRecord = await db.integration
.findFirst({
 where: { type: { in: ["PAYMENT", "SUBSCRIPTION"] }, config: { contains: authority } },
 orderBy: { createdAt: "desc" },
 })
.catch(() => null);

 if (!integrationRecord) {
 return new NextResponse(
 renderHtmlPage("تراکنش یافت نشد", "رکوردی برای این Authority یافت نشد.", false),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 let cfg: {
 amountRial?: number;
 amountToman?: number;
 planId?: string | null;
 description?: string;
 flow?: string;
 userId?: string;
 email?: string;
 companyName?: string;
 invoiceId?: string;
 invoiceNumber?: string;
 portalAccessId?: string;
 partyId?: string;
 period?: "monthly" | "yearly";
 referralCode?: string | null;
 paymentId?: string | null;
 // v36 (Task 4): فلو اقساط — قسط/تسویهٔ زودهنگام
 installmentId?: string | null;
 installmentIds?: string[] | null;
 installmentSeq?: number | null;
 // v32 — دادهٔ تخفیف برای فیکس بررسی مبلغ و ثبت استفادهٔ کد
 baseAmountToman?: number | null;
 autoDiscountToman?: number | null;
 couponCode?: string | null;
 couponDiscountToman?: number | null;
 totalDiscountToman?: number | null;
 discountApplied?: { discountToman?: number } | number | null;
 } = {};
 try {
 cfg = JSON.parse(integrationRecord.config) as typeof cfg;
 } catch {
 // ignore
 }

 const amountRial = cfg.amountRial?? 0;
 // v35.3: مبلغ تومانی پرداختی از cfg — برای قفل قیمت مالک
 const cfgAmountToman = cfg.amountToman?? Math.round(amountRial / 10);
 if (amountRial <= 0) {
 return new NextResponse(
 renderHtmlPage("خطا", "مبلغ تراکنش قابل بازیابی نیست.", false),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 // v36 (Task 4): فلوهای اقساطی — تشخیص تسویهٔ قسط / تسویهٔ زودهنگام
 const isInstallmentFlow = cfg.flow === "installments" &&!!cfg.installmentId;
 const isPayoffFlow =
 cfg.flow === "installments-payoff" &&
 Array.isArray(cfg.installmentIds) &&
 (cfg.installmentIds?.length?? 0) > 0;

 const merchantId = await getZarinpalMerchant();
 if (!merchantId) {
 return new NextResponse(
 renderHtmlPage(
 "خطای پیکربندی",
 "درگاه پرداخت در حال حاضر پیکربندی نشده است. لطفاً با مدیر پلتفرم تماس بگیرید.",
 false
 ),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 // فراخوانی API تأیید زرین‌پال — FIX(PAY-6): URL از تنظیم سندباکس
 const verifyUrls2 = zarinpalUrls((await getPaymentSettings()).zarinpal.sandbox === true);
 let verified = false;
 let refId: string | null = null;
 try {
 const verifyRes = await fetch(
 verifyUrls2.verify,
 {
 method: "POST",
 headers: {
 "Content-Type": "application/json",
 Accept: "application/json",
 },
 body: JSON.stringify({
 merchant_id: merchantId,
 authority,
 amount: amountRial,
 }),
 }
 );
 const vpData = (await verifyRes.json().catch(() => null)) as {
 data?: { code?: number; ref_id?: number; message?: string };
 errors?: { code?: number; message?: string } | null;
 } | null;
 const code = vpData?.data?.code;
 verified = code === 100 || code === 101;
 refId = verified
? String(vpData?.data?.ref_id?? `IR${Date.now()}`)
: null;
 } catch (e) {
 console.error("Zarinpal verify GET failed:", e);
 }

 if (!verified) {
 try {
 await db.integration.update({
 where: { id: integrationRecord.id },
 data: { status: "ERROR" },
 });
 } catch {
 // ignore
 }
 return new NextResponse(
 renderHtmlPage(
 "تأیید ناموفق",
 "تأیید پرداخت ناموفق بود. در صورت کسر مبلغ، حداکثر پس از ۷۲ ساعت بازمی‌گردد. در صورت تکرار، با پشتیبانی تماس بگیرید.",
 false
 ),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 // ============ تشخیص فلو ============
 // اگر flow === "register-and-pay" باشد، این پرداخت برای ساخت حساب جدید است
 // و باید کاربر و tenant را فعال کرده و توکن نشست تولید کنیم.
 // v36 (Task 4): خرید اقساطیِ مهمان هم مثل register-and-pay کاربر موقت
 // می‌سازد (cfg.userId) → همان فعال‌سازی + نشست خودکار را می‌گیرد.
 const isRegisterAndPayFlow =
 (cfg.flow === "register-and-pay" ||
 ((cfg.flow === "installments" || cfg.flow === "installments-payoff") &&!!cfg.userId)) &&
!!cfg.userId;

 // IDEMPOTENT (۲۱-e — تسویه خودکار): اگر رکورد Integration قبلاً CONNECTED
 // شده باشد، یعنی callback دوباره رسیده و تسویه قبلاً انجام شده —
 // دوباره اعمال نمی‌شود (لایسنس تکراری/افزایش دوباره paidAmount نداریم).
 // زرین‌پال در این حالت کد 101 (قبلاً تأیید شده) برمی‌گرداند و صفحه موفق نمایش داده می‌شود.
 // FIX(A2-1): رکوردهای SUBSCRIPTION با status ACTIVE هم تسویه‌شده حساب می‌شوند
 const alreadySettled =
 integrationRecord.status === "CONNECTED" ||
 integrationRecord.status === "ACTIVE";

 // ============ v36 (Task 4): فلو اقساط — تسویهٔ قسط ============
 // مبلغ از رکورد ذخیره‌شده (حقیقت واحد) است و در settle با مبلغ خود قسط
 // تطبیق می‌شود. قسط اول → صدور لایسنس کامل + tenant.plan + کوپن + رفرال +
 // ریست isTrial (فیکس B11). قسط آخر → پلن COMPLETED. قسط معوق → لایسنس
 // SUSPENDED دوباره ACTIVE می‌شود. گارد اتمیک داخل settle است.
 let licenseKey: string | null = null;
 let activatedPlanName: string | null = null;
 let installmentMessage: string | null = null;
 if ((isInstallmentFlow || isPayoffFlow) &&!alreadySettled) {
 const { settleInstallmentOnVerify, settlePayoffOnVerify } = await import(
 "@/lib/installments"
 );
 if (isPayoffFlow) {
 const res = await settlePayoffOnVerify({
 installmentIds: cfg.installmentIds!,
 tenantId: integrationRecord.tenantId,
 refId,
 expectedTotalToman: cfgAmountToman,
 });
 installmentMessage = res.message;
 if (res.settled && res.licenseKey) licenseKey = res.licenseKey;
 } else {
 const res = await settleInstallmentOnVerify({
 installmentId: cfg.installmentId!,
 tenantId: integrationRecord.tenantId,
 refId,
 amountToman: cfgAmountToman,
 });
 installmentMessage = res.message;
 if (res.settled && res.licenseKey) licenseKey = res.licenseKey;
 }
 }

 // تسویه خودکار پلن: لایسنس ACTIVE + سهمیه‌ها از getLicenseDefaults +
 // endDate یک‌ساله + پلن tenant — همه در یک تراکنش اتمیک
 // v36: فلوهای اقساطی مسیر خودشان را دارند (settle بالا)
 if (cfg.planId &&!alreadySettled &&!isInstallmentFlow &&!isPayoffFlow) {
 const plan = await getEffectivePlan(cfg.planId);
 if (plan) {
 // FIX(v32 — باگ بحرانی): تطبیق مبلغ با پشتیبانی تخفیف — قبلاً هر خرید
 // تخفیف‌دار با «مبلغ پرداخت با قیمت پلن انتخابی مطابقت ندارد» شکست
 // می‌خورد. ردیف تخفیف‌دار در برابر مبلغ ذخیره‌شدهٔ خودش اعتبارسنجی
 // می‌شود؛ ردیف legacy همان تطبیق سخت‌گیرانهٔ قیمت کامل را می‌گیرد.
 const period = cfg.period?? "yearly";
 const priceCheck = verifyAmountCheck({
 amountRial,
 period,
 fullPriceToman: plan.priceToman,
 stored: {
 baseAmountToman: cfg.baseAmountToman ?? null,
 autoDiscountToman: cfg.autoDiscountToman ?? null,
 couponCode: cfg.couponCode ?? null,
 couponDiscountToman: cfg.couponDiscountToman ?? null,
 totalDiscountToman: cfg.totalDiscountToman ?? null,
 discountApplied: cfg.discountApplied ?? null,
 },
 });
 if (!priceCheck.ok) {
 try {
 await auditLog({
 tenantId: integrationRecord.tenantId,
 action: "PAYMENT_VERIFY_AMOUNT_MISMATCH",
 entity: "Payment",
 changes: {
 authority,
 planId: plan.id,
 amountRial,
 expected: priceCheck.expectedRial,
 mode: priceCheck.mode,
 reason: priceCheck.reasonFa,
 },
 req,
 });
 } catch {
 // audit failure نباید جلوی پاسخ را بگیرد
 }
 return new NextResponse(
 renderHtmlPage(
 "خطای مبلغ",
 "مبلغ پرداخت با قیمت پلن انتخابی مطابقت ندارد. لایسنس صادر نشد — لطفاً با پشتیبانی تماس بگیرید.",
 false
 ),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }
 activatedPlanName = plan.name;
 const { generateLicenseKey, hashLicenseKey } = await import(
 "@/lib/license-security"
 );
 // FIX(v18-لایسنس): سهمیه‌ها و features ماشینی از منبع واحد plans.ts
 const defaults = await getEffectiveLicenseDefaults(plan.id);
 licenseKey = generateLicenseKey();
 const endDate = new Date();
 // FIX(A2-1): دوره اشتراک از رکورد — ماهانه = ۱ ماه، سالانه = ۱ سال
 if (period === "monthly") {
 endDate.setMonth(endDate.getMonth() + 1);
 } else {
 endDate.setFullYear(endDate.getFullYear() + 1);
 }

 // v35.3 (پیشنهاد ۲): قیمت قفل‌شدهٔ مالک — مبلغ پرداختی نرمال‌شده به معادل سالانه
 const cfgLockBaseToman =
 period === "monthly"? cfgAmountToman * 12: cfgAmountToman;

 await db.$transaction(async (tx) => {
 await tx.license.create({
 data: {
 key: licenseKey!,
 keyHash: hashLicenseKey(licenseKey!),
 tenantId: integrationRecord.tenantId,
 plan: plan.id,
 maxUsers: defaults.maxUsers,
 maxInvoices: defaults.maxInvoices,
 maxWarehouses: defaults.maxWarehouses,
 features: JSON.stringify(defaults.features),
 source: "purchase",
 status: "ACTIVE",
 startDate: new Date(),
 endDate,
 // v35.3 (پیشنهاد ۲): قیمت قفل‌شدهٔ مالک — مبلغ پرداختی امروز، قیمت همیشگی تمدید
 amountToman: cfgAmountToman > 0? cfgAmountToman: null,
 priceLockedAt: cfgLockBaseToman > 0? new Date(): null,
 priceLockedToman: cfgLockBaseToman > 0? cfgLockBaseToman: null,
 },
 });

 await tx.tenant.update({
 where: { id: integrationRecord.tenantId },
 data: { plan: plan.id, status: "active" },
 });

 // FIX(B11 — v36): خرید موفق → ریست isTrial/trialEndsAt کاربران تریال سازمان
 await tx.user.updateMany({
 where: { tenantId: integrationRecord.tenantId, isTrial: true },
 data: { isTrial: false, trialEndsAt: null },
 });
 });

 // v32: ثبت استفادهٔ موفق کد تخفیف (افزایش usedCount + رکورد
 // CouponRedemption) — non-blocking؛ خطا جریان تسویه را نمی‌شکند
 if (cfg.couponCode) {
 await recordCouponRedemption(db, {
 couponCode: cfg.couponCode,
 tenantId: integrationRecord.tenantId,
 userEmail: cfg.email || null,
 amountToman: Number(cfg.couponDiscountToman ?? 0) || 0,
 invoiceNumber: cfg.paymentId || null,
 });
 }
 }
 }

 // ============ فلو register-and-pay: فعال‌سازی کاربر + ساخت نشست ============
 let autoLoginToken: string | null = null;
 if (isRegisterAndPayFlow &&!alreadySettled) {
 try {
 // فعال‌سازی کاربر
 const payVerifyIp = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || null;
 await db.user.update({
 where: { id: cfg.userId! },
 data: {
 isActive: true,
 lastLogin: new Date(),
 lastLoginIp: payVerifyIp,
 },
 });

 // رنتال v2 — غنی‌سازی مکان IP در پس‌زمینه (مثل مسیر login)
 if (payVerifyIp) {
  try {
   const { enrichIpGeo } = await import("@/lib/ip-geo");
   enrichIpGeo(payVerifyIp);
  } catch {
   /* غنی‌سازی هرگز پرداخت را نشکند */
  }
 }

 // ساخت نشست (JWT + UserSession)
 const session = await createUserSession(
 req,
 cfg.userId!,
 integrationRecord.tenantId,
 "ADMIN"
 );
 autoLoginToken = session.token;

 // FIX(v12.1 — سیستم رفرال): اعمال کد دعوت ذخیره‌شده + پاداش نهایی.
 // R14-D: applyReferralOnSignup خودش پاداش ۱٬۰۰۰٬۰۰۰ تومانی را به‌محض
 // فعال‌سازی اعطا می‌کند (idempotent). بلوک mark+wallet زیرین تور ایمنی
 // برای رکوردهای قدیمی/تکراری است — دوباره شارژ نمی‌کند (idempotencyKey).
 // Task 24 — کیف پول: دعوت‌کننده ۱,۰۰۰,۰۰۰ تومان پاداش نقدی در کیف پولش
 // می‌گیرد (قابل برداشت به کارت/شبا).
 if (cfg.referralCode) {
 try {
 const { applyReferralOnSignup, markReferralRewarded } = await import(
 "@/lib/referral-engine"
 );
 const refResult = await applyReferralOnSignup(db, {
 code: String(cfg.referralCode),
 refereeUserId: cfg.userId!,
 refereeEmail: cfg.email || null,
 });
 if (refResult.applied || refResult.reason === "ALREADY_TRACKED") {
 await markReferralRewarded(db, refResult.referralId!);
 console.info("[referral] تبدیل پرداختی رفرال پاداش گرفت:", refResult.referralId);

 // Task 24 — شارژ کیف پول دعوت‌کننده (۱,۰۰۰,۰۰۰ تومان)
 try {
 const referrerUser = await db.user.findUnique({
 where: { id: refResult.referrerId },
 select: { id: true, tenantId: true },
 });
 if (referrerUser?.tenantId) {
 // سوییچ per-plan پلن دعوت‌کننده
 const { getPlanFeatureToggles, applyReferralWalletReward } = await import("@/lib/wallet");
 const referrerTenant = await db.tenant.findUnique({
 where: { id: referrerUser.tenantId },
 select: { plan: true },
 });
 const toggles = await getPlanFeatureToggles(referrerTenant?.plan ?? "free");
 if (toggles.referral && toggles.wallet) {
 const walletRes = await applyReferralWalletReward({
 referralId: refResult.referralId!,
 referrerTenantId: referrerUser.tenantId,
 referrerUserId: referrerUser.id,
 refereePlan: String(cfg.planId || ""),
 });
 if (walletRes.ok && !walletRes.skipped) {
 console.info("[wallet] پاداش دعوت ۱م تومانی شارژ شد:", referrerUser.tenantId);
 }
 }
 }
 } catch (e) {
 console.warn("[wallet] referral bonus credit failed (non-blocking):", e);
 }
 }
 } catch (e) {
 console.warn("[referral] reward on paid conversion failed:", e);
 }
 }
 } catch (e) {
 console.error("Failed to activate register-and-pay user:", e);
 }
 }

 // FIX(Task 3-c — دقت رفرال): خرید اشتراک توسط کاربرِ «موجود» (مثلاً تریالی
 // که با کد دعوت ثبت‌نام کرده) — رکوردهای SIGNED_UP قدیمی باید REWARDED +
 // پاداش ۱م تومانی دعوت‌کننده واریز شود. R14-D: رکوردهای جدید هنگام ثبت‌نام
 // پاداش گرفته‌اند؛ این بلوک فقط تور ایمنی رکوردهای قدیمی است.
 // فلو register-and-pay بالا رفرال خودش را گرفته؛ این بلوک مخصوص خرید پلن
 // با payment/create هنگامِ ورود‌به‌حساب است.
 // v36: فلوهای اقساطی رفرال را settleInstallmentOnVerify خودش می‌گیرد.
 if (
 cfg.planId &&
!isRegisterAndPayFlow &&
!alreadySettled &&
!isInstallmentFlow &&
!isPayoffFlow
 ) {
 try {
 const { rewardReferralsOnPaidConversion } = await import("@/lib/referral-engine");
 await rewardReferralsOnPaidConversion(db, {
 tenantId: integrationRecord.tenantId,
 planId: String(cfg.planId || ""),
 });
 } catch (e) {
 console.warn("[referral] paid-conversion reward failed (non-blocking):", e);
 }
 }

 // ============ فلو portal-invoice-pay: علامت‌گذاری فاکتور به‌عنوان PAID =====
 // این فلو زمانی فعال می‌شود که مشتری از پورتال مشتریان برای پرداخت فاکتور
 // استفاده کرده باشد. در این حالت باید فاکتور به‌صورت PAID علامت‌گذاری شود
 // و paidAmount افزایش یابد.
 const isPortalInvoicePayFlow = cfg.flow === "portal-invoice-pay" &&!!cfg.invoiceId;
 // تسویه خودکار فاکتور (۲۱-e): فقط بار اول — با alreadySettled جلوی اعمال
 // دوباره در callback تکراری گرفته می‌شود.
 if (isPortalInvoicePayFlow &&!alreadySettled) {
 try {
 const invoice = await db.invoice.findFirst({
 where: {
 id: cfg.invoiceId!,
 tenantId: integrationRecord.tenantId,
 deletedAt: null,
 },
 select: { id: true, total: true, paidAmount: true, status: true, number: true, type: true, date: true, description: true },
 });
 if (invoice) {
 // IDEMPOTENT دومی: اگر فاکتور از قبل PAID است و paidAmount ≥ total،
 // دوباره افزایش نمی‌دهیم (محافظ اضافی در برابر callback تکراری)
 const isAlreadyPaid =
 invoice.status === "PAID" &&
 Number(invoice.paidAmount) >= Number(invoice.total);
 if (!isAlreadyPaid) {
 // FIX(v11): سقف پرداخت — قبلاً paidAmount می‌توانست از total بزرگ‌تر شود
 const cappedPaid = Math.min(
 Number(invoice.paidAmount) + amountRial,
 Number(invoice.total)
 );
 const newPaidAmount = cappedPaid;
 const newStatus =
 newPaidAmount >= Number(invoice.total)? "PAID": "PARTIALLY_PAID";

 // FIX(v11-تداخل): شماره سند از شمارنده «JOURNAL» مشترک — قبلاً RECEIPT
 // جدا بود و با @@unique([tenantId, number]) روی شماره‌های سند عادی برخورد
 // می‌کرد → کل تراکنش (حتی PAID شدن فاکتور) ساکت rollback می‌شد و به
 // مشتری «پرداخت موفق» نشان داده می‌شد!
 const { seq: receiptNumber } = await nextDocumentNumber(
 "JOURNAL",
 integrationRecord.tenantId
 );

 // تسویه اتمیک: فاکتور PAID + سند دریافت دوطرفه + اعلان — یکجا
 // FIX(v11-دفاتر): قبلاً سند RECEIPT «بدون قلم» ثبت می‌شد — فروش اولیه
 // دریافتنی را بدهکار کرده بود ولی این پرداخت هیچ‌وقت «صندوق Dr / دریافتنی Cr»
 // نمی‌زد → مطالبات و صندوق در دفاتر غلط می‌ماند. حالا از همان
 // postInvoiceSettlementToLedger ماژول فاکتورها استفاده می‌کنیم.
 await db.$transaction(async (tx) => {
 await tx.invoice.update({
 where: { id: invoice.id },
 data: {
 paidAmount: newPaidAmount,
 status: newStatus,
 },
 });

 try {
 const { postInvoiceSettlementToLedger } = await import("@/lib/accounting");
 await postInvoiceSettlementToLedger(
 tx,
 integrationRecord.tenantId,
 null,
 {
 invoiceId: invoice.id,
 number: invoice.number,
 type: invoice.type,
 date: invoice.date,
 description: `پرداخت آنلاین پورتال — کد پیگیری ${refId?? "—"}`,
 },
 BigInt(Math.round(amountRial)),
 { journalNumber: receiptNumber }
 );
 } catch (ledgerErr) {
 // خطای سند تسویه نباید کل تراکنش را قطع کند — paidAmount مهم‌تر است
 console.error("Portal payment settlement ledger failed:", ledgerErr);
 }

 // اعلان برای صاحب کسب‌وکار: «پرداخت دریافت شد»
 await tx.notification.create({
 data: {
 tenantId: integrationRecord.tenantId,
 title: "پرداخت دریافت شد",
 message: `پرداخت فاکتور ${invoice.number} به مبلغ ${amountRial.toLocaleString("fa-IR")} ریال از پورتال مشتریان دریافت شد. کد پیگیری: ${refId?? "—"}`,
 type: "SUCCESS",
 },
 });
 });

 // audit log برای ثبت موفقیت پرداخت فاکتور
 await db.auditLog.create({
 data: {
 tenantId: integrationRecord.tenantId,
 userId: null,
 action: "PORTAL_PAYMENT_SUCCESS",
 entity: "Invoice",
 entityId: invoice.id,
 changes: JSON.stringify({
 invoiceId: invoice.id,
 invoiceNumber: invoice.number,
 amount: amountRial,
 refId,
 authority,
 newStatus,
 paidAmount: newPaidAmount,
 }),
 ipAddress: req.headers.get("x-forwarded-for") || null,
 },
 });
 }
 }
 } catch (e) {
 console.error("Portal-invoice-pay invoice update failed:", e);
 }
 }

 // به‌روزرسانی Integration به CONNECTED — FIX(v11): شرطی و اتمیک تا
 // دو callback هم‌زمان هر دو تسویه نکنند
 try {
 const upd = await db.integration.updateMany({
 where: { id: integrationRecord.id, status: { not: "CONNECTED" } },
 data: { status: "CONNECTED" },
 });
 void upd;
 } catch {
 // ignore
 }

 // لاگ ممیزی
 try {
 await db.auditLog.create({
 data: {
 tenantId: integrationRecord.tenantId,
 userId: cfg.userId || null,
 action: alreadySettled? "PAYMENT_VERIFY": "PAYMENT_VERIFY_SUCCESS",
 entity: "Payment",
 entityId: authority,
 changes: JSON.stringify({
 authority,
 verified,
 refId,
 planId: cfg.planId,
 amountRial,
 flow: cfg.flow || "checkout",
 alreadySettled,
 }),
 ipAddress: req.headers.get("x-forwarded-for") || null,
 },
 });
 } catch {
 // ignore
 }

 // ============ هدایت کاربر ============
 // اگر فلو register-and-pay باشد و توکن ساخته شده باشد،
 // کاربر را به /?paid=1&token=<token> هدایت می‌کنیم تا فرانت‌اند آن را ذخیره کرده
 // و وارد پنل شود. در غیر این‌صورت، صفحه‌ی HTML نتیجه نمایش داده می‌شود.
 if (isRegisterAndPayFlow && autoLoginToken) {
 const redirectUrl = `/?paid=1&token=${encodeURIComponent(autoLoginToken)}`;
 // v36: خرید اقساطیِ مهمان — پیام تسویهٔ قسط به‌جای پیام عمومی
 const successMsg = installmentMessage
? `${installmentMessage} در حال انتقال به پنل...`
: licenseKey
? `پرداخت شما با موفقیت تأیید شد. حساب کاربری شما ساخته و پلن «${activatedPlanName?? cfg.planId}» فعال شد. در حال انتقال به پنل...`
: `پرداخت شما با موفقیت تأیید شد. حساب کاربری شما فعال شد. در حال انتقال به پنل...`;
 return new NextResponse(
 renderRedirectPage(successMsg, redirectUrl),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 // فلو portal-invoice-pay: فاکتور با موفقیت پرداخت شد
 if (isPortalInvoicePayFlow) {
 const portalMsg = alreadySettled
 ? `این تراکنش قبلاً تأیید و تسویه شده است. کد پیگیری: ${refId?? "—"}`
 : `پرداخت فاکتور ${cfg.invoiceNumber?? ""} با موفقیت تأیید شد. فاکتور به‌عنوان «پرداخت‌شده» ثبت گردید. کد پیگیری: ${refId?? "—"}`;
 return new NextResponse(
 renderHtmlPage("پرداخت فاکتور موفق بود", portalMsg, true),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
 }

 // v36: فلو اقساط — پیام دقیق تسویهٔ قسط/تسویهٔ زودهنگام
 const successMsg = installmentMessage
? `${installmentMessage} کد پیگیری: ${refId?? "—"}`
: licenseKey
? `پرداخت شما با موفقیت تأیید شد. لایسنس پلن «${activatedPlanName?? cfg.planId}» فعال شد. کد پیگیری: ${refId?? "—"}`
: `پرداخت شما با موفقیت تأیید شد. کد پیگیری: ${refId?? "—"}`;

 return new NextResponse(
 renderHtmlPage(
 isInstallmentFlow || isPayoffFlow? "پرداخت قسط موفق بود": "پرداخت موفق",
 successMsg,
 true,
 licenseKey?? undefined
 ),
 { headers: { "Content-Type": "text/html; charset=utf-8" } }
 );
}

// ============ صفحه HTML برای نمایش نتیجه پرداخت ============
function renderHtmlPage(
 title: string,
 message: string,
 success: boolean,
 licenseKey?: string
): string {
 const accent = success? "#16a34a": "#dc2626";
 const icon = success? "": "";
 const licenseBlock = licenseKey
? `<div style="margin-top:1rem;padding:0.75rem;border:1px dashed #94a3b8;border-radius:0.5rem;direction:ltr;font-family:monospace;font-size:0.8rem;background:#f8fafc;color:#0f172a;word-break:break-all">${escapeHtml(
 licenseKey
 )}</div>
 <p style="margin-top:0.5rem;font-size:0.75rem;color:#64748b">این کلید لایسنس را در جای امن نگه دارید.</p>`
: "";
 return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)} — هوش</title>
<meta http-equiv="refresh" content="8; url=/" />
<style>
 body { font-family: -apple-system, system-ui, "Segoe UI", Tahoma, sans-serif; background: #f1f5f9; margin: 0; padding: 1rem; display: flex; min-height: 100vh; align-items: center; justify-content: center; color: #0f172a; }
.card { background: #fff; border-radius: 1rem; padding: 2rem; max-width: 480px; width: 100%; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.1); text-align: center; }
.icon { width: 64px; height: 64px; border-radius: 50%; background: ${accent}; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 32px; margin: 0 auto 1rem; font-weight: bold; }
 h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
 p { color: #475569; line-height: 1.6; margin: 0.5rem 0; font-size: 0.9rem; }
.btn { display: inline-block; margin-top: 1.5rem; padding: 0.6rem 1.5rem; background: #4f46e5; color: #fff; text-decoration: none; border-radius: 0.5rem; font-weight: 500; }
.footer { margin-top: 1.5rem; font-size: 0.7rem; color: #94a3b8; }
</style>
</head>
<body>
 <div class="card">
 <div class="icon">${icon}</div>
 <h1>${escapeHtml(title)}</h1>
 <p>${escapeHtml(message)}</p>
 ${licenseBlock}
 <a class="btn" href="/">بازگشت به هوش</a>
 <p class="footer">به‌صورت خودکار پس از ۸ ثانیه به صفحه اصلی منتقل می‌شوید.</p>
 </div>
</body>
</html>`;
}

function escapeHtml(s: string): string {
 return s
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;")
.replace(/'/g, "&#039;");
}

// ============ صفحه HTML برای فلو register-and-pay ============
// این صفحه به‌جای refresh ساده، کاربر را با JavaScript به /?paid=1&token=... هدایت می‌کند.
// این کار باعث می‌شود URL params در فرانت‌اند خوانده شوند و توکن در localStorage ذخیره شود.
function renderRedirectPage(message: string, redirectUrl: string): string {
 const safeRedirect = escapeHtml(redirectUrl);
 // FIX(4-a): آدرس هدایت داخل <script> نباید HTML-escape شود — entityها در context
 // اسکریپت decode نمی‌شوند، پس مرورگر به /?paid=1&amp;token=... می‌رفت و فرانت‌اند
 // (URLSearchParams.get("token")) توکن را نمی‌دید → ورود خودکار پس از پرداخت خراب بود.
 // href تگ <a> همچنان escape می‌شود (سمت HTML درست است)؛ برای اسکریپت از
 // JSON.stringify استفاده می‌کنیم + گِرد < برای جلوگیری از خروج از تگ script.
 const jsRedirect = JSON.stringify(redirectUrl).replace(/</g, "\\u003c");
 return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>پرداخت موفق — هوش</title>
<style>
 body { font-family: -apple-system, system-ui, "Segoe UI", Tahoma, sans-serif; background: #f1f5f9; margin: 0; padding: 1rem; display: flex; min-height: 100vh; align-items: center; justify-content: center; color: #0f172a; }
.card { background: #fff; border-radius: 1rem; padding: 2rem; max-width: 480px; width: 100%; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.1); text-align: center; }
.icon { width: 64px; height: 64px; border-radius: 50%; background: #16a34a; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 32px; margin: 0 auto 1rem; font-weight: bold; }
 h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
 p { color: #475569; line-height: 1.6; margin: 0.5rem 0; font-size: 0.9rem; }
.spinner { display: inline-block; width: 18px; height: 18px; border: 2px solid #4f46e5; border-top-color: transparent; border-radius: 50%; animation: spin 0.8s linear infinite; vertical-align: middle; margin-left: 0.5rem; }
 @keyframes spin { to { transform: rotate(360deg); } }
.footer { margin-top: 1.5rem; font-size: 0.7rem; color: #94a3b8; }
</style>
</head>
<body>
 <div class="card">
 <div class="icon"></div>
 <h1>پرداخت موفق</h1>
 <p>${escapeHtml(message)}</p>
 <p><span class="spinner"></span> در حال انتقال به پنل...</p>
 <p class="footer">در صورت عدم انتقال خودکار، <a href="${safeRedirect}">اینجا کلیک کنید</a>.</p>
 </div>
 <script>
 // هدایت فوری به URL با query params
 window.location.replace(${jsRedirect});
 </script>
</body>
</html>`;
}
