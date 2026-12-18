import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { seoPages, getSeoPageBySlug, getAllSeoPageSlugs } from "@/lib/seo-pages-data";
// FIX(7-FIX/domain): SITE_URL هاردکد → getSiteUrl() (دامنه از برندینگ/وایت‌لیبل —
// همان الگوی app/blog/[slug]/page.tsx؛ پس از تغییر دامنه در پنل، کانونیکال/OG
// و اسکیمای این صفحات هم خودکار به‌روز می‌شود).
import { generateBreadcrumbSchema, generateFaqSchema, getSiteUrl, type FaqItem } from "@/lib/seo";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { ArrowRight, CheckCircle2, ChevronLeft, Sparkles, FileText } from "lucide-react";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";

/* ============================================================
 * FIX(7-FIX/money-page): پشتیبانی مینیمال markdown-ish از content صفحات SEO
 * ============================================================
 * قبلاً content هر صفحهٔ SEO در «یک» <p> رندر می‌شد؛ صفحهٔ پول‌ساز
 * narm-afzar-hesabdari متن ~۹۰۰-کلمه‌ای بدون هیچ هدینگ داشت (خوانایی و
 * سئوی ضعیف — گوگل ساختار موضوعی نمی‌دید). اکنون همان فیلد رشته‌ای
 * ساختار سبک را می‌فهمد:
 *   «## عنوان» → h2 | «### عنوان» → h3 | «- مورد» → <ul> | خط خالی → پاراگراف جدید
 *   «[متن](/مسیر)» → لینک داخلی (Link) | «[متن](https://…)» → لینک بیرونی
 * صفحاتی که مارک‌داون ندارند (بقیهٔ صفحات فعلی) دقیقاً مثل قبل یک پاراگراف
 * ساده رندر می‌شوند — رفتار فعلی حفظ شده است.
 */
type SeoContentBlock =
 | { kind: "h2"; text: string }
 | { kind: "h3"; text: string }
 | { kind: "p"; text: string }
 | { kind: "ul"; items: string[] };

function parseSeoContent(raw: string): SeoContentBlock[] {
 const blocks: SeoContentBlock[] = [];
 let para: string[] = [];
 let list: string[] | null = null;
 const flushPara = () => {
 if (para.length > 0) { blocks.push({ kind: "p", text: para.join(" ") }); para = []; }
 };
 const flushList = () => {
 if (list) { blocks.push({ kind: "ul", items: list }); list = null; }
 };
 for (const line of raw.split("\n")) {
 const t = line.trim();
 if (!t) { flushPara(); flushList(); continue; }
 if (t.startsWith("### ")) { flushPara(); flushList(); blocks.push({ kind: "h3", text: t.slice(4).trim() }); continue; }
 if (t.startsWith("## ")) { flushPara(); flushList(); blocks.push({ kind: "h2", text: t.slice(3).trim() }); continue; }
 if (t.startsWith("- ")) { flushPara(); if (!list) list = []; list.push(t.slice(2).trim()); continue; }
 flushList();
 para.push(t);
 }
 flushPara();
 flushList();
 return blocks;
}

const INLINE_LINK_RE = /\[([^\]]+)\]\(([^)]+)\)/g;

/** «[متن](/مسیر)» → Link داخلی | «[متن](https://…)» → <a> بیرونی */
function renderInline(text: string): ReactNode[] {
 const out: ReactNode[] = [];
 let last = 0;
 let m: RegExpExecArray | null;
 INLINE_LINK_RE.lastIndex = 0;
 while ((m = INLINE_LINK_RE.exec(text)) !== null) {
 if (m.index > last) out.push(text.slice(last, m.index));
 const [, label, href] = m;
 if (/^https?:\/\//.test(href)) {
 out.push(
 <a key={`l-${m.index}`} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80">{label}</a>
 );
 } else {
 out.push(
 <Link key={`l-${m.index}`} href={href} prefetch={false} className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80">{label}</Link>
 );
 }
 last = m.index + m[0].length;
 }
 if (last < text.length) out.push(text.slice(last));
 return out;
}

function SeoContentBlocks({ content }: { content: string }) {
 const blocks = parseSeoContent(content);
 return (
 <div className="space-y-5">
 {blocks.map((b, i) => {
 if (b.kind === "h2") {
 return <h2 key={i} className="pt-3 text-xl font-extrabold leading-snug text-foreground sm:text-2xl">{renderInline(b.text)}</h2>;
 }
 if (b.kind === "h3") {
 return <h3 key={i} className="pt-2 text-lg font-bold leading-snug text-foreground">{renderInline(b.text)}</h3>;
 }
 if (b.kind === "ul") {
 return (
 <ul key={i} className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
 {b.items.map((it, j) => (
 <li key={j} className="flex items-start gap-2 text-sm leading-7 text-foreground/85 sm:text-[15px] sm:leading-8">
 <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
 <span>{renderInline(it)}</span>
 </li>
 ))}
 </ul>
 );
 }
 return <p key={i} className="text-sm leading-8 text-foreground/80 sm:text-base sm:leading-9">{renderInline(b.text)}</p>;
 })}
 </div>
 );
}

export function generateStaticParams() {
 return getAllSeoPageSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
 const { slug } = await params;
 const page = getSeoPageBySlug(slug);
 // FIX(BH-3): soft-404 — اسلاگ نامعتبر باید ۴۰۴ واقعی بدهد نه ۲۰۰ با متای «یافت نشد»
 if (!page) notFound();
 const brand = await getBrandName();
 const siteUrl = await getSiteUrl();
 const url = `${siteUrl}/seo/${page.slug}`;
 const ogImage = `${siteUrl}/api/og?title=${encodeURIComponent(interpolateBrand(page.title, brand))}&type=seo`;
 return {
 title: interpolateBrand(page.title, brand), description: interpolateBrand(page.description, brand),
 keywords: page.keywords.map((k) => interpolateBrand(k, brand)),
 alternates: { canonical: url },
 openGraph: { title: interpolateBrand(page.title, brand), description: interpolateBrand(page.description, brand), url, type: "website", locale: "fa_IR", siteName: interpolateBrand("هوش", brand), images: [{ url: ogImage, width: 1200, height: 630, alt: interpolateBrand(page.title, brand) }] },
 twitter: { card: "summary_large_image", title: interpolateBrand(page.title, brand), description: interpolateBrand(page.description, brand), images: [ogImage] },
 robots: { index: true, follow: true },
 };
}

export default async function SeoPage({ params }: { params: Promise<{ slug: string }> }) {
 const { slug } = await params;
 const page = getSeoPageBySlug(slug);
 if (!page) notFound();
 const brand = await getBrandName();
 const siteUrl = await getSiteUrl();

 const pageUrl = `${siteUrl}/seo/${page.slug}`;
 const breadcrumbSchema = generateBreadcrumbSchema([{ name: "خانه", url: siteUrl }, { name: "صفحات تخصصی", url: `${siteUrl}/seo` }, { name: page.h1, url: pageUrl }]);
 const faqSchema = generateFaqSchema(page.faqs.map((f): FaqItem => ({ question: f.question, answer: f.answer })));

 return (
 <div className="flex min-h-screen flex-col bg-background" dir="rtl">
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link href="/seo" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" prefetch={false}><ArrowRight className="h-4 w-4" /> صفحات تخصصی</Link>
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
 <ChevronLeft className="h-3 w-3" />
 <Link href="/seo" prefetch={false} className="transition-colors hover:text-foreground">صفحات تخصصی</Link>
 <ChevronLeft className="h-3 w-3" />
 <span className="text-foreground">{interpolateBrand(page.h1, brand)}</span>
 </nav>
 <div className="mb-8">
 <div className="mb-4 flex items-center gap-3">
 <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400"><FileText className="h-6 w-6" /></div>
 </div>
 <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">{interpolateBrand(page.h1, brand)}</h1>
 <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">{interpolateBrand(page.description, brand)}</p>
 </div>

 <Card className="mb-8">
 <CardContent className="pt-6">
 {/* FIX(7-FIX/money-page): رندر ساختاریافتهٔ content (##/###/-/[لینک]) —
 برای صفحاتی که مارک‌داون ندارند معادل همان <p> واحد قبلی است. */}
 <SeoContentBlocks content={interpolateBrand(page.content, brand)} />
 </CardContent>
 </Card>

 {page.faqs.length > 0 && (
 <Card className="mb-8">
 <CardHeader><CardTitle className="text-base font-bold">سوالات متداول</CardTitle></CardHeader>
 <CardContent>
 <Accordion type="single" collapsible className="w-full">
 {page.faqs.map((faq, idx) => (
 <AccordionItem key={idx} value={`faq-${idx}`}>
 <AccordionTrigger className="text-right text-sm font-medium leading-relaxed sm:text-base">{interpolateBrand(faq.question, brand)}</AccordionTrigger>
 <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">{interpolateBrand(faq.answer, brand)}</AccordionContent>
 </AccordionItem>
 ))}
 </Accordion>
 </CardContent>
 </Card>
 )}

 {page.relatedPages.length > 0 && (
 <div className="mt-8 border-t border-border pt-8">
 <h2 className="text-lg font-bold text-foreground">صفحات مرتبط</h2>
 <div className="mt-4 flex flex-wrap gap-2">
 {page.relatedPages.map((rp) => (
 <Link key={rp.href} href={rp.href} prefetch={false} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5">
 <FileText className="h-3.5 w-3.5 text-primary" />{interpolateBrand(rp.title, brand)}
 </Link>
 ))}
 </div>
 </div>
 )}
 </div>
 </main>
 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
 <p>{interpolateBrand("هوش — تمامی حقوق محفوظ است.", brand)}</p>
 <Link href="/" prefetch={false} className="font-medium text-primary transition-colors hover:text-primary/80">صفحه اصلی</Link>
 </div>
 </footer>
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(faqSchema), brand) }} />
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: interpolateBrand(JSON.stringify(breadcrumbSchema), brand) }} />
 </div>
 );
}
