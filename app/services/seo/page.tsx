import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  FileText,
  Gauge,
  Link2,
  MapPin,
  Search,
  Sparkles,
  TrendingUp,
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
import { AREA_SERVED_SCHEMA, SEO_FAQS_FA, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/services/seo/page.tsx — «متخصص سئو کسب‌وکار اجاره»
// ------------------------------------------------------------
// لندینگ سرویس سئو: ممیزی، on-page، سئوی محلی/GBP، محتوا،
// لینک‌سازی؛ جدول تحویلی‌ها، تایم‌لاین، FAQ، فرم جذب لید
// (POST /api/leads) و hreflang دوسویه با نسخهٔ EN.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "متخصص سئو کسب‌وکار اجاره تجهیزات";
const PAGE_DESCRIPTION =
  "سئوی تخصصی رنتال برای کسب‌وکار اجاره: ممیزی فنی، سئوی محلی و گوگل‌مپ، محتوای تخصصی و لینک‌سازی — رشد پایدار لید با گزارش ماهانهٔ شفاف و مشاورهٔ اول رایگان.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/seo`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    keywords: [
      "متخصص سئو اجاره",
      "سئو سایت اجاره تجهیزات",
      "سئو کسب‌وکار اجاره",
      "سئو محلی اجاره",
      "پروفایل گوگل اجاره",
      "سئو تورنتو اجاره",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        fa: canonical,
        en: `${siteUrl}/en/services/seo`,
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

const SEO_PACKAGES = [
  {
    name: "ممیزی و راه‌اندازی",
    price: "۱۸ میلیون تومان",
    unit: "یک‌باره",
    desc: "نقطهٔ شروع هر کسب‌وکار اجاره: نقشهٔ کامل مشکلات و فرصت‌ها.",
    features: [
      "ممیزی فنی کامل (سرعت، ایندکس، دادهٔ ساختاریافته)",
      "تحقیق کلمات کلیدی «اجاره + تجهیز + شهر»",
      "نقشهٔ صفحات و متن‌های هدف",
      "بهینه‌سازی ۱۰ صفحهٔ اصلی (on-page)",
      "راه‌اندازی Google Search Console + Analytics",
    ],
  },
  {
    name: "رشد ماهانه",
    price: "۲۴ میلیون تومان",
    unit: "در ماه",
    desc: "انتخاب بیشتر اجاره‌دهندگان — رشد مستمر رتبه و ترافیک.",
    features: [
      "همهٔ اقلام ممیزی (در ماه اول اجرا می‌شود)",
      "۲ محتوای تخصصی اجاره در ماه",
      "سئوی محلی: GBP + صفحات شهر جدید",
      "لینک‌سازی امن ماهانه",
      "گزارش ماهانه: رتبه، ترافیک، لید",
    ],
  },
  {
    name: "تخصصی ماهانه",
    price: "۴۵ میلیون تومان",
    unit: "در ماه",
    desc: "برای بازارهای رقابتی و چندشهری — سرعت بیشترین رشد.",
    features: [
      "۴ محتوای تخصصی + بهینه‌سازی صفحات موجود",
      "لینک‌سازی تهاجمی‌تر (ایمن و طبیعی)",
      "ردیابی لید تا قرارداد در رنتال",
      "جلسهٔ ماهانهٔ استراتژی با تیم شما",
      "اولویت پشتیبانی (پاسخ زیر ۲ ساعت)",
    ],
  },
];

const DELIVERABLES = [
  { item: "ممیزی فنی کامل", audit: "دارد", growth: "ماه اول", pro: "ماه اول" },
  { item: "تحقیق کلمات کلیدی اجاره‌ای", audit: "دارد", growth: "به‌روزرسانی ماهانه", pro: "گسترده" },
  { item: "بهینه‌سازی on-page صفحات", audit: "۱۰ صفحه", growth: "۱۵ صفحه", pro: "نامحدود" },
  { item: "Google Business Profile + گوگل‌مپ", audit: "راه‌اندازی", growth: "مدیریت مستمر", pro: "چندشعبه" },
  { item: "محتوای تخصصی اجاره", audit: "—", growth: "۲ در ماه", pro: "۴ در ماه" },
  { item: "لینک‌سازی امن", audit: "نقشهٔ راه", growth: "مستمر", pro: "پرسرعت" },
  { item: "گزارش ماهانه شفاف", audit: "دارد", growth: "دارد", pro: "دارد + جلسه" },
];

const TIMELINE = [
  {
    title: "ماه ۱ — ممیزی و اصلاح",
    desc: "ممیزی فنی کامل، تحقیق کلمات کلیدی، اصلاح مشکلات سرعت و ایندکس، بهینه‌سازی صفحات اصلی و راه‌اندازی ابزارهای سنجش.",
  },
  {
    title: "ماه ۲ و ۳ — محتوا و سئوی محلی",
    desc: "انتشار محتوای هدفمند، راه‌اندازی و بهینه‌سازی پروفایل گوگل، صفحات شهر برای جستجوهای محلی و شروع لینک‌سازی.",
  },
  {
    title: "ماه ۴ به بعد — تثبیت و رشد",
    desc: "تثبیت رتبه‌ها، گسترش کلمات هدف، لینک‌سازی مستمر و تبدیل ترافیک به لید — با گزارش ماهانه‌ای که همه‌چیز را شفاف نگه می‌دارد.",
  },
];

export default async function SeoServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/seo`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "متخصص سئو کسب‌وکار اجاره تجهیزات",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "SEO Services for Rental Businesses",
    inLanguage: "fa-IR",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "ممیزی و راه‌اندازی ۱۸ میلیون تومان (یک‌باره)، پلن رشد ۲۴ میلیون و تخصصی ۴۵ میلیون تومان در ماه — یا معادل ارزی برای ایرانیان خارج از کشور.",
  });

  const faqSchema = generateFaqSchema(SEO_FAQS_FA);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "خانه", url: siteUrl },
    { name: "خدمات رشد", url: `${siteUrl}/services` },
    { name: "سئو", url: canonical },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="fa" />

      <main className="flex-1">
        {/* ===== هیرو ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              سرویس سئو — مخصوص صنعت اجاره
            </span>
          }
          title={
            <>
              متخصص سئو کسب‌وکار اجاره — وقتی مشتری گوگل می‌کند، <span className="text-emerald-400">شما را پیدا کند</span>
            </>
          }
          description={
            <>
              جستجوهای صنعت اجاره الگوی روشنی دارند: «اجاره + تجهیز + شهر». ما سئو را دقیقاً روی همین الگو و با دادهٔ واقعی
              کسب‌وکار شما می‌چینیم — از ممیزی فنی و سئوی محلی (گوگل‌مپ) تا محتوای تخصصی و لینک‌سازی، با گزارش ماهانه‌ای
              که هیچ عدد مبهمی ندارد.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              درخواست ممیزی رایگان اولیه
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
          secondaryCta={
            <Link
              href="/auth?start=trial"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 text-sm font-bold text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              شروع ۷ روز تست رایگان
            </Link>
          }
          stats={[
            { value: "۳ تا ۶ ماه", label: "بازهٔ واقع‌بینانهٔ رتبهٔ صفحهٔ اول کلمات میان‌رده" },
            { value: "گزارش ماهانه", label: "رتبه، ترافیک و لید — بدون عدد مبهم" },
            { value: "سئوی محلی", label: "گوگل‌مپ و GBP برای جستجوهای شهری" },
          ]}
        />

        {/* ===== سرویس‌های سئو ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb locale="fa" items={[{ label: "خدمات رشد", href: "/services" }, { label: "سئو" }]} />
            </div>
            <SectionHeader
              eyebrow="چه کاری انجام می‌دهیم"
              title="شش لایهٔ سئو که با هم رتبه می‌سازند"
              description="سئوی واقعی یک بستهٔ کامل است؛ حذف هر لایه، پایداری رتبه را تهدید می‌کند."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Gauge,
                  title: "ممیزی فنی کامل",
                  desc: "سرعت، ایندکس‌پذیری، دادهٔ ساختاریافته، Core Web Vitals و معماری URL — پایه‌ای که بدون آن بقیه بی‌فایده است.",
                },
                {
                  icon: Search,
                  title: "تحقیق کلمات کلیدی اجاره‌ای",
                  desc: "نقشهٔ کامل جستجوهای صنف شما: اجاره ژنراتور، داربست، دوربین، صندلی مجالس… با اولویت‌بندی رقابت‌پذیری.",
                },
                {
                  icon: FileText,
                  title: "سئوی on-page",
                  desc: "عنوان‌ها، توضیحات متا، ساختار H، متن‌های فروش‌محور و لینک‌سازی داخلی — صفحه‌به‌صفحه.",
                },
                {
                  icon: MapPin,
                  title: "سئوی محلی و گوگل‌مپ",
                  desc: "پروفایل کسب‌وکار گوگل، نظرات نظام‌مند و صفحات شهر — جایی که پول اجاره در جریان است.",
                },
                {
                  icon: TrendingUp,
                  title: "محتوای تخصصی اجاره",
                  desc: "راهنماهای انتخاب و هزینه که مشتری می‌خواند و گوگل دوست دارد — نوشتهٔ تیمی که صنعت را می‌شناسد.",
                },
                {
                  icon: Link2,
                  title: "لینک‌سازی امن",
                  desc: "لینک‌های طبیعی و مرتبط — نه بسته‌های خطرناک و اسپمی که سایت را می‌سوزانند.",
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

        {/* ===== پکیج‌ها و جدول ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="پکیج‌ها"
              title="سه پکیج سئو — شفاف و بدون قرارداد بلندمدت اجباری"
              description="با پلن «ممیزی» شروع کنید و بعد از دیدن گزارش، پلن ماهانه را انتخاب کنید. توقف همکاری در هر زمان، بدون جریمه."
            />
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {SEO_PACKAGES.map((p, i) => (
                <Reveal key={p.name} delay={i * 70}>
                  <div
                    className={`flex h-full flex-col rounded-3xl border p-7 transition-all ${
                      i === 1
                        ? "border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/10"
                        : "border-border bg-card hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                    }`}
                  >
                    <h3 className="text-lg font-extrabold text-foreground">{p.name}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{p.desc}</p>
                    <p className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">{p.price}</p>
                    <p className="mt-1 text-[11.5px] font-semibold text-emerald-600">{p.unit}</p>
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
                        i === 1
                          ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:bg-emerald-400"
                          : "border border-emerald-600/30 text-emerald-700 hover:bg-emerald-500/10"
                      }`}
                    >
                      شروع با {p.name}
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-center text-[12px] leading-6 text-muted-foreground">
              برای ایرانیان خارج از کشور، معادل دلاری/کانادایی با همان پکیج‌ها و تسویهٔ ارزی محاسبه می‌شود.
            </p>

            {/* جدول تحویلی‌ها */}
            <Reveal delay={120}>
              <div className="mt-12 overflow-hidden rounded-2xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-right text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-foreground">
                        <th className="px-4 py-3.5 font-extrabold">تحویلی</th>
                        <th className="px-4 py-3.5 font-extrabold">ممیزی (یک‌باره)</th>
                        <th className="px-4 py-3.5 font-extrabold text-emerald-700">رشد ماهانه</th>
                        <th className="px-4 py-3.5 font-extrabold">تخصصی ماهانه</th>
                      </tr>
                    </thead>
                    <tbody>
                      {DELIVERABLES.map((row) => (
                        <tr key={row.item} className="border-b border-border/60 last:border-0">
                          <td className="px-4 py-3 font-bold text-foreground">{row.item}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.audit}</td>
                          <td className="bg-emerald-500/[0.04] px-4 py-3 font-semibold text-foreground">{row.growth}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.pro}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== تایم‌لاین ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="تایم‌لاین واقع‌بینانه"
              title="سئو قرارداد نیست، مسیر است — سه ایستگاه اول"
              description="هیچ متخصص صادقی «رتبهٔ ۱ در یک ماه» نمی‌دهد؛ این مسیر واقع‌بینانهٔ رشد شماست."
            />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {TIMELINE.map((t, i) => (
                <Reveal key={t.title} delay={i * 80}>
                  <div className="relative h-full rounded-2xl border border-border bg-card p-6">
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11.5px] font-extrabold text-teal-800 dark:text-emerald-300">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.title}
                    </span>
                    <p className="mt-3 text-[13px] leading-7 text-muted-foreground">{t.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={220}>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/features"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                >
                  <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  نرم‌افزاری که لیدهای سئو را می‌شمارد
                </Link>
                <Link
                  href="/industries"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                >
                  صنایع اجاره
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== دیاسپورا ===== */}
        <DiasporaSection locale="fa" altPath="/en/services/seo" />

        {/* ===== راهنماهای مرتبط ===== */}
        <BlogGuidesSection locale="fa" service="seo" />

        {/* ===== سرویس‌های دیگر ===== */}
        <OtherServices locale="fa" current="seo" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="سوالات متداول" title="پرسش‌های پرتکرار سئوی اجاره" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={SEO_FAQS_FA} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== CTA تست رایگان ===== */}
        <TrialCtaBand
          locale="fa"
          title="ترافیک سئو باید به قرارداد برسد، نه به گزارش"
          description="لیدهای سئو را داخل رنتال بشمارید: تقویم رزرو، قرارداد دیجیتال و گزارش سود هر تجهیز — ۷ روز رایگان و بدون کارت بانکی."
        />

        {/* ===== فرم جذب لید ===== */}
        <LeadFormSection
          locale="fa"
          title="درخواست ممیزی رایگان اولیهٔ سئو"
          description="آدرس سایت‌تان را در فرم بنویسید؛ یک بررسی اولیهٔ رایگان (نکات فنی + ۳ فرصت سریع) را در کمتر از ۲ ساعت کاری برایتان می‌فرستیم."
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
