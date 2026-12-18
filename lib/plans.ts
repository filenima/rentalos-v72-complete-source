/**
 * تعریف یکپارچه پلن‌ها و قیمت‌ها — رنتال (سیستم‌عامل مدیریت اجاره تجهیزات)
 * --------------------------------------------------------------------------
 * منبع واحد قیمت‌گذاری رنتال. هر تغییری در قیمت‌ها فقط در اینجا انجام شود.
 *
 * قیمت‌ها به تومان ایران (سالانه — ماهانه = سالانه ÷ ۱۰):
 * - شروع (basic): ۱۹,۰۰۰,۰۰۰ تومان/سال — ۱,۹۰۰,۰۰۰ تومان/ماه
 * - رشد (pro): ۳۹,۰۰۰,۰۰۰ تومان/سال — ۳,۹۰۰,۰۰۰ تومان/ماه (محبوب‌ترین)
 * - سازمانی (enterprise): ۷۹,۰۰۰,۰۰۰ تومان/سال — ۷,۹۰۰,۰۰۰ تومان/ماه
 * - اختصاصی (enterprise-plus): مبنای ۱۴۹,۰۰۰,۰۰۰ تومان/سال — «از ۱۴,۹۰۰,۰۰۰ تومان/ماه» (توافقی)
 *
 * معنای فیلدها در حوزهٔ اجاره تجهیزات (نام فیلدها برای سازگاری با کد موجود ثابت مانده):
 * - maxInvoices → سقف «رزرو» سالانه (-1 = نامحدود)
 * - maxWarehouses → سقف «شعبه» (-1 = نامحدود؛ ۹۹ در اختصاصی ≈ نامحدود عملی)
 * - maxUsers → سقف کاربر هم‌زمان
 * - maxEquipment → سقف «تجهیز» قابل ثبت (-1 = نامحدود) — FIX(HUNTER-4)
 *
 * تمام مبالغ به تومان است. برای ریال ضرب در ۱۰.
 */

export type PlanId = "free" | "basic" | "pro" | "enterprise" | "enterprise-plus" | "mini";

// =====================================================================
// #22 (v34-5) — پلن ماهانه + افزایش قیمت تدریجی
// ---------------------------------------------------------------------
// قیمت ماهانه از قیمت سالانه مشتق می‌شود (منبع واحد — بدون عدد تکراری):
// قیمت ماهانه = قیمت سالانه ÷ MONTHLY_PRICE_DIVISOR
// با مقسوم‌علیه ۱۰، پرداخت سالانه دقیقاً معادل «۲ ماه رایگان» است
// (۱۲ × ماهانه − سالانه = ۲ × ماهانه ≈ ۱۷٪ صرفه‌جویی) — همان ادعای
// صفحه قیمت و FAQ. هر تغییر این عدد باید با متن‌های بازاریابی هماهنگ شود.
// =====================================================================
export const MONTHLY_PRICE_DIVISOR = 10;

/** قیمت ماهانه به تومان از قیمت سالانه — قیمت‌های سالانه مضرب ۱۰ هزارند
 * پس حاصل همیشه مضرب تمیزی است؛ برای اطمینان به نزدیک‌ترین ۱٬۰۰۰ گرد می‌شود */
export function monthlyPriceOfYearly(yearlyToman: number): number {
  if (yearlyToman <= 0) return 0;
  return Math.round(yearlyToman / MONTHLY_PRICE_DIVISOR / 1000) * 1000;
}

// =====================================================================
// #22 (v34-5) — برنامهٔ افزایش قیمت تدریجی (پله‌ای)
// ---------------------------------------------------------------------
// قیمت‌های فعلی تا پلهٔ اول ثابت می‌مانند؛ بعد از تاریخ هر پله، ضریب آن
// (و ضریب پله‌های قبلی — تجمعی) روی قیمت مؤثر هر پلن اعمال می‌شود و
// حاصل به نزدیک‌ترین ۱۰٬۰۰۰ تومان گرد می‌شود. منبع اعمال: getEffectivePlans
// (یعنی صفحه قیمت، چک‌اوت و گزارش‌های درآمدی همه خودکار پله را می‌بینند).
// خریدی که «قبل» از پله ثبت شود به قیمت لحظهٔ خرید نزد می‌شود (رکورد
// پرداخت مبلغ را ذخیره می‌کند — verify مبلغ رکورد را ملاک می‌داند).
// =====================================================================
export interface PriceStep {
  /** تاریخ شروع اعمال پله (ISO 8601 با منطقهٔ زمانی تهران) */
  startsAt: string;
  /** ضریب اعمالی روی قیمت (۱٫۰۸ = افزایش ۸٪) */
  multiplier: number;
  /** یادداشت فارسی دلیل/شرح پله — برای مستندسازی و بنر اطلاع‌رسانی */
  note: string;
}

/** برنامهٔ پله‌های افزایش قیمت — فعلاً حداکثر ۲ گام (تصمیم مالک #۲۲) */
export const PRICE_STEPS: PriceStep[] = [
  // پلهٔ ۱ — از ۱ آذر ۱۴۰۵ (۲۲ نوامبر ۲۰۲۶): ۸٪ افزایش
  { startsAt: "2026-11-22T00:00:00+03:30", multiplier: 1.08, note: "افزایش مرحله‌ای قیمت — گام اول (۸٪)" },
  // پلهٔ ۲ — از ۱ اسفند ۱۴۰۵ (۲۰ فوریه ۲۰۲۷): ۸٪ دیگر (نسبت به گام اول)
  { startsAt: "2027-02-20T00:00:00+03:30", multiplier: 1.08, note: "افزایش مرحله‌ای قیمت — گام دوم (۸٪)" },
];

/** گرد کردن قیمت پله‌شده به نزدیک‌ترین ۱۰ هزار تومان */
const PRICE_ROUND_STEP_TOMAN = 10_000;

/** ضریب تجمعی همهٔ پله‌هایی که تا لحظهٔ «at» شروع شده‌اند */
export function priceStepMultiplierAt(at: Date = new Date()): number {
  const t = at.getTime();
  let m = 1;
  for (const step of PRICE_STEPS) {
    const start = new Date(step.startsAt).getTime();
    if (Number.isFinite(start) && t >= start) m *= step.multiplier;
  }
  return m;
}

/** اعمال پله‌های رسیده روی یک قیمت (تومان) — رایگان (۰) تغییر نمی‌کند */
export function applyPriceSteps(priceToman: number, at: Date = new Date()): number {
  if (priceToman <= 0) return priceToman;
  const m = priceStepMultiplierAt(at);
  if (m === 1) return priceToman;
  return Math.round((priceToman * m) / PRICE_ROUND_STEP_TOMAN) * PRICE_ROUND_STEP_TOMAN;
}

/** اطلاعات نزدیک‌ترین پلهٔ افزایش قیمتِ آینده */
export interface NextPriceRise {
  /** تاریخ شروع پله (ISO) */
  at: string;
  /** ضریب این پله (۱٫۰۸ = +۸٪) */
  multiplier: number;
  /** یادداشت فارسی پله */
  note: string;
  /** قیمت فعلی (اگر قیمت پایه داده شده باشد) — پیش از پله */
  fromPrice: number | null;
  /** قیمت پس از پله (اگر قیمت پایه داده شده باشد) — گرد به ۱۰ هزار */
  toPrice: number | null;
}

/**
 * نزدیک‌ترین پلهٔ آیندهٔ افزایش قیمت — #22.
 * @param currentPriceToman اختیاری: قیمت فعلی (پایهٔ دورهٔ انتخابی) — اگر
 *   داده شود fromPrice/toPrice هم پر می‌شوند (برای کارت‌های پلن و بنر).
 * @param at لحظهٔ مرجع (پیش‌فرض الان)
 */
export function nextPriceRise(
  currentPriceToman?: number,
  at: Date = new Date()
): NextPriceRise | null {
  const t = at.getTime();
  const upcoming = PRICE_STEPS.map((step) => ({ step, start: new Date(step.startsAt).getTime() }))
    .filter((x) => Number.isFinite(x.start) && x.start > t)
    .sort((a, b) => a.start - b.start);
  const first = upcoming[0];
  if (!first) return null;
  let fromPrice: number | null = null;
  let toPrice: number | null = null;
  if (typeof currentPriceToman === "number" && currentPriceToman > 0) {
    fromPrice = currentPriceToman;
    toPrice =
      Math.round((currentPriceToman * first.step.multiplier) / PRICE_ROUND_STEP_TOMAN) *
      PRICE_ROUND_STEP_TOMAN;
  }
  return {
    at: first.step.startsAt,
    multiplier: first.step.multiplier,
    note: first.step.note,
    fromPrice,
    toPrice,
  };
}

/**
 * FIX(v35-trial): منبع واحد مدت آزمایش رایگان — ۷ روز (درخواست مالک).
 * قبلاً ۳ روز بود؛ حالا کاربران ۷ روز کامل می‌توانند همه امکانات را تست کنند.
 * برای تغییر مدت تریال فقط همین عدد را عوض کنید.
 */
export const TRIAL_DAYS = 7;

/** میلی‌ثانیه‌های مدت تریال — برای محاسبه trialEndsAt */
export const TRIAL_DURATION_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;

/** برچسب فارسی مدت تریال برای UI */
export const TRIAL_DAYS_LABEL_FA = "۷ روز";

export interface Plan {
 id: PlanId;
 /** نام نمایشی فارسی */
 name: string;
 /** نام انگلیسی برای API و دیتابیس */
 nameEn: string;
 /** قیمت سالانه به تومان */
 priceToman: number;
 /** قیمت سالانه به ریال */
 priceRial: number;
 /** دوره صورتحساب */
 period: "سالانه" | "رایگان";
 /** توضیح کوتاه */
 description: string;
 /** لیست امکانات */
 features: string[];
 /** پلن محبوب؟ */
 popular?: boolean;
 /** متن دکمه CTA */
 cta: string;
 /** رنگ تم پلن (برای کارت) */
 accent: "slate" | "emerald" | "violet" | "amber";
 /** حداکثر کاربر */
 maxUsers: number;
 /** حداکثر شعبه (نام فیلد برای سازگاری با کد/DB موجود ثابت مانده) */
 maxWarehouses: number;
 /**
 * سقف «تجهیز» قابل ثبت (-1 = نامحدود).
 * FIX(HUNTER-4): این سقف ستونی در جدول License (DB) ندارد و سهمیه‌چکر
 * سمت سرور آن را از طریق getEquipmentLimit(plan) از همین فایل می‌خواند.
 */
 maxEquipment: number;
 /**
 * سقف «رزرو» سالانه — -1 یعنی نامحدود.
 * (نام فیلد maxInvoices برای سازگاری با کد/DB موجود ثابت مانده)
 * منبع واحد برای اعمال سهمیه (server-side) و ساخت لایسنس.
 */
 maxInvoices: number;
 /** آیا آزمایش رایگان دارد؟ */
 trialAvailable: boolean;
 /** تعداد روزهای آزمایش رایگان (در صورت وجود) */
 trialDays?: number;
 /** آیا پلن در صفحه قیمت‌گذاری مخفی باشد؟ (برای backward compat) */
 hidden?: boolean;
}

export const PLANS: Plan[] = [
 // =================================================================
 // رنتال — پلن «مینی» رایگانِ همیشگی پس از پایان تریال (Foot-in-the-door):
 // به‌جای قفل کامل، کاربر با سهمیهٔ محدود می‌ماند: ۵ رزرو در ماه،
 // ۱ کاربر، ۱ شعبه، ۱۰ تجهیز. داده‌ها و عادت کاربر حفظ می‌شود؛
 // ارتقا از دل دادهٔ موجود آسان‌تر است.
 // hidden: در کارت‌های صفحه قیمت نمایش داده نمی‌شود (قابل خرید هم نیست).
 // =================================================================
 {
 id: "mini",
 name: "مینی",
 nameEn: "Mini",
 priceToman: 0,
 priceRial: 0,
 period: "رایگان",
 description: "پلن رایگان همیشگی پس از پایان دورهٔ آزمایش — داده‌های شما محفوظ می‌ماند",
 features: [
 "۵ رزرو در ماه (۶۰ رزرو در سال)",
 "۱ کاربر + ۱ شعبه",
 "تا ۱۰ تجهیز",
 "مشاهده و گزارش از داده‌های موجود",
 "تقویم اجاره پایه",
 ],
 cta: "ارتقا از پلن مینی",
 accent: "slate",
 maxUsers: 1,
 maxWarehouses: 1, // شعبه
 maxEquipment: 10, // تجهیز — وعدهٔ اصلی پلن مینی (FIX(HUNTER-4))
 maxInvoices: 60, // رزرو سالانه — ۵ رزرو در ماه × ۱۲
 trialAvailable: false,
 hidden: true,
 },
 {
 id: "free",
 name: "رایگان",
 nameEn: "Free",
 priceToman: 0,
 priceRial: 0,
 period: "رایگان",
 description: "۷ روز رایگان با تمام امکانات — بدون نیاز به کارت بانکی",
 features: [
 "۷ روز دسترسی کامل به تمام امکانات",
 "۵ کاربر + ۱ شعبه",
 "رزرو، قرارداد و فاکتور",
 "مدیریت مشتریان و تجهیزات",
 "پشتیبانی ایمیلی (۴۸ ساعت پاسخ)",
 ],
 cta: "شروع آزمایش ۷ روزه",
 accent: "slate",
 maxUsers: 5,
 maxWarehouses: 1, // شعبه
 maxEquipment: -1, // تریال/legacy — ثبت تجهیز بدون محدودیت (دسترسی کامل)
 maxInvoices: 3000, // رزرو سالانه — تریال کامل
 trialAvailable: true,
 trialDays: TRIAL_DAYS,
 hidden: true,
 },
 {
 id: "basic",
 name: "شروع",
 nameEn: "Starter",
 priceToman: 19_000_000,
 priceRial: 190_000_000,
 period: "سالانه",
 description: "برای مجموعه‌های تازه‌وارد در اجارهٔ تجهیزات",
 features: [
 "تا ۵۰ تجهیز + ۲ کاربر + ۱ شعبه",
 "مدیریت مشتریان و تجهیزات",
 "رزرو و تقویم اجاره",
 "قرارداد و فاکتور",
 "ثبت تحویل و بازگشت",
 "گزارش مالی پایه",
 ],
 cta: "انتخاب پلن شروع",
 accent: "emerald",
 maxUsers: 2,
 maxWarehouses: 1, // شعبه
 maxEquipment: 50, // تجهیز — «تا ۵۰ تجهیز» (FIX(HUNTER-4))
 maxInvoices: 600, // رزرو سالانه
 trialAvailable: true,
 },
 {
 id: "pro",
 name: "رشد",
 nameEn: "Growth",
 priceToman: 39_000_000,
 priceRial: 390_000_000,
 period: "سالانه",
 description: "محبوب‌ترین انتخاب کسب‌وکارهای اجاره‌ای در حال رشد — پیشنهاد ویژه",
 features: [
 "تا ۲۵۰ تجهیز + ۵ کاربر + ۱ شعبه",
 "تمام امکانات پلن شروع",
 "مدیریت ودیعه و خسارت",
 "تعمیرات و سرویس دوره‌ای",
 "محاسبهٔ سودآوری هر تجهیز",
 "گزارش‌های مدیریتی پیشرفته",
 "پیامک یادآوری سررسید",
 "QR Code تجهیزات",
 ],
 popular: true,
 cta: "انتخاب پلن رشد",
 accent: "emerald",
 maxUsers: 5,
 maxWarehouses: 1, // شعبه
 maxEquipment: 250, // تجهیز — «تا ۲۵۰ تجهیز» (FIX(HUNTER-4))
 maxInvoices: 3000, // رزرو سالانه
 trialAvailable: true,
 },
 {
 id: "enterprise",
 name: "سازمانی",
 nameEn: "Enterprise",
 priceToman: 79_000_000,
 priceRial: 790_000_000,
 period: "سالانه",
 description: "برای شرکت‌های اجاره‌ای بزرگ و چندشعبه‌ای",
 features: [
 "تا ۱,۰۰۰ تجهیز + ۱۵ کاربر + تا ۳ شعبه",
 "تمام امکانات پلن رشد",
 "مدیریت چند شعبه",
 "گزارش سود و زیان هر شعبه",
 "سطح دسترسی پیشرفته",
 "API و اتصال به حسابداری",
 "داشبورد مدیریتی اختصاصی",
 "پشتیبانی اولویت‌دار",
 ],
 cta: "تماس با فروش",
 accent: "amber",
 maxUsers: 15,
 maxWarehouses: 3, // شعبه
 maxEquipment: 1000, // تجهیز — «تا ۱,۰۰۰ تجهیز» (FIX(HUNTER-4))
 maxInvoices: 12000, // رزرو سالانه
 trialAvailable: true,
 },
 {
 // رنتال — پلن «اختصاصی» (قرارداد توافقی):
 // قیمت مبنا ۱۴۹,۰۰۰,۰۰۰ تومان سالانه → ماهانه = ÷۱۰ → «از ۱۴,۹۰۰,۰۰۰ تومان».
 // قیمت نهایی بر اساس تعداد تجهیزات/کاربران/شعب/اتصالات اختصاصی توافق می‌شود.
 id: "enterprise-plus",
 name: "اختصاصی",
 nameEn: "Enterprise Plus",
 priceToman: 149_000_000,
 priceRial: 1_490_000_000,
 period: "سالانه",
 description: "قرارداد اختصاصی — برای ناوگان صنعتی و مجموعه‌های چندشعبه‌ای",
 features: [
 "تجهیز، کاربر و شعبهٔ نامحدود",
 "تمام امکانات پلن سازمانی",
 "قیمت توافقی بر اساس تجهیزات، کاربران، شعب و اتصالات اختصاصی",
 "توسعهٔ ماژول سفارشی و اتصال اختصاصی",
 "مدیر حساب اختصاصی + SLA سازمانی",
 "پشتیبانی ۲۴/۷",
 ],
 cta: "تماس با فروش",
 accent: "amber",
 maxUsers: 99, // نامحدود عملی — قرارداد توافقی
 maxWarehouses: 99, // شعبه — عملاً نامحدود (توافقی)
 maxEquipment: -1, // تجهیز نامحدود (توافقی)
 maxInvoices: -1, // رزرو نامحدود
 trialAvailable: false,
 },
];

/** پلن‌های قابل نمایش در صفحه قیمت‌گذاری (پلن‌های مخفی حذف شده‌اند) */
export const VISIBLE_PLANS: Plan[] = PLANS.filter((p) =>!p.hidden);

/** نقشه‌ی سریع id پلن */
export const PLAN_BY_ID: Record<PlanId, Plan> = PLANS.reduce(
 (acc, p) => {
 acc[p.id] = p;
 return acc;
 },
 {} as Record<PlanId, Plan>
);

/** قیمت‌ها به تومان — برای محاسبات درآمد داخلی */
export const PLAN_PRICES_TOMAN: Record<string, number> = PLANS.reduce(
 (acc, p) => {
 acc[p.id] = p.priceToman;
 return acc;
 },
 {} as Record<string, number>
);

/** پلن‌های معتبر برای API */
export const VALID_PLANS: string[] = PLANS.map((p) => p.id);

/**
 * FIX(HUNTER-4): سقف تجهیزات یک پلن — منبع واحد اعمال سهمیه سمت سرور
 * (checkEquipmentQuota در lib/license-quota.ts). ستونی در DB License ندارد و
 * از پلن مؤثر (license.plan ?? tenant.plan) استخراج می‌شود؛ -1 = نامحدود.
 * مینی ۱۰ / شروع ۵۰ / رشد ۲۵۰ / سازمانی ۱۰۰۰ / اختصاصی ∞ / تریال کامل.
 */
export function getEquipmentLimit(planId: string | undefined | null): number {
 const normalized = normalizePlanName(planId ?? "") as PlanId;
 return PLAN_BY_ID[normalized]?.maxEquipment ?? -1;
}

/**
 * FIX(v18-لایسنس): تنظیمات پیش‌فرض ساخت لایسنس بر اساس پلن — منبع واحد.
 * قبلاً ۴ جای مختلف ۴ ماتریس متناقض داشتند (plans.ts / platform/licenses /
 * quick-login / payment-verify). حالا همه از اینجا می‌خوانند.
 * features = توکن‌های ماشینی (نه متن فارسی) — هم‌راستا با lib/plan-features.ts
 */
export interface LicenseDefaults {
 maxUsers: number;
 maxInvoices: number;
 maxWarehouses: number;
 features: string[];
}

export const LICENSE_DEFAULTS: Record<PlanId, LicenseDefaults> = {
 // رنتال — پلن مینی: هستهٔ اجاره (تجهیزات + رزرو با سهمیهٔ ۶۰ در سال)
 mini: {
 maxUsers: 1,
 maxInvoices: 60,
 maxWarehouses: 1,
 // FIX(HUNTER-4): کلیدهای rental-* به «لیست مجاز ماژول‌های» مینی اضافه شدند —
 // پلن مینی اجارهٔ سهمیه‌محور است؛ محدودیت از مسیر سهمیهٔ سمت سرور
 // (تجهیز/رزرو/شعبه) اعمال می‌شود نه قفل ماژول (هم‌راستا با MINI_EXTRA_MODULES).
 features: [
 "core", "dashboard", "equipment", "reservations", "calculator",
 "rental-equipment", "rental-reservations", "rental-contracts",
 "rental-delivery", "rental-maintenance", "rental-asset-roi",
 "rental-branches",
 ],
 },
 free: {
 maxUsers: 5,
 maxInvoices: 3000,
 maxWarehouses: 1,
 // تریال = دسترسی کامل به ماژول‌های اجاره (FIX(HUNTER-4))
 features: [
 "core", "dashboard", "equipment", "calculator", "reservations",
 "rental-equipment", "rental-reservations", "rental-contracts",
 "rental-delivery", "rental-maintenance", "rental-asset-roi",
 "rental-branches",
 ],
 },
 basic: {
 maxUsers: 2,
 maxInvoices: 600,
 maxWarehouses: 1,
 features: [
 "core", "dashboard", "equipment", "calculator",
 "reservations", "contracts", "delivery", "crm",
 "invoices", "reports-basic",
 "rental-equipment", "rental-reservations", "rental-contracts",
 "rental-delivery", "rental-branches",
 ],
 },
 pro: {
 maxUsers: 5,
 maxInvoices: 3000,
 maxWarehouses: 1,
 features: [
 "core", "dashboard", "equipment", "calculator",
 "reservations", "contracts", "delivery", "crm",
 "invoices", "reports-basic",
 "maintenance", "asset-roi", "reminders",
 "inventory", "treasury", "multi-currency", "modian",
 "reports-builder", "budget", "forecast", "ai",
 "payroll", "tax", "tax-filing", "bank-reconciliation",
 "fixed-assets", "payment", "api",
 "loyalty", "market-sync",
 // FIX(HUNTER-4): کلیدهای rental-* (هم‌نام فایل ماژول‌ها) — تریال با
 // لایسنس plan="pro" صادر می‌شود و باید همهٔ ماژول‌های اجاره باز باشند
 "rental-equipment", "rental-reservations", "rental-contracts",
 "rental-delivery", "rental-maintenance", "rental-asset-roi",
 "rental-branches",
 ],
 },
 enterprise: {
 maxUsers: 15,
 maxInvoices: 12000,
 maxWarehouses: 3,
 features: ["all"],
 },
 "enterprise-plus": {
 maxUsers: 99,
 maxInvoices: -1,
 maxWarehouses: 99,
 features: ["all"],
 },
};

/** گرفتن تنظیمات پیش‌فرض لایسنس یک پلن (با normalize نام‌های قدیمی) */
export function getLicenseDefaults(plan: string): LicenseDefaults {
 const normalized = normalizePlanName(plan) as PlanId;
 const base = LICENSE_DEFAULTS[normalized]?? LICENSE_DEFAULTS.free;
 // FIX(v12.1): ادغام پوشش‌های سوپرادمین (اگر در کش هستند)
 const ov = getCachedPlanOverrides()[normalized];
 if (ov) {
 return {
 maxUsers: ov.maxUsers?? base.maxUsers,
 maxInvoices: ov.maxInvoices?? base.maxInvoices,
 maxWarehouses: ov.maxWarehouses?? base.maxWarehouses,
 features: ov.features?? base.features,
 };
 }
 return base;
}

/**
 * FIX(SECURITY-C1) — تطبیق مبلغ پرداخت با قیمت واقعی پلن.
 * در تسویه پرداخت، مبلغ رکورد ذخیره‌شده باید دقیقاً با قیمت رسمی پلن
 * (با احتساب دوره: ماهانه = سالانه ÷ MONTHLY_PRICE_DIVISOR = ÷۱۰) برابر باشد؛
 * در غیر این‌صورت لایسنس صادر نمی‌شود.
 */
export function getPlanByPriceCheck(
 planId: string,
 amountRial: number,
 period: "monthly" | "yearly" = "yearly"
): { ok: boolean; expectedRial: number } {
 const plan = PLAN_BY_ID[planId as PlanId];
 if (!plan) return { ok: false, expectedRial: 0 };
 // پلن رایگان قابل خرید نیست
 if (plan.priceToman <= 0) return { ok: false, expectedRial: 0 };
 // #22 (v34-5): قیمت ماهانه از MONTHLY_PRICE_DIVISOR مشتق می‌شود (نه ÷۱۲)
 // تا ادعای «۲ ماه رایگانِ» پرداخت سالانه از دل داده درآید.
 const expectedRial =
 period === "monthly"
? monthlyPriceOfYearly(plan.priceToman) * 10
 : plan.priceRial;
 return { ok: amountRial === expectedRial, expectedRial };
}

// =====================================================================
// FIX(v12.1 — قابلیت جدید): پوشش محدودیت پلن‌ها از پنل سوپرادمین
// ---------------------------------------------------------------------
// سوپرادمین می‌تواند maxUsers/maxInvoices/maxWarehouses هر پلن را
// در SystemSettings (کلید: plan_overrides) تغییر دهد. این ماژول کش
// درون‌حافظه‌ای با TTL دارد و getEffectiveLicenseDefaults آن را با
// پیش‌فرض‌ها ادغام می‌کند.
// =====================================================================

export interface PlanOverride {
 maxUsers?: number;
 maxInvoices?: number;
 maxWarehouses?: number;
  /** لیست کامل قابلیت‌ها (جایگزین کامل پیش‌فرض) */
  features?: string[];
}
export type PlanOverridesMap = Record<string, PlanOverride>;

let planOverridesCache: PlanOverridesMap = {};
let planOverridesLoadedAt = 0;
const PLAN_OVERRIDES_TTL_MS = 30_000;

/** خواندن کش فعلی (بدون fetch) — برای مسیرهای sync */
export function getCachedPlanOverrides(): PlanOverridesMap {
 return planOverridesCache;
}

/**
 * بارگذاری async پوشش‌ها از SystemSettings با TTL — باید در مسیرهای
 * async (ساخت لایسنس/بررسی سهمیه) صدا زده شود.
 * FIX(9-a): سقف‌های v2 (plan_overrides_v2) هم خوانده و روی legacy ادغام
 * می‌شوند (v2 اولویت دارد) — features v2 فقط نمایشی است و روی توکن‌های
 * ماشینی لایسنس اعمال نمی‌شود.
 */
export async function getEffectiveLicenseDefaults(plan: string): Promise<LicenseDefaults> {
 const normalized = normalizePlanName(plan) as PlanId;
 const now = Date.now();
 if (now - planOverridesLoadedAt > PLAN_OVERRIDES_TTL_MS || !planOverridesLoadedAt) {
 try {
 const { db } = await import("@/lib/db");
 const [legacyRow, v2Row] = await Promise.all([
 db.systemSettings.findUnique({ where: { key: "plan_overrides" } }),
 db.systemSettings.findUnique({ where: { key: PLAN_OVERRIDES_V2_KEY } }),
 ]);
 const merged: PlanOverridesMap = {};
 // ۱) پوشش‌های legacy (توکن‌های ماشین + سقف‌ها) — مبنای اولیه
 if (legacyRow?.value) {
 try {
 const parsed = JSON.parse(legacyRow.value) as PlanOverridesMap;
 if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
 Object.assign(merged, parsed);
 }
 } catch {
 // JSON legacy نامعتبر → نادیده
 }
 }
 // ۲) سقف‌های v2 روی آن (اولویت بالاتر)
 if (v2Row?.value) {
 try {
 const v2 = sanitizePlanOverridesV2(JSON.parse(v2Row.value));
 for (const [pid, ov] of Object.entries(v2)) {
 const lim: PlanOverride = { ...(merged[pid] || {}) };
 if (ov.maxUsers !== undefined) lim.maxUsers = ov.maxUsers;
 if (ov.maxInvoices !== undefined) lim.maxInvoices = ov.maxInvoices;
 if (ov.maxWarehouses !== undefined) lim.maxWarehouses = ov.maxWarehouses;
 merged[pid] = lim;
 }
 } catch {
 // JSON v2 نامعتبر → نادیده (بدون کرش)
 }
 }
 planOverridesCache = merged;
 } catch {
 // DB error → پیش‌فرض‌ها استفاده می‌شوند
 }
 planOverridesLoadedAt = now;
 }
 return getLicenseDefaults(normalized);
}

/** اعمال فوری پوشش‌های جدید (بعد از ذخیره سوپرادمین) — کش را به‌روز می‌کند */
export function applyPlanOverrides(overrides: PlanOverridesMap): void {
 planOverridesCache = overrides;
 planOverridesLoadedAt = Date.now();
}

// =====================================================================
// FIX(9-a — ویرایش کامل پلن‌ها): لایه پوشش‌های v2 (قیمت/ویژگی/سقف)
// ---------------------------------------------------------------------
// سوپرادمین می‌تواند علاوه بر سقف‌ها، قیمت (تومان)، نام، توضیح، امکانات
// نمایشی، محبوب‌بودن و مخفی‌بودن هر پلن را در SystemSettings (کلید
// plan_overrides_v2) ویرایش کند. getEffectivePlans این پوشش‌ها را روی
// PLANS استاتیک اعمال می‌کند (کش درون‌حافظه‌ای ۶۰ ثانیه‌ای) — منبع واحد
// نمایش قیمت/ویژگی در سراسر سایت (صفحه قیمت، لندینگ، چک‌اوت، درگاه).
//
// نکته مهم: features در v2 «امکانات نمایشی» (متن فارسی صفحه قیمت) است؛
// توکن‌های ماشینی لایسنس همچنان از LICENSE_DEFAULTS می‌آیند (پوشش legacy
// plan_overrides همچنان روی آن‌ها اعمال می‌شود).
// =====================================================================

/** کلید SystemSettings برای پوشش‌های v2 */
export const PLAN_OVERRIDES_V2_KEY = "plan_overrides_v2";

export interface PlanOverrideV2 {
 /** نام نمایشی جدید (فارسی) */
 name?: string;
 /** توضیح جدید */
 description?: string;
 /** قیمت سالانه به تومان (۰ = رایگان) */
 priceToman?: number;
 /** امکانات نمایشی — هر خط یک مورد (جایگزین کامل پیش‌فرض) */
 features?: string[];
 /** نشان «محبوب‌ترین» */
 popular?: boolean;
 /** مخفی‌کردن از صفحه قیمت‌گذاری */
 hidden?: boolean;
 /** سقف کاربر (-1 = نامحدود) */
 maxUsers?: number;
 /** سقف فاکتور سالانه (-1 = نامحدود) */
 maxInvoices?: number;
 /** سقف انبار (-1 = نامحدود) */
 maxWarehouses?: number;
}
export type PlanOverridesV2Map = Record<string, PlanOverrideV2>;

/** حداکثر قیمت قابل تنظیم — ۱۰ میلیارد تومان */
export const MAX_PLAN_PRICE_TOMAN = 10_000_000_000;
/** حداکثر سقف قابل تنظیم برای کاربر/فاکتور/انبار */
const MAX_PLAN_LIMIT = 1_000_000;

/**
 * اعتبارسنجی/سقف‌گذاری یک عدد محدودیت: فقط عدد صحیح، -1 (نامحدود)
 * یا ≥ ۱ (تا ۱,۰۰۰,۰۰۰). مقدار نامعتبر → undefined (نادیده گرفته می‌شود).
 */
function clampPlanLimit(value: unknown): number | undefined {
 if (value === undefined || value === null || value === "") return undefined;
 const num = Number(value);
 if (!Number.isFinite(num) || !Number.isInteger(num)) return undefined;
 if (num === -1) return -1;
 if (num < 1) return undefined; // 0 نامعتبر است — یا -1 یا حداقل ۱
 return Math.min(num, MAX_PLAN_LIMIT);
}

/**
 * پاک‌سازی کامل نقشه پوشش‌های v2 — خروجی همیشه امن است:
 * فقط پلن‌های معتبر + فیلدهای clamp شده. ورودی نامعتبر → {} (بدون کرش).
 */
export function sanitizePlanOverridesV2(raw: unknown): PlanOverridesV2Map {
 const out: PlanOverridesV2Map = {};
 if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
 for (const [planId, value] of Object.entries(raw as Record<string, unknown>)) {
 if (!(planId in PLAN_BY_ID)) continue; // فقط پلن‌های معتبر
 if (!value || typeof value !== "object") continue;
 const v = value as Record<string, unknown>;
 const clean: PlanOverrideV2 = {};
 if (typeof v.name === "string" && v.name.trim()) {
 clean.name = v.name.trim().slice(0, 60);
 }
 if (typeof v.description === "string" && v.description.trim()) {
 clean.description = v.description.trim().slice(0, 300);
 }
 if (v.priceToman !== undefined && v.priceToman !== null && v.priceToman !== "") {
 const num = Number(v.priceToman);
 if (Number.isFinite(num) && num >= 0) {
 clean.priceToman = Math.min(Math.round(num), MAX_PLAN_PRICE_TOMAN);
 }
 }
 if (Array.isArray(v.features)) {
 const feats = v.features
 .filter((f): f is string => typeof f === "string")
 .map((f) => f.trim().slice(0, 200))
 .filter(Boolean)
 .slice(0, 50);
 if (feats.length > 0) clean.features = feats;
 }
 if (typeof v.popular === "boolean") clean.popular = v.popular;
 if (typeof v.hidden === "boolean") clean.hidden = v.hidden;
 const maxUsers = clampPlanLimit(v.maxUsers);
 if (maxUsers !== undefined) clean.maxUsers = maxUsers;
 const maxInvoices = clampPlanLimit(v.maxInvoices);
 if (maxInvoices !== undefined) clean.maxInvoices = maxInvoices;
 const maxWarehouses = clampPlanLimit(v.maxWarehouses);
 if (maxWarehouses !== undefined) clean.maxWarehouses = maxWarehouses;
 if (Object.keys(clean).length > 0) out[planId] = clean;
 }
 return out;
}

/** اعمال یک پوشش v2 روی پلن پایه — priceRial همیشه از priceToman محاسبه می‌شود */
function applyPlanOverrideV2(base: Plan, ov: PlanOverrideV2): Plan {
 const merged: Plan = { ...base };
 if (ov.name !== undefined) merged.name = ov.name;
 if (ov.description !== undefined) merged.description = ov.description;
 if (ov.priceToman !== undefined) {
 merged.priceToman = ov.priceToman;
 merged.priceRial = ov.priceToman * 10;
 }
 if (ov.features !== undefined) merged.features = ov.features;
 if (ov.popular !== undefined) merged.popular = ov.popular;
 if (ov.hidden !== undefined) merged.hidden = ov.hidden;
 if (ov.maxUsers !== undefined) merged.maxUsers = ov.maxUsers;
 if (ov.maxInvoices !== undefined) merged.maxInvoices = ov.maxInvoices;
 if (ov.maxWarehouses !== undefined) merged.maxWarehouses = ov.maxWarehouses;
 return merged;
}

let effectivePlansCache: Plan[] | null = null;
let effectivePlansLoadedAt = 0;
/** جلوگیری از بارگذاری موازی (dogpile) — همه فراخوان‌های هم‌زمان یک Promise می‌گیرند */
let effectivePlansLoading: Promise<Plan[]> | null = null;
const EFFECTIVE_PLANS_TTL_MS = 60_000;

/**
 * پلن‌های مؤثر — PLANS استاتیک + پوشش‌های v2 سوپرادمین.
 * - کش درون‌حافظه‌ای ۶۰ ثانیه‌ای
 * - JSON نامعتبر → پوشش‌ها بی‌صدا نادیده گرفته می‌شوند (هرگز کرش نمی‌کند)
 * - خطای DB → مقادیر استاتیک برگردانده می‌شوند
 */
export async function getEffectivePlans(): Promise<Plan[]> {
 const now = Date.now();
 if (effectivePlansCache && now - effectivePlansLoadedAt <= EFFECTIVE_PLANS_TTL_MS) {
 return effectivePlansCache;
 }
 if (effectivePlansLoading) return effectivePlansLoading;
 effectivePlansLoading = (async () => {
 try {
 let overrides: PlanOverridesV2Map = {};
 try {
 const { db } = await import("@/lib/db");
 const row = await db.systemSettings.findUnique({
 where: { key: PLAN_OVERRIDES_V2_KEY },
 });
 if (row?.value) {
 overrides = sanitizePlanOverridesV2(JSON.parse(row.value));
 }
 } catch {
 overrides = {}; // JSON نامعتبر یا خطای DB → بدون پوشش
 }
 // #22 (v34-5) — اعمال پله‌های افزایش قیمت تدریجی روی قیمت نهایی هر پلن
 // (بعد از پوشش‌های v2) — منبع واحد: صفحه قیمت، چک‌اوت و گزارش‌ها همه
 // همین قیمت پله‌شده را می‌بینند. گرد شدن به ۱۰ هزار تومان.
 effectivePlansCache = PLANS.map((p) => {
 const ov = overrides[p.id];
 const merged = ov ? applyPlanOverrideV2(p, ov) : { ...p };
 const stepped = applyPriceSteps(merged.priceToman);
 if (stepped !== merged.priceToman) {
 merged.priceToman = stepped;
 merged.priceRial = stepped * 10;
 }
 return merged;
 });
 } catch {
 effectivePlansCache = PLANS.map((p) => ({ ...p }));
 } finally {
 effectivePlansLoadedAt = Date.now();
 effectivePlansLoading = null;
 }
 return effectivePlansCache;
 })();
 return effectivePlansLoading;
}

/** بی‌اعتبار کردن کش پلن‌های مؤثر — بعد از هر ذخیره سوپرادمین صدا زده شود */
export function invalidateEffectivePlansCache(): void {
 effectivePlansCache = null;
 effectivePlansLoadedAt = 0;
}

/** دریافت پلن مؤثر با id (با normalize نام‌های قدیمی) */
export async function getEffectivePlan(planId: string): Promise<Plan | undefined> {
 const normalized = normalizePlanName(planId) as PlanId;
 const plans = await getEffectivePlans();
 return plans.find((p) => p.id === normalized);
}

/**
 * FIX(9-a): نسخه async ِ getPlanByPriceCheck با قیمت مؤثر — این نسخه در تمام
 * مسیرهای تسویه/اعتبارسنجی پرداخت استفاده می‌شود تا قیمت ویرایش‌شدهٔ
 * سوپرادمین واقعاً در چک‌اوت اعمال شود (نه قیمت استاتیک کد).
 */
export async function getPlanByPriceCheckEffective(
 planId: string,
 amountRial: number,
 period: "monthly" | "yearly" = "yearly"
): Promise<{ ok: boolean; expectedRial: number }> {
 const plan = await getEffectivePlan(planId);
 if (!plan) return { ok: false, expectedRial: 0 };
 // پلن رایگان قابل خرید نیست
 if (plan.priceToman <= 0) return { ok: false, expectedRial: 0 };
 // #22 (v34-5): قیمت ماهانه از MONTHLY_PRICE_DIVISOR (منبع واحد) مشتق می‌شود
 const expectedRial =
 period === "monthly"
 ? monthlyPriceOfYearly(plan.priceToman) * 10
 : plan.priceRial;
 return { ok: amountRial === expectedRial, expectedRial };
}

/**
 * نقشه قیمت مؤثر (id → تومان) — برای گزارش‌های درآمدی/تحلیلی سمت سرور
 * که قبلاً از PLAN_PRICES_TOMAN استاتیک می‌خواندند.
 */
export async function getEffectivePlanPricesToman(): Promise<Record<string, number>> {
 const plans = await getEffectivePlans();
 return plans.reduce(
 (acc, p) => {
 acc[p.id] = p.priceToman;
 return acc;
 },
 {} as Record<string, number>
 );
}

/**
 * نرمال‌سازی نام پلن — یکپارچه‌سازی نام‌های قدیمی و جدید.
 *
 * نگاشت (idهای اصلی رنتال: mini/free/basic/pro/enterprise/enterprise-plus):
 * starter → free (میراث تاریخی)
 * business/accountant/growth → pro
 * enterprise-plus → enterprise-plus (پلن «اختصاصی»)
 * mini/free/basic/pro/enterprise بدون تغییر
 *
 * رشته‌های ناشناخته بدون تغییر بازمی‌گردند تا در صورت داده‌ی کثیف، کرش نکنیم.
 */
export function normalizePlanName(plan: string | undefined | null): string {
 if (!plan) return "free";
 const aliases: Record<string, string> = {
 starter: "free",
 business: "pro",
 accountant: "pro",
 growth: "pro", // نام انگلیسی پلن «رشد»
 enterprise: "enterprise",
 "enterprise-plus": "enterprise-plus", // پلن «اختصاصی» — قرارداد توافقی
 free: "free",
 basic: "basic",
 pro: "pro",
 mini: "mini", // v35.4 — پلن مینی پس از پایان تریال
 };
 return aliases[plan]?? plan;
}

/** دریافت پلن با id */
export function getPlan(id: string): Plan | undefined {
 return PLAN_BY_ID[id as PlanId];
}

/** دریافت نام فارسی پلن */
export function getPlanName(id: string): string {
 return PLAN_BY_ID[id as PlanId]?.name?? id;
}

/** تبدیل تومان به ریال */
export function tomanToRial(toman: number): number {
 return toman * 10;
}

/** تبدیل ریال به تومان */
export function rialToToman(rial: number): number {
 return Math.round(rial / 10);
}

/** فرمت‌بندی مبلغ تومان با جداکننده هزارگان فارسی */
export function formatToman(amount: number): string {
 if (amount === 0) return "رایگان";
 return amount.toLocaleString("fa-IR") + " تومان";
}

/** فرمت‌بندی مبلغ ریال با جداکننده هزارگان فارسی */
export function formatRial(amount: number): string {
 if (amount === 0) return "رایگان";
 return amount.toLocaleString("fa-IR") + " ریال";
}

/** فرمت‌بندی مبلغ کوتاه (مثلا ۷.۹ م تومان) */
export function formatTomanShort(amount: number): string {
 if (amount === 0) return "رایگان";
 if (amount >= 1_000_000) {
 return (amount / 1_000_000).toLocaleString("fa-IR", { maximumFractionDigits: 1 }) + " م تومان";
 }
 if (amount >= 1_000) {
 return (amount / 1_000).toLocaleString("fa-IR", { maximumFractionDigits: 0 }) + " هزار تومان";
 }
 return amount.toLocaleString("fa-IR") + " تومان";
}

/**
 * ابزار کمکی برای ساخت data-attribute رنگ پلن (Tailwind)
 */
export function planAccentClasses(accent: Plan["accent"]): {
 badge: string;
 border: string;
 button: string;
 glow: string;
} {
 const map = {
 slate: {
 badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
 border: "border-slate-200 dark:border-slate-800",
 button: "bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900",
 glow: "shadow-slate-200/50 dark:shadow-slate-900/50",
 },
 emerald: {
 badge: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
 border: "border-teal-200 dark:border-teal-900",
 button: "bg-teal-600 hover:bg-teal-700 text-white",
 glow: "shadow-teal-200/50 dark:shadow-teal-900/50",
 },
 violet: {
 badge: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
 border: "border-violet-300 dark:border-violet-800",
 button: "bg-violet-600 hover:bg-violet-700 text-white",
 glow: "shadow-violet-300/50 dark:shadow-violet-900/50",
 },
 amber: {
 badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
 border: "border-amber-200 dark:border-amber-900",
 button: "bg-amber-500 hover:bg-amber-600 text-white",
 glow: "shadow-amber-200/50 dark:shadow-amber-900/50",
 },
 };
 return map[accent];
}
