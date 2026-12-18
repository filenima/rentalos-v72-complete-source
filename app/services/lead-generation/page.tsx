import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  FunnelIcon,
  Instagram,
  Magnet,
  MessagesSquare,
  MousePointerClick,
  Search,
  Target,
  Timer,
  Workflow,
  Zap,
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
import { AREA_SERVED_SCHEMA, LEAD_GEN_FAQS_FA, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/services/lead-generation/page.tsx — «جذب لید برای کسب‌وکار اجاره»
// ------------------------------------------------------------
// لندینگ سیستم جذب لید: کانال‌ها، قیف، اتوماسیون (واتس‌اپ/
// اینستاگرام/ایمیل)، اتصال CRM به رنتال، SLA پاسخ‌گویی،
// پکیج‌ها، FAQ، فرم لید (POST /api/leads) و hreflang دوسویه.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "جذب لید برای کسب‌وکار اجاره تجهیزات";
const PAGE_DESCRIPTION =
  "سیستم جذب لید برای کسب‌وکار اجاره: فرم‌های هوشمند، قیف واتس‌اپ و اینستاگرام، اتوماسیون پیگیری و اتصال کامل به CRM در رنتال — بدون هدررفت لید و با مشاورهٔ رایگان.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/lead-generation`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    keywords: [
      "جذب لید اجاره",
      "جذب لید اجاره تجهیزات",
      "قیف فروش اجاره",
      "اتوماسیون واتس‌اپ اجاره",
      "CRM اجاره تجهیزات",
      "فرم استعلام اجاره",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        fa: canonical,
        en: `${siteUrl}/en/services/lead-generation`,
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

const CHANNELS = [
  {
    icon: Search,
    title: "گوگل (سئو + ادز)",
    desc: "تقاضای موجود: کسی که همین حالا «اجاره + تجهیز + شهر» را جست‌وجو می‌کند — هم ارگانیک، هم پولی.",
  },
  {
    icon: Instagram,
    title: "اینستاگرام",
    desc: "ویترین تصویری تجهیزات و رویدادها؛ دایرکت‌ها به‌صورت خودکار به قیف و CRM وصل می‌شوند.",
  },
  {
    icon: MessagesSquare,
    title: "واتس‌اپ",
    desc: "پرکاربردترین کانال مشتری اجاره: پاسخ سریع، ارسال کاتالوگ، محاسبهٔ فوری قیمت و ثبت لید.",
  },
  {
    icon: Target,
    title: "ارجاع و شراکت",
    desc: "سالن‌ها، برگزارکنندگان و پیمانکارها — برنامهٔ ارجاع سیستماتیک با پیگیری خودکار پورسانت.",
  },
];

const FUNNEL_STEPS = [
  {
    icon: MousePointerClick,
    title: "لندینگ‌گ اختصاصی",
    desc: "صفحهٔ فرود مخصوص هر تجهیز/شهر/رویداد — نه صفحهٔ اصلی عمومی؛ با پیام درست برای همان جست‌وجو.",
  },
  {
    icon: Magnet,
    title: "پیشنهاد جذاب",
    desc: "محاسبه‌گر فوری قیمت اجاره، چک‌لیست انتخاب تجهیز یا کاتالوگ PDF — چیزی که ارزش دادن شماره داشته باشد.",
  },
  {
    icon: FunnelIcon,
    title: "فرم/واتس‌اپ کوتاه",
    desc: "حداکثر ۴ فیلد یا یک کلیک واتس‌اپ؛ هر فیلد اضافه، نرخ تکمیل را می‌کُشد.",
  },
  {
    icon: Zap,
    title: "گزینش خودکار",
    desc: "پرسش‌های خودکار (تاریخ، شهر، نوع رویداد، بودجه) لید جدی را از کنجکاو جدا می‌کند.",
  },
  {
    icon: Workflow,
    title: "CRM در رنتال",
    desc: "لید مستقیم در پنل می‌نشیند با وضعیت «جدید»؛ پیگیری و یادآوری همان‌جا انجام می‌شود.",
  },
  {
    icon: Timer,
    title: "پیگیری تا قرارداد",
    desc: "یادآوری‌های زمان‌دار و گزارش هفتگی: هر لید در کدام مرحله است و کدام لید سرد شده.",
  },
];

const PACKAGES = [
  {
    name: "قیف پایه",
    price: "۳۵ میلیون تومان",
    unit: "راه‌اندازی یک‌باره",
    desc: "برای شروع: یک مسیر کامل از کلیک تا لید ثبت‌شده در CRM.",
    features: [
      "۲ لندینگ‌گ اختصاصی + فرم هوشمند",
      "دکمهٔ واتس‌اپ با پیام از پیش‌نوشته",
      "اتصال لیدها به رنتال",
      "پیام اول خودکار واتس‌اپ",
      "گزارش هفتگی نهایی‌شکل",
    ],
  },
  {
    name: "اتوماسیون کامل",
    price: "۶۵ میلیون تومان",
    unit: "راه‌اندازی یک‌باره",
    desc: "همهٔ کانال‌ها و همهٔ مراحل — سیستم لید که خودش کار می‌کند.",
    features: [
      "۴ لندینگ‌گ + محاسبه‌گر قیمت اجاره",
      "اتصال دایرکت اینستاگرام + واتس‌اپ + ایمیل",
      "گزینش خودکار + مسیرهای پیگیری چندمرحله‌ای",
      "اتصال کامل CRM و قرارداد در رنتال",
      "آموزش تیم فروش + ۳۰ روز پشتیبانی",
    ],
  },
  {
    name: "رشد مستمر",
    price: "۳۰ میلیون تومان",
    unit: "در ماه",
    desc: "بهینه‌سازی ماهانهٔ قیف: تبدیل بیشتر با همان ترافیک.",
    features: [
      "A/B تست صفحات و پیام‌ها",
      "بهینه‌سازی مبتنی بر گزارش لید-تا-قرارداد",
      "افزودن لندینگ‌گ‌های جدید هر ماه",
      "جلسهٔ ماهانهٔ استراتژی",
      "داشبورد شفاف عملکرد",
    ],
  },
];

export default async function LeadGenerationServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/lead-generation`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "جذب لید برای کسب‌وکار اجاره تجهیزات",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "Lead Generation Systems for Rental Businesses",
    inLanguage: "fa-IR",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "راه‌اندازی قیف پایه ۳۵ میلیون تومان، اتوماسیون کامل ۶۵ میلیون تومان و رشد مستمر ۳۰ میلیون تومان در ماه — با SLA پاسخ زیر ۲ ساعت کاری.",
  });

  const faqSchema = generateFaqSchema(LEAD_GEN_FAQS_FA);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "خانه", url: siteUrl },
    { name: "خدمات رشد", url: `${siteUrl}/services` },
    { name: "جذب لید", url: canonical },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="fa" />

      <main className="flex-1">
        {/* ===== هیرو ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Magnet className="h-3.5 w-3.5" aria-hidden="true" />
              سرویس جذب لید — مخصوص صنعت اجاره
            </span>
          }
          title={
            <>
              جذب لید برای کسب‌وکار اجاره — لیدی که <span className="text-emerald-400">گم نشود</span>، تا قرارداد برسد
            </>
          }
          description={
            <>
              در کسب‌وکار اجاره، لید یعنی کسی که برای یک تاریخ مشخص، تجهیز مشخص می‌خواهد — و اگر همان روز جواب نگیرد، به
              رقیب می‌رود. ما سیستم کامل جذب و پیگیری می‌سازیم: لندینگ‌گ‌های تبدیل‌محور، فرم‌های هوشمند، اتوماسیون
              واتس‌اپ و اینستاگرام و CRM که همه‌چیز را تا قرارداد در رنتال دنبال می‌کند.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              طراحی قیف لید رایگان طرح‌ریزی کنید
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
            { value: "زیر ۲ ساعت کاری", label: "SLA پاسخ به هر لید جدید (مکتوب)" },
            { value: "۴ کانال اصلی", label: "گوگل، اینستاگرام، واتس‌اپ، ارجاع — یک قیف واحد" },
            { value: "صفر کپی‌پیست", label: "لید مستقیم در CRM پنل رنتال" },
          ]}
        />

        {/* ===== کانال‌ها ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb locale="fa" items={[{ label: "خدمات رشد", href: "/services" }, { label: "جذب لید" }]} />
            </div>
            <SectionHeader
              eyebrow="کانال‌ها"
              title="لید از هر کانالی که هست، در یک قیف جمع می‌شود"
              description="مشتری اجاره بین گوگل و اینستاگرام و واتس‌اپ رفت‌وآمد می‌کند؛ سیستم شما باید همه را ببیند."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CHANNELS.map((c, i) => (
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

        {/* ===== قیف ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="قیف لید"
              title="شش ایستگاه از کلیک تا قرارداد"
              description="هر ایستگاه اندازه‌گیری می‌شود؛ دقیقاً می‌دانید لید کجا کم می‌آورد — و آن را درست می‌کنیم."
            />
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FUNNEL_STEPS.map((s, i) => (
                <Reveal key={s.title} delay={i * 60} as="li">
                  <div className="relative h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                        <s.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-lg font-extrabold text-emerald-600/25">{`۰${i + 1}`.slice(-2)}</span>
                    </div>
                    <h3 className="mt-4 text-[14.5px] font-extrabold text-foreground">{s.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{s.desc}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ===== اتوماسیون + CRM ===== */}
        <section className="bg-background">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <SectionHeader
                eyebrow="اتوماسیون + CRM"
                title="واتس‌اپ و اینستاگرام خودشان جواب می‌دهند؛ انرژی تیم برای لیدهای جدی"
                description="پیام اول، پاسخ سؤال‌های پرتکرار (قیمت، ودیعه، تحویل) و یادآوری پیگیری خودکارند؛ گفت‌وگوی انسانی دقیقاً همان‌جا ادامه پیدا می‌کند."
              />
              <Reveal delay={160}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/features"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    <Workflow className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    امکانات CRM نرم‌افزار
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
            <Reveal delay={120}>
              <ul className="space-y-3">
                {[
                  "هر لید از هر کانال، با وضعیت «جدید» مستقیم در پنل رنتال می‌نشیند",
                  "یادآوری زمان‌دار پیگیری — لید سرد نمی‌شود، فقط یادآوری می‌گیرد",
                  "پاسخ زیر ۲ ساعت کاری (SLA مکتوب) — شاخصی که مستقیماً نرخ تبدیل را بالا می‌برد",
                  "گزارش هفتگی: زمان پاسخ، وضعیت هر لید، هدررفت صفر",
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

        {/* ===== پکیج‌ها ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="پکیج‌ها"
              title="سه پکیج — از قیف اول تا ماشین لید"
              description="برای مشتریان رنتال، هزینهٔ راه‌اندازی CRM صفر است؛ قیف مستقیم روی نرم‌افزار موجود ساخته می‌شود."
            />
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {PACKAGES.map((p, i) => (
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
              برای ایرانیان خارج از کشور، معادل دلاری/کانادایی/درهم با همان پکیج‌ها محاسبه و تسویه می‌شود.
            </p>
          </div>
        </section>

        {/* ===== دیاسپورا ===== */}
        <DiasporaSection locale="fa" altPath="/en/services/lead-generation" />

        {/* ===== راهنماهای مرتبط ===== */}
        <BlogGuidesSection locale="fa" service="lead-generation" />

        {/* ===== سرویس‌های دیگر ===== */}
        <OtherServices locale="fa" current="lead-generation" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="سوالات متداول" title="پرسش‌های پرتکرار جذب لید اجاره" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={LEAD_GEN_FAQS_FA} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== CTA تست رایگان ===== */}
        <TrialCtaBand
          locale="fa"
          title="نیمی از قیف لید، خود نرم‌افزار است"
          description="تقویم رزرو، قرارداد دیجیتال و CRM رنتال از قبل ساخته‌شده‌اند؛ قیف لید شما فقط باید به آن‌ها وصل شود — ۷ روز رایگان تست کنید."
        />

        {/* ===== فرم جذب لید ===== */}
        <LeadFormSection
          locale="fa"
          title="قیف لید شما رایگان طرح‌ریزی می‌شود"
          description="نوع کسب‌وکار اجاره و کانال فعلی‌تان را بنویسید؛ یک طرح اولیهٔ قیف (کانال‌ها، لندینگ‌گ‌ها، اتوماسیون) در کمتر از ۲ ساعت کاری دریافت می‌کنید."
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
