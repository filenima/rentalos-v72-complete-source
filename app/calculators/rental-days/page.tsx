import type { Metadata } from "next";
import { CalendarCheck2 } from "lucide-react";
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  SITE_URL,
  type FaqItem,
} from "@/lib/seo";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
import { NewsletterWidget } from "@/components/newsletter-widget";
import { ScrollProgress } from "@/components/ux/scroll-progress";
import { DeepRentalCalculator } from "@/components/calculators/deep-rental-calculator";
// FIX(T13): Badge دیگر استفاده نمی‌شود (تگ‌ها به ToolHero منتقل شدند)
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

/* ============================================================
 * /calculators/rental-days — ماشین‌حساب عمیق روزهای اجاره (v59)
 * ============================================================
 * کلمات کلیدی هدف: محاسبه روز کاری اجاره، محاسبه اجاره از فردا،
 * محاسبه اجاره ژنراتور، اجاره روزانه هفتگی ماهانه، محاسبه اجاره تجهیزات
 * ============================================================ */

const title = "محاسبه اجاره با روز کاری و توالی پله‌ای | ماشین‌حساب عمیق";
const description =
  "محاسبهٔ عمیق مبلغ اجاره تجهیزات: شمارش فقط روز کاری (بدون پنجشنبه، جمعه و تعطیلات رسمی)، محاسبه از فردا، توالی روزانه/هفتگی/ماهانه با درصد افزایش پله‌ای و ضریب خاص هر دستگاه — رایگان و بدون ثبت‌نام.";
const url = `${SITE_URL}/calculators/rental-days`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب عمیق روزهای اجاره تجهیزات")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه روز کاری اجاره",
      "محاسبه اجاره از فردا",
      "ماشین حساب اجاره تجهیزات",
      "محاسبه اجاره ژنراتور",
      "اجاره روزانه هفتگی ماهانه",
      "محاسبه مبلغ اجاره تجهیزات",
      "توالی قیمت اجاره پله ای",
      "اجاره فقط روزهای کاری",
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
  name: "ماشین‌حساب عمیق روزهای اجاره تجهیزات",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "شمارش اجاره فقط با روز کاری (بدون پنجشنبه، جمعه و تعطیلات رسمی)",
    "قاعدهٔ «محاسبه از فردا» — روز تحویل شمرده نمی‌شود",
    "توالی روزانه، هفتگی یا ماهانه با درصد افزایش پله‌ای نرخ",
    "ضریب قیمت مستقل برای هر دستگاه (per-دستگاه)",
    "شارژ درصدی آخر هفته در حالت شمارش تمام روزها",
    "تفکیک مبلغ به تفکیک هر دستگاه و جدول ریز روزها",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "چگونه مبلغ اجارهٔ تجهیزات را با روز کاری و توالی پله‌ای محاسبه کنیم؟",
  description:
    "محاسبهٔ عمیق اجاره در ۴ گام: تاریخ تحویل و بازگشت، قواعد شمارش (روز کاری / از فردا)، توالی نرخ و ضریب هر دستگاه",
  inLanguage: "fa-IR",
  totalTime: "PT3M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "بازهٔ اجاره را وارد کنید",
      text: "تاریخ تحویل و بازگشت را انتخاب کنید؛ ماشین‌حساب خودش به تاریخ شمسی تبدیل و نمایش می‌دهد.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "قواعد شمارش را انتخاب کنید",
      text: "«فقط روز کاری» پنجشنبه، جمعه و تعطیلات رسمی را از محاسبه حذف می‌کند؛ «محاسبه از فردا» روز تحویل را شمرده نمی‌کند — همان قاعده‌ای که اجاره‌دهندگان در قرارداد می‌نویسند.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "توالی نرخ و ضریب دستگاه‌ها",
      text: "افزایش پله‌ای نرخ را انتخاب کنید (مثلاً هفتگی +۵٪ یعنی هر هفته ۵٪ گران‌تر) و برای هر دستگاه نرخ روزانه و درصد تعدیل مستقل بگذارید.",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "نتیجه را بخوانید و ضمیمهٔ قرارداد کنید",
      text: "مبلغ کل، تفکیک هر دستگاه و ریز روزها با پلهٔ نرخ نمایش داده می‌شود — همان جدول را می‌توانید در قرارداد اجاره ضمیمه کنید.",
    },
  ],
};

const faqs: FaqItem[] = [
  {
    // FIX(T13): کلیدهای FaqItem «question/answer» است نه q/a — قبلاً
    // آکاردئون FAQ خالی و اسکیمای FAQ ناقص رندر می‌شد.
    question: "روز کاری در اجاره تجهیزات یعنی چه؟",
    answer: "در قراردادهای اجارهٔ تجهیزات، «روز کاری» معمولاً یعنی پنجشنبه، جمعه و تعطیلات رسمی شمرده نمی‌شود. این ماشین‌حساب با فعال‌کردن گزینهٔ «فقط روز کاری» این روزها را از مبلغ نهایی حذف می‌کند و تعداد روزهای حذف‌شده را جدا گزارش می‌دهد.",
  },
  {
    question: "«محاسبه از فردا» چه فرقی دارد؟",
    answer: "در بیشتر قراردادهای اجارهٔ تجهیزات، روز تحویل (روز اول) شمرده نمی‌شود و اجاره از فردای روز تحویل شروع می‌شود. با فعال‌کردن این گزینه، روز تحویل از محاسبه حذف می‌شود — دقیقاً همان چیزی که در قرارداد می‌نویسید.",
  },
  {
    question: "توالی پله‌ای نرخ اجاره چطور محاسبه می‌شود؟",
    answer: "نرخ هر پله (روز، هفته یا ماه) نسبت به پلهٔ قبل با درصد انتخابی افزایش می‌یابد. مثلاً توالی هفتگی +۵٪ یعنی نرخ روزهای هفتهٔ دوم ۵٪ گران‌تر از هفتهٔ اول است — الگویی رایج برای انعکاس تقاضای فصلی و هزینهٔ فرصت تجهیز.",
  },
  {
    question: "چرا برای هر دستگاه درصد جدا بگذارم؟",
    answer: "دو دستگاه با نرخ روزانهٔ یکسان لزوماً یک قیمت ندارند: تجهیز پرتقاضا (مثل ژنراتور در تابستان) ضریب بالاتر و تجهیز کم‌تقاضا ضریب پایین‌تر می‌گیرد. درصد تعدیل هر دستگاه این تفاوت را بدون دست‌کاری نرخ پایه اعمال می‌کند.",
  },
  {
    question: "آیا این محاسبه برای اجارهٔ ژنراتور، داربست و ماشین‌آلات هم درست است؟",
    answer: "بله — مدل محاسبه مستقل از نوع تجهیز است: هر چیزی که نرخ روزانه دارد (ژنراتور، داربست، اسکافولد، لیفتراک، دوربین، صندلی و میز) با همان قواعد شمارش و توالی محاسبه می‌شود.",
  },
];

const faqSchema = generateFaqSchema(faqs);

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ماشین‌حساب‌ها", url: `${SITE_URL}/calculators` },
  { name: "ماشین‌حساب عمیق روزهای اجاره", url },
]);

// FIX(T13): پراپ‌های اجزای tool-page-parts اصلاح شد — قبلاً این صفحه با
// API قدیمی/مغایر (children داخل ToolPageHeader، items در ToolBreadcrumb،
// icon در ToolHero، paragraphs در ToolSeoSection، label در ToolRelatedLinks)
// نوشته شده بود و بخش‌های هیرو/سئو/کارت‌ها خالی یا ناقص رندر می‌شدند
// و هدر/فوتر برند قدیمی نشان می‌دادند.
export default async function RentalDaysCalculatorPage() {
  const brand = await getBrandName();
  return (
    <>
      <ScrollProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <ToolPageHeader brand={brand} />

      <main className="flex-1">
        <ToolHero
          badge="ابزار رایگان — شمارش قراردادی و دقیق"
          badgeIcon={CalendarCheck2}
          title="ماشین‌حساب عمیق روزهای اجاره تجهیزات"
          description={description}
          tags={["فقط روز کاری + تعطیلات رسمی", "محاسبه از فردا", "توالی پله‌ای + per-دستگاه"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب عمیق روزهای اجاره" />

          {/* ابزار تعاملی */}
          <DeepRentalCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="این ابزار چطور کار می‌کند؟"
            steps={[
              {
                title: "بازه و قواعد شمارش",
                desc: "تحویل و بازگشت را بدهید؛ «روز کاری» پنجشنبه، جمعه و تعطیلات رسمی را حذف می‌کند و «از فردا» روز تحویل را نمی‌شمارد.",
              },
              {
                title: "توالی و ضریب دستگاه‌ها",
                desc: "افزایش پله‌ای نرخ (روزانه/هفتگی/ماهانه) + درصد تعدیل مستقل هر دستگاه — بدون تغییر نرخ پایه.",
              },
              {
                title: "نتیجهٔ شفاف و قابل ضمیمه",
                desc: "مبلغ کل، تفکیک هر دستگاه و ریز روزها با پلهٔ نرخ — همان جدول را در قرارداد بگذارید تا هیچ بحثی پیش نیاید.",
              },
              {
                title: "همه‌چیز در مرورگر شما",
                desc: "محاسبه کاملاً محلی است؛ هیچ داده‌ای از دستگاه شما خارج نمی‌شود و نتیجه آنی به‌روز می‌شود.",
              },
            ]}
          />

          {/* محتوای آموزشی */}
          <ToolSeoSection
            title="چرا مدل عمیق شمارش روزها برای اجاره‌دهندگان حیاتی است؟"
            icon={CalendarCheck2}
            id="why-deep"
          >
            <p>
              بیشتر اختلاف‌های اجارهٔ تجهیزات از یک جای ساده شروع می‌شود: «چند روز شد؟». اگر قرارداد صریح نگوید روز تحویل حساب می‌شود یا نه، پنجشنبه و جمعه چه وضعیتی دارند و تعطیلات رسمی چطور شمرده می‌شوند، هر طرف تفسیر خودش را دارد. مدل شمارش عمیق همین ابهام‌ها را با سه قاعدهٔ صریح حل می‌کند: شمارش فقط روز کاری، شروع اجاره از فردای روز تحویل، و توالی پله‌ای نرخ که سربالایی تقاضای فصلی را منصفانه در قیمت می‌آورد.
            </p>
            <p>
              توالی پله‌ای (مثلاً هفتگی +۵٪) به‌ویژه برای تجهیزات پرتقاضا منطقی است: هفتهٔ اول با نرخ پایه، هفتهٔ دوم کمی گران‌تر و ماه دوم به‌مراتب گران‌تر — چون تجهیز شما در آن هفته‌ها می‌توانست به مشتری دیگری اجاره داده شود (هزینهٔ فرصت). ضریب per-دستگاه هم اجازه می‌دهد بدون به‌هم‌ریختن نرخ پایهٔ واحد، تجهیز پرتقاضاتر را گران‌تر و تجهیز کم‌متقاضی را با تخفیف بدهید.
            </p>
            <p>
              خروجی این ماشین‌حساب عمداً جدولی و شفاف است تا مستقیم در قرارداد اجاره ضمیمه شود؛ جدول ریز روزها با پلهٔ نرخ و روزهای بدون‌حساب، مرجع بی‌طرف دو طرف قرارداد است و در رنتال همین مدل به‌صورت خودکار روی رزروها اعمال می‌شود.
            </p>
          </ToolSeoSection>

          {/* پرسش‌های متداول */}
          <ToolFaqSection faqs={faqs} />

          {/* صفحات مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/calculators/rental-pricing",
                title: "ماشین‌حساب قیمت‌گذاری اجاره",
                desc: "نرخ روزانه/هفتگی/ماهانه سود‌آور را از قیمت خرید و نرخ بهره‌وری بسازید.",
              },
              {
                href: "/calculators/deposit",
                title: "ماشین‌حساب ودیعهٔ اجاره",
                desc: "ودیعهٔ منصفانه بر مبنای ارزش تجهیز و ریسک خسارت محاسبه کنید.",
              },
              {
                href: "/calculators/roi",
                title: "ماشین‌حساب بازگشت سرمایهٔ تجهیز",
                desc: "پیش از خرید تجهیز، دورهٔ بازگشت سرمایه واقعی را ببینید.",
              },
              {
                href: "/features",
                title: "همهٔ امکانات رنتال",
                desc: "ماژول‌های رزرو، قرارداد، انبار و مالی اجاره تجهیزات را ببینید.",
              },
            ]}
          />

          <NewsletterWidget />
        </div>
      </main>

      <ToolStickyCta />
      <ToolPageFooter brand={brand} />
    </>
  );
}
