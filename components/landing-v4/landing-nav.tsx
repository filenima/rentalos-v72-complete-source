"use client";

import * as React from "react";
import { Menu, X, LogIn } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";
import { useBranding } from "@/hooks/use-branding";
import { CtaLauncher } from "./cta-launcher";

/**
 * LandingNav — نوار بالای لندینگ سرور-رندرشده (جزیرهٔ کلاینت)
 * گلس/چسبان با اسکرول + منوی موبایل + دکمه‌های ورود و شروع رایگان.
 */

const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/features", label: "امکانات" },
  { href: "/pricing", label: "قیمت‌گذاری" },
  { href: "/industries", label: "صنایع" },
  { href: "/cities", label: "شهرها" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/calculators", label: "ماشین‌حساب‌ها" },
];

export function LandingNav() {
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { branding } = useBranding();

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-slate-950/80 shadow-lg shadow-black/20 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* برند */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={branding.appName || "رنتال"}>
          <BrandMark className="h-8 w-8" logoUrl={branding.logoUrl} appName={branding.appName} />
          <span className="flex flex-col leading-tight">
            <span className="text-[15px] font-extrabold tracking-tight text-white">
              {branding.appName || "رنتال"}
            </span>
            <span className="hidden text-[10px] text-teal-200/70 sm:block">
              سیستم‌عامل اجاره تجهیزات
            </span>
          </span>
        </Link>

        {/* لینک‌های دسکتاپ */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="ناوبری اصلی">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-200/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* اکشن‌ها */}
        <div className="flex items-center gap-2">
          <Link
            href="/pricing"
            className="hidden h-9 items-center rounded-lg border border-white/20 bg-white/10 px-4 text-[12.5px] font-bold text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/20 md:inline-flex"
          >
            تعرفه‌ها
          </Link>
          <div className="hidden sm:block">
            <CtaLauncher variant="nav" />
          </div>
          {/* موبایل: فقط ورود + همبرگر */}
          <a
            href="#app-login"
            onClick={(e) => {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent("ros:open-login"));
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/10 sm:hidden"
            aria-label="ورود به حساب"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "بستن منو" : "باز کردن منو"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/10 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* منوی موبایل */}
      {menuOpen && (
        <div className="border-t border-white/10 bg-slate-950/95 backdrop-blur-xl lg:hidden">
          <nav className="mx-auto grid w-full max-w-7xl gap-1 px-4 py-4 sm:px-6" aria-label="ناوبری موبایل">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 sm:hidden">
              <CtaLauncher variant="compact" />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
