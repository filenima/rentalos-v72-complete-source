"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { NavbarThemeButton } from "@/components/landing-theme-launcher";

/**
 * Navbar (v8.1 — polish + TASK-3 دو-تم) — نوبار شیشه‌ای چسبان
 * ===========================================================================
 * • بالای صفحه (روی هیرو): شفاف با متن مُد-آگاه (--lnd-hero-ink):
 *   تاریک = روشن مثل قبل، روشن = جوهر تیره روی کاغذ عاجی.
 * • بعد از ۲۴px اسکرول: شیشه‌ای با blur + قاب توکن‌محور (bg-background)
 *   → در مُد روشن و تاریک هر دو درست دیده می‌شود.
 * • TASK-3: دکمهٔ تغییر تم (روشن/تاریک/سیستم) حالا در نوبار — برجسته،
 *   هم‌ارتفاع سایر اکشن‌ها (چرخه: light → dark → system).
 * • POLLISH(G15→m-brand): نشان برند بازطراحی شد — «کلید اجاره» (نماد جهانی
 *   اجاره/رنتال) روی بج گردگوشه با گرادیان تیل→زمرد + رویهٔ شیشه‌ای و قاب
 *   داخلی سفید؛ در ۲۴px هم خوانا و حرفه‌ای. لوگوی آپلودی سوپرادمین همچنان
 *   پشتیبانی می‌شود. واوردمارک «رنتال» با گرادیان برند + هالهٔ ظریف (l8-brand-word).
 * • POLLISH(G16): «ورود» به‌صورت دکمهٔ ghost با قاب و هم‌ارتفاع CTA.
 * • موبایل: همبرگر → پنل سر پایین با انیمیشن CSS؛ بستن با Escape.
 * • m-fix: دکمه‌های آیکونی shrink-0 (دیگر در عرض‌های ≤۳۶۰ له نمی‌شوند) و
 *   لانچر تم رنگی فقط از sm به بالا (در موبایل با فضا رقابت نمی‌کند؛
 *   کلید روشن/تاریک همیشه حاضر است).
 * • هدف لمسی ≥ ۴۴px، focus-visible روی همهٔ اکشن‌ها.
 */

const NAV = [
  { href: "/#features", label: "ویژگی‌ها" },
  { href: "/#industries", label: "صنایع" },
  { href: "/#pricing", label: "تعرفه" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/#faq", label: "سوالات" },
];

interface Branding {
  appName: string;
  logoUrl: string;
}

/** نشان برند (v67 — بازگشت به طرح قبلی به خواستهٔ مالک):
 * «تقویم + تیک کهربایی» — همان نشان قبلیِ هم‌هویت با فاوآیکون و BrandMark
 * (components/brand/brand-mark.tsx). طرح «کلید اجاره» حذف شد. */
function NavLogoMark({ logoUrl, appName }: { logoUrl?: string; appName: string }) {
  const [imgBroken, setImgBroken] = React.useState(false);
  // FIX(hydration/v55): useId در رندرهای HMR/استریم بین سرور و کلاینت پیشوند
  // متفاوت می‌ساخت (هشدار mismatch روی id گرادیان). id ایستا و قطعی —
  // این کامپوننت فقط یک‌بار در صفحه رندر می‌شود پس تصادم id ممکن نیست.
  const gid = "rental-nav-logo-grad";

  if (logoUrl && !imgBroken) {
    return (
      <img
        src={logoUrl}
        alt={appName}
        className="h-9 w-9 rounded-xl object-cover"
        onError={() => setImgBroken(true)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 30 30"
      role="img"
      aria-label={appName}
      className="h-9 w-9 shrink-0 select-none rounded-[10px] drop-shadow-[0_2px_8px_rgba(18,48,74,0.35)] transition-transform duration-200"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* گرادیان اصلی — زمرد→تیل (همان هویت قبلی + فاوآیکون) */}
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="0.5" stopColor="#10b981" />
          <stop offset="1" stopColor="#115e59" />
        </linearGradient>
        <linearGradient id={`${gid}-sheen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="29" height="29" rx="9.5" fill={`url(#${gid})`} />
      <rect x="0.5" y="0.5" width="29" height="29" rx="9.5" fill={`url(#${gid}-sheen)`} />
      <rect
        x="1.1"
        y="1.1"
        width="27.8"
        height="27.8"
        rx="9"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.25"
        strokeWidth="0.7"
      />
      {/* نشان رنتال — تقویم با تیک کهربایی (طرح قبلی محبوب) */}
      <g fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round">
        <rect x="8.2" y="9" width="13.6" height="13.2" rx="2.9" />
        <path d="M11.8 6.9 v2.6" />
        <path d="M18.2 6.9 v2.6" />
        <path d="M8.2 13.3 h13.6" strokeOpacity="0.85" strokeWidth="1.1" />
      </g>
      <path d="M12.2 17.6 l2.6 2.6 l5 -5.4" fill="none" stroke="#fbbf24" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      {/* اسپارک — نشانگر هوشمندی، گوشهٔ بالا-راست */}
      <path
        d="M25.8,3.5 c0.3,0.75 0.75,1.2 1.4,1.4 c-0.65,0.2 -1.1,0.65 -1.4,1.4 c-0.3,-0.75 -0.75,-1.2 -1.4,-1.4 c0.65,-0.2 1.1,-0.65 1.4,-1.4 Z"
        fill="#ffffff"
        fillOpacity="0.95"
      />
      <circle cx="24.1" cy="2.6" r="0.45" fill="#ffffff" fillOpacity="0.6" />
      <circle cx="27.2" cy="8.1" r="0.4" fill="#ffffff" fillOpacity="0.5" />
    </svg>
  );
}

export function LandingNavbar() {
  const [scrolled, setScrolled] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [brand, setBrand] = React.useState<Branding | null>(null);

  // v59: هدر شفاف است (بدون پس‌زمینه) و موقع اسکرول به پایین مخفی می‌شود؛
  // با اسکرول به بالا یا رسیدن به بالای صفحه دوباره ظاهر می‌شود (الگوی
  // hide-on-scroll-down رایج در سایت‌های مدرن — فضای صفحه را آزاد می‌کند).
  const lastY = React.useRef(0);
  React.useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const goingDown = y > lastY.current;
      setScrolled(y > 24);
      // فقط بعد از عبور از نوار خودش مخفی شود (فاصلهٔ امن = ارتفاع نوار × ۲)
      setHidden(goingDown && y > 128 && !open);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  // با باز شدن منوی موبایل هدر ظاهر می‌ماند
  React.useEffect(() => {
    if (open) setHidden(false);
  }, [open]);

  React.useEffect(() => {
    let alive = true;
    fetch("/api/branding")
      .then((r) => r.json())
      .then((d) => {
        if (alive && d?.appName) {
          setBrand({ appName: d.appName, logoUrl: d.logoUrl || "" });
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // بستن پنل موبایل با Escape
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // m-fix(2-c): قفل اسکرول بدنه هنگام باز بودن منوی موبایل — پنل سر پایینِ
  // نوبار باز می‌شود و پشتش محتوای صفحه جابه‌جا می‌شد؛ تا بسته نشود (کلیک
  // روی لینک/Escape/دکمهٔ همبرگر) اسکرول قفل می‌ماند. مقدار قبلی inline
  // بازگردانده می‌شود تا با قواعد globals (مثل overflow-x: clip موبایل)
  // تداخلی پیش نیاید.
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const appName = brand?.appName || "رنتال";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300 will-change-transform",
        hidden
          ? "pointer-events-none -translate-y-full opacity-0"
          : "translate-y-0 opacity-100",
        scrolled || open
          ? "border-b border-border bg-background/85 shadow-[0_8px_30px_-12px_rgba(2,20,18,.25)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
      aria-hidden={hidden}
    >
      {/* m-fix(320px): ردیف موبایل فشرده‌تر — px-3 + gap-2 تا لوگو، کلید تم،
          CTA و همبرگر همه در عرض ۳۲۰px جا شوند (قبلاً همبرگر ۱۱px بیرون
          می‌افتاد و واوردمارکِ گرادیانی له می‌شد) */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* لوگو */}
        <Link
          href="/"
          className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400"
          aria-label={`${appName} — صفحهٔ اصلی`}
        >
          <NavLogoMark logoUrl={brand?.logoUrl || undefined} appName={appName} />
          {/* m-brand: واوردمارک گرادیانی برند — در هر دو مُد روی هیرو و هدر
              اسکرول‌شده کنتراست دارد؛ tracking حذف شد (خط فارسی نپاره شود).
              m-fix: nowrap + shrink-0 تا با گرادیانِ background-clip:text هیچ‌وقت
              بریده/له نشود (کمربند ایمنی عرض‌های ≤۳۲۰px) */}
          <span className="l8-brand-word shrink-0 whitespace-nowrap text-[17px] leading-none">{appName}</span>
        </Link>

        {/* ناوبری دسکتاپ */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="ناوبری اصلی">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3.5 py-3 text-[13.5px] font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400",
                scrolled
                  ? "text-foreground/75 hover:bg-teal-500/10 hover:text-teal-700"
                  : "text-[var(--lnd-hero-ink)]/80 hover:bg-black/5 hover:text-[var(--lnd-hero-ink)] dark:hover:bg-white/10 dark:hover:text-white"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* اکشن‌ها — POLLISH(G16): ورود به‌صورت ghost با قاب، هم‌ارتفاع CTA
            + TASK-3: کلید تغییر تم برجسته (روشن/تاریک/سیستم)
            m-fix: gap-1.5 در موبایل (فشرده‌تر) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* v60: آیکن مینیمال تم رنگی — درخواست مالک (کلیک = تعویض تم کل سایت)
              m-fix: فقط از sm به بالا — در موبایل با فضا رقابت نمی‌کند؛ کلید
              روشن/تاریک + راهنمای پنل موبایل جایگزینش است. */}
          <NavbarThemeButton
            className={cn(
              "hidden h-11 w-11 shrink-0 sm:inline-flex",
              scrolled || open
                ? "border-border bg-card/60 hover:border-teal-400/60"
                : "lnd-glass border-[var(--lnd-ghost-border)] hover:border-[var(--lnd-ghost-hover-border)]"
            )}
          />
          {/* کلید تم — همیشه نمایان (دسکتاپ + موبایل)، قاب‌دار و برجسته */}
          <ThemeToggle
            className={cn(
              "h-11 w-11 shrink-0 rounded-xl border text-[var(--lnd-hero-ink)] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400",
              scrolled || open
                ? "border-border bg-card/60 text-foreground hover:border-teal-400/60 hover:text-teal-700"
                : "lnd-glass border-[var(--lnd-ghost-border)] text-[var(--lnd-hero-ink)] hover:border-[var(--lnd-ghost-hover-border)]"
            )}
          />
          <Link
            href="/auth"
            className={cn(
              "hidden h-11 items-center rounded-xl border px-4 text-[13.5px] font-bold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 sm:inline-flex",
              scrolled || open
                ? "border-border bg-card/60 text-foreground/80 hover:border-teal-400/60 hover:text-teal-700"
                : "lnd-btn-ghost"
            )}
          >
            ورود
          </Link>
          <Link
            href="/auth?start=trial"
            className="l8-btn-primary l8-shine group inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 sm:px-5 sm:text-[13.5px]"
          >
            شروع رایگان
            {/* m-fix: فلش فقط از sm به بالا — در ≤۳۶۰px عرضِ CTA را حفظ می‌کند */}
            <ArrowLeft
              className="hidden h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5 sm:block"
              aria-hidden="true"
            />
          </Link>

          {/* همبرگر موبایل */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "بستن منو" : "باز کردن منو"}
            aria-expanded={open}
            aria-controls="l8-mobile-panel"
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 lg:hidden",
              scrolled || open
                ? "text-foreground hover:bg-secondary"
                : "text-[var(--lnd-hero-ink)] hover:bg-black/5 dark:hover:bg-white/10"
            )}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* پنل موبایل — سر پایین زیر نوبار */}
      {open && (
        <div
          id="l8-mobile-panel"
          className="l8-panel border-t border-border bg-background/95 backdrop-blur-2xl lg:hidden"
        >
          <nav className="mx-auto max-w-7xl px-4 pb-5 pt-2 sm:px-6" aria-label="ناوبری موبایل">
            {NAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${i * 55}ms` }}
                className="l8-menu-item flex min-h-[48px] items-center justify-between border-b border-border/60 py-3 text-[15.5px] font-extrabold text-foreground/85 transition-colors hover:text-teal-700"
              >
                {item.label}
                <ArrowLeft className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/auth"
                onClick={() => setOpen(false)}
                className="inline-flex h-12 items-center justify-center rounded-2xl border border-border bg-card text-[14px] font-bold text-foreground transition-colors hover:border-teal-400"
              >
                ورود
              </Link>
              <Link
                href="/auth?start=trial"
                onClick={() => setOpen(false)}
                className="l8-btn-primary inline-flex h-12 items-center justify-center rounded-2xl text-[14px] font-extrabold"
              >
                شروع رایگان
              </Link>
            </div>
            {/* TASK-3: راهنمای تم داخل پنل موبایل — کلید تم بالای پنل همیشه دیده می‌شود */}
            <p className="mt-3 text-center text-[10.5px] font-semibold text-muted-foreground">
              با کلید بالا، حالت روشن/تاریک/سیستم را عوض کنید
            </p>
          </nav>
        </div>
      )}
    </header>
  );
}
