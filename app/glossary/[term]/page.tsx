import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { glossaryTerms, GLOSSARY_CATEGORIES, type GlossaryTerm } from "@/lib/glossary-data";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  getSiteUrl,
  SITE_URL,
  type FaqItem,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/structured-data";
import { Badge } from "@/components/ui/badge";
import { toPersianDigits } from "@/lib/persian";
import { ArrowRight, ChevronLeft, BookMarked, Sparkles } from "lucide-react";

/* ============================================================
 * /glossary/[term] — صفحهٔ اختصاصی هر اصطلاح (SEO-v66)
 * ============================================================
 * چرا این صفحات؟
 *  • جست‌وجوهای «چیست» دم‌بلند اما با نیت بالا هستند (ودیعه اجاره چیست،
 *   نرخ استفاده تجهیزات چیست…) — ۴۸ اصطلاح = ۴۸ صفحهٔ سئویی جدید.
 *  • هر صفحه: تعریف کوتاه (Featured Snippet/AI Overview پذیر) + تعریف
 *   بلند + لینک به اصطلاحات هم‌دسته + لینک محتوایی مرتبط + FAQ schema.
 *  • GEO: پاسخ مستقل و نقل‌قول‌پذیر در همان پاراگراف اول.
 * ============================================================ */

export function generateStaticParams() {
  return glossaryTerms.map((t) => ({ term: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ term: string }>;
}): Promise<Metadata> {
  const { term: slug } = await params;
  const t = glossaryTerms.find((x) => x.slug === slug);
  if (!t) return { title: "اصطلاح یافت نشد" };
  const brand = await getBrandName();
  const title = `${t.term} چیست؟ تعریف، کاربرد و نکات عملی | واژه‌نامهٔ رنتال`;
  const description = `${t.short} ${t.en ? `(${t.en})` : ""} — تعریف کامل با مثال ایرانی در واژه‌نامهٔ تخصصی اجاره تجهیزات رنتال.`.slice(0, 175);
  const url = `${SITE_URL}/glossary/${t.slug}`;
  const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent(interpolateBrand(`${t.term} چیست؟`, brand))}&description=${encodeURIComponent(t.short.slice(0, 110))}&type=blog&category=واژه‌نامه`;
  return {
    title: interpolateBrand(title, brand),
    description: interpolateBrand(description, brand),
    keywords: [`${t.term} چیست`, `${t.term} به زبان ساده`, `تعریف ${t.term}`, t.term, t.en.toLowerCase(), "واژه نامه اجاره تجهیزات"].filter(Boolean),
    alternates: { canonical: url },
    openGraph: {
      title: interpolateBrand(`${t.term} چیست؟`, brand),
      description: interpolateBrand(t.short, brand),
      url,
      type: "article",
      locale: "fa_IR",
      siteName: interpolateBrand("رنتال", brand),
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${t.term} چیست` }],
    },
    twitter: { card: "summary_large_image", title: `${t.term} چیست؟`, description: t.short, images: [ogImage] },
    robots: { index: true, follow: true },
  };
}

export default async function GlossaryTermPage({
  params,
}: {
  params: Promise<{ term: string }>;
}) {
  const [SITE_URL_RESOLVED, paramsData] = await Promise.all([getSiteUrl(), params]);
  const { term: slug } = paramsData;
  const t = glossaryTerms.find((x) => x.slug === slug);
  if (!t) notFound();

  const brand = await getBrandName();
  const pageUrl = `${SITE_URL_RESOLVED}/glossary/${t.slug}`;
  const catLabel = GLOSSARY_CATEGORIES.find((c) => c.id === t.category)?.label ?? "اجاره تجهیزات";

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "خانه", url: SITE_URL_RESOLVED },
    { name: "واژه‌نامه", url: `${SITE_URL_RESOLVED}/glossary` },
    { name: t.term, url: pageUrl },
  ]);

  // پاسخ مستقل و نقل‌قول‌پذیر برای AI Overview / Featured Snippet
  const faqs: FaqItem[] = [
    {
      question: `${t.term} چیست؟`,
      answer: `${t.short} ${t.en ? `معادل انگلیسی آن ${t.en} است.` : ""}`.trim(),
    },
    {
      question: `${t.term} در کسب‌وکار اجاره تجهیزات چه کاربردی دارد؟`,
      answer: t.long.split(/[.!؟]/)[0] + "؛ در واژه‌نامهٔ رنتال کاربرد عملی این اصطلاح در مدیریت ناوگان اجاره‌ای به‌طور کامل توضیح داده شده است.",
    },
  ];
  const faqSchema = generateFaqSchema(faqs);

  // اصطلاحات هم‌دسته (تا ۶ مورد، بدون خودِ اصطلاح)
  const siblings: GlossaryTerm[] = glossaryTerms
    .filter((x) => x.category === t.category && x.slug !== t.slug)
    .slice(0, 6);
  // چرخش پرکننده از بقیهٔ دسته‌ها تا صفحات یکسان‌شکل نشوند
  const idx = Math.max(0, glossaryTerms.findIndex((x) => x.slug === t.slug));
  const others: GlossaryTerm[] = glossaryTerms
    .filter((x) => x.category !== t.category)
    .slice(idx % 20, (idx % 20) + 4);

  return (
    <main className="min-h-screen bg-background" dir="rtl">
      <JsonLd data={breadcrumbSchema} id={`glossary-term-breadcrumb-${t.slug}`} />
      <JsonLd data={faqSchema} id={`glossary-term-faq-${t.slug}`} />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* مسیر راهنما */}
        <nav aria-label="مسیر صفحه" className="mb-6 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <Link href="/" className="hover:text-foreground">خانه</Link>
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/glossary" className="hover:text-foreground">واژه‌نامه</Link>
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-foreground">{t.term}</span>
        </nav>

        {/* هدر اصطلاح */}
        <header className="mb-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/5 text-primary">
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              {catLabel}
            </Badge>
            {t.en ? (
              <Badge variant="secondary" className="font-mono text-[11px]" dir="ltr">
                {t.en}
              </Badge>
            ) : null}
          </div>
          <h1 className="text-2xl font-black leading-snug text-foreground sm:text-3xl">
            {t.term} چیست؟
          </h1>
        </header>

        {/* پاسخ کوتاه — snippet-پذیر */}
        <section aria-labelledby="short-def" className="mb-8 rounded-2xl border border-primary/20 bg-primary/[0.04] p-5">
          <h2 id="short-def" className="mb-2 text-[13px] font-bold text-primary">تعریف کوتاه</h2>
          <p className="text-[15px] leading-8 text-foreground">{t.short}</p>
        </section>

        {/* تعریف بلند */}
        <section aria-labelledby="long-def" className="mb-10">
          <h2 id="long-def" className="mb-3 text-lg font-extrabold text-foreground">
            {t.term} — توضیح کامل و کاربرد عملی
          </h2>
          <p className="whitespace-pre-line text-[15px] leading-9 text-foreground/90">{t.long}</p>
        </section>

        {/* لینک محتوایی مرتبط */}
        {t.related ? (
          <Link
            href={t.related}
            className="group mb-10 flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-md"
          >
            <span className="flex items-center gap-2.5 text-[14px] font-bold text-foreground">
              <Sparkles className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
              راهنمای کامل مرتبط با «{t.term}»
            </span>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:-translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
          </Link>
        ) : null}

        {/* اصطلاحات هم‌دسته */}
        {siblings.length > 0 ? (
          <section aria-labelledby="related-terms" className="mb-10">
            <h2 id="related-terms" className="mb-4 text-base font-extrabold text-foreground">
              اصطلاحات مرتبط در «{catLabel}»
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {siblings.map((x) => (
                <Link
                  key={x.slug}
                  href={`/glossary/${x.slug}`}
                  className="group flex items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 text-[13.5px] font-semibold text-foreground transition hover:border-primary/40 hover:bg-primary/[0.03]"
                >
                  <span>{x.term}</span>
                  <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-primary" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* سایر اصطلاحات (چرخشی) */}
        {others.length > 0 ? (
          <section aria-labelledby="other-terms" className="mb-10">
            <h2 id="other-terms" className="mb-4 text-base font-extrabold text-foreground">
              از سایر دسته‌های واژه‌نامه
            </h2>
            <div className="flex flex-wrap gap-2">
              {others.map((x) => (
                <Link
                  key={x.slug}
                  href={`/glossary/${x.slug}`}
                  className="rounded-full border bg-card px-3.5 py-1.5 text-[12.5px] font-semibold text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                >
                  {x.term}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* لینک بازگشت به واژه‌نامه */}
        <div className="rounded-2xl border border-dashed p-5 text-center">
          <p className="mb-3 text-[13px] text-muted-foreground">
            {toPersianDigits(glossaryTerms.length)} اصطلاح تخصصی اجاره، حسابداری و مالیات در واژه‌نامهٔ رنتال
          </p>
          <Link
            href="/glossary"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[13.5px] font-bold text-primary-foreground transition hover:opacity-90"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            بازگشت به واژه‌نامهٔ کامل
          </Link>
        </div>
      </div>
    </main>
  );
}
