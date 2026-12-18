import type { Metadata } from "next";
import { Users } from "lucide-react";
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
import { LeadValueCalculator } from "./lead-value-calculator";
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
// کوتاه شد؛ عنوان هم‌نام h1 و کلیدواژه‌ها در description محفوظ‌اند.
const title = "محاسبهٔ ارزش هر لید | ماشین‌حساب LTV و CAC";
const description =
  "محاسبهٔ ارزش هر لید (LTV) و هزینهٔ جذب مشتری (CAC) با قراردادهای تکراری اجاره، دورهٔ بازگشت، نمودار بازگشت هزینهٔ جذب و نسبت سالم LTV به CAC — رایگان، بدون ثبت‌نام، محاسبهٔ لحظه‌ای در مرورگر.";
const url = `${SITE_URL}/calculators/lead-value`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب ارزش لید LTV/CAC")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه ارزش هر لید",
      "ماشین حساب ارزش لید",
      "محاسبه LTV",
      "محاسبه CAC",
      "نسبت LTV به CAC",
      "هزینه جذب مشتری",
      "ارزش طول عمر مشتری اجاره",
      "بازاریابی اجاره تجهیزات",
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
  name: "ماشین‌حساب ارزش لید (LTV/CAC)",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "محاسبهٔ ارزش طول عمر مشتری (LTV) از درآمد، دفعات اجاره و ماندگاری",
    "محاسبهٔ هزینهٔ جذب مشتری (CAC) از بودجهٔ بازاریابی و لید",
    "نسبت LTV:CAC با وضعیت‌بندی رنگی سبز/کهربایی/قرمز",
    "دورهٔ بازگشت هزینهٔ جذب مشتری به ماه",
    "نمودار بازگشت هزینهٔ جذب: سود تجمعی در برابر CAC",
    "نمودار ساختار LTV به تفکیک سال ماندگاری",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "چگونه ارزش لید و نسبت LTV/CAC را محاسبه کنیم؟",
  description:
    "محاسبهٔ ارزش طول عمر مشتری و هزینهٔ جذب در ۳ گام: اقتصاد مشتری، قیف بازاریابی و تفسیر نسبت",
  inLanguage: "fa-IR",
  totalTime: "PT4M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "اقتصاد مشتری",
      text: "میانگین درآمد هر قرارداد را در تعداد قراردادهای سالانه ضرب کنید و در حاشیهٔ سود ناخالص — سود سالانهٔ هر مشتری به دست می‌آید.",
    },
    {
      "@type": "HowToStep",
      name: "ارزش طول عمر",
      text: "سود سالانهٔ هر مشتری را در سال‌های ماندگاری ضرب کنید تا LTV محاسبه شود.",
    },
    {
      "@type": "HowToStep",
      name: "هزینهٔ جذب و تفسیر",
      text: "هزینهٔ بازاریابی ماهانه را بر مشتریان جدید ماه تقسیم کنید تا CAC به دست آید؛ نسبت LTV به CAC را با آستانهٔ ۳ تفسیر و دورهٔ بازگشت را بخوانید.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "ارزش لید (LTV/CAC)", url },
]);

const faqs: FaqItem[] = [
  {
    question: "نسبت LTV به CAC سالم چقدر است؟",
    answer:
      "قاعدهٔ تجربه‌شدهٔ بازار ۳ به ۱ است: هر تومانی که برای جذب مشتری خرج می‌کنید باید دست‌کم ۳ تومان سود ناخالص برگرداند. زیر ۳ یعنی رشد شما جریان نقدی را می‌خورد؛ زیر ۱ یعنی هر مشتری جدید عملاً زیان‌ساز است. این ماشین‌حساب نسبت شما را با رنگ سبز (۳ و بالاتر)، کهربایی (۱ تا ۳) و قرمز (زیر ۱) وضعیت‌بندی می‌کند.",
  },
  {
    question: "CAC من دقیقاً چطور محاسبه می‌شود؟",
    answer:
      "کل هزینهٔ بازاریابی ماهانه — تبلیغات، سایت و سئو، نیروی فروش و پیگیری — تقسیم بر تعداد مشتریان جدید همان ماه. دقت کنید که LTV این ابزار بر مبنای سود ناخالص است نه درآمد؛ چون سهمی که هزینه‌های مستقیم هر قرارداد (حمل، تعمیر، اپراتور) می‌برند واقعاً متعلق به مشتری نیست.",
  },
  {
    question: "در کسب‌وکار اجاره تجهیزات LTV چه تفاوتی دارد؟",
    answer:
      "اجاره تجهیزات ذاتاً کسب‌وکار تکرارشونده است: مشتریِ راضی هر بار که پروژه دارد برمی‌گردد و LTV او از یک قرارداد بسیار بزرگ‌تر می‌شود — به همین دلیل می‌توان برای جذب او بیشتر از یک فروشِ یک‌باره هزینه کرد. سه اهرم اصلی LTV در این صنعت: تعداد قرارداد در سال، حاشیهٔ سود هر قرارداد و سال‌های ماندگاری که با کیفیت تجهیز و سرویس پس از تحویل ساخته می‌شود.",
  },
  {
    question: "چطور نسبت LTV/CAC را بهتر کنم؟",
    answer:
      "چهار مسیر: افزایش ماندگاری با سرویس و یادآوری سرویس دوره‌ای، افزایش دفعات اجاره با پیشنهاد فعال (لیست تجهیزات آزاد هفتهٔ پیش رو)، بهبود حاشیه با قیمت‌گذاری فرمولی، و کاهش CAC با کانال‌های با تبدیل بالاتر — برای دو مسیر آخر، راهنمای جذب لید برای کسب‌وکار اجاره و ماشین‌حساب قیمت‌گذاری اجاره نقطهٔ شروع خوبی هستند.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function LeadValuePage() {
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
          badge="ابزار رایگان — وضعیت‌بندی رنگی سلامت بازاریابی"
          badgeIcon={Users}
          title="ماشین‌حساب ارزش لید (LTV/CAC)"
          description="ارزش واقعی هر لید را ببینید: ارزش طول عمر مشتری (LTV)، هزینهٔ جذب (CAC)، نسبت سالم LTV به CAC و دورهٔ بازگشت هزینهٔ جذب — با تفکیک این‌که این ارزش از کجا می‌آید و کدام اهرم را باید بکشید."
          tags={["LTV و CAC", "نسبت با رنگ سلامت", "دورهٔ بازگشت", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب ارزش لید" />

          {/* ابزار تعاملی */}
          <LeadValueCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="محاسبهٔ ارزش هر لید در ۴ گام"
            steps={[
              {
                title: "اقتصاد مشتری",
                desc: "میانگین درآمد هر قرارداد، تعداد قرارداد سالانه، حاشیهٔ سود ناخالص و سال‌های ماندگاری مشتری را وارد کنید.",
              },
              {
                title: "قیف بازاریابی",
                desc: "هزینهٔ بازاریابی ماهانه، تعداد لید و نرخ تبدیل لید به مشتری — همان اعدادی که از CRM خود دارید.",
              },
              {
                title: "خواندن نسبت",
                desc: "نسبت LTV به CAC با رنگ سلامت وضعیت‌بندی می‌شود: سبز ≥۳، کهربایی ۱ تا ۳، قرمز زیر ۱.",
              },
              {
                title: "نمودار بازگشت",
                desc: "نمودار بازگشت هزینه نشان می‌دهد سود تجمعی مشتری چه ماهی از هزینهٔ جذبش عبور می‌کند.",
              },
            ]}
          />

          {/* محتوای آموزشی */}
          <ToolSeoSection title="هر لید چند تومان می‌ارزد؟" icon={Users} id="how-it-works">
            <p>
              وقتی نمی‌دانید هر مشتری در طول عمرش چقدر سود می‌سازد، هر تصمیمی دربارهٔ قیمت تبلیغ، بودجهٔ
              فروش و حتی تخفیف قرارداد، حدس است. محاسبهٔ ارزش هر لید این حدس را عدد می‌کند: ارزش هر قرارداد را
              در دفعات تکرار سالانه ضرب کنید، در حاشیهٔ سود ناخالص و در سال‌های ماندگاری — حاصل، ارزش طول عمر
              مشتری (LTV) است. هزینهٔ جذب (CAC) هم کل هزینهٔ بازاریابی ماهانه تقسیم بر مشتریان جدید همان ماه؛
              و{" "}
              <strong className="text-foreground">نسبت این دو</strong> به شما می‌گوید ماشین
              بازاریابی‌تان آب می‌سازد یا می‌خورد. برای چارچوب کامل جذب لید در صنعت اجاره،{" "}
              <a href="/blog/lead-generation-rental-business" className="font-medium text-primary hover:underline">
                راهنمای جذب لید برای کسب‌وکار اجاره تجهیزات
              </a>{" "}
              و{" "}
              <a href="/blog/rental-lead-generation-guide" className="font-medium text-primary hover:underline">
                راهنمای جذب سرنخ برای کسب‌وکار اجاره
              </a>{" "}
              مرور کاملی می‌دهند.
            </p>
            <p>
              نکتهٔ مهم برای کسب‌وکار اجاره: LTV را روی «سود ناخالص» حساب کنید نه درآمد — سهمی که هزینه‌های
              مستقیم هر قرارداد (حمل، تعمیر، اپراتور) می‌برند واقعاً متعلق به مشتری نیست. نکتهٔ دوم: در اجاره
              تجهیزات خرید تکراری ذاتی است؛ مشتریِ راضی هر بار که پروژه دارد برمی‌گردد و همین، LTV او را از
              یک فروشِ یک‌باره چند برابر می‌کند — به همین دلیل می‌توان برای جذب او بیشتر هزینه کرد، اما فقط
              تا جایی که دورهٔ بازگشت هزینهٔ جذب جریان نقدی را خفه نکند؛ نمودار بازگشت هزینهٔ همین صفحه نشان می‌دهد
              سود تجمعی مشتری چه ماهی از هزینهٔ جذبش جلو می‌زند.
            </p>
            <p>
              برای سنجش مداوم این اعداد در ناوگان،{" "}
              <a href="/blog/rental-kpi-dashboard-guide" className="font-medium text-primary hover:underline">
                راهنمای داشبورد KPI اجاره تجهیزات
              </a>{" "}
              را بخوانید. دو ابزار دیگر این مجموعه بقیهٔ زنجیرهٔ سود را کامل می‌کنند:{" "}
              <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                ماشین‌حساب قیمت‌گذاری اجاره
              </a>{" "}
              حاشیهٔ سود هر قرارداد را بالا می‌برد و{" "}
              <a href="/calculators/google-ads-budget" className="font-medium text-primary hover:underline">
                ماشین‌حساب بودجه گوگل ادز
              </a>{" "}
              سقف سودآور هزینهٔ هر کلیک را از همین LTV مشتق می‌کند — برای دید تصویری سلامت مالی کل
              کسب‌وکار هم{" "}
              <a href="/financial-health" className="font-medium text-primary hover:underline">
                سنجش سلامت مالی
              </a>{" "}
              ۱۰ سنجهٔ کلیدی را می‌سنجد.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/lead-generation-rental-business",
                title: "جذب لید برای اجاره تجهیزات",
                desc: "کانال‌های جذب مشتری و فرم‌های تماس مؤثر برای شرکت‌های اجاره‌ای",
              },
              {
                href: "/blog/rental-kpi-dashboard-guide",
                title: "داشبورد KPI اجاره تجهیزات",
                desc: "LTV، نرخ استفاده و درآمد هر تجهیز را زنده پایش کنید",
              },
              {
                href: "/calculators/google-ads-budget",
                title: "ماشین‌حساب بودجه گوگل ادز",
                desc: "سقف سودآور CPC و بودجهٔ ماهانه را از ارزش لید محاسبه کنید",
              },
              {
                href: "/calculators/rental-pricing",
                title: "ماشین‌حساب قیمت‌گذاری اجاره",
                desc: "نرخ روزانه/هفتگی/ماهانه با فرمول شش‌عاملی و حاشیهٔ هدف",
              },
              {
                href: "/financial-health",
                title: "سنجش سلامت مالی",
                desc: "امتیاز ۰ تا ۱۰۰ از ۱۰ سنجهٔ استاندارد کسب‌وکار اجاره‌ای",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "پیگیری لید تا قرارداد، خودکار — با ۷ روز تست رایگان",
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
              LTV تخمینی از میانگین‌های تاریخی است و رفتار واقعی مشتریان را تضمین نمی‌کند؛ برای تصمیم‌های
              سرمایه‌گذاری بزرگ، اعداد را با دادهٔ واقعی خودتان بازبینی کنید.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول ارزش لید و LTV/CAC" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="lead-value-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
