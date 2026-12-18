// ============================================================
// tool-page-parts — اجزای مشترک پوستهٔ صفحات ابزارهای اجاره (Task 7)
// ============================================================
// الگوی مشترک برای صفحات /calculators/* — هدر، مسیر (breadcrumb)،
// هیروی گرادیانی، بخش FAQ و فوتر؛ هماهنگ با طراحی لندینگ v8
// (زمردی/فیروزه‌ای، RTL، بدون آیکون‌گرام). سرور-کامپوننت — بدون state.

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ChevronLeft, HelpCircle, Sparkles } from "lucide-react";
import type { FaqItem } from "@/lib/seo";
import { interpolateBrand } from "@/lib/brand-interpolate";
import { toPersianDigits } from "@/lib/persian";

/* ------------------------------------------------------------------ */
/* هدر چسبان — مشابه الگوی صفحات ابزار موجود                            */
/* ------------------------------------------------------------------ */

export function ToolPageHeader({ brand }: { brand: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          prefetch={false}
        >
          <ArrowRight className="h-4 w-4" /> صفحه اصلی
        </Link>
        <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-bold">{interpolateBrand("هوش", brand)}</span>
        </Link>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* مسیر (breadcrumb) — خانه / ابزارها / صفحهٔ جاری                       */
/* ------------------------------------------------------------------ */

export function ToolBreadcrumb({ label }: { label: string }) {
  return (
    <nav aria-label="مسیر" className="mb-6 flex items-center gap-1 text-xs text-muted-foreground">
      <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
        خانه
      </Link>
      <ChevronLeft className="h-3 w-3" />
      <Link href="/calculators" prefetch={false} className="transition-colors hover:text-foreground">
        ابزارهای اجاره تجهیزات
      </Link>
      <ChevronLeft className="h-3 w-3" />
      <span className="text-foreground">{label}</span>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* هیروی گرادیانی — هماهنگ با زبان لندینگ (زمردی/فیروزه‌ای)             */
/* ------------------------------------------------------------------ */

export function ToolHero({
  badge,
  badgeIcon: BadgeIcon,
  title,
  description,
  tags,
}: {
  badge: string;
  badgeIcon?: LucideIcon;
  title: string;
  description: string;
  tags?: string[];
}) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      {/* پس‌زمینهٔ گرادیانی + هاله‌های نرم */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-primary/[0.04] to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 right-[8%] h-48 w-48 rounded-full bg-primary/[0.12] blur-3xl" />
        <div className="absolute -bottom-16 left-[6%] h-56 w-56 rounded-full bg-emerald-500/[0.08] blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-3xl px-4 py-10 text-center sm:py-14">
        <Badge variant="secondary" className="mb-4 border border-primary/20 bg-primary/10 text-primary">
          {BadgeIcon ? <BadgeIcon className="h-3 w-3" /> : null}
          {badge}
        </Badge>
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
        {tags && tags.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
            {tags.map((t) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* بخش FAQ — آکاردئون مشابه HubArticle                                  */
/* ------------------------------------------------------------------ */

export function ToolFaqSection({
  faqs,
  title = "پرسش‌های متداول",
}: {
  faqs: FaqItem[];
  title?: string;
}) {
  return (
    <section aria-label={title} className="mt-12">
      <div className="mb-5 flex items-center gap-2">
        <HelpCircle className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">{title}</h2>
      </div>
      <Accordion type="single" collapsible className="w-full">
        {faqs.map((faq, idx) => (
          <AccordionItem key={idx} value={`tool-faq-${idx}`}>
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
  );
}

/* ------------------------------------------------------------------ */
/* بخش لینک‌های مرتبط — کارت‌های یکسان با صفحات موجود                   */
/* ------------------------------------------------------------------ */

export function ToolRelatedLinks({
  links,
  title = "صفحات و ابزارهای مرتبط",
}: {
  links: { href: string; title: string; desc: string }[];
  title?: string;
}) {
  return (
    <section aria-label={title} className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {links.map((l) => (
        <Link key={l.href} href={l.href} prefetch={false} className="group">
          <div className="h-full rounded-xl border border-border/70 bg-card p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md">
            <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary">{l.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{l.desc}</p>
          </div>
        </Link>
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* CTA چسبان موبایل — لینک تریال در پایین صفحه (همهٔ ابزارها)            */
/* ------------------------------------------------------------------ */

export function ToolStickyCta({
  text = "خودکارسازی این محاسبات — تریال ۷ روزه رایگان",
}: {
  text?: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 p-2.5 backdrop-blur-xl lg:hidden">
      <Link
        href="/pricing"
        prefetch={false}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary text-xs font-bold text-primary-foreground shadow-lg transition-transform active:scale-[0.98]"
      >
        <Sparkles className="h-4 w-4" />
        {text}
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* بخش محتوای سئو — عنوان + پاراگراف‌ها با لینک‌سازی داخلی             */
/* ------------------------------------------------------------------ */

export function ToolSeoSection({
  title,
  icon: Icon,
  children,
  id,
}: {
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} aria-label={title} className="mt-12 scroll-mt-20">
      <div className="mb-5 flex items-center gap-2">
        {Icon ? <Icon className="h-5 w-5 text-primary" /> : null}
        <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">{title}</h2>
      </div>
      <div className="space-y-4 text-sm leading-8 text-muted-foreground sm:text-base sm:leading-9">
        {children}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* گام‌های کار با ابزار — کارت‌های شماره‌دار                             */
/* ------------------------------------------------------------------ */

export function ToolHowItWorks({
  title = "این ابزار چطور کار می‌کند؟",
  steps,
}: {
  title?: string;
  steps: { title: string; desc: string }[];
}) {
  return (
    <section aria-label={title} className="mt-12">
      <div className="mb-5 flex items-center gap-2">
        <HelpCircle className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">{title}</h2>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li
            key={s.title}
            className="relative overflow-hidden rounded-xl border border-border/70 bg-card p-4"
          >
            <span
              className="absolute -left-2 -top-3 text-5xl font-black text-primary/10"
              aria-hidden="true"
            >
              {toPersianDigits(i + 1)}
            </span>
            <h3 className="relative text-sm font-bold text-foreground">{s.title}</h3>
            <p className="relative mt-1.5 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* فوتر — مشابه صفحات ابزار موجود                                       */
/* ------------------------------------------------------------------ */

export function ToolPageFooter({ brand }: { brand: string }) {
  return (
    <footer className="border-t border-border bg-muted/30 py-6">
      <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground">
        {interpolateBrand("هوش — نرم‌افزار مدیریت اجاره تجهیزات ·", brand)}{" "}
        <Link href="/calculators" prefetch={false} className="transition-colors hover:text-foreground">
          مرکز ابزارها
        </Link>{" "}
        ·{" "}
        <Link href="/blog" prefetch={false} className="transition-colors hover:text-foreground">
          بلاگ
        </Link>
      </div>
    </footer>
  );
}
