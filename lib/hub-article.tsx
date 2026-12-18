// ============================================================
// HubArticle — رندرکنندهٔ مشترک محتوای بلند صفحات SEO هاب
// (features / industries / taxes / compare / banks / cities /
//  case-studies / tutorials / ecosystem)
// ============================================================
// الگوی طراحی‌شده بر اساس الگوی اثبات‌شدهٔ مقالات بلاگ:
// - HTML محتوا از lib/hub-content/*.ts می‌آید (رشتهٔ HTML)
// - extractHeadingsWithIds به h2/h3 ها id می‌دهد و فهرست مطالب می‌سازد
// - کلاس blog-content استایل کامل جدول/blockquote/img دارد
// - FAQ با آکاردئون + CTA «شروع آزمایش رایگان ۷ روزه» به /pricing

import Link from "next/link";
import {
 Accordion,
 AccordionContent,
 AccordionItem,
 AccordionTrigger,
} from "@/components/ui/accordion";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { extractHeadingsWithIds, type FaqItem } from "@/lib/seo";
// v60: جدول‌های محتوای هاب در پوشش اسکرول افقی موبایل
import { wrapHtmlTables } from "@/lib/html-table-wrap";
import { CheckCircle2, ChevronDown, ChevronLeft, HelpCircle, List, Package, Sparkles } from "lucide-react";
// REBRAND(R14-A): درون‌یابی برند در نقطهٔ واحد — همهٔ صفحات هابی که HTML/FAQ
// استاتیک از lib/hub-content می‌گیرند، متن «هوش» را اینجا به برند فعال
// («افق پلاس») تبدیل می‌کنند؛ صفحاتی که خودشان interpolateBrand زده‌اند
// بی‌اثر است (متن بدون «هوش» تغییر نمی‌کند).
import { getBrandName, interpolateBrand, interpolateFaqs } from "@/lib/brand-interpolate";

// ─── Task 23-J: جدول پلن‌های یکسان با pricing-view (یکدستی اطلاعات بین صفحات) ───
// رنتال (Task 2-c): اعداد از lib/plans.ts — شروع ۲ کاربر/۱ شعبه/۵۰ تجهیز/۶۰۰ رزرو،
// رشد ۵/۱/۲۵۰/۳٬۰۰۰، سازمانی ۱۵/۳/۱٬۰۰۰/۱۲٬۰۰۰ (سقف‌ها server-side اعمال می‌شوند)
const HUB_PLAN_ROWS: { label: string; values: (string | boolean)[] }[] = [
 { label: "تعداد کاربران", values: ["۲", "۵", "۱۵"] },
 { label: "تعداد شعبه", values: ["۱", "۱", "۳"] },
 { label: "سقف تجهیزات", values: ["۵۰", "۲۵۰", "۱٬۰۰۰"] },
 { label: "رزرو سالانه", values: ["۶۰۰", "۳٬۰۰۰", "۱۲٬۰۰۰"] },
 { label: "مدیریت مشتریان و تجهیزات", values: [true, true, true] },
 { label: "رزرو و تقویم اجاره", values: [true, true, true] },
 { label: "قرارداد و فاکتور", values: [true, true, true] },
 { label: "مدیریت ودیعه و خسارت", values: [false, true, true] },
 { label: "تعمیرات و سرویس دوره‌ای", values: [false, true, true] },
 { label: "سودآوری هر تجهیز", values: [false, true, true] },
 { label: "مدیریت چند شعبه", values: [false, false, true] },
 { label: "API و اتصال به حسابداری", values: [false, false, true] },
 { label: "پشتیبانی", values: ["ایمیلی", "اولویت‌دار", "اختصاصی ۲۴/۷"] },
];

export interface HubArticleProps {
 /** HTML کامل مقالهٔ بلند (بدون h1 — عنوان در خود صفحه است) */
 html: string;
 /** پرسش‌های متداول (۶+ مورد) — هم در UI و هم برای FAQPage schema استفاده می‌شود */
 faqs: FaqItem[];
 /** عنوان بخش FAQ */
 faqTitle?: string;
 /** متن CTA پایانی */
 ctaTitle?: string;
 ctaText?: string;
}

export async function HubArticle({
 html,
 faqs,
 faqTitle = "پرسش‌های متداول",
 ctaTitle = "شروع آزمایش رایگان ۷ روزه هوش",
 ctaText = "بدون نیاز به کارت بانکی، بدون نصب و بدون تعهد — تمام ۱۶ ماژول هوش را ۷ روز کامل و رایگان امتحان کنید.",
}: HubArticleProps) {
 // REBRAND(R14-A): برند فعال از تنظیمات — جایگزینی امن «هوش» با حفاظت
 // واژه‌های هم‌خانواده (هوش مصنوعی/هوشمند/...)
 const brand = await getBrandName();
 const htmlB = interpolateBrand(html, brand);
 const faqsB = interpolateFaqs(faqs, brand);
 const faqTitleB = interpolateBrand(faqTitle, brand);
 const ctaTitleB = interpolateBrand(ctaTitle, brand);
 const ctaTextB = interpolateBrand(ctaText, brand);
 const plansHeading = interpolateBrand("پلن‌های رنتال در یک نگاه", brand);

 const { html: htmlWithIds, headings } = extractHeadingsWithIds(htmlB);
 const hasToc = headings.length >= 3;

 // v25 — LCP: اولین تصویر مقاله (بالای تاخور در موبایل) eager با fetchpriority=high
 const htmlLcp = htmlWithIds.replace(
 /<img\b([^>]*?)\s*\/?>/,
 (m, attrs: string) => {
   if (/fetchpriority/i.test(attrs)) return m; // قبلاً تنظیم شده
   const cleaned = attrs.replace(/\s*loading="lazy"/i, "");
   return `<img${cleaned} loading="eager" fetchpriority="high" decoding="async" />`;
 }
 );
 // v60: جدول‌ها در پوشش اسکرول افقی موبایل (بدون تغییر محتوا/سئو)
 const htmlFinal = wrapHtmlTables(htmlLcp);

 return (
 <section aria-label="محتوای تخصصی" className="mt-12 sm:mt-16">
 {/* ── v26: TOC چسبان با scroll-spy ──
 * دسکتاپ (lg+): ستون کناری چسبان کنار مقاله — بخش فعال هنگام اسکرول هایلایت می‌شود
 * موبایل: جزئیات جمع‌شوندهٔ بدون-JS (details/summary) بالای مقاله
 * جایگزین جعبهٔ ایستای قبلی که ۲۳ عنوان h2 را فقط به‌صورت لینک نشان می‌داد */}
 {hasToc && (
 <details className="group mb-8 rounded-2xl border border-border bg-muted/30 lg:hidden">
 <summary className="flex cursor-pointer select-none items-center gap-2 p-5 font-bold text-foreground list-none [&::-webkit-details-marker]:hidden">
 <List className="h-4 w-4 text-primary" aria-hidden />
 <span className="text-sm">فهرست مطالب</span>
 <span className="text-[10px] font-medium text-muted-foreground tnum">
 {toPersianDigits(headings.filter((h) => h.level === 2).length)} بخش
 </span>
 <ChevronDown
 className="ms-auto h-4 w-4 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
 aria-hidden
 />
 </summary>
 <ol className="grid gap-1 border-t border-border px-5 py-4 sm:grid-cols-2">
 {headings
 .filter((h) => h.level === 2)
 .map((h) => (
 <li key={h.id}>
 <a
 href={`#${h.id}`}
 className="text-sm leading-7 text-muted-foreground transition-colors hover:text-primary"
 >
 {h.text}
 </a>
 </li>
 ))}
 </ol>
 </details>
 )}

 {/* بدنهٔ مقاله + ستون TOC چسبان (دسکتاپ) */}
 <div
 className={
 hasToc
 ? "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_230px] gap-8 xl:gap-10"
 : undefined
 }
 >
 <article
 className="blog-content min-w-0 text-[15px] leading-8 text-foreground/90 sm:text-base sm:leading-9"
 dangerouslySetInnerHTML={{ __html: htmlFinal }}
 />
 {hasToc && (
 <aside className="hidden lg:block" aria-label="ناوبری مقاله">
 <div className="sticky top-20">
 <TableOfContents items={headings} />
 {/* نشانگر پیشرفت مطالعهٔ این مقاله */}
 <p className="mt-3 px-1 text-[10px] leading-5 text-muted-foreground/70">
 هنگام اسکرول، بخش فعال در فهرست هایلایت می‌شود.
 </p>
 </div>
 </aside>
 )}
 </div>

 {/* پرسش‌های متداول — R14-F: cv-auto → رندر تنبل تا نزدیک شدن به دیدرس */}
 <section aria-labelledby="hub-faq" className="cv-auto mt-12">
 <div className="mb-5 flex items-center gap-2">
 <HelpCircle className="h-5 w-5 text-primary" />
 <h2 id="hub-faq" className="text-xl font-extrabold text-foreground sm:text-2xl">
 {faqTitleB}
 </h2>
 </div>
 <Accordion type="single" collapsible className="w-full">
 {faqsB.map((faq, idx) => (
 <AccordionItem key={idx} value={`hub-faq-${idx}`}>
 <AccordionTrigger className="text-right text-sm font-medium leading-relaxed sm:text-base">
 {faq.question}
 </AccordionTrigger>
 <AccordionContent className="text-sm leading-8 text-muted-foreground sm:text-base">
 {faq.answer}
 </AccordionContent>
 </AccordionItem>
 ))}
 </Accordion>
 </section>

 {/* ─── Task 23-J: جدول پلن‌ها — یکسان با صفحه قیمت‌گذاری (یکدستی اطلاعات) ─── */}
 <section aria-labelledby="hub-plans" className="cv-auto mt-12">
 <div className="mb-5 flex items-center gap-2">
 <Package className="h-5 w-5 text-primary" />
 <h2 id="hub-plans" className="text-xl font-extrabold text-foreground sm:text-2xl">
 {plansHeading}
 </h2>
 </div>
 <div className="overflow-x-auto rounded-2xl border border-border">
 <table className="w-full min-w-[560px] text-sm">
 <thead>
 <tr className="border-b border-border bg-muted/40 text-right">
 <th className="px-4 py-3 font-bold text-foreground">امکان</th>
 <th className="px-4 py-3 font-bold text-primary">شروع</th>
 <th className="px-4 py-3 font-bold text-primary">رشد</th>
 <th className="px-4 py-3 font-bold text-primary">سازمانی</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-border">
 {HUB_PLAN_ROWS.map((row) => (
 <tr key={row.label} className="text-right hover:bg-muted/20">
 <td className="px-4 py-2.5 font-medium text-foreground">{row.label}</td>
 {row.values.map((v, i) => (
 <td key={i} className="px-4 py-2.5 text-muted-foreground">
 {v === true ? (
 <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="دارد" />
 ) : v === false ? (
 <span className="text-muted-foreground/50">—</span>
 ) : (
 v
 )}
 </td>
 ))}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
 همین اعداد در <Link href="/pricing" prefetch={false} className="font-medium text-primary hover:underline">صفحه قیمت‌گذاری</Link>{' '}
 اعمال می‌شود و سوپرادمین می‌تواند محدودیت هر پلن را برای شما تنظیم کند. همه پلن‌ها ۷ روز آزمایش رایگان دارند.
 </p>
 </section>

 {/* CTA — شروع آزمایش رایگان ۷ روزه */}
 <div className="mt-12 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/10 to-primary/5 p-6 text-center sm:p-10">
 <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
 <Sparkles className="h-5 w-5" />
 </div>
 <h2 className="mt-4 text-xl font-extrabold text-foreground sm:text-2xl">{ctaTitleB}</h2>
 <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
 {ctaTextB}
 </p>
 <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
 <Link
 href="/pricing"
 prefetch={false}
 className="inline-flex items-center gap-2 rounded-lg bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-colors hover:bg-primary/90"
 >
 مشاهده پلن‌ها و شروع آزمایش رایگان ۷ روزه
 <ChevronLeft className="h-4 w-4" />
 </Link>
 <Link
 href="/"
 prefetch={false}
 className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-6 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
 >
 بازگشت به صفحه اصلی
 </Link>
 </div>
 </div>
 </section>
 );
}

/** تبدیل ارقام لاتین به فارسی — برای شمارندهٔ بخش‌های TOC موبایل */
function toPersianDigits(n: number): string {
 return String(n).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}
