import type { Metadata } from "next";
import Link from "next/link";
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  SITE_URL,
  type FaqItem,
} from "@/lib/seo";
import { HubArticle } from "@/lib/hub-article";
import { calculatorsArticleHtml, calculatorsFaqs } from "@/lib/hub-content/calculators";
import { TaxCalculatorSection } from "@/components/tax-calculator-section";
import { NewsletterWidget } from "@/components/newsletter-widget";
import { EmbedNotice } from "@/components/embed/embed-notice";
import { ScrollProgress } from "@/components/ux/scroll-progress";
import { Badge } from "@/components/ui/badge";
import { CalculatorsHubGrid, type HubTool } from "@/components/calculators/calculators-hub-grid";
import {
  Activity,
  ArrowRight,
  Calculator,
  ChevronLeft,
  FileCheck2,
  PiggyBank,
  Receipt,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";

const title = "ابزارهای رایگان مدیریت کسب‌وکار اجاره | رنتال"; // REBRAND(رنتال): پسوند برند از قالب layout می‌آید
const description =
  "ابزارهای رایگان مدیریت کسب‌وکار اجاره تجهیزات: قیمت‌گذاری اجاره، بودجه گوگل ادز، ارزش لید، ودیعه و خسارت، بازگشت سرمایه، نقطهٔ سربه‌سر و استهلاک — بدون ثبت‌نام، با محاسبهٔ لحظه‌ای در مرورگر.";
const url = `${SITE_URL}/calculators`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent(interpolateBrand("ابزارهای رنتال", brand))}&type=listing`;
  return {
    // FIX(T5-SEO): absolute — عنوان خودش «رنتال» دارد؛ قالب layout برند را
    // دوباره نمی‌چسباند (جلوگیری از «... | رنتال | رنتال»).
    title: { absolute: interpolateBrand(title, brand) },
    description: interpolateBrand(description, brand),
    keywords: [
      "ابزارهای رایگان مدیریت کسب و کار اجاره",
      "ابزارهای رایگان اجاره تجهیزات",
      "ماشین حساب اجاره تجهیزات",
      "قیمت گذاری اجاره تجهیزات",
      "ماشین حساب بودجه گوگل ادز",
      "محاسبه LTV و CAC",
      "ماشین حساب ودیعه اجاره",
      "محاسبه بازگشت سرمایه تجهیزات اجاره‌ای",
      "محاسبه نقطه سربه سر",
      "محاسبه استهلاک تجهیزات",
      "رنتال",
    ].map((k) => interpolateBrand(k, brand)),
    alternates: { canonical: url },
    openGraph: {
      title: interpolateBrand(title, brand),
      description: interpolateBrand(description, brand),
      url,
      type: "website",
      locale: "fa_IR",
      siteName: interpolateBrand("رنتال", brand),
      images: [{ url: ogImage, width: 1200, height: 630, alt: interpolateBrand(title, brand) }],
    },
    twitter: { card: "summary_large_image", title: interpolateBrand(title, brand), description: interpolateBrand(description, brand), images: [ogImage] },
    robots: { index: true, follow: true },
  };
}

/* ---------------- دادهٔ ساختاریافته ---------------- */

// WebApplication — ابزار تعاملی (برای نتایج غنی گوگل/AI)
const webAppSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${url}#app`,
  name: "مرکز ابزارهای رایگان اجاره تجهیزات رنتال",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true, // Task 7-هـ (۲): ابزارِ این صفحه رایگان است اما قیمت 0 گمراه‌کننده بود (SaaS پولی است)
  featureList: [
    "ماشین‌حساب قیمت‌گذاری اجاره تجهیزات (نرخ روزانه/هفتگی/ماهانه + فصل اوج و مرده)",
    "ماشین‌حساب بودجه گوگل ادز (سقف CPC، برنامه‌ریز کلیدواژه و مقایسهٔ A/B)",
    "ماشین‌حساب ارزش لید و نسبت LTV به CAC با نمودار بازگشت",
    "ماشین‌حساب ودیعه و خسارت با شبیه‌ساز تسویه",
    "ماشین‌حساب بازگشت سرمایهٔ تجهیزات اجاره‌ای (ROI)",
    "ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره",
    "ماشین‌حساب استهلاک تجهیزات (خط مستقیم / نزولی)",
    "سنجش سلامت مالی با ۱۰ سنجهٔ استاندارد",
    "ماشین‌حساب‌های مالیاتی (حقوق، ارزش افزوده، عملکرد)",
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "مرکز ابزارهای اجاره تجهیزات", url },
]);

const faqSchema = generateFaqSchema(calculatorsFaqs as FaqItem[]);

/* ---------------- ابزارهای تخصصی اجاره (۷ ابزار — جستجو و فیلتر سمت کلاینت) ---------------- */

const RENTAL_TOOLS: HubTool[] = [
  {
    href: "/calculators/rental-pricing",
    iconKey: "tag",
    title: "ماشین‌حساب قیمت‌گذاری اجاره",
    calculates:
      "نرخ روزانه، هفتگی و ماهانهٔ اجاره با فرمول شش‌عاملی (استهلاک، نرخ استفاده، نگهداری، سربار، حاشیهٔ هدف) + نرخ فصل اوج و مرده، روزهای سربه‌سر، سود سالانه و نمودار حساسیت به نرخ استفاده",
    who: "صاحب ناوگانی که نرخ اجارهٔ دستگاه جدید را می‌گذارد",
    category: "قیمت‌گذاری",
    keywords: "قیمت اجاره نرخ روزانه هفتگی ماهانه قیمت‌گذاری فصل اوج",
    isNew: true,
  },
  {
    href: "/calculators/rental-days",
    iconKey: "calendarCheck",
    title: "ماشین‌حساب عمیق روزهای اجاره",
    calculates:
      "شمارش اجاره فقط با روز کاری (بدون پنجشنبه، جمعه و تعطیلات رسمی)، قاعدهٔ «محاسبه از فردا»، توالی روزانه/هفتگی/ماهانه با درصد افزایش پله‌ای و ضریب قیمت مستقل هر دستگاه + جدول ریز روزها برای ضمیمهٔ قرارداد",
    who: "اجاره‌دهنده‌ای که می‌خواهد مبلغ قرارداد دقیق و بی‌بحث باشد",
    category: "قیمت‌گذاری",
    keywords: "روز کاری اجاره محاسبه از فردا توالی پله ای اجاره ژنراتور اجاره تجهیزات",
    isNew: true,
  },
  {
    href: "/calculators/google-ads-budget",
    iconKey: "megaphone",
    title: "ماشین‌حساب بودجه گوگل ادز",
    calculates:
      "حداکثر هزینهٔ هر کلیک (CPC سربه‌سر)، برنامه‌ریز بودجه در سطح کلیدواژه با CPC واقعی ۱۴۰۵، قیف کلیک ← لید ← مشتری با نرخ‌های قابل تنظیم، سه سناریو و مقایسهٔ A/B دو بودجه با سود خالص و ROAS",
    who: "مدیری که قبل از تبلیغ کردن می‌خواهد سقف سودآور را بداند",
    category: "بازاریابی و فروش",
    keywords: "گوگل ادز تبلیغات کلیک بودجه cpc کمپین لید",
    isNew: true,
  },
  {
    href: "/calculators/lead-value",
    iconKey: "users",
    title: "ماشین‌حساب ارزش لید (LTV/CAC)",
    calculates:
      "ارزش طول عمر مشتری (LTV) با قراردادهای تکراری اجاره، هزینهٔ جذب (CAC)، نسبت سالم LTV به CAC با وضعیت‌بندی رنگی، دورهٔ بازگشت هزینهٔ جذب و نمودار payback",
    who: "تصمیم‌گیر بودجهٔ بازاریابی و فروش",
    category: "بازاریابی و فروش",
    keywords: "ارزش لید ltv cac مشتری بازاریابی ارزش طول عمر",
    isNew: true,
  },
  {
    href: "/calculators/deposit",
    iconKey: "shield",
    title: "ماشین‌حساب ودیعه و خسارت",
    calculates:
      "ودیعهٔ پیشنهادی هر قرارداد با منطق دو-مبنای ارزش و ریسک + شبیه‌ساز تسویهٔ خسارت (کسر از ودیعه، بازپرداخت، کسری)، جدول ۵ سناریو و پیش‌نویس رسید قابل چاپ با تاریخ شمسی",
    who: "هر شرکت اجاره‌ای که ودیعه می‌گیرد و خسارت می‌بیند",
    category: "قرارداد و ودیعه",
    keywords: "ودیعه خسارت چک تضمین تسویه سپرده",
    isNew: true,
  },
  {
    href: "/calculators/roi",
    iconKey: "trending",
    title: "ماشین‌حساب بازگشت سرمایه تجهیزات",
    calculates:
      "دورهٔ بازگشت سرمایه به ماه و سال، بازدهی سالانهٔ سرمایه، ارزش اسقاط و سود کل دورهٔ نگهداری + نمودار جریان نقدی تجمعی که نشان می‌دهد پول شما چه زمانی برمی‌گردد",
    who: "مدیری که تصمیم خرید دستگاه بعدی را عددی می‌خواهد",
    category: "مالی و سرمایه‌گذاری",
    keywords: "بازگشت سرمایه roi دوره بازگشت اسقاط سود سرمایه",
    isNew: true,
  },
  {
    href: "/calculators/break-even",
    iconKey: "scale",
    title: "ماشین‌حساب نقطهٔ سربه‌سر ناوگان",
    calculates:
      "روزهای سربه‌سر ماهانه از هزینهٔ ثابت و حاشیهٔ مشارکت، سهم هزینهٔ ثابت و سربه‌سر هر تجهیز، نرخ استفادهٔ سربه‌سر کل ناوگان، حاشیهٔ ایمنی و نمودار کلاسیک تلاقی درآمد و هزینه",
    who: "مدیری که می‌خواهد بداند ماهانه چند روز اجاره ضرر نمی‌کند",
    category: "مالی و سرمایه‌گذاری",
    keywords: "نقطه سربه سر حاشیه مشارکت هزینه ثابت حاشیه ایمنی",
    isNew: true,
  },
  {
    href: "/calculators/depreciation",
    iconKey: "wrench",
    title: "ماشین‌حساب استهلاک تجهیزات",
    calculates:
      "استهلاک سالانه و ماهانه با روش خط مستقیم یا نزولی متراکم (۲×)، جدول سال‌به‌سال با برچسب سال شمسی، ارزش دفتری و نمودار — آمادهٔ دفتر دارایی‌ها",
    who: "صاحب ناوگان و حسابدار شرکت اجاره‌ای",
    category: "حسابداری و مالیات",
    keywords: "استهلاک ارزش دفتری خط مستقیم نزولی عمر مفید اسقاط",
    isNew: true,
  },
];

const RENTAL_TOOL_CATEGORIES = ["قیمت‌گذاری", "بازاریابی و فروش", "قرارداد و ودیعه", "مالی و سرمایه‌گذاری", "حسابداری و مالیات"];

/* ---------------- ابزارهای مالی و صورتحساب (کارت‌های فرعی) ---------------- */

const FINANCE_TOOLS = [
  {
    href: "/financial-health",
    icon: Activity,
    title: "سنجش سلامت مالی",
    desc: "امتیاز ۰ تا ۱۰۰ از ۱۰ سنجهٔ استاندارد مالی کسب‌وکار اجاره‌ای",
    external: false,
  },
  {
    href: "/roi-calculator",
    icon: TrendingUp,
    title: "بازگشت سرمایهٔ نرم‌افزار (ROI)",
    desc: "صرفه‌جویی سالانهٔ خودکارسازی مدیریت اجاره با قیمت واقعی پلن‌ها",
    external: false,
  },
  {
    href: "#tax-calculator",
    icon: Receipt,
    title: "ماشین‌حساب مالیات ۱۴۰۴",
    desc: "حقوق پلکانی، ارزش افزوده (خروجی − ورودی) و عملکرد مشاغل + تقویم زندهٔ سررسیدها",
    external: false,
  },
  {
    href: "/moadian-invoice",
    icon: FileCheck2,
    title: "آزمایشگاه صورتحساب مودیان",
    desc: "ساخت و ارسال آزمایشی صورتحساب الکترونیکی با nonce واقعی و کدهای خطا",
    external: false,
  },
  {
    href: "/embed/profit-calculator",
    icon: PiggyBank,
    title: "ماشین‌حساب سود و حاشیه",
    desc: "سود ناخالص/خالص، نقطهٔ سربه‌سر و جدول سه سناریوی فروش",
    external: true,
  },
  {
    href: "/embed/depreciation-calculator",
    icon: Wrench,
    title: "ویجت استهلاک قابل embed",
    desc: "جدول سال‌به‌سال استهلاک برای سایت خودتان — با یک خط iframe",
    external: true,
  },
  {
    href: "/widgets",
    icon: Sparkles,
    title: "ویجت‌های قابل embed",
    desc: "همین ابزارها را رایگان در سایت خودتان بگذارید — با یک خط iframe",
    external: false,
  },
] as const;

export default async function CalculatorsPage() {
  const brand = await getBrandName();
  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      {/* داده ساختاریافته */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify([webAppSchema, breadcrumbSchema, faqSchema]), brand) }}
      />

      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            prefetch={false}
          >
            <ArrowRight className="h-4 w-4" /> صفحه اصلی
          </Link>
          <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-bold">{interpolateBrand("هوش", brand)}</span>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* v24 — نوار پیشرفت اسکرول */}
        <ScrollProgress />

        {/* ---------- هدر جدید مرکز ابزار — Task 7: هاب حرفه‌ای ابزارها ---------- */}
        <section className="relative overflow-hidden border-b border-border">
          {/* پس‌زمینهٔ گرادیانی + هاله‌های زمردی/فیروزه‌ای — هماهنگ با لندینگ v8 */}
          <div
            className="absolute inset-0 bg-gradient-to-b from-primary/10 via-primary/[0.04] to-transparent"
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -top-28 right-[10%] h-64 w-64 rounded-full bg-primary/[0.14] blur-3xl" />
            <div className="absolute -bottom-20 left-[6%] h-72 w-72 rounded-full bg-emerald-500/[0.10] blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-4xl px-4 py-14 text-center sm:py-20">
            <Badge variant="secondary" className="mb-5 border border-primary/20 bg-primary/10 text-primary">
              <Calculator className="h-3 w-3" />
              مرکز ابزارها — رایگان، بدون ثبت‌نام
            </Badge>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
              ابزارهای محاسباتی
              <span className="bg-gradient-to-l from-primary to-emerald-500 bg-clip-text text-transparent"> اجاره تجهیزات</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {interpolateBrand("از قیمت‌گذاری یک دستگاه جدید تا سقف بودجهٔ گوگل ادز و سلامت مالی کل کسب‌وکار — هر عددی که مدیر یک شرکت اجاره‌ای لازم دارد، همین‌جا در چند ثانیه و بدون ارسال هیچ داده‌ای محاسبه می‌شود.", brand)}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
              <Badge variant="outline">۱۴ ابزار رایگان</Badge>
              <Badge variant="outline">محاسبهٔ لحظه‌ای در مرورگر</Badge>
              <Badge variant="outline">ارقام و قالب فارسی</Badge>
              <Badge variant="outline">فرمول‌های شفاف</Badge>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <nav aria-label="مسیر" className="mb-8 flex items-center gap-1 text-xs text-muted-foreground">
            <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
              خانه
            </Link>
            <ChevronLeft className="h-3 w-3" />
            <span className="text-foreground">مرکز ابزارهای اجاره تجهیزات</span>
          </nav>

          {/* ---------- ابزارهای تخصصی اجاره تجهیزات — هاب جستجو/فیلتر ---------- */}
          <section aria-label="ابزارهای تخصصی اجاره تجهیزات">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-teal-700 dark:text-teal-300">
                  <span className="h-1 w-6 rounded-full bg-emerald-500" aria-hidden="true" />
                  برای شرکت‌های اجاره تجهیزات
                </span>
                <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-3xl">
                  ابزارهای تخصصی اجاره
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-left">
                هفت ابزار تخصصی با جستجوی زنده و دسته‌بندی؛ همه با فرمول شفاف، نمودار و به‌روزرسانی لحظه‌ای با ورودی‌های شما.
              </p>
            </div>

            <CalculatorsHubGrid tools={RENTAL_TOOLS} categories={RENTAL_TOOL_CATEGORIES} />
          </section>

          {/* ---------- ابزارهای مالی و صورتحساب — کارت‌های فرعی ---------- */}
          <section aria-label="ابزارهای مالی و صورتحساب" className="mt-14">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-teal-700 dark:text-teal-300">
                  <span className="h-1 w-6 rounded-full bg-emerald-500" aria-hidden="true" />
                  مالی، مالیاتی و صورتحساب
                </span>
                <h2 className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-foreground sm:text-2xl">
                  ابزارهای مالی و صورتحساب
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-left">
                همان موتور محاسباتی که در فاکتورها و فیش‌های واقعی به‌کار می‌رود — اینجا رایگان.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FINANCE_TOOLS.map((tool) => {
                const inner = (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <tool.icon className="h-5 w-5" aria-hidden />
                      </span>
                      <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary">{tool.title}</h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{tool.desc}</p>
                  </>
                );
                const cls =
                  "group h-full rounded-xl border border-border/70 bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md";
                return tool.external ? (
                  <a key={tool.href} href={tool.href} target="_blank" rel="noopener noreferrer" className={cls}>
                    {inner}
                  </a>
                ) : (
                  <Link key={tool.href} href={tool.href} prefetch={false} className={cls}>
                    {inner}
                  </Link>
                );
              })}
            </div>
          </section>

          {/* ---------- ماشین‌حساب مالیاتی — ابزار تعاملی همان صفحه (لینک از کارت بالا) ---------- */}
          <div id="tax-calculator" className="mt-14 scroll-mt-20">
            <TaxCalculatorSection />
          </div>

          {/* لینک‌های مرتبط — لینک‌سازی داخلی حرفه‌ای */}
          <section aria-label="راهنماها و صفحات مرتبط" className="mt-14">
            <div className="mb-5">
              <h2 className="text-xl font-extrabold leading-tight tracking-tight text-foreground sm:text-2xl">
                پشت هر عدد، یک راهنما
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                منطق فرمول‌ها، مثال‌های عددی و خطاهای رایج — در راهنماهای تخصصی اجاره تجهیزات.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { href: "/blog/rental-pricing-formula-guide", title: "فرمول قیمت‌گذاری اجاره تجهیزات", desc: "چارچوب کامل ۶ عاملی نرخ روزانه/هفتگی/ماهانه با مثال" },
                { href: "/blog/rental-kpi-dashboard-guide", title: "داشبورد KPI اجاره تجهیزات", desc: "نرخ استفاده، درآمد و روزهای خواب هر دستگاه را پایش کنید" },
                { href: "/blog/google-ads-rental-business", title: "گوگل ادز برای اجاره تجهیزات", desc: "کمپین‌سازی و بودجه برای شرکت‌های اجاره‌ای" },
                { href: "/blog/lead-generation-rental-business", title: "جذب لید برای اجاره تجهیزات", desc: "کانال‌های جذب مشتری و فرم‌های تماس مؤثر" },
                { href: "/blog/rental-roi-analysis", title: "تحلیل بازگشت سرمایه تجهیزات اجاره‌ای", desc: "فرمول دورهٔ بازگشت و بازدهی سالانه با مثال عددی" },
                { href: "/blog/rental-fleet-break-even", title: "نقطهٔ سربه‌سر ناوگان اجاره", desc: "محاسبهٔ روزهای سربه‌سر و تصمیم‌های خرید ناوگان" },
                { href: "/blog/rental-asset-depreciation-guide", title: "استهلاک تجهیزات اجاره‌ای", desc: "روش‌ها، نرخ‌ها و عمر مفید درست برای ناوگان اجاره" },
                { href: "/blog/rental-deposit-check-tracking", title: "مدیریت ودیعه و چک تضمین", desc: "چک‌لیست کامل چک تضمین و پیگیری بازپرداخت ودیعه" },
                { href: "/pricing", title: "قیمت و پلن‌های رنتال", desc: "خودکارسازی همهٔ این محاسبات — با ۷ روز تست رایگان" },
              ].map((l) => (
                <Link key={l.href} href={l.href} prefetch={false} className="group">
                  <div className="h-full rounded-xl border border-border/70 bg-card p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md">
                    <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary">{interpolateBrand(l.title, brand)}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{l.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* محتوای بلند سئو */}
          <HubArticle
            html={calculatorsArticleHtml}
            faqs={calculatorsFaqs}
            faqTitle="پرسش‌های متداول محاسبهٔ مالیات در ایران"
            ctaTitle={interpolateBrand("محاسبات را خودکار کنید — تریال ۷ روزهٔ رنتال", brand)}
            ctaText="قیمت‌گذاری فرمولی، پیگیری ودیعه و خسارت، فیش حقوقی با پله‌های به‌روز، ارزش افزوده روی هر فاکتور و هشدار سررسید — بدون کارت بانکی و بدون نصب."
          />

          {/* v27 — ویجت embed ماشین‌حساب مالیات برای حسابداران/سایت‌های شرکا */}
          <EmbedNotice
            embedPath="/embed/tax-calculator"
            iframeTitle="ماشین‌حساب مالیات ۱۴۰۴"
            height={640}
            title="سایت شما هر ماه دوباره بازدید می‌شود — ماشین‌حساب مالیات را رایگان در سایتتان بگذارید"
            description="ویجت سبک (حقوق پلکانی ۱۴۰۴ + ارزش افزوده + عملکرد) با ارتفاع خودکار و بدون وابستگی فنی — حسابداران و کارفرمایان هر ماه برای محاسبهٔ جدید به سایت شما برمی‌گردند."
          />

          {/* خبرنامه — v23: جذب لید از صفحات ابزار (source-tagged) */}
          <div className="mt-12">
            <NewsletterWidget source="calculators" />
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-muted/30 py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground">
          {interpolateBrand("هوش — نرم‌افزار مدیریت اجاره تجهیزات ·", brand)}{""}
          <Link href="/taxes" prefetch={false} className="transition-colors hover:text-foreground">
            مرکز مالیاتی
          </Link>{" "}
          ·{" "}
          <Link href="/blog" prefetch={false} className="transition-colors hover:text-foreground">
            بلاگ
          </Link>
        </div>
      </footer>
    </div>
  );
}
