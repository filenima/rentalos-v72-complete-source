import type { Metadata } from "next";
import Link from "next/link";
import { industries } from "@/lib/industry-data";
import { generateBreadcrumbSchema, generateArticleSchema, SITE_URL, generateFaqSchema, type FaqItem } from "@/lib/seo";
import { HubArticle } from "@/lib/hub-article";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
import { industriesArticleHtml, industriesFaqs } from "@/lib/hub-content/industries";
import { hubNavLinks } from "@/lib/hub-content/shared";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, Sparkles, ArrowRight, Boxes, Timer, LayoutGrid, Factory, Wrench, Zap, ArrowLeft } from "lucide-react";
// v35.7 (نقشهٔ راه ۳-۴): گت‌وی تشخیص صنف — ۳ سوال تا صفحهٔ صنف اختصاصی
import { IndustryGateway } from "@/components/seo/industry-gateway";
import { toPersianDigits } from "@/lib/persian";

const title = "نرم‌افزار اجاره تجهیزات برای هر صنعت | ۱۰ حوزه";
const description =
 "راهکار رنتال برای شرکت‌های اجاره تجهیزات: ماشین‌آلات ساختمانی، تجهیزات مجالس، فیلم‌برداری، پزشکی، ژنراتور و کمپرسور — ماژول‌های کلیدی و قالب آمادهٔ هر صنف اجاره‌ای";
const url = `${SITE_URL}/industries`;

export async function generateMetadata(): Promise<Metadata> {
 const brand = await getBrandName();
 const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent(interpolateBrand("صنایع اجاره رنتال", brand))}&type=listing`;
 return {
 title,
 description: interpolateBrand(description, brand),
 keywords: [
 "نرم افزار اجاره تجهیزات صنایع",
 "سیستم اجاره ماشین آلات ساختمانی",
 "نرم افزار اجاره تجهیزات مجالس",
 "اجاره تجهیزات فیلم برداری",
 "اجاره تجهیزات پزشکی",
 "رنتال",
 ].map((k) => interpolateBrand(k, brand)),
 alternates: { canonical: url },
 openGraph: { title, description: interpolateBrand(description, brand), url, type: "website", locale: "fa_IR", siteName: interpolateBrand("رنتال", brand), images: [{ url: ogImage, width: 1200, height: 630, alt: title }] },
 twitter: { card: "summary_large_image", title, description: interpolateBrand(description, brand), images: [ogImage] },
 robots: { index: true, follow: true },
 };
}

const itemListSchema = {
 "@context": "https://schema.org",
 "@type": "ItemList",
 name: "صنایع اجاره تجهیزات رنتال",
 numberOfItems: industries.length,
 itemListElement: industries.map((ind, i) => ({
 "@type": "ListItem",
 position: i + 1,
 name: ind.name,
 url: `${SITE_URL}/industries/${ind.slug}`,
 })),
};

const breadcrumbSchema = generateBreadcrumbSchema([
 { name: "خانه", url: SITE_URL },
 { name: "صنایع", url },
]);

const articleSchema = generateArticleSchema({
 title: "نرم‌افزار اجاره تجهیزات برای هر صنعت — راهنمای جامع حوزه‌به‌حوزه",
 description,
 url,
 image: "/images/hero-industries.avif",
 datePublished: "2025-09-12T08:00:00+03:30",
 dateModified: "2026-11-04T08:00:00+03:30",
 section: "صنایع",
 keywords: ["نرم‌افزار اجاره تجهیزات برای کسب و کار", "صنایع اجاره تجهیزات", "رنتال"],
 canonicalUrl: url,
});

const faqSchema = generateFaqSchema(industriesFaqs as FaqItem[]);

export default async function IndustriesPage() {
 const brand = await getBrandName();
 return (
 <div className="flex min-h-screen flex-col bg-background" dir="rtl">
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" prefetch={false}>
 <ArrowRight className="h-4 w-4" />
 صفحه اصلی
 </Link>
 <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
 <Sparkles className="h-3.5 w-3.5" />
 </span>
 <span className="text-sm font-bold">{brand}</span>
 </Link>
 </div>
 </header>

 <main className="flex-1">
 {/* ── v60: هیرو تیرهٔ سینمایی — گرادیان مش + گرید نقطه‌ای + شفق + الگوی آیکون ── */}
 <section className="sub-hero relative overflow-hidden">
 <div className="sub-hero-grid" aria-hidden="true">
 <div className="sub-hero-grid-move" />
 </div>
 <div className="sub-aur sub-aur-1 -top-36 right-[8%] hidden h-[22rem] w-[22rem] blur-3xl md:block" aria-hidden="true" />
 <div className="sub-aur sub-aur-2 -bottom-28 left-[5%] hidden h-[19rem] w-[19rem] blur-3xl md:block" aria-hidden="true" />
 {/* الگوی آیکون‌های بزرگ کم‌رنگ صنایع — تزئینی و سرور-رندر */}
 <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
 <Factory className="absolute -right-6 top-14 h-44 w-44 rotate-6 text-white/[0.05]" strokeWidth={1} />
 <Boxes className="absolute left-[10%] top-28 h-32 w-32 -rotate-6 text-white/[0.045]" strokeWidth={1} />
 <Wrench className="absolute right-[28%] bottom-12 h-24 w-24 text-white/[0.04]" strokeWidth={1} />
 <Zap className="absolute left-[30%] bottom-16 h-20 w-20 text-white/[0.035]" strokeWidth={1} />
 </div>
 <div className="sub-hero-fade" aria-hidden="true" />

 <div className="relative mx-auto w-full max-w-4xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
 {/* Breadcrumb */}
 <nav aria-label="مسیر" className="flex items-center gap-1 text-xs text-slate-400">
 <Link href="/" prefetch={false} className="transition-colors hover:text-white">خانه</Link>
 <ChevronLeft className="h-3 w-3" aria-hidden="true" />
 <span className="font-semibold text-teal-200">صنایع</span>
 </nav>

 {/* Badge */}
 <div className="mt-6">
 <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-xs font-bold text-teal-100 shadow-sm backdrop-blur-md">
 <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
 راهکار حوزه‌به‌حوزهٔ صنایع اجاره‌ای
 </span>
 </div>

 {/* H1 — همان متن سئو */}
 <h1 className="mt-5 max-w-3xl text-balance text-3xl font-extrabold leading-[1.25] tracking-tight text-white sm:text-4xl">
 نرم‌افزار اجاره تجهیزات برای کسب‌وکار شما —{" "}
 <span className="sub-grad-text relative inline-block">
 حوزه‌به‌حوزه
 <span aria-hidden="true" className="absolute -bottom-1.5 right-0 h-1.5 w-full rounded-full bg-gradient-to-l from-emerald-400/80 to-teal-400/50" />
 </span>
 </h1>
 <p className="mt-6 max-w-2xl text-[15px] leading-8 text-slate-300 sm:text-lg sm:leading-9">
 {interpolateBrand("رنتال با ماژول‌های تخصصی و قالب آمادهٔ هر صنف اجاره‌ای، راهکار مدیریت اجاره تجهیزات برای کسب‌وکار شما", brand)}
 </p>

 {/* آمارچه‌ها — از دادهٔ واقعی */}
 <div className="mt-8 flex flex-wrap items-center gap-2.5">
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <LayoutGrid className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 {toPersianDigits(industries.length)} حوزهٔ صنفی
 </span>
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <Boxes className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 قالب آماده برای هر صنف
 </span>
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <Timer className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 ۷ روز آزمایش رایگان
 </span>
 </div>

 {/* CTAها */}
 <div className="mt-9 flex flex-col gap-2.5 sm:flex-row sm:items-center">
 <Link
 href="/pricing"
 prefetch={false}
 className="inline-flex h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 px-7 text-[15px] font-extrabold text-white shadow-lg shadow-emerald-500/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/35 active:scale-[.98]"
 >
 شروع آزمایش رایگان ۷ روزه
 <ArrowLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 <Link
 href="#industries-grid"
 className="inline-flex h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/[0.08] px-6 text-sm font-bold text-white/95 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/[0.14]"
 >
 مرور صنایع
 </Link>
 </div>
 </div>
 </section>

 {/* v35.7 (۳-۴): گت‌وی تشخیص صنف — بالای شبکهٔ صنایع (شمولیت قیف) */}
 <IndustryGateway />

 {/* ── شبکهٔ صنایع ── */}
 <section id="industries-grid" className="border-t border-border py-14 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <div className="mb-8 flex items-center gap-3">
 <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary">
 <LayoutGrid className="h-5 w-5" aria-hidden="true" />
 </span>
 <div>
 <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">حوزه‌های صنفی با راهکار آماده</h2>
 <p className="mt-1 text-sm leading-7 text-muted-foreground">ماژول‌های کلیدی هر صنف اجاره‌ای و قالب آمادهٔ راه‌اندازی سریع.</p>
 </div>
 </div>
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
 {industries.map((ind) => {
 const Icon = ind.icon;
 return (
 <Link key={ind.slug} href={`/industries/${ind.slug}`} prefetch={false} className="group">
 {/* v35.7: کارت صنف با زبان طراحی هماهنگ گت‌وی — نوار لهجه + آیکون گرادیانی + لیفت */}
 <Card className="relative h-full overflow-hidden transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-primary/40 group-hover:shadow-xl group-hover:shadow-primary/10">
 <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-emerald-500 via-teal-400 to-amber-400 opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
 <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1px)", backgroundSize: "18px 18px", color: "rgb(16 185 129 / 0.06)", maskImage: "radial-gradient(ellipse 80% 70% at 50% 0%, black, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 0%, black, transparent 75%)" }} aria-hidden="true" />
 <CardHeader>
 <div className="flex items-center gap-3">
 <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary transition-transform duration-300 group-hover:scale-105">
 <Icon className="h-5 w-5" />
 </div>
 <CardTitle className="text-base font-bold transition-colors group-hover:text-primary">{ind.name}</CardTitle>
 </div>
 </CardHeader>
 <CardContent>
 <p className="text-sm leading-relaxed text-muted-foreground line-clamp-3">{ind.description}</p>
 <div className="mt-3 flex flex-wrap gap-1.5">
 {ind.recommendedModules.slice(0, 3).map((mod) => (
 <Badge key={mod} variant="outline" className="border-border/70 bg-background/40 text-[10px] transition-colors group-hover:border-primary/25 group-hover:text-foreground">{mod}</Badge>
 ))}
 </div>
 <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary opacity-0 transition-all duration-300 group-hover:translate-x-[-4px] group-hover:opacity-100">
 مشاهدهٔ راهکار
 <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
 </div>
 </CardContent>
 </Card>
 </Link>
 );
 })}
 </div>
 </div>
 </section>

 {/* ── CTA — پنل گرادیانی با هاله ── */}
 <section className="border-y border-border bg-muted/40 py-14 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-l from-primary/10 via-emerald-500/5 to-teal-500/10 p-6 sm:p-10">
 <div aria-hidden="true" className="pointer-events-none absolute -top-20 right-[10%] h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
 <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-[8%] h-52 w-52 rounded-full bg-teal-400/10 blur-3xl" />
 <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
 <div>
 <p className="text-lg font-extrabold text-foreground">صنعت خود را نیافتید؟</p>
 <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{interpolateBrand("رنتال قابل سفارشی‌سازی برای هر صنف اجاره‌ای است — با پشتیبانی رایگان راه‌اندازی", brand)}</p>
 </div>
 <Link href="/pricing" prefetch={false} className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/35">
 شروع آزمایش رایگان ۷ روزه
 <ChevronLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 </div>
 </div>
 </div>
 </section>

 {/* ===== محتوای بلند سئو: ۴۰۰۰+ کلمه + فهرست مطالب + FAQ + CTA ===== */}
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <HubArticle html={industriesArticleHtml} faqs={industriesFaqs} faqTitle="پرسش‌های متداول دربارهٔ نرم‌افزار اجاره تجهیزات صنایع" />
 </div>

 {/* Hub nav — کارت‌های ادامهٔ مسیر */}
 <div className="mx-auto mt-12 w-full max-w-4xl border-t border-border px-4 pb-16 pt-10 sm:px-6 lg:px-8">
 <h2 className="text-lg font-extrabold text-foreground">{interpolateBrand("ادامهٔ مسیر شما در رنتال", brand)}</h2>
 <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
 {hubNavLinks("/industries").map((l) => (
 <Link key={l.href} href={l.href} prefetch={false} className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
 {l.title}
 <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-all group-hover:-translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
 </Link>
 ))}
 </div>
 </div>
 </main>

 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
 <p>{brand} — تمامی حقوق محفوظ است.</p>
 <div className="flex items-center gap-3">
 <Link href="/" prefetch={false} className="font-medium text-primary transition-colors hover:text-primary/80">صفحه اصلی</Link>
 <Link href="/features" prefetch={false} className="transition-colors hover:text-foreground">امکانات</Link>
 </div>
 </div>
 </footer>

 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(itemListSchema), brand) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(faqSchema), brand) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(articleSchema), brand) }} />
 </div>
 );
}
