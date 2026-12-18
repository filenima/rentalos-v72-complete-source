/**
 * lib/seo.ts — کمک‌توابع جامع سئو برای ساخت JSON-LD structured data
 *
 * این ماژول توابع تولید schema.org JSON-LD را برای انواع مختلف محتوا فراهم می‌کند:
 * - generateOrganizationSchema — برای سازمان/شرکت
 * - generateWebSiteSchema — برای وب‌سایت (با SearchAction)
 * - generateArticleSchema — برای مقالات بلاگ
 * - generateBreadcrumbSchema — برای مسیر ناوبری
 * - generateFaqSchema — برای سوالات متداول
 * - generateSoftwareApplicationSchema — برای نرم‌افزار اجاره تجهیزات رنتال
 * - generateLocalBusinessSchema — برای کسب‌وکار محلی ایرانی
 *
 * همه‌ی توابع آبجکت‌های آماده‌ی JSON-LD برمی‌گردانند که باید با
 * `<script type="application/ld+json">` در صفحه تزریق شوند.
 */

import { DEFAULT_BRANDING, getBrandingSettings } from "@/lib/system-settings";

// FIX(5-c/SEO-AUDIT): دامنهٔ canonical از env قابل تنظیم است — باید با
// «دامنهٔ برندینگ» پنل سوپرادمین (SystemSettings.branding_domain) هماهنگ
// نگه داشته شود. بدون env همان دامنهٔ پیش‌فرض (rentalos.ir) است.
// دلیل: صفحاتی که اسکیما/canonical را در سطح ماژول (sync) می‌سازند
// (glossary/banks/taxes/calculators/...) نمی‌توانند getSiteUrl()(async)
// را صدا بزنند؛ این env منبع واحدِ آن‌هاست. getSiteUrl() همچنان از
// دیتابیس می‌خواند (وایت‌لیبل) — مقدار env فقط «پیش‌فرض» را جابه‌جا می‌کند.
const CANONICAL_SITE_URL_ENV = process.env.NEXT_PUBLIC_CANONICAL_SITE_URL?.trim().replace(/\/+$/, "");
export const SITE_URL = CANONICAL_SITE_URL_ENV || `https://${DEFAULT_BRANDING.domain}`;
// REBRAND(رنتال): برند فعلی «رنتال» (rentalos.ir) — این ثابت‌ها در اسکیماهای
// استاتیک (SoftwareApplication/Organization/LocalBusiness) استفاده می‌شوند؛ نامِ
// پویا در StructuredData از تنظیمات برندینگ جایگزین می‌شود (وایت‌لیبل-سازگار).
export const SITE_NAME = DEFAULT_BRANDING.appName;
export const SITE_TITLE = `${DEFAULT_BRANDING.appName} | سیستم‌عامل مدیریت اجاره تجهیزات`;
export const SITE_LOGO = `${SITE_URL}/logo.svg`;
export const SITE_DESCRIPTION =
 "رنتال — سیستم‌عامل مدیریت شرکت‌های اجاره تجهیزات (معادل Booqable و EZRentOut برای ایران): مدیریت تجهیزات و ناوگان، رزرو، قرارداد، ودیعه، تحویل و بازگشت، تعمیرات و بهره‌وری سرمایه با پشتیبانی فارسی و ۷ روز تست رایگان";

/**
 * getSiteUrl — منبع واحد آدرس پایهٔ سایت (Task 7-ج: یکسان‌سازی دامنه)
 *
 * دامنه از تنظیمات برندینگ سوپرادمین (وایت‌لیبل) خوانده می‌شود — همان کلیدی که
 * app/robots.ts استفاده می‌کند — با fallback به دامنهٔ پیش‌فرض. کش درون‌حافظه‌ای
 * ۵ دقیقه‌ای getBrandingSettings → ارزان برای هر درخواست؛ پس از تغییر دامنه در
 * پنل سوپرادمین، sitemap/rss/JSON-LD همه خودکار به‌روز می‌شوند (مشکل ایندکس
 * با وایت‌لیبل).
 *
 * استفاده در: app/sitemap.ts، app/rss.xml/route.ts،
 * components/seo/structured-data.tsx، app/blog/[slug]/page.tsx.
 */
export async function getSiteUrl(): Promise<string> {
 try {
  const { domain } = await getBrandingSettings();
  return `https://${domain || DEFAULT_BRANDING.domain}`;
 } catch {
  return SITE_URL;
 }
}

/**
 * FIX(T5-SEO/لوگو→گوگل): آدرس مطلق «لوگوی سایت» برای JSON-LD (Organization.logo،
 * LocalBusiness.image و...).
 *
 * اولویت با لوگوی آپلودشدهٔ سوپرادمین (branding_logo_url → /uploads/...
 * با نام versioned) است؛ در نبودش نشان پیش‌فرض /logo.svg. مسیر آپلود
 * /uploads/ به‌جز پیشوند لوگوی برند در robots.txt بلاک است، پس URL همیشه
 * برای گوگل قابل خزش می‌ماند (app/robots.ts → Allow: /uploads/logo-platform-).
 */
export async function getSiteLogoUrl(): Promise<string> {
 try {
  const { logoUrl } = await getBrandingSettings();
  // فقط مسیر نسبی امن /uploads/<فایل> — رد URL خارجی/مسیر مشکوک
  if (logoUrl && /^\/uploads\/[A-Za-z0-9._-]+$/.test(logoUrl)) {
   return `${await getSiteUrl()}${logoUrl}`;
  }
 } catch {
  // fallback زیر
 }
 return SITE_LOGO;
}

/**
 * Task 7-د (۳): کلید IndexNow — اعلان تغییر URLها به موتورهای جستجو (بینگ و...).
 * پروتکل IndexNow: فایل کلید باید در ریشهٔ دامنه با نام «<key>.txt» و محتوای
 * خود کلید باشد → public/rentalos-v2-1e012b2286744a19.txt
 * پینگ‌ها در app/api/platform/seo-files (action=reindex) از همین ثابت می‌خوانند.
 */
// FIX(v2-seo): کلید IndexNow از برند قدیمی به رنتال مهاجرت کرد — فایل کلید جدید در
// public/rentalos-v2-1e012b2286744a19.txt (فایل قدیمی هم نگه داشته شده تا پینگ‌های
// در‌جریان نشکنند).
// HUNTER-1 (SEO): مقدار کلید در رابرند گم شده بود (رشتهٔ خالی) → پینگ‌های
// IndexNow (lib/indexnow.ts + seo-files) نامعتبر و خط «کلید IndexNow» در llms.txt
// خالی چاپ می‌شد. مقدار = نام فایل کلید موجود در public/.
// FIX(7-FIX/stale-key): فایل کلید قدیمی برند «هوش حساب» (hooshhesab-v36-*.txt)
// حذف شد — دیگر ارجاعی به آن نیست و پینگ‌های جدید همگی با همین کلید امضا می‌شوند.
export const INDEXNOW_KEY = "rentalos-v2-1e012b2286744a19";

// ============ Organization ============
// FIX(T5-SEO/لوگو→گوگل): پارامتر logoUrl — لوگوی آپلودشدهٔ سوپرادمین از
// StructuredData با getSiteLogoUrl() تزریق می‌شود تا در Knowledge Panel گوگل
// همان لوگویی که مالک آپلود کرده دیده شود (قبلاً همیشه /logo.svg ایستا بود).
export function generateOrganizationSchema(logoUrl?: string, siteUrl: string = SITE_URL) {
 return {
 "@context": "https://schema.org",
 "@type": "Organization",
 // FIX(A4-seo/dedup): @id با گراف صفحهٔ اصلی (app/page.tsx → #org) یکسان شد —
 // قبلاً #organization بود و در صفحهٔ اصلی دو موجودیت Organization با @id
 // متفاوت منتشر می‌شد؛ گوگل آنها را دو شرکت جدا می‌دید (duplicate structured
 // data). حالا با @id یکسان در گراف گوگل ادغام می‌شوند.
 "@id": `${siteUrl}/#org`,
 name: SITE_NAME,
 // S1-SEO: نام‌های جایگزین (لاتین + فارسی) — قبلاً نام‌های فارسی فقط در گرهٔ
 // تکراری Organization در گراف صفحهٔ اصلی بودند؛ حالا در همان موجودیت واحد
 // #org ادغام شدند (حذف گرهٔ تکراری از app/page.tsx).
 alternateName: ["رنتال", "Rental", "نرم افزار اجاره تجهیزات رنتال"],
 url: siteUrl,
 logo: {
  "@type": "ImageObject",
  // FIX(T5-SEO): لوگوی آپلودشدهٔ سوپرادمین یا نشان پیش‌فرض — بدون width/height
  // ثابت (ابعاد واقعی لوگوی آپلودشده متفاوت است)
  url: logoUrl || SITE_LOGO,
 },
 description: SITE_DESCRIPTION,
 // تاریخ تأسیس میلادی (ISO) — معادل ۱۴۰۲ شمسی
 foundingDate: "2023",
 areaServed: {
 "@type": "Country",
 name: "ایران",
 },
 knowsLanguage: ["fa", "en"],
 // FIX(3-c/entity): sameAs خالی بود — کانال تلگرام رسمی (t.me/rentalos) که در
 // فوتر و دکمهٔ تماس سایت به آن لینک می‌شود، به‌عنوان پروفایل واقعیِ تأییدشده
 // اضافه شد تا موجودیت Organization در Knowledge Graph لینک بیرونی معتبر داشته
 // باشد. پروفایل‌های دیگر (اینستاگرام/لینکدین) پس از ساخت واقعی اضافه شوند.
 sameAs: ["https://t.me/rentalos"],
 contactPoint: {
 "@type": "ContactPoint",
 contactType: "customer support",
 telephone: BUSINESS_PHONE,
 availableLanguage: ["Persian"],
 url: `${siteUrl}/`,
 },
 // S1-SEO: برند مادر — قبلاً فقط در گرهٔ تکراری Organization گراف صفحهٔ اصلی
 // (app/page.tsx) بود؛ حالا داخل همان موجودیت واحد #org منتشر می‌شود تا
 // «افق پلاس» به‌عنوان parentOrganization در Knowledge Graph ادغام شود.
 // FIX(7-FIX/entity): url قبلی https://ofoghplus.ir/ بود که ۳۰۱ به rentalos.ir
 // می‌شود — چسباندن موجودیت به آدرسِ ریدایرکت‌شونده، سیگنال ادغام موجودیت را
 // ضعیف می‌کرد. حالا به صفحهٔ موجودیت /ofogh-plus روی همین دامنه اشاره می‌کند
 // (با @id پایدار که اسکیمای همان صفحه هم از آن استفاده می‌کند → ادغام گراف).
 parentOrganization: {
 "@type": "Organization",
 "@id": `${siteUrl}/ofogh-plus#org`,
 name: "افق پلاس",
 alternateName: ["Ofogh Plus", "نرم‌افزار حسابداری افق پلاس"],
 url: `${siteUrl}/ofogh-plus`,
 },
 };
}

// ============ WebSite (with SearchAction) ============
export function generateWebSiteSchema(siteUrl: string = SITE_URL) {
 return {
 "@context": "https://schema.org",
 "@type": "WebSite",
 // FIX(A4-seo/dedup): هم‌تراز با گراف صفحهٔ اصلی (#site) — همان منطق Organization؛
 // از برخورد موجودیت WebSite در گراف گوگل جلوگیری می‌کند.
 "@id": `${siteUrl}/#site`,
 url: siteUrl,
 name: SITE_NAME,
 alternateName: "رنتال", // REBRAND(رنتال)
 description: SITE_DESCRIPTION,
 inLanguage: "fa-IR",
 publisher: {
 "@type": "Organization",
 "@id": `${siteUrl}/#org`,
 },
 potentialAction: {
 "@type": "SearchAction",
 target: {
 "@type": "EntryPoint",
 urlTemplate: `${siteUrl}/?q={search_term_string}`,
 },
 "query-input": "required name=search_term_string",
 },
 };
}

// ============ Article / BlogPosting ============
export interface ArticleSchemaInput {
 title: string;
 description: string;
 url: string;
 image: string;
 datePublished: string; // ISO
 dateModified: string; // ISO
 authorName?: string;
 authorType?: "Organization" | "Person";
 /** E-E-A-T(v38): صفحهٔ نویسنده + پروفایل‌های بیرونی (sameAs) — برای Person */
 authorUrl?: string;
 authorSameAs?: string[];
 authorJobTitle?: string;
 publisherName?: string;
 publisherLogo?: string;
 section?: string; // دسته‌بندی
 keywords?: string[];
 canonicalUrl?: string;
 /** GEO(v38): نوع اسکیما — مقالهٔ خبری مالیاتی NewsArticle می‌شود (ورود به تاب اخبار گوگل) */
 schemaType?: "Article" | "NewsArticle" | "BlogPosting";
 /** v35.6: امتیاز خوانندگان — فقط وقتی تعداد رأی کافی (≥۳) باشد ست می‌شود (صداقت سئو) */
 rating?: { average: number; count: number };
 /** FIX(5-c/SEO-AUDIT): دامنهٔ پایه برای URLهای نسبی/موجودیت‌ها — پیش‌فرض SITE_URL */
 siteUrl?: string;
}

export function generateArticleSchema(input: ArticleSchemaInput) {
 const SU = input.siteUrl || SITE_URL;
 const absoluteImage = input.image.startsWith("http")? input.image: `${SU}${input.image}`;
 const canonical = input.canonicalUrl || input.url;
 // GEO(v38): NewsArticle برای اخبار مالیاتی/قانونی — ورود به Google News فارسی؛
 // در غیر این‌صورت Article استاندارد
 const schemaType = input.schemaType === "NewsArticle" || input.schemaType === "BlogPosting"? input.schemaType: "Article";
 return {
 "@context": "https://schema.org",
 "@type": schemaType,
 "@id": `${canonical}#article`,
 headline: input.title,
 description: input.description,
 image: {
 "@type": "ImageObject",
 url: absoluteImage,
 width: 1200,
 height: 630,
 },
 datePublished: input.datePublished,
 dateModified: input.dateModified,
 author: {
 "@type": input.authorType || "Organization",
 name: input.authorName || SITE_NAME,
 url: input.authorUrl || SU,
 // E-E-A-T(v38): sameAs (لینکدین/گوگل‌اسکالر) + سمت نویسنده — سیگنال اعتماد YMYL
 ...(input.authorType === "Person" && input.authorSameAs && input.authorSameAs.length > 0
 ? { sameAs: input.authorSameAs }
 : {}),
 ...(input.authorType === "Person" && input.authorJobTitle
 ? { jobTitle: input.authorJobTitle }
 : {}),
 },
 publisher: {
 "@type": "Organization",
 // S1-SEO: @id پایدار مشترک — publisher مقاله با Organization سراسری (#org)
 // ادغام می‌شود؛ قبلاً بدون @id بود و در هر مقاله یک Organization بی‌خانواده
 // چهارم/دوم ساخته می‌شد (entity dilution در صفحات بلاگ).
 "@id": `${SU}/#org`,
 name: input.publisherName || SITE_NAME,
 logo: {
 "@type": "ImageObject",
 url: input.publisherLogo || SITE_LOGO,
 },
 },
 articleSection: input.section || "مدیریت اجاره تجهیزات",
 keywords: input.keywords && input.keywords.length > 0? input.keywords.join(", "): undefined,
 inLanguage: "fa-IR",
 mainEntityOfPage: {
 "@type": "WebPage",
 "@id": canonical,
 },
 // v35.6: aggregateRating — فقط با ≥۳ رأی واقعی (سیاست صداقت: بدون دادهٔ ساختگی)
 ...(input.rating && input.rating.count >= 3
 ? {
 aggregateRating: {
 "@type": "AggregateRating",
 ratingValue: input.rating.average,
 reviewCount: input.rating.count,
 bestRating: 5,
 worstRating: 1,
 },
 }
 : {}),
 };
}

// ============ VideoObject (ویدیواسنیپت — اشغال دو جای SERP) ============
// GEO(v38): برای مقالات ستون که ویدیو دارند — گوگل ویدیواسنیپت را در نتایج
// ترکیبی نشان می‌دهد و مقاله + ویدیو دو جای SERP را می‌گیرند.
// honest-SEO: فقط وقتی emit می‌شود که URL ویدیوی واقعی ست شده باشد.
export interface VideoObjectSchemaInput {
 name: string;
 description: string;
 /** صفحه‌ای که ویدیو در آن امبد شده (خود مقاله) */
 pageUrl: string;
 /** URL مستقیم فایل ویدیو (mp4) یا صفحهٔ میزبان (آپارات/یوتیوب) */
 videoUrl: string;
 thumbnailUrl: string;
 uploadDate: string; // ISO
 /** مدت به ثانیه — مثلاً ۳ دقیقه = "PT3M" یا "180" */
 duration?: string;
 /** متن کامل ویدیو (transcript) — سیگنال قوی برای ایندکس و جستجوی صوتی */
 transcript?: string;
 /** FIX(5-c/SEO-AUDIT): دامنهٔ پایه برای thumbnail نسبی — پیش‌فرض SITE_URL */
 siteUrl?: string;
}

export function generateVideoObjectSchema(input: VideoObjectSchemaInput) {
 return {
 "@context": "https://schema.org",
 "@type": "VideoObject",
 "@id": `${input.pageUrl}#video`,
 name: input.name,
 description: input.description,
 thumbnailUrl: input.thumbnailUrl.startsWith("http")
 ? input.thumbnailUrl
 : `${input.siteUrl || SITE_URL}${input.thumbnailUrl}`,
 uploadDate: input.uploadDate,
 ...(input.duration ? { duration: input.duration } : {}),
 embedUrl: input.videoUrl,
 contentUrl: input.videoUrl,
 ...(input.transcript ? { transcript: input.transcript.slice(0, 5000) } : {}),
 publisher: {
 "@type": "Organization",
 name: SITE_NAME,
 logo: {
 "@type": "ImageObject",
 url: SITE_LOGO,
 width: 512,
 height: 512,
 },
 },
 inLanguage: "fa-IR",
 };
}

// ============ BreadcrumbList ============
export interface BreadcrumbItem {
 name: string;
 url: string;
}

export function generateBreadcrumbSchema(items: BreadcrumbItem[]) {
 return {
 "@context": "https://schema.org",
 "@type": "BreadcrumbList",
 "@id": `${items[items.length - 1]?.url || SITE_URL}#breadcrumb`,
 itemListElement: items.map((item, i) => ({
 "@type": "ListItem",
 position: i + 1,
 name: item.name,
 item: item.url,
 })),
 };
}

// ============ FAQPage ============
export interface FaqItem {
 question: string;
 answer: string;
}

export function generateFaqSchema(faqs: FaqItem[]) {
 return {
 "@context": "https://schema.org",
 "@type": "FAQPage",
 // HUNTER-1 (SEO): @id حذف شد — قبلاً `${SITE_URL}/#faq` ثابت بود و همان
 // موجودیت در ~۳۰ صفحه با mainEntity متفاوت اعلام می‌شد (برخورد @id تکراری
 // بین انواع صفحه در گراف گوگل). @id برای FAQPage اختیاری است و حذفش
 // تداخل موجودیت‌ها را ریشه‌کن می‌کند.
 mainEntity: faqs.map((f) => ({
 "@type": "Question",
 name: f.question,
 acceptedAnswer: {
 "@type": "Answer",
 text: f.answer,
 },
 })),
 };
}

// ============ SoftwareApplication (برای رنتال) ============
// FIX(Hunter3-seo): پایهٔ قیمت در همهٔ اسکیماهای JSON-LD یکسان شد — «سالانه».
// قرارداد ارز پروژه: ارقام = قیمت سالانهٔ پلن‌ها به تومان (منبع واحد lib/plans.ts)،
// کد ارز = "IRR" (همان قرارداد generateProductSchema و صفحه قیمت)؛ ماهانه =
// سالانه ÷ ۱۰ (MONTHLY_PRICE_DIVISOR → ۱٫۹م تا ۱۴٫۹م تومان) و معادل ریالی = ×۱۰.
// قبلاً اینجا پایهٔ ماهانه با کد غیر-ISO «IRT» بود که با Product (سالانه/IRR)
// ناسازگار بود — دو کد ارز و دو پایهٔ متفاوت برای همان محصول.
export function generateSoftwareApplicationSchema(
 effectivePlans?: typeof PLANS,
 siteUrl: string = SITE_URL
) {
 // FIX(v4-seo#8): نسخهٔ مؤثر پلن‌ها (override سوپرادمین) اگر پاس داده شود همان مبناست؛
 // در غیر این صورت PLANS ایستا — قبلاً بعد از تغییر قیمت از پنل، SoftwareApplication
 // با Product/صفحهٔ قیمت ناسازگار می‌شد.
 const source = effectivePlans && effectivePlans.length > 0 ? effectivePlans : PLANS;
 const paidPlans = source.filter((p) => !p.hidden && p.priceToman > 0);
 const lowToman = paidPlans.length > 0 ? Math.min(...paidPlans.map((p) => p.priceToman)) : 19_000_000;
 const highToman = paidPlans.length > 0 ? Math.max(...paidPlans.map((p) => p.priceToman)) : 149_000_000;
 // FIX(v3-audit#4): priceCurrency="IRR" یعنی ریال — قیمت تومانی باید ×۱۰ شود.
 // قبلاً ۱۹٬۰۰۰٬۰۰۰ (تومان) با برچسب IRR منتشر می‌شد و گوگل ۱۰ برابر کم‌تر
 // از واقع نشان می‌داد. توضیح متنی همچنان تومان است (خوانا برای کاربر فارسی).
 const lowRial = lowToman * 10;
 const highRial = highToman * 10;
 return {
 "@context": "https://schema.org",
 "@type": "SoftwareApplication",
 "@id": `${siteUrl}/#software`,
 name: SITE_NAME,
 alternateName: "رنتال Equipment Rental Software", // REBRAND(رنتال)
 applicationCategory: "BusinessApplication",
 applicationSubCategory: "Equipment Rental Management",
 operatingSystem: "Web",
 url: siteUrl,
 description: SITE_DESCRIPTION,
 inLanguage: "fa-IR",
 // REBRAND(رنتال): پلن‌های سالانهٔ مدیریت اجاره تجهیزات — شروع ۱۹م /
 // رشد ۳۹م / سازمانی ۷۹م / اختصاصی از ۱۴۹م (ماهانه = ÷۱۰: ۱٫۹م تا ۱۴٫۹م) + ۷ روز تست رایگان
 offers: {
 "@type": "AggregateOffer",
 lowPrice: String(lowRial),
 highPrice: String(highRial),
 priceCurrency: "IRR",
 offerCount: String(paidPlans.length || 4),
 availability: "https://schema.org/InStock",
 // FIX(SEO-3/1): توضیح قیمت داینامیک — قبلاً متن هاردکد قدیمی (۱۹م-۱۴۹م) با
 // lowPrice/highPrice واقعی ناسازگار بود و AI/گوگل قیمت غلط نقل می‌کرد.
 description: `پلن‌های سالانهٔ سیستم مدیریت اجاره تجهیزات رنتال از ${lowToman.toLocaleString(
 "fa-IR"
 )} تا ${highToman.toLocaleString("fa-IR")} تومان (معادل ماهانه ${Math.round(
 lowToman / 10
 ).toLocaleString("fa-IR")} تا ${Math.round(highToman / 10).toLocaleString(
 "fa-IR"
 )} تومان) + ۷ روز تست رایگان بدون کارت بانکی`,
 url: `${siteUrl}/pricing`,
 },
 // نکته سئو: aggregateRating حذف شد — امتیاز فقط از دیتابیس نظرات واقعی
 // (کامپوننت StructuredData) تزریق می‌شود. امتیاز هاردکدشده = ریسک جریمه
 // گوگل (rich snippet spam).
 featureList: [
 "مدیریت تجهیزات و ناوگان اجاره‌ای",
 "رزرو و تقویم اجاره (جلوگیری از رزرو تکراری)",
 "قرارداد اجاره و رسید ودیعه",
 "تحویل، بازگشت و وضعیت تجهیزات",
 "تعمیرات و نگهداری (CMMS)",
 "بهره‌وری و نرخ استفادهٔ سرمایه",
 "مدیریت چند شعبه و چند انبار",
 "اپ موبایل و PWA برای اپراتورهای میدانی",
 ],
 publisher: {
 "@type": "Organization",
 "@id": `${siteUrl}/#org`,
 },
 };
}

// ============ LocalBusiness (برای بازار ایران) ============
// نکته NAP: این داده‌ها باید با فوتر سایت یکسان باشد —
// منبع: فوتر (_marketing-shell.tsx) — شیراز، تلفن ۰۷۱-۳۲۶۲۲۴۹۳
export const BUSINESS_PHONE = "071-32622493";
export const BUSINESS_PHONE_DISPLAY = "۰۷۱-۳۲۶۲۲۴۹۳";
export const BUSINESS_CITY = "شیراز";

export function generateLocalBusinessSchema(imageUrl?: string, siteUrl: string = SITE_URL) {
 return {
 "@context": "https://schema.org",
 "@type": "LocalBusiness",
 "@id": `${siteUrl}/#localbusiness`,
 name: SITE_NAME,
 image: imageUrl || `${siteUrl}/logo.svg`,
 url: siteUrl,
 description: SITE_DESCRIPTION,
 priceRange: "$$",
 telephone: BUSINESS_PHONE,
 address: {
 "@type": "PostalAddress",
 addressCountry: "IR",
 addressRegion: "فارس",
 addressLocality: BUSINESS_CITY,
 },
 geo: {
 "@type": "GeoCoordinates",
 latitude: 29.5918,
 longitude: 52.5837,
 },
 openingHoursSpecification: {
 "@type": "OpeningHoursSpecification",
 dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
 opens: "09:00",
 closes: "21:00", // FIX(SEO-3/7): یکدست با llms.txt و متن سایت — ۹ تا ۲۱
 },
 areaServed: {
 "@type": "Country",
 name: "ایران",
 },
 };
}

// ============ ProfessionalService شهر (Local SEO — Task 5) ============
/**
 * FIX(T5-Local-SEO): اسکیمای اختصاصی هر شهر در صفحات /cities/[city].
 *
 * سیاست صداقت: دفتر فیزیکی در هر شهر نداریم — پس GeoCoordinates/آدرس جعلی
 * ساخته نمی‌شود. الگوی استاندارد SaaS با صفحات محلی: ProfessionalService با
 * areaServed = همان شهر (+ استان)، NAP واقعی (دفتر مرکزی شیراز + تلفن،
 * هماهنگ با LocalBusiness سراسری و فوتر) و URL همان صفحهٔ شهر.
 * @id یکتا per-city → بدون برخورد موجودیت با LocalBusiness سراسری.
 */
export interface CityServiceSchemaInput {
 /** نام شهر — مثل «تهران» */
 cityName: string;
 /** استان شهر — مثل «تهران» */
 province?: string;
 /** URL مطلق صفحهٔ شهر */
 pageUrl: string;
 /** نام برند (از getBrandingSettings — وایت‌لیبل) */
 brandName: string;
 /** آدرس مطلق لوگو (getSiteLogoUrl) */
 logoUrl?: string;
}

export function generateCityServiceSchema(input: CityServiceSchemaInput) {
 return {
 "@context": "https://schema.org",
 "@type": "ProfessionalService",
 "@id": `${input.pageUrl}#localservice`,
 name: `${input.brandName} — نرم‌افزار اجاره تجهیزات در ${input.cityName}`,
 alternateName: `رنتال ${input.cityName}`,
 description: `سیستم‌عامل مدیریت اجاره تجهیزات ${input.brandName} برای شرکت‌های اجاره‌ای ${input.cityName}: رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و بازگشت، تعمیرات و بهره‌وری سرمایه. ۷ روز تست رایگان بدون کارت بانکی.`,
 image: input.logoUrl || SITE_LOGO,
 url: input.pageUrl,
 priceRange: "$$",
 telephone: BUSINESS_PHONE,
 // NAP یکسان با LocalBusiness سراسری (دفتر مرکزی) — بدون آدرس جعلی شهری
 address: {
 "@type": "PostalAddress",
 addressCountry: "IR",
 addressRegion: "فارس",
 addressLocality: BUSINESS_CITY,
 },
 openingHoursSpecification: {
 "@type": "OpeningHoursSpecification",
 dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
 opens: "09:00",
 closes: "21:00", // FIX(SEO-3/7): یکدست با llms.txt و متن سایت — ۹ تا ۲۱
 },
 // هدف اصلی سئوی محلی: سرویس برای همین شهر (+ استان)
 areaServed: {
 "@type": "City",
 name: input.cityName,
 ...(input.province
 ? { containedInPlace: { "@type": "AdministrativeArea", name: input.province } }
 : {}),
 },
 availableLanguage: ["fa"],
 knowsAbout: [
 "نرم‌افزار اجاره تجهیزات",
 "مدیریت رزرو و قرارداد اجاره",
 "ودیعه و خسارت تجهیزات",
 "تعمیرات و نگهداری ناوگان اجاره‌ای",
 ],
 };
}

// ============ helper: استخراج هدینگ‌ها از HTML و افزودن id ============
export interface TocHeading {
 id: string;
 text: string;
 level: number;
}

/**
 * extractHeadings — هدینگ‌های h2/h3 را از HTML استخراج می‌کند
 * و به هر کدام یک id مناسب اضافه می‌کند (slug از متن).
 *
 * این تابع هم HTML نهایی (با id‌های اضافه‌شده) و هم لیست هدینگ‌ها را برمی‌گرداند.
 */
export function extractHeadingsWithIds(html: string): {
 html: string;
 headings: TocHeading[];
} {
 const headings: TocHeading[] = [];
 const seen = new Map<string, number>();

 // strip HTML tags برای متن
 const stripTags = (s: string) => s.replace(/<[^>]+>/g, "").trim();

 // slugify — فارسی و انگلیسی
 const slugify = (s: string) => {
 return s
.toLowerCase()
.replace(/[^\u0600-\u06FF\w\s-]/g, "")
.replace(/\s+/g, "-")
.replace(/-+/g, "-")
.replace(/^-|-$/g, "")
.slice(0, 60);
 };

 const withIds = html.replace(
 /<(h[23])\b([^>]*)>([\s\S]*?)<\/\1>/gi,
 (match, tag: string, attrs: string, inner: string) => {
 const text = stripTags(inner);
 if (!text) return match;
 let id = slugify(text) || `heading-${headings.length + 1}`;
 // تضمین یکتایی id
 if (seen.has(id)) {
 const n = (seen.get(id) || 0) + 1;
 seen.set(id, n);
 id = `${id}-${n}`;
 } else {
 seen.set(id, 0);
 }
 headings.push({ id, text, level: Number(tag.replace("h", "")) });
 // اگر قبلاً id در attrs وجود داشت، جایگزین کن
 const cleanedAttrs = attrs.replace(/\sid="[^"]*"/i, "");
 return `<${tag}${cleanedAttrs} id="${id}">${inner}</${tag}>`;
 }
 );

 return { html: withIds, headings };
}

// ============ helper: محاسبه زمان مطالعه از محتوا ============
export function calculateReadingTime(content: string, wordsPerMinute = 200): number {
 // حذف تگ‌های HTML
 const text = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
 if (!text) return 1;
 // برای فارسی: شمارش کلمات با space
 const words = text.split(" ").filter(Boolean).length;
 const minutes = Math.ceil(words / wordsPerMinute);
 return Math.max(1, minutes);
}

// ============ متادیتای پیش‌فرض صفحه ============
// REBRAND(رنتال): FAQ پیش‌فرض برای دامنهٔ اجاره تجهیزات — ۸ سوال پرتکرار
// مدیران شرکت‌های اجاره‌ای: تریال ۷ روزه، رزرو تکراری، قرارداد چاپی، مهاجرت
// از اکسل، چند شعبه، بهره‌وری سرمایه، امنیت و پشتیبانی.
export const DEFAULT_FAQ_SCHEMA: FaqItem[] = [
 {
 question: "آیا رنتال دورهٔ تست رایگان دارد؟",
 answer:
 "بله؛ ۷ روز کامل تست رایگان بدون نیاز به کارت بانکی فعال می‌شود و همهٔ ماژول‌های سیستم‌عامل مدیریت اجاره تجهیزات (رزرو، قرارداد، ودیعه، تحویل، تعمیرات و گزارش‌ها) در دورهٔ آزمایشی باز است. رنتال معادل Booqable و EZRentOut برای بازار ایران است و برای شرکت‌هایی که ژنراتور، بالابر، کمپرسور، دوربین، ماشین‌آلات ساختمانی و تجهیزات مجالس/پزشکی اجاره می‌دهند طراحی شده است.",
 },
 {
 question: "جلوگیری از رزرو تکراری (دوبل‌رزرو) چگونه انجام می‌شود؟",
 answer:
 "تقویم اجارهٔ رنتال بازهٔ هر تجهیز را قفل می‌کند؛ اگر تجهیز در بازهٔ درخواستی مشغول باشد، سیستم هشدار تعارض می‌دهد و اجازهٔ ثبت رزرو هم‌زمان روی همان تجهیز را نمی‌دهد — ریشه‌کنی دوبل‌رزرو و شرمنندگی پیش مشتری.",
 },
 {
 question: "آیا قرارداد اجارهٔ چاپی تولید می‌کند؟",
 answer:
 "بله؛ از روی هر رزرو، قرارداد اجارهٔ آماده با مشخصات مشتری، تجهیزات، مدت، مبلغ و شرایط ودیعه ساخته و مستقیماً چاپ یا PDF می‌شود؛ قالب قرارداد قابل سفارشی‌سازی است و در کنار آن رسید ودیعه (نقدی/چک) هم صادر می‌شود.",
 },
 {
 question: "انتقال اطلاعات از اکسل چقدر طول می‌کشد؟",
 answer:
 "فهرست تجهیزات، مشتریان و قیمت‌ها با درون‌ریزی اکسل/CSV در همان روز اول بالا می‌آید و تیم پشتیبانی در مهاجرت رایگان کمک می‌کند؛ معمولاً کمتر از یک هفته کل فرآیند راه‌اندازی کامل می‌شود.",
 },
 {
 question: "مدیریت چند شعبه و چند انبار پشتیبانی می‌شود؟",
 answer:
 "بله؛ رنتال چند-شعبه‌ای است: هر شعبه/انبار تجهیزات و تقویم خودش را دارد، انتقال بین شعب مستند می‌شود و گزارش تجمیعی نرخ استفاده و درآمد هر شعبه با یک کلیک ساخته می‌شود.",
 },
 {
 question: "بهره‌وری سرمایه و نرخ استفادهٔ تجهیزات را چطور محاسبه می‌کند؟",
 answer:
 "گزارش بهره‌وری سرمایه نشان می‌دهد هر تجهیز در دورهٔ اخیر چند روز اجاره بوده، چند روز خواب بوده و سود هر روز اجاره بعد از کسر تعمیرات و استهلاک چقدر است — مبنای تصمیم خرید تجهیز جدید یا کنارگذاشتن تجهیز کم‌بهره.",
 },
 {
 question: "امنیت داده‌های شرکت اجاره‌ای چگونه تضمین می‌شود؟",
 answer:
 "داده‌ها با رمزنگاری کامل نگهداری و روزانه بکاپ می‌شوند؛ دسترسی‌ها نقش‌محور است (اپراتور، انباردار، مدیر شعبه و مدیر کل سطح دسترسی جدا دارند) و تاریخچهٔ کامل تغییرات رکوردها برای پیگیری نگه داشته می‌شود.",
 },
 {
 question: "پشتیبانی فارسی چگونه ارائه می‌شود؟",
 answer:
 "پشتیبانی فارسی با تلفن ۰۷۱-۳۲۶۲۲۴۹۳ (۹ صبح تا ۹ شب)، تیکت و چت داخل برنامه ارائه می‌شود؛ در پلن‌های سازمانی پشتیبانی اولویت‌دار و آموزش اختصاصی تیم نیز شامل می‌شود.",
 },
];

// ============ Product (با قیمت واقعی پلن‌ها از lib/plans.ts) ============
import { getEffectivePlans, PLANS } from "@/lib/plans";

/**
 * Product schema با AggregateOffer واقعی — قیمت‌ها از منبع واحد
 * lib/plans.ts خوانده می‌شوند (نه هاردکد) تا با صفحه قیمت‌گذاری همیشه
 * هماهنگ باشند. برای نتیجه‌ی غنی «قیمت» در گوگل.
 *
 * FIX(Hunter3-seo) — قرارداد یکسان قیمت در JSON-LD (مشترک با SoftwareApplication):
 * پایه = سالانه؛ ارقام = priceToman (تومان)؛ کد ارز = "IRR" (قرارداد بازار ایران).
 * ماهانه = سالانه ÷ ۱۰ → ۱٫۹م تا ۱۴٫۹م تومان؛ معادل ریالی (ISO دقیق) = ×۱۰.
 */
export async function generateProductSchema(siteUrl: string = SITE_URL) {
 // FIX(9-a): قیمت‌های مؤثر (ویرایش‌شدهٔ سوپرادمین) — نه مقادیر استاتیک
 const effectivePlans = (await getEffectivePlans()).filter((p) => !p.hidden);
 const offers = effectivePlans.map((p) => ({
 "@type": "Offer",
 name: `پلن ${p.name}`,
 description: p.description,
 // FIX(v3-audit#4): IRR = ریال → تبدیل تومان به ریال (×۱۰)
 price: String(p.priceToman * 10),
 priceCurrency: "IRR",
 availability: "https://schema.org/InStock",
 url: `${siteUrl}/pricing`,
 category: "CommercialSoftware",
 }));

 return {
 "@context": "https://schema.org",
 "@type": "Product",
 "@id": `${siteUrl}/#product`,
 name: SITE_NAME,
 alternateName: "نرم‌افزار اجاره تجهیزات رنتال", // REBRAND(رنتال)
 description: SITE_DESCRIPTION,
 image: [`${siteUrl}/og-image.png`],
 brand: {
 "@type": "Brand",
 name: SITE_NAME,
 },
 inLanguage: "fa-IR",
 // نکته سئو: aggregateRating فقط از نظرات واقعی (در StructuredData تزریق
 // می‌شود) — اینجا عمداً نیست تا امتیاز تکراری/ساختگی ریسک جریمه ندهد.
 offers: {
 "@type": "AggregateOffer",
 // FIX(v3-audit#4): تبدیل تومان→ریال (×۱۰) برای سازگاری با IRR
 lowPrice: String(Math.min(...effectivePlans.map((p) => p.priceToman)) * 10),
 highPrice: String(Math.max(...effectivePlans.map((p) => p.priceToman)) * 10),
 priceCurrency: "IRR",
 offerCount: String(effectivePlans.length),
 offers,
 },
 };
}

// ============ Speakable (جستجوی صوتی فارسی) ============
/**
 * Speakable — مشخص می‌کند کدام بخش صفحه برای دستیار‌های صوتی/گوگل
 * خلاصه خواندنی است. برای برندهای فارسی‌زبان سیگنال مثبت است.
 */
export function generateSpeakableSchema(url: string = SITE_URL) {
 // FIX(5-c/SEO-AUDIT): ریشهٔ سایت از خود URL استخراج می‌شود تا isPartOf (#site)
 // همیشه هم‌دامنهٔ صفحه باشد — نه دامنهٔ پیش‌فرض ماژول.
 let siteRoot = SITE_URL;
 try {
 siteRoot = new URL(url).origin;
 } catch {
 // URL نامعتبر بود — پیش‌فرض ماژول
 }
 return {
 "@context": "https://schema.org",
 "@type": "WebPage",
 "@id": `${url}#webpage`,
 url,
 name: SITE_TITLE,
 speakable: {
 "@type": "SpeakableSpecification",
 cssSelector: ["h1", ".speakable-summary"],
 },
 inLanguage: "fa-IR",
 isPartOf: { "@id": `${siteRoot}/#site` },
 };
}
