import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarRange,
  CheckCircle2,
  FileSignature,
  Headset,
  Landmark,
  type LucideIcon,
  Play,
  QrCode,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

import { LandingNavbar } from "@/components/landing-v8/navbar";
import { Reveal } from "@/components/landing-v8/reveal";
import { CountUp } from "@/components/landing-v8/count-up";
import { CONTACT } from "@/components/marketing/floating-contact";
// FIX(7-FIX/entity-page): صفحهٔ موجودیت «افق پلاس» — مقصد ارجاع parentOrganization
// در اسکیمای Organization (lib/seo.ts) و لینک فوتر. اهداف سئو:
//  ۱) رتبه‌گیری برند «افق پلاس» و «نرم‌افزار حسابداری افق پلاس»
//  ۲) ادغام موجودیت افق پلاس در Knowledge Graph گوگل (صفحهٔ رسمی درباره + JSON-LD)
// زیبایی‌شناسی: هم‌راستا با لندینگ v8 (هیروی تیرهٔ سینمایی + بخش‌های توکن‌محور).
import { getSiteUrl, getSiteLogoUrl, BUSINESS_PHONE, BUSINESS_PHONE_DISPLAY, BUSINESS_CITY } from "@/lib/seo";
// v61: لینک داخلی به مقالات حسابداری/مالی — فرصت سئوی داخلی (درخواست مالک)
import { db } from "@/lib/db";
import "@/components/landing-v8/landing.css";

/* ============================================================
 * متادیتا — عنوان absolute تا «رنتال» فقط یک‌بار در SERP بیاید
 * (قالب layout خودش «| رنتال» می‌چسباند؛ عنوان این صفحه خودش برند دارد).
 * ============================================================ */
const PAGE_TITLE = "افق پلاس | سازنده نرم‌افزار رنتال — اجاره و حسابداری";
const PAGE_DESCRIPTION =
  "افق پلاس سازندهٔ رنتال (نرم‌افزار اجاره تجهیزات) و نرم‌افزار حسابداری افق پلاس است — از ۱۴۰۲ در شیراز، با تمرکز بر دیجیتالی‌سازی شرکت‌های اجاره‌ای ایران؛ پشتیبانی فارسی و ۷ روز تست رایگان.";

export async function generateMetadata(): Promise<Metadata> {
 const siteUrl = await getSiteUrl();
 const url = `${siteUrl}/ofogh-plus`;
 const ogImage = `${siteUrl}/api/og?title=${encodeURIComponent("درباره افق پلاس")}&description=${encodeURIComponent("سازندهٔ رنتال و نرم‌افزار حسابداری افق پلاس")}&type=default`;
 return {
 // نکته سئو: absolute — عنوان خودش «رنتال» دارد؛ قالب layout نباید برند را دوباره بچسباند.
 title: { absolute: PAGE_TITLE },
 description: PAGE_DESCRIPTION,
 keywords: ["افق پلاس", "نرم افزار حسابداری افق پلاس", "درباره افق پلاس", "سازنده رنتال", "شرکت افق پلاس", "رنتال", "نرم‌افزار اجاره تجهیزات"],
 alternates: { canonical: url },
 openGraph: {
 title: PAGE_TITLE,
 description: PAGE_DESCRIPTION,
 url,
 type: "website",
 locale: "fa_IR",
 siteName: "رنتال",
 images: [{ url: ogImage, width: 1200, height: 630, alt: "افق پلاس — سازندهٔ رنتال" }],
 },
 twitter: { card: "summary_large_image", title: PAGE_TITLE, description: PAGE_DESCRIPTION, images: [ogImage] },
 robots: { index: true, follow: true },
 };
}

/* ---------- دادهٔ ثابت صفحه ---------- */

const TIMELINE = [
 {
 year: "۱۴۰۲",
 title: "تأسیس افق پلاس",
 desc: "افق پلاس در شیراز با مأموریت ساخت نرم‌افزار مالی-عملیاتی بومی برای کسب‌وکارهای ایرانی بنیان گذاشته شد؛ نخستین محصول، سامانهٔ حسابداری افق پلاس بود.",
 },
 {
 year: "۱۴۰۳",
 title: "تولد نرم‌افزار حسابداری افق پلاس",
 desc: "ماژول حسابداری کامل شد: دفاتر قانونی، دفتر کل و معین، فاکتور و فروش، اتصال به سامانه مودیان، انبار و گزارش‌ساز — ابری، فارسی و بدون نیاز به نصب.",
 },
 {
 year: "۱۴۰۴",
 title: "رشد در بازار اجاره تجهیزات",
 desc: "با ورود صدها شرکت اجاره‌ای، چرخهٔ اجاره (رزرو، قرارداد، ودیعه، تحویل و تعمیرات) به‌صورت بومی در همان سیستم پیاده شد و هستهٔ رنتال شکل گرفت.",
 },
 {
 year: "امروز",
 title: "رنتال — سیستم‌عامل اجاره تجهیزات",
 desc: "رنتال محصول اصلی افق پلاس است: اجاره و حسابداری یکجا برای ناوگان‌های تک‌شعبه تا چندشعبه، با اپ موبایل و پشتیبانی فارسی.",
 },
];

const PRODUCTS = [
 {
 icon: CalendarRange,
 title: "رنتال — نرم‌افزار اجاره تجهیزات",
 desc: "سیستم‌عامل مدیریت شرکت‌های اجاره‌ای: تقویم موجودی زنده و ضدتداخل، قرارداد دیجیتال با امضا، مدیریت ودیعه و خسارت، تحویل و بازگشت با QR، تعمیرات و گزارش سودآوری هر دستگاه.",
 href: "/",
 cta: "مشاهدهٔ محصول",
 points: ["تقویم رزرو با قفل ضدتداخل", "قرارداد و رسید ودیعهٔ چاپی", "تحویل و بازگشت با چک‌لیست و QR", "سود و بهره‌وری هر تجهیز"],
 },
 {
 icon: Landmark,
 title: "ماژول حسابداری — نرم‌افزار حسابداری افق پلاس",
 desc: "حسابداری کاملِ چسبیده به عملیات: سند و دفاتر قانونی، دفتر کل و معین، تراز آزمایشی، فاکتور تا صورتحساب الکترونیکی سامانه مودیان، انبار با ارزش‌گذاری FIFO/میانگین و گزارش‌ساز.",
 href: "/seo/narm-afzar-hesabdari",
 cta: "راهنمای کامل حسابداری",
 points: ["دفاتر قانونی همیشه هم‌خوان با عملیات", "ارسال خودکار صورتحساب به مودیان", "کاردکس و ارزش‌گذاری موجودی", "گزارش‌های مالی + گزارش‌های اجاره"],
 },
];

const VALUES: Array<{ icon: LucideIcon; title: string; desc: string }> = [
 {
 icon: Target,
 title: "تخصص به‌جای تعمیم",
 desc: "به‌جای حسابداری عمومیِ همه‌کاره، روی یک صنعت تمرکز کردیم: اجاره تجهیزات — با مفاهیم ودیعه، نرخ روزانه و ناوگان.",
 },
 {
 icon: BadgeCheck,
 title: "یک منبع حقیقت",
 desc: "عملیات و مالی در یک پایگاه داده؛ هر عدد مالی ردی از رزرو یا فاکتور عملیاتی دارد، بدون تطبیق دستی اکسل.",
 },
 {
 icon: ShieldCheck,
 title: "امنیت و مالکیت داده",
 desc: "رمزنگاری کامل، بکاپ روزانه و دسترسی نقش‌محور؛ دادهٔ شرکت شما متعلق به خودتان است و خروجی اکسل/گزارش همیشه در دسترس.",
 },
 {
 icon: Headset,
 title: "پشتیبانی فارسی واقعی",
 desc: "پشتیبانی تلفنی و تیکتی فارسی از ۹ صبح تا ۹ شب؛ مهاجرت از اکسل و آموزش اولیهٔ تیم در شروع کار رایگان است.",
 },
 {
 icon: Users,
 title: "ساخته‌شده با کاربر",
 desc: "بخش‌های محصول با بازخورد صدها شرکت اجاره‌ای فعال ایرانی شکل گرفته‌اند — نه کپی از نرم‌افزارهای خارجی.",
 },
 {
 icon: TrendingUp,
 title: "قیمت‌گذاری شفاف",
 desc: "پلن‌های سالانهٔ مشخص با تست رایگان ۷ روزه بدون کارت بانکی و ضمانت بازگشت وجه — بدون هزینهٔ پنهان.",
 },
];

const STATS = [
 { value: 640, suffix: "+", decimals: 0, label: "شرکت اجاره‌ای فعال" },
 { value: 4.9, suffix: " از ۵", decimals: 1, label: "امتیاز رضایت کاربران" },
 { value: 40, suffix: " شهر", decimals: 0, label: "پوشش راهنماهای شهری" },
 { value: 7, suffix: " روز", decimals: 0, label: "تست رایگان بدون کارت بانکی" },
];

/* ============================================================
 * v61 — مقالات حسابداری/مالی برای لینک داخلی (فرصت سئوی داخلی)
 * دسته‌های مالی: ACCOUNTING | TAX | PAYROLL | MODIAN | مالی و مالیات
 * کش هفتگی: revalidate = ۷ روز
 * ============================================================ */
const FINANCE_CATEGORY_LABELS: Record<string, string> = {
 ACCOUNTING: "حسابداری",
 TAX: "مالیات",
 PAYROLL: "حقوق و دستمزد",
 MODIAN: "سامانه مودیان",
 "مالی و مالیات": "مالی و مالیات",
};

export const revalidate = 604800; // ۷ روز

const FINANCE_WHERE = {
 status: "PUBLISHED",
 OR: [
  { category: { in: ["ACCOUNTING", "TAX", "PAYROLL", "MODIAN", "مالی و مالیات"] } },
  { tags: { contains: "حسابداری" } },
 ],
};

const FINANCE_POSTS = await db.blogPost
 .findMany({
  where: FINANCE_WHERE,
  select: { slug: true, title: true, category: true },
  orderBy: { publishedAt: "desc" },
  take: 6,
 })
 .catch(() => [] as { slug: string; title: string; category: string }[]);

const ACCOUNTING_TOTAL = await db.blogPost
 .count({ where: FINANCE_WHERE })
 .catch(() => FINANCE_POSTS.length);

const ACCOUNTING_POSTS = FINANCE_POSTS.map((p) => ({
 ...p,
 categoryLabel: FINANCE_CATEGORY_LABELS[p.category] ?? "مالی",
}));

/* ============================================================
 * صفحه
 * ============================================================ */
export default async function OfoghPlusPage() {
 const siteUrl = await getSiteUrl();
 const pageUrl = `${siteUrl}/ofogh-plus`;
 const logoUrl = await getSiteLogoUrl();

 /* JSON-LD: موجودیت «افق پلاس» — همان @id که parentOrganization اسکیمای
  * سراسری Organization (lib/seo.ts → `${SITE_URL}/ofogh-plus#org`) به آن
  * ارجاع می‌دهد → گوگل این صفحه را با گرهٔ برند مادر ادغام می‌کند. */
 const ofoghOrgSchema = {
 "@context": "https://schema.org",
 "@type": "Organization",
 "@id": `${siteUrl}/ofogh-plus#org`,
 name: "افق پلاس",
 alternateName: ["Ofogh Plus", "نرم‌افزار حسابداری افق پلاس", "Ofoghplus"],
 url: pageUrl,
 logo: {
 "@type": "ImageObject",
 url: logoUrl,
 },
 description:
 "افق پلاس سازندهٔ رنتال (سیستم‌عامل مدیریت اجاره تجهیزات) و نرم‌افزار حسابداری افق پلاس است؛ شرکت نرم‌افزاری ایرانی مستقر در شیراز، متمرکز بر دیجیتالی‌سازی شرکت‌های اجاره‌ای.",
 foundingDate: "2023",
 founder: {
 "@type": "Person",
 name: "حمیدرضا افشار",
 jobTitle: "بنیان‌گذار و مدیرعامل افق پلاس",
 },
 sameAs: [],
 // NAP — هماهنگ با فوتر سایت و LocalBusiness سراسری (lib/seo.ts)
 address: {
 "@type": "PostalAddress",
 addressCountry: "IR",
 addressRegion: "فارس",
 addressLocality: BUSINESS_CITY,
 },
 telephone: BUSINESS_PHONE,
 contactPoint: {
 "@type": "ContactPoint",
 contactType: "customer support",
 telephone: BUSINESS_PHONE,
 availableLanguage: ["Persian"],
 url: pageUrl,
 },
 areaServed: { "@type": "Country", name: "ایران" },
 };

 const breadcrumbSchema = {
 "@context": "https://schema.org",
 "@type": "BreadcrumbList",
 "@id": `${pageUrl}#breadcrumb`,
 itemListElement: [
 { "@type": "ListItem", position: 1, name: "خانه", item: siteUrl },
 { "@type": "ListItem", position: 2, name: "درباره افق پلاس", item: pageUrl },
 ],
 };

 return (
 <>
 {/* TASK-3: سطوح سینمایی این صفحه (هیرو/CTA/فوتر) با l8-cinema عمداً در «هر دو مُد»
     تیره نگه داشته می‌شوند — همان ظاهر قبلی؛ متن‌های سفید داخلش معتبر می‌مانند */}
 <div className="l8-cinema flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
 <LandingNavbar />

 <main className="flex-1">
 {/* ─────────── هیرو — تیرهٔ سینمایی هم‌راستا با لندینگ v8 ─────────── */}
 <section id="hero" aria-labelledby="hero-title" className="l8-hero relative scroll-mt-24 overflow-hidden pb-14 pt-24 sm:pb-20 sm:pt-32">
 <div className="l8-noise absolute inset-0 opacity-[0.035] mix-blend-overlay" aria-hidden="true" />
 <div className="l8-aur-1 -top-44 right-[5%] hidden h-[30rem] w-[30rem] blur-3xl md:block" aria-hidden="true" />
 <div className="l8-aur-2 -bottom-36 left-[3%] hidden h-[26rem] w-[26rem] blur-3xl md:block" aria-hidden="true" />
 <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" aria-hidden="true" />

 <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <div className="mx-auto max-w-3xl text-center">
 <Reveal>
 <span className="l8-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold text-teal-200">
 <span className="l8-dot h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
 سازندهٔ رنتال و نرم‌افزار حسابداری افق پلاس
 </span>
 </Reveal>
 <Reveal delay={70}>
 <h1 id="hero-title" className="mt-4 text-balance text-[clamp(2.2rem,5.6vw,4rem)] font-black leading-[1.12] tracking-tight text-white">
 درباره <span className="l8-grad-text">افق پلاس</span>
 </h1>
 </Reveal>
 <Reveal delay={140}>
 <p className="mx-auto mt-4 max-w-2xl text-pretty text-[14.5px] leading-8 text-white/70 sm:text-base sm:leading-8">
 افق پلاس یک شرکت نرم‌افزاری ایرانی است که از سال ۱۴۰۲ در شیراز، ابزار مالی و عملیاتی
 شرکت‌های اجارهٔ تجهیزات را می‌سازد — از نرم‌افزار حسابداری افق پلاس تا سیستم‌عامل
 مدیریت اجاره رنتال.
 </p>
 </Reveal>
 <Reveal delay={200}>
 <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
 <Link
 href="/auth?start=trial"
 className="l8-btn-primary l8-shine group inline-flex h-12 items-center gap-2.5 rounded-2xl px-7 text-[14.5px] font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
 >
 <Play className="h-4.5 w-4.5" aria-hidden="true" />
 شروع رایگان ۷ روزه
 <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
 </Link>
 <Link
 href="/pricing"
 className="inline-flex h-12 items-center gap-2.5 rounded-2xl border border-white/20 bg-white/5 px-7 text-[14.5px] font-bold text-white backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
 >
 مشاهدهٔ تعرفه‌ها
 </Link>
 </div>
 <p className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] font-semibold text-white/70">
 <span className="flex items-center gap-2">
 <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
 بدون کارت بانکی
 </span>
 <span className="flex items-center gap-2">
 <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
 ضمانت بازگشت ۱۴ روزه
 </span>
 <span className="flex items-center gap-2">
 <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
 پشتیبانی فارسی
 </span>
 </p>
 </Reveal>
 </div>
 </div>
 </section>

 <div className="l8-fade-band" aria-hidden="true" />

 {/* ─────────── معرفی ─────────── */}
 <section aria-labelledby="intro-title" className="py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
 <Reveal>
 <div>
 <p className="flex w-fit items-center gap-2 rounded-full border border-teal-500/25 bg-teal-500/10 px-4 py-1.5 text-[12px] font-bold text-teal-700 dark:text-teal-300">
 <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
 معرفی شرکت
 </p>
 <h2 id="intro-title" className="mt-4 text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 افق پلاس کیست؟
 </h2>
 <div className="mt-5 space-y-4 text-[15px] leading-8 text-foreground/80 sm:text-base">
 <p>
 افق پلاس سازندهٔ محصول <strong className="font-bold text-foreground">رنتال</strong> است؛
 سیستم‌عامل مدیریت اجاره تجهیزات که برای شرکت‌های ایرانیِ اجاره‌دهندهٔ ماشین‌آلات
 ساختمانی، تجهیزات رویداد و مجالس، تجهیزات پزشکی، دوربین و تولید محتوا، ژنراتور و
 ابزار صنعتی ساخته شده است.
 </p>
 <p>
 هستهٔ اولیهٔ این شرکت، <strong className="font-bold text-foreground">نرم‌افزار حسابداری افق پلاس</strong> بود:
 ماژول مالی کامل با دفاتر قانونی، فاکتور و فروش، اتصال به سامانه مودیان، انبار و
 گزارش‌ساز. تجربهٔ کار با شرکت‌های اجاره‌ای نشان داد مشکل اصلی این صنعت، «دوگانگیِ
 سیستم اجاره و سیستم حسابداری» است — و پاسخ افق پلاس، ترکیب هر دو در یک
 سیستم‌عامل واحد (رنتال) شد.
 </p>
 <p>
 امروز محصول افق پلاس در ناوگان‌های تک‌شعبه تا چندشعبه، از اجاره‌خانه‌های کوچک تا
 شرکت‌های چند-انباری، استفاده می‌شود.
 </p>
 </div>
 </div>
 </Reveal>
 <Reveal delay={100}>
 <div className="grid gap-4 sm:grid-cols-2">
 {[
 { icon: FileSignature, title: "قرارداد و ودیعه", desc: "چرخهٔ کامل اجاره از رزرو تا تسویه، بومی‌سازی‌شده" },
 { icon: Landmark, title: "حسابداری قانونی", desc: "دفاتر، تراز و صورتحساب مودیان در یک سیستم" },
 { icon: QrCode, title: "عملیات میدانی", desc: "تحویل و بازگشت با QR و چک‌لیست وضعیت" },
 { icon: TrendingUp, title: "تصمیم با عدد", desc: "سود و بهره‌وری هر تجهیز، نه حدس و گمان" },
 ].map((f) => (
 <div key={f.title} className="rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
 <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
 <f.icon className="h-5 w-5" aria-hidden="true" />
 </span>
 <p className="mt-3 text-sm font-bold text-foreground">{f.title}</p>
 <p className="mt-1.5 text-xs leading-6 text-muted-foreground">{f.desc}</p>
 </div>
 ))}
 </div>
 </Reveal>
 </div>
 </div>
 </section>

 {/* ─────────── تاریخچه و مأموریت ─────────── */}
 <section aria-labelledby="history-title" className="border-y border-border bg-secondary/40 py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <Reveal>
 <div className="mx-auto max-w-2xl text-center">
 <p className="mx-auto flex w-fit items-center gap-2 rounded-full border border-teal-500/25 bg-teal-500/10 px-4 py-1.5 text-[12px] font-bold text-teal-700 dark:text-teal-300">
 <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
 تاریخچه و مأموریت
 </p>
 <h2 id="history-title" className="mt-4 text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 از حسابداری افق پلاس تا سیستم‌عامل اجاره
 </h2>
 <p className="mt-4 text-[15px] leading-8 text-muted-foreground">
 مأموریت ما روشن است: حذف کار دستی از مدیریت شرکت‌های اجاره‌ای ایران — هر رزرو،
 قرارداد و فاکتور باید بدون واسطه به سند مالی برسد.
 </p>
 </div>
 </Reveal>
 <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
 {TIMELINE.map((t, i) => (
 <Reveal key={t.title} delay={i * 80}>
 <article className="relative h-full rounded-2xl border border-border bg-card p-5">
 <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-black text-primary">
 {t.year}
 </span>
 <h3 className="mt-3 text-sm font-bold text-foreground">{t.title}</h3>
 <p className="mt-2 text-xs leading-6 text-muted-foreground">{t.desc}</p>
 </article>
 </Reveal>
 ))}
 </div>
 </div>
 </section>

 {/* ─────────── محصولات ─────────── */}
 <section aria-labelledby="products-title" className="py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <Reveal>
 <div className="mx-auto max-w-2xl text-center">
 <h2 id="products-title" className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 محصولات افق پلاس
 </h2>
 <p className="mt-4 text-[15px] leading-8 text-muted-foreground">
 دو روی یک سکه: سیستم اجاره و ماژول حسابداری — در یک پایگاه دادهٔ واحد.
 </p>
 </div>
 </Reveal>
 <div className="mt-10 grid gap-6 lg:grid-cols-2">
 {PRODUCTS.map((p, i) => (
 <Reveal key={p.title} delay={i * 100}>
 <article className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:p-8">
 <div className="flex items-center gap-3">
 <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
 <p.icon className="h-6 w-6" aria-hidden="true" />
 </span>
 <h3 className="text-base font-black leading-snug text-foreground sm:text-lg">{p.title}</h3>
 </div>
 <p className="mt-4 text-sm leading-7 text-foreground/80 sm:text-[15px] sm:leading-8">{p.desc}</p>
 <ul className="mt-5 space-y-2.5 rounded-xl border border-border bg-muted/30 p-4">
 {p.points.map((pt) => (
 <li key={pt} className="flex items-start gap-2 text-[13px] leading-6 text-foreground/85">
 <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
 {pt}
 </li>
 ))}
 </ul>
 <div className="mt-auto pt-6">
 <Link
 href={p.href}
 prefetch={false}
 className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-all hover:-translate-y-0.5 hover:bg-primary/90"
 >
 {p.cta}
 <ArrowLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 </div>
 </article>
 </Reveal>
 ))}
 </div>
 </div>
 </section>

 {/* ─────────── چرا افق پلاس ─────────── */}
 <section aria-labelledby="why-title" className="border-y border-border bg-secondary/40 py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <Reveal>
 <div className="mx-auto max-w-2xl text-center">
 <h2 id="why-title" className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 چرا افق پلاس؟
 </h2>
 <p className="mt-4 text-[15px] leading-8 text-muted-foreground">
 شش اصل که هر تصمیم محصول ما را شکل می‌دهد.
 </p>
 </div>
 </Reveal>
 <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
 {VALUES.map((v, i) => (
 <Reveal key={v.title} delay={i * 60}>
 <article className="h-full rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
 <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
 <v.icon className="h-5 w-5" aria-hidden="true" />
 </span>
 <h3 className="mt-3 text-sm font-bold text-foreground">{v.title}</h3>
 <p className="mt-2 text-xs leading-6 text-muted-foreground">{v.desc}</p>
 </article>
 </Reveal>
 ))}
 </div>
 </div>
 </section>

 {/* ─────────── آمار و اعتماد ─────────── */}
 <section aria-labelledby="stats-title" className="py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <Reveal>
 <div className="mx-auto max-w-2xl text-center">
 <h2 id="stats-title" className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 آمار و اعتماد
 </h2>
 <p className="mt-4 text-[15px] leading-8 text-muted-foreground">
 اعدادی که کاربران افق پلاس ساخته‌اند — نه شعار تبلیغاتی.
 </p>
 </div>
 </Reveal>
 <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
 {STATS.map((s, i) => (
 <Reveal key={s.label} delay={i * 70}>
 <div className="rounded-2xl border border-border bg-card p-5 text-center sm:p-6">
 <p className="text-2xl font-black text-primary sm:text-3xl" dir="rtl">
 <CountUp to={s.value} decimals={s.decimals} suffix={s.suffix} />
 </p>
 <p className="mt-2 text-xs font-semibold text-muted-foreground sm:text-[13px]">{s.label}</p>
 </div>
 </Reveal>
 ))}
 </div>
 </div>
 </section>

 {/* ─────────── مقالات حسابداری و مالی (لینک داخلی v61) ─────────── */}
 <section aria-labelledby="articles-title" className="border-y border-border bg-secondary/40 py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <Reveal>
 <div className="mx-auto max-w-2xl text-center">
 <h2 id="articles-title" className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 دانش‌نامهٔ حسابداری و مالی
 </h2>
 <p className="mt-4 text-[15px] leading-8 text-muted-foreground">
 تجربهٔ سال‌ها حسابداری و مشاورهٔ شرکت‌های ایرانی، قلم‌به‌قلم در مقالات زیر —
 همان منابعی که حسابداران و مدیران مالی هر روز می‌خوانند.
 </p>
 </div>
 </Reveal>
 <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
 {ACCOUNTING_POSTS.map((post, i) => (
 <Reveal key={post.slug} delay={Math.min(i * 50, 250)}>
 <Link
 href={`/blog/${post.slug}`}
 className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
 >
 <span className="inline-flex w-fit items-center rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
 {post.categoryLabel}
 </span>
 <h3 className="mt-3 text-sm font-bold leading-7 text-foreground transition-colors group-hover:text-primary">
 {post.title}
 </h3>
 <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-bold text-primary">
 خواندن مقاله
 <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
 </span>
 </Link>
 </Reveal>
 ))}
 </div>
 <Reveal>
 <div className="mt-8 text-center">
 <Link
 href="/blog"
 className="inline-flex h-11 items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-6 text-sm font-bold text-primary transition-all hover:bg-primary/10"
 >
 همهٔ {ACCOUNTING_TOTAL.toLocaleString("fa-IR")} مقالهٔ حسابداری، مالیات و مالی
 <ArrowLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 </div>
 </Reveal>
 </div>
 </section>

 {/* ─────────── تماس و آدرس + CTA ─────────── */}
 <section aria-labelledby="contact-title" className="border-t border-border bg-secondary/40 py-14 sm:py-20">
 <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
 <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
 <Reveal>
 <div>
 <h2 id="contact-title" className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
 تماس با افق پلاس
 </h2>
 <p className="mt-4 text-[15px] leading-8 text-muted-foreground">
 برای دمو، سوال دربارهٔ پلن‌ها یا پیگیری پشتیبانی، از راه‌های زیر با ما در
 ارتباط باشید. تیم پشتیبانی فارسی شنبه تا پنجشنبه، ۹ صبح تا ۹ شب پاسخگوست.
 </p>
 <ul className="mt-6 space-y-3 text-sm">
 <li className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
 <Headset className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
 <span>
 تلفن پشتیبانی:{" "}
 <a href={`tel:${CONTACT.phoneRaw}`} dir="ltr" className="font-bold text-foreground transition-colors hover:text-primary">
 {CONTACT.phoneDisplay}
 </a>
 <span className="text-muted-foreground"> (۹ تا ۲۱)</span>
 </span>
 </li>
 <li className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
 <Sparkles className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
 <span>
 ایمیل:{" "}
 <a href="mailto:support@rentalos.ir" dir="ltr" className="font-bold text-foreground transition-colors hover:text-primary">
 support@rentalos.ir
 </a>
 </span>
 </li>
 <li className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
 <Building2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
 <span>
 دفتر مرکزی: ایران، {BUSINESS_CITY} — استان فارس
 <span className="text-muted-foreground"> (پشتیبانی و فروش در سراسر کشور، به‌صورت آنلاین)</span>
 </span>
 </li>
 </ul>
 </div>
 </Reveal>
 <Reveal delay={100}>
 <div className="l8-cta-panel relative overflow-hidden rounded-[2rem] p-8 text-center sm:p-10">
 <h3 className="text-xl font-black text-white sm:text-2xl">افق پلاس را همین امروز امتحان کنید</h3>
 <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-7 text-white/75">
 ۷ روز رایگان، بدون کارت بانکی — کل سیستم اجاره و حسابداری با دادهٔ واقعی
 شرکت خودتان.
 </p>
 <Link
 href="/auth?start=trial"
 className="mt-6 inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-7 text-sm font-black text-[#04302c] shadow-[0_14px_36px_-10px_rgba(0,0,0,.4)] transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
 >
 ثبت‌نام رایگان
 <ArrowLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 <p className="mt-4 text-[11.5px] font-semibold text-white/70">راه‌اندازی رایگان + انتقال داده از اکسل</p>
 </div>
 </Reveal>
 </div>
 </div>
 </section>
 </main>

 {/* ─────────── فوتر ساده هم‌راستا با لندینگ ─────────── */}
 <div className="l8-fade-band-footer" aria-hidden="true" />
 <footer className="l8-footer" role="contentinfo">
 <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
 <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
 <div>
 <p className="text-[14px] font-extrabold text-white">افق پلاس</p>
 <p className="mt-1 text-[11.5px] text-white/70">سازندهٔ رنتال و نرم‌افزار حسابداری افق پلاس</p>
 </div>
 <nav aria-label="پیوندهای درباره افق پلاس" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px]">
 <Link href="/" prefetch={false} className="text-white/70 transition-colors hover:text-teal-300">
 صفحهٔ اصلی رنتال
 </Link>
 <Link href="/seo/narm-afzar-hesabdari" prefetch={false} className="text-white/70 transition-colors hover:text-teal-300">
 نرم‌افزار حسابداری افق پلاس
 </Link>
 <Link href="/pricing" prefetch={false} className="text-white/70 transition-colors hover:text-teal-300">
 تعرفه‌ها
 </Link>
 <Link href="/blog" prefetch={false} className="text-white/70 transition-colors hover:text-teal-300">
 بلاگ
 </Link>
 </nav>
 </div>
 <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-[11.5px] text-white/70 sm:flex-row">
 <p>ایران، شیراز — تلفن: {BUSINESS_PHONE_DISPLAY}</p>
 <p>
 © {new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date())} افق پلاس — تمام حقوق محفوظ است.
 </p>
 </div>
 </div>
 </footer>

 {/* JSON-LD: موجودیت افق پلاس + مسیر ناوبری */}
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ofoghOrgSchema) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
 </div>
 </>
 );
}
