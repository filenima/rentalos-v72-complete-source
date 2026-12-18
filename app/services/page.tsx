import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  ChevronLeft,
  Gauge,
  Layers,
  Magnet,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  type LucideIcon,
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
  ServiceHero,
  ServicesFooter,
  ServicesHeader,
  TrialCtaBand,
} from "@/components/services/page-chrome";
import { HUB_FAQS_FA, SERVICES, SERVICE_BLOG_GUIDES, SERVICE_SLUGS, type ServiceSlug } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/services/page.tsx — هاب «خدمات رشد رنتال» (فارسی)
// ------------------------------------------------------------
// صفحهٔ هاب ۴ سرویس رشد برای کسب‌وکارهای اجاره: طراحی سایت، سئو،
// گوگل ادز و جذب لید — با بخش «مخصوص ایرانیان خارج از کشور»،
// فرم جذب لید (POST /api/leads) و FAQ. hreflang دوسویه با /en/services.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "خدمات رشد کسب‌وکار اجاره: طراحی سایت، سئو، گوگل ادز";
const PAGE_DESCRIPTION =
  "خدمات رشد رنتال برای کسب‌وکارهای اجاره تجهیزات: طراحی سایت، سئو، گوگل ادز و جذب لید — مشاورهٔ رایگان، پشتیبانی دو‌زبانه برای ایرانیان خارج از کشور.";

const SERVICE_ICONS: Record<ServiceSlug, LucideIcon> = {
  "web-design": PenTool,
  seo: Search,
  "google-ads": Target,
  "lead-generation": Magnet,
};

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    keywords: [
      "طراح سایت اجاره",
      "متخصص سئو اجاره",
      "متخصص گوگل ادز",
      "جذب لید اجاره",
      "طراحی سایت کسب‌وکار اجاره",
      "خدمات بازاریابی اجاره تجهیزات",
      "سئو سایت اجاره",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        fa: canonical,
        en: `${siteUrl}/en/services`,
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

export default async function ServicesHubPage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services`;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "خانه", url: siteUrl },
    { name: "خدمات رشد", url: canonical },
  ]);

  // ItemList — چهار سرویس برای موتورهای جستجو
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "خدمات رشد رنتال برای کسب‌وکارهای اجاره",
    numberOfItems: SERVICE_SLUGS.length,
    itemListElement: SERVICE_SLUGS.map((slug, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: SERVICES[slug].faName,
      url: `${canonical}/${slug}`,
    })),
  };

  const faqSchema = generateFaqSchema(HUB_FAQS_FA);

  const allGuides = [
    SERVICE_BLOG_GUIDES["web-design"][0],
    SERVICE_BLOG_GUIDES.seo[0],
    SERVICE_BLOG_GUIDES["google-ads"][0],
    SERVICE_BLOG_GUIDES["lead-generation"][0],
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="fa" />

      <main className="flex-1">
        {/* ===== هیرو ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              خدمات رشد تیم رنتال
            </span>
          }
          title={
            <>
              خدمات رشد <span className="text-emerald-400">رنتال</span> برای کسب‌وکارهای اجاره
            </>
          }
          description={
            <>
              سایت می‌سازیم، سئو می‌آوریم، گوگل ادز را مدیریت می‌کنیم و قیف جذب لید را تا قرارداد می‌بندیم — همه توسط همان
              تیمی که نرم‌افزار مدیریت اجاره رنتال را ساخته است. برای اجاره‌خانهٔ ۱۰ دستگاهی تا ناوگان‌های
              چندشعبه، در ایران و خارج از کشور.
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
              درخواست مشاورهٔ رایگان
            </Link>
          }
          stats={[
            { value: "۴ سرویس تخصصی", label: "از سایت تا قیف لید — همه برای صنعت اجاره" },
            { value: "زیر ۲ ساعت کاری", label: "پاسخ به هر درخواست مشاوره (SLA مکتوب)" },
            { value: "تومان یا ارز", label: "تسویهٔ ریالی، دلاری، یورو یا درهم" },
          ]}
        />

        {/* ===== چهار سرویس ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="سرویس‌ها"
              title="چهار دندهٔ موتور رشد شما"
              description="هر سرویس مستقل کار می‌کند؛ اما با هم، یک مسیر یکپارچه از جستجوی مشتری تا قرارداد امضاشده می‌سازند."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {SERVICE_SLUGS.map((slug, i) => {
                const s = SERVICES[slug];
                const Icon = SERVICE_ICONS[slug];
                return (
                  <Reveal key={slug} delay={i * 70}>
                    <Link
                      href={`/services/${slug}`}
                      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/5 sm:p-8"
                    >
                      <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/[0.07] blur-2xl transition-opacity opacity-0 group-hover:opacity-100" aria-hidden="true" />
                      <div className="flex items-center justify-between">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-600">
                          <Icon className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-[11px] font-bold text-muted-foreground">
                          {`۰${i + 1}`.slice(-2)}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-extrabold text-foreground transition-colors group-hover:text-teal-700">
                        {s.faName}
                      </h3>
                      <p className="mt-2 flex-1 text-[13.5px] leading-7 text-muted-foreground">{s.faOneLiner}</p>
                      <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                        مشاهدهٔ جزئیات و پلن‌ها
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== چرا تیم سازندهٔ نرم‌افزار ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="تمایز ما"
              title="چرا آژانس معمولی نیستیم؟"
              description="ما اجاره را از درون می‌شناسیم: خودمان نرم‌افزار مدیریت اجاره ساخته‌ایم و می‌دانیم لید چطور باید به قرارداد برسد."
            />
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: Layers,
                  title: "جریان یکپارچه، نه جزیره‌ها",
                  desc: "سایت، تبلیغات و قیف لید مستقیم به پنل رنتال وصل می‌شوند؛ هیچ داده‌ای بین ابزارها گم نمی‌شود.",
                },
                {
                  icon: Gauge,
                  title: "بهینه برای سرعت و تبدیل",
                  desc: "همه‌چیز روی Core Web Vitals سبز و مسیر دو کلیکی تا «استعلام قیمت» بنا می‌شود — نه صرفاً قشنگی.",
                },
                {
                  icon: ShieldCheck,
                  title: "بدون قفل‌شدن (No lock-in)",
                  desc: "کد، دامنه و داده‌ها مال شماست؛ همان سیاست خروجی کامل داده که در خود نرم‌افزار داریم.",
                },
              ].map((c, i) => (
                <Reveal key={c.title} delay={i * 70}>
                  <div className="h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                    <c.icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                    <h3 className="mt-4 text-[15px] font-extrabold text-foreground">{c.title}</h3>
                    <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{c.desc}</p>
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
                  <Workflow className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  امکانات نرم‌افزار رنتال
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                >
                  <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  پلن‌ها و تعرفه‌ها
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
        <DiasporaSection locale="fa" altPath="/en/services" />

        {/* ===== راهنماهای مرتبط ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="مطالعهٔ بیشتر"
              title="راهنماهای رایگان ما را بخوانید"
              description="همان دانشی که در سرویس‌ها پیاده می‌کنیم، رایگان در بلاگ رنتال منتشر شده — قبل از هر تصمیمی بخوانید."
            />
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {allGuides.map((g, i) => (
                <Reveal key={g.href} delay={i * 70}>
                  <Link
                    href={g.href}
                    prefetch={false}
                    className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                  >
                    <h3 className="text-[14.5px] font-extrabold leading-7 text-foreground transition-colors group-hover:text-teal-700">
                      {g.faTitle}
                    </h3>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                      خواندن راهنمای کامل
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="سوالات متداول" title="پرسش‌های پرتکرار دربارهٔ خدمات رشد" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={HUB_FAQS_FA} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== CTA تست رایگان ===== */}
        <TrialCtaBand
          locale="fa"
          title="اول نرم‌افزار را بشناسید، بعد سرویس را انتخاب کنید"
          description="با ۷ روز تست رایگان رنتال، تقویم رزرو، قرارداد دیجیتال و CRM را ببینید؛ بعد مشخص می‌شود کدام سرویس رشد — سایت، سئو، ادز یا قیف لید — سریع‌ترین بازگشت سرمایه را برای شما دارد."
        />

        {/* ===== فرم جذب لید ===== */}
        <LeadFormSection
          locale="fa"
          title="مشاورهٔ رایگان رشد — بی‌تعهد"
          description="در یک تماس ۲۰ دقیقه‌ای، وضعیت فعلی سایت، سئو و تبلیغات شما را بررسی می‌کنیم و یک نقشهٔ راه مشخص با اولویت‌بندی هزینه می‌دهید. برای ایرانیان خارج از کشور، جلسه با ساعت کشور شماست."
          form={<LeadForm />}
        />
      </main>

      <ServicesFooter brand={brand} locale="fa" />

      {/* JSON-LD: BreadcrumbList + ItemList + FAQPage */}
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />
      <JsonLd data={faqSchema} />
    </div>
  );
}
