import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Boxes,
  Check,
  Code2,
  Gauge,
  Languages,
  LayoutGrid,
  PenTool,
  Rocket,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Workflow,
} from "lucide-react";
import { generateBreadcrumbSchema, generateFaqSchema, getSiteUrl } from "@/lib/seo";
import { getBrandName } from "@/lib/brand-interpolate";
import { JsonLd } from "@/components/seo/structured-data";
import { FaqAccordion } from "@/components/seo/faq-accordion";
import { Reveal } from "@/components/landing-v8/reveal";
import { SectionHeader } from "@/components/landing-v8/section-header";
import {
  BlogGuidesSection,
  DiasporaSection,
  LeadFormSection,
  OtherServices,
  ServiceBreadcrumb,
  ServiceHero,
  ServicesFooter,
  ServicesHeader,
  TrialCtaBand,
} from "@/components/services/page-chrome";
import { AREA_SERVED_SCHEMA, WEB_DESIGN_FAQS_FA, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/services/web-design/page.tsx — «طراحی سایت کسب‌وکار اجاره»
// ------------------------------------------------------------
// لندینگ کامل سرویس طراحی سایت برای صنعت اجاره تجهیزات:
// مزایا، پکیج‌ها (تومان + معادل دلاری)، تایم‌لاین ساخت، تکنولوژی،
// FAQ و فرم جذب لید (POST /api/leads). hreflang دوسویه با نسخهٔ EN.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "طراحی سایت کسب‌وکار اجاره تجهیزات";
const PAGE_DESCRIPTION =
  "طراحی سایت تخصصی کسب‌وکار اجاره تجهیزات: کاتالوگ و رزرو آنلاین، چندزبانه، اتصال کامل به رنتال و سئوی فنی آماده — تحویل سریع، مشاورهٔ اول رایگان و پشتیبانی مستمر.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/web-design`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    keywords: [
      "طراح سایت اجاره",
      "طراحی سایت اجاره تجهیزات",
      "طراحی سایت کسب‌وکار اجاره",
      "سایت رزرو اجاره تجهیزات",
      "کاتالوگ آنلاین اجاره",
      "طراحی سایت دوزبانه اجاره",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        fa: canonical,
        en: `${siteUrl}/en/services/web-design`,
        "x-default": canonical,
      },
    },
    openGraph: {
      title: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: canonical,
      siteName: brand,
      locale: "fa_IR",
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: PAGE_TITLE, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      images: ["/og-image.png"],
    },
    robots: { index: true, follow: true },
  };
}

const PACKAGES = [
  {
    name: "راه‌انداز",
    price: "۲۵ میلیون تومان",
    usd: "≈ ۴۰۰ دلار آمریکا / ۵۵۰ دلار کانادا",
    desc: "برای اجاره‌خانه‌های کوچک که می‌خواهند سریع آنلاین شوند.",
    features: [
      "سایت تا ۵ صفحه با طراحی حرفه‌ای قالب اختصاصی",
      "کاتالوگ تا ۲۰ تجهیزات با عکس و قیمت شروع",
      "فرم استعلام + دکمهٔ واتس‌اپ و تماس",
      "سئوی فنی پایه (سرعت، عنوان‌ها، sitemap)",
      "آموزش پنل مدیریت (به‌روزرسانی قیمت‌ها خودتان)",
    ],
    highlighted: false,
  },
  {
    name: "حرفه‌ای",
    price: "۵۵ میلیون تومان",
    usd: "≈ ۹۰۰ دلار آمریکا",
    desc: "انتخاب بیشتر اجاره‌دهندگان — سایت فروشنده با رزرو آنلاین.",
    features: [
      "سایت تا ۱۵ صفحه + صفحات دسته و شهر (سئوی محلی)",
      "کاتالوگ نامحدود + فیلتر و جست‌وجو",
      "رزرو و استعلام آنلاین متصل به رنتال",
      "چندزبانهٔ فارسی/انگلیسی (hreflang استاندارد)",
      "بهینه‌سازی Core Web Vitals (هدف سبز)",
      "۳۰ روز پشتیبانی پس از تحویل",
    ],
    highlighted: true,
  },
  {
    name: "سازمانی",
    price: "از ۱۲۰ میلیون تومان",
    usd: "از ≈ ۲٬۰۰۰ دلار آمریکا",
    desc: "برند چندشعبه و پلتفرم‌های اجاره با منطق اختصاصی.",
    features: [
      "طراحی اختصاصی کامل UI/UX (بدون قالب)",
      "پلتفرم اجاره با پرداخت آنلاین و پنل مشتری",
      "چند شعبه، چند انبار، چند ارز",
      "اتصال کامل API به رنتال و درگاه پرداخت",
      "SLA پشتیبانی و توسعهٔ ماهانه",
    ],
    highlighted: false,
  },
];

const DELIVERABLES: { item: string; starter: string; pro: string; enterprise: string }[] = [
  { item: "طراحی رابط (UI) اختصاصی", starter: "قالب شخصی‌سازی‌شده", pro: "اختصاصی", enterprise: "اختصاصی + UX ریسچ" },
  { item: "تعداد صفحات", starter: "تا ۵", pro: "تا ۱۵", enterprise: "نامحدود" },
  { item: "کاتالوگ تجهیزات", starter: "۲۰ قلم", pro: "نامحدود", enterprise: "نامحدود + فیلتر پیشرفته" },
  { item: "رزرو / استعلام آنلاین", starter: "فرم استعلام", pro: "رزرو + اتصال به رنتال", enterprise: "رزرو کامل + پرداخت" },
  { item: "چندزبانه (fa/en)", starter: "—", pro: "دارد", enterprise: "چند زبان" },
  { item: "سئوی فنی", starter: "پایه", pro: "کامل + صفحات شهر", enterprise: "کامل + کارشناس سئو" },
  { item: "پشتیبانی پس از تحویل", starter: "۱۴ روز", pro: "۳۰ روز", enterprise: "SLA سازمانی" },
];

const PROCESS = [
  {
    title: "کشف و استراتژی",
    desc: "جلسهٔ آنلاین: مخاطب، رقبای محلی، کلمات کلیدی و نقشهٔ صفحات — قبل از هر پیکسل، جریان مشتری ترسیم می‌شود.",
  },
  {
    title: "طراحی UI/UX",
    desc: "طراحی اختصاصی موبایل‌اول با نمونهٔ قابل‌کلیک؛ تا وقتی طراحی را نپسندیدید، کدنویسی شروع نمی‌شود.",
  },
  {
    title: "توسعه و محتوا",
    desc: "ساخت با Next.js + عکس‌برداری راهنمای تجهیزات + متن‌های فروش‌محور (نه متن قالبی) + صفحه‌های سئوشده.",
  },
  {
    title: "تست و راه‌اندازی",
    desc: "تست موبایل و سرعت، اتصال به رنتال، راه‌اندازی دامنه و SSL و آموزش پنل مدیریت به تیم شما.",
  },
  {
    title: "رشد و پشتیبانی",
    desc: "۳۰ روز پشتیبانی رایگان؛ بعد با سرویس سئو و گوگل ادز، سایت را به ماشین لید تبدیل می‌کنیم.",
  },
];

const TECH_STACK = [
  { icon: Code2, label: "Next.js" },
  { icon: Code2, label: "TypeScript" },
  { icon: LayoutGrid, label: "Tailwind CSS" },
  { icon: Server, label: "هاست ایرانی (آروان/لیارا)" },
  { icon: Gauge, label: "Core Web Vitals سبز" },
  { icon: Smartphone, label: "موبایل‌اول + PWA" },
  { icon: Languages, label: "دوزبانه fa/en" },
  { icon: ShieldCheck, label: "SSL + امنیت" },
  { icon: Workflow, label: "اتصال API به رنتال" },
];

export default async function WebDesignServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/web-design`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "طراحی سایت کسب‌وکار اجاره تجهیزات",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "Rental Website Design",
    inLanguage: "fa-IR",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "پکیج راه‌انداز ۲۵ میلیون تومان، حرفه‌ای ۵۵ میلیون تومان و سازمانی از ۱۲۰ میلیون تومان (یا معادل دلاری/کانادایی برای ایرانیان خارج از کشور) — مشاورهٔ اول رایگان.",
  });

  const faqSchema = generateFaqSchema(WEB_DESIGN_FAQS_FA);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "خانه", url: siteUrl },
    { name: "خدمات رشد", url: `${siteUrl}/services` },
    { name: "طراحی سایت", url: canonical },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="fa" />

      <main className="flex-1">
        {/* ===== هیرو ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              سرویس طراحی سایت — مخصوص صنعت اجاره
            </span>
          }
          title={
            <>
              طراحی سایت کسب‌وکار اجاره که <span className="text-emerald-400">رزرو می‌سازد</span>، نه فقط دیده می‌شود
            </>
          }
          description={
            <>
              مشتری اجاره پیش از تماس، شما را گوگل می‌کند. ما سایت شما را با کاتالوگ واقعی تجهیزات، قیمت شفاف، رزرو آنلاین
              متصل به رنتال و ساختار سئوی «اجاره + تجهیز + شهر» می‌سازیم — توسط تیمی که خودش نرم‌افزار مدیریت اجاره را
              ساخته و صنعت را از درون می‌شناسد.
            </>
          }
          primaryCta={
            <Link
              href="/auth?start=trial"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              شروع ۷ روز تست رایگان
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
          secondaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 text-sm font-bold text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              استعلام قیمت سایت
            </Link>
          }
          stats={[
            { value: "۲ تا ۶ هفته", label: "از شروع تا راه‌اندازی (بسته به پکیج)" },
            { value: "از ۲۵ میلیون تومان", label: "پکیج راه‌انداز — یا معادل دلاری" },
            { value: "مالکیت کامل", label: "کد، دامنه و محتوا مال شما — بدون قفل‌شدن" },
          ]}
        />

        {/* ===== مزایا ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb locale="fa" items={[{ label: "خدمات رشد", href: "/services" }, { label: "طراحی سایت" }]} />
            </div>
            <SectionHeader
              eyebrow="چرا سایت تخصصی اجاره"
              title="سایت اجاره با سایت فروشگاهی فرق دارد — و ما این تفاوت را می‌شناسیم"
              description="کاتالوگ با وضعیت موجودی واقعی، لایه‌های ودیعه و حداقل مدت، تقویم اجاره و مسیر دو کلیکی تا استعلام."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Boxes,
                  title: "کاتالوگ تجهیزات جست‌وجوپذیر",
                  desc: "هر دستگاه صفحهٔ محصول‌گونه دارد: عکس واقعی، مشخصات، نرخ روزانه/هفتگی، ودیعه و حداقل مدت اجاره.",
                },
                {
                  icon: Rocket,
                  title: "سرعت و Core Web Vitals",
                  desc: "عکس‌های سنگین تجهیزات، قاتل سرعت‌اند؛ با فرمت‌های بهینه و کش، سایت شما سبز می‌ماند و مشتری می‌ماند.",
                },
                {
                  icon: Search,
                  title: "سئو از روز اول",
                  desc: "ساختار آدرس‌ها، عنوان‌ها و داده‌های ساختاریافته برای الگوی جستجوی «اجاره + تجهیز + شهر» چیده می‌شود.",
                },
                {
                  icon: Workflow,
                  title: "اتصال به رنتال",
                  desc: "فرم استعلام و رزرو مستقیم به پنل مدیریت اجاره می‌ریزد؛ موجودی سایت هم‌زمان با تقویم واقعی شماست.",
                },
                {
                  icon: Languages,
                  title: "دوزبانه برای بازار خارج",
                  desc: "برای ایرانیان خارج از کشور: نسخهٔ فارسی/انگلیسی با hreflang استاندارد، ارز محلی و پرداخت کارتی.",
                },
                {
                  icon: ShieldCheck,
                  title: "بدون قفل‌شدن",
                  desc: "کد و دامنه و دادهٔ شماست؛ تحویل کامل + آموزش پنل — همان سیاست رنتال دربارهٔ دادهٔ مشتری.",
                },
              ].map((c, i) => (
                <Reveal key={c.title} delay={i * 60}>
                  <div className="h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                      <c.icon className="h-5.5 w-5.5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-[15px] font-extrabold text-foreground">{c.title}</h3>
                    <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{c.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ===== پکیج‌ها ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="پکیج‌ها و قیمت"
              title="سه پکیج شفاف — بدون هزینهٔ پنهان"
              description="قیمت‌ها به تومان است؛ برای ایرانیان خارج از کشور، معادل دلاری/کانادایی با همان تسویهٔ ارزی محاسبه می‌شود. مشاورهٔ اول رایگان است."
            />
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {PACKAGES.map((p, i) => (
                <Reveal key={p.name} delay={i * 70}>
                  <div
                    className={`relative flex h-full flex-col rounded-3xl border p-7 transition-all ${
                      p.highlighted
                        ? "border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/10"
                        : "border-border bg-card hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                    }`}
                  >
                    {p.highlighted && (
                      <span className="absolute -top-3 right-6 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-slate-950">
                        پرطرفدارترین
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold text-foreground">{p.name}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{p.desc}</p>
                    <p className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">{p.price}</p>
                    <p className="mt-1 text-[11.5px] font-semibold text-emerald-600">{p.usd}</p>
                    <ul className="mt-6 flex-1 space-y-3">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-[13px] leading-6 text-muted-foreground">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="#lead-form"
                      className={`mt-7 inline-flex h-11 items-center justify-center rounded-xl text-sm font-extrabold transition-all ${
                        p.highlighted
                          ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:bg-emerald-400"
                          : "border border-emerald-600/30 text-emerald-700 hover:bg-emerald-500/10"
                      }`}
                    >
                      شروع با پکیج {p.name}
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-center text-[12px] leading-6 text-muted-foreground">
              نگهداری ماهانه (به‌روزرسانی، پشتیبان، تغییرات جزئی): از ۳ میلیون تومان یا ۸۰ دلار در ماه — در قرارداد شفاف
              می‌شود.
            </p>

            {/* جدول تحویلی‌ها */}
            <Reveal delay={120}>
              <div className="mt-12 overflow-hidden rounded-2xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-right text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-foreground">
                        <th className="px-4 py-3.5 font-extrabold">آیتم تحویلی</th>
                        <th className="px-4 py-3.5 font-extrabold">راه‌انداز</th>
                        <th className="px-4 py-3.5 font-extrabold text-emerald-700">حرفه‌ای</th>
                        <th className="px-4 py-3.5 font-extrabold">سازمانی</th>
                      </tr>
                    </thead>
                    <tbody>
                      {DELIVERABLES.map((row) => (
                        <tr key={row.item} className="border-b border-border/60 last:border-0">
                          <td className="px-4 py-3 font-bold text-foreground">{row.item}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.starter}</td>
                          <td className="bg-emerald-500/[0.04] px-4 py-3 font-semibold text-foreground">{row.pro}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.enterprise}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== فرآیند ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="مسیر همکاری"
              title="از جلسهٔ اول تا سایت زنده — در ۵ گام"
              description="هر گام خروجی مشخص و قابل قبولی دارد؛ هیچ‌وقت از وضعیت پروژه خبر ندارید؟ نه با ما."
            />
            <ol className="mt-10 grid gap-4 md:grid-cols-5">
              {PROCESS.map((step, i) => (
                <Reveal key={step.title} delay={i * 70} as="li">
                  <div className="relative h-full rounded-2xl border border-border bg-card p-5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-[13px] font-extrabold text-white">
                      {`۰${i + 1}`.slice(-2)}
                    </span>
                    <h3 className="mt-3 text-[14px] font-extrabold text-foreground">{step.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{step.desc}</p>
                  </div>
                </Reveal>
              ))}
            </ol>

            {/* تکنولوژی */}
            <Reveal delay={200}>
              <div className="mt-12 rounded-3xl border border-border bg-gradient-to-br from-emerald-500/[0.06] to-teal-500/[0.04] p-6 sm:p-8">
                <h3 className="text-base font-extrabold text-foreground">با چه ابزاری می‌سازیم؟</h3>
                <p className="mt-2 text-[13px] leading-7 text-muted-foreground">
                  فناوری مدرن و مالک‌پذیر — نه قالب‌های سنگین و قفل‌شونده. برای بازار ایران روی هاست و CDN داخلی، و برای
                  کسب‌وکارهای خارج از کشور روی زیرساخت بین‌المللی.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {TECH_STACK.map((t) => (
                    <span
                      key={t.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-card px-3.5 py-2 text-[12px] font-bold text-foreground"
                    >
                      <t.icon className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      {t.label}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== اتصال به رنتال ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <SectionHeader
                eyebrow="سایت + نرم‌افزار"
                title="سایت شما، مغز آن رنتال"
                description="سایت بدون اتصال به سیستم اجاره، فقط یک کارت ویزیت است. ما هر دو را می‌سازیم و به هم وصل می‌کنیم."
              />
              <Reveal delay={160}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/features"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    امکانات نرم‌افزار
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    تعرفه‌های نرم‌افزار
                  </Link>
                </div>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <ul className="space-y-3">
                {[
                  "فرم استعلام سایت مستقیم به‌صورت لید در CRM پنل می‌نشیند — بدون ایمیل‌های گم‌شده",
                  "وضعیت موجودی هر تجهیز روی سایت، هم‌زمان با تقویم رزرو واقعی به‌روز می‌ماند",
                  "قرارداد و امضای دیجیتال رنتال بعد از رزرو آنلاین، خودکار آماده می‌شود",
                  "گزارش می‌گوید کدام صفحه و کدام کلمه کلیدی، بیشترین قرارداد را ساخته",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-[13.5px] leading-7 text-foreground"
                  >
                    <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* ===== دیاسپورا ===== */}
        <DiasporaSection locale="fa" altPath="/en/services/web-design" />

        {/* ===== راهنماهای مرتبط ===== */}
        <BlogGuidesSection locale="fa" service="web-design" />

        {/* ===== سرویس‌های دیگر ===== */}
        <OtherServices locale="fa" current="web-design" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="سوالات متداول" title="پرسش‌های پرتکرار طراحی سایت اجاره" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={WEB_DESIGN_FAQS_FA} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== CTA تست رایگان ===== */}
        <TrialCtaBand
          locale="fa"
          title="سایت + نرم‌افزار را با هم ببینید"
          description="۷ روز رنتال را رایگان تست کنید تا ببینید رزرو آنلاینی که برایش سایت می‌سازیم، چطور در تقویم و قرارداد دیجیتال شما جاری می‌شود."
        />

        {/* ===== فرم جذب لید ===== */}
        <LeadFormSection
          locale="fa"
          title="استعلام قیمت طراحی سایت اجاره"
          description="فرم را پر کنید؛ با نمونه‌کارهای صنعت اجاره و برآورد دقیق (تومان یا دلار/دلار کانادا) در کمتر از ۲ ساعت کاری خدمت شما هستیم."
          form={<LeadForm />}
        />
      </main>

      <ServicesFooter brand={brand} locale="fa" />

      {/* JSON-LD: Service + FAQPage + BreadcrumbList */}
      <JsonLd data={serviceSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
    </div>
  );
}
