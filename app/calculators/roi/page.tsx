import type { Metadata } from "next";
import { TrendingUp } from "lucide-react";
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
import { RentalRoiCalculator } from "./roi-calculator";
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

const title = "محاسبهٔ بازگشت سرمایه تجهیزات اجاره‌ای | ماشین‌حساب";
const description =
  "محاسبهٔ بازگشت سرمایه تجهیزات اجاره‌ای: دورهٔ بازگشت به ماه، بازدهی سالانه، ارزش اسقاط و سود کل دوره با نمودار جریان نقدی تجمعی — رایگان، بدون ثبت‌نام، محاسبهٔ لحظه‌ای در مرورگر.";
const url = `${SITE_URL}/calculators/roi`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه بازگشت سرمایه تجهیزات اجاره‌ای",
      "ماشین حساب بازگشت سرمایه اجاره",
      "محاسبه ROI تجهیزات",
      "دوره بازگشت سرمایه اجاره",
      "بازدهی سرمایه تجهیزات اجاره‌ای",
      "ارزش اسقاط تجهیزات",
      "خرید یا اجاره تجهیزات",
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
  name: "ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "دورهٔ بازگشت سرمایه به ماه و سال از سود نقدی ماهانه",
    "بازدهی سالانهٔ سرمایه (٪) و بازگشت سرمایهٔ کل دوره",
    "محاسبه با ارزش اسقاط پایان دورهٔ نگهداری",
    "نمودار جریان نقدی تجمعی با نقطهٔ عبور از صفر",
    "تفکیک شفاف سود نقدی ماهانه از درآمد و هزینه‌ها",
    "اسلایدر روزهای اجاره و هزینهٔ عملیاتی برای تحلیل سناریو",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "بازگشت سرمایه تجهیزات اجاره‌ای را چطور محاسبه کنیم؟",
  description:
    "محاسبهٔ بازگشت سرمایه یک دستگاه اجاره‌ای در ۴ گام: سرمایه و اسقاط، درآمد و بهره‌بری، سود نقدی ماهانه و تفسیر دورهٔ بازگشت",
  inLanguage: "fa-IR",
  totalTime: "PT5M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "سرمایه و ارزش اسقاط",
      text: "قیمت خرید تمام‌شده، دورهٔ نگهداری و ارزش فروش تخمینی دستگاه در پایان دوره را وارد کنید.",
    },
    {
      "@type": "HowToStep",
      name: "درآمد و بهره‌بری",
      text: "روزهای اجاره در ماه و نرخ روزانه را تنظیم کنید تا درآمد ماهانه محاسبه شود.",
    },
    {
      "@type": "HowToStep",
      name: "سود نقدی ماهانه",
      text: "هزینهٔ عملیاتی (درصد از درآمد) و سربار تخصیصی را کم کنید تا سود نقدی ماهانه مشخص شود.",
    },
    {
      "@type": "HowToStep",
      name: "تفسیر دورهٔ بازگشت",
      text: "دورهٔ بازگشت = (خرید − اسقاط) ÷ سود نقدی؛ کمتر از نصف عمر مفید معمولاً توجیه خوبی برای خرید است.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "بازگشت سرمایه تجهیزات", url },
]);

const faqs: FaqItem[] = [
  {
    question: "دورهٔ بازگشت سرمایه تجهیزات اجاره‌ای چند ماه خوب است؟",
    answer:
      "قاعدهٔ تجربی صنعت اجاره: دورهٔ بازگشت حداکثر نصفِ عمر مفید دستگاه باشد — مثلاً لیفتراکی که ۱۰ سال کار می‌کند باید حداکثر تا سال پنجم سرمایه‌اش را برگرداند. زیر ۳۰ ماه عالی، ۳۰ تا ۴۸ ماه قابل قبول و بالاتر از نصف عمر مفید یعنی پول شما این دستگاه گره خورده و بهتر است ناوگان موجود را بهتر بچرخانید.",
  },
  {
    question: "ارزش اسقاط در محاسبهٔ بازگشت سرمایه چه نقشی دارد؟",
    answer:
      "ارزش اسقاط همان بخشی از سرمایه است که با فروش دستگاه برمی‌گردد؛ وقتی آن را از قیمت خرید کم کنید، «سرمایهٔ خالص» به‌دست می‌آید که باید از سود ماهانه جبران شود. تجهیزاتی مثل لیفتراک و کمپرسور معمولاً ۱۵ تا ۳۵٪ ارزش را پس از ۵ سال نگه می‌دارند، در حالی که تجهیزات دیجیتال (دوربین، نورپردازی) اسقاط تقریباً صفر دارند و باید کل سرمایه در دورهٔ کوتاه‌تر برگردد.",
  },
  {
    question: "تفاوت بازدهی سالانه با بازگشت سرمایهٔ کل دوره چیست؟",
    answer:
      "بازدهی سالانه نشان می‌دهد هر تومان سرمایه در سال چند تومان سود نقدی می‌سازد (معیار مقایسه با سپرده و سایر فرصت‌ها)؛ بازگشت سرمایهٔ کل دوره اما کل بازده دورهٔ نگهداری به‌علاوهٔ فروش اسقاط نسبت به خرید است. برای تصمیم «بخرم یا نخرم» اول بازدهی سالانه را با فرصت‌های جایگزین مقایسه کنید و بعد با نمودار جریان نقدی، پایداری آن را در طول سال‌ها بسنجید.",
  },
  {
    question: "کدام دستگاه را بخرم: پربازده یا پرتقاضا؟",
    answer:
      "دستگاه پرتقاضا با نرخ استفادهٔ بالا، حتی با نرخ روزانهٔ پایین‌تر، معمولاً بازگشت سریع‌تری می‌سازد چون هزینه‌های ثابت روی روزهای بیشتری پخش می‌شوند. همین ماشین‌حساب را با چند بار اجرا برای سناریوهای مختلف نرخ استفاده بزنید — اگر با ۱۲ روز اجاره در ماه برنمی‌گردد اما با ۲۰ روز عالی می‌شود، پیش از خرید، بازار تقاضای واقعی آن تجهیز را در شهر خودتان بسنجید؛ راهنمای بهره‌وری و بازگشت سرمایهٔ هر دستگاه همین تفاوت را با مثال عددی نشان می‌دهد.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function RentalRoiPage() {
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
          badge="ابزار رایگان — تصمیم خرید با عدد، نه با حس"
          badgeIcon={TrendingUp}
          title="ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای"
          description="قبل از خرید دستگاه بعدی، بدانید پولتان چه زمانی برمی‌گردد: دورهٔ بازگشت به ماه، بازدهی سالانهٔ سرمایه، ارزش اسقاط و سود کل دوره — با نمودار جریان نقدی تجمعی که نقطهٔ سربه‌سر را نشان می‌دهد."
          tags={["دورهٔ بازگشت", "بازدهی سالانه", "ارزش اسقاط", "نمودار جریان نقدی", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب بازگشت سرمایه تجهیزات" />

          {/* ابزار تعاملی */}
          <RentalRoiCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="محاسبهٔ بازگشت سرمایه در ۴ گام"
            steps={[
              {
                title: "سرمایه و اسقاط را وارد کنید",
                desc: "قیمت خرید تمام‌شده، دورهٔ نگهداری و ارزش فروش تخمینی پایان دوره.",
              },
              {
                title: "بهره‌بری را تنظیم کنید",
                desc: "روزهای اجاره در ماه را با اسلایدر تغییر دهید و نرخ روزانه را وارد کنید.",
              },
              {
                title: "هزینه‌ها را کم کنید",
                desc: "هزینهٔ عملیاتی (٪ درآمد) و سربار تخصیصی — سود نقدی ماهانه ساخته می‌شود.",
              },
              {
                title: "نمودار را بخوانید",
                desc: "نقطهٔ عبور جریان نقدی تجمعی از صفر = ماهی که سرمایه‌تان برگشته است.",
              },
            ]}
          />

          {/* محتوای آموزشی */}
          <ToolSeoSection title="بازگشت سرمایه تجهیزات اجاره‌ای — عددی که تصمیم خرید را می‌سازد" icon={TrendingUp} id="how-it-works">
            <p>
              در کسب‌وکار اجاره تجهیزات، سخت‌ترین پول همان اولی است: پول خرید دستگاه. محاسبهٔ بازگشت
              سرمایه این ترس را عدد می‌کند — سرمایهٔ خالص (خرید منهای ارزش اسقاط) را بر سود نقدی
              ماهانه تقسیم کنید تا ببینید چند ماه بعد، دستگاهِ روی کاغذ شروع به پول‌ساختن می‌کند.
              قاعدهٔ تجربی صنعت: دورهٔ بازگشت حداکثر نصفِ عمر مفید. لیفتراک با عمر مفید ۱۰ سال باید تا
              ۵ سال برگردد؛ دوربینی که ۳ سال دوام می‌آورد باید در ۱۸ تا ۲۰ ماه. چارچوب کامل فرمول‌ها را
              در{" "}
              <a href="/blog/rental-roi-analysis" className="font-medium text-primary hover:underline">
                تحلیل بازگشت سرمایه تجهیزات اجاره‌ای
              </a>{" "}
              و{" "}
              <a href="/blog/rental-asset-roi-calculation" className="font-medium text-primary hover:underline">
                محاسبهٔ بازگشت سرمایه با مثال واقعی
              </a>{" "}
              بخوانید.
            </p>
            <p>
              دو عدد که مدیران را گول می‌زنند: اول، نرخ استفادهٔ خوش‌بینانه — دستگاهی که «همیشه قرض
              می‌رود» در دفترچه ذهنی شما، در تقویم واقعی شاید ۱۲ روز در ماه کار کند؛ پیش از خرید، با
              اسلایدر روزهای اجاره همین ماشین‌حساب را در سناریوی بدبینانه هم بزنید. دوم، فراموشی
              هزینه‌های پنهان: بیمه، سرویس دوره‌ای، اپراتور و سهم انبار — نمودار جریان نقدی تجمعی همین
              صفحه فقط بعد از کسر همهٔ آن‌ها به سمت مثبت برمی‌گردد. برای پایش زندهٔ نرخ استفاده و
              درآمد هر دستگاه،{" "}
              <a href="/blog/equipment-utilization-roi-guide" className="font-medium text-primary hover:underline">
                راهنمای بهره‌وری و بازگشت سرمایه هر دستگاه اجاره‌ای
              </a>{" "}
              و{" "}
              <a href="/blog/rental-kpi-dashboard-guide" className="font-medium text-primary hover:underline">
                داشبورد KPI اجاره تجهیزات
              </a>{" "}
              کامل توضیح می‌دهند.
            </p>
            <p>
              بازگشت سرمایه با بقیهٔ زنجیرهٔ تصمیم گره خورده است: نرخ روزانهٔ درست را از{" "}
              <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                ماشین‌حساب قیمت‌گذاری اجاره
              </a>{" "}
              بگیرید، استهلاک حسابداری دستگاه را از{" "}
              <a href="/calculators/depreciation" className="font-medium text-primary hover:underline">
                ماشین‌حساب استهلاک تجهیزات
              </a>{" "}
              و مرز سربه‌سر ناوگان را از{" "}
              <a href="/calculators/break-even" className="font-medium text-primary hover:underline">
                ماشین‌حساب نقطهٔ سربه‌سر ناوگان
              </a>{" "}
              — اگر بین خرید و اجاره مردد هستید، مقایسهٔ اقتصادی آن دو را در{" "}
              <a href="/blog/buy-vs-rent-equipment" className="font-medium text-primary hover:underline">
                راهنمای خرید یا اجاره تجهیزات
              </a>{" "}
              ببینید.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/rental-roi-analysis",
                title: "تحلیل بازگشت سرمایه تجهیزات اجاره‌ای",
                desc: "فرمول‌ها با مثال عددی برای تصمیم خرید ناوگان",
              },
              {
                href: "/blog/equipment-utilization-roi-guide",
                title: "بهره‌وری و بازگشت سرمایه هر دستگاه",
                desc: "نرخ استفاده، روزهای خواب و اثرشان بر بازگشت سرمایه",
              },
              {
                href: "/calculators/rental-pricing",
                title: "ماشین‌حساب قیمت‌گذاری اجاره",
                desc: "نرخ روزانه/هفتگی/ماهانه با فرمول شش‌عاملی",
              },
              {
                href: "/calculators/depreciation",
                title: "ماشین‌حساب استهلاک تجهیزات",
                desc: "استهلاک خط مستقیم و نزولی با جدول سال‌به‌سال",
              },
              {
                href: "/calculators/break-even",
                title: "ماشین‌حساب نقطهٔ سربه‌سر ناوگان",
                desc: "روزهای سربه‌سر ماهانه و تخصیص هزینهٔ ثابت",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "سودآوری هر تجهیز را خودکار ببینید — با ۷ روز تست رایگان",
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
              دورهٔ بازگشت واقعی به نوسان تقاضا، خسارت‌ها، تورم هزینه‌ها و تغییر نرخ‌ها بستگی دارد و این
              محاسبه جایگزین توجیه مالی حرفه‌ای نیست.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول بازگشت سرمایه تجهیزات" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="rental-roi-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
