import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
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
import { DepositCalculator } from "./deposit-calculator";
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
const title = "ماشین‌حساب ودیعه و خسارت اجاره تجهیزات";
const description =
  "محاسبهٔ ودیعه اجاره تجهیزات با دو مبنای ارزش و ریسک + شبیه‌ساز تسویه خسارت، پوشش ودیعه و جدول ۵ سناریو — رایگان، بدون ثبت‌نام، محاسبهٔ لحظه‌ای در مرورگر.";
const url = `${SITE_URL}/calculators/deposit`;
const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent("ماشین‌حساب ودیعه و خسارت اجاره")}&type=listing`;

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandName();
  return {
    title: interpolateBrand(title, brand),
    description,
    keywords: [
      "ماشین حساب ودیعه اجاره تجهیزات",
      "محاسبه ودیعه اجاره",
      "ودیعه خسارت اجاره تجهیزات",
      "مدیریت ودیعه و خسارت",
      "چک تضمین اجاره تجهیزات",
      "ریسک خسارت اجاره",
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
  name: "ماشین‌حساب ودیعه و خسارت اجاره تجهیزات",
  url,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "fa-IR",
  description,
  isAccessibleForFree: true,
  featureList: [
    "محاسبهٔ ودیعهٔ پیشنهادی با منطق دو-مبنایی (ارزش / ریسک)",
    "شبیه‌ساز تسویه خسارت: کسر از ودیعه، بازپرداخت و کسری جیب شما",
    "جدول و نمودار ۵ سناریوی خسارت (بدون، جزئی، متوسط، سنگین، کل)",
    "پیش‌نویس رسید تسویهٔ قابل چاپ با تاریخ شمسی",
    "پوشش ودیعه نسبت به خسارت مورد انتظار و بدترین حالت",
    "در نظر گرفتن رشد ریسک با طول مدت قرارداد",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": `${url}#howto`,
  name: "چگونه ودیعهٔ قرارداد اجاره تجهیزات را تعیین کنیم؟",
  description:
    "تعیین ودیعهٔ منطقی در ۳ گام: ارزش و ریسک، دو مبنای رقیب و انتخاب عدد نهایی با سقف منطقی",
  inLanguage: "fa-IR",
  totalTime: "PT4M",
  estimatedCost: { "@type": "MonetaryAmount", currency: "IRR", value: "0" },
  step: [
    {
      "@type": "HowToStep",
      name: "ارزش و ریسک",
      text: "ارزش روز تجهیز، مدت قرارداد، احتمال خسارت (به‌ازای هر ۱۰ روز) و برآورد هزینهٔ تعمیر را مشخص کنید.",
    },
    {
      "@type": "HowToStep",
      name: "دو مبنای رقیب",
      text: "مبنای ارزش (۲۰٪ ارزش تجهیز) و مبنای ریسک (حداکثر هزینهٔ تعمیر و ۳ برابر خسارت مورد انتظار) را جداگانه حساب کنید.",
    },
    {
      "@type": "HowToStep",
      name: "عدد نهایی",
      text: "بزرگ‌ترینِ دو مبنای بالا را با سقف ۵۰٪ ارزش تجهیز به‌عنوان ودیعهٔ پیشنهادی بگیرید و برای پوشش کل، بیمه یا چک تضمین اضافه کنید.",
    },
  ],
};

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "ابزارهای اجاره تجهیزات", url: `${SITE_URL}/calculators` },
  { name: "ودیعه و خسارت", url },
]);

const faqs: FaqItem[] = [
  {
    question: "ودیعهٔ اجاره تجهیزات را چقدر بگیریم؟",
    answer:
      "عدد را از دو مسیر حساب کنید و بزرگ‌ترش را بگیرید: مبنای ارزش (۲۰٪ ارزش روز تجهیز) که بازدارندگی می‌سازد و خسارت‌های سنگین کم‌احتمال را پوشش می‌دهد؛ و مبنای ریسک (حداقل هزینهٔ کامل تعمیر و ترجیحاً ۳ برابر هزینهٔ مورد انتظار با توجه به طول قرارداد). برای تجهیزات گران معمولاً مبنای ارزش برنده می‌شود و سقف منطقی ودیعه ۵۰٪ ارزش تجهیز است — بالاتر از آن، مشتری از شما فرار می‌کند.",
  },
  {
    question: "چرا ودیعهٔ بیشتر همیشه بهتر نیست؟",
    answer:
      "ودیعهٔ سنگین مشتری خوب را هم می‌ترساند و به رقیبی با شرایط انعطاف‌پذیرتر می‌فرستد. در بازار اجاره تجهیزات، ودیعه باید «سپر منطقی» باشد نه «بیمهٔ صددرصدی»: خسارت‌های کوچک و متوسط را پوشش دهد و برای خسارت کل (سرقت، غرق‌شدن، حادثهٔ کامل) از بیمهٔ شخص ثالث یا چک تضمین بانکی استفاده کنید. همین ماشین‌حساب نشان می‌دهد ودیعهٔ شما چند برابرِ هزینهٔ مورد انتظار و بدترین حالت است.",
  },
  {
    question: "خسارت را چطور مستند کنیم تا ودیعه قابل برداشت باشد؟",
    answer:
      "قاعدهٔ طلایی: وضعیت تجهیز را قبل و بعد از تحویل با عکس و چک‌لیست امضاشده ثبت کنید. بدون برگهٔ تحویل با عکس، بحث خسارت به حرف در برابر حرف تبدیل می‌شود و ودیعه عملاً قابل اعمال نیست. سیستم‌های مدیریت اجاره مدرن برگهٔ تحویل دیجیتال با عکس، یادآوری سررسید ودیعه و ثبت خسارت روی پروندهٔ مشتری دارند — همین منطق در تحلیل بازگشت سرمایهٔ تجهیزات هم برای محاسبهٔ هزینهٔ واقعی مالکیت به کار می‌آید.",
  },
  {
    question: "ودیعه را چه زمانی پس بدهیم؟",
    answer:
      "پس از بازبینی تحویل و تأیید وضعیت تجهیز — معمولاً ۲۴ تا ۴۸ ساعت پس از بازگشت، نه همان لحظه. اگر خسارتی هست، هزینهٔ مستند را از ودیعه کسر و باقی را برگردانید و صورت‌حساب را شفاف بدهید. تأخیر طولانی در پس‌دادن ودیعه، سریع‌ترین راه خراب‌کردن اعتبار شرکت اجاره‌ای است و مشتری تکراری را از دست می‌دهد — مشتری‌ای که ارزش طول عمرش را در ماشین‌حساب ارزش لید می‌بینید.",
  },
];

const faqSchema = generateFaqSchema(faqs);

export default async function DepositPage() {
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
          badge="ابزار رایگان — منطق شفاف دو-مبنایی"
          badgeIcon={ShieldCheck}
          title="ماشین‌حساب ودیعه و خسارت"
          description="چقدر ودیعه بگیریم که هم مشتری فرار نکند هم خسارت پوشش داده شود؟ این ابزار ودیعهٔ پیشنهادی را بر اساس ارزش تجهیز، مدت قرارداد، ریسک خسارت و هزینهٔ تعمیر محاسبه می‌کند و نشان می‌دهد ودیعهٔ شما چه سهمی از خسارت واقعی را می‌پوشاند."
          tags={["مبنای ارزش و ریسک", "هزینهٔ مورد انتظار", "سطح پوشش", "بدون ثبت‌نام"]}
        />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <ToolBreadcrumb label="ماشین‌حساب ودیعه و خسارت" />

          {/* ابزار تعاملی */}
          <DepositCalculator />

          {/* گام‌های کار */}
          <ToolHowItWorks
            title="این ابزار چطور کار می‌کند؟"
            steps={[
              {
                title: "ارزش و قرارداد را وارد کنید",
                desc: "ارزش روز تجهیز، مدت اجاره، ریسک خسارت هر ۱۰ روز و برآورد هزینهٔ تعمیر را وارد کنید — نتیجه زنده به‌روز می‌شود.",
              },
              {
                title: "دو مبنای رقیب را ببینید",
                desc: "مبنای ارزش (۲۰٪ ارزش تجهیز) و مبنای ریسک (تعمیر کامل یا ۳ برابر هزینهٔ مورد انتظار) موازی حساب می‌شوند.",
              },
              {
                title: "سناریوهای خسارت را بسنجید",
                desc: "جدول و نمودار ۵ سناریو نشان می‌دهد ودیعه در کدام حالت کسری می‌گذارد و کجا بازپرداخت کامل است.",
              },
              {
                title: "تسویه را شبیه‌سازی کنید",
                desc: "در تب دوم، خسارت واقعی بازگشت را وارد کنید تا کسر، بازپرداخت و رسید شمسی قابل چاپ ساخته شود.",
              },
            ]}
          />

          {/* محتوای آموزشی — بخش ۱ */}
          <ToolSeoSection title="ودیعه، عدد «حس خوب» نیست — عدد پوشش است" icon={ShieldCheck} id="how-it-works">
            <p>
              خیلی از شرکت‌های اجاره‌ای ودیعه را با حس می‌گذارند: «۱۰ میلیون خوبه» — بعد در اولین خسارت
              واقعی می‌فهمند عددشان نه بازدارندگی ساخته نه هزینه را پوشش داده. ودیعهٔ درست از دو سؤال
              می‌آید: اگر خسارت بیاید چقدر است؟ (مبنای ریسک) و اگر مشتری اهمیتی ندهد چه می‌شود؟ (مبنای
              ارزش). همین دو مبنای رقیب در این ماشین‌حساب موازی حساب می‌شوند و بزرگ‌ترِ آن‌ها با سقف{" "}
              {toPersianDigits(50)}٪ ارزش، ودیعهٔ پیشنهادی است.
            </p>
            <p>
              مبنای ریسک با طول قرارداد زنده می‌شود: ریسک پایه به‌ازای هر ۱۰ روز اجاره به‌صورت مرکب رشد
              می‌کند، یعنی ودیعهٔ قرارداد ۳۰ روزه باید از قرارداد ۳ روزه سنگین‌تر باشد — حتی اگر ارزش تجهیز
              یکی باشد. در مقابل، مبنای ارزش ثابت است و برای تجهیزات گران (دوربین سینمایی، لیفتراک برقی،
              ژنراتور صنعتی) معمولاً برنده می‌شود چون خسارت‌های کم‌احتمال اما سنگین را پوشش می‌دهد. اگر
              می‌خواهید بدانید هر طرف قرارداد چه حقوقی در بازپرداخت دارد،{" "}
              <a href="/blog/rental-deposit-laws-iran" className="font-medium text-primary hover:underline">
                قوانین ودیعه اجاره تجهیزات
              </a>{" "}
              و{" "}
              <a href="/blog/deposit-guarantee-management" className="font-medium text-primary hover:underline">
                مدیریت ودیعه و ضمانت‌نامه
              </a>{" "}
              مرور کاملی می‌دهند.
            </p>
            <p>
              ودیعه فقط یک ضلع مثلث است: ضلع دوم قیمت‌گذاری درست قرارداد است که حاشیهٔ سود را طوری
              می‌سازد که خسارت‌های متوسط از همان حاشیه جذب شوند — فرمول آن را در{" "}
              <a href="/blog/rental-pricing-formula-guide" className="font-medium text-primary hover:underline">
                راهنمای فرمول قیمت‌گذاری اجاره تجهیزات
              </a>{" "}
              و{" "}
              <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                ماشین‌حساب قیمت‌گذاری اجاره
              </a>{" "}
              ببینید. ضلع سوم، تصمیم خرید تجهیز بر اساس هزینهٔ واقعی مالکیت و ریسک است — چارچوب آن در{" "}
              <a href="/blog/equipment-roi-capital-efficiency" className="font-medium text-primary hover:underline">
                راهنمای بازگشت سرمایه و بهره‌وری تجهیزات اجاره‌ای
              </a>{" "}
              توضیح داده شده است.
            </p>
          </ToolSeoSection>

          {/* محتوای آموزشی — بخش ۲: تسویه */}
          <ToolSeoSection
            title="از ودیعه گرفتن تا تسویه: چرخهٔ کامل خسارت"
            icon={ShieldCheck}
            id="settlement-workflow"
          >
            <p>
              ودیعه‌ای که درست گرفته‌اید اما درست تسویه نمی‌کنید، همان ضرر را با تأخیرِ اعتبار به شما
              می‌زند. چرخهٔ حرفه‌ای خسارت چهار ایستگاه دارد: عکس و چک‌لیست امضاشده هنگام تحویل، بازبینی
              مستند هنگام بازگشت، کسر شفاف هزینه از ودیعه با صورت‌حساب، و بازپرداخت باقیمانده ظرف ۲۴ تا
              ۴۸ ساعت. تب «شبیه‌ساز تسویه» همین چرخه را با تاریخ شمسی عدد می‌کند: خسارت اعلامی را وارد
              کنید تا کسر، بازپرداخت و کسری جیب شما مشخص شود و پیش‌نویس رسید قابل چاپ بسازد. برای
              چک‌لیست کامل چک تضمین و پیگیری سررسید،{" "}
              <a href="/blog/rental-deposit-check-tracking" className="font-medium text-primary hover:underline">
                راهنمای مدیریت ودیعه و چک تضمین
              </a>{" "}
              و برای گردش‌کار مرحله‌به‌مرحلهٔ ثبت خسارت،{" "}
              <a href="/blog/damage-settlement-workflow" className="font-medium text-primary hover:underline">
                گردش‌کار تسویهٔ خسارت
              </a>{" "}
              را بخوانید.
            </p>
            <p>
              یک اشتباه رایج هم بدانید: ودیعه را پولِ نقد آزاد فرض کردن. ودیعه بدهیِ مشروط است و باید تا
              پایان قرارداد در حسابی جدا بماند — حسابداری درست آن را{" "}
              <a href="/blog/rental-deposit-accounting-guide" className="font-medium text-primary hover:underline">
                راهنمای حسابداری ودیعه و تضمین
              </a>{" "}
              توضیح می‌دهد. برای این‌که مطمئن شوید قراردادتان هم در لحظهٔ اختلاف پشت شماست، بندهای حیاتی را
              از{" "}
              <a href="/blog/rental-contract-essential-clauses" className="font-medium text-primary hover:underline">
                قالب بندهای قرارداد اجاره تجهیزات
              </a>{" "}
              بردارید و خسارت را دقیقاً با همان واژگان قرارداد اعلام کنید.
            </p>
          </ToolSeoSection>

          {/* لینک‌های مرتبط */}
          <ToolRelatedLinks
            links={[
              {
                href: "/blog/rental-deposit-check-tracking",
                title: "مدیریت ودیعه و چک تضمین",
                desc: "چک‌لیست کامل چک تضمین، سررسیدها و پیگیری بازپرداخت",
              },
              {
                href: "/blog/rental-contract-essential-clauses",
                title: "بندهای قرارداد اجاره تجهیزات",
                desc: "قالب و نمونهٔ کاربردی بندهای خسارت و ودیعه",
              },
              {
                href: "/calculators/rental-pricing",
                title: "ماشین‌حساب قیمت‌گذاری اجاره",
                desc: "نرخ روزانه/هفتگی/ماهانه با فرمول شش‌عاملی — مکمل ودیعه در قرارداد",
              },
              {
                href: "/calculators/roi",
                title: "ماشین‌حساب بازگشت سرمایه تجهیزات",
                desc: "خسارت و دورهٔ خواب دستگاه را در تصمیم خرید لحاظ کنید",
              },
              {
                href: "/blog/rental-deposit-damage-management",
                title: "مدیریت ودیعه و خسارت در اجاره",
                desc: "راهنمای جامع ثبت، کسر و تسویهٔ خسارت تجهیزات",
              },
              {
                href: "/pricing",
                title: "قیمت و پلن‌ها",
                desc: "خودکارسازی مدیریت ودیعه و قرارداد — با ۷ روز تست رایگان",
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
              ودیعهٔ نهایی باید با شرایط اعتباری مشتری، قوانین جاری و رویهٔ قراردادهای شما تنظیم شود و این
              محاسبه جایگزین مشاورهٔ حقوقی نیست.
            </p>
          </div>

          <ToolFaqSection faqs={faqs} title="پرسش‌های متداول ودیعه و خسارت" />

          {/* CTA چسبان موبایل */}
          <ToolStickyCta />

          {/* خبرنامه — source-tagged */}
          <div className="mt-12">
            <NewsletterWidget source="deposit-calculator" />
          </div>
        </div>
      </main>

      <ToolPageFooter brand={brand} />
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </div>
  );
}
