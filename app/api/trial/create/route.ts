import { NextRequest, NextResponse } from "next/server";
import { TRIAL_DURATION_MS, TRIAL_DAYS, LICENSE_DEFAULTS, type LicenseDefaults } from "@/lib/plans";
// هوش — مسیر ساخت حساب تریال ۷ روزه
// IMPORTANT: این نسخه از session-lite استفاده می‌کند که زنجیره‌ی import سنگین
// (license-security redis...) را بارگذاری نمی‌کند. فقط db و platform-auth
// به‌صورت dynamic import بارگذاری می‌شوند تا Turbopack حافظه‌ی کمتری مصرف کند.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/trial/create — ساخت حساب تریال ۷ روزه
// Body (همه اختیاری): { fullName?, name?, email?, password?, companyName?, phone? }
// - اگر ایمیل + رمز معتبر ارسال شود حساب با همان ایمیل/رمز کاربر ساخته می‌شود
// (username = ایمیل). اگر ایمیل قبلاً ثبت شده باشد خطای ۴۰۹ شفاف.
// - اگر ورودی نباشد رفتار قبلی: حساب تصادفی (trial9700 و…) با رمز تولیدی.
export async function POST(req: NextRequest) {
 try {
 // ===== Rate limit: 30 trial creations / hour / IP =====
 // FIX(بازخورد کاربر): قبلاً ۵/ساعت بود — پشت NAT/گیت‌وی مشترک (ایران: کاربران
 // زیادی هم‌IP هستند) خیلی سریع تمام می‌شد و همه کلیک‌های بعدی
 // «خطا در ساخت حساب» می‌دادند. ۳۰/ساعت تعادل امنیت و تجربه کاربری است.
 const { rateLimitCheck, buildRateLimitResponse, getClientIp: getRateLimitIp } =
 await import("@/lib/rate-limit");
 const ipForRate = getRateLimitIp(req);
 const rl = rateLimitCheck(`trial:create:${ipForRate}`, 30, 60 * 60_000);
 if (!rl.ok) {
 return await buildRateLimitResponse(
 rl,
 "ساعتانه به تعداد مجاز ساخت حساب رسیده‌اید. همین حالا می‌توانید بدون محدودیت وارد «حالت دمو» شوید."
 );
 }

 const { db } = await import("@/lib/db");
 const { hashPassword, generatePassword, generateUsername } = await import(
 "@/lib/platform-auth"
 );
 const { createUserSessionLite, generateLicenseKeyLite, hashLicenseKeyLite } =
 await import("@/lib/session-lite");
 const { getCurrentJalaliYear, getJalaliYearRange, toPersianDigits } =
 await import("@/lib/persian");

 const body = (await req.json().catch(() => ({}))) as {
 companyName?: string;
 name?: string;
 fullName?: string;
 email?: string;
 password?: string;
 phone?: string;
 referralCode?: string;
 deviceFingerprint?: string;
 };

 const companyName = (body.companyName || "").toString().trim();
 const fullName = (body.fullName || body.name || "").toString().trim();
 const phone = (body.phone || "").toString().trim();
 const providedEmail = (body.email || "").toString().trim().toLowerCase();
 const providedPassword = (body.password || "").toString();

 // ============ ANTI-FRAUD (v19): سد ضدتقلب ساخت حساب تریال ============
 // هر دستگاه/شماره موبایل حداکثر ۲ بار می‌تواند تریال بسازد.
 const { checkRegistrationGuard, extractIp } = await import("@/lib/anti-fraud");
 const antiFraudIp = extractIp(req.headers);
 const userAgent = req.headers.get("user-agent") || undefined;
 const guard = await checkRegistrationGuard({
 deviceFingerprint: body.deviceFingerprint || null,
 phone: phone || null,
 email: providedEmail || null,
 ip: antiFraudIp,
 userAgent,
 });
 if (!guard.allowed) {
 return NextResponse.json(
 {
 success: false,
 error: guard.reason,
 errorCode: guard.errorCode,
 },
 { status: 429 }
 );
 }

 // ===== ورودی کاربر (ایمیل + رمز) — با اعتبارسنجی =====
 const hasAnyCredentialInput = Boolean(providedEmail || providedPassword);
 // FIX(v4-audit#7): همان سیاست رمز ثبت‌نام — قبلاً تریال رمز ۶ کاراکتری ضعیف می‌پذیرفت
 let trialPasswordError: string | null = null;
 if (providedPassword) {
 try {
 const { validatePassword } = await import("@/lib/password-policy");
 const { getPasswordPolicy } = await import("@/lib/system-settings");
 const validation = validatePassword(providedPassword, await getPasswordPolicy());
 if (!validation.valid) trialPasswordError = (validation.errors && validation.errors[0]) || "رمز عبور مطابق سیاست امنیتی نیست";
 } catch {
 if (providedPassword.length < 8) trialPasswordError = "رمز عبور باید حداقل ۸ کاراکتر باشد";
 }
 }
 const useProvidedCredentials =
 Boolean(providedEmail && providedPassword) &&
 EMAIL_RE.test(providedEmail) &&
 !trialPasswordError;

 // اگر کاربر بخشی از اطلاعات را داده ولی ناقص/نامعتبر است خطای شفاف (نه حساب تصادفی)
 if (hasAnyCredentialInput &&!useProvidedCredentials) {
 const problems: string[] = [];
 if (!EMAIL_RE.test(providedEmail)) problems.push("ایمیل معتبر نیست");
 if (trialPasswordError) problems.push(trialPasswordError);
 return NextResponse.json(
 {
 success: false,
 error: `اطلاعات ورودی نامعتبر است: ${problems.join(" و ")}. یا هر دو ایمیل و رمز را کامل وارد کنید یا هیچ‌کدام را نفرستید.`,
 },
 { status: 400 }
 );
 }

 // بررسی تکراری نبودن ایمیل/نام‌کاربری
 if (useProvidedCredentials) {
 const existing = await db.user.findFirst({
 where: {
 OR: [{ email: providedEmail }, { username: providedEmail }],
 },
 select: { id: true },
 });
 if (existing) {
 return NextResponse.json(
 {
 success: false,
 error: "این ایمیل قبلاً در هوش ثبت شده است. لطفاً وارد شوید یا ایمیل دیگری وارد کنید.",
 },
 { status: 409 }
 );
 }
 }



 // سال مالی — به‌صورت پویا بر اساس سال جاری jalali محاسبه می‌شود (فقط محاسبه)
 const fiscalYearNum = getCurrentJalaliYear();
 const yearRange = getJalaliYearRange(fiscalYearNum);

 // یوزرنیم/رمز — از ورودی کاربر یا تصادفی (سازگاری با رفتار قبلی)
 let username: string;
 let password: string;
 let email: string;
 if (useProvidedCredentials) {
 username = providedEmail; // ورود با ایمیل یا نام کاربری ممکن است
 email = providedEmail;
 password = providedPassword;
 } else {
 username = generateUsername("trial");
 email = `${username}@rentalos.ir`; // REBRAND(R14-A): دامنهٔ ایمیل ساختگی تریال
 password = generatePassword(14);
 }
 const hashedPassword = await hashPassword(password);
 // FIX(22-B): نسخه رمزنگاری‌شده برای قابلیت «نمایش رمز» در حساب کاربری
 const { encrypt } = await import("@/lib/crypto");
 let passwordEnc: string | null = null;
 try {
 passwordEnc = encrypt(password);
 } catch {
 /* ENCRYPTION_KEY غایب در production — نمایش غیرفعال، ورود سالم می‌ماند */
 }

 const trialEndsAt = new Date(Date.now() + TRIAL_DURATION_MS); // ۷ روز (TRIAL_DAYS از plans.ts)



 // لایسنس تریال — از توابع inline سبک استفاده می‌کند
 // source: "trial" نشان می‌دهد این لایسنسِ تریال است (نه خرید) —
 // /api/license/status با همین نشان isTrial:true و شمارش معکوس برمی‌گرداند.
 // FIX(B7 — v36): سهمیه‌ها از منبع واحد LICENSE_DEFAULTS (lib/plans.ts) —
 // قبلاً maxUsers:5/maxInvoices:1000/maxWarehouses:3 هاردکد بود و با ماتریس
 // پلن «حرفه‌ای» تریال (۴ کاربر / ۱۵٬۰۰۰ فاکتور / ۶ انبار) ناسازگار بود.
 // FIX(v4-audit#6): نوشتن اتمیک — قبلاً ۴ نوشتن متوالی غیرتراکنشی بود؛
 // خرابی وسط راه (مثلاً لایسنس) کاربرِ بی‌لایسنسِ دائمیِ ۴۰۳ می‌ساخت.
 const trialPlan = "pro";
 const trialDefaults: LicenseDefaults = LICENSE_DEFAULTS[trialPlan];
 const key = generateLicenseKeyLite();
 const { tenant, user } = await db.$transaction(async (tx) => {
 const tenant = await tx.tenant.create({
 data: {
 name:
 companyName ||
 (fullName? `سازمان ${fullName}`: `سازمان تریال ${Math.floor(Math.random() * 10000)}`),
 plan: "pro",
 status: "active",
 },
 });
 await tx.fiscalYear.create({
 data: {
 tenantId: tenant.id,
 name: `سال مالی ${toPersianDigits(fiscalYearNum)}`,
 startDate: yearRange.start,
 endDate: yearRange.end,
 status: "OPEN",
 isCurrent: true,
 },
 });
 const user = await tx.user.create({
 data: {
 tenantId: tenant.id,
 email,
 username,
 name: fullName || "کاربر تریال",
 password: hashedPassword,
 ...(passwordEnc? { passwordEnc }: {}),
 phone: phone || null,
 company: companyName || null,
 role: "ADMIN",
 isActive: true,
 isTrial: true,
 trialEndsAt,
 },
 });
 await tx.license.create({
 data: {
 key,
 keyHash: hashLicenseKeyLite(key),
 tenantId: tenant.id,
 plan: trialPlan,
 maxUsers: trialDefaults.maxUsers,
 maxInvoices: trialDefaults.maxInvoices,
 maxWarehouses: trialDefaults.maxWarehouses,
 features: JSON.stringify(trialDefaults.features),
 status: "ACTIVE",
 source: "trial",
 endDate: trialEndsAt,
 },
 });
 return { tenant, user };
 });

 // ساخت نشست (JWT token + UserSession record) — نسخهٔ سبک
 // HUNT-1/P2-fix: مراحل بعد از commit تراکنش هرگز نباید ۵۰۰ برگردانند —
 // کلاینت ۵xx را گذرا می‌پندارد و retry می‌کند و هر retry یک تنانت جدید
 // می‌ساخت. حالا: نشست یک‌بار retry می‌شود؛ audit/ضدتقلب غیرحیاتی‌اند و
 // هرگز پاسخ را نمی‌شکنند.
 let token: string;
 let sessionId: string;
 try {
  ({ token, sessionId } = await createUserSessionLite(
    req,
    db,
    user.id,
    tenant.id,
    user.role
  ));
 } catch (sessionErr) {
  console.warn("[trial] session create failed — retrying once:", sessionErr);
  await new Promise((r) => setTimeout(r, 350)); // رفع قفل گذرای SQLite
  ({ token, sessionId } = await createUserSessionLite(
    req,
    db,
    user.id,
    tenant.id,
    user.role
  ));
 }

 try {
  await db.auditLog.create({
   data: {
    tenantId: tenant.id,
    userId: user.id,
    action: "TRIAL_CREATED",
    entity: "Tenant",
    entityId: tenant.id,
   },
  });
 } catch (auditErr) {
  console.warn("[trial] audit log (non-critical) failed:", auditErr);
 }

 // ============ ANTI-FRAUD (v19): ثبت تریال موفق در شمارنده‌های ضدتقلب ============
 try {
  const { recordRegistrationSuccess } = await import("@/lib/anti-fraud");
  await recordRegistrationSuccess({
   // HUNT-1/P3-fix: ایمیل گارد = ایمیل انتخابی کاربر (نه یونیک تصادفی) تا
   // سقف ایمیل واقعاً کار کند و ردیف‌های count=1 بی‌مصرف ساخته نشوند.
   deviceFingerprint: body.deviceFingerprint || null,
   phone: phone || null,
   email: (providedEmail as string) || null,
   ip: antiFraudIp,
   userAgent,
   ownerName: fullName || companyName || null,
  });
 } catch (afErr) {
  console.warn("[trial] anti-fraud record (non-critical) failed:", afErr);
 }

 // FIX(v12.1 — سیستم رفرال): اعمال کد دعوت (لینک ?ref= در landing)
 // Task 23-A: پاداش دوطرفه — ۱۴ روز اضافه به تریال دعوت‌شده
 let referralApplied = false;
 let refereeBonusDays = 0;
 if (body.referralCode) {
 try {
 const { applyReferralOnSignup } = await import("@/lib/referral-engine");
 const refResult = await applyReferralOnSignup(db, {
 code: String(body.referralCode),
 refereeUserId: user.id,
 refereeEmail: user.email,
 });
 referralApplied = refResult.applied;
 refereeBonusDays = refResult.refereeBonusDays ?? 0;
 if (refResult.applied) {
 console.info("[referral] تریال با کد دعوت ردیابی شد:", refResult.referralId);
 }
 } catch (e) {
 console.warn("[referral] apply failed (non-blocking):", e);
 }
 }

 // Task 23-A: تاریخ پایان نمایشی = تریال + پاداش دعوت (۱۴→۲۸ روز)
 const effectiveTrialEndsAt =
 referralApplied && refereeBonusDays > 0
 ? new Date(trialEndsAt.getTime() + refereeBonusDays * 24 * 60 * 60 * 1000)
 : trialEndsAt;

 return NextResponse.json({
 success: true,
 token,
 sessionId,
 tenant: { id: tenant.id, name: tenant.name },
 user: {
 id: user.id,
 name: user.name,
 username,
 // FIX(v4/F3): رمز فقط وقتی «تولیدشده توسط سیستم» است برگردانده می‌شود تا
 // کاربر بتواند بعداً وارد شود؛ رمزِ انتخابیِ خود کاربر هرگز در پاسخ echo
 // نمی‌شود (نشت به لاگ‌های پروکسی/سرور).
 ...(useProvidedCredentials ? {} : { password }),
 email: user.email,
 providedByUser: useProvidedCredentials,
 },
 trialEndsAt: effectiveTrialEndsAt,
 referralApplied,
 refereeBonusDays,
 message: referralApplied && refereeBonusDays > 0
 ? `حساب شما با کد دعوت ساخته شد و ${refereeBonusDays} روز پاداش گرفت: دوره رایگان شما ${TRIAL_DAYS + refereeBonusDays} روز شد`
 : useProvidedCredentials
? `حساب ${TRIAL_DAYS} روزه شما با ایمیل و رمز انتخابی‌تان ایجاد شد`
: `حساب ${TRIAL_DAYS} روزه شما با موفقیت ایجاد شد`,
 });
 } catch (error) {
 console.error("Trial create error:", error);
 return NextResponse.json(
 { success: false, error: "خطا در ایجاد حساب تریال" },
 { status: 500 }
 );
 }
}
