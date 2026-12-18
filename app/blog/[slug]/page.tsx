import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
 ArrowRight,
 Clock,
 Calendar,
 BookOpen,
 Calculator,
 Receipt,
 Users,
 GraduationCap,
 Newspaper,
 FileCheck,
 Boxes,
 Truck,
 Scale,
 Banknote,
 Megaphone,
 GitCompare,
 ChevronLeft,
 Sparkles,
 Tag,
 HeartPulse,
 MapPin,
 List,
 ChevronDown,
 UserRound,
 type LucideIcon,
} from "lucide-react";
import { db } from "@/lib/db";
import { toPersianDigits } from "@/lib/persian";
import {
 generateArticleSchema,
 generateBreadcrumbSchema,
 generateFaqSchema,
 generateVideoObjectSchema,
 getSiteUrl,
 extractHeadingsWithIds,
 type FaqItem,
} from "@/lib/seo";
// E-E-A-T(v38): نویسندهٔ واقعی از تیم تحریریه
import { getEditorialTeamWithMaps } from "@/lib/editorial-team";
// GEO(v38): ویدیوی مقالات ستون — URL واقعی از تنظیمات (pillar_videos)
import { SocialShare } from "@/components/blog/social-share";
import { Badge } from "@/components/ui/badge";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
// Trick #14 (راند ۱۲): hreflang دوسویه — ۳ مقالهٔ ستون خلاصهٔ انگلیسی دارند
import { isEnglishMappedSlug } from "@/lib/seo/english-pillars";
import { TableOfContents } from "@/components/blog/table-of-contents";
// v60: جدول‌های محتوا در پوشش اسکرول افقی موبایل
import { wrapHtmlTables } from "@/lib/html-table-wrap";
// v35.6 (بخش ۴ سند پیشنهادها): امتیازدهی مقاله
import { ArticleRating } from "@/components/blog/article-rating";
// v35.6 (نقشهٔ راه ۳-۳): نوار پیشرفت مطالعه + ذخیره برای بعد
// SPEED(3-b): ویجت + framer-motion از باندل اولیه خارج شد — بعد از idle لود می‌شود
import { LazyArticleReadingTools } from "@/components/blog/lazy-blog-widgets";

export const runtime = "nodejs";

// نگاشت دسته‌بندی‌ها به برچسب و آیکون فارسی
const CATEGORY_META: Record<
 string,
 { label: string; icon: LucideIcon }
> = {
 ACCOUNTING: { label: "حسابداری", icon: Calculator },
 TAX: { label: "مالیات", icon: Receipt },
 PAYROLL: { label: "حقوق و دستمزد", icon: Users },
 TUTORIAL: { label: "آموزش", icon: GraduationCap },
 EDUCATION: { label: "آموزش", icon: GraduationCap },
 NEWS: { label: "اخبار", icon: Newspaper },
 MODIAN: { label: "سامانه مودیان", icon: FileCheck },
 // FIX(HUNTER-10): دستهٔ فارسی «مدیریت اجاره» (۳۵ مقالهٔ منتشرشده — بزرگ‌ترین
 // دسته) در نگاشت این صفحه نبود → بج/مسیر/برچسب‌ها با fallback «مقاله» رندر
 // می‌شدند و articleSection اسکیمای Article هم «مقاله» بود. هم‌تراز با نگاشت
 // صفحهٔ فهرست بلاگ (app/blog/page.tsx) شد.
 "مدیریت اجاره": { label: "مدیریت اجاره", icon: Boxes },
 // FIX(3-a — JOB 3): سایر دسته‌های اجاره‌ای فارسی — هم‌تراز با فهرست بلاگ
 "اجاره تجهیزات": { label: "اجاره تجهیزات", icon: Truck },
 "قرارداد و حقوق": { label: "قرارداد و حقوق", icon: Scale },
 "مالی و مالیات": { label: "مالی و مالیات", icon: Banknote },
 "بازاریابی و رشد": { label: "بازاریابی و رشد", icon: Megaphone },
 "آموزش": { label: "آموزش", icon: GraduationCap },
 COMPARISON: { label: "مقایسه", icon: GitCompare },
};

interface BlogPostRow {
 id: string;
 slug: string;
 title: string;
 excerpt: string | null;
 content: string;
 coverImage: string | null;
 category: string;
 tags: string | null;
 status: string;
 publishedAt: Date | null;
 scheduledPublishAt?: Date | null; // FIX(v2): صفحهٔ «به‌زودی» تاریخ انتشار برنامه‌ریزی‌شده را می‌خواند
 readingTime: number;
 metaTitle: string | null;
 metaDescription: string | null;
 focusKeyword: string | null;
 ogImage: string | null;
 canonicalUrl: string | null;
 authorId: string | null;
 createdAt: Date;
 updatedAt: Date;
}

// ساخت URL تصویر OG داینامیک برای مقالات
function buildOgImageUrl(post: BlogPostRow): string {
 const params = new URLSearchParams({
 title: post.title,
 type: "blog",
 });
 if (post.excerpt) params.set("description", post.excerpt);
 const catMeta = CATEGORY_META[post.category];
 if (catMeta) params.set("category", catMeta.label);
 if (post.publishedAt) {
 try {
 params.set(
 "date",
 new Intl.DateTimeFormat("fa-IR", {
 year: "numeric",
 month: "long",
 day: "numeric",
 }).format(post.publishedAt)
 );
 } catch {
 // ignore
 }
 }
 return `/api/og?${params.toString()}`;
}

// R14-K1 (سئو): انتخاب تصویر OG امن برای شبکه‌های اجتماعی — فرمت‌های AVIF/SVG
// توسط فیسبوک/واتس‌اپ/لینکدین رندر نمی‌شوند؛ اگر coverImage چنین فرمتی داشت،
// تصویر داینامیک PNG از /api/og جایگزین می‌شود (گوگلِ اسکیما همان coverImage را می‌گیرد).
function resolveSocialOgImage(post: BlogPostRow): string {
 if (post.ogImage && !/\.(avif|svg)(\?|$)/i.test(post.ogImage)) return post.ogImage;
 if (post.coverImage && !/\.(avif|svg)(\?|$)/i.test(post.coverImage)) return post.coverImage;
 return buildOgImageUrl(post);
}

// FIX(v37 — draft-aware blog): پیش‌نویس‌ها دیگر hard-404 نمی‌شوند.
// با ۲۰۰ مقالهٔ زمان‌بندی‌شده + لینک‌های داخلی بین مقاله‌ها، 404 یعنی صدها
// لینک شکسته و موج خطای Search Console. الگوی درست سئو برای محتوای زمان‌بندی‌شده:
//   HTTP 200 + robots:noindex,follow + صفحهٔ «به‌زودی» با مقاله‌های مرتبط
//   → اعتبار لینک حفظ می‌شود، URL قبلاً ایندکس‌شده به‌نرمی از ایندکس خارج می‌شود
//   و با انتشار خودکار، دوباره سریع ایندکس می‌شود.
async function getPost(slug: string): Promise<BlogPostRow | null> {
 const post = await db.blogPost.findUnique({ where: { slug } });
 if (!post || post.status === "ARCHIVED") return null;
 return post as unknown as BlogPostRow;
}

async function getRelatedPosts(
 slug: string,
 category: string,
 limit = 3
): Promise<BlogPostRow[]> {
 const related = await db.blogPost.findMany({
 where: {
 status: "PUBLISHED",
 slug: { not: slug },
 category,
 },
 orderBy: { publishedAt: "desc" },
 take: limit,
 });
 // اگر مقالات مرتبط کافی نبود، از سایر دسته‌ها پر می‌کنیم
 if (related.length < limit) {
 const filler = await db.blogPost.findMany({
 where: {
 status: "PUBLISHED",
 slug: { not: slug, notIn: related.map((r) => r.slug) },
 },
 orderBy: { publishedAt: "desc" },
 take: limit - related.length,
 });
 return [...related,...filler] as unknown as BlogPostRow[];
 }
 return related as unknown as BlogPostRow[];
}

// S1-SEO: سقف طول عنوان متا (SERP) — عنوان بالای ~۶۰ کاراکتر در نتایج گوگل
// بریده می‌شود؛ با «…» کوتاه می‌شود تا برچسب کانال کامل بماند. (قالب layout یک‌بار
// « | برند» اضافه می‌کند؛ این سقف روی عنوان خود صفحه اعمال می‌شود.)
function capMetaTitle(raw: string, max = 60): string {
 const title = (raw ?? "").trim();
 if (title.length <= max) return title;
 return `${title.slice(0, max - 1).trimEnd()}…`;
}

// S1-SEO: مسیرهای پیشنهادی کوری‌شده برای جعبهٔ «مسیرهای پیشنهادی» در هر مقاله —
// mesh لینک داخلی به صفحات تجاری/ابزاری (همه follow). مسیرها واقعی و ۲۰۰ هستند.
// v60: آیکون اختصاصی هر مسیر برای کارت‌های جدید.
const SUGGESTED_ROUTES: ReadonlyArray<{
 href: string;
 label: string;
 icon: LucideIcon;
}> = [
 { href: "/pricing", label: "تعرفه‌ها و پلن‌های رنتال", icon: Tag },
 { href: "/roi-calculator", label: "ماشین‌حساب بازگشت سرمایه (ROI) ناوگان اجاره", icon: Calculator },
 { href: "/financial-health", label: "سنجش سلامت مالی شرکت اجاره‌ای", icon: HeartPulse },
 { href: "/cities", label: "راهنمای اجاره تجهیزات در شهرها", icon: MapPin },
];

// ============ متادیتای پویا برای SEO ============
export async function generateMetadata({
 params,
}: {
 params: Promise<{ slug: string }>;
}): Promise<Metadata> {
 const { slug } = await params;
 const [post, brand] = await Promise.all([getPost(slug), getBrandName()]);
 // FIX(v8-seo — soft-404): قبلاً اینجا فقط متادیتای noindex برمی‌گشت و بدنهٔ
 // صفحه notFound() می‌زد؛ اما به‌خاطر app/loading.tsx (پوستهٔ لودر فوراً
 // stream می‌شود و status=200 قفل می‌شود) خروجی همیشه ۲۰۰ بود = soft-404
 // (اتلاف بودجهٔ خزش + صفحات جانکی در ایندکس). حالا notFound() همینجا در
 // generateMetadata صدا زده می‌شود — «قبل از» flush شدن هدرها → HTTP 404 واقعی.
 if (!post) {
 notFound();
 }

 // FIX(v37): پیش‌نویسِ زمان‌بندی‌شده — noindex,follow (صفحهٔ «به‌زودی» با ۲۰۰)
 if (post.status !== "PUBLISHED") {
 const siteUrlD = await getSiteUrl();
 return {
 title: capMetaTitle(interpolateBrand(post.metaTitle || post.title, brand)),
 description: interpolateBrand(
  post.metaDescription || post.excerpt || "این مقاله تخصصی حسابداری به‌زودی در بلاگ منتشر می‌شود.",
  brand
 ),
 alternates: { canonical: `${siteUrlD}/blog/${post.slug}` },
 robots: { index: false, follow: true },
 };
 }

 // نکته سئو: بدون برند — قالب layout یک‌بار «| هوش» اضافه می‌کند
 const title = capMetaTitle(interpolateBrand(post.metaTitle || post.title, brand));
 const description = interpolateBrand(
 post.metaDescription ||
 post.excerpt ||
 "مقاله تخصصی مدیریت اجاره تجهیزات از هوش.",
 brand
 );
 // Task 7-ج: دامنه از تنظیمات برندینگ (وایت‌لیبل) — نه هاردکد
 const siteUrl = await getSiteUrl();
 const url = `${siteUrl}/blog/${post.slug}`;
 // در صورت تنظیم URL کانونیکال، همان canonicalFirst است
 const canonical = post.canonicalUrl || url;
 // Trick #14 (راند ۱۲): hreflang — فقط برای ۳ مقالهٔ ستونی که نسخهٔ انگلیسی
 // دارند (lib/seo/english-pillars) و canonical خارجی ندارند (canonical
 // بیرونی یعنی مرجع محتوا جای دیگر است — hreflang ناسازگار است).
 // fa → همین صفحه، en → /en/blog/<slug>، x-default → نسخهٔ فارسی.
 // دوطرفه است: صفحهٔ انگلیسی همین نگاشت را به فارسی برمی‌گرداند.
 const languages =
 !post.canonicalUrl && isEnglishMappedSlug(post.slug)
 ? {
 fa: url,
 en: `${siteUrl}/en/blog/${post.slug}`,
 "x-default": url,
 }
 : undefined;
 // ترجیح: ogImage coverImage تصویر OG داینامیک از /api/og
 // R14-K1: تصویر سوشال با resolveSocialOgImage (AVIF/SVG → PNG داینامیک)
 const ogImage = resolveSocialOgImage(post);
 const catMeta = CATEGORY_META[post.category] || {
 label: "مقاله",
 icon: BookOpen,
 };

 return {
 title,
 description,
 // FIX(SEO-2): فالبک کلمهٔ کلیدی از «حسابداری» به «اجاره تجهیزات» (دامنهٔ برند جدید)
 keywords: post.focusKeyword
? [post.focusKeyword, "اجاره تجهیزات", "نرم‌افزار اجاره", brand, catMeta.label]
: ["اجاره تجهیزات", "نرم‌افزار اجاره", brand, catMeta.label],
 authors: [{ name: brand }],
 alternates: {
 canonical,
 ...(languages ? { languages } : {}),
 },
 openGraph: {
 title,
 description,
 url,
 siteName: brand,
 images: [
 {
 url: ogImage,
 width: 1200,
 height: 630,
 alt: post.title,
 },
 ],
 locale: "fa_IR",
 type: "article",
 publishedTime: post.publishedAt?.toISOString(),
 modifiedTime: post.updatedAt.toISOString(),
 tags: post.focusKeyword? [post.focusKeyword]: undefined,
 },
 twitter: {
 card: "summary_large_image",
 title,
 description,
 images: [ogImage],
 },
 robots: {
 index: true,
 follow: true,
 googleBot: {
 index: true,
 follow: true,
 "max-image-preview": "large",
 },
 },
 };
}

// FIX(HUNTER-10): سال شمسی جاری (به‌جای عدد هاردکد قدیمی در فوتر)
const JALALI_YEAR = new Intl.DateTimeFormat("fa-IR", {
 year: "numeric",
}).format(new Date());

// تبدیل تاریخ میلادی به شمسی خوانا
function formatJalali(date: Date | null): string {
 if (!date) return "—";
 try {
 return new Intl.DateTimeFormat("fa-IR", {
 year: "numeric",
 month: "long",
 day: "numeric",
 }).format(date);
 } catch {
 return "—";
 }
}

// ============ ساخت JSON-LD با کمک‌توابع lib/seo.ts ============
// E-E-A-T(v38): نویسندهٔ واقعی (Person + sameAs + صفحهٔ /authors)
// GEO(v38): مقالات خبری مالیاتی NewsArticle می‌شوند (تاب اخبار گوگل)
function buildArticleJsonLd(
 post: BlogPostRow,
 brand: string,
 siteUrl: string,
 rating?: { average: number; count: number },
 author?: { name: string; role: string; sameAs: string[] }
) {
 const catMeta = CATEGORY_META[post.category] || { label: "مقاله" };
 const dynamicOg = buildOgImageUrl(post);
 const ogImage = post.ogImage || post.coverImage || dynamicOg;
 const postUrl = `${siteUrl}/blog/${post.slug}`;
 // GEO(v38): تشخیص مقالهٔ خبری — دستهٔ NEWS یا تگ news
 const isNews = post.category === "NEWS" || /(^|,)\s*news\s*(,|$)/i.test(post.tags || "");
 return generateArticleSchema({
 title: interpolateBrand(post.title, brand),
 description: interpolateBrand(
 post.metaDescription || post.excerpt || "مقاله تخصصی مدیریت اجاره تجهیزات از هوش.",
 brand
 ),
 url: postUrl,
 image: ogImage,
 siteUrl,
 datePublished: post.publishedAt?.toISOString() || post.createdAt.toISOString(),
 dateModified: post.updatedAt.toISOString(),
 section: catMeta.label,
 keywords: post.focusKeyword? [post.focusKeyword, catMeta.label]: [catMeta.label],
 canonicalUrl: post.canonicalUrl || postUrl,
 rating,
 schemaType: isNews ? "NewsArticle" : "Article",
 // E-E-A-T(v38): نویسندهٔ Person با صفحهٔ نویسنده و sameAs
 // FIX(3-c/brand-leak): نام/سمت نویسنده از editorial-team ممکن است برند قدیمی
 // «هوش» را داشته باشد — در اسکیما با interpolateBrand به برند فعلی ترجمه می‌شود
 authorType: author ? "Person" : "Organization",
 authorName: interpolateBrand(author?.name || "هوش", brand),
 authorUrl: author ? `${siteUrl}/authors` : siteUrl,
 authorSameAs: author?.sameAs && author.sameAs.length > 0 ? author.sameAs : undefined,
 authorJobTitle: interpolateBrand(author?.role || "", brand) || undefined,
 });
}

// ─── Task 7-هـ (۴): FAQPage اختصاصی از محتوای خود مقاله ───
// قبلاً ۳ سوال ثابتِ generic روی «همهٔ» مقاله‌ها تزریق می‌شد = اسپم سیگنال برای
// گوگل (FAQ یکسان در ۱۳۰ صفحه). حالا بخش «سوالات متداول» خود مقاله پارس می‌شود
// (h2/h3 سوال + متن تا سوال بعدی)؛ اگر مقاله FAQ نداشت، FAQPage اصلاً emit نمی‌شود.

/** حذف تگ‌های HTML + نویسه‌های سازمانی + فشرده‌سازی فاصله‌ها */
function stripHtmlToText(html: string): string {
 return html
 .replace(/<[^>]+>/g, " ")
 .replace(/&nbsp;/gi, " ")
 .replace(/&amp;/gi, "&")
 .replace(/&quot;/gi, '"')
 .replace(/&#39;/g, "'")
 .replace(/&lt;/gi, "<")
 .replace(/&gt;/gi, ">")
 .replace(/\s+/g, " ")
 .trim();
}

interface HeadingPos {
 start: number;
 end: number;
 level: number;
 text: string;
}

const MAX_FAQ_ITEMS = 10;

/** پارس بخش سوالات متداول از HTML محتوای مقاله */
export function parseFaqFromContent(content: string): FaqItem[] {
 // ۱) همهٔ هدینگ‌های h2/h3 به‌ترتیبِ سند
 const headings: HeadingPos[] = [];
 const H_RE = /<(h[23])\b[^>]*>([\s\S]*?)<\/\1>/gi;
 let hm: RegExpExecArray | null;
 while ((hm = H_RE.exec(content)) !== null) {
 headings.push({
 start: hm.index,
 end: hm.index + hm[0].length,
 level: Number(hm[1][1]),
 text: stripHtmlToText(hm[2]),
 });
 }

 // ۲) پیدا کردن هدینگِ شروع بخش سوالات متداول
 const faqIdx = headings.findIndex((h) =>
 /(سوالات|سؤالات|پرسش‌های|پرسشهای)\s*(متداول|پرتکرار)/.test(h.text)
 );
 if (faqIdx === -1) return [];
 const faqHead = headings[faqIdx];

 // ۳) سوال‌ها: هدینگ‌های سطح زیرین بعد از سرصفحهٔ FAQ، تا هدینگِ هم‌سطح بعدی
 const faqHeadings: HeadingPos[] = [];
 for (let i = faqIdx + 1; i < headings.length; i++) {
 if (headings[i].level <= faqHead.level) break;
 faqHeadings.push(headings[i]);
 }

 // ۴) ساخت جفت‌های سوال/پاسخ — پاسخ = محتوای بین این سوال و سوال بعدی
 const faqs: FaqItem[] = [];
 for (const q of faqHeadings.slice(0, MAX_FAQ_ITEMS)) {
 // مرزِ پایان: هدینگِ بعدی (هر سطحی) یا انتهای محتوا
 let nextBoundary = content.length;
 for (const h of headings) {
 if (h.start >= q.end) {
 nextBoundary = h.start;
 break;
 }
 }
 const question = q.text
 .replace(/^\s*(?:سوال|سؤال|پرسش)\s*[:،]?\s*/u, "")
 .trim();
 const answerHtml = content.slice(q.end, nextBoundary);
 const answer = stripHtmlToText(answerHtml)
 .replace(/^\s*پاسخ\s*[:،]?\s*/u, "")
 .trim();
 if (question && answer) {
 faqs.push({ question, answer: answer.slice(0, 1200) });
 }
 }
 return faqs;
}

function buildFaqJsonLd(post: BlogPostRow): object | null {
 const faqs = parseFaqFromContent(post.content);
 if (faqs.length === 0) return null; // بدون بخش FAQ → بدون FAQPage (ضد-اسپم)
 return generateFaqSchema(faqs);
}

function buildBreadcrumbJsonLd(post: BlogPostRow, siteUrl: string) {
 const catMeta = CATEGORY_META[post.category] || { label: "مقاله" };
 return generateBreadcrumbSchema([
 { name: "خانه", url: siteUrl },
 { name: "بلاگ", url: `${siteUrl}/blog` },
 // FIX(HUNTER-10): دستهٔ فارسی «مدیریت اجاره» فاصله و نویسهٔ غیر-ASCII دارد؛
 // بدون کدگذاری، item مسیر یک URL نامعتبر (با فاصلهٔ خام) در JSON-LD می‌شد.
 { name: catMeta.label, url: `${siteUrl}/blog?category=${encodeURIComponent(post.category)}` },
 { name: post.title, url: `${siteUrl}/blog/${post.slug}` },
 ]);
}

export default async function BlogPostPage({
 params,
}: {
 params: Promise<{ slug: string }>;
}) {
 const { slug } = await params;
 const [postRaw, brand, siteUrl] = await Promise.all([
 getPost(slug),
 getBrandName(),
 getSiteUrl(),
 ]);
 if (!postRaw) {
 notFound();
 }
 // ─── FIX(v37): رندر «به‌زودی» برای پیش‌نویس‌های زمان‌بندی‌شده (HTTP 200 + noindex) ───
 if (postRaw.status !== "PUBLISHED") {
 const draftTitle = interpolateBrand(postRaw.metaTitle || postRaw.title, brand);
 const draftExcerpt = postRaw.excerpt
 ? interpolateBrand(postRaw.excerpt, brand)
 : "این مقاله در صف انتشار زمان‌بندی‌شدهٔ بلاگ است و به‌زودی به‌صورت کامل منتشر می‌شود.";
 // مقاله‌های مرتبطِ منتشرشده — تا کاربر بدون لینک شکسته، محتوای مرتبط ببیند
 const relatedDraft = (await getRelatedPosts(postRaw.slug, postRaw.category, 3)).map((rp) => ({
 slug: rp.slug,
 title: interpolateBrand(rp.title, brand),
 excerpt: rp.excerpt ? interpolateBrand(rp.excerpt, brand) : "",
 }));
 // تاریخ انتشار برنامه‌ریزی‌شده (اگر زمان‌بندی شده باشد)
 let scheduledLabel = "";
 if (postRaw.scheduledPublishAt) {
 try {
 scheduledLabel = new Intl.DateTimeFormat("fa-IR", { dateStyle: "full" }).format(
 new Date(postRaw.scheduledPublishAt)
 );
 } catch {
 scheduledLabel = "";
 }
 }
 return (
 <div className="flex min-h-screen flex-col bg-background">
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" prefetch={false}>
 <ArrowRight className="h-4 w-4" /> بلاگ
 </Link>
 <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="h-3.5 w-3.5" /></span>
 <span className="text-sm font-bold">{brand}</span>
 </Link>
 </div>
 </header>
 <main className="flex-1">
 <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
 <div className="mb-8 flex items-center gap-3">
 <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400"><Clock className="h-6 w-6" /></div>
 <Badge variant="secondary" className="text-xs">به‌زودی منتشر می‌شود</Badge>
 </div>
 <h1 className="mb-4 text-2xl font-extrabold leading-relaxed tracking-tight sm:text-3xl">{draftTitle}</h1>
 <p className="mb-6 leading-8 text-muted-foreground">{draftExcerpt}</p>
 <div className="mb-10 rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 p-5 text-sm leading-7 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
 <p>
 این مقاله در صف انتشار زمان‌بندی‌شدهٔ بلاگ {brand} است
 {scheduledLabel ? <> و طبق برنامهٔ انتشار، در <strong>{scheduledLabel}</strong> به‌صورت کامل منتشر می‌شود</> : null}.
 می‌توانید تا آن زمان مقاله‌های منتشرشدهٔ مرتبط زیر را بخوانید.
 </p>
 </div>
 {relatedDraft.length > 0 && (
 <section aria-label="مقاله‌های مرتبط" className="mb-10">
 <h2 className="mb-4 text-lg font-bold">مقاله‌های منتشرشدهٔ مرتبط</h2>
 <div className="grid gap-4 sm:grid-cols-3">
 {relatedDraft.map((rp) => (
 <Link key={rp.slug} href={`/blog/${rp.slug}`} prefetch={false} className="group rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
 <p className="mb-2 line-clamp-3 text-sm font-semibold leading-6 group-hover:text-primary">{rp.title}</p>
 <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">{rp.excerpt}</p>
 </Link>
 ))}
 </div>
 </section>
 )}
 <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
 <p className="mb-3 text-sm font-semibold leading-7">همین حالا {brand} را ۷ روز رایگان امتحان کنید — بدون نیاز به کارت بانکی</p>
 <Link href="/pricing" className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-transform hover:scale-[1.02]" prefetch={false}>
 شروع رایگان <ChevronLeft className="h-4 w-4" />
 </Link>
 </div>
 </div>
 </main>
 </div>
 );
 }

 // درون‌یابی برند روی کل مقاله (عنوان/خلاصه/محتوای HTML) — تغییر برند
 // از پنل سوپرادمین بدون بازنویسی دیتابیس، همهٔ مقالات را پوشش می‌دهد
 const post: BlogPostRow = {
 ...postRaw,
 title: interpolateBrand(postRaw.title, brand),
 excerpt: postRaw.excerpt ? interpolateBrand(postRaw.excerpt, brand) : postRaw.excerpt,
 content: interpolateBrand(postRaw.content, brand),
 };
 const relatedRaw = await getRelatedPosts(post.slug, post.category, 3);
 const related = relatedRaw.map((rp) => ({
 ...rp,
 title: interpolateBrand(rp.title, brand),
 excerpt: rp.excerpt ? interpolateBrand(rp.excerpt, brand) : rp.excerpt,
 }));
 // v35.6: میانگین امتیاز مقاله از دیتابیس (SSR — بدون درخواست اضافهٔ کلاینت)
 let ratingAgg: { average: number; count: number } | undefined;
 try {
 const agg = await db.blogArticleRating.aggregate({
 where: { slug: post.slug },
 _avg: { rating: true },
 _count: { _all: true },
 });
 if (agg._count._all > 0) {
 ratingAgg = {
 average: Math.round((agg._avg.rating || 0) * 10) / 10,
 count: agg._count._all,
 };
 }
 } catch {
 // جدول امتیاز در دسترس نیست — ویجت با مقادیر صفر رندر می‌شود
 }
 const catMeta = CATEGORY_META[post.category] || {
 label: "مقاله",
 icon: BookOpen,
 };
 const CategoryIcon = catMeta.icon;

 // استخراج هدینگ‌ها برای TOC و افزودن id به هدینگ‌ها
 const { html: contentWithIds, headings } = extractHeadingsWithIds(post.content);
 const hasToc = headings.length >= 3; // فقط برای مقالاتی که ۳+ هدینگ دارند TOC نمایش بده
 // v60: جدول‌های محتوا در پوشش اسکرول افقی موبایل (بدون تغییر محتوا/سئو)
 const contentHtml = wrapHtmlTables(contentWithIds);

 // E-E-A-T(v38): نویسندهٔ واقعی به اسکیما تزریق می‌شود
 // FIX(7-FIX/eeat): نویسندهٔ «خودِ پست» — BlogPost.authorId که توسط
 // scripts/seed-authors.ts (یا پنل) ست شده، به عضو تیم تحریریه resolve می‌شود؛
 // در نبود authorId، عضو اول تیم (سردبیر) مثل قبل. خروجی در
 // buildArticleJsonLd با authorType: "Person" منتشر می‌شود.
 let leadAuthor: { name: string; role: string; sameAs: string[] } | undefined;
 try {
 const team = await getEditorialTeamWithMaps();
 const assigned = postRaw.authorId ? team.find((m) => m.id === postRaw.authorId) : undefined;
 const chosen = assigned || team[0];
 if (chosen) leadAuthor = { name: chosen.name, role: chosen.role, sameAs: chosen.sameAs };
 } catch {
 // fallback نویسندهٔ سازمانی
 }
 const articleJsonLd = buildArticleJsonLd(post, brand, siteUrl, ratingAgg, leadAuthor);
 const faqJsonLd = buildFaqJsonLd(post);
 const breadcrumbJsonLd = buildBreadcrumbJsonLd(post, siteUrl);
 const postUrl = `${siteUrl}/blog/${post.slug}`;

 // GEO(v38): VideoObject — فقط وقتی URL ویدیوی واقعی برای این مقاله ست شده باشد
 // (SystemSettings کلید pillar_videos: { [slug]: { videoUrl, duration, uploadDate } })
 let videoJsonLd: ReturnType<typeof generateVideoObjectSchema> | null = null;
 try {
 const row = await db.systemSettings.findUnique({ where: { key: "pillar_videos" } });
 const map = row?.value ? (JSON.parse(row.value) as Record<string, { videoUrl?: string; duration?: string; uploadDate?: string }>) : null;
 const video = map?.[post.slug];
 if (video?.videoUrl && /^https?:\/\//.test(video.videoUrl)) {
 videoJsonLd = generateVideoObjectSchema({
 name: interpolateBrand(post.title, brand),
 description: post.metaDescription || post.excerpt || post.title,
 pageUrl: postUrl,
 videoUrl: video.videoUrl,
 thumbnailUrl: post.ogImage || post.coverImage || "/og-image.png",
 siteUrl,
 uploadDate: video.uploadDate || post.publishedAt?.toISOString() || post.createdAt.toISOString(),
 duration: video.duration,
 });
 }
 } catch {
 // بدون ویدیو — اسکیما emit نمی‌شود (سئوی صادقانه)
 }

 return (
 <div className="flex min-h-screen flex-col bg-background">
 {/* Header */}
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link
 href="/blog"
 className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
 prefetch={false}
 >
 <ArrowRight className="h-4 w-4" />
 بازگشت به بلاگ
 </Link>
 <Link
 href="/"
 className="inline-flex items-center gap-2"
 prefetch={false}
 >
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
 <Sparkles className="h-3.5 w-3.5" />
 </span>
 <span className="text-sm font-bold">{brand}</span>
 </Link>
 </div>
 </header>

 <main className="flex-1">
 <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
 {/* Breadcrumb */}
 <nav
 aria-label="مسیر"
 className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground"
 >
 <Link
 href="/"
 prefetch={false}
 className="transition-colors hover:text-primary"
 >
 خانه
 </Link>
 <ChevronLeft className="h-3 w-3 text-muted-foreground/50" aria-hidden="true" />
 <Link
 href="/blog"
 prefetch={false}
 className="transition-colors hover:text-primary"
 >
 بلاگ
 </Link>
 <ChevronLeft className="h-3 w-3 text-muted-foreground/50" aria-hidden="true" />
 <span className="font-semibold text-foreground">{catMeta.label}</span>
 </nav>

 {/* Category badge + meta chips — پولیش‌شده */}
 <div className="mb-5 flex flex-wrap items-center gap-2">
 <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25">
 <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
 {catMeta.label}
 </span>
 <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">
 <Calendar className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
 {formatJalali(post.publishedAt)}
 </span>
 <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">
 <Clock className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
 {toPersianDigits(post.readingTime)} دقیقه مطالعه
 </span>
 </div>

 {/* v35.6 (۳-۳): ابزار مطالعه — ذخیره برای بعد (+ نوار پیشرفت و چیپ وضعیت fixed) */}
 <div className="mb-6">
 <LazyArticleReadingTools
 slug={post.slug}
 title={post.title}
 readingMinutes={post.readingTime || 5}
 />
 </div>

 {/* Title */}
 <h1 className="text-balance text-3xl font-extrabold leading-[1.3] tracking-tight text-foreground sm:text-4xl sm:leading-[1.3]">
 {post.title}
 </h1>

 {post.excerpt && (
 <p className="mt-5 border-e-2 border-primary/40 pe-4 text-base font-medium leading-8 text-muted-foreground sm:text-lg sm:leading-9">
 {post.excerpt}
 </p>
 )}

 {/* Cover image placeholder */}
 {!post.coverImage && (
 <div className="mt-8 h-48 w-full overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/15 via-primary/5 to-background sm:h-64">
 <div
 aria-hidden="true"
 className="flex h-full w-full items-center justify-center opacity-30"
 style={{
 backgroundImage:
 "radial-gradient(circle at 25% 25%, rgba(16,185,129,0.4) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(20,184,166,0.2) 0%, transparent 50%)",
 }}
 />
 </div>
 )}
 {post.coverImage && (
 <Image
 src={post.coverImage}
 alt={post.title}
 width={1200}
 height={630}
 priority
 className="mt-8 h-48 w-full rounded-3xl border border-border object-cover shadow-xl shadow-primary/10 ring-1 ring-primary/10 sm:h-72"
 />
 )}

 {/* TOC موبایل — جعبهٔ سبکِ سرور-رندر «در این مقاله بخوانید» (بدون JS)
 بعد از مقدمه، قبل از بدنهٔ مقاله */}
 {hasToc && (
 <details className="group mt-8 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-l from-primary/[0.07] to-teal-500/[0.04] lg:hidden">
 <summary className="flex cursor-pointer select-none items-center gap-2.5 p-5 list-none [&::-webkit-details-marker]:hidden">
 <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
 <List className="h-4 w-4" aria-hidden="true" />
 </span>
 <span className="text-sm font-bold text-foreground">در این مقاله بخوانید</span>
 <span className="text-[10px] font-medium text-muted-foreground">
 {toPersianDigits(headings.filter((h) => h.level === 2).length)} بخش
 </span>
 <ChevronDown
 className="ms-auto h-4 w-4 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
 aria-hidden="true"
 />
 </summary>
 <ol className="grid gap-0.5 border-t border-primary/15 px-5 py-4">
 {headings
 .filter((h) => h.level === 2)
 .map((h) => (
 <li key={h.id}>
 <a
 href={`#${h.id}`}
 className="group/item flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] leading-7 text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary"
 >
 <span className="h-1 w-1 shrink-0 rounded-full bg-primary/40 transition-colors group-hover/item:bg-primary" aria-hidden="true" />
 {h.text}
 </a>
 </li>
 ))}
 </ol>
 </details>
 )}

 {/* محتوا + TOC (در دو ستون برای دسکتاپ اگر TOC داریم) */}
 {hasToc? (
 <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-8">
 <div
 className="blog-content text-[15px] leading-8 text-foreground/90 sm:text-base sm:leading-9 min-w-0"
 dangerouslySetInnerHTML={{ __html: contentHtml }}
 />
 <aside className="hidden lg:block">
 <div className="sticky top-20">
 <TableOfContents items={headings} />
 </div>
 </aside>
 </div>
 ): (
 <div
 className="blog-content mt-8 text-[15px] leading-8 text-foreground/90 sm:text-base sm:leading-9"
 dangerouslySetInnerHTML={{ __html: contentHtml }}
 />
 )}

 {/* Tags / focus keyword */}
 {post.focusKeyword && (
 <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
 <span className="text-xs text-muted-foreground">برچسب‌ها:</span>
 <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary">
 <BookOpen className="h-3 w-3" aria-hidden="true" />
 {post.focusKeyword}
 </span>
 <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
 {catMeta.label}
 </span>
 </div>
 )}

 {/* اشتراک‌گذاری اجتماعی */}
 <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-5 py-4">
 <span className="text-xs font-bold text-foreground">
 این مقاله برای همکارانتان مفید است؟
 </span>
 <SocialShare
 url={postUrl}
 title={post.title}
 description={post.excerpt || post.metaDescription || undefined}
 />
 </div>

 {/* E-E-A-T: کارت نویسندهٔ واقعی مقاله (نمایش هم‌ترازِ اسکیمای Article) */}
 {leadAuthor && (
 <div className="mt-6 flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
 <span
 aria-hidden="true"
 className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-lg font-extrabold text-white shadow-lg shadow-emerald-500/25"
 >
 {interpolateBrand(leadAuthor.name, brand).trim().charAt(0)}
 </span>
 <div className="min-w-0">
 <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-foreground">
 {interpolateBrand(leadAuthor.name, brand)}
 <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
 <UserRound className="h-2.5 w-2.5" aria-hidden="true" />
 نویسندهٔ مقاله
 </span>
 </p>
 <p className="mt-0.5 text-xs leading-6 text-muted-foreground">
 {interpolateBrand(leadAuthor.role, brand)} — تیم تحریریهٔ {brand}
 </p>
 </div>
 <Link
 href="/authors"
 prefetch={false}
 className="ms-auto hidden shrink-0 items-center gap-1 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary sm:inline-flex"
 >
 تیم تحریریه
 <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
 </Link>
 </div>
 )}

 {/* Share / CTA — پنل گرادیانی سبز */}
 <div className="relative mt-8 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-l from-primary/10 via-emerald-500/5 to-teal-500/10 p-6 sm:p-8">
 <div
 aria-hidden="true"
 className="pointer-events-none absolute -top-16 left-[8%] h-40 w-40 rounded-full bg-emerald-500/15 blur-3xl"
 />
 <div
 aria-hidden="true"
 className="pointer-events-none absolute -bottom-20 right-[6%] h-44 w-44 rounded-full bg-teal-400/10 blur-3xl"
 />
 <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
 <div>
 <p className="text-base font-extrabold text-foreground">
 {/* FIX(HUNTER-10): متن CTA میراث محصول حسابداری بود (نرم‌افزار حسابداری/مودیان) —
 روی دامنهٔ رنتال باید پیام اجاره تجهیزات باشد. */}
 {brand} — سیستم‌عامل مدیریت اجاره تجهیزات
 </p>
 <p className="mt-1.5 text-sm leading-7 text-muted-foreground">
 رزرو و تقویم اجاره، قرارداد و ودیعه، تعمیرات و گزارش بهره‌وری سرمایه. ۷ روز
 رایگان، بدون نیاز به کارت بانکی.
 </p>
 </div>
 <a
 href="/"
 className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/35"
 >
 شروع رایگان
 <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
 </a>
 </div>
 </div>
 {/* v35.6 (بخش ۴ سند پیشنهادها): امتیازدهی «این مقاله چقدر مفید بود؟» */}
 <ArticleRating
 slug={post.slug}
 initialAverage={ratingAgg?.average ?? 0}
 initialCount={ratingAgg?.count ?? 0}
 />
 </article>

 {/* Related posts — مقالات مرتبط (internal linking) — R14-F: cv-auto */}
 {related.length > 0 && (
 <section className="cv-auto border-t border-border bg-muted/30">
 <div className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
 <div className="flex items-end justify-between gap-4">
 <div>
 <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
 مقالات مرتبط
 </h2>
 <p className="mt-1.5 text-sm leading-7 text-muted-foreground">
 مطالب بیشتری که ممکن است برای شما جالب باشند.
 </p>
 </div>
 <Link
 href="/blog"
 prefetch={false}
 className="hidden shrink-0 items-center gap-1 text-xs font-bold text-primary transition-colors hover:text-primary/75 sm:inline-flex"
 >
 همهٔ مقالات
 <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
 </Link>
 </div>

 <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
 {related.map((rp) => {
 const rpCat = CATEGORY_META[rp.category] || {
 label: "مقاله",
 icon: BookOpen,
 };
 const RpIcon = rpCat.icon;
 return (
 <Link
 key={rp.id}
 href={`/blog/${rp.slug}`}
 prefetch={false}
 className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10"
 >
 <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-primary/15 via-primary/5 to-background">
 {rp.coverImage ? (
 <Image
 src={rp.coverImage}
 alt={rp.title}
 fill
 sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
 loading="lazy"
 className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08]"
 />
 ) : (
 <div
 aria-hidden="true"
 className="absolute inset-0"
 style={{
 backgroundImage:
 "radial-gradient(circle at 25% 25%, rgba(16,185,129,0.28) 0%, transparent 55%), radial-gradient(circle at 75% 75%, rgba(20,184,166,0.18) 0%, transparent 55%)",
 }}
 />
 )}
 <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-semibold text-primary shadow-sm backdrop-blur-sm">
 <RpIcon className="h-2.5 w-2.5" aria-hidden="true" />
 {rpCat.label}
 </span>
 </div>
 <div className="flex flex-1 flex-col p-5">
 <h3 className="line-clamp-2 text-[15px] font-bold leading-7 text-foreground transition-colors group-hover:text-primary">
 {rp.title}
 </h3>
 <p className="mt-2 line-clamp-2 flex-1 text-[13px] leading-6 text-muted-foreground">
 {rp.excerpt || "—"}
 </p>
 <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
 <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
 <Calendar className="h-3 w-3" aria-hidden="true" />
 {formatJalali(rp.publishedAt)}
 </span>
 <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary transition-colors group-hover:text-primary/75">
 ادامه مطلب
 <ChevronLeft className="h-3 w-3" aria-hidden="true" />
 </span>
 </div>
 </div>
 </Link>
 );
 })}
 </div>
 </div>
 </section>
 )}

 {/* S1-SEO — «مسیرهای پیشنهادی» (internal-link mesh): جعبهٔ ایستای لینک‌های
     دنبال‌شونده (dofollow) به صفحات تجاری/ابزاری — ادامهٔ هدفمند سفر کاربر از
     مقاله به تبدیل. لینک‌ها follow هستند (بدون rel="nofollow"). */}
 <section aria-labelledby="suggested-routes-title" className="cv-auto border-t border-border bg-muted/30">
  <div className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
   <h2 id="suggested-routes-title" className="text-xl font-extrabold text-foreground sm:text-2xl">
    مسیرهای پیشنهادی
   </h2>
   <p className="mt-1.5 text-sm leading-7 text-muted-foreground">
    ادامهٔ مسیر بعد از این مقاله — ابزارها و صفحات کلیدی {brand}.
   </p>
   <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
    {SUGGESTED_ROUTES.map((route) => {
    const RouteIcon = route.icon;
    return (
    <li key={route.href}>
      <Link
       href={route.href}
       prefetch={false}
       className="group flex items-center gap-3.5 rounded-2xl border border-border bg-card px-4 py-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/[0.03] hover:shadow-lg hover:shadow-primary/10"
      >
       <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary transition-transform duration-300 group-hover:scale-105" aria-hidden="true">
       <RouteIcon className="h-4.5 w-4.5" />
       </span>
       <span className="text-sm font-semibold leading-6 text-foreground group-hover:text-primary">{route.label}</span>
       <ChevronLeft className="ms-auto h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0 group-hover:-translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
      </Link>
     </li>
    );
    })}
   </ul>
  </div>
 </section>
 </main>

 {/* Footer */}
 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
 <p>
 {/* FIX(HUNTER-10): سال شمسی هاردکد «۱۴۰۳» بود — اکنون از تاریخ جاری محاسبه می‌شود */}
 {brand} {JALALI_YEAR} — تمامی حقوق محفوظ است.
 </p>
 <div className="flex items-center gap-3">
 <Link
 href="/blog"
 prefetch={false}
 className="inline-flex items-center gap-1 font-medium text-primary transition-colors hover:text-primary/80"
 >
 <BookOpen className="h-3.5 w-3.5" />
 بلاگ {brand}
 </Link>
 <Link
 href="/"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 صفحه اصلی
 </Link>
 </div>
 </div>
 </footer>

 {/* JSON-LD structured data — Article */}
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
 />
 {/* JSON-LD — FAQPage (Task 7-هـ: فقط وقتی مقاله واقعاً بخش سوالات متداول دارد) */}
 {faqJsonLd && (
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
 />
 )}
 {/* JSON-LD — BreadcrumbList */}
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
 />
 {/* GEO(v38) — VideoObject: فقط وقتی ویدیوی واقعی برای مقاله ست شده باشد */}
 {videoJsonLd && (
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
 />
 )}
 </div>
 );
}
