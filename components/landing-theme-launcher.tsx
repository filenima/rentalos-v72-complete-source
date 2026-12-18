"use client";

/* ============================================================
 * LandingThemeLauncher — لانچر شناور «برترین تم‌های سال» (v16)
 * ============================================================
 * درخواست مالک: «مثل نرم‌افزار حسابداری رنتال، انتخاب تم رنگی در
 * صفحهٔ لندینگ» — دکمهٔ پالت شناور (پایین-چپ، RTL-aware، safe-area)
 * که پاپ‌آپی از ۱۰ تم رنگ سال ۲۰۲۳–۲۰۲۵ باز می‌کند؛ هر کارت
 * «پیش‌نمایش زندهٔ واقعی» دارد: با ایزوله‌کردن data-theme روی خود
 * کارت، رنگ‌های واقعی همان تم از globals.css روی مینی-UI می‌نشیند.
 *
 * - انتخاب = اعمال فوری روی «کل» سایت (پل واکنش‌گرایی تم) + ذخیره در
 *   localStorage (hoosh_theme) — وارد پنل که شود همان تم است + بازخورد toast.
 * - بج «پیش‌فرض سال» روی mocha (رنگ سال ۲۰۲۵ پنتون).
 * - فقط در مسیرهای عمومی/لندینگ رندر می‌شود (در /app مخفی — آنجا
 *   انتخابگر کامل تنظیمات در دسترس است). در iframe های embed هم مخفی.
 * - پاپ‌آپ باز می‌ماند تا کاربر چند تم را زنده امتحان کند؛ Esc/کلیک
 *   بیرون می‌بندد (Radix) + دکمهٔ بستن برای موبایل.
 */

import * as React from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Check, Paintbrush, RotateCcw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DEFAULT_THEME_ID,
  THEMES,
  useAppTheme,
} from "@/lib/theme-registry";
import { useAllThemes } from "@/lib/custom-themes";
import type { AppTheme } from "@/lib/theme-registry";

/* مسیرهایی که لانچر نباید ظاهر شود: اپِ لاگین‌شده و iframe های عمومی */
function isHiddenRoute(pathname: string | null): boolean {
  if (!pathname) return true; // تا مشخص‌شدن مسیر، رندر نکن (جلوگیری از فلش)
  return pathname.startsWith("/app") || pathname.startsWith("/embed");
}

export function LandingThemeLauncher() {
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  if (!mounted || isHiddenRoute(pathname)) return null;

  return (
    <div
      dir="rtl"
      className="fixed z-50"
      style={{
        left: "max(1.1rem, env(safe-area-inset-left))",
        bottom: "max(1.1rem, env(safe-area-inset-bottom))",
      }}
    >
      <LauncherPopover open={open} onOpenChange={setOpen} />
    </div>
  );
}

/* ============================================================
 * NavbarThemeButton (v60) — آیکن مینیمال تم رنگی در هدر لندینگ
 * ============================================================
 * درخواست مالک: «یک آیکن جذاب و مینیمال در هدر لندینگ که با کلیک رویش
 * بتوان تم رنگی سایت را عوض کرد». همان پاپ‌آپ برترین تم‌ها را باز
 * می‌کند اما با دکمهٔ فشردهٔ هم‌قد با سایر اکشن‌های نوبار — بدون
 * پالس/شناور؛ مینیمال و سبک (۴۴px هدف لمسی).
 */
export function NavbarThemeButton({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false);
  // FIX(hydration/v67): radix داخل PopoverTrigger با useId آی‌دی می‌سازد و در
  // استریم SSR این مقدار بین سرور و کلاینت پیشوند متفاوت می‌گیرد (هشدار
  // mismatch روی aria-controls — همان خانوادهٔ باگ v55 روی گرادیان لوگو).
  // الگوی قطعی این کدبیس: گیت mounted با placeholder هم‌ظاهر — سرور و اولین
  // رندر کلاینت هر دو placeholder را می‌دهند (تطابق کامل)، پاپ‌آپ فقط پس از
  // مونت سوار می‌شود (فریم اول)؛ هیچ تغییر بصری/قابلیتی ندارد.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="انتخاب تم رنگی سایت"
        title="تم رنگی سایت را تغییر دهید"
        className={cn(
          "relative inline-flex h-10 w-10 items-center justify-center rounded-xl",
          "border border-border/60 bg-card/60 text-foreground/80 backdrop-blur-sm",
          "transition-all hover:border-border hover:bg-card hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          className
        )}
      >
        <span aria-hidden="true" className="flex items-center gap-[3px]">
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--swatch-1)" }} />
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--swatch-2)" }} />
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--swatch-3)" }} />
        </span>
      </button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="انتخاب تم رنگی سایت"
          title="تم رنگی سایت را تغییر دهید"
          className={cn(
            "relative inline-flex h-10 w-10 items-center justify-center rounded-xl",
            "border border-border/60 bg-card/60 text-foreground/80 backdrop-blur-sm",
            "transition-all hover:border-border hover:bg-card hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            className
          )}
        >
          {/* سه نقطهٔ رنگی تم فعلی — نشانگر زنده و مینیمال */}
          <span aria-hidden="true" className="flex items-center gap-[3px]">
            <span className="h-2 w-2 rounded-full" style={{ background: "var(--swatch-1)" }} />
            <span className="h-2 w-2 rounded-full" style={{ background: "var(--swatch-2)" }} />
            <span className="h-2 w-2 rounded-full" style={{ background: "var(--swatch-3)" }} />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={10}
        className="w-[min(calc(100vw-2rem),24rem)] overflow-hidden rounded-2xl p-0"
      >
        <NavbarThemePanel onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

/* پنل مشترک هدر — همان گرید/انتخاب لانچر با تیتر فشرده‌تر */
function NavbarThemePanel({ onDone }: { onDone: () => void }) {
  const { themeId, setAppTheme, isDefault } = useAppTheme();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  /* v60: تم‌های سفارشی مدیر هم می‌آیند و تم‌های پنهان‌شده حذف می‌شوند */
  const { all } = useAllThemes(THEMES);

  const handleSelect = (theme: AppTheme) => {
    setAppTheme(theme.id);
    toast.success(`تم «${theme.nameFa}» اعمال شد`, {
      description: theme.tagline,
      duration: 2200,
    });
  };
  const handleReset = () => {
    setAppTheme(DEFAULT_THEME_ID);
    toast.success("بازگشت به تم پیش‌فرض رنتال", { duration: 2200 });
  };

  return (
    <div dir="rtl">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
        <p className="flex items-center gap-1.5 text-[12.5px] font-extrabold">
          <Paintbrush className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          تم رنگی سایت
        </p>
        <button
          type="button"
          onClick={onDone}
          aria-label="بستن"
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div
        role="radiogroup"
        aria-label="انتخاب تم رنگی"
        className="compact-scroll grid grid-cols-2 gap-2 overflow-y-auto overscroll-contain p-3"
        style={{ maxHeight: "min(52dvh, 23rem)" }}
      >
        {all.map((theme) => (
          <LauncherCard
            key={theme.id}
            theme={theme}
            isDark={isDark}
            selected={theme.id === themeId}
            onSelect={() => handleSelect(theme)}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border px-3.5 py-2.5">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: "var(--primary)" }}
          />
          <span className="truncate">
            فعال: <span className="font-bold text-foreground">{all.find((t) => t.id === themeId)?.nameFa ?? "پیش‌فرض"}</span>
          </span>
        </span>
        <button
          type="button"
          onClick={handleReset}
          disabled={isDefault}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          پیش‌فرض
        </button>
      </div>
    </div>
  );
}

/* ============================================================
 * پاپ‌آپ اصلی — گرید ۱۰ کارت با پیش‌نمایش زنده
 * ============================================================ */

function LauncherPopover({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { themeId, setAppTheme, isDefault } = useAppTheme();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  /* v60: تم‌های سفارشی مدیر + حذف پنهان‌شده‌ها */
  const { all } = useAllThemes(THEMES);
  const active = all.find((t) => t.id === themeId) ?? THEMES[0];

  // انتخاب تم + بازخورد toast (لحظه‌ای، با نام فارسی تم)
  const handleSelect = (theme: AppTheme) => {
    setAppTheme(theme.id);
    toast.success(`تم «${theme.nameFa}» اعمال شد`, {
      description: theme.tagline,
      duration: 2600,
    });
  };
  const handleReset = () => {
    setAppTheme(DEFAULT_THEME_ID);
    const def = THEMES.find((t) => t.id === DEFAULT_THEME_ID);
    toast.success(`بازگشت به تم پیش‌فرض سال${def ? ` (${def.nameFa})` : ""}`, {
      duration: 2600,
    });
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="انتخاب تم رنگی سایت — برترین تم‌های سال"
          title="برترین تم‌های سال را همین حالا امتحان کنید"
          className={cn(
            "relative flex items-center justify-center rounded-full text-white",
            "shadow-xl transition-transform duration-200 will-change-transform",
            "hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2",
            "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          )}
          style={{
            height: "3.25rem",
            width: "3.25rem",
            background: "var(--grad-primary)",
            boxShadow: "var(--glow-ring), 0 10px 26px -8px rgba(0,0,0,.45)",
          }}
        >
          {/* پالس نرم و ظریف — حلقه‌ای که نفس می‌کشد (فقط بدون reduce-motion) */}
          <span
            aria-hidden="true"
            className="theme-launcher-pulse pointer-events-none absolute inset-0 rounded-full"
          />
          <Paintbrush className="h-5 w-5 drop-shadow" aria-hidden="true" />
          {/* مینی‌نشان سه‌رنگِ تم فعلی — لرزش رنگ زنده */}
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 flex items-center gap-[2px] rounded-full bg-background/90 px-1 py-[1px] shadow-sm ring-1 ring-border"
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--swatch-1)" }} />
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--swatch-2)" }} />
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--swatch-3)" }} />
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="start"
        sideOffset={12}
        className="w-[min(calc(100vw-2.5rem),26rem)] p-0 overflow-hidden rounded-2xl"
      >
        {/* هدر */}
        <div className="flex items-center gap-2 border-b border-border bg-gradient-to-l from-primary/10 via-transparent to-transparent px-4 py-3">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-primary-foreground"
            style={{ background: "var(--grad-primary)" }}
            aria-hidden="true"
          >
            <Paintbrush className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[13px] font-extrabold leading-none">
              برترین تم‌های سال
              <Badge variant="secondary" className="px-1.5 text-[9px] gap-0.5 font-normal">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                {all.length} تم
              </Badge>
            </p>
            <p className="mt-1 truncate text-[10.5px] text-muted-foreground">
              رنگ‌های سال پنتون/WGSN — انتخاب شما همان لحظه روی کل سایت اعمال می‌شود.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="بستن"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* گرید کارت‌ها — پیش‌نمایش زندهٔ واقعی هر تم */}
        <div
          role="radiogroup"
          aria-label="انتخاب تم رنگی"
          className="compact-scroll grid grid-cols-2 gap-2 overflow-y-auto overscroll-contain p-3"
          style={{ maxHeight: "min(56dvh, 26rem)" }}
        >
          {all.map((theme) => (
            <LauncherCard
              key={theme.id}
              theme={theme}
              isDark={isDark}
              selected={theme.id === themeId}
              onSelect={() => handleSelect(theme)}
            />
          ))}
        </div>

        {/* پاورقی: تم فعلی + بازگشت به پیش‌فرض سال */}
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
          <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: "var(--primary)" }}
            />
            <span className="truncate">
              تم فعلی: <span className="font-bold text-foreground">{active.nameFa}</span>
            </span>
          </span>
          <button
            type="button"
            onClick={handleReset}
            disabled={isDefault}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            پیش‌فرض سال
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ============================================================
 * کارت تک‌تم (فشرده) — پیش‌نمایش زندهٔ مینی-اپ با رنگ واقعی تم
 * ============================================================ */

function LauncherCard({
  theme,
  isDark,
  selected,
  onSelect,
}: {
  theme: AppTheme;
  isDark: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`تم ${theme.nameFa}`}
      title={`${theme.nameFa} — ${theme.tagline}`}
      onClick={onSelect}
      className={cn(
        "group relative flex flex-col rounded-xl border text-right transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        selected
          ? "border-primary ring-2 ring-primary/30 shadow-md"
          : "border-border hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
      )}
    >
      {/* نشانگر انتخاب — با رنگ خود تم (داخل scope) */}
      {selected && (
        <span className="absolute -top-1.5 left-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[8px] font-bold text-primary-foreground shadow-md">
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
          فعال
        </span>
      )}

      {/* ===== scope ایزولهٔ تم: همهٔ رنگ‌های زیر واقعی‌اند ===== */}
      <span
        data-theme={theme.id}
        className={cn("block m-1 rounded-lg overflow-hidden", isDark && "dark")}
        aria-hidden="true"
      >
        {/* نوار گرادیان امضای تم */}
        <span
          className="relative block h-7 w-full overflow-hidden"
          style={{
            background:
              "linear-gradient(120deg, var(--swatch-1) 0%, var(--swatch-2) 55%, var(--swatch-3) 100%)",
          }}
        >
          <span
            className="absolute inset-0 opacity-60"
            style={{
              background:
                "radial-gradient(ellipse at 20% 120%, var(--glow) 0%, transparent 60%)",
            }}
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span
              className="text-[10px] font-bold tracking-wide"
              style={{
                color: "var(--swatch-3)",
                textShadow:
                  "0 1px 6px rgba(255,255,255,.45), 0 0 2px rgba(255,255,255,.8)",
              }}
            >
              {theme.nameFa}
            </span>
          </span>
        </span>

        {/* مینی-اپ: نمودار + دکمه‌ها */}
        <span
          className="flex flex-col gap-1 p-1.5 border-t"
          style={{ background: "var(--background)", borderColor: "var(--border)" }}
        >
          {/* نمودار میله‌ای با ۵ رنگ تم */}
          <span
            className="flex h-8 items-end justify-between gap-[3px] rounded-md border px-1.5 pb-0.5 pt-1"
            style={{ background: "var(--card)", borderColor: "var(--border)" }}
          >
            {["h-4", "h-6", "h-5", "h-7", "h-5"].map((h, i) => (
              <span
                key={i}
                className={cn("w-full rounded-t-[2px] transition-transform duration-300 group-hover:scale-y-110", h)}
                style={{ background: `var(--chart-${i + 1})`, transformOrigin: "bottom" }}
              />
            ))}
          </span>
          {/* دکمه‌ها */}
          <span className="flex items-center gap-1">
            <span
              className="rounded px-1.5 py-[2.5px] text-[8px] font-bold leading-none"
              style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
            >
              دکمه اصلی
            </span>
            <span
              className="rounded-full px-1.5 py-[2px] text-[7px] font-medium leading-none"
              style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
            >
              بج
            </span>
            <span
              className="ms-auto rounded border px-1.5 py-[2.5px] text-[8px] font-medium leading-none"
              style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
            >
              فرعی
            </span>
          </span>
        </span>
      </span>

      {/* ===== متادیتا (بیرون scope رنگی) ===== */}
      <span className="flex items-center gap-1 px-2 pb-1.5 pt-0.5">
        <span className="truncate text-[10.5px] font-bold text-foreground">{theme.nameFa}</span>
        {theme.id === DEFAULT_THEME_ID && (
          <Badge variant="secondary" className="h-4 shrink-0 px-1.5 text-[8px] gap-0.5">
            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
            پیش‌فرض سال
          </Badge>
        )}
      </span>
    </button>
  );
}

/* انیمیشن پالس نرم لانچر — فقط وقتی کاربر reduce-motion نخواسته فعال است */
<style>{`
  @keyframes themeLauncherPulse {
    0%, 100% {
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--glow) 45%, transparent);
    }
    50% {
      box-shadow: 0 0 0 8px color-mix(in srgb, var(--glow) 0%, transparent);
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .theme-launcher-pulse {
      animation: themeLauncherPulse 2.8s ease-in-out infinite;
    }
  }
`}</style>

export default LandingThemeLauncher;
