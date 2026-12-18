// ============================================================
// plan-comparison-data — ماتریس مقایسهٔ ساختاریافتهٔ پلن‌های رنتال
// ============================================================
// دادهٔ ماتریسی feature-by-feature برای صفحهٔ تعاملی /compare-plans.
// هر ردیف = یک قابلیت؛ هر سلول = وضعیت آن قابلیت در پلن (شروع/رشد/سازمانی).
// قیمت‌ها به‌صورت داینامیک از useEffectivePlans می‌آیند (قابل‌ویرایش سوپرادمین) —
// این فایل فقط توصیف قابلیت‌ها است، نه قیمت.
// رنتال (Task 2-c): قابلیت‌ها به حوزهٔ اجارهٔ تجهیزات بازنویسی شدند
// (تجهیزات/شعب/رزرو/ودیعه/تعمیرات/سودآوری — به‌جای فاکتور/انبار/مودیان).
// ============================================================

export type CellValue =
  | { kind: "bool"; ok: boolean }
  | { kind: "text"; label: string }
  | { kind: "number"; value: number; suffix?: string; unlimited?: boolean };

export interface ComparisonRow {
  /** شناسهٔ یکتا */
  id: string;
  /** عنوان فارسی قابلیت */
  label: string;
  /** توضیح کوتاه (tooltip) */
  hint?: string;
  /** سلول‌ها به‌ترتیب: شروع / رشد / سازمانی */
  cells: [CellValue, CellValue, CellValue];
}

export interface ComparisonGroup {
  id: string;
  /** عنوان گروه */
  title: string;
  /** آیکن گروه (نام lucide — در کامپوننت مپ می‌شود) */
  icon: string;
  rows: ComparisonRow[];
}

const no = (): CellValue => ({ kind: "bool", ok: false });
const yes = (): CellValue => ({ kind: "bool", ok: true });
const txt = (label: string): CellValue => ({ kind: "text", label });
const num = (value: number, suffix?: string, unlimited = false): CellValue => ({
  kind: "number",
  value,
  suffix,
  unlimited,
});

export const COMPARISON_GROUPS: ComparisonGroup[] = [
  {
    id: "capacity",
    title: "ظرفیت و کاربران",
    icon: "Users",
    rows: [
      {
        id: "users",
        label: "تعداد کاربر هم‌زمان",
        hint: "اپراتور رزرو، مدیر شعبه و حسابداری که هم‌زمان وارد سیستم می‌شوند",
        cells: [num(2, "کاربر"), num(5, "کاربر"), num(15, "کاربر")],
      },
      {
        id: "branches",
        label: "تعداد شعبه",
        hint: "هر شعبه تجهیزات، مشتریان و گزارش مستقل خود را دارد",
        cells: [num(1, "شعبه"), num(1, "شعبه"), num(3, "شعبه")],
      },
      {
        id: "equipment",
        label: "سقف تجهیزات",
        hint: "تعداد تجهیز قابل تعریف در کاتالوگ ناوگان — سقف اعمال‌شده در سرور",
        cells: [num(50, "تجهیز"), num(250, "تجهیز"), num(1000, "تجهیز")],
      },
      {
        id: "reservations",
        label: "سقف رزرو سالانه",
        hint: "رزرو و اجارهٔ ثبت‌شده — سقف اعمال‌شده در سرور",
        cells: [num(600, "رزرو"), num(3000, "رزرو"), num(12000, "رزرو")],
      },
    ],
  },
  {
    id: "rental-core",
    title: "اجاره و عملیات",
    icon: "CalendarDays",
    rows: [
      {
        id: "catalog",
        label: "کاتالوگ تجهیزات با QR Code",
        hint: "تعریف تجهیز با نرخ روزانه/ساعتی، ودیعه و وضعیت",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "reservations-calendar",
        label: "رزرو و تقویم اجاره",
        hint: "تقویم شمسی موجودی: رنگ تجهیز در هر روز (آزاد/رزرو/اجاره/تعمیرات)",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "contracts",
        label: "قرارداد اجاره قابل چاپ و امضا",
        hint: "قالب کامل قرارداد با امضای دیجیتال روی canvas",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "delivery",
        label: "ثبت تحویل و بازگشت",
        hint: "گزارش وضعیت قبل/بعد، کارنامه و عکس تجهیز",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "late-fee",
        label: "محاسبهٔ دیرکرد (۱٫۵ برابر نرخ روزانه)",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "deposits",
        label: "مدیریت ودیعه و خسارت",
        hint: "ثبت ودیعه، بازگشت ودیعه و کسر خسارت از قرارداد",
        cells: [no(), yes(), yes()],
      },
    ],
  },
  {
    id: "maintenance",
    title: "تعمیرات و نگهداری",
    icon: "Wrench",
    rows: [
      {
        id: "maintenance-records",
        label: "ثبت تعمیرات و هزینه‌ها",
        hint: "تاریخچهٔ تعمیر هر تجهیز با هزینه و تعمیرکار",
        cells: [no(), yes(), yes()],
      },
      {
        id: "service-schedule",
        label: "سرویس دوره‌ای و یادآوری",
        hint: "nextServiceAt خودکار +90 روز پس از هر سرویس و هشدار سرسید",
        cells: [no(), yes(), yes()],
      },
      {
        id: "damage",
        label: "ثبت خسارت و پیگیری تعمیر",
        hint: "خسارت ثبت‌شده در بازگشت → پیشنهاد خودکار رکورد تعمیر",
        cells: [no(), yes(), yes()],
      },
      {
        id: "equipment-status",
        label: "وضعیت لحظه‌ای تجهیز",
        hint: "آزاد / اجاره‌داده / رزروشده / تعمیرات / آسیب‌دیده / از رده خارج",
        cells: [yes(), yes(), yes()],
      },
    ],
  },
  {
    id: "insights",
    title: "گزارش و تحلیل سودآوری",
    icon: "BarChart3",
    rows: [
      {
        id: "reports-basic",
        label: "گزارش مالی پایه",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "asset-roi",
        label: "سودآوری هر تجهیز (ROI)",
        hint: "درآمد کل، درصد استفاده، دورهٔ بازگشت سرمایه و برچسب کم‌بازده",
        cells: [no(), yes(), yes()],
      },
      {
        id: "utilization",
        label: "درصد استفاده و بهره‌برداری ناوگان",
        cells: [no(), yes(), yes()],
      },
      {
        id: "reports-advanced",
        label: "گزارش‌های مدیریتی پیشرفته",
        cells: [no(), yes(), yes()],
      },
      {
        id: "branch-pnl",
        label: "گزارش سود و زیان هر شعبه",
        cells: [no(), no(), yes()],
      },
    ],
  },
  {
    id: "customers",
    title: "مشتریان و ارتباطات",
    icon: "Users2",
    rows: [
      {
        id: "crm",
        label: "مدیریت مشتریان و سوابق اجاره",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "sms-reminders",
        label: "پیامک یادآوری سررسید",
        hint: "یادآوری خودکار پایان اجاره و سررسید بازگشت تجهیز",
        cells: [no(), yes(), yes()],
      },
      {
        id: "customer-history",
        label: "تاریخچهٔ اجارهٔ هر مشتری",
        cells: [yes(), yes(), yes()],
      },
    ],
  },
  {
    id: "organization",
    title: "سازمان و چندشعبه‌ای",
    icon: "Building2",
    rows: [
      {
        id: "multi-branch",
        label: "مدیریت چند شعبه",
        hint: "شعب مستقل با تجهیزات و مدیر اختصاصی",
        cells: [no(), no(), yes()],
      },
      {
        id: "branch-transfer",
        label: "انتقال تجهیزات بین شعب",
        cells: [no(), no(), yes()],
      },
      {
        id: "permissions",
        label: "سطح دسترسی پیشرفته",
        hint: "نقش‌های چندلایه برای اپراتور/حسابدار/مدیر شعبه",
        cells: [no(), no(), yes()],
      },
    ],
  },
  {
    id: "tech",
    title: "فنی و یکپارچه‌سازی",
    icon: "Server",
    rows: [
      {
        id: "mobile",
        label: "اپ موبایل + PWA",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "api",
        label: "REST API + Webhook",
        cells: [no(), no(), yes()],
      },
      {
        id: "accounting-integration",
        label: "اتصال به حسابداری",
        hint: "انتقال خودکار درآمد اجاره به سیستم حسابداری",
        cells: [no(), no(), yes()],
      },
      {
        id: "custom-dashboard",
        label: "داشبورد مدیریتی اختصاصی",
        cells: [no(), no(), yes()],
      },
      {
        id: "custom-module",
        label: "توسعهٔ ماژول سفارشی",
        hint: "ساخت ماژول اختصاصی متناسب با فرآیند اجارهٔ شما (پلن اختصاصی)",
        cells: [no(), no(), txt("در پلن اختصاصی")],
      },
      {
        id: "backup",
        label: "بکاپ ابری رمزنگاری‌شده",
        cells: [txt("روزانه"), txt("روزانه"), yes()],
      },
    ],
  },
  {
    id: "support",
    title: "پشتیبانی",
    icon: "LifeBuoy",
    rows: [
      {
        id: "email",
        label: "پشتیبانی ایمیلی",
        cells: [yes(), yes(), yes()],
      },
      {
        id: "phone",
        label: "پشتیبانی اولویت‌دار",
        cells: [no(), yes(), yes()],
      },
      {
        id: "dedicated",
        label: "مدیر اختصاصی حساب + SLA",
        cells: [no(), no(), yes()],
      },
      {
        id: "sla",
        label: "زمان پاسخ‌گویی",
        cells: [txt("۴۸ ساعت"), txt("۲۴ ساعت"), txt("۲ ساعت")],
      },
    ],
  },
];

/* ============================================================
 * راهنمای انتخاب پلن — ۴ پرسش کوتاه (رنتال)
 * ============================================================ */

export interface PlanQuizQuestion {
  id: string;
  question: string;
  hint?: string;
  options: { label: string; score: { basic?: number; pro?: number; enterprise?: number } }[];
}

export const PLAN_QUIZ: PlanQuizQuestion[] = [
  {
    id: "volume",
    question: "حجم رزروهای شما در ماه چقدر است؟",
    hint: "اجاره‌های ثبت‌شده — تخمینی کافی است",
    options: [
      { label: "کمتر از ۵۰ رزرو", score: { basic: 2 } },
      { label: "۵۰ تا ۲۵۰ رزرو", score: { basic: 1, pro: 2 } },
      { label: "۲۵۰ تا ۱٬۰۰۰ رزرو", score: { pro: 2 } },
      { label: "بیش از ۱٬۰۰۰ یا نامحدود", score: { pro: 1, enterprise: 2 } },
    ],
  },
  {
    id: "team",
    question: "چند نفر با سیستم کار می‌کنند؟",
    options: [
      { label: "۱ تا ۲ نفر", score: { basic: 2 } },
      { label: "۳ تا ۵ نفر", score: { basic: 1, pro: 2 } },
      { label: "۶ نفر یا بیشتر / چند شعبه", score: { enterprise: 2, pro: 1 } },
    ],
  },
  {
    id: "fleet",
    question: "ناوگان شما چند تجهیز دارد؟",
    hint: "تجهیزات قابل اجاره — دوربین، صدا، لیفتراک، سازه و…",
    options: [
      { label: "کمتر از ۵۰ تجهیز", score: { basic: 2 } },
      { label: "۵۰ تا ۲۵۰ تجهیز", score: { basic: 1, pro: 2 } },
      { label: "بیش از ۲۵۰ تجهیز", score: { pro: 1, enterprise: 2 } },
    ],
  },
  {
    id: "needs",
    question: "کدام‌یک برای شما حیاتی است؟",
    hint: "مهم‌ترین نیازتان را انتخاب کنید",
    options: [
      { label: "رزرو، قرارداد و فاکتور ساده", score: { basic: 2 } },
      { label: "ودیعه، تعمیرات و سودآوری هر تجهیز", score: { pro: 2 } },
      { label: "چند شعبه / API / اتصال به حسابداری", score: { enterprise: 2 } },
    ],
  },
];

/** امتیاز نهایی → پلن پیشنهادی */
export function recommendPlan(
  answers: number[] // اندیس گزینهٔ انتخابی هر پرسش
): { id: "basic" | "pro" | "enterprise"; reason: string } {
  const scores = { basic: 0, pro: 0, enterprise: 0 };
  PLAN_QUIZ.forEach((q, i) => {
    const opt = q.options[answers[i] ?? 0];
    if (!opt) return;
    scores.basic += opt.score.basic ?? 0;
    scores.pro += opt.score.pro ?? 0;
    scores.enterprise += opt.score.enterprise ?? 0;
  });

  const winner = (Object.keys(scores) as (keyof typeof scores)[]).reduce((a, b) =>
    scores[a] >= scores[b] ? a : b
  );

  const reasons: Record<string, string> = {
    basic: "حجم ناوگان و رزروهای شما با پلن شروع جواب می‌دهد — بعداً هم بدون از دست دادن داده می‌توانید ارتقا دهید.",
    pro: "ترکیب نیازهای شما (تعمیرات، ودیعه یا سودآوری تجهیزات) دقیقاً منطق پلن رشد است — محبوب‌ترین انتخاب کسب‌وکارهای اجاره‌ای.",
    enterprise: "ساختار شما (چند شعبه، تیم بزرگ یا نیاز به API) نیاز به امکانات سازمانی دارد — با تیم فروش هم می‌توانید دربارهٔ شرایط اختصاصی صحبت کنید.",
  };

  return { id: winner, reason: reasons[winner] };
}

/** تعداد کل ردیف‌های مقایسه — برای آمار صفحه */
export const TOTAL_COMPARISON_ROWS = COMPARISON_GROUPS.reduce(
  (sum, g) => sum + g.rows.length,
  0
);
