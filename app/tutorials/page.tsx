import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { tutorials } from "@/lib/tutorial-data";
import {
 generateBreadcrumbSchema,
 generateFaqSchema,
 generateArticleSchema,
 SITE_URL,
 type FaqItem,
} from "@/lib/seo";
import { HubArticle } from "@/lib/hub-article";
import { tutorialsArticleHtml, tutorialsFaqs } from "@/lib/hub-content/tutorials";
import { hubNavLinks } from "@/lib/hub-content/shared";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, Sparkles, ArrowRight, GraduationCap } from "lucide-react";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";

const title = "آموزش مدیریت اجاره تجهیزات | ویدیویی و رایگان"; // REBRAND(رنتال)
const description = "آموزش گام‌به‌گام رنتال — ثبت تجهیزات، رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و بازگشت و گزارش‌های بهره‌وری ناوگان؛ ویدیویی و متنی";
const url = `${SITE_URL}/tutorials`;

export async function generateMetadata(): Promise<Metadata> {
 const brand = await getBrandName();
 const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent(interpolateBrand("آموزش‌های رنتال", brand))}&type=listing`;
 return {
 title: interpolateBrand(title, brand), description: interpolateBrand(description, brand),
 keywords: ["آموزش اجاره تجهیزات", "آموزش رزرو", "آموزش قرارداد اجاره", "آموزش مدیریت ودیعه", "رنتال"].map((k) => interpolateBrand(k, brand)),
 alternates: { canonical: url },
 openGraph: { title: interpolateBrand(title, brand), description: interpolateBrand(description, brand), url, type: "website", locale: "fa_IR", siteName: interpolateBrand("رنتال", brand), images: [{ url: ogImage, width: 1200, height: 630, alt: interpolateBrand(title, brand) }] },
 twitter: { card: "summary_large_image", title: interpolateBrand(title, brand), description: interpolateBrand(description, brand), images: [ogImage] },
 robots: { index: true, follow: true },
 };
}

const itemListSchema = {
 "@context": "https://schema.org", "@type": "ItemList", name: "آموزش‌های رنتال", numberOfItems: tutorials.length,
 itemListElement: tutorials.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.title, url: `${SITE_URL}/tutorials/${t.slug}` })),
};
const breadcrumbSchema = generateBreadcrumbSchema([{ name: "خانه", url: SITE_URL }, { name: "آموزش‌ها", url }]);

const articleSchema = generateArticleSchema({
 title: "آموزش مدیریت اجاره تجهیزات — نقشهٔ راه کامل + آموزش‌های گام‌به‌گام رنتال",
 description,
 url,
 image: "/images/hero-accounting.avif",
 datePublished: "2025-09-10T08:00:00+03:30",
 dateModified: "2026-11-04T08:00:00+03:30",
 section: "آموزش",
 keywords: ["آموزش اجاره تجهیزات", "آموزش رزرو و تقویم اجاره", "آموزش قرارداد اجاره", "آموزش مدیریت ودیعه", "رنتال"],
 canonicalUrl: url,
});

const faqSchema = generateFaqSchema(tutorialsFaqs as FaqItem[]);

// ─── Trick #12 (راند ۱۲): Course + CourseInstance schema ───
// مجموعهٔ آموزش‌های هوش یک «مسیر یادگیری» ساخت‌یافته است → گوگل با Course
// schema آن را به‌عنوان دورهٔ آموزشی رایگان در نتایج (Rich Result) نشان می‌دهد.
// نکته‌ها:
//  - provider: نام برند داینامیک (داخل کامپوننت interpolate می‌شود)
//  - offers: دوره رایگان است → price "0" + priceCurrency "IRR"
//    (الزام گوگل: قیمت صفر باید با ارز صریح بیاید)
//  - hasCourseInstance/CourseInstance: courseMode "online" + courseWorkLoad
//    (۳ آموزش ویدیویی ۷۰ دقیقه + راهنمای متنی ۴۰۰۰+ کلمه + تمرین عملی ≈ ۱۰ ساعت)
//  - ItemList موجود دست‌نخورده می‌ماند (ترتیب درس‌ها) — این بلوک دوم است.
const courseSchema = {
 "@context": "https://schema.org",
 "@type": "Course",
 "@id": `${url}#course`,
 name: "دورهٔ رایگان آموزش مدیریت اجاره تجهیزات با رنتال",
 description:
 "مسیر یادگیری مدیریت اجاره تجهیزات با رنتال: ثبت تجهیزات و ناوگان، رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و بازگشت و گزارش بهره‌وری. آموزش رایگان، ویدیویی و گام‌به‌گام برای مدیران شرکت‌های اجاره‌ای ایرانی.",
 url,
 educationalLevel: "Beginner",
 inLanguage: "fa",
 isAccessibleForFree: true,
 provider: {
 "@type": "Organization",
 name: "رنتال",
 sameAs: SITE_URL,
 },
 offers: {
 "@type": "Offer",
 category: "Free",
 price: "0",
 priceCurrency: "IRR",
 availability: "https://schema.org/InStock",
 },
 hasCourseInstance: {
 "@type": "CourseInstance",
 courseMode: "online",
 courseWorkLoad: "PT10H",
 location: {
 "@type": "VirtualLocation",
 url,
 },
 instructor: {
 "@type": "Organization",
 name: "رنتال",
 },
 },
};

export default async function TutorialsPage() {
 const brand = await getBrandName();
 return (
 <div className="flex min-h-screen flex-col bg-background" dir="rtl">
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" prefetch={false}><ArrowRight className="h-4 w-4" /> صفحه اصلی</Link>
 <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="h-3.5 w-3.5" /></span>
 <span className="text-sm font-bold">{interpolateBrand("هوش", brand)}</span>
 </Link>
 </div>
 </header>
 <main className="flex-1">
 <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
 <nav aria-label="مسیر" className="mb-6 flex items-center gap-1 text-xs text-muted-foreground">
 <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">خانه</Link>
 <ChevronLeft className="h-3 w-3" /><span className="text-foreground">آموزش‌ها</span>
 </nav>
 <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl mb-6">
 <Image src="/images/hero-accounting.avif" alt={interpolateBrand("آموزش‌های رنتال", brand)} fill className="object-cover" priority sizes="(max-width: 768px) 100vw, 800px" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
 <div className="absolute bottom-0 inset-x-0 p-5 text-white">
 <h1 className="text-2xl font-extrabold drop-shadow-lg sm:text-3xl">{interpolateBrand("آموزش مدیریت اجاره تجهیزات", brand)}</h1>
 <p className="mt-1 text-sm opacity-90 drop-shadow-md sm:text-base">{interpolateBrand("راهنمای گام‌به‌گام و ویدیویی برای استفاده از رنتال", brand)}</p>
 </div>
 </div>
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
 {tutorials.map((tut) => (
 <Link key={tut.slug} href={`/tutorials/${tut.slug}`} prefetch={false} className="group">
 <Card className="h-full transition-all group-hover:border-primary/30 group-hover:shadow-md">
 <CardHeader>
 <div className="flex items-center gap-3">
 <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400"><GraduationCap className="h-5 w-5" /></div>
 <div>
 <CardTitle className="text-base font-bold">{interpolateBrand(tut.title, brand)}</CardTitle>
 <div className="mt-1 flex gap-2">
 <Badge variant="outline" className="text-[10px]">{tut.category}</Badge>
 <Badge variant="secondary" className="text-[10px]">{tut.duration}</Badge>
 </div>
 </div>
 </div>
 </CardHeader>
 <CardContent><p className="text-sm leading-relaxed text-muted-foreground line-clamp-2">{interpolateBrand(tut.description, brand)}</p></CardContent>
 </Card>
 </Link>
 ))}
 </div>
 </div>

 {/* ===== محتوای بلند سئو: ۴۰۰۰+ کلمه + فهرست مطالب + FAQ + CTA ===== */}
 <section className="border-t border-border py-12 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <HubArticle html={tutorialsArticleHtml} faqs={tutorialsFaqs} faqTitle={interpolateBrand("پرسش‌های متداول دربارهٔ آموزش حسابداری با هوش", brand)} />
 </div>
 </section>

 {/* Hub nav — لینک‌سازی داخلی به سایر صفحات هاب */}
 <section className="border-t border-border bg-muted/30 py-10">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <h2 className="text-base font-bold text-foreground">{interpolateBrand("ادامهٔ مسیر شما در هوش", brand)}</h2>
 <div className="mt-4 flex flex-wrap gap-2">
 {hubNavLinks("/tutorials").map((l) => (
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
 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
 <p>{interpolateBrand("هوش — تمامی حقوق محفوظ است.", brand)}</p>
 <Link href="/" prefetch={false} className="font-medium text-primary transition-colors hover:text-primary/80">صفحه اصلی</Link>
 </div>
 </footer>
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(itemListSchema), brand) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(articleSchema), brand) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(faqSchema), brand) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(courseSchema), brand) }} />
 </div>
 );
}
