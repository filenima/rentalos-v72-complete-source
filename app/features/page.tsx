import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { landingFeatures } from "@/lib/landing-config";
import {
 generateBreadcrumbSchema,
 generateFaqSchema,
 generateArticleSchema,
 SITE_URL,
 type FaqItem,
} from "@/lib/seo";
import { toPersianDigits } from "@/lib/persian";
import { HubArticle } from "@/lib/hub-article";
import { featuresArticleHtml, featuresFaqs } from "@/lib/hub-content/features";
import { hubNavLinks } from "@/lib/hub-content/shared";
import {
 Card,
 CardHeader,
 CardTitle,
 CardDescription,
 CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ChevronLeft, Sparkles } from "lucide-react";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";

// ============ Metadata ============
// REBRAND(رنتال): دامنهٔ اجاره تجهیزات — قالب layout «| رنتال» را می‌افزاید
const PAGE_TITLE = "امکانات نرم‌افزار اجاره تجهیزات | ماژول‌های رنتال";
const PAGE_DESCRIPTION =
 "راهنمای جامع امکانات رنتال: مدیریت تجهیزات و ناوگان، رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و بازگشت، تعمیرات و بهره‌وری سرمایه — ۷ روز رایگان تست کنید.";
export async function generateMetadata(): Promise<Metadata> {
 const brand = await getBrandName();
 const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent(
 interpolateBrand("امکانات رنتال", brand)
 )}&description=${encodeURIComponent(
 interpolateBrand("ماژول‌های مدیریت اجاره تجهیزات", brand)
 )}&type=features`;
 return {
 // FIX(T5-SEO): absolute — عنوان خودش «رنتال» دارد؛ قالب layout برند را
 // دوباره نمی‌چسباند (جلوگیری از «... | رنتال | رنتال»).
 title: { absolute: interpolateBrand(PAGE_TITLE, brand) },
 description: interpolateBrand(PAGE_DESCRIPTION, brand),
 keywords: [
 "نرم افزار اجاره تجهیزات",
 "امکانات سیستم اجاره تجهیزات",
 "مدیریت رزرو اجاره",
 "قرارداد اجاره تجهیزات",
 "مدیریت ودیعه",
 "تعمیرات تجهیزات اجاره‌ای",
 "بهره وری سرمایه",
 "مدیریت ناوگان اجاره",
 "رنتال",
 ].map((k) => interpolateBrand(k, brand)),
 authors: [{ name: interpolateBrand("رنتال", brand) }],
 alternates: {
 canonical: `${SITE_URL}/features`,
 },
 openGraph: {
 title: interpolateBrand(PAGE_TITLE, brand),
 description: interpolateBrand(PAGE_DESCRIPTION, brand),
 url: `${SITE_URL}/features`,
 siteName: interpolateBrand("رنتال", brand),
 images: [
 {
 url: ogImage,
 width: 1200,
 height: 630,
 alt: interpolateBrand("امکانات رنتال — ماژول‌های مدیریت اجاره تجهیزات", brand),
 },
 ],
 locale: "fa_IR",
 type: "website",
 },
 twitter: {
 card: "summary_large_image",
 title: interpolateBrand(PAGE_TITLE, brand),
 description: interpolateBrand(PAGE_DESCRIPTION, brand),
 images: [ogImage],
 creator: "@rentalos",
 },
 robots: {
 index: true,
 follow: true,
 googleBot: {
 index: true,
 follow: true,
 "max-image-preview": "large",
 "max-snippet": -1,
 },
 },
 };
}

// ============ JSON-LD Schemas ============
// نکته سئو: SoftwareApplication به‌صورت سراسری از طریق StructuredData در
// app/layout.tsx تزریق می‌شود. اینجا BreadcrumbList و FAQPage و Article اضافه می‌شوند.

const breadcrumbSchema = generateBreadcrumbSchema([
 { name: "خانه", url: SITE_URL },
 { name: "امکانات", url: `${SITE_URL}/features` },
]);

const articleSchema = generateArticleSchema({
 title: "امکانات نرم‌افزار اجاره تجهیزات رنتال — بررسی تفصیلی ماژول‌ها",
 description: PAGE_DESCRIPTION,
 url: `${SITE_URL}/features`,
 image: "/images/hero-dashboard.avif",
 datePublished: "2025-09-10T08:00:00+03:30",
 dateModified: "2026-11-04T08:00:00+03:30",
 section: "امکانات",
 keywords: ["نرم‌افزار اجاره تجهیزات", "امکانات سیستم اجاره تجهیزات", "مدیریت رزرو اجاره", "قرارداد اجاره", "رنتال"],
 canonicalUrl: `${SITE_URL}/features`,
});

const faqSchema = generateFaqSchema(featuresFaqs as FaqItem[]);

// ============ Page Component ============
export default async function FeaturesPage() {
 const brand = await getBrandName();
 return (
 <div className="flex min-h-screen flex-col bg-background" dir="rtl">
 {/* Header */}
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link
 href="/"
 className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
 prefetch={false}
 >
 <ArrowRight className="h-4 w-4" />
 بازگشت به صفحه اصلی
 </Link>
 <Link
 href="/"
 className="inline-flex items-center gap-2"
 prefetch={false}
 >
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
 <Sparkles className="h-3.5 w-3.5" />
 </span>
 <span className="text-sm font-bold">{interpolateBrand("هوش", brand)}</span>
 </Link>
 </div>
 </header>

 <main className="flex-1">
 {/* Hero */}
 <section className="border-b border-border bg-gradient-to-b from-primary/5 to-background">
 <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
 {/* Breadcrumb */}
 <nav
 aria-label="مسیر"
 className="mb-6 flex items-center gap-1 text-xs text-muted-foreground"
 >
 <Link
 href="/"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 خانه
 </Link>
 <ChevronLeft className="h-3 w-3" />
 <span className="text-foreground">امکانات</span>
 </nav>

 <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl mb-6">
 <Image src="/images/hero-dashboard.avif" alt={interpolateBrand("امکانات رنتال — نرم‌افزار اجاره تجهیزات", brand)} fill className="object-cover" priority sizes="(max-width: 768px) 100vw, 800px" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
 <div className="absolute bottom-0 inset-x-0 p-5 text-white">
 <h1 className="text-2xl font-extrabold drop-shadow-lg sm:text-3xl">{interpolateBrand("امکانات نرم‌افزار اجاره تجهیزات رنتال", brand)}</h1>
 <p className="mt-1 text-sm opacity-90 drop-shadow-md sm:text-base">سیستم‌عامل مدیریت اجاره تجهیزات با {toPersianDigits(16)} ماژول تخصصی — از رزرو و تقویم اجاره تا قرارداد، ودیعه، تعمیرات و بهره‌وری سرمایه</p>
 </div>
 </div>
 </div>
 </section>

 {/* Features Grid */}
 <section className="py-12 sm:py-16">
 <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
 <h2 className="mb-6 text-2xl font-bold text-foreground">{interpolateBrand("ماژول‌های مدیریت اجاره تجهیزات در یک نگاه", brand)}</h2>
 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
 {landingFeatures.map((feature) => {
 const Icon = feature.icon;
 return (
 <Card
 key={feature.id}
 className={`group relative overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5 ${
 feature.highlight
? "border-primary/30 bg-primary/[0.02]"
: ""
 }`}
 >
 {feature.highlight && (
 <div className="absolute left-0 top-0 h-full w-1 bg-primary" />
 )}
 <CardHeader className="pb-2">
 <div className="flex items-start justify-between gap-2">
 <div
 className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
 feature.highlight
? "bg-primary text-primary-foreground"
: "bg-primary/10 text-primary"
 }`}
 >
 <Icon className="h-5 w-5" />
 </div>
 {feature.highlight && (
 <Badge
 variant="default"
 className="shrink-0 text-[10px]"
 >
 محبوب
 </Badge>
 )}
 </div>
 <CardTitle className="mt-3 text-base font-bold">
 {feature.title}
 </CardTitle>
 </CardHeader>
 <CardContent className="pt-0">
 <CardDescription className="leading-relaxed">
 {feature.description}
 </CardDescription>
 </CardContent>
 </Card>
 );
 })}
 </div>
 </div>
 </section>

 {/* Feature Showcase — تصاویر ماژول‌ها — R14-F: cv-auto (رندر تنبل زیر تاخور) */}
 <section className="cv-auto border-y border-border bg-muted/30 py-12 sm:py-16">
 <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
 <h2 className="text-2xl font-bold text-foreground text-center sm:text-3xl">
 نگاهی از نزدیک به ماژول‌ها
 </h2>
 <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground text-center sm:text-base">
 هر ماژول با دقت برای نیازهای کسب‌وکارهای ایرانی طراحی شده است
 </p>

 <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
 {[
 { src: "/images/cta-warehouse.avif", title: "رزرو و تقویم اجاره", desc: "قفل بازهٔ هر تجهیز و جلوگیری از رزرو تکراری (دوبل‌رزرو)" },
 { src: "/images/inventory-warehouse.avif", title: "مدیریت ناوگان و شعب", desc: "وضعیت آماده/اجاره/تعمیر هر دستگاه در چند شعبه و انبار" },
 { src: "/images/invoice-management.avif", title: "قرارداد و صورتحساب مودیان", desc: "قرارداد اجارهٔ چاپی از روی هر رزرو + ارسال صورتحساب الکترونیکی" },
 { src: "/images/cta-events-v4.avif", title: "تحویل، بازگشت و ودیعه", desc: "چک‌لیست وضعیت، عکس و امضا + رسید ودیعه و تسویهٔ خسارت" },
 { src: "/images/ai-assistant.avif", title: "بهره‌وری سرمایه", desc: "نرخ استفاده، روزهای خواب و سود هر تجهیز پس از کسر تعمیرات" },
 { src: "/images/mobile-app.avif", title: "اپ موبایل و QR تجهیزات", desc: "ثبت میدانی تحویل/بازگشت و شناسایی تجهیز با اسکن QR" },
 ].map((item) => (
 <div key={item.src} className="group overflow-hidden rounded-xl border border-border/50 bg-card transition-all hover:shadow-lg hover:shadow-primary/5">
 <div className="relative aspect-[16/10] w-full overflow-hidden">
 <Image src={item.src} alt={item.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
 </div>
 <div className="p-4">
 <h3 className="text-base font-bold text-foreground">{item.title}</h3>
 <p className="mt-1 text-sm text-muted-foreground">{item.desc}</p>
 </div>
 </div>
 ))}
 </div>
 </div>
 </section>

 {/* ===== محتوای بلند سئو: ۴۰۰۰+ کلمه + فهرست مطالب + FAQ + CTA ===== */}
 <section className="cv-auto py-12 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <HubArticle html={featuresArticleHtml} faqs={featuresFaqs} faqTitle={interpolateBrand("پرسش‌های متداول دربارهٔ امکانات نرم‌افزار اجاره تجهیزات رنتال", brand)} />
 </div>
 </section>

 {/* Hub nav — لینک‌سازی داخلی به سایر صفحات هاب */}
 <section className="cv-auto border-t border-border bg-muted/30 py-10">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <h2 className="text-base font-bold text-foreground">{interpolateBrand("ادامهٔ مسیر شما در هوش", brand)}</h2>
 <div className="mt-4 flex flex-wrap gap-2">
 {hubNavLinks("features").map((l) => (
 <Link
 key={l.href}
 href={l.href}
 prefetch={false}
 className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5"
 >
 {interpolateBrand(l.title, brand)}
 </Link>
 ))}
 </div>
 </div>
 </section>
 </main>

 {/* Footer */}
 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
 <p>{interpolateBrand("هوش — تمامی حقوق محفوظ است.", brand)}</p>
 <div className="flex items-center gap-3">
 <Link
 href="/"
 prefetch={false}
 className="font-medium text-primary transition-colors hover:text-primary/80"
 >
 صفحه اصلی
 </Link>
 <Link
 href="/blog"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 بلاگ
 </Link>
 <Link
 href="/pricing"
 prefetch={false}
 className="transition-colors hover:text-foreground"
 >
 قیمت‌گذاری
 </Link>
 </div>
 </div>
 </footer>

 {/* JSON-LD — BreadcrumbList */}
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
 />
 {/* JSON-LD — FAQPage */}
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(faqSchema), brand) }}
 />
 {/* JSON-LD — Article */}
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(articleSchema), brand) }}
 />
 </div>
 );
}
