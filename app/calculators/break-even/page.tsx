import type { Metadata } from "next";
import { Scale } from "lucide-react";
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
import { BreakEvenCalculator } from "./break-even-calculator";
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

const title = "محاسبهٔ نقطهٔ سربه‌سر ناوگان اجاره | ماشین‌حساب";
const description =
  "محاسبهٔ نقطهٔ سربه‌سر کسب‌وکار اجاره تجهیزات: روزهای سربه‌سر ماهانه، سهم هزینهٔ ثابت هر تجهیز، نرخ استفادهٔ سربه‌سر و حاشیهٔ ایمنی با نمودار کلاسیک سربه‌سر — رایگان، بدون ثبت‌نام، در مرورگر.";
const url = `${SITE_URL}/calculators/break-even`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه نقطه سربه سر",
      "ماشین حساب نقطه سربه سر اجاره",
      "نقطه سر به سر کسب و کار اجاره",
      "محاسبه نقطه سربه سر ناوگان",
      "حاشیه مشارکت اجاره تجهیزات",
      "هزینه ثابت و متغیر اجاره",
      "حاشیه ایمنی کسب و کار",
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
  name: "ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره تجهیزات",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "محاسبهٔ روزهای سربه‌سر ماهانهٔ کل ناوگان از هزینهٔ ثابت و حاشیهٔ مشارکت",
    "تخصیص هزینهٔ ثابت به هر تجهیز و سربه‌سر هر دستگاه",
    "نرخ استفادهٔ سربه‌سر کل ناوگان (٪ ظرفیت)",
    "حاشیهٔ ایمنی: چقدر قرارداد می‌توانید از دست بدهید",
    "نمودار کلاسیک سربه‌سر: خط درآمد و هزینهٔ کل",
    "جدول حساسیت سربه‌سر در سه سناریوی نرخ",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "نقطهٔ سربه‌سر کسب‌وکار اجاره تجهیزات را چطور محاسبه کنیم؟",
  description:
    "محاسبهٔ نقطهٔ سربه‌سر ناوگان اجاره در ۴ گام: هزینهٔ ثابت، حاشیهٔ مشارکت هر روز اجاره، روزهای سربه‌سر و حاشیهٔ ایمنی",
  inLanguage: "fa-IR",
  totalTime: "PT4M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "هزینهٔ ثابت ماهانه",
      text: "اجارهٔ انبار، حقوق پایه، بیمه و هر هزینه‌ای که فارغ از اجاره رفتن تجهیزات می‌پردازید را جمع بزنید.",
    },
    {
      "@type": "HowToStep",
      name: "حاشیهٔ مشارکت",
      text: "از نرخ روزانه، هزینهٔ متغیر هر روز اجاره (سوخت، اپراتور، حمل) را کم کنید تا حاشیهٔ مشارکت به‌دست آید.",
    },
    {
      "@type": "HowToStep",
      name: "روزهای سربه‌سر",
      text: "هزینهٔ ثابت را بر حاشیهٔ مشارکت تقسیم کنید — عدد حاصل، مجموع روزهای اجاره‌ای است که ماهانه باید بفروشید تا زیان نکنید.",
    },
    {
      "@type": "HowToStep",
      name: "حاشیهٔ ایمنی",
      text: "فاصلهٔ روزهای اجارهٔ فعلی شما تا نقطهٔ سربه‌سر را درصد بگیرید — همین عدد مقاومت کسب‌وکار در فصل مرده است.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "نقطهٔ سربه‌سر ناوگان", url },
]);

const faqs: FaqItem[] = [
  {
    question: "نقطهٔ سربه‌سر کسب‌وکار اجاره تجهیزات چطور محاسبه می‌شود؟",
    answer:
      "فرمول ساده اما قدرتمند است: کل هزینهٔ ثابت ماهانه را بر حاشیهٔ مشارکت هر روز اجاره (نرخ روزانه منهای هزینهٔ متغیر همان روز) تقسیم کنید. حاصل، مجموع روزهای اجاره‌ای است که در ماه باید بفروشید تا نه سود کنید نه زیان. این ماشین‌حساب همان عدد را برای کل ناوگان و به تفکیک هر دستگاه نشان می‌دهد و نمودار کلاسیک سربه‌سر (تلاقی خط درآمد و هزینه) هم رسم می‌کند.",
  },
  {
    question: "تفاوت هزینهٔ ثابت و متغیر در کسب‌وکار اجاره چیست؟",
    answer:
      "هزینهٔ ثابت همان‌هایی هستند که حتی اگر هیچ دستگاهی اجاره نرود می‌پردازید: اجارهٔ انبار و دفتر، حقوق پایه پرسنل، بیمهٔ تجهیزات، سیستم و نرم‌افزار. هزینهٔ متغیر فقط با اجاره رفتن دستگاه می‌آید: سوخت، اپراتور، حمل‌ونقل و سهم تعمیرات. اشتباه رایج، جا زدن هزینه‌های شبه‌ثابت (مثل تعمیرات) در دستهٔ متغیر است — تعمیرات را به‌صورت درصدی از درآمد یا نرخ روزانه لحاظ کنید، نه در هزینهٔ ثابت.",
  },
  {
    question: "حاشیهٔ ایمنی چند درصد برای شرکت اجاره‌ای خوب است؟",
    answer:
      "حاشیهٔ ایمنی یعنی چند درصد از قراردادهای فعلی می‌توانید از دست بدهید و هنوز سربه‌سر بمانید. زیر ۱۰٪ یعنی یک فصل مرده یا یک رقیب تهاجمی شما را زیان‌ده می‌کند؛ ۲۰ تا ۳۰٪ برای کسب‌وکار اجاره‌ایِ فصلی معقول است؛ بالای ۳۰٪ یعنی جای رشد و قیمت‌گذاری جسورانه‌تر دارید. اگر حاشیهٔ ایمنی کم است، یا هزینهٔ ثابت را کم کنید یا نرخ استفادهٔ ناوگان را بالا ببرید.",
  },
  {
    question: "با بزرگ‌کردن ناوگان، سربه‌سر چه می‌شود؟",
    answer:
      "دو اثر هم‌جهت: خرید دستگاه جدید هزینهٔ ثابت (استهلاک، بیمه، انبار) را بالا می‌برد و نقطهٔ سربه‌سر را دورتر می‌کند؛ اما اگر تقاضا پشت دستگاه باشد، هر دستگاه جدید حاشیهٔ مشارکت تازه می‌آورد و سهم هزینهٔ ثابت هر دستگاه را کم می‌کند — سربه‌سرِ هر تجهیز را در همین صفحه با تغییر تعداد تجهیزات ببینید. برای تصمیم خرید دستگاه بعدی، ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای نگاه کامل‌تری می‌دهد.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function BreakEvenPage() {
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
          badge="ابزار رایگان — نمودار کلاسیک سربه‌سر"
          badgeIcon={Scale}
          title="ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره"
          description="ماهانه چند روز اجاره باید بفروشید تا ضرر نکنید؟ نقطهٔ سربه‌سر کل ناوگان و هر دستگاه، نرخ استفادهٔ سربه‌سر، حاشیهٔ ایمنی و نمودار تلاقی درآمد و هزینه — همه در یک صفحه و زنده با ورودی‌های شما."
          tags={["روزهای سربه‌سر ماهانه", "سهم هزینهٔ ثابت هر تجهیز", "حاشیهٔ ایمنی", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب نقطهٔ سربه‌سر ناوگان" />

          {/* ابزار تعاملی */}
          <BreakEvenCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="محاسبهٔ نقطهٔ سربه‌سر در ۴ گام"
            steps={[
              {
                title: "هزینهٔ ثابت را جمع بزنید",
                desc: "اجارهٔ انبار، حقوق پایه، بیمه و هزینه‌هایی که فارغ از اجاره رفتن دستگاه می‌پردازید.",
              },
              {
                title: "حاشیهٔ مشارکت را حساب کنید",
                desc: "نرخ روزانه منهای هزینهٔ متغیر هر روز اجاره — سوخت، اپراتور و حمل.",
              },
              {
                title: "روزهای سربه‌سر را بخوانید",
                desc: "هزینهٔ ثابت ÷ حاشیهٔ مشارکت = مجموع روزهایی که ماهانه باید بفروشید.",
              },
              {
                title: "حاشیهٔ ایمنی را بسنجید",
                desc: "فاصلهٔ وضعیت فعلی تا سربه‌سر — مقاومت شما در فصل مرده و جنگ قیمتی.",
              },
            ]}
          />

          {/* محتوای آموزشی */}
          <ToolSeoSection title="نقطهٔ سربه‌سر — عددی که نشان می‌دهد کسب‌وکار واقعاً از کجا سود می‌کند" icon={Scale} id="how-it-works">
            <p>
              خیلی از شرکت‌های اجاره‌ای ماه‌ها روی «سود روی کاغذ» زندگی می‌کنند و نمی‌دانند واقعاً از کدام
              قرارداد به بعد پول واقعی ساخته می‌شود. محاسبهٔ نقطهٔ سربه‌سر این ابهام را حذف می‌کند:
              کل هزینهٔ ثابت ماهانه (اجارهٔ انبار، حقوق پایه، بیمه، سیستم‌ها) را بر حاشیهٔ مشارکت هر روز
              اجاره (نرخ روزانه منهای هزینهٔ متغیر) تقسیم کنید — حاصل، مجموع روز‌هایی است که در ماه
              باید اجاره بدهید تا فقط سرِ آب باشید. هر روزِ بعد از آن، پول واقعی به جیب شما می‌آید.
              چارچوب کامل فرمول و مثال‌های عددی را در{" "}
              <a href="/blog/rental-fleet-break-even" className="font-medium text-primary hover:underline">
                راهنمای نقطهٔ سربه‌سر ناوگان اجاره
              </a>{" "}
              و{" "}
              <a href="/blog/break-even-calculator-guide" className="font-medium text-primary hover:underline">
                راهنمای کامل محاسبهٔ نقطهٔ سربه‌سر
              </a>{" "}
              بخوانید.
            </p>
            <p>
              در کسب‌وکار اجاره تجهیزات، نقطهٔ سربه‌سر دو سطح دارد و همین‌جاست که اکثر محاسبات ساده
              خطا می‌کنند: سطح ناوگان (کل شرکت چند روز اجاره می‌خواهد؟) و سطح دستگاه (هر تجهیز چند روز
              در ماه باید کار کند تا سهم هزینهٔ ثابتش را بدهد؟). دستگاهی که سهمش را نمی‌دهد، عملاً
              بقیهٔ ناوگان را می‌خورد — همین ماشین‌حساب هر دو سطح را با هم نشان می‌دهد و با تغییر
              تعداد تجهیزات، اثر بزرگ‌شدن ناوگان بر سهم هزینهٔ ثابت هر دستگاه را زنده می‌بینید. برای
              تحلیل چندمحصولی با وزن فروش،{" "}
              <a href="/blog/multi-product-break-even-analysis" className="font-medium text-primary hover:underline">
                نقطهٔ سربه‌سر چند محصولی
              </a>{" "}
              و برای بهبود ظرفیت،{" "}
              <a href="/blog/fleet-utilization-optimization" className="font-medium text-primary hover:underline">
                بهینه‌سازی بهره‌وری ناوگان
              </a>{" "}
              را بخوانید.
            </p>
            <p>
              بعد از سربه‌سر، قدم بعدی سود هدفمند است: نرخ روزانه‌ای که حاشیهٔ هدف را هم بسازد را از{" "}
              <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                ماشین‌حساب قیمت‌گذاری اجاره
              </a>{" "}
              بگیرید؛ برای هر دستگاه جدیدی که می‌خواهید اضافه کنید،{" "}
              <a href="/calculators/roi" className="font-medium text-primary hover:underline">
                ماشین‌حساب بازگشت سرمایه تجهیزات
              </a>{" "}
              تصمیم خرید را عددی می‌کند و برای پایش مستمر این سنجه‌ها،{" "}
              <a href="/blog/rental-kpi-metrics-guide" className="font-medium text-primary hover:underline">
                شاخص‌های KPI کسب‌وکار اجاره
              </a>{" "}
              فهرست کاملی از متریک‌ها و فرمول‌ها می‌دهد.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/rental-fleet-break-even",
                title: "نقطهٔ سربه‌سر ناوگان اجاره",
                desc: "محاسبه و تصمیم‌های خرید ۱۴۰۵ با مثال عددی",
              },
              {
                href: "/blog/break-even-calculator-guide",
                title: "راهنمای کامل محاسبهٔ سربه‌سر",
                desc: "فرمول + مثال عددی + اشتباهات رایج",
              },
              {
                href: "/blog/fleet-utilization-optimization",
                title: "بهینه‌سازی بهره‌وری ناوگان",
                desc: "کاهش روزهای خواب و نزدیک‌شدن به سربه‌سر واقعی",
              },
              {
                href: "/calculators/rental-pricing",
                title: "ماشین‌حساب قیمت‌گذاری اجاره",
                desc: "نرخ روزانه با حاشیهٔ هدف و نرخ فصل اوج/مرده",
              },
              {
                href: "/calculators/roi",
                title: "ماشین‌حساب بازگشت سرمایه تجهیزات",
                desc: "دورهٔ بازگشت و بازدهی سالانهٔ هر دستگاه اجاره‌ای",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "سربه‌سر هر تجهیز را خودکار ببینید — با ۷ روز تست رایگان",
              },
            ]}
          />

          {/* سلب مسئولیت */}
          <div className="mt-10">
            <Badge variant="outline" className="text-[11px] text-muted-foreground">
              سلب مسئولیت
            </Badge>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              این ابزار تخمینی و آموزشی است؛ محاسبات در مرورگر شما انجام می‌شود و هیچ داده‌ای ارسال نمی‌شود.
              نقطهٔ سربه‌سر واقعی به ترکیب قراردادها، فصلی‌بودن تقاضا و هزینه‌های غیرمنتظره بستگی دارد و این
              محاسبه جایگزین تحلیل مالی حرفه‌ای نیست.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول نقطهٔ سربه‌سر" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="break-even-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
