import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Globe,
  Languages,
  Magnet,
  MessageCircle,
  PenTool,
  Phone,
  Search,
  Send,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/landing-v8/reveal";
import { SectionHeader } from "@/components/landing-v8/section-header";
import { CONTACT } from "@/components/marketing/contact-info";
import {
  DIASPORA_CITIES_EN,
  DIASPORA_CITIES_FA,
  DIASPORA_COUNTRIES_EN,
  DIASPORA_COUNTRIES_FA,
  SERVICES,
  SERVICE_BLOG_GUIDES,
  type ServiceSlug,
} from "@/lib/services-content";

// ============================================================
// components/services/page-chrome.tsx — اجزای مشترک صفحات خدمات
// ------------------------------------------------------------
// سرور-کامپوننت‌های مشترک ۱۰ صفحهٔ خدمات (fa + en): هدر، فوتر،
// بردکرامب، بخش دیاسپورا، لینک‌های متقابل سرویس‌ها، راهنماهای
// مرتبط بلاگ و بخش فرم جذب لید. طراحی هم‌خوان با landing-v8
// (زمردی/فیروزه‌ای، شیشه‌ای، بدون آبی/ایندیگو).
// ============================================================

export type ServiceLocale = "fa" | "en";

const SERVICE_ICONS: Record<ServiceSlug, LucideIcon> = {
  "web-design": PenTool,
  seo: Search,
  "google-ads": Target,
  "lead-generation": Magnet,
};

// ============ هدر ============
export function ServicesHeader({ brand, locale }: { brand: string; locale: ServiceLocale }) {
  const fa = locale === "fa";
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {fa ? <ChevronRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
          {fa ? "بازگشت به خانه" : "Back to home"}
        </Link>
        <nav className="hidden items-center gap-1 sm:flex" aria-label={fa ? "ناوبری خدمات" : "Services navigation"}>
          <Link
            href={fa ? "/services" : "/en/services"}
            className="rounded-lg px-3 py-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-emerald-500/10 hover:text-teal-700"
          >
            {fa ? "خدمات" : "Services"}
          </Link>
          <Link
            href="/pricing"
            className="rounded-lg px-3 py-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-emerald-500/10 hover:text-teal-700"
          >
            {fa ? "تعرفه‌ها" : "Pricing"}
          </Link>
          <Link
            href={fa ? "/blog" : "/en/blog"}
            hrefLang={fa ? "fa" : "en"}
            className="rounded-lg px-3 py-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-emerald-500/10 hover:text-teal-700"
          >
            {fa ? "بلاگ" : "Blog"}
          </Link>
        </nav>
        <Link href="/" prefetch={false} className="inline-flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-bold">{brand}</span>
        </Link>
      </div>
    </header>
  );
}

// ============ فوتر (sticky-footer) ============
export function ServicesFooter({ brand, locale }: { brand: string; locale: ServiceLocale }) {
  const fa = locale === "fa";
  const year = fa
    ? new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date())
    : String(new Date().getFullYear());
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <p>
          {brand} {year} — {fa ? "تمامی حقوق محفوظ است." : "All rights reserved."}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={fa ? "/services" : "/en/services"}
            className="font-medium text-primary transition-colors hover:text-primary/80"
          >
            {fa ? "خدمات رشد" : "Growth services"}
          </Link>
          <Link href="/pricing" prefetch={false} className="transition-colors hover:text-foreground">
            {fa ? "تعرفه‌ها" : "Pricing"}
          </Link>
          <Link href="/features" prefetch={false} className="transition-colors hover:text-foreground">
            {fa ? "امکانات" : "Features"}
          </Link>
          <Link href="/industries" prefetch={false} className="transition-colors hover:text-foreground">
            {fa ? "صنایع اجاره" : "Industries"}
          </Link>
          <Link
            href={fa ? "/blog" : "/en/blog"}
            hrefLang={fa ? "fa" : "en"}
            prefetch={false}
            className="transition-colors hover:text-foreground"
          >
            {fa ? "بلاگ" : "Blog"}
          </Link>
          <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
            {fa ? "صفحه اصلی" : "Home"}
          </Link>
        </div>
      </div>
    </footer>
  );
}

// ============ بردکرامب ============
export function ServiceBreadcrumb({
  locale,
  items,
}: {
  locale: ServiceLocale;
  items: { label: string; href?: string }[];
}) {
  const fa = locale === "fa";
  const Sep = fa ? ChevronLeft : ChevronRight;
  return (
    <nav aria-label={fa ? "مسیر" : "Breadcrumb"} className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
        {fa ? "خانه" : "Home"}
      </Link>
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1">
          <Sep className="h-3 w-3" aria-hidden="true" />
          {item.href ? (
            <Link href={item.href} prefetch={false} className="transition-colors hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span className="text-foreground">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

// ============ هیرو تیره (پایه مشترک) ============
export function ServiceHero({
  badge,
  title,
  description,
  primaryCta,
  secondaryCta,
  stats,
  children,
}: {
  badge: ReactNode;
  title: ReactNode;
  description: ReactNode;
  primaryCta: ReactNode;
  secondaryCta: ReactNode;
  stats: { value: string; label: string }[];
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-slate-950">
      {/* هاله‌های زمردی + شبکهٔ ظریف */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-40 right-1/4 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/5 h-80 w-80 rounded-full bg-teal-500/15 blur-3xl" />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:44px_44px]"
          style={{ maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent)" }}
        />
      </div>
      <div className="relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <Reveal>{badge}</Reveal>
        <Reveal delay={60}>
          <h1 className="mt-5 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>
        </Reveal>
        <Reveal delay={120}>
          <p className="mt-5 max-w-2xl text-[15px] leading-8 text-slate-300 sm:text-base sm:leading-8">{description}</p>
        </Reveal>
        <Reveal delay={180}>
          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            {primaryCta}
            {secondaryCta}
          </div>
        </Reveal>
        <Reveal delay={240}>
          <dl className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 backdrop-blur-sm"
              >
                <dt className="text-[11.5px] font-semibold leading-5 text-slate-400">{s.label}</dt>
                <dd className="mt-1 text-lg font-extrabold text-emerald-300">{s.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

// ============ بخش دیاسپورا ============
export function DiasporaSection({ locale, altPath }: { locale: ServiceLocale; altPath: string }) {
  const fa = locale === "fa";
  const countries = fa ? DIASPORA_COUNTRIES_FA : DIASPORA_COUNTRIES_EN;
  const cities = fa ? DIASPORA_CITIES_FA : DIASPORA_CITIES_EN;
  const perks = fa
    ? [
        { icon: Languages, title: "تیم دو‌زبانه (فارسی/انگلیسی)", desc: "قرارداد، جلسات و پشتیبانی به هر دو زبان — بدون خطای ترجمه." },
        { icon: Clock, title: "جلسات با ساعت کشور شما", desc: "مشاورهٔ زوم/واتس‌اپ در بازهٔ زمانی مرییح شما — از ونکوور تا سیدنی." },
        { icon: CreditCard, title: "تسویهٔ تومانی یا ارزی", desc: "دلار کانادا/آمریکا، یورو، درهم یا تومان — با فاکتور رسمی." },
      ]
    : [
        { icon: Languages, title: "Bilingual team (Persian/English)", desc: "Contracts, meetings and support in both languages — zero translation friction." },
        { icon: Clock, title: "Meetings in your timezone", desc: "Zoom/WhatsApp consultations at your comfortable hours — from Vancouver to Sydney." },
        { icon: CreditCard, title: "Pay in CAD, USD, EUR, AED or IRR", desc: "Transparent invoicing in your preferred currency." },
      ];
  return (
    <section className="border-y border-border bg-muted/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeader
          eyebrow={fa ? "دیاسپورا" : "Diaspora"}
          title={fa ? "مخصوص ایرانیان خارج از کشور" : "Built for Persian speakers abroad"}
          description={
            fa
              ? "صاحبان کسب‌وکارهای اجاره‌ای ایرانی‌تبار در کانادا، آمریکا، انگلیس، اروپا، استرالیا و خلیج فارس — ما با هر دو زبان بازار شما کار می‌کنیم."
              : "Persian-speaking rental business owners in Canada, the USA, the UK, Europe, Australia and the Persian Gulf — we work in both of your market's languages."
          }
        />
        <Reveal delay={120}>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {countries.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-teal-800 dark:text-emerald-300"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                {c}
              </span>
            ))}
          </div>
        </Reveal>
        <Reveal delay={160}>
          <p className="mt-5 text-center text-xs leading-6 text-muted-foreground">
            {fa ? "شهرهایی که می‌شناسیم و قبلاً برایشان کار کرده‌ایم:" : "Cities we know and have worked in:"}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {cities.map((c) => (
              <span
                key={c}
                className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground"
              >
                {c}
              </span>
            ))}
          </div>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {perks.map((p, i) => (
            <Reveal key={p.title} delay={i * 70}>
              <div className="h-full rounded-2xl border border-border bg-card p-5 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                <p.icon className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-extrabold text-foreground">{p.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">{p.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={240}>
          <p className="mt-8 text-center text-xs text-muted-foreground">
            {fa ? "همین صفحه به انگلیسی: " : "This page in Persian: "}
            <Link
              href={altPath}
              hrefLang={fa ? "en" : "fa"}
              prefetch={false}
              className="font-bold text-emerald-600 underline-offset-4 transition-colors hover:text-teal-700 hover:underline"
            >
              {fa ? "English version (for diaspora)" : "نسخهٔ فارسی"}
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

// ============ لینک متقابل به سرویس‌های دیگر ============
export function OtherServices({ locale, current }: { locale: ServiceLocale; current: ServiceSlug | "hub" }) {
  const fa = locale === "fa";
  const base = fa ? "/services" : "/en/services";
  const others = (Object.keys(SERVICES) as ServiceSlug[]).filter((s) => s !== current);
  return (
    <section className="bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeader
          eyebrow={fa ? "سرویس‌های دیگر" : "Other services"}
          title={fa ? "بقیهٔ مسیر رشد شما" : "The rest of your growth path"}
          description={
            fa
              ? "چهار سرویس ما دنده‌های یک موتور واحدند — سایت می‌سازد، سئو می‌آورد، ادز شتاب می‌دهد و قیف لید را به قرارداد می‌رساند."
              : "Our four services are gears of one engine — the website builds, SEO brings, Ads accelerates and the funnel converts leads into contracts."
          }
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((slug, i) => {
            const s = SERVICES[slug];
            const Icon = SERVICE_ICONS[slug];
            return (
              <Reveal key={slug} delay={i * 70}>
                <Link
                  href={`${base}/${slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <Icon className="h-5.5 w-5.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-foreground transition-colors group-hover:text-teal-700">
                    {fa ? s.faName : s.enName}
                  </h3>
                  <p className="mt-2 flex-1 text-[13px] leading-6 text-muted-foreground">
                    {fa ? s.faOneLiner : s.enOneLiner}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                    {fa ? "مشاهدهٔ جزئیات" : "View details"}
                    {fa ? <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  </span>
                </Link>
              </Reveal>
            );
          })}
          <Reveal delay={others.length * 70}>
            <Link
              href={base}
              className="group flex h-full flex-col rounded-2xl border border-emerald-600/25 bg-emerald-500/[0.06] p-6 transition-all hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700">
                <Sparkles className="h-5.5 w-5.5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-extrabold text-foreground">
                {fa ? "همهٔ خدمات" : "All services"}
              </h3>
              <p className="mt-2 flex-1 text-[13px] leading-6 text-muted-foreground">
                {fa
                  ? "مرور کامل چهار سرویس رشد رنتال برای کسب‌وکارهای اجاره — در یک صفحه."
                  : "The full overview of رنتال growth services for rental businesses — on one page."}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                {fa ? "صفحهٔ خدمات" : "Services hub"}
                {fa ? <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
              </span>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ============ راهنماهای مرتبط بلاگ ============
export function BlogGuidesSection({ locale, service }: { locale: ServiceLocale; service: ServiceSlug }) {
  const fa = locale === "fa";
  const guides = SERVICE_BLOG_GUIDES[service];
  return (
    <section className="border-y border-border bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeader
          eyebrow={fa ? "مطالعهٔ بیشتر" : "Further reading"}
          title={fa ? "راهنماهای عمیق بلاگ رنتال" : "Deep guides from the رنتال blog"}
          description={
            fa
              ? "قبل از هر تصمیمی، راهنماهای کامل و رایگان ما را بخوانید — همان دانشی که در سرویس‌ها پیاده می‌کنیم."
              : "Before any decision, read our free in-depth guides — the same knowledge we implement inside the services. (Guides are in Persian; we walk you through them in English on a call.)"
          }
        />
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {guides.map((g, i) => (
            <Reveal key={g.href} delay={i * 80}>
              <Link
                href={g.href}
                hrefLang="fa"
                prefetch={false}
                className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
              >
                <span className="inline-flex items-center gap-2 text-[11.5px] font-bold text-emerald-600">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {fa ? "راهنمای کامل" : "Complete guide · Persian"}
                </span>
                <h3 className="mt-3 text-[15px] font-extrabold leading-7 text-foreground transition-colors group-hover:text-teal-700">
                  {fa ? g.faTitle : g.enTitle}
                </h3>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                  {fa ? "خواندن راهنما" : "Read the guide"}
                  {fa ? <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
        <Reveal delay={200}>
          <div className="mt-8 text-center">
            <Link
              href={fa ? "/blog" : "/en/blog"}
              hrefLang={fa ? "fa" : "en"}
              prefetch={false}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
            >
              <BookOpen className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {fa ? "همهٔ مقالات بلاگ رنتال" : "All رنتال articles"}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ============ بخش فرم جذب لید (CTA نهایی) ============
// فرم خودش از فایل lead-form.tsx همان دایرکتوری صفحه به‌صورت prop تزریق
// می‌شود (هر صفحه سرویس، جزء کلاینت کوچک خودش را دارد).
export function LeadFormSection({
  locale,
  title,
  description,
  form,
}: {
  locale: ServiceLocale;
  title: string;
  description: string;
  form: ReactNode;
}) {
  const fa = locale === "fa";
  return (
    <section id="lead-form" className="relative overflow-hidden bg-slate-950">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute -bottom-32 right-1/5 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl" />
      </div>
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.2fr] lg:items-start lg:gap-14 lg:px-8">
        <div className="lg:sticky lg:top-24">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {fa ? "شروع رایگان" : "Free start"}
            </span>
          </Reveal>
          <Reveal delay={60}>
            <h2 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">{title}</h2>
          </Reveal>
          <Reveal delay={120}>
            <p className="mt-4 text-sm leading-8 text-slate-300 sm:text-[15px]">{description}</p>
          </Reveal>
          <Reveal delay={180}>
            <div className="mt-6 space-y-3">
              <a
                href={`https://wa.me/${CONTACT.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-bold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.07]"
              >
                <MessageCircle className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
                {fa ? "گفت‌وگو در واتس‌اپ (پاسخ سریع)" : "Chat on WhatsApp (fast reply)"}
              </a>
              <a
                href="https://t.me/rentalos"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-bold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.07]"
              >
                <Send className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
                {fa ? "پیام در تلگرام" : "Message on Telegram"}
              </a>
              <a
                href={`tel:${CONTACT.phoneRaw}`}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-bold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.07]"
              >
                <Phone className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
                <span dir="ltr">{CONTACT.phoneDisplay}</span>
              </a>
            </div>
          </Reveal>
        </div>
        <Reveal delay={140}>{form}</Reveal>
      </div>
    </section>
  );
}

// ============ نوار CTA تست رایگان ============
export function TrialCtaBand({
  locale,
  title,
  description,
}: {
  locale: ServiceLocale;
  title: string;
  description: string;
}) {
  const fa = locale === "fa";
  return (
    <section className="relative overflow-hidden bg-gradient-to-l from-teal-700 via-emerald-700 to-teal-800">
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:44px_44px]"
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8">
        <Reveal>
          <h2 className="mx-auto max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
            {title}
          </h2>
        </Reveal>
        <Reveal delay={80}>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-8 text-teal-50/90 sm:text-[15px]">{description}</p>
        </Reveal>
        <Reveal delay={140}>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              href="/auth?start=trial"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-8 text-sm font-extrabold text-teal-800 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-teal-50"
            >
              {fa ? "شروع ۷ روز تست رایگان" : "Start the 7-day free trial"}
              {fa ? <ChevronLeft className="h-4 w-4" aria-hidden="true" /> : <ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            </Link>
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-8 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              {fa ? "مشاورهٔ رایگان سرویس‌ها" : "Free services consultation"}
            </Link>
          </div>
        </Reveal>
        <Reveal delay={200}>
          <p className="mt-6 text-xs text-teal-50/75">
            {fa
              ? "بدون کارت بانکی · خروجی کامل داده در هر لحظه · پشتیبانی فارسی"
              : "No credit card · Full data export anytime · Persian & English support"}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
