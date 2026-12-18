import type { Metadata } from "next";
import { Tag } from "lucide-react";
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  SITE_URL,
  type FaqItem,
} from "@/lib/seo";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
import { NewsletterWidget } from "@/components/newsletter-widget";
import { ScrollProgress } from "@/components/ux/scroll-progress";
import { Badge } from "@/components/ui/badge";
import { RentalPricingCalculator } from "./rental-pricing-calculator";
import {
  ToolBreadcrumb,
  ToolFaqSection,
  ToolHero,
  ToolHowItWorks,
  ToolPageFooter,
  ToolPageHeader,
  ToolRelatedLinks,
  ToolSeoSection,
  ToolStickyCta,
} from "@/components/calculators/tool-page-parts";

// FIX(Task10-SEO): عنوان متادیتا از ۶۵ کاراکتر فراتر می‌رفت (با پسوند برند) —
// کوتاه‌ شد؛ عنوان هم‌نام h1 و کلیدواژه‌ها در description محفوظ‌اند.
const title = "محاسبهٔ قیمت اجاره تجهیزات | ماشین‌حساب نرخ";
const description =
  "محاسبهٔ قیمت اجاره تجهیزات با فرمول شش‌عاملی: نرخ روزانه، هفتگی و ماهانه، نرخ فصل اوج و مرده، روزهای سربه‌سر و نمودار حساسیت به نرخ استفاده — رایگان، بدون ثبت‌نام، در مرورگر.";
const url = `${SITE_URL}/calculators/rental-pricing`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب قیمت‌گذاری اجاره تجهیزات")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه قیمت اجاره تجهیزات",
      "قیمت گذاری اجاره تجهیزات",
      "ماشین حساب نرخ اجاره",
      "نرخ روزانه اجاره تجهیزات",
      "قیمت اجاره لیفتراک",
      "فرمول قیمت گذاری اجاره",
      "نقطه سر به سر اجاره",
      "نرخ استفاده تجهیزات",
      "رنتال",
    ].map((k) => interpolateBrand(k, brand)),
    alternates: { canonical: url },
    openGraph: {
      title: interpolateBrand(title, brand),
      description,
      url,
      type: "website",
      locale: "fa_IR",
      siteName: interpolateBrand("رنتال", brand),
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
    robots: { index: true, follow: true },
  };
}

/* ---------------- دادهٔ ساختاریافته ---------------- */

const webAppSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${url}#app`,
  name: "ماشین‌حساب قیمت‌گذاری اجاره تجهیزات",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "محاسبهٔ نرخ روزانهٔ اجاره با فرمول شش‌عاملی",
    "نرخ هفتگی و ماهانه با تخفیف پله‌ای",
    "نرخ روزانهٔ فصل اوج و فصل مرده (فصلی‌بودن بازار)",
    "نمودار درآمد، هزینه و سود ماهانه",
    "نمودار حساسیت نرخ و سود به نرخ استفاده",
    "محاسبهٔ روزهای سربه‌سر در ماه",
    "برآورد سود سالانهٔ هر تجهیز",
    "تفکیک شفاف فرمول قیمت‌گذاری",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "چگونه نرخ اجارهٔ تجهیزات را قیمت‌گذاری کنیم؟",
  description:
    "قیمت‌گذاری اجاره تجهیزات در ۴ گام: هزینهٔ کامل هر روز اجاره، سهم نگهداری و حاشیهٔ سود، نرخ روزانه و بازبینی با نرخ استفاده",
  inLanguage: "fa-IR",
  totalTime: "PT5M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "هزینهٔ کامل هر روز اجاره",
      text: "قیمت خرید را بر عمر مفید تقسیم کنید تا استهلاک ماهانه به دست آید؛ آن را به همراه سربار ماهانه بر روزهای اجاره‌شدهٔ ماه پخش کنید.",
    },
    {
      "@type": "HowToStep",
      name: "سهم نگهداری و حاشیهٔ هدف",
      text: "درصد نگهداری و تعمیرات و حاشیهٔ سود هدف را از درآمد کم کنید تا سهمی که باید هزینه‌ها را بپوشاند مشخص شود.",
    },
    {
      "@type": "HowToStep",
      name: "محاسبهٔ نرخ روزانه",
      text: "هزینهٔ کامل هر روز اجاره را بر سهم باقیمانده تقسیم کنید تا نرخ روزانهٔ پیشنهادی به دست آید؛ برای هفتگی و ماهانه تخفیف پله‌ای بدهید.",
    },
    {
      "@type": "HowToStep",
      name: "بازبینی با نرخ استفاده",
      text: "نرخ استفاده و روزهای سربه‌سر را ببینید؛ اگر نرخ استفاده پایین است، خرید تجهیز بعدی را بهبود بهره‌وری ناوگان فعلی مقدم بدانید.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "قیمت‌گذاری اجاره", url },
]);

const faqs: FaqItem[] = [
  {
    question: "فرمول قیمت‌گذاری اجاره تجهیزات چیست؟",
    answer:
      "هزینهٔ کامل هر روز اجاره (استهلاک ماهانه + سربار ماهانه، تقسیم بر روزهای اجره‌شدهٔ ماه) را بر «۱ منهای درصد نگهداری منهای حاشیهٔ سود هدف» تقسیم کنید. نتیجه، نرخ روزانه‌ای است که هم هزینه‌ها را می‌پوشاند و هم حاشیهٔ هدف را نگه می‌دارد. همین صفحه این فرمول را گام‌به‌گام با اعداد شما تفکیک می‌کند.",
  },
  {
    question: "تخفیف قرارداد هفتگی و ماهانه چقدر باشد؟",
    answer:
      "رواج بازار ۵ تا ۱۵ درصد برای هفتگی و ۲۰ تا ۳۰ درصد برای ماهانه است؛ این ماشین‌حساب ۱۰ و ۲۵ درصد را مبنا گذاشته. منطق تخفیف این است که در قرارداد بلندتر، روزهای خالی کمتر می‌شود و هزینه‌های ثابت هر روز اجاره بر درآمدِ بیشتر پخش می‌شود — پس نرخ پایین‌تر همچنان سودده می‌ماند.",
  },
  {
    question: "نرخ استفاده (utilization) چه نقشی دارد؟",
    answer:
      "مهم‌ترین عدد پنهان قیمت‌گذاری: استهلاک و سربار باید روی روزهای «اجاره‌داده‌شده» پخش شوند نه کل روزهای ماه. اگر نرخ استفاده ۵۰٪ باشد، هر روز اجاره عملاً دو برابر استهلاکِ روزانهٔ تقویمی را باید جبران کند — برای همین دو دستگاه با قیمت خرید یکسان می‌توانند نرخ‌های کاملاً متفاوت داشته باشند.",
  },
  {
    question: "این ماشین‌حساب برای چه کسب‌وکارهایی مناسب است؟",
    answer:
      "هر کسب‌وکار اجاره‌ای که دارایی را برای دوره‌های کوتاه واگذار می‌کند: لیفتراک و ماشین‌آلات ساختمانی، ژنراتور، دوربین و تجهیزات تولید محتوا، صدا و نور رویداد، کمپرسور و ابزار صنعتی. برای چارچوب کامل‌تر، راهنمای فرمول قیمت‌گذاری اجاره را در وبلاگ رنتال بخوانید و برای مبنای تصمیم خرید تجهیز جدید از ماشین‌حساب بازگشت سرمایه استفاده کنید.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function RentalPricingPage() {
  const brand = await getBrandName();
  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: interpolateBrand(
            JSON.stringify([webAppSchema, howToSchema, breadcrumbSchema, faqSchema]),
            brand
          ),
        }}
      />

      <ToolPageHeader brand={brand} />

      <main className="flex-1">
        <ScrollProgress />

        <ToolHero
          badge="ابزار رایگان — محاسبهٔ لحظه‌ای در مرورگر"
          badgeIcon={Tag}
          title="ماشین‌حساب قیمت‌گذاری اجاره تجهیزات"
          description="نرخ روزانهٔ اجاره را با فرمول شش‌عاملی بگیرید: استهلاک، نرخ استفاده، نگهداری، سربار و حاشیهٔ سود هدف — به‌علاوهٔ نرخ هفتگی و ماهانه با تخفیف پله‌ای، نقطهٔ سربه‌سر و سود سالانهٔ تخمینی."
          tags={["فرمول شش‌عاملی", "نرخ هفتگی و ماهانه", "نقطهٔ سربه‌سر", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب قیمت‌گذاری اجاره" />

          {/* ابزار تعاملی */}
          <RentalPricingCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="محاسبهٔ قیمت اجاره تجهیزات در ۴ گام"
            steps={[
              {
                title: "هزینهٔ مالکیت را وارد کنید",
                desc: "قیمت خرید، عمر مفید و سربار ماهانهٔ تخصیصی دستگاه — هزینهٔ واقعی مالکیت، نه فقط قیمت تابلو.",
              },
              {
                title: "بهره‌بری و حاشیه را تنظیم کنید",
                desc: "نرخ استفاده و حاشیهٔ سود هدف را با اسلایدر تنظیم کنید؛ نگهداری را از درآمد جدا کنید.",
              },
              {
                title: "فصلی‌بودن بازار را لحاظ کنید",
                desc: "نرخ فصل اوج و فصل مرده را تعیین کنید تا تقویم تقاضای ۱۴۰۵ در قیمت دیده شود.",
              },
              {
                title: "نرخ‌ها و سربه‌سر را بخوانید",
                desc: "نرخ روزانه/هفتگی/ماهانه + روزهای سربه‌سر + نمودار حساسیت به نرخ استفاده — همه زنده.",
              },
            ]}
          />

          {/* محتوای آموزشی — منطق قیمت‌گذاری */}
          <ToolSeoSection title="چرا قیمت «حدس» در اجاره تجهیزات شکست می‌خورد؟" icon={Tag} id="how-it-works">
            <p>
              اشتباه رایج صاحبان ناوگان این است که نرخ اجاره را از رقبا کپی می‌کنند — بدون آنکه بدانند نرخِ رقیب
              برای چند روز اجارهٔ واقعی، چند درصد هزینهٔ تعمیر و چه حاشیهٔ سودی قیمت‌گذاری شده. دو دستگاه با قیمت خرید
              یکسان اما نرخ استفادهٔ ۴۵٪ و ۷۰٪، سودهای کاملاً متفاوتی می‌سازند؛ قیمت درست، عددی است که از{" "}
              <strong className="text-foreground">هزینهٔ کامل هر روز اجاره</strong> شما شروع می‌شود نه از تابلوهای رقیب.
            </p>
            <p>
              فرمول شش‌عاملی این صفحه همان چارچوبی است که در{" "}
              <a href="/blog/rental-pricing-formula-guide" className="font-medium text-primary hover:underline">
                راهنمای کامل فرمول قیمت‌گذاری اجاره تجهیزات
              </a>{" "}
              با مثال‌های عددی توضیح داده شده: استهلاک را روی روزهای اجره‌شده پخش کنید، سربار را تخصیص دهید، نگهداری
              و حاشیهٔ هدف را از درآمد جدا کنید. استراتژی رقابتی و جایگاه‌بندی قیمت را هم{" "}
              <a href="/blog/rental-pricing-strategy-guide" className="font-medium text-primary hover:underline">
                راهنمای استراتژی قیمت‌گذاری اجاره
              </a>{" "}
              و روان‌شناسی اثرگذاری آن را در{" "}
              <a href="/blog/rental-pricing-psychology" className="font-medium text-primary hover:underline">
                روان‌شناسی قیمت‌گذاری خدمات اجاره
              </a>{" "}
              بخوانید. اگر می‌خواهید بدانید نرخ استفاده و روزهای خواب هر دستگاه در
              ناوگان شما چقدر است، داشبورد KPI اجاره همین اعداد را زنده نگه می‌دارد — راهنمای آن را در{" "}
              <a href="/blog/rental-kpi-dashboard-guide" className="font-medium text-primary hover:underline">
                راهنمای داشبورد KPI اجاره تجهیزات
              </a>{" "}
              بخوانید.
            </p>
            <p>
              یک لایه که اکثر فرمول‌ها فراموش می‌کنند فصلی‌بودن بازار اجاره است: پیک ساخت‌وساز در بهار و تابستان،
              اوج رویدادها در تیر و مرداد، تقاضای ژنراتور در قطعی‌های گرمای تیر — با اسلایدرهای همین صفحه نرخ فصل
              اوج و فصل مرده را جدا حساب کنید تا در پیک سود بیشینه و در فصل مرده روزهای خالی پر شود. چارچوب کامل
              آن در{" "}
              <a href="/blog/seasonal-pricing-rental-guide" className="font-medium text-primary hover:underline">
                راهنمای قیمت‌گذاری فصلی اجاره تجهیزات
              </a>{" "}
              و{" "}
              <a href="/blog/seasonal-demand-rental" className="font-medium text-primary hover:underline">
                مدیریت تقاضای فصلی در اجاره
              </a>{" "}
              آمده است. برای تجهیزات گران که خسارت آن‌ها سنگین است، بعد از قیمت‌گذاری قدم بعدی تعیین ودیعه است؛{" "}
              <a href="/calculators/deposit" className="font-medium text-primary hover:underline">
                ماشین‌حساب ودیعه و خسارت
              </a>{" "}
              همان منطق را برای سپردهٔ قرارداد ادامه می‌دهد و برای تصمیم «دستگاه بعدی را بخرم یا ناوگان فعلی را
              بهتر بچرخانم؟» سراغ{" "}
              <a href="/calculators/roi" className="font-medium text-primary hover:underline">
                ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای
              </a>{" "}
              بروید.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط — لینک‌سازی داخلی */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/rental-pricing-formula-guide",
                title: "راهنمای فرمول قیمت‌گذاری اجاره",
                desc: "چارچوب کامل ۶ عاملی با مثال‌های عددی و خطاهای رایج قیمت‌گذاری",
              },
              {
                href: "/blog/rental-kpi-dashboard-guide",
                title: "داشبورد KPI اجاره تجهیزات",
                desc: "نرخ استفاده، درآمد هر دستگاه و روزهای خواب را زنده پایش کنید",
              },
              {
                href: "/blog/rental-pricing-strategy-guide",
                title: "استراتژی قیمت‌گذاری اجاره تجهیزات",
                desc: "نرخ روزانه، هفتگی و ماهانه با مثال‌های عددی",
              },
              {
                href: "/calculators/deposit",
                title: "ماشین‌حساب ودیعه و خسارت",
                desc: "ودیعهٔ مناسب را بر اساس ارزش تجهیز و ریسک خسارت محاسبه کنید",
              },
              {
                href: "/calculators/roi",
                title: "ماشین‌حساب بازگشت سرمایه تجهیزات",
                desc: "دورهٔ بازگشت سرمایه و بازدهی سالانهٔ هر دستگاه اجاره‌ای",
              },
              {
                href: "/calculators/depreciation",
                title: "ماشین‌حساب استهلاک تجهیزات",
                desc: "استهلاک خط مستقیم و نزولی با جدول سال‌به‌سال",
              },
              {
                href: "/features",
                title: "امکانات مدیریت اجاره تجهیزات",
                desc: "تقویم رزرو، قرارداد و فاکتور، سودآوری هر تجهیز و مدیریت ودیعه",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "خودکارسازی قیمت‌گذاری و مدیریت اجاره — با ۷ روز تست رایگان",
              },
            ]}
          />

          {/* سلب مسئولیت */}
          <div className="mt-10">
            <Badge variant="outline" className="text-[11px] text-muted-foreground">
              سلب مسئولیت
            </Badge>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              این ابزار تخمینی و آموزشی است؛ محاسبات در مرورگر شما انجام می‌شود و هیچ داده‌ای ارسال نمی‌شود. نرخ‌های
              نهایی باید با شرایط محلی بازار، مالیات، بهرهٔ تسهیلات و استراتژی رقابتی شما تنظیم شود و جایگزین مشاورهٔ
              مالی نیست.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول قیمت‌گذاری اجاره تجهیزات" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="rental-pricing-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
