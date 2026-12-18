// نقشه‌ی دسترسی ماژول‌ها بر اساس پلن — هوش
// v35.4: پلن «مینی» (رایگان پس از پایان تریال) — فقط ماژول‌های سطح free باز است
export type PlanId = "mini" | "free" | "basic" | "pro" | "enterprise" | "enterprise-plus";

export const PLAN_ORDER: PlanId[] = ["mini", "free", "basic", "pro", "enterprise", "enterprise-plus"];

export const PLAN_NAMES_FA: Record<PlanId, string> = {
 mini: "مینی",
 free: "رایگان",
 basic: "شروع",
 pro: "رشد",
 enterprise: "سازمانی",
 "enterprise-plus": "اختصاصی",
};

export const MODULE_PLAN_REQUIREMENTS: Record<string, PlanId> = {
 "dashboard": "free",
 "core": "free",
 "invoices": "free",
 "inventory": "basic",
 "crm": "basic",
 "treasury": "basic",
 "calculator": "free",
 "payroll": "pro",
 "insurance": "pro", // بیمه (سپید/سپاه) — لیست بیمه تأمین اجتماعی
 // FIX: کلید «taxes» با id واقعی ماژول در NAV_ITEMS/renderModule («tax»)
 // یکی نبود گیت پلن ماژول مالیات عملاً هیچ‌وقت اعمال نمی‌شد.
 "tax": "pro",
 "tax-filing": "pro",
 "budget": "pro",
 "reports-builder": "pro",
 // FIX: مودیان «سازمانی» بود و برای همه‌ی پلن‌های دمو (pro/starter) قفل می‌شد —
 // در تناقض با راهنمای خود ماژول («اتصال به مودیان در تمام پلن‌های هوش رایگان
 // است») و با رقبا (هلو: اتصال رایگان). مودیان تکلیف قانونی همه‌ی کسب‌وکارهای
 // مشمول است، نه قابلیت لوکس — برای همه آزاد شد.
 "modian": "free",
 "ecommerce": "enterprise",
 "app-marketplace": "enterprise",
 "ecosystem": "enterprise",

 // ===== FIX(v18-پلن پایه): ماتریس کامل ماژول‌ها + محدودیت معقول پلن پایه =====
 // تصمیم مالک: «ارز» در پلن پایه بماند (مشتری خرد به نرخ ارز نیاز دارد)،
 // بخش‌های مهم (فاکتور/انبار/خزانه/CRM/مودیان/گزارش پایان روز) در پایه بمانند،
 // ماژول‌های پیشرفته (هوش مصنوعی، پیش‌بینی، حقوق، تولیدی...) به حرفه‌ای بروند.
 "multi-currency": "basic", // ارز — طبق تصمیم صریح مالک
 "multi-currency-report": "basic", // گزارش چندارزی همراه همان ماژول
 "price-alerts": "basic", // هشدار قیمت طلا/ارز
 "quick-invoice": "free",
 "quick-invoice-list": "free",
 "quick-expense": "free",
 "end-of-day": "basic", // گزارش پایان روز — ابزار روزمره خرد
 "expense-tracker": "basic", // هزینه و مسافت — ابزار روزمره
 "invoice-aging": "basic", // سن فاکتور و ریسک — برای مدیریت بدهی خرد مهم است
 "customer-portal": "basic", // پورتال مشتریان — مزیت رقابتی، سخاوتمندانه در پایه
 "vendor-portal": "basic",
 "document-templates": "basic",
 "document-merge": "basic",
 "reminders": "basic", // یادآور سررسید — ارزش روزمره بالا
 "fiscal-year": "basic",
 "loyalty": "pro", // باشگاه مشتریان پیشرفته (امتیاز/سطح) — حرفه‌ای
 "forecast": "pro",
 "forecast-dashboard": "pro",
 "forecast-comparison": "pro",
 "anomaly-dashboard": "pro",
 "ai": "pro",
 "ai-financial-suite": "pro",
 "ocr-batch": "pro",
 "nl-query": "pro",
 "smart-dashboard": "pro",
 "custom-report-builder": "pro",
 "data-notebook": "pro",
 "ab-test-calculator": "pro",
 "bank-reconciliation": "pro",
 "fixed-assets": "pro",
 "financial-ratios": "pro",
 "project-profitability": "pro",
 "manufacturing": "pro",
 "contracting": "pro",
 "payment": "pro", // درگاه پرداخت اختصاصی
 "api": "pro",
 "security": "pro", // مدیریت کاربران تیم — پلن پایه تک‌کاربره است
 "tenant-logs": "pro",
 "time-attendance": "pro",
 "leave-management": "pro",
 "annual-bonus": "pro",
 "employee-portal": "pro",
 "workflow": "pro",
 "workflow-editor": "pro",
 "webhook-manager": "pro",
 "email-templates": "pro",
 "sms-templates": "pro",
 "email-queue": "pro",
 "tags-analytics": "pro",
 "supplier-analytics": "pro",
 "biometric-login": "pro",
 "partner-program": "enterprise",
 "marketplace": "enterprise",
 "mobile": "free",
 "account": "free",
 "license": "free",
 "support": "free",
 "help": "free",
 // ابزارها و صفحات عمومی
 "biometric": "pro",
 "security-training": "basic",

 // ===== رنتال (Task 2-c) - rental equipment modules =====
 // equipment (fleet catalog) is open in all plans (even mini);
 // reservations/contracts/delivery from "Starter".
 // FIX(HUNTER-4): «rental-branches» از enterprise به basic منتقل شد — تفکیک
 // پلن‌ها برای شعب از مسیر «سهمیهٔ شعبه» (maxWarehouses: شروع/رشد=۱، سازمانی=۳)
 // اعمال می‌شود نه قفل ماژول؛ بدین ترتیب کاربر شروع/رشد/تریال به صفحهٔ شعب
 // می‌رسد و ساخت شعبهٔ دوم با خطای ۴۰۳ سهمیه + راهنمای ارتقا مواجه می‌شود
 // (قبلاً ماژول کلاً قفل بود و حتی شعبهٔ اول قابل مدیریت نبود).
 // maintenance & asset-roi from "Growth".
 "equipment": "free",
 "reservations": "basic",
 "contracts": "basic",
 "rental-contracts": "basic", // نام مستعار «rental-contracts» — همان ماژول قرارداد اجاره
 "delivery": "basic",
 "maintenance": "pro",
 "asset-roi": "pro",
 // FIX(HUNTER-4): هر دو کلید شعبه (با/بدون پیشوند) هم‌سطح شدند — سقف شعبه
 // سمت سرور از plans.ts (maxWarehouses) اعمال می‌شود.
 "branches": "basic",
 "deposits": "pro", // deposit & damage handling - Growth plan
 // رنتال — نام‌های مستعار با پیشوند «rental-» (هم‌نام فایل ماژول‌ها):
 // اگر اتصال app-shell با همین idها انجام شود، گیت پلن همان‌جا اعمال می‌شود
 // و ماژول به‌طور پیش‌فرض باز نمی‌ماند.
 "rental-equipment": "free",
 "rental-reservations": "basic",
 "rental-delivery": "basic",
 "rental-maintenance": "pro",
 "rental-asset-roi": "pro",
 "rental-branches": "basic", // FIX(HUNTER-4): از enterprise به basic — سهمیهٔ شعبه (maxWarehouses) جداکننده است
};

// رفتار پیش‌فرض dev-friendly است: وقتی پلن کاربر مشخص نیست (مثلاً پروفایل هنوز
// لود نشده)، ماژول قفل نمی‌شود تا در dev/دمو صفحه‌ها خالی نباشند.
// برای قفل‌گذاری سخت‌گیرانه در production، env زیر را ست کنید:
// NEXT_PUBLIC_STRICT_PLAN_GATE=true
const STRICT_PLAN_GATE = process.env.NEXT_PUBLIC_STRICT_PLAN_GATE === "true";

// رنتال - mini plan exceptions: modules open to mini with a limited quota
// (5 reservations/month enforced server-side via license.maxInvoices = 60/year)
// FIX(hunter2): «rental-reservations» هم اضافه شد — NAV_ITEMS app-shell با همین
// id می‌رود؛ بدون آن پلن مینی (که وعدهٔ اصلی‌اش ۵ رزرو/ماه است) از ماژول رزرو
// قفل می‌شد و با licenses/features (شامل «reservations») تناقض داشت.
// FIX(HUNTER-4): همهٔ کلیدهای rental-* اضافه شدند — پلن مینی «اجارهٔ سهمیه‌محور»
// است: کل چرخهٔ اجاره (تجهیز/رزرو/قرارداد/تحویل/تعمیرات/بهره‌وری/شعبه) باز
// می‌ماند و محدودیت فقط از مسیر سهمیهٔ سمت سرور اعمال می‌شود
// (تجهیز ۱۰ / رزرو ۶۰ در سال / شعبه ۱ — lib/license-quota.ts). قفل ماژول
// برای ماژول‌های غیراجاره‌ای (حقوق، هوش مصنوعی و…) به قوت خود باقی است.
const MINI_EXTRA_MODULES = new Set<string>([
 "reservations",
 "rental-equipment",
 "rental-reservations",
 "rental-contracts",
 "rental-delivery",
 "rental-maintenance",
 "rental-asset-roi",
 "rental-branches",
]);

export function hasModuleAccess(userPlan: PlanId | string | undefined, moduleKey: string): boolean {
 const required = MODULE_PLAN_REQUIREMENTS[moduleKey] || "free";
 if (required === "free") return true;
 // dev-friendly (پیش‌فرض): بدون پلن دسترسی. در حالت strict (env) قفل.
 if (!userPlan) return!STRICT_PLAN_GATE;
 // FIX: normalizePlanName قبلاً استفاده نمی‌شد (کد مرده) — نام‌های فارسی/غیرمعیار
 // پلن (مثل «حرفه‌ای»، «کسب‌وکار»، «trial») با indexOf مستقیم -1 می‌شدند و
 // دسترسی نقض می‌شد. حالا همه از همان نگاشت واحدی عبور می‌کنند.
 const userPlanIdx = PLAN_ORDER.indexOf(normalizePlanName(userPlan));
 const requiredIdx = PLAN_ORDER.indexOf(required);
 // v35.4 (پیشنهاد ۴): پلن مینی فقط ماژول‌های سطح free + استثناهای اجاره را
 // می‌بیند (هستهٔ حسابداری، داشبورد، فاکتور، ماشین‌حساب، مودیان، هزینهٔ سریع).
 // «free» در خط بالا true برگردانده؛ پس اینجا هر چیزی بالاتر از free قفل است
 // مگر کلیدش در MINI_EXTRA_MODULES باشد (FIX(HUNTER-4) — همهٔ rental-*).
 if (normalizePlanName(userPlan) === "mini") return MINI_EXTRA_MODULES.has(moduleKey);
 return userPlanIdx >= requiredIdx;
}

export function getRequiredPlan(moduleKey: string): PlanId {
 return MODULE_PLAN_REQUIREMENTS[moduleKey] || "free";
}

export function normalizePlanName(plan: string): PlanId {
 const p = (plan || "").toLowerCase();
 if (p === "mini" || p === "مینی") return "mini"; // v35.4 — پلن مینی
 // FIX(HUNTER-4): «trial» قبلاً به free نگاشت می‌شد و کاربر تریالِ فعال
 // (رشتهٔ plan="trial" از مسیر fallback /api/license/status) فقط ماژول‌های
 // سطح free را می‌دید — در تناقض با وعدهٔ «۷ روز دسترسی کامل». تریال رنتال
 // هم‌ارای پلن رشد است (لایسنس تریال با plan="pro" صادر می‌شود).
 if (p === "trial" || p === "تریال") return "pro";
 if (p === "free" || p === "رایگان") return "free";
 if (p === "basic" || p === "پایه" || p === "starter" || p === "شروع") return "basic";
 if (p === "pro" || p === "حرفه‌ای" || p === "professional" || p === "business" || p === "کسب‌وکار" || p === "رشد" || p === "growth") return "pro";
 if (p === "enterprise" || p === "سازمانی") return "enterprise";
 if (p === "enterprise-plus" || p === "اختصاصی") return "enterprise-plus"; // رنتال - custom plan
 return "free";
}
