"use client";

import * as React from "react";
import { useAppTheme, THEMES, DEFAULT_THEME_ID } from "@/lib/theme-registry";
import { Check, Palette, Sparkles, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * ThemeShowcase — بخش «انتخاب تم رنگی» لندینگ (v5)
 * ============================================================================
 * نمایش ۱۰ تم برتر رنگی ۲۰۲۵ با پیش‌نمایش زندهٔ واقعی: هر کارت، تم خودش
 * را با data-theme ایزوله اعمال می‌کند و mini-UI داخلش با همان متغیرهای
 * CSS واقعی رندر می‌شود — چیزی که کاربر می‌بیند دقیقاً همان است که بعد
 * از «فعال‌سازی» در کل سایت و اپ خواهد دید (پل واکنش‌گرایی تم در
 * globals.css کلاس‌های teal/amber لندینگ را هم به تم انتخابی گره می‌زند).
 *
 * نکتهٔ روان‌شناسی: حس «مالکیت و کنترل» (Endowment + Choice Architecture) —
 * کاربری که رنگ دلخواهش را انتخاب کرده، محصول را «مال خود» می‌بیند و
 * احتمال ثبت‌نام و ماندگاری‌اش بالاتر می‌رود.
 */

/** ده تم «برترین‌های سال» — رنگ‌های سال پنتون/WGSN ۲۰۲۳–۲۰۲۵ (به ترتیب چیدمان رجیستری) */
const FLAGSHIP_THEMES = [
  "mocha",
  "peach",
  "lavender",
  "magenta",
  "aurora",
  "teal",
  "coral",
  "emerald",
  "sandstone",
  "midnight",
];
const FLAGSHIP = FLAGSHIP_THEMES.map((id) => THEMES.find((t) => t.id === id)).filter(
  (t): t is (typeof THEMES)[number] => Boolean(t)
);

/** آیکون سبک برای هر کارت — از خود تم می‌آید (روان‌شناسی رنگ) */
function ThemeCard({
  themeId,
  name,
  tagline,
  psychology,
  active,
  onApply,
  index,
}: {
  themeId: string;
  name: string;
  tagline: string;
  psychology: string;
  active: boolean;
  onApply: (id: string) => void;
  index: number;
}) {
  return (
    <div
      data-theme={themeId}
      dir="rtl"
      className={[
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition-all duration-300",
        "hover:-translate-y-1.5 hover:shadow-xl focus-within:-translate-y-1.5",
        active ? "ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--background)]" : "hover:border-[var(--primary)]/40",
      ].join(" ")}
      style={{
        background: "var(--card)",
        borderColor: active ? "var(--primary)" : "var(--border)",
        animationDelay: `${index * 70}ms`,
      }}
    >
      {/* نوار بالایی — رنگ اصلی + تأکید */}
      <div
        className="h-1.5 w-full"
        style={{ background: "var(--grad-primary)" }}
        aria-hidden="true"
      />

      {/* ===== پیش‌نمایش زندهٔ mini-UI با متغیرهای واقعی تم ===== */}
      <div
        className="relative m-3 mb-0 overflow-hidden rounded-xl border p-3"
        style={{ background: "var(--background)", borderColor: "var(--border)" }}
        aria-hidden="true"
      >
        {/* هدر ماک */}
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-4 w-4 rounded-md" style={{ background: "var(--grad-primary)" }} />
            <span className="h-2 w-10 rounded-full" style={{ background: "var(--muted-foreground)", opacity: 0.5 }} />
          </div>
          <span
            className="rounded-full px-2 py-0.5 text-[8px] font-bold"
            style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
          >
            PRO
          </span>
        </div>
        {/* بدنه: سایدبار + محتوا */}
        <div className="flex gap-2">
          <div
            className="flex w-8 shrink-0 flex-col gap-1 rounded-lg p-1.5"
            style={{ background: "var(--sidebar)" }}
          >
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="h-1.5 rounded-full"
                style={{
                  background: i === 0 ? "var(--primary)" : "var(--muted-foreground)",
                  opacity: i === 0 ? 1 : 0.35,
                }}
              />
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {/* نمودار میله‌ای با chart-1..5 */}
            <div className="flex h-10 items-end gap-1 rounded-lg p-1.5" style={{ background: "var(--muted)" }}>
              {[0.45, 0.75, 0.55, 0.95, 0.65].map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-sm transition-all duration-500 group-hover:opacity-100"
                  style={{
                    height: `${h * 100}%`,
                    background: `var(--chart-${(i % 5) + 1})`,
                    opacity: 0.85,
                  }}
                />
              ))}
            </div>
            {/* چیپ‌ها */}
            <div className="flex gap-1">
              <span className="h-3 flex-1 rounded-md" style={{ background: "var(--secondary)" }} />
              <span
                className="h-3 w-6 rounded-md"
                style={{ background: "var(--accent)", opacity: 0.85 }}
              />
            </div>
          </div>
        </div>
        {/* دکمهٔ ماک */}
        <div className="mt-2.5 flex items-center gap-1.5">
          <span
            className="inline-flex h-5 items-center rounded-md px-2.5 text-[8px] font-bold"
            style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
          >
            شروع رایگان
          </span>
          <span
            className="inline-flex h-5 items-center rounded-md border px-2 text-[8px] font-bold"
            style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
          >
            دمو
          </span>
        </div>
      </div>

      {/* ===== اطلاعات تم ===== */}
      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-extrabold" style={{ color: "var(--foreground)" }}>
            {name}
          </h3>
          {active ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
              style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
            >
              <Check className="h-3 w-3" aria-hidden="true" />
              تم فعلی
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-[11.5px] leading-5" style={{ color: "var(--muted-foreground)" }}>
          {tagline}
        </p>

        {/* سه سواچ رنگ */}
        <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          {["--primary", "--accent", "--chart-3"].map((v) => (
            <span
              key={v}
              className="h-4 w-4 rounded-full border"
              style={{ background: `var(${v})`, borderColor: "var(--border)" }}
            />
          ))}
          <span className="mr-auto text-[9.5px] font-medium" style={{ color: "var(--muted-foreground)", opacity: 0.8 }}>
            {psychology.split("—")[0].slice(0, 34)}…
          </span>
        </div>

        <button
          type="button"
          onClick={() => onApply(themeId)}
          className="mt-3.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-bold transition-all active:scale-[.98]"
          style={
            active
              ? { background: "var(--secondary)", color: "var(--secondary-foreground)" }
              : {
                  background: "var(--primary)",
                  color: "var(--primary-foreground)",
                  boxShadow: "var(--glow-ring)",
                }
          }
          aria-label={`فعال‌سازی تم ${name}`}
        >
          {active ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              فعال است
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              فعال‌سازی این تم
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function ThemeShowcase() {
  const { themeId, setAppTheme } = useAppTheme();
  const [revealed, setRevealed] = React.useState(false);
  const [appliedToast, setAppliedToast] = React.useState<string | null>(null);
  const sectionRef = React.useRef<HTMLElement>(null);

  // Reveal با IntersectionObserver — انیمیشن ورود پله‌ای
  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // تَست موفقیت اعمال — بعد از ۲ ثانیه محو می‌شود
  React.useEffect(() => {
    if (!appliedToast) return;
    const t = window.setTimeout(() => setAppliedToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [appliedToast]);

  const handleApply = React.useCallback(
    (id: string) => {
      setAppTheme(id);
      const theme = THEMES.find((t) => t.id === id);
      setAppliedToast(theme?.nameFa ?? "تم");
    },
    [setAppTheme]
  );

  return (
    <section
      ref={sectionRef}
      id="themes"
      dir="rtl"
      className="relative mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      aria-labelledby="themes-title"
    >
      {/* ===== هدر بخش ===== */}
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <Badge
          variant="outline"
          className="mb-4 gap-1.5 rounded-full border-teal-200 bg-teal-50 px-3.5 py-1.5 text-[12px] font-bold text-teal-700"
        >
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          ۱۰ تم برتر رنگی سال
        </Badge>
        <h2
          id="themes-title"
          className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-4xl"
        >
          رنگ سازمانی خود را انتخاب کنید
        </h2>
        <p className="mt-4 text-[15px] leading-8 text-slate-600">
          هویت بصری محصول باید حس کسب‌وکار شما را بازتاب دهد. یکی از ده تم طراحی‌شدهٔ
          سال را انتخاب کنید — همین حالا روی کل سایت اعمال می‌شود و در پنل مدیریت،
          گزارش‌ها و نمودارهایتان همراهتان می‌ماند.
        </p>
      </div>

      {/* ===== گرید کارت‌ها ===== */}
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        style={{ minHeight: 1 }}
      >
        {FLAGSHIP.map((t, i) => (
          <div
            key={t.id}
            className="theme-card-reveal"
            style={{
              opacity: revealed ? 1 : 0,
              transform: revealed ? "none" : "translateY(24px)",
              transition: `opacity .6s ease ${i * 70}ms, transform .6s cubic-bezier(.22,1,.36,1) ${i * 70}ms`,
            }}
          >
            <ThemeCard
              themeId={t.id}
              name={t.nameFa}
              tagline={t.tagline}
              psychology={t.psychology}
              active={themeId === t.id}
              onApply={handleApply}
              index={i}
            />
          </div>
        ))}
      </div>

      {/* بازنشانی + توضیح همگام‌سازی */}
      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-5 py-4 sm:flex-row">
        <p className="text-[12.5px] leading-6 text-slate-600">
          انتخاب شما روی همین مرورگر ذخیره می‌شود و هنگام ورود به پنل هم دقیقاً همین
          تم را خواهید دید. مدیر سیستم می‌تواند تم سازمانیِ پیش‌فرض را برای همهٔ
          کاربران شرکت تعیین کند.
        </p>
        {themeId !== DEFAULT_THEME_ID ? (
          <button
            type="button"
            onClick={() => handleApply(DEFAULT_THEME_ID)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-[12.5px] font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            بازگشت به تم پیش‌فرض
          </button>
        ) : null}
      </div>

      {/* توست موفقیت */}
      {appliedToast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-[13px] font-bold text-white shadow-2xl"
          style={{ animation: "themeToastIn .3s cubic-bezier(.22,1,.36,1) both" }}
        >
          تم «{appliedToast}» روی کل سایت اعمال شد ✓
        </div>
      ) : null}

      <style>{`
        @keyframes themeToastIn {
          from { opacity: 0; transform: translate(-50%, 12px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .theme-card-reveal { transition: none !important; }
        }
      `}</style>
    </section>
  );
}
