"use client";

/**
 * tool-ui — اجزای مشترک رابط ماشین‌حساب‌های اجاره تجهیزات (Task 7)
 * ============================================================================
 * الگوهای مشترک برای ابزارهای تخصصی اجاره (/calculators/*):
 *  • ToolInput — ورودی عددی زنده با برچسب، راهنمای تولتیپ، واحد و دکمه‌های گام
 *  • ToolStat — کارت نتیجه با عدد درشت و هایلایت رنگی
 *  • BreakdownRow — ردیف تفکیک فرمول با نوار پیشرفت
 *  • CopyResultButton / PrintResultButton — کپی و چاپ نتیجه
 *  • ToolGroupTitle — عنوان گروه‌بندی ورودی‌ها
 *  • ToolDisclaimer — جعبهٔ فرض‌ها و سلب مسئولیت
 *
 * همهٔ ابزارها محاسبه را در مرورگر انجام می‌دهند — بدون ارسال داده.
 */

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  Info,
  Minus,
  Plus,
  Printer,
  RotateCcw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatCompactToman, formatNumber, toPersianDigits } from "@/lib/persian";

/* ------------------------------------------------------------------ */
/* faDecimal — عدد اعشاری با ارقام فارسی و ممیز فارسی (٫)               */
/* ------------------------------------------------------------------ */

export function faDecimal(v: number, decimals = 1): string {
  if (!Number.isFinite(v)) return "—";
  return toPersianDigits(v.toFixed(decimals).replace(".", "٫"));
}

/* ------------------------------------------------------------------ */
/* ToolInput — ورودی عددی زنده                                         */
/* ------------------------------------------------------------------ */

export interface ToolInputProps {
  label: string;
  /** راهنمای آموزشی (تولتیپ کنار برچسب) */
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  /** گام دکمه‌های +/− */
  step?: number;
  /** واحد نمایش کنار مقدار (تومان، ٪، روز، ...) */
  unit?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export function ToolInput({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 100_000_000_000,
  step = 1,
  unit,
  icon: Icon,
}: ToolInputProps) {
  // در حالت تایپ، متن خام کاربر نمایش داده می‌شود؛ بعد از blur قالب فارسی
  const [text, setText] = React.useState<string | null>(null);

  const parse = (raw: string): number | null => {
    const en = raw
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[^\d]/g, "");
    if (!en) return null;
    return Math.min(max, Math.max(min, Number(en)));
  };

  const handle = (raw: string) => {
    const n = parse(raw);
    setText(raw);
    onChange(n ?? min);
  };

  const bump = (dir: 1 | -1) => {
    const next = Math.min(max, Math.max(min, value + dir * step));
    onChange(next);
    setText(null);
  };

  const stepLabel =
    unit === "تومان" && step >= 1_000_000
      ? formatCompactToman(step)
      : `${formatNumber(step)} ${unit ?? ""}`.trim();

  // نمایش: در حال تایپ → ارقام کاربر؛ در حالت عادی → عدد با جداکنندهٔ فارسی
  const display =
    text !== null
      ? text
      : value === 0
        ? ""
        : formatNumber(value);

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        {Icon ? <Icon className="h-3.5 w-3.5 text-primary/80" /> : null}
        {label}
        {hint ? (
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={`راهنمای ${label}`}
                  className="text-muted-foreground/70 transition-colors hover:text-primary"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-64 text-right text-xs leading-relaxed">
                {hint}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : null}
      </label>
      <div className="relative">
        <Input
          inputMode="numeric"
          dir="ltr"
          value={display}
          onChange={(e) => handle(e.target.value)}
          onFocus={() => setText(value ? String(value) : "")}
          onBlur={() => setText(null)}
          placeholder={formatNumber(min || 0)}
          className="h-11 pl-14 pr-3 text-left font-semibold tabular-nums"
          aria-label={label}
        />
        {unit ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
            {unit}
          </span>
        ) : null}
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>گام: {stepLabel}</span>
        <span className="flex gap-1">
          <button
            type="button"
            onClick={() => bump(-1)}
            aria-label={`کاهش ${label}`}
            className="rounded-md border border-border bg-muted/50 px-1.5 py-0.5 transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => bump(1)}
            aria-label={`افزایش ${label}`}
            className="rounded-md border border-border bg-muted/50 px-1.5 py-0.5 transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Plus className="h-3 w-3" />
          </button>
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ToolSlider — اسلایدر + ورودی عددی (هر دو با هم)                      */
/* ------------------------------------------------------------------ */

export function ToolSlider({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit,
  icon: Icon,
  formatValue,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  icon?: React.ComponentType<{ className?: string }>;
  /** نمایش مقدار کنار برچسب (پیش‌فرض: عدد + واحد با ارقام فارسی) */
  formatValue?: (v: number) => string;
}) {
  const display = formatValue
    ? formatValue(value)
    : `${formatNumber(value)}${unit ? ` ${unit}` : ""}`;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          {Icon ? <Icon className="h-3.5 w-3.5 text-primary/80" /> : null}
          {label}
          {hint ? (
            <TooltipProvider delayDuration={150}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={`راهنمای ${label}`}
                    className="text-muted-foreground/70 transition-colors hover:text-primary"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-64 text-right text-xs leading-relaxed">
                  {hint}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : null}
        </label>
        <span className="rounded-md border border-primary/20 bg-primary/[0.06] px-2 py-0.5 text-[11px] font-bold tabular-nums text-primary">
          {display}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(Array.isArray(v) ? (v[0] ?? value) : value)}
        aria-label={label}
        className="py-1"
      />
      <div className="flex justify-between text-[10px] text-muted-foreground/70" aria-hidden="true">
        <span>{formatValue ? formatValue(min) : `${formatNumber(min)}${unit ? ` ${unit}` : ""}`}</span>
        <span>{formatValue ? formatValue(max) : `${formatNumber(max)}${unit ? ` ${unit}` : ""}`}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ToolGroupTitle — عنوان گروه ورودی‌ها                                 */
/* ------------------------------------------------------------------ */

export function ToolGroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground">
      <span className="h-1 w-4 rounded-full bg-primary/50" aria-hidden="true" />
      {children}
    </h4>
  );
}

/* ------------------------------------------------------------------ */
/* ToolStat — کارت نتیجه با عدد درشت                                    */
/* ------------------------------------------------------------------ */

export type StatTone = "default" | "primary" | "emerald" | "amber" | "rose";

const STAT_TONES: Record<StatTone, { value: string; accent: string }> = {
  default: { value: "text-foreground", accent: "bg-muted-foreground/40" },
  primary: { value: "text-primary", accent: "bg-primary" },
  emerald: { value: "text-emerald-600 dark:text-emerald-400", accent: "bg-emerald-500" },
  amber: { value: "text-amber-600 dark:text-amber-400", accent: "bg-amber-500" },
  rose: { value: "text-rose-600 dark:text-rose-400", accent: "bg-rose-500" },
};

export function ToolStat({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: StatTone;
}) {
  const t = STAT_TONES[tone];
  return (
    <div className="relative overflow-hidden rounded-xl border border-border/70 bg-card p-4 shadow-sm">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${t.accent}`} aria-hidden="true" />
      <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        {Icon ? <Icon className="h-3.5 w-3.5 text-primary/80" /> : null}
        {label}
      </span>
      <span className={`mt-1.5 block text-lg font-extrabold tabular-nums leading-tight sm:text-xl ${t.value}`}>
        {value}
      </span>
      {sub ? <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">{sub}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* BreakdownRow — ردیف تفکیک با نوار پیشرفت                            */
/* ------------------------------------------------------------------ */

export function BreakdownRow({
  label,
  value,
  share,
  tone = "bg-primary",
}: {
  label: string;
  value: string;
  /** سهم از کل (۰ تا ۱) برای نوار پیشرفت */
  share?: number;
  tone?: string;
}) {
  const pct = typeof share === "number" ? Math.min(100, Math.max(0, share * 100)) : null;
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold tabular-nums text-foreground">{value}</span>
      </div>
      {pct !== null ? (
        <div
          className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={`${label}: ${toPersianDigits(Math.round(pct))}٪`}
        >
          <div
            className={`h-full rounded-full ${tone} transition-[width] duration-500 ease-out`}
            style={{ width: `${Math.max(2, pct)}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CopyResultButton / PrintResultButton / ResetButton                  */
/* ------------------------------------------------------------------ */

export function CopyResultButton({
  buildText,
  label = "کپی نتیجه",
}: {
  buildText: () => string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const onCopy = React.useCallback(() => {
    const text = buildText();
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }, [buildText]);

  return (
    <button
      type="button"
      onClick={onCopy}
      className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-md border px-4 text-xs font-medium transition-all active:scale-95 ${
        copied
          ? "border-emerald-400/60 bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
          : "border-border bg-muted/50 text-muted-foreground hover:border-primary/40 hover:text-primary"
      }`}
    >
      {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "کپی شد!" : label}
    </button>
  );
}

function fallbackCopy(text: string) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  } catch {
    /* ignore */
  }
}

export function PrintResultButton({ label = "چاپ نتیجه" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-muted/50 px-4 text-xs font-medium text-muted-foreground transition-all hover:border-primary/40 hover:text-primary active:scale-95"
    >
      <Printer className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export function ResetButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary active:scale-95"
    >
      <RotateCcw className="h-3 w-3" />
      بازنشانی
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* ToolDisclaimer — فرض‌ها و سلب مسئولیت                                */
/* ------------------------------------------------------------------ */

export function ToolDisclaimer({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3 text-[11px] leading-relaxed text-muted-foreground">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* پنل نتیجهٔ اصلی (عدد بزرگ گرادیانی)                                  */
/* ------------------------------------------------------------------ */

export function HeroResultCard({
  label,
  value,
  unit,
  badge,
  tone = "primary",
  sub,
}: {
  label: string;
  value: string;
  unit?: string;
  badge?: React.ReactNode;
  tone?: "primary" | "emerald" | "amber" | "rose";
  sub?: React.ReactNode;
}) {
  const grad =
    tone === "emerald"
      ? "from-emerald-500/15 to-emerald-500/5 border-emerald-500/30"
      : tone === "amber"
        ? "from-amber-500/15 to-amber-500/5 border-amber-500/30"
        : tone === "rose"
          ? "from-rose-500/15 to-rose-500/5 border-rose-500/30"
          : "from-primary/15 to-primary/5 border-primary/30";
  const textCls =
    tone === "emerald"
      ? "from-emerald-600 to-emerald-500 dark:from-emerald-400 dark:to-emerald-300"
      : tone === "amber"
        ? "from-amber-600 to-amber-500 dark:from-amber-400 dark:to-amber-300"
        : tone === "rose"
          ? "from-rose-600 to-rose-500 dark:from-rose-400 dark:to-rose-300"
          : "from-primary to-primary/60";

  return (
    <div className={`relative overflow-hidden rounded-xl border bg-gradient-to-b p-5 text-center shadow-md ${grad}`}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className={`mt-2 bg-gradient-to-l bg-clip-text text-4xl font-black leading-none text-transparent sm:text-5xl ${textCls}`}>
        {value}
        {unit ? <span className="text-xl sm:text-2xl"> {unit}</span> : null}
      </div>
      {badge}
      {sub ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{sub}</p>
      ) : null}
    </div>
  );
}
