import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import {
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
 Factory,
 Wrench,
 Calendar,
 Clock,
 ChevronLeft,
 ChevronRight,
 Sparkles,
 Home,
 Flame,
 Layers,
 RefreshCw,
 type LucideIcon,
} from "lucide-react";
import { db } from "@/lib/db";
import { toPersianDigits } from "@/lib/persian";
import { generateBreadcrumbSchema, getSiteUrl } from "@/lib/seo";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
// v35.6 (نقشهٔ راه ۳-۳): فهرست مقالات ذخیره‌شدهٔ کاربر
// SPEED(3-b): ویجت شناور + framer-motion از باندل اولیه خارج شد — بعد از idle لود می‌شود
import { LazySavedArticlesFab } from "@/components/blog/lazy-blog-widgets";

export const runtime = "nodejs";
// FIX(SEO-v49): به‌جای force-dynamic (TTFB اندازه‌گیری‌شده: ۳٫۳۷ ثانیه — سمّ
// خالص برای خزنده و کاربر)، ISR با بازاعتبار ۳۰۰ ثانیه: فهرست حداکثر ۵ دقیقه
// پشت می‌ماند که با چرخهٔ انتشار هفتگی عملاً همیشه تازه است و خزندهٔ گوگل
// سرعت واقعی را می‌بیند (Core Web Vitals).
export const revalidate = 300;

const PAGE_SIZE = 9; // ۱ ویژه + ۸ شبکه‌ای

// نگاشت دسته‌بندی‌ها به برچسب و آیکون فارسی
// FIX(3-a — JOB 3): ۶ دستهٔ اصلی اجاره‌ای فارسی + همهٔ کدهای واقعی DB؛
// دسته‌های ناشناخته در رندر fallback امن دارند (label = همان دسته).
const CATEGORY_META: Record<string, { label: string; icon: LucideIcon }> = {
 ACCOUNTING: { label: "حسابداری", icon: Calculator },
 TAX: { label: "مالیات", icon: Receipt },
 PAYROLL: { label: "حقوق و دستمزد", icon: Users },
 TUTORIAL: { label: "آموزش کاربردی", icon: GraduationCap },
 EDUCATION: { label: "آموزش عمومی", icon: GraduationCap },
 NEWS: { label: "اخبار", icon: Newspaper },
 MODIAN: { label: "سامانه مودیان", icon: FileCheck },
 "مدیریت اجاره": { label: "مدیریت اجاره", icon: Boxes },
 "اجاره تجهیزات": { label: "اجاره تجهیزات", icon: Truck },
 "قرارداد و حقوق": { label: "قرارداد و حقوق", icon: Scale },
 "مالی و مالیات": { label: "مالی و مالیات", icon: Banknote },
 "بازاریابی و رشد": { label: "بازاریابی و رشد", icon: Megaphone },
 "آموزش": { label: "آموزش", icon: GraduationCap },
 COMPARISON: { label: "مقایسه", icon: GitCompare },
 INDUSTRY: { label: "صنایع", icon: Factory },
 TOOLS: { label: "ابزارها", icon: Wrench },
};

interface ListSearchParams {
 category?: string;
 page?: string;
}

// FIX(HUNTER-10): سال شمسی جاری (به‌جای عدد هاردکد قدیمی در فوتر)
const JALALI_YEAR = new Intl.DateTimeFormat("fa-IR", {
 year: "numeric",
}).format(new Date());

function clampPage(raw: string | undefined): number {
 const n = Number(raw);
 if (!Number.isFinite(n) || n < 1) return 1;
 return Math.min(1000, Math.floor(n));
}

export async function generateMetadata({
 searchParams,
}: {
 searchParams: Promise<ListSearchParams>;
}): Promise<Metadata> {
 // SPEED(v54): دامنه/کوئری/برند موازی خوانده می‌شوند (کش سرور مشترک) —
 // قبلاً سه await متوالی فقط تأخیر آبشاری می‌ساخت.
 const [SITE_URL, sp, brand] = await Promise.all([
  getSiteUrl(), // FIX(v4-seo#3): دامنهٔ پویا (وایت‌لیبل)
  searchParams,
  getBrandName(),
 ]);
 const { category, page } = sp;
 const pageNo = clampPage(page);
 const catLabel = category ? CATEGORY_META[category]?.label || category : null;

 const title =
 pageNo > 1
 ? interpolateBrand(
 catLabel
 ? `${catLabel} — صفحه ${toPersianDigits(pageNo)}`
 : `مقالات اجاره تجهیزات — صفحه ${toPersianDigits(pageNo)}`,
 brand
 )
 : interpolateBrand(
 catLabel
 ? `مقالات ${catLabel}`
 : "مقالات مدیریت اجاره تجهیزات و کسب‌وکار اجاره‌ای",
 brand
 );

 // FIX(HUNTER-10): کدگذاری دسته در canonical — «مدیریت اجاره» فاصله و حروف فارسی
 // دارد و URL خام با فاصله برای گوگل نامعتبر است (pageHref از URLSearchParams
 // درست کدگذاری می‌کرد؛ فقط این دو رشتهٔ canonical خام بودند).
 const categoryQ = category ? `&category=${encodeURIComponent(category)}` : "";
 const canonical =
 pageNo > 1
 ? `${SITE_URL}/blog?page=${pageNo}${categoryQ}`
 : category
 ? `${SITE_URL}/blog?category=${encodeURIComponent(category)}`
 : `${SITE_URL}/blog`;

 return {
 title,
 // R14-K1 (سئو): توضیح متا ۱۴۵ نویسه با CTA (قبلاً ۹۹ نویسه بدون دعوت‌ به اقدام)
 description: interpolateBrand(
 "آخرین مقالات مدیریت اجاره تجهیزات: رزرو و تقویم اجاره، قرارداد، ودیعه، تعمیرات و بهره‌وری سرمایه — راهنماهای عددی و قابل‌اجرا برای مدیران شرکت‌های اجاره‌ای؛ هر هفته مقالهٔ تازه.",
 brand
 ),
 alternates: {
   canonical,
   // FIX(v2-seo): hreflang دوسویه — /en/blog به این صفحه ارجاع می‌داد اما این صفحه
   // ارجاع متقابل نداشت (خطای Search Console). اکنون دوسویه است.
   languages: { fa: "/blog", en: "/en/blog", "x-default": "/blog" },
  },
 openGraph: {
 title: interpolateBrand("بلاگ رنتال", brand),
 description: interpolateBrand("مقالات تخصصی مدیریت اجاره تجهیزات از تیم رنتال", brand),
 url: canonical,
 siteName: brand,
 type: "website",
 locale: "fa_IR",
 images: [
 {
 url: "/og-image.png",
 width: 1200,
 height: 630,
 alt: interpolateBrand("بلاگ رنتال — مقالات تخصصی مدیریت اجاره تجهیزات", brand),
 type: "image/png",
 },
 ],
 },
 twitter: {
 card: "summary_large_image",
 title: interpolateBrand("بلاگ رنتال", brand),
 description: interpolateBrand("مقالات تخصصی مدیریت اجاره تجهیزات از تیم رنتال", brand),
 images: ["/og-image.png"],
 },
 robots: { index: true, follow: true },
 };
}

interface BlogPostRow {
 id: string;
 slug: string;
 title: string;
 excerpt: string | null;
 coverImage: string | null;
 category: string;
 tags: string | null;
 publishedAt: Date | null;
 readingTime: number;
}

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

// FIX(3-a باگ #۷): فقط فیلدهای لیست (بدون content که ~۵MB بود) + صفحه‌بندی
async function getPublishedPage(category: string | undefined, page: number) {
 const where = category
 ? { status: "PUBLISHED", category }
 : { status: "PUBLISHED" };

 const [posts, total] = await Promise.all([
 db.blogPost.findMany({
 where,
 orderBy: { publishedAt: "desc" },
 select: {
 id: true,
 slug: true,
 title: true,
 excerpt: true,
 coverImage: true,
 category: true,
 tags: true,
 publishedAt: true,
 readingTime: true,
 },
 skip: (page - 1) * PAGE_SIZE,
 take: PAGE_SIZE,
 }),
 db.blogPost.count({ where }),
 ]);

 const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
 return {
 posts: posts as unknown as BlogPostRow[],
 total,
 totalPages,
 page: Math.min(page, totalPages),
 };
}

// دسته‌بندی‌های موجود با شمارش (سبک‌تر از fetch همهٔ ردیف‌ها)
async function getCategories(): Promise<string[]> {
 const rows = await db.blogPost.groupBy({
 by: ["category"],
 where: { status: "PUBLISHED" },
 _count: { _all: true },
 });
 return rows.map((r) => r.category).filter(Boolean);
}

function pageHref(page: number, category?: string): string {
 const params = new URLSearchParams();
 if (category) params.set("category", category);
 if (page > 1) params.set("page", String(page));
 const qs = params.toString();
 return qs ? `/blog?${qs}` : "/blog";
}

export default async function BlogIndexPage({
 searchParams,
}: {
 searchParams: Promise<ListSearchParams>;
}) {
 // SPEED(v54): دامنه/کوئری/برند/دسته‌ها موازی شروع می‌شوند؛ فقط کوئری پست‌ها
 // (وابسته به category/page) پس از resolve شدن searchParams اجرا می‌شود —
 // قبلاً کل زنجیره پشت‌سرهم و متوالی بود.
 const [SITE_URL, sp, brand, categories] = await Promise.all([
  getSiteUrl(), // FIX(v4-seo#3): دامنهٔ پویا (وایت‌لیبل)
  searchParams,
  getBrandName(),
  getCategories(),
 ]);
 // FIX(3-a): در Next.js 16 باید searchParams قبل از دسترسی await شود —
 // قبلاً category از روی Promise خام destructur می‌شد → فیلتر دسته‌بندی
 // بی‌صدا کار نمی‌کرد (category همیشه undefined بود).
 const { category, page: pageRaw } = sp;
 const pageParam = clampPage(pageRaw);
 const result = await getPublishedPage(category, pageParam);

 const { posts, total, totalPages, page } = result;

 // FIX(SEO-soft404 / v55): صفحهٔ خارج از محدوده (مثل ?page=99) دیگر 200ِ
 // خالی برنمی‌گرداند (soft-404 برای خزنده و تجربهٔ بد برای کاربر) — 308 دائمی
 // به آخرین صفحهٔ واقعی همان فیلتر دسته.
 if (pageParam > totalPages && totalPages > 0) {
   permanentRedirect(pageHref(totalPages, category));
 }

 // درون‌یابی برند روی عنوان/خلاصه (متن‌های DB با برند قدیمی «هوش» نوشته شده‌اند)
 const interpolated = posts.map((p) => ({
 ...p,
 title: interpolateBrand(p.title, brand),
 excerpt: p.excerpt ? interpolateBrand(p.excerpt, brand) : p.excerpt,
 }));

 // پست ویژه (اولین پست صفحهٔ اول)
 const showFeatured = page === 1;
 const featured = showFeatured ? interpolated[0] || null : null;
 const rest = showFeatured ? interpolated.slice(1) : interpolated;

 // JSON-LD BreadcrumbList برای صفحه‌ی ایندکس بلاگ
 const breadcrumbJsonLd = generateBreadcrumbSchema([
 { name: "خانه", url: SITE_URL },
 { name: "بلاگ", url: `${SITE_URL}/blog` },
 ]);

 // FIX(3-a باگ #۷): لینک‌های prev/next برای پیمایش سئو (React 19 به head می‌برد)
 const prevHref = page > 1 ? pageHref(page - 1, category) : null;
 const nextHref = page < totalPages ? pageHref(page + 1, category) : null;

 return (
 <div className="flex min-h-screen flex-col bg-background">
 {/* prev/next برای موتورهای جست‌وجو */}
 {prevHref && <link rel="prev" href={prevHref} />}
 {nextHref && <link rel="next" href={nextHref} />}

 {/* Header */}
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link
 href="/"
 className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
 prefetch={false}
 >
 <ChevronRight className="h-4 w-4" />
 بازگشت به خانه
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
 {/* ── Hero: هیرو تیرهٔ سینمایی هم‌زبانِ لندینگ اصلی ──
 (گرادیان مش زمردی/فیروزه‌ای + گرید نقطه‌ای درفت‌دار + شفق‌های
 شناور — همه CSS-only روی کامپوزیتور؛ متن‌ها و لینک‌ها دست‌نخورده) */}
 <section className="sub-hero relative overflow-hidden">
 <div className="sub-hero-grid" aria-hidden="true">
 <div className="sub-hero-grid-move" />
 </div>
 <div
 className="sub-aur sub-aur-1 -top-40 right-[6%] hidden h-[26rem] w-[26rem] blur-3xl md:block"
 aria-hidden="true"
 />
 <div
 className="sub-aur sub-aur-2 -bottom-32 left-[4%] hidden h-[22rem] w-[22rem] blur-3xl md:block"
 aria-hidden="true"
 />
 <div className="sub-hero-fade" aria-hidden="true" />

 <div className="relative mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
 {/* Breadcrumb */}
 <nav
 aria-label="مسیر"
 className="flex items-center gap-1 text-xs text-slate-400"
 >
 <Link
 href="/"
 prefetch={false}
 className="inline-flex items-center gap-1 transition-colors hover:text-white"
 >
 <Home className="h-3 w-3" />
 خانه
 </Link>
 <ChevronLeft className="h-3 w-3" />
 <span className="font-semibold text-teal-200">بلاگ</span>
 </nav>

 {/* Badge */}
 <div className="mt-6">
 <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-xs font-bold text-teal-100 shadow-sm backdrop-blur-md">
 <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
 مجلهٔ تخصصی تیم {brand}
 </span>
 </div>

 {/* H1 — همان متن سئو، با کلیدواژهٔ گرادیانی هایلایت‌شده */}
 <h1 className="mt-5 max-w-3xl text-balance text-3xl font-extrabold leading-[1.25] tracking-tight text-white sm:text-4xl lg:text-[2.9rem]">
 مقالات تخصصی{" "}
 <span className="sub-grad-text relative inline-block">
 اجاره تجهیزات
 <span
 aria-hidden="true"
 className="absolute -bottom-1.5 right-0 h-1.5 w-full rounded-full bg-gradient-to-l from-emerald-400/80 to-teal-400/50"
 />
 </span>
 </h1>
 <p className="mt-6 max-w-2xl text-[15px] leading-8 text-slate-300 sm:text-lg sm:leading-9">
 راهنماهای عددی رزرو، قرارداد، ودیعه، تعمیرات و بهره‌وری سرمایه —
 نوشتهٔ متخصصان {brand} برای مدیران شرکت‌های اجاره‌ای.
 </p>

 {/* ردیف آمار واقعی — از دادهٔ زندهٔ همین صفحه */}
 <div className="mt-8 flex flex-wrap items-center gap-2.5">
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <BookOpen className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 {toPersianDigits(total)} مقالهٔ تخصصی
 </span>
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <Layers className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 {toPersianDigits(categories.length)} دسته‌بندی موضوعی
 </span>
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <RefreshCw className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 به‌روزرسانی هفتگی
 </span>
 </div>

 {/* چیپ‌های دسته‌بندی — اسکرول افقی نرم در موبایل، فعال = گرادیان زمردی */}
 {categories.length > 0 && (
 <div
 aria-label="دسته‌بندی مقالات"
 className="hide-scrollbar -mx-4 mt-9 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
 >
 <Link
 href="/blog"
 prefetch={false}
 className={`inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 ${
 !category
 ? "border border-transparent bg-gradient-to-l from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30"
 : "border border-white/15 bg-white/[0.07] text-teal-50/85 backdrop-blur-md hover:bg-white/[0.14] hover:text-white"
 }`}
 >
 <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
 همهٔ مقالات
 </Link>
 {categories.map((cat) => {
 const meta = CATEGORY_META[cat] || { label: cat, icon: BookOpen };
 const Icon = meta.icon;
 const isActive = category === cat;
 return (
 <Link
 key={cat}
 href={`/blog?category=${encodeURIComponent(cat)}`}
 prefetch={false}
 className={`inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 ${
 isActive
 ? "border border-transparent bg-gradient-to-l from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30"
 : "border border-white/15 bg-white/[0.07] text-teal-50/85 backdrop-blur-md hover:bg-white/[0.14] hover:text-white"
 }`}
 >
 <Icon className="h-3.5 w-3.5" aria-hidden="true" />
 {meta.label}
 </Link>
 );
 })}
 </div>
 )}
 </div>
 </section>

 {/* Posts */}
 <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
 {interpolated.length === 0 ? (
 /* Empty state — پولیش‌شده: کاشی گرادیانی + پیام واضح */
 <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 py-20 text-center">
 <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/15 to-teal-500/10 shadow-inner">
 <BookOpen className="h-9 w-9 text-primary" />
 </div>
 <h2 className="mt-5 text-lg font-extrabold text-foreground sm:text-xl">
 {category || page > 1
 ? "مقاله‌ای در این دسته‌بندی/صفحه یافت نشد"
 : "هنوز مقاله‌ای منتشر نشده"}
 </h2>
 <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">
 {category || page > 1
 ? "به‌زودی مقالات جدیدی در این زمینه منتشر خواهد شد."
 : "اولین مقالات بزودی منتشر می‌شوند. منتظر باشید!"}
 </p>
 <Link
 href="/"
 prefetch={false}
 className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/30"
 >
 <Sparkles className="h-4 w-4" />
 شروع رایگان {brand}
 </Link>
 </div>
 ) : (
 <>
 {/* Featured post — کارت بزرگ مجله‌ای با پوشش گرادیانی روی تصویر */}
 {featured && (
 <Link
 href={`/blog/${featured.slug}`}
 prefetch={false}
 className="group relative mb-10 grid overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/10 sm:grid-cols-2"
 >
 <div className="relative min-h-[240px] overflow-hidden sm:min-h-[300px]">
 {featured.coverImage ? (
 <Image
 src={featured.coverImage}
 alt={featured.title}
 fill
 sizes="(max-width: 640px) 100vw, 50vw"
 loading="eager"
 className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
 />
 ) : (
 <div
 aria-hidden="true"
 className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-background"
 style={{
 backgroundImage:
 "radial-gradient(circle at 25% 25%, rgba(16,185,129,0.35) 0%, transparent 55%), radial-gradient(circle at 75% 75%, rgba(20,184,166,0.25) 0%, transparent 55%)",
 }}
 />
 )}
 <div
 className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent sm:bg-gradient-to-l sm:from-black/45 sm:via-black/10 sm:to-transparent"
 aria-hidden="true"
 />
 <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 px-3 py-1 text-[10px] font-bold text-white shadow-lg shadow-emerald-500/30">
 <Flame className="h-3 w-3" aria-hidden="true" />
 تازه‌ترین مقاله
 </span>
 <div className="absolute bottom-4 right-4 flex flex-wrap items-center gap-2">
 <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
 <Calendar className="h-3 w-3" aria-hidden="true" />
 {formatJalali(featured.publishedAt)}
 </span>
 <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
 <Clock className="h-3 w-3" aria-hidden="true" />
 {toPersianDigits(featured.readingTime)} دقیقه مطالعه
 </span>
 </div>
 </div>
 <div className="flex flex-col p-6 sm:p-8">
 {(() => {
 const Icon = CATEGORY_META[featured.category]?.icon || BookOpen;
 return (
 <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold text-primary">
 <Icon className="h-3.5 w-3.5" aria-hidden="true" />
 {CATEGORY_META[featured.category]?.label || "مقاله"}
 </span>
 );
 })()}
 <h2 className="text-balance text-xl font-extrabold leading-8 text-foreground transition-colors group-hover:text-primary sm:text-2xl sm:leading-10">
 {featured.title}
 </h2>
 {featured.excerpt && (
 <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted-foreground">
 {featured.excerpt}
 </p>
 )}
 <div className="mt-auto pt-6">
 <span className="inline-flex items-center gap-2 text-sm font-bold text-primary">
 خواندن مقاله
 <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
 <ChevronLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" aria-hidden="true" />
 </span>
 </span>
 </div>
 </div>
 </Link>
 )}

 {/* Grid of other posts — R14-F: cv-auto (رندر تنبل شبکهٔ کارت‌های زیر تاخور) */}
 {rest.length > 0 && (
 <div className="cv-auto grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
 {rest.map((post) => {
 const catMeta = CATEGORY_META[post.category] || {
 label: "مقاله",
 icon: BookOpen,
 };
 const Icon = catMeta.icon;
 return (
 <Link
 key={post.id}
 href={`/blog/${post.slug}`}
 prefetch={false}
 className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10"
 >
 <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-primary/15 via-primary/5 to-background">
 {post.coverImage ? (
 <Image
 src={post.coverImage}
 alt={post.title}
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
 <Icon className="h-2.5 w-2.5" aria-hidden="true" />
 {catMeta.label}
 </span>
 </div>
 <div className="flex flex-1 flex-col p-5">
 <h3 className="line-clamp-2 text-[15px] font-bold leading-7 text-foreground transition-colors group-hover:text-primary">
 {post.title}
 </h3>
 {post.excerpt && (
 <p className="mt-2 line-clamp-2 flex-1 text-[13px] leading-6 text-muted-foreground">
 {post.excerpt}
 </p>
 )}
 <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
 <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
 <Calendar className="h-3 w-3" aria-hidden="true" />
 {formatJalali(post.publishedAt)}
 </span>
 <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors group-hover:text-primary">
 <Clock className="h-3 w-3" aria-hidden="true" />
 {toPersianDigits(post.readingTime)} دقیقه
 </span>
 </div>
 </div>
 </Link>
 );
 })}
 </div>
 )}

 {/* صفحه‌بندی — پیل‌های مدرن، صفحهٔ فعلی گرادیانی */}
 {totalPages > 1 && (
 <nav
 aria-label="صفحه‌بندی مقالات"
 className="mt-12 flex flex-wrap items-center justify-center gap-2"
 >
 {/* قبلی */}
 {page > 1 ? (
 <Link
 href={pageHref(page - 1, category)}
 prefetch={false}
 className="inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs font-semibold text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-md"
 aria-label="صفحهٔ قبل"
 rel="prev"
 >
 <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
 قبلی
 </Link>
 ) : (
 <span
 aria-disabled="true"
 className="inline-flex h-10 cursor-not-allowed items-center gap-1 rounded-full border border-border/50 px-4 text-xs font-medium text-muted-foreground/40"
 >
 <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
 قبلی
 </span>
 )}

 {/* شماره‌ها — پنجرهٔ اسلایدی حداکثر ۷ شماره */}
 {buildPageWindow(page, totalPages).map((p) =>
 p === page ? (
 <span
 key={p}
 aria-current="page"
 className="inline-flex h-10 w-10 scale-105 items-center justify-center rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 text-sm font-bold text-white shadow-lg shadow-emerald-500/30"
 >
 {toPersianDigits(p)}
 </span>
 ) : (
 <Link
 key={p}
 href={pageHref(p, category)}
 prefetch={false}
 className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-xs font-semibold text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-md"
 aria-label={`صفحهٔ ${toPersianDigits(p)}`}
 >
 {toPersianDigits(p)}
 </Link>
 )
 )}

 {/* بعدی */}
 {page < totalPages ? (
 <Link
 href={pageHref(page + 1, category)}
 prefetch={false}
 className="inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs font-semibold text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-md"
 aria-label="صفحهٔ بعد"
 rel="next"
 >
 بعدی
 <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
 </Link>
 ) : (
 <span
 aria-disabled="true"
 className="inline-flex h-10 cursor-not-allowed items-center gap-1 rounded-full border border-border/50 px-4 text-xs font-medium text-muted-foreground/40"
 >
 بعدی
 <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
 </span>
 )}
 </nav>
 )}
 </>
 )}
 </section>
 </main>

 {/* Footer */}
 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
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
 {/* FIX(A5-links): لینک داخلی به تعرفه‌ها و امکانات — قبلاً فوتر بلاگ فقط به
 خانه و خودش لینک داشت؛ حلقهٔ لینک بلاگ ← قیمت/امکانات برای انتقال اعتبار
 و نرخ پرش کمتر (سیالیت قیف محتوایی). */}
 <Link
 href="/pricing"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 تعرفه‌ها
 </Link>
 {/* FIX(3-c/orphan-links): هاب شهرها و صنایع (۴۵۰+ صفحهٔ GEO) از فوتر بلاگ
 لینک می‌شود — قبلاً این هاب‌ها هیچ لینک ورودی از بخش محتوای سایت نداشتند
 و فقط از sitemap کشف می‌شدند (ایتیم‌شدن آرام). */}
 <Link
 href="/cities"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 شهرها
 </Link>
 <Link
 href="/industries"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 صنایع اجاره
 </Link>
 <Link
 href="/features"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 امکانات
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

 {/* v35.6 (۳-۳): دکمهٔ شناور ذخیره‌شده‌ها */}
 <LazySavedArticlesFab />

 {/* JSON-LD — BreadcrumbList */}
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
 />
 </div>
 );
}

/** پنجرهٔ اسلایدی شماره‌های صفحه — حداکثر ۷ شماره حول صفحهٔ فعلی */
function buildPageWindow(current: number, total: number): number[] {
 const maxVisible = 7;
 if (total <= maxVisible) {
 return Array.from({ length: total }, (_, i) => i + 1);
 }
 let start = Math.max(1, current - 3);
 const end = Math.min(total, start + maxVisible - 1);
 start = Math.max(1, end - maxVisible + 1);
 return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
