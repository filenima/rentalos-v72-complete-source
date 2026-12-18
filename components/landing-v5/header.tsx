"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Paintbrush,
  Menu,
  Moon,
  Sun,
  X,
  ArrowLeft,
  Check,
  Sparkles,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib/utils";
import { DEFAULT_THEME_ID, THEMES, useAppTheme } from "@/lib/theme-registry";

/**
 * LandingHeader (v5) — هدر شیشه‌ای مدرن لندینگ
 * ============================================================
 * جایگزین کامل ناوبری قدیمی:
 *  • دکمهٔ «انتخاب تم» مینیمال داخل خود هدر (به‌جای آیکن شناور حذف‌شده)
 *  • دکمهٔ روشن/تاریک مینیمال
 *  • لوگوی برندینگ زنده (از /api/branding — با آپلود لوگوی جدید عوض می‌شود)
 *  • موبایل: منوی تمام‌صفحهٔ سبک (بدون کتابخانهٔ سنگین)
 */

const NAV = [
  { href: "/#features", label: "امکانات" },
  { href: "/#industries", label: "صنایع" },
  { href: "/#pricing", label: "تعرفه" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/#faq", label: "سؤالات" },
];

interface Branding {
  appName: string;
  logoUrl: string;
}

export function LandingHeader() {
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [brand, setBrand] = React.useState<Branding | null>(null);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  // قفل اسکرول هنگام منوی موبایل
  React.useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled
            ? "border-b border-white/10 bg-[#04100d]/80 shadow-[0_8px_30px_rgba(0,0,0,.25)] backdrop-blur-xl"
            : "bg-transparent"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* لوگو */}
          <Link href="/" className="flex items-center gap-2.5" aria-label="صفحهٔ اصلی">
            <BrandMark
              className="h-9 w-9"
              logoUrl={brand?.logoUrl || undefined}
              appName={brand?.appName || "رنتال"}
            />
            <span className="text-base font-extrabold tracking-tight text-white">
              {brand?.appName || "رنتال"}
            </span>
          </Link>

          {/* ناوبری دسکتاپ */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="ناوبری اصلی">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* اکشن‌ها */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeButton />
            <DarkToggle />
            <Link
              href="/auth"
              className="hidden rounded-xl px-3.5 py-2 text-[13.5px] font-bold text-white/85 transition-colors hover:bg-white/10 hover:text-white sm:block"
            >
              ورود
            </Link>
            <Link
              href="/auth?start=trial"
              className="group relative hidden items-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-l from-emerald-500 to-teal-400 px-4 py-2.5 text-[13.5px] font-extrabold text-[#03211b] shadow-[0_6px_24px_rgba(16,185,129,.45)] transition-all hover:shadow-[0_8px_32px_rgba(16,185,129,.6)] active:scale-[.97] sm:flex"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-l from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              شروع رایگان
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            </Link>

            {/* همبرگر موبایل */}
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="باز کردن منو"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* منوی موبایل — تمام‌صفحه، سبک */}
      {open && (
        <div
          className="fixed inset-0 z-[70] flex flex-col bg-[#04100d]/97 backdrop-blur-2xl lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="منوی موبایل"
        >
          <div className="flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2.5">
              <BrandMark
                className="h-9 w-9"
                logoUrl={brand?.logoUrl || undefined}
                appName={brand?.appName || "رنتال"}
              />
              <span className="font-extrabold text-white">{brand?.appName || "رنتال"}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن منو"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex flex-1 flex-col justify-center gap-1 px-6" aria-label="ناوبری موبایل">
            {NAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="border-b border-white/5 py-4 text-2xl font-extrabold text-white/90 transition-colors hover:text-emerald-300"
                style={{ animation: `l5-menu-in .5s cubic-bezier(.22,1,.36,1) ${i * 60}ms both` }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="space-y-2.5 p-6 pb-10">
            <Link
              href="/auth?start=trial"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-400 py-3.5 text-base font-extrabold text-[#03211b] shadow-[0_8px_28px_rgba(16,185,129,.4)]"
            >
              شروع رایگان ۷ روزه
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Link
              href="/auth?start=demo"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center rounded-2xl border border-white/15 py-3.5 text-base font-bold text-white/90"
            >
              مشاهدهٔ دمو
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

/* ============ دکمهٔ مینیمال تم — داخل هدر ============ */
function ThemeButton() {
  const { themeId, setAppTheme } = useAppTheme();
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="انتخاب رنگ‌بندی"
          title="انتخاب رنگ‌بندی"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-95"
        >
          <Paintbrush className="h-[18px] w-[18px]" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={10}
        className="w-[320px] rounded-2xl border border-white/10 bg-[#0a1512]/97 p-3 text-white shadow-2xl backdrop-blur-xl"
      >
        <p className="mb-2.5 flex items-center gap-1.5 px-1 text-xs font-bold text-white/60">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          رنگ‌بندی سایت را انتخاب کنید
        </p>
        <div className="grid max-h-[52vh] grid-cols-2 gap-2 overflow-y-auto l5-scroll">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setAppTheme(t.id);
                setOpen(false);
              }}
              data-theme={t.id}
              className={cn(
                "group relative overflow-hidden rounded-xl border p-2.5 text-right transition-all hover:scale-[1.02]",
                themeId === t.id
                  ? "border-emerald-400/60 ring-1 ring-emerald-400/40"
                  : "border-white/10 hover:border-white/25"
              )}
              style={{ background: "color-mix(in srgb, var(--background, #0a1512) 88%, transparent)" }}
            >
              {/* پیش‌نمایش زندهٔ پالت روی مینی-UI */}
              <span className="flex items-center gap-1.5">
                <span
                  className="h-4 w-4 rounded-full"
                  style={{ background: "var(--primary, #10b981)" }}
                />
                <span
                  className="h-4 w-4 rounded-full opacity-70"
                  style={{ background: "var(--accent, #f59e0b)" }}
                />
                <span
                  className="h-4 w-4 rounded-full border"
                  style={{ borderColor: "var(--border, #ffffff22)" }}
                />
              </span>
              <span className="mt-2 block truncate text-[12.5px] font-bold">{t.nameFa}</span>
              {themeId === t.id && (
                <span className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[#03211b]">
                  <Check className="h-3 w-3" />
                </span>
              )}
              {t.id === DEFAULT_THEME_ID && (
                <span className="absolute bottom-2 left-2 rounded-full bg-amber-400/90 px-1.5 text-[9px] font-bold text-[#3b2a05]">
                  پیش‌فرض
                </span>
              )}
            </button>
          ))}
        </div>
        <p className="mt-2.5 px-1 text-[11px] leading-relaxed text-white/45">
          انتخاب شما روی کل سایت و پنل اعمال و ذخیره می‌شود.
        </p>
      </PopoverContent>
    </Popover>
  );
}

/* ============ دکمهٔ مینیمال روشن/تاریک ============ */
function DarkToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <button
      type="button"
      aria-label={isDark ? "حالت روشن" : "حالت تاریک"}
      title={isDark ? "حالت روشن" : "حالت تاریک"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-95"
    >
      {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
