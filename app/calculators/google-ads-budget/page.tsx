import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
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
import { GoogleAdsBudgetCalculator } from "./google-ads-budget-calculator";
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
const title = "محاسبهٔ بودجه گوگل ادز | ماشین‌حساب تخصصی";
const description =
  "محاسبهٔ بودجه گوگل ادز با سقف CPC سودآور، برنامه‌ریز کلیدواژه با CPC واقعی ۱۴۰۵، قیف کلیک-لید-مشتری و مقایسهٔ A/B دو بودجه — رایگان، بدون ثبت‌نام، محاسبهٔ لحظه‌ای در مرورگر.";
const url = `${SITE_URL}/calculators/google-ads-budget`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب بودجه گوگل ادز")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه بودجه گوگل ادز",
      "ماشین حساب بودجه گوگل ادز",
      "محاسبه حداکثر CPC",
      "بودجه تبلیغات گوگل",
      "هزینه جذب مشتری گوگل ادز",
      "تبلیغات اجاره تجهیزات",
      "گوگل ادز برای اجاره",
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
  name: "ماشین‌حساب بودجه گوگل ادز",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "محاسبهٔ حداکثر CPC (سربه‌سر) از ارزش قرارداد و نرخ‌های تبدیل",
    "CPC پیشنهادی با حاشیهٔ ایمنی ۲۵٪",
    "برنامه‌ریز بودجه در سطح کلیدواژه با CPC واقع‌بینانهٔ ۱۴۰۵",
    "قیف کلیک ← لید ← مشتری با نرخ‌های تبدیل قابل تنظیم",
    "مقایسهٔ سناریوی A/B دو بودجه با سود خالص و ROAS",
    "بودجهٔ روزانه و ماهانه در سه سناریو",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "چگونه بودجهٔ گوگل ادز را بر اساس سود محاسبه کنیم؟",
  description:
    "تعیین حداکثر CPC و بودجهٔ گوگل ادز در ۴ گام: سود هر مشتری، ارزش هر لید، حداکثر CPC و انتخاب سناریوی بودجه",
  inLanguage: "fa-IR",
  totalTime: "PT5M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "سود هر مشتری",
      text: "میانگین ارزش هر قرارداد را در حاشیهٔ سود ناخالص ضرب کنید تا سود هر مشتری جدید به دست آید.",
    },
    {
      "@type": "HowToStep",
      name: "ارزش هر لید",
      text: "سود هر مشتری را در نرخ بستن لید ضرب کنید تا ارزش آماری هر لید مشخص شود.",
    },
    {
      "@type": "HowToStep",
      name: "حداکثر CPC",
      text: "ارزش هر لید را در نرخ تبدیل سایت ضرب کنید؛ حاصل، سقفی است که بالاتر از آن هر کلیک زیان‌ساز است.",
    },
    {
      "@type": "HowToStep",
      name: "انتخاب سناریوی بودجه",
      text: "با CPC پیشنهادی (۷۵٪ سقف)، هدف مشتری ماهانه را انتخاب کنید تا بودجهٔ روزانه/ماهانه و قیف کلیک-لید-مشتری محاسبه شود.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "بودجه گوگل ادز", url },
]);

const faqs: FaqItem[] = [
  {
    question: "حداکثر CPC چطور محاسبه می‌شود؟",
    answer:
      "از عقب به جلو: سود هر مشتری = ارزش هر قرارداد × حاشیهٔ سود؛ ارزش هر لید = سود مشتری × نرخ بستن؛ و حداکثر CPC = ارزش هر لید × نرخ تبدیل سایت. این عدد سقف سربه‌سر است — هر کلیک گران‌تر از آن یعنی به‌ازای هر مشتری زیان می‌کنید. برای بید واقعی، ۲۰ تا ۳۰ درصد پایین‌تر از این سقف (CPC پیشنهادی همین ابزار) اطمینان می‌دهد که خطاهای برآورد نرخ‌ها شما را زیان‌ده نکند.",
  },
  {
    question: "بودجهٔ پیشنهادی برای شروع کمپین اجاره تجهیزات چقدر است؟",
    answer:
      "بودجه را هدف تعیین می‌کند نه برعکس: در سناریوی متعادل همین ماشین‌حساب، هدف ۱۲ مشتری جدید در ماه، تعداد کلیک لازم (هدف ÷ نرخ تبدیل سایت ÷ نرخ بستن) و بودجهٔ متناسب را محاسبه می‌کند. اگر عدد به‌دست‌آمده از توان نقدی شما بزرگ‌تر است، با سناریوی محافظه‌کارانه شروع کنید و بعد از جمع‌آوری دادهٔ واقعی، نرخ‌ها را اصلاح و بودجه را پله‌پله بالا ببرید.",
  },
  {
    question: "این نرخ‌ها برای کسب‌وکار اجاره تجهیزات واقعی‌اند؟",
    answer:
      "پیش‌فرض‌های ابزار (تبدیل سایت ۲٪، نرخ بستن ۳۵٪) میانگین تجربی صنعت‌های خدماتی‌اجاره‌ای است؛ آن‌ها را با دادهٔ خودتان جایگزین کنید: چند درصد از بازدیدکنندگان فرم می‌زنند و چند درصد از لیدها قرارداد می‌شوند. بعد از یک ماه کمپین، همین دو عدد را از گزارش گوگل ادز و CRM خود بخوانید و محاسبه را تکرار کنید — تفاوت اعداد، بودجهٔ درست را کاملاً عوض می‌کند.",
  },
  {
    question: "اگر CPC واقعی من از این سقف بالاتر بود چه کنم؟",
    answer:
      "روی کلمات کلیدی طولانی‌تر و محلی تمرکز کنید (اجاره لیفتراک در شهر شما ارزان‌تر کلیک می‌خرد)، صفحهٔ فرود را برای تبدیل بهینه کنید تا نرخ تبدیل سایت بالا برود، و رقبای غیرمحلی را حذف کنید. گاهی مشکل صفحه فرود است نه گوگل — راهنمای هزینهٔ سایت اجاره تجهیزات نشان می‌دهد چه چیزی باید روی آن صفحه باشد. اگر نرخ بستن لیدها پایین است، سرعت پیگیری را در ماشین‌حساب ارزش لید بازبینی کنید.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function GoogleAdsBudgetPage() {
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
          badge="ابزار رایگان — ۴ ورودی، محاسبهٔ لحظه‌ای"
          badgeIcon={Megaphone}
          title="ماشین‌حساب بودجه گوگل ادز"
          description="قبل از پرداخت اولین تومان به گوگل، بدانید سقف سودآور هزینهٔ هر کلیک (CPC) شما چقدر است و برای هدف مشتری ماهانه، چه بودجهٔ روزانه و ماهانه‌ای لازم دارید — با قیف کامل کلیک ← لید ← مشتری در سه سناریو."
          tags={["حداکثر CPC", "بودجهٔ روزانه/ماهانه", "سه سناریو", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب بودجه گوگل ادز" />

          {/* ابزار تعاملی */}
          <GoogleAdsBudgetCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="محاسبهٔ بودجه گوگل ادز در ۴ گام"
            steps={[
              {
                title: "اقتصاد قرارداد را وارد کنید",
                desc: "میانگین ارزش قرارداد و حاشیهٔ سود ناخالص — پایهٔ همهٔ محاسبات سقف CPC.",
              },
              {
                title: "نرخ‌های قیف را تنظیم کنید",
                desc: "با اسلایدر، نرخ تبدیل سایت به لید و نرخ بستن لید را با دادهٔ واقعی خودتان تنظیم کنید.",
              },
              {
                title: "بودجه را بین کلیدواژه‌ها تقسیم کنید",
                desc: "وزن هر کلیدواژه و CPC آن را ویرایش کنید — کلیک، لید و مشتری هر کلیدواژه زنده محاسبه می‌شود.",
              },
              {
                title: "دو بودجه را مقایسه کنید",
                desc: "در بخش A/B دو بودجهٔ ماهانه را کنار هم بگذارید و سود خالص و ROAS هر کدام را ببینید.",
              },
            ]}
          />

          {/* محتوای آموزشی */}
          <ToolSeoSection title="بودجهٔ تبلیغات از «سود مشتری» شروع می‌شود نه از گوگل" icon={Megaphone} id="how-to-calculate">
            <p>
              زیانِ کمپین‌های گوگل ادز معمولاً از یک جا شروع می‌شود: مدیر بودجه را عقب‌به‌جلو حساب نمی‌کند و
              برای کلماتی بید می‌دهد که قیمت کلیکشان از ارزش واقعی کلیک برای او بالاتر است. ارزش واقعی هر کلیک
              = سود هر مشتری × نرخ تبدیل سایت × نرخ بستن — همین یک خط، سقفی است که در{" "}
              <a href="/blog/google-ads-rental-business" className="font-medium text-primary hover:underline">
                راهنمای گوگل ادز برای کسب‌وکارهای اجاره تجهیزات
              </a>{" "}
              با مثال‌های عددی کامل توضیح داده شده است. قاعدهٔ عملی هم ساده است: روی ۷۵٪ سقف بید بگذارید تا
              خطای برآورد نرخ‌ها شما را زیان‌ده نکند؛ همان CPC پیشنهادی است که این ماشین‌حساب بالای صفحه نشان می‌دهد.
            </p>
            <p>
              بعد از سقف، نوبت تقسیم بودجه است — و این‌جاست که اکثر کمپین‌های اجاره تجهیزات ضرر می‌کنند: بودجهٔ
              یکسان برای کلمه‌ای که «اجاره لیفتراک [شهر شما]» می‌خرد و کلمهٔ عمومی «اجاره تجهیزات». CPC کلمات
              این صنعت در ۱۴۰۵ از حدود ۵ تا ۴۵ هزار تومان برای هر کلیک متغیر است و برنامه‌ریز کلیدواژهٔ همین
              صفحه دقیقاً همین کار را برای شما عدد می‌کند: بودجه را با وزن بین کلیدواژه‌ها تقسیم کنید، CPC هر
              کدام را با قیمت حراج واقعی جایگزین کنید و ببینید هر کدام چند کلیک، چند لید و چند مشتری می‌آورد.
              برای انتخاب کلمات درست،{" "}
              <a href="/blog/google-ads-rental-companies" className="font-medium text-primary hover:underline">
                راهنمای کمپین سودده گوگل ادز برای شرکت‌های اجاره
              </a>{" "}
              را بخوانید.
            </p>
            <p>
              در اجاره تجهیزات، اقتصاد تبلیغات یک مزیت پنهان دارد: مشتری اولین قراردادش نیست — ارزش واقعی هر
              مشتری ارزش طول عمر اوست. برای همین، سقف CPC محافظه‌کارانهٔ این صفحه در واقع کف واقعی شماست؛
              اگر مشتری تکراری دارید،{" "}
              <a href="/calculators/lead-value" className="font-medium text-primary hover:underline">
                ماشین‌حساب ارزش لید (LTV/CAC)
              </a>{" "}
              نشان می‌دهد چطور می‌توانید با خیال راحت‌تر برای جذب هزینه کنید. برای منبع لید غیر از گوگل هم
              راهنمای{" "}
              <a href="/blog/lead-generation-rental-business" className="font-medium text-primary hover:underline">
                جذب لید برای کسب‌وکار اجاره تجهیزات
              </a>{" "}
              و صفحهٔ فرود سودآور را در{" "}
              <a href="/blog/rental-website-cost-guide" className="font-medium text-primary hover:underline">
                راهنمای هزینهٔ سایت اجاره تجهیزات
              </a>{" "}
              مرور کاملی می‌دهد.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/google-ads-rental-business",
                title: "گوگل ادز برای اجاره تجهیزات",
                desc: "راهنمای کامل کمپین‌سازی، کلمات کلیدی و بودجه برای شرکت‌های اجاره‌ای",
              },
              {
                href: "/blog/lead-generation-rental-business",
                title: "جذب لید برای اجاره تجهیزات",
                desc: "کانال‌های جذب مشتری و فرم‌های تماس مؤثر برای کسب‌وکار اجاره",
              },
              {
                href: "/blog/rental-website-cost-guide",
                title: "هزینهٔ سایت اجاره تجهیزات",
                desc: "صفحهٔ فرودی که کلیک گران‌ را به لید ارزان تبدیل می‌کند",
              },
              {
                href: "/calculators/lead-value",
                title: "ماشین‌حساب ارزش لید (LTV/CAC)",
                desc: "ارزش طول عمر مشتری و سلامت نسبت LTV به CAC را محاسبه کنید",
              },
              {
                href: "/features",
                title: "امکانات مدیریت اجاره تجهیزات",
                desc: "پیگیری لید، قرارداد و فاکتور در یک سیستم واحد",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "خودکارسازی فروش و مدیریت اجاره — با ۷ روز تست رایگان",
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
              عملکرد واقعی کمپین به کیفیت آگهی، صفحه فرود، رقابت کلمات کلیدی و فصلی‌بودن بازار بستگی دارد و
              اعداد این صفحه جایگزین گزارش گوگل ادز و مشاورهٔ تبلیغاتی نیست.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول بودجهٔ گوگل ادز" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="google-ads-budget-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
