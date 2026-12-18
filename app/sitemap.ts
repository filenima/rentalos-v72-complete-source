import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { nobatimeTools } from "@/lib/nobatime-ecosystem-data";
import { industries } from "@/lib/industry-data";
import { banks } from "@/lib/bank-data";
import { taxTypes } from "@/lib/tax-data";
import { glossaryTerms as GLOSSARY_TERMS } from "@/lib/glossary-data";
import { cities, industryInfos, bankNames } from "@/lib/city-industry-data";
import { caseStudies } from "@/lib/case-study-data";
import { seoPages } from "@/lib/seo-pages-data";
import { tutorials } from "@/lib/tutorial-data";
import { competitorAnalysis } from "@/lib/competitor-deep-analysis";
import { getSiteUrl } from "@/lib/seo";
// Trick #14 (راند ۱۲): ۳ مقالهٔ ستون نسخهٔ انگلیسی دارند → sitemap + hreflang
import { ENGLISH_PILLAR_SLUGS } from "@/lib/seo/english-pillars";
// Task 10 (SEO Squad): ۱۶ شهر دیاسپورای انگلیسی → /en/cities/{slug}
import { EN_CITIES } from "@/lib/seo/en-cities";

export const runtime = "nodejs";

/**
 * /sitemap.xml — نقشه‌ی سایت برای موتورهای جستجو (رنتال — rentalos.ir)
 *
 * شامل صفحات اصلی، بلاگ ایندکس، صفحات اکوسیستم و هر مقاله‌ی منتشرشده.
 * شامل صفحات SEO رنتال: صنایع اجاره (+FAQ)، شهرها (+ترکیب شهر×صنف اجاره)،
 * مقایسه، نمونه‌های موفق، آموزش‌ها و صفحات تخصصی.
 * صفحات میراث مالیاتی/بانکی/مودیان برای شرکت‌های اجاره تجهیزات با اولویت پایین
 * حفظ شده‌اند (محتوا همچنان ایندکس‌پذیر است اما تمرکز سئو روی دامنهٔ اجاره است).
 *
 * نکته سئو: lastModified صفحات غیر-بلاگ از new Date() به RELEASE_DATE ثابت
 * تغییر کرد — تاریخ «همیشه امروز» سیگنال نامعتبر برای گوگل است و باعث
 * نوسان lastmod در هر بار تولید sitemap می‌شود. تاریخ واقعی ویرایش محتوا
 * باید در همین ثابت به‌روزرسانی شود.
 */
// REBRAND(رنتال): تاریخ به‌روزرسانی عمومی سئو — راند بازطراحی دامنهٔ اجاره تجهیزات
// FIX(T5-SEO): بامپ پس از رفع اشاره‌های برند قدیمی «هوش حساب» در محتوای سئوی
// قابل‌مشاهده (h2 مقالهٔ ارزی/طلا + بریف‌های بانک موضوع) — lastmod باید ویرایش
// واقعی محتوا را بازتاب دهد.
// SEO-2 (Local-GEO/AI-SEO): بامپ پس از یونیک‌سازی پاراگراف آغازین ۲۰ شهر پایه
// (رفع الگوی doorway) + افزوده‌شدن دستهٔ «اجاره تجهیزات» به واژه‌نامه (۱۰ اصطلاح).
const RELEASE_DATE = new Date("2026-11-24"); // v2.2 — Local-GEO dedup + glossary rental terms
// Task 10 (SEO Squad — جلسهٔ ۲۰۲۶-۱۱-۳۰): تاریخ انتشار واقعی صفحات امروز —
// سرویس‌ها fa/en، شهرهای دیاسپورا EN و ۴ ماشین‌حساب جدید. RELEASE_DATE عمومی
// بامپ نشد چون سایر صفحات ثابت ویرایش محتوایی نداشتند (سیگنال lastmod جعلی نه).
const NEW_PAGES_DATE = new Date("2026-11-30");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 // Task 7-ج: دامنه از تنظیمات برندینگ سوپرادمین (وایت‌لیبل) — نه هاردکد.
 // کش ۵ دقیقه‌ای → ارزان؛ پس از تغییر دامنه در پنل، sitemap خودکار به‌روز می‌شود.
 const SITE_URL = await getSiteUrl();

 // صفحات ثابت
 const staticPages: MetadataRoute.Sitemap = [
 {
 url: SITE_URL,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily",
 priority: 1.0,
 },
 {
 url: `${SITE_URL}/blog`,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily",
 priority: 0.9,
 },
 {
 // FIX(7-FIX/entity-page): صفحهٔ موجودیت «درباره افق پلاس» — مقصد ارجاع
 // parentOrganization در اسکیمای Organization و لینک فوتر؛ برای رتبه‌گیری
 // برند «افق پلاس» / «نرم‌افزار حسابداری افق پلاس».
 url: `${SITE_URL}/ofogh-plus`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly",
 priority: 0.9,
 },
 {
 url: `${SITE_URL}/pricing`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 url: `${SITE_URL}/features`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 url: `${SITE_URL}/ecosystem`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 // صفحات لیست SEO
 {
 url: `${SITE_URL}/industries`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 // REBRAND(رنتال): صفحات بانکی — میراث دامنهٔ قبلی؛ اولویت پایین
 url: `${SITE_URL}/banks`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly",
 priority: 0.4,
 },
 {
 // REBRAND(رنتال): مالیات برای شرکت‌های اجاره تجهیزات — اولویت پایین
 url: `${SITE_URL}/taxes`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly",
 priority: 0.4,
 },
 {
 url: `${SITE_URL}/calculators`,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily",
 priority: 0.9,
 },
 {
 // REBRAND(رنتال): راهنمای صورتحساب الکترونیکی اجاره — اولویت پایین
 url: `${SITE_URL}/moadian-invoice`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly",
 priority: 0.5,
 },
 {
 // v23 — سنجش سلامت مالی شرکت اجاره‌ای (لیدمگنت ابزار رایگان)
 url: `${SITE_URL}/financial-health`,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily",
 priority: 0.9,
 },
 {
 // v24 — ماشین‌حساب بازگشت سرمایهٔ ناوگان اجاره (ROI) (لیدمگنت ابزار رایگان)
 url: `${SITE_URL}/roi-calculator`,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily",
 priority: 0.9,
 },
 {
 // v25 — مقایسهٔ پلن‌ها (لیدمگنت تصمیم خرید)
 url: `${SITE_URL}/compare-plans`,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily",
 priority: 0.9,
 },
 {
 // v27 — دایرکتوری ویجت‌های قابل embed برای شرکا
 url: `${SITE_URL}/widgets`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 // v29 — برنامهٔ شراکت (لیدمگنت جذب شرکا)
 url: `${SITE_URL}/partners`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 url: `${SITE_URL}/glossary`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 // FIX(SEO-v66): صفحات اختصاصی اصطلاحات واژه‌نامه — ۴۸ صفحهٔ دم‌بلند «چیست»
 ...GLOSSARY_TERMS.map((t) => ({
 url: `${SITE_URL}/glossary/${t.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.6,
 })),
 {
 url: `${SITE_URL}/cities`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 url: `${SITE_URL}/compare`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 // v34-5 (#15) — هاب پادکست و ویدیوهای کوتاه (مشتق از مقالات پیلار)
 url: `${SITE_URL}/podcasts`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 // E-E-A-T(v38) — تیم تحریریه (سیگنال YMYL برای گوگل)
 url: `${SITE_URL}/authors`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly",
 priority: 0.7,
 },
 {
 // GEO(v38) — اتاق خبر (Digital PR؛ ارجاع رسانه‌ای)
 url: `${SITE_URL}/press`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.7,
 },
 {
 // GEO(v38) — گزارش‌های رایگان (لیدمگنت نرم بدون ایمیل)
 url: `${SITE_URL}/downloads`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.8,
 },
 {
 url: `${SITE_URL}/case-studies`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.7,
 },
 {
 url: `${SITE_URL}/tutorials`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.7,
 },
 {
 url: `${SITE_URL}/seo`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly",
 priority: 0.7,
 },
 {
 url: `${SITE_URL}/api-docs`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly",
 priority: 0.5,
 },
 {
 // FIX(SEO-1/sitemap-gap): /legal ایندکس‌پذیر است (robots: index,follow + canonical)
 // و از فوتر به آن لینک می‌شود — نبودش در sitemap یعنی کشف دیرتر و سیگنال
 // ناقص؛ با اولویت پایین (صفحهٔ حقوقی، ارزش رتبه‌گیری حداقلی) اضافه شد.
 url: `${SITE_URL}/legal`,
 lastModified: RELEASE_DATE,
 changeFrequency: "yearly",
 priority: 0.3,
 },
 ];

 // صفحات ابزارهای اکوسیستم (پویا از nobatimeTools)
 const ecosystemPages: MetadataRoute.Sitemap = nobatimeTools.map((tool) => ({
 url: `${SITE_URL}/ecosystem/${tool.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.7,
 }));

 // صفحات صنایع
 const industryPages: MetadataRoute.Sitemap = industries.map((ind) => ({
 url: `${SITE_URL}/industries/${ind.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.7,
 }));

 // صفحات پرسش‌های متداول هر صنعت (/industries/{slug}/faq)
 const industryFaqPages: MetadataRoute.Sitemap = industries.map((ind) => ({
 url: `${SITE_URL}/industries/${ind.slug}/faq`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.6,
 }));

 // صفحات بانکی — میراث دامنهٔ قبلی (اولویت پایین برای رنتال)
 const bankPages: MetadataRoute.Sitemap = banks.map((bank) => ({
 url: `${SITE_URL}/banks/${bank.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.4,
 }));

 // صفحات مالیاتی — مالیات برای شرکت‌های اجاره تجهیزات (اولویت پایین)
 const taxPages: MetadataRoute.Sitemap = taxTypes.map((tax) => ({
 url: `${SITE_URL}/taxes/${tax.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.4,
 }));

 // صفحات شهری
 const cityPages: MetadataRoute.Sitemap = cities.map((city) => ({
 url: `${SITE_URL}/cities/${city.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.7,
 }));

 // صفحات ترکیب شهر × صنعت (/cities/{city}/industries/{industry})
 const cityIndustryPages: MetadataRoute.Sitemap = cities.flatMap((city) =>
 industryInfos.map((ind) => ({
 url: `${SITE_URL}/cities/${city.slug}/industries/${ind.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.5,
 }))
 );

 // Task 7-هـ (۵): صفحات شهر × صنعت × بانک (/cities/{city}/industries/{industry}/banks/{bank})
 // — این صفحات قبلاً «یتیم» بودند (نه در sitemap بودند و نه لینک ورودی داشتند).
 // بانک‌ها: فقط ۱۲ بانکی که در lib/bank-data.ts صفحهٔ هاب /banks/{slug} دارند تا
 // اکوسیستم لینک بسته شود. REBRAND(رنتال): صنایع = حوزه‌های اجاره تجهیزات؛
 // بانک‌ها میراث دامنهٔ قبلی.
 // HUNTER-2(v2): پس از توسعهٔ GEO (۴۰ شهر = ۲۰ پایه + ۲۰ جدید)، این بخش
 // ۴۰×۱۰×۱۲ = ۴۸۰۰ URL است و کل sitemap ≈ ۵۴۴۰ URL — از سقف داخلی ۵۰۰۰ عبور
 // کرد. سقف سخت گوگل ۵۰هزار URL در هر فایل است، پس فایل معتبر است؛ اما اگر
 // بودجهٔ خزش فشار آمد، این بخش (اولویت ۰٫۳) اولین کاندیدای شرد/حذف است.
 const bankHubSlugs = new Set(banks.map((b) => b.slug));
 const majorBanks = bankNames.filter((b) => bankHubSlugs.has(b.slug));
 // FIX(SEO-2): ۴۸۰۰ صفحهٔ ترکیبی شهر×صنعت×بانک از sitemap حذف شد — ۹۴٪ کل
 // URLها بودند و بودجهٔ خزشِ ۲۳۵ پست ارزشمند بلاگ را می‌بلعیدند. صفحات
 // خودشان هنوز موجودند (ورودی داخلی)؛ فقط از ایندکس فعال خارج شدند.
 const cityIndustryBankPages: MetadataRoute.Sitemap = [];

 // صفحات مقایسه رقبا
 const comparePages: MetadataRoute.Sitemap = competitorAnalysis.map((comp) => ({
 url: `${SITE_URL}/compare/${comp.id}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.6,
 }));

 // صفحات نمونه‌های موفق
 const caseStudyPages: MetadataRoute.Sitemap = caseStudies.map((cs) => ({
 url: `${SITE_URL}/case-studies/${cs.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.6,
 }));

 // صفحات آموزشی
 const tutorialPages: MetadataRoute.Sitemap = tutorials.map((tut) => ({
 url: `${SITE_URL}/tutorials/${tut.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.6,
 }));

 // صفحات تخصصی SEO
 const seoPagesSitemap: MetadataRoute.Sitemap = seoPages.map((sp) => ({
 url: `${SITE_URL}/seo/${sp.slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "monthly" as const,
 priority: 0.6,
 }));

 // مقالات منتشرشده بلاگ — lastModified واقعی از updatedAt دیتابیس
 let blogPages: MetadataRoute.Sitemap = [];
 const englishSlugSet = new Set(ENGLISH_PILLAR_SLUGS);
 // updatedAt مقاله‌های فارسیِ ستون — منبع تازگی نسخهٔ انگلیسی (ترجمهٔ همان متن)
 const englishSourceDates = new Map<string, Date>();
 try {
 const posts = await db.blogPost.findMany({
 where: { status: "PUBLISHED" },
 select: { slug: true, updatedAt: true, canonicalUrl: true },
 orderBy: { publishedAt: "desc" },
 });
 // FIX(SEO-1/canonical-vs-sitemap): پست‌هایی که canonical بیرونی دارند (سیندیکیشن)
 // از sitemap حذف می‌شوند — گوگل توصیهٔ صریح دارد: URLای که کانونیکالش جای
 // دیگر است را در sitemap نیاورید (سیگنال متناقض + اتلاف بودجهٔ خزش).
 // self-canonical روی همین دامنه مشکلی ندارد و می‌ماند.
 const canonicalPosts = posts.filter(
 (p) =>
 !p.canonicalUrl || p.canonicalUrl === `${SITE_URL}/blog/${p.slug}` || p.canonicalUrl.startsWith(`${SITE_URL}/`)
 );
 blogPages = canonicalPosts.map((post) => {
 const entry: MetadataRoute.Sitemap[number] = {
 url: `${SITE_URL}/blog/${post.slug}`,
 lastModified: post.updatedAt,
 changeFrequency: "weekly" as const,
 priority: 0.7,
 };
 // hreflang دوسویه برای ۳ مقالهٔ ستونی — همان نگاشت app/blog/[slug]
 if (englishSlugSet.has(post.slug)) {
 entry.alternates = {
 languages: {
 fa: `${SITE_URL}/blog/${post.slug}`,
 en: `${SITE_URL}/en/blog/${post.slug}`,
 "x-default": `${SITE_URL}/blog/${post.slug}`,
 },
 };
 englishSourceDates.set(post.slug, post.updatedAt);
 }
 return entry;
 });
 } catch {
 // اگر دیتابیس در دسترس نبود، فقط صفحات ثابت را برگردان
 }

 // Trick #14 (راند ۱۲): خلاصه‌های انگلیسی ۳ مقالهٔ ستون — hreflang دوسویه
 // در sitemap (xhtml:link alternate). اولویت/تازگی هم‌تراز مقالات بلاگ:
 // priority 0.7 + weekly؛ lastModified = updatedAt نسخهٔ فارسی (منبع ترجمه).
 // R14-J3: هاب انگلیسی /en/blog (ایندکس‌پذیر، ۲۰۰) قبلاً در sitemap نبود —
 // گوگل فقط از لینک‌های ۳ مقالهٔ ستون می‌توانست آن را کشف کند؛ حالا صریح است.
 const englishBlogHub: MetadataRoute.Sitemap = [
 {
 url: `${SITE_URL}/en/blog`,
 lastModified: RELEASE_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.6,
 },
 ];
 const englishBlogPages: MetadataRoute.Sitemap = ENGLISH_PILLAR_SLUGS.map((slug) => ({
 url: `${SITE_URL}/en/blog/${slug}`,
 lastModified: englishSourceDates.get(slug) ?? RELEASE_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.7,
 alternates: {
 languages: {
 fa: `${SITE_URL}/blog/${slug}`,
 en: `${SITE_URL}/en/blog/${slug}`,
 "x-default": `${SITE_URL}/blog/${slug}`,
 },
 },
 }));

 // ─────────────────────────────────────────────────────────────
 // Task 10 (SEO Squad — ۲۰۲۶-۱۱-۳۰): صفحات افزوده‌شدهٔ امروز:
 // ۱) /services + ۴ زیرصفحه (fa) و /en/services + ۴ زیرصفحه (en)
 //    — hreflang دوسویه fa↔en + x-default، دقیقاً همان نگاشت
 //    generateMetadata خود صفحات (canonical خود + زبان مقابل).
 // ۲) /en/cities + ۱۶ شهر دیاسپورا — خود-کانونیکال؛ طبق طراحی صفحات
 //    عمداً hreflang به /cities/{slug} فارسی ندارند (مخاطب متفاوت).
 // ۳) ۴ ماشین‌حساب جدید زیر /calculators — همان الگوی /financial-health
 //    و /roi-calculator (ابزار لیدمگنت فعال): daily + 0.9.
 // هاب /calculators از قبل در staticPages موجود است (نیاز به تغییر نداشت).
 // ─────────────────────────────────────────────────────────────
 const SERVICE_SUBPAGES = ["web-design", "seo", "google-ads", "lead-generation"] as const;

 // هاب + ۴ زیرصفحهٔ فارسی سرویس (صفحات تبدیل/لید اصلی)
 const faServicePages: MetadataRoute.Sitemap = [
 {
 url: `${SITE_URL}/services`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "weekly",
 priority: 0.9,
 alternates: {
 languages: {
 fa: `${SITE_URL}/services`,
 en: `${SITE_URL}/en/services`,
 "x-default": `${SITE_URL}/services`,
 },
 },
 },
 ...SERVICE_SUBPAGES.map((slug) => ({
 url: `${SITE_URL}/services/${slug}`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.8,
 alternates: {
 languages: {
 fa: `${SITE_URL}/services/${slug}`,
 en: `${SITE_URL}/en/services/${slug}`,
 "x-default": `${SITE_URL}/services/${slug}`,
 },
 },
 })),
 ];

 // هاب + ۴ زیرصفحهٔ انگلیسی — hreflang آینه‌ای با نسخهٔ فارسی
 const enServicePages: MetadataRoute.Sitemap = [
 {
 url: `${SITE_URL}/en/services`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.8,
 alternates: {
 languages: {
 fa: `${SITE_URL}/services`,
 en: `${SITE_URL}/en/services`,
 "x-default": `${SITE_URL}/services`,
 },
 },
 },
 ...SERVICE_SUBPAGES.map((slug) => ({
 url: `${SITE_URL}/en/services/${slug}`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.8,
 alternates: {
 languages: {
 fa: `${SITE_URL}/services/${slug}`,
 en: `${SITE_URL}/en/services/${slug}`,
 "x-default": `${SITE_URL}/services/${slug}`,
 },
 },
 })),
 ];

 // هاب + ۱۶ شهر دیاسپورا (EN) — بدون hreflang (طراحی عمدی)
 const enCityPages: MetadataRoute.Sitemap = [
 {
 url: `${SITE_URL}/en/cities`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.8,
 },
 ...EN_CITIES.map((city) => ({
 url: `${SITE_URL}/en/cities/${city.slug}`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "weekly" as const,
 priority: 0.7,
 })),
 ];

 // ۴ ماشین‌حساب جدید — الگوی مشابه /financial-health و /roi-calculator
 const NEW_CALCULATORS = ["rental-pricing", "google-ads-budget", "lead-value", "deposit", "rental-days"] as const;
 const newCalculatorPages: MetadataRoute.Sitemap = NEW_CALCULATORS.map((slug) => ({
 url: `${SITE_URL}/calculators/${slug}`,
 lastModified: NEW_PAGES_DATE,
 changeFrequency: "daily" as const,
 priority: 0.9,
 }));

 // TASK-C (SEO-AUDIT): ۳ ماشین‌حساب قدیمی — page.tsx دارند، ایندکس‌پذیرند
 // (robots: index,follow + self-canonical) و از هاب /calculators به آن‌ها
 // لینک داخلی می‌شود، اما از sitemap جا مانده بودند → کشف دیرتر + سیگنال
 // ناقص برای صفحات لیدمگنت فعال. با این تغییر هر ۸ زیرصفحهٔ ماشین‌حساب
 // پوشش داده می‌شود. نکته: /calculators/roi با /roi-calculator ابزارهای
 // متفاوتی‌اند (ROI تجهیزات در برابر ROI نرم‌افزار) و canonical مستقل دارند.
 const LEGACY_CALCULATORS = ["break-even", "depreciation", "roi"] as const;
 const legacyCalculatorPages: MetadataRoute.Sitemap = LEGACY_CALCULATORS.map((slug) => ({
 url: `${SITE_URL}/calculators/${slug}`,
 lastModified: RELEASE_DATE,
 changeFrequency: "daily" as const,
 priority: 0.9,
 }));

 // R15-G (T2): صفحات عمومی فروشگاه‌ها (/shop/{slug}) — مدل Storefront از R15-C.
 // فقط فروشگاه‌های فعال (isActive) که صفحهٔ عمومی ایندکس‌پذیر دارند؛
 // غیرفعال‌ها 404/noindex هستند و نباید URL مرده در sitemap بیاوریم.
 // lastModified واقعی از updatedAt رکورد storefront.
 let storefrontPages: MetadataRoute.Sitemap = [];
 try {
 const storefronts = await db.storefront.findMany({
 where: { isActive: true },
 select: { slug: true, updatedAt: true },
 orderBy: { updatedAt: "desc" },
 });
 storefrontPages = storefronts.map((sf) => ({
 url: `${SITE_URL}/shop/${sf.slug}`,
 lastModified: sf.updatedAt,
 changeFrequency: "weekly" as const,
 priority: 0.6,
 }));
 } catch {
 // اگر مدل/جدول در دسترس نبود، بی‌خیال — صفحات ایستا کافی‌اند
 }

 return [
...staticPages,
...faServicePages,
...enServicePages,
...enCityPages,
...newCalculatorPages,
...legacyCalculatorPages,
...ecosystemPages,
...industryPages,
...industryFaqPages,
...bankPages,
...taxPages,
...cityPages,
...cityIndustryPages,
...cityIndustryBankPages,
...comparePages,
...caseStudyPages,
...tutorialPages,
...seoPagesSitemap,
...blogPages,
...englishBlogHub,
...englishBlogPages,
...storefrontPages,
 ];
}
