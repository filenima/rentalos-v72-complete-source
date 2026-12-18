"use client";

import * as React from "react";
import Link from "next/link";
import {
  Menu,
  X,
  ArrowLeft,
  Check,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { LandingThemePicker } from "@/components/ux/landing-theme-picker";
import { cn } from "@/lib/utils";

/**
 * LandingHeader (v6) — هدر روشنِ مینیمال لندینگ
 * ============================================================
 * بازطراحی کامل برای تم روشن خالص (بدون هیچ ترکیب تم تاریک):
 *  • پس‌زمینهٔ سفید شیشه‌ای، متن تیره، اکسنت تیل #0d9488
 *  • دکمهٔ «انتخاب رنگ‌بندی» مینیمال داخل خود هدر
 *  • دکمهٔ روشن/تاریک مینیمال
 *  • لوگوی برندینگ زنده (از /api/branding — با آپلود لوگوی جدید عوض می‌شود)
 *  • موبایل: منوی تمام‌صفحهٔ سبک روشن (بدون کتابخانهٔ سنگین)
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
        if (!alive || !d?.appName) return;
        // FIX(v8): رندر اولیه همیشه برندِ پیش‌فرض است (بدون pop-in).
        // setState فقط وقتی انجام می‌شود که برندِ واکشی‌شده واقعاً با
        // پیش‌فرض متفاوت باشد؛ در حالت عادی هیچ رندر مجددی رخ نمی‌دهد.
        const next = { appName: d.appName, logoUrl: d.logoUrl || "" };
        if (next.appName === "رنتال" && !next.logoUrl) return;
        setBrand(next);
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
            ? "border-b border-stone-200/80 bg-white/85 shadow-[0_6px_24px_rgba(15,23,42,.06)] backdrop-blur-xl"
            : "border-b border-transparent bg-white/60 backdrop-blur-md"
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
            <span className="text-base font-extrabold tracking-tight text-stone-900">
              {brand?.appName || "رنتال"}
            </span>
          </Link>

          {/* ناوبری دسکتاپ */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="ناوبری اصلی">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-[13.5px] font-semibold text-stone-600 transition-colors hover:bg-teal-50 hover:text-teal-700"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* اکشن‌ها */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* FIX(v49): انتخابگر ۱۰ تم برگزیدهٔ سال به درخواست مالک روی لندینگ فعال شد —
                کل صفحه هم‌رنگ تم انتخابی می‌شود (پل واکنش‌گرایی تم در globals.css) */}
            <LandingThemePicker />
            <Link
              href="/auth"
              className="hidden rounded-xl px-3.5 py-2 text-[13.5px] font-bold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900 sm:block"
            >
              ورود
            </Link>
            <Link
              href="/auth?start=trial"
              className="group relative hidden items-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-l from-teal-600 to-teal-500 px-4 py-2.5 text-[13.5px] font-extrabold text-white shadow-[0_6px_20px_rgba(13,148,136,.35)] transition-all hover:shadow-[0_8px_28px_rgba(13,148,136,.5)] active:scale-[.97] sm:flex"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-l from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              شروع رایگان
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            </Link>

            {/* همبرگر موبایل */}
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="باز کردن منو"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-700 transition-colors hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* منوی موبایل — تمام‌صفحه، روشن و سبک */}
      {open && (
        <div
          className="fixed inset-0 z-[70] flex flex-col bg-white/98 backdrop-blur-2xl lg:hidden"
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
              <span className="font-extrabold text-stone-900">{brand?.appName || "رنتال"}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن منو"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-700 transition-colors hover:bg-stone-100"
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
                className="border-b border-stone-100 py-4 text-2xl font-extrabold text-stone-800 transition-colors hover:text-teal-600"
                style={{ animation: `l6-menu-in .5s cubic-bezier(.22,1,.36,1) ${i * 60}ms both` }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="space-y-2.5 p-6 pb-10">
            <Link
              href="/auth?start=trial"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-teal-600 to-teal-500 py-3.5 text-base font-extrabold text-white shadow-[0_8px_24px_rgba(13,148,136,.35)]"
            >
              شروع رایگان ۷ روزه
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Link
              href="/auth?start=demo"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center rounded-2xl border border-stone-200 bg-white py-3.5 text-base font-bold text-stone-700"
            >
              مشاهدهٔ دمو
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

