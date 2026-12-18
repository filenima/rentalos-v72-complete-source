import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  SITE_URL,
  type FaqItem,
} from "@/lib/seo";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
import { toPersianDigits } from "@/lib/persian";
import { NewsletterWidget } from "@/components/newsletter-widget";
import { ScrollProgress } from "@/components/ux/scroll-progress";
import { Badge } from "@/components/ui/badge";
import { DepreciationCalculator } from "./depreciation-calculator";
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

const title = "محاسبهٔ استهلاک تجهیزات | ماشین‌حساب + جدول سالانه";
const description =
  "محاسبهٔ استهلاک تجهیزات با روش خط مستقیم و نزولی متراکم: جدول سال‌به‌سال با سال شمسی، استهلاک ماهانه، ارزش دفتری و نمودار — رایگان، بدون ثبت‌نام، محاسبهٔ لحظه‌ای در مرورگر.";
const url = `${SITE_URL}/calculators/depreciation`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب استهلاک تجهیزات اجاره‌ای")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "محاسبه استهلاک تجهیزات",
      "ماشین حساب استهلاک",
      "استهلاک خط مستقیم",
      "استهلاک نزولی متراکم",
      "استهلاک تجهیزات اجاره‌ای",
      "ارزش دفتری دارایی",
      "نرخ استهلاک ماشین‌آلات",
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
  name: "ماشین‌حساب استهلاک تجهیزات اجاره‌ای",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "استهلاک خط مستقیم: مبلغ ثابت سالانه و ماهانه",
    "استهلاک نزولی متراکم با نرخ ۲ برابر خط مستقیم",
    "جدول سال‌به‌سال با برچسب سال شمسی (جلالی)",
    "ارزش دفتری ابتدا و پایان هر سال",
    "نمودار استهلاک و ارزش دفتری",
    "محاسبه با ارزش اسقاط و عمر مفید دلخواه",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "استهلاک تجهیزات را چطور محاسبه کنیم؟",
  description:
    "محاسبهٔ استهلاک تجهیزات اجاره‌ای در ۴ گام: بهای تمام‌شده، ارزش اسقاط، عمر مفید و انتخاب روش خط مستقیم یا نزولی",
  inLanguage: "fa-IR",
  totalTime: "PT3M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "بهای تمام‌شده",
      text: "قیمت خرید به‌علاوهٔ حمل و نصب و راه‌اندازی تجهیز را وارد کنید — بهای تمام‌شدهٔ دارایی، نه قیمت خالص فاکتور.",
    },
    {
      "@type": "HowToStep",
      name: "ارزش اسقاط و عمر مفید",
      text: "ارزش فروش تخمینی در پایان عمر مفید و تعداد سال‌های استفاده را مشخص کنید.",
    },
    {
      "@type": "HowToStep",
      name: "انتخاب روش",
      text: "خط مستقیم (مبلغ ثابت هر سال) یا نزولی متراکم (سال‌های اول بیشتر) را انتخاب کنید — جدول و نمودار زنده ساخته می‌شود.",
    },
    {
      "@type": "HowToStep",
      name: "انتقال به قیمت‌گذاری",
      text: "سهم استهلاک را در نرخ روزانهٔ اجاره لحاظ کنید تا دستگاه، جایگزین خودش را هم به‌جا بیاورد.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "استهلاک تجهیزات", url },
]);

const faqs: FaqItem[] = [
  {
    question: "فرمول استهلاک خط مستقیم چیست؟",
    answer:
      "بهای تمام‌شدهٔ دارایی منهای ارزش اسقاط، تقسیم بر عمر مفید (بر حسب سال). مثلاً تجهیز ۸۰۰ میلیونی با اسقاط ۱۲۰ میلیونی و عمر ۸ ساله، سالانه ۸۵ میلیون تومان مستهلک می‌شود. این روش ساده‌ترین و رایج‌ترین روش برای گزارشگری و سازمان امور مالیاتی است و جدول سال‌به‌سال همین ماشین‌حساب با سال شمسی آماده‌اش می‌کند.",
  },
  {
    question: "استهلاک نزولی متراکم چه فرقی دارد و کی به‌کار می‌آید؟",
    answer:
      "در روش نزولی، نرخ ثابتی (معمولاً دو برابر نرخ خط مستقیم) هر سال روی ارزش دفتری باقیمانده اعمال می‌شود؛ نتیجه این است که سال‌های اول استهلاک سنگین و سال‌های آخر سبک است. برای تجهیزات اجاره‌ای که در ابتدای عمرشان سایش و افت قیمت بازارشان بیشتر است (ماشین‌آلات سنگین، خودروی ناوگان)، این روش تصویر واقع‌بینانه‌تری از هزینهٔ واقعی هر سال می‌دهد.",
  },
  {
    question: "عمر مفید تجهیزات اجاره‌ای را چند سال بگیریم؟",
    answer:
      "تجربهٔ صنعت: ماشین‌آلات ساخت‌وساز (لیفتراک، بیل‌مکانیکی) ۸ تا ۱۲ سال؛ تجهیزات برقی و الکترونیکی ۳ تا ۵ سال؛ نورپردازی و تجهیزات رویدادی ۵ تا ۸ سال. اگر از ضوابط گروه‌های دارایی سازمان امور مالیاتی پیروی می‌کنید، ماشین‌آلات معمولاً در گروه ۳ و ۴ با نرخ‌های مصوب استهلاک می‌شوند — ضریب و گروه هر دارایی را در بخشنامه‌های جاری سازمان ببینید.",
  },
  {
    question: "چرا استهلاک در قیمت اجاره باید لحاظ شود؟",
    answer:
      "اگر استهلاک را در نرخ اجاره لحاظ نکنید، سود روی کاغذ دارید و پول نقدِ جایگزینی دستگاه ندارید — بعد از عمر مفید، باید کل هزینهٔ دستگاه جدید را یک‌جا از جیب بدهید. نرخ روزانهٔ درست استهلاک را به‌عنوان هزینهٔ واقعی هر روز اجاره می‌بیند؛ ماشین‌حساب قیمت‌گذاری اجاره همین کار را با فرمول شش‌عاملی انجام می‌دهد و اثر استهلاک بر بازگشت سرمایه را هم ماشین‌حساب بازگشت سرمایه تجهیزات نشان می‌دهد.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function DepreciationPage() {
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
          badge="ابزار رایگان — جدول سال شمسی، آمادهٔ دفتر دارایی‌ها"
          badgeIcon={Wrench}
          title="ماشین‌حساب استهلاک تجهیزات"
          description="استهلاک تجهیزات اجاره‌ای را با روش خط مستقیم یا نزولی متراکم (نرخ ۲×) محاسبه کنید: استهلاک سالانه و ماهانه، ارزش دفتری هر سال با برچسب سال شمسی، جدول زمان‌بندی و نمودار — زنده با ورودی‌های شما."
          tags={["خط مستقیم", "نزولی متراکم ۲×", "ارزش دفتری", "سال شمسی", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب استهلاک تجهیزات" />

          {/* ابزار تعاملی */}
          <DepreciationCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="محاسبهٔ استهلاک در ۴ گام"
            steps={[
              {
                title: "بهای تمام‌شده را وارد کنید",
                desc: "قیمت خرید + حمل + نصب و راه‌اندازی — همان عدد دفتر دارایی‌های شما.",
              },
              {
                title: "اسقاط و عمر مفید را بدهید",
                desc: "ارزش فروش تخمینی پایان دوره و سال‌های استفاده — تجربهٔ صنعت در تولتیپ‌ها.",
              },
              {
                title: "روش را انتخاب کنید",
                desc: "خط مستقیم برای سادگی، نزولی ۲× برای واقع‌بینانه‌ دیدن سایش سال‌های اول.",
              },
              {
                title: "جدول شمسی را بردارید",
                desc: "جدول سال‌به‌سال با سال شمسی و ارزش دفتری — قابل چاپ و کپی برای دفتر دارایی‌ها.",
              },
            ]}
          />

          {/* محتوای آموزشی */}
          <ToolSeoSection title="استهلاک تجهیزات — هزینه‌ای که دیده نمی‌شود اما پول می‌خواهد" icon={Wrench} id="how-it-works">
            <p>
              استهلاک تنها هزینه‌ای است که هیچ فاکتوری برایش نمی‌آید اما واقعی‌ترین هزینهٔ کسب‌وکار اجاره
              تجهیزات است: هر روز که دستگاه شما کار می‌کند، مقداری از عمر مفیدش تمام می‌شود و روزی که
              می‌خواهید جایگزینش کنید، کل پول را یک‌جا می‌خواهد. محاسبهٔ استهلاک همین هزینهٔ پنهان را
              سال‌به‌سال عددی می‌کند: بهای تمام‌شده منهای ارزش اسقاط، تقسیم بر عمر مفید — و در روش نزولی،
              سال‌های اول که افت قیمت و سایش واقعی بیشتر است، سهم بیشتری می‌گیرند. برای ثبت درست دفتری و
              نرخ‌های رایج،{" "}
              <a href="/blog/rental-depreciation-tips" className="font-medium text-primary hover:underline">
                راهنمای استهلاک تجهیزات اجاره‌ای
              </a>{" "}
              و{" "}
              <a href="/blog/rental-asset-depreciation-guide" className="font-medium text-primary hover:underline">
                روش‌ها و نرخ‌های درست استهلاک
              </a>{" "}
              و برای استهلاک ماشین‌آلات با ساعت کارکرد,{" "}
              <a href="/blog/machinery-depreciation-guide" className="font-medium text-primary hover:underline">
                راهنمای استهلاک ماشین‌آلات
              </a>{" "}
              را بخوانید.
            </p>
            <p>
              نکتهٔ حیاتی برای شرکت‌های اجاره‌ای: استهلاک را در نرخ اجاره لحاظ کنید. اگر نرخ روزانهٔ شما
              فقط هزینه‌های نقدی (سوخت، اپراتور، سربار) را پوشاند، سود روی کاغذ ساختید اما صندوقِ
              جایگزینی دستگاه خالی است — پس از عمر مفید، کل هزینهٔ دستگاه جدید یک‌جا از جیب می‌رود.
              ماشین‌حساب قیمت‌گذاری اجاره استهلاک را به‌عنوان یکی از شش عامل فرمول در نرخ روزانه
              می‌گنجاند؛ برای دیدن اینکه دستگاه با این استهلاک چه زمانی سرمایه‌اش را برمی‌گرداند،{" "}
              <a href="/calculators/roi" className="font-medium text-primary hover:underline">
                ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای
              </a>{" "}
              و برای مرز سربه‌سر کل ناوگان،{" "}
              <a href="/calculators/break-even" className="font-medium text-primary hover:underline">
                ماشین‌حساب نقطهٔ سربه‌سر ناوگان
              </a>{" "}
              را ببینید.
            </p>
            <p>
              دو اشتباه رایج هم بدانید: اول، فراموش‌کردن ارزش اسقاط — تجهیزاتی مثل لیفتراک پس از عمر
              مفید هنوز {toPersianDigits(20)} تا {toPersianDigits(35)}٪ ارزش دارند و استهلاکشان باید
              خالص‌سازی شود. دوم، عمر مفید خوش‌بینانه — دوربینی که در اجارهٔ حرفه‌ای هر روز دست‌به‌دست
              می‌شود، عمرش با دوربینی که در ویترین مغازه می‌ماند فرق دارد؛ سایش اجاره را در عمر مفید
              لحاظ کنید. برای مدیریت کل چرخهٔ عمر تجهیزات از خرید تا کنارگذاشتن،{" "}
              <a href="/blog/equipment-lifecycle-management" className="font-medium text-primary hover:underline">
                راهنمای مدیریت چرخهٔ عمر تجهیزات
              </a>{" "}
              مرور کاملی می‌دهد.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/rental-asset-depreciation-guide",
                title: "استهلاک تجهیزات اجاره‌ای؛ روش‌ها و نرخ‌های درست",
                desc: "راهنمای کامل انتخاب روش و عمر مفید برای ناوگان اجاره",
              },
              {
                href: "/blog/rental-depreciation-tips",
                title: "استهلاک تجهیزات اجاره‌ای؛ نرخ‌ها و ثبت درست",
                desc: "نکات ثبت دفتری و ضوابط رایج صنعت اجاره",
              },
              {
                href: "/calculators/rental-pricing",
                title: "ماشین‌حساب قیمت‌گذاری اجاره",
                desc: "استهلاک را در نرخ روزانه لحاظ کنید — فرمول شش‌عاملی",
              },
              {
                href: "/calculators/roi",
                title: "ماشین‌حساب بازگشت سرمایه تجهیزات",
                desc: "دورهٔ بازگشت سرمایه با ارزش اسقاط و سود نقدی",
              },
              {
                href: "/calculators/break-even",
                title: "ماشین‌حساب نقطهٔ سربه‌سر ناوگان",
                desc: "روزهای سربه‌سر ماهانه و تخصیص هزینهٔ ثابت",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "استهلاک و سود هر تجهیز را خودکار ببینید — با ۷ روز تست رایگان",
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
              ضوابط گروه دارایی و نرخ‌های مصوب سازمان امور مالیاتی و سیاست حسابداری شرکت شما بر این محاسبه
              مقدم است و این ابزار جایگزین مشاورهٔ مالیاتی نیست.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول استهلاک تجهیزات" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="depreciation-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
