import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Check,
  CircleDollarSign,
  Crosshair,
  Gauge,
  LineChart,
  Megaphone,
  Search,
  ShieldCheck,
  Target,
  Youtube,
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
import { AREA_SERVED_SCHEMA, GOOGLE_ADS_FAQS_FA, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/services/google-ads/page.tsx — «متخصص گوگل ادز کسب‌وکار اجاره»
// ------------------------------------------------------------
// لندینگ مدیریت گوگل ادز: انواع کمپین، شرح خدمات، مدل‌های قیمت،
// جدول بودجهٔ نمونه، FAQ، فرم جذب لید (POST /api/leads) و
// hreflang دوسویه با نسخهٔ EN.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "متخصص گوگل ادز کسب‌وکار اجاره تجهیزات";
const PAGE_DESCRIPTION =
  "مدیریت گوگل ادز برای کسب‌وکار اجاره: کمپین جست‌وجو، Performance Max و ریمارکتینگ — بهینه‌سازی مستمر بودجه در رنتال با گزارش شفاف ماهانه و مشاورهٔ اول رایگان.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/google-ads`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    keywords: [
      "متخصص گوگل ادز اجاره",
      "گوگل ادز اجاره تجهیزات",
      "تبلیغات گوگل اجاره",
      "کمپین گوگل ادز اجاره تجهیزات",
      "مدیریت تبلیغات اجاره",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        fa: canonical,
        en: `${siteUrl}/en/services/google-ads`,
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

const CAMPAIGN_TYPES = [
  {
    icon: Search,
    title: "جست‌وجو (Search)",
    desc: "گرفتن تقاضای موجود: کسی که همین حالا «اجاره ژنراتور تهران» یا «generator rental Toronto» را جست‌وجو می‌کند — با کلمات منفی که پول شما را روی جست‌وجوهای اشتباه نمی‌سوزانند.",
  },
  {
    icon: Megaphone,
    title: "Display و برندینگ",
    desc: "دیده‌شدن در سایت‌های مرتبط رویداد و ساختگاه؛ برای وقتی بازار باید اسم شما را بشناسد قبل از فصل پرکار.",
  },
  {
    icon: Youtube,
    title: "یوتیوب",
    desc: "ویدیوهای تجهیزات و نمونه‌کارها؛ برای بازارهای خارج از کشور که یوتیوب اولین جای جست‌وجوی مرجع است.",
  },
  {
    icon: Gauge,
    title: "Performance Max",
    desc: "پوشش هوشمند همهٔ شبکه‌های گوگل با یک کمپین — با سیگنال‌های تبدیل واقعی از رنتال که گوگل را دقیق‌تر می‌کند.",
  },
  {
    icon: Crosshair,
    title: "ریمارکتینگ",
    desc: "بازگشت کسی که کاتالوگ را دید، قیمت را خواند ولی نخرید — با پیام و پیشنهاد درست در لحظهٔ درست.",
  },
  {
    icon: LineChart,
    title: "ردیابی و گزارش",
    desc: "از کلیک تا قرارداد: اتصال تبدیل‌ها به رنتال تا بدانید هر دلار تبلیغ چند تومان (یا چند دلار) اجاره آورده.",
  },
];

const INCLUDED = [
  "راه‌اندازی کامل حساب تبلیغاتی و پیکسل ردیابی",
  "تحقیق کلمات کلیدی + لیست کلمات منفی صنف اجاره",
  "نوشتن تبلیغ‌های تعاملی (عنوان‌ها و توضیحات فروش‌محور)",
  "طراحی صفحات فرود هم‌خوان با تبلیغ (در صورت نیاز)",
  "A/B تست مستمر تبلیغ‌ها و صفحات",
  "گزارش ماهانه: هزینه، کلیک، لید، هزینهٔ هر قرارداد",
];

const PRICING_MODELS = [
  {
    icon: CircleDollarSign,
    name: "درصدی از بودجه",
    price: "۱۵٪ از بودجهٔ ماهانه",
    note: "حداقل ۸ میلیون تومان در ماه — با رشد بودجه، نرخ مؤثر مدیریت برای شما کم می‌شود.",
    best: "برای کسب‌وکارهایی که می‌خواهند سریع مقیاس بدهند",
  },
  {
    icon: ShieldCheck,
    name: "ثابت ماهانه",
    price: "از ۱۵ میلیون تومان / ماه",
    note: "مستقل از اندازهٔ بودجهٔ تبلیغ — بودجهٔ کوچک و ثابت؟ این مدل صرفه‌جویی می‌کند.",
    best: "برای بودجه‌های مشخص و قابل‌پیش‌بینی",
  },
];

const BUDGET_EXAMPLES = [
  { spend: "۱۰۰ دلار", mgmt: "۸ میلیون تومان", suitable: "شروع محتاطانه — تست کلمات کلیدی", leads: "≈ ۵ تا ۱۵ لید" },
  { spend: "۳۰۰ دلار", mgmt: "۱۲ میلیون تومان", suitable: "رشد پایدار — رایج‌ترین بازهٔ اجاره‌دهندگان", leads: "≈ ۲۰ تا ۴۵ لید" },
  { spend: "۵۰۰ دلار", mgmt: "۱۸ میلیون تومان", suitable: "فصل پرکار و بازارهای رقابتی شهری", leads: "≈ ۳۵ تا ۷۵ لید" },
];

export default async function GoogleAdsServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/services/google-ads`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "متخصص گوگل ادز کسب‌وکار اجاره تجهیزات",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "Google Ads Management for Rental Businesses",
    inLanguage: "fa-IR",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "دو مدل مدیریت: ۱۵٪ از بودجهٔ ماهانه (حداقل ۸ میلیون تومان) یا ثابت از ۱۵ میلیون تومان در ماه — بودجهٔ تبلیغ جدا و مستقیم به گوگل.",
  });

  const faqSchema = generateFaqSchema(GOOGLE_ADS_FAQS_FA);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "خانه", url: siteUrl },
    { name: "خدمات رشد", url: `${siteUrl}/services` },
    { name: "گوگل ادز", url: canonical },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="fa" />

      <main className="flex-1">
        {/* ===== هیرو ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              سرویس گوگل ادز — مخصوص صنعت اجاره
            </span>
          }
          title={
            <>
              متخصص گوگل ادز کسب‌وکار اجاره — هر دلار تبلیغ، <span className="text-emerald-400">قرارداد اجاره</span> شود
            </>
          }
          description={
            <>
              گوگل ادز در صنعت اجاره ریاضی روشنی دارد: مشتری در لحظهٔ نیاز جست‌وجو می‌کند و اولین پاسخ قابل‌اعتماد را
              می‌گیرد. ما کمپین‌هایی می‌سازیم که پول را روی جست‌وجوهای اشتباه نمی‌سوزانند — با کلمات منفی صنف اجاره،
              صفحات فرود هم‌خوان و ردیابی از کلیک تا قرارداد در رنتال.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              دریافت برنامهٔ تبلیغاتی رایگان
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
            { value: "از ۱۰۰ دلار/ماه", label: "حداقل بودجهٔ واقع‌بینانهٔ تبلیغ" },
            { value: "۱۵٪ یا ثابت", label: "دو مدل شفاف مدیریت" },
            { value: "۴ تا ۸ هفته", label: "تا تثبیت هزینهٔ هر لید" },
          ]}
        />

        {/* ===== انواع کمپین ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb locale="fa" items={[{ label: "خدمات رشد", href: "/services" }, { label: "گوگل ادز" }]} />
            </div>
            <SectionHeader
              eyebrow="انواع کمپین"
              title="شش ابزار گوگل — بسته به مرحلهٔ رشد شما"
              description="نه همه را با هم؛ ترکیب درست برای بازار و بودجهٔ شما در جلسهٔ رایگان مشخص می‌شود."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAMPAIGN_TYPES.map((c, i) => (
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

        {/* ===== چه چیزی شامل می‌شود ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <SectionHeader
                eyebrow="داخل پکیج"
                title="چه چیزی تحویل می‌گیرید؟"
                description="مدیریت ادز یعنی فقط «کمپین روشن کردن» نیست؛ این کارهای ماست، هر ماه."
              />
              <Reveal delay={160}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/features"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    ردیابی لید در رنتال
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    پلن‌های نرم‌افزار
                  </Link>
                </div>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <ul className="space-y-3">
                {INCLUDED.map((item) => (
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

        {/* ===== مدل‌های قیمت + جدول بودجه ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="مدل‌های قیمت"
              title="هزینهٔ مدیریت — دو مدل شفاف"
              description="بودجهٔ تبلیغ همیشه مستقیم به گوگل می‌رود و در پنل خودتان قابل مشاهده است؛ ما فقط حق مدیریت می‌گیریم."
            />
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {PRICING_MODELS.map((m, i) => (
                <Reveal key={m.name} delay={i * 70}>
                  <div
                    className={`h-full rounded-3xl border p-7 ${
                      i === 0
                        ? "border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/10"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                        <m.icon className="h-5.5 w-5.5" aria-hidden="true" />
                      </span>
                      <h3 className="text-lg font-extrabold text-foreground">{m.name}</h3>
                    </div>
                    <p className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">{m.price}</p>
                    <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{m.note}</p>
                    <p className="mt-3 text-[12px] font-bold text-emerald-600">{m.best}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={140}>
              <div className="mt-12">
                <h3 className="text-base font-extrabold text-foreground">جدول بودجهٔ نمونه — برای تخمین سریع</h3>
                <p className="mt-2 text-[12.5px] leading-6 text-muted-foreground">
                  اعداد تقریبی و بر اساس نرخ‌های رایج صنعت اجاره‌اند؛ رقم دقیق لید به شهر، تجهیز و کیفیت صفحهٔ فرود شماست.
                  حق مدیریت بر پایهٔ مدل درصدی (۱۵٪) محاسبه شده است.
                </p>
                <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-right text-[13px]">
                      <thead>
                        <tr className="border-b border-border bg-muted/60 text-foreground">
                          <th className="px-4 py-3.5 font-extrabold">بودجهٔ تبلیغ (ماهانه)</th>
                          <th className="px-4 py-3.5 font-extrabold">حق مدیریت</th>
                          <th className="px-4 py-3.5 font-extrabold text-emerald-700">مناسب برای</th>
                          <th className="px-4 py-3.5 font-extrabold">لید تقریبی/ماه</th>
                        </tr>
                      </thead>
                      <tbody>
                        {BUDGET_EXAMPLES.map((row) => (
                          <tr key={row.spend} className="border-b border-border/60 last:border-0">
                            <td className="px-4 py-3 font-bold text-foreground">{row.spend}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.mgmt}</td>
                            <td className="bg-emerald-500/[0.04] px-4 py-3 font-semibold text-foreground">{row.suitable}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.leads}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== دیاسپورا ===== */}
        <DiasporaSection locale="fa" altPath="/en/services/google-ads" />

        {/* ===== راهنماهای مرتبط ===== */}
        <BlogGuidesSection locale="fa" service="google-ads" />

        {/* ===== سرویس‌های دیگر ===== */}
        <OtherServices locale="fa" current="google-ads" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="سوالات متداول" title="پرسش‌های پرتکرار گوگل ادز اجاره" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={GOOGLE_ADS_FAQS_FA} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== CTA تست رایگان ===== */}
        <TrialCtaBand
          locale="fa"
          title="تبلیغ که به نرم‌افزار وصل نیست، نصف‌هدر است"
          description="لیدهای گوگل ادز را مستقیم داخل CRM رنتال ببینید: چه کسی کلیک کرد، چه چیزی خواست و کدام کمپین قرارداد ساخت — ۷ روز رایگان."
        />

        {/* ===== فرم جذب لید ===== */}
        <LeadFormSection
          locale="fa"
          title="برنامهٔ تبلیغاتی رایگان بگیرید"
          description="نوع تجهیزات و شهر هدف را در فرم بنویسید؛ یک برنامهٔ اولیهٔ کمپین (کلمات کلیدی، بودجهٔ پیشنهادی، برآورد لید) در کمتر از ۲ ساعت کاری دریافت می‌کنید."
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
