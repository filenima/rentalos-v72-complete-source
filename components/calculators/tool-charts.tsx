"use client";

/**
 * tool-charts — نمودارهای مشترک ماشین‌حساب‌های اجاره (Task 6)
 * ============================================================================
 * پوشش‌های سبک و هماهنگ با تم (زمردی/فیروزه‌ای/کهربایی) برای recharts:
 *  • ToolBarChart — نمودار ستونی با قالب‌بندی فارسی محورها
 *  • ToolLineChart — نمودار خطی (روند، بازگشت هزینه، ارزش دفتری)
 *  • ToolComposedChart — ستون + خط روی یک قاب (نقطهٔ سربه‌سر و ...)
 *  • ToolAreaChart — نمودار سطحی
 * همهٔ اعداد روی محور و تولتیپ با ارقام فارسی نمایش داده می‌شوند.
 * رنگ‌ها هاردکد مه (نه آبی/بنفش) — هماهنگ با لایهٔ --lnd-* سایت.
 */

import * as React from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Area,
  AreaChart,
  BarChart,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toPersianDigits, formatCompactToman, formatNumber } from "@/lib/persian";

/* ------------------------------------------------------------------ */
/* پالت — هماهنگ با تم زمردی/فیروزه‌ای سایت (بدون آبی/بنفش)               */
/* ------------------------------------------------------------------ */

export const CHART_COLORS = {
  primary: "#10b981", // زمردی — برند اصلی
  teal: "#14b8a6", // فیروزه‌ای
  amber: "#f59e0b", // کهربایی — هشدار/هاelight
  rose: "#f43f5e", // قرمز — زیان/ریسک
  slate: "#64748b", // خنثی
  emeraldSoft: "#34d399",
} as const;

export type ChartSeries = {
  key: string;
  name: string;
  color: string;
  /** ستون (پیش‌فرض) یا خط — فقط در ToolComposedChart تفاوت می‌کند */
  kind?: "bar" | "line";
  /** مقادیر این سری پول (تومان) است — تولتیپ فشرده شود */
  toman?: boolean;
};

/* ------------------------------------------------------------------ */
/* قالب‌بندی فارسی محور و تولتیپ                                        */
/* ------------------------------------------------------------------ */

function faTickMoney(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) return `${toPersianDigits(Math.round(v / 1_000_000_000))} مـ`;
  if (abs >= 1_000_000) return `${toPersianDigits(Math.round(v / 1_000_000))} م`;
  if (abs >= 1_000) return `${toPersianDigits(Math.round(v / 1_000))} هـ`;
  return toPersianDigits(Math.round(v));
}

function faTickCount(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${toPersianDigits(Math.round(v / 1_000_000))}م`;
  if (abs >= 1_000) return `${toPersianDigits(Math.round(v / 1_000))}هزار`;
  return toPersianDigits(Math.round(v));
}

function faTickPct(v: number): string {
  return `${toPersianDigits(Math.round(v))}٪`;
}

interface TipPayload {
  name?: string;
  value?: number | string;
  color?: string;
}

function makeTooltip(format?: (v: number) => string) {
  return function ChartTooltip({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: TipPayload[];
    label?: string | number;
  }) {
    if (!active || !payload || payload.length === 0) return null;
    return (
      <div
        dir="rtl"
        className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg"
      >
        {label !== undefined ? (
          <p className="mb-1 font-bold text-foreground">{String(label)}</p>
        ) : null}
        <div className="space-y-1">
          {payload.map((p, i) => (
            <p key={i} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
              <span>{p.name}:</span>
              <span className="font-bold tabular-nums text-foreground">
                {typeof p.value === "number"
                  ? format
                    ? format(p.value)
                    : formatNumber(Math.round(p.value))
                  : String(p.value)}
              </span>
            </p>
          ))}
        </div>
      </div>
    );
  };
}

const ChartTooltip = makeTooltip();

/* ------------------------------------------------------------------ */
/* قاب نمودار — کارت با عنوان                                          */
/* ------------------------------------------------------------------ */

export function ChartFrame({
  title,
  hint,
  children,
  className = "",
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-border/70 bg-card p-4 shadow-sm sm:p-5 ${className}`}>
      <h4 className="text-xs font-bold text-foreground">{title}</h4>
      {hint ? <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* محورها — مشترک                                                      */
/* ------------------------------------------------------------------ */

interface AxisProps {
  xKey: string;
  xTick?: (v: number) => string;
  yTick?: (v: number) => string;
}

function FaXAxis({ xKey, xTick }: AxisProps) {
  return (
    <XAxis
      dataKey={xKey}
      tickFormatter={(v: string) => (xTick ? xTick(Number(v)) : String(v))}
      tick={{ fontSize: 10, fill: "currentColor" }}
      className="text-muted-foreground"
      axisLine={{ stroke: "currentColor", strokeOpacity: 0.15 }}
      tickLine={false}
      reversed
    />
  );
}

function FaYAxis({ yTick }: AxisProps) {
  return (
    <YAxis
      tickFormatter={(v: number) => (yTick ? yTick(v) : faTickCount(v))}
      tick={{ fontSize: 10, fill: "currentColor" }}
      className="text-muted-foreground"
      axisLine={false}
      tickLine={false}
      orientation="right"
      width={46}
    />
  );
}

const Grid = () => (
  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} />
);

const FaLegend = () => (
  <Legend
    wrapperStyle={{ fontSize: "11px", paddingTop: 6 }}
    formatter={(v: string) => <span className="text-muted-foreground">{v}</span>}
  />
);

/* ------------------------------------------------------------------ */
/* ToolBarChart — ستونی                                                */
/* ------------------------------------------------------------------ */

export function ToolBarChart({
  data,
  xKey,
  series,
  height = 240,
  yToman = false,
  yPct = false,
  legend = true,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: ChartSeries[];
  height?: number;
  /** محور عمودی تومان است */
  yToman?: boolean;
  /** محور عمودی درصد است */
  yPct?: boolean;
  legend?: boolean;
}) {
  const yTick = yToman ? faTickMoney : yPct ? faTickPct : undefined;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
        <Grid />
        <FaXAxis xKey={xKey} />
        <FaYAxis xKey={xKey} yTick={yTick} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "currentColor", fillOpacity: 0.04 }} />
        {legend && series.length > 1 ? <FaLegend /> : null}
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            fill={s.color}
            radius={[6, 6, 0, 0]}
            maxBarSize={42}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* ToolLineChart — خطی                                                 */
/* ------------------------------------------------------------------ */

export function ToolLineChart({
  data,
  xKey,
  series,
  height = 240,
  yToman = false,
  legend = true,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: ChartSeries[];
  height?: number;
  yToman?: boolean;
  legend?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
        <Grid />
        <FaXAxis xKey={xKey} />
        <FaYAxis xKey={xKey} yTick={yToman ? faTickMoney : undefined} />
        <Tooltip content={<ChartTooltip />} />
        {legend && series.length > 1 ? <FaLegend /> : null}
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2.5}
            dot={{ r: 2.5, fill: s.color, strokeWidth: 0 }}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* ToolComposedChart — ستون + خط (نقطهٔ سربه‌سر و بازگشت سرمایه)          */
/* ------------------------------------------------------------------ */

export function ToolComposedChart({
  data,
  xKey,
  series,
  height = 260,
  yToman = false,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: ChartSeries[];
  height?: number;
  yToman?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
        <Grid />
        <FaXAxis xKey={xKey} />
        <FaYAxis xKey={xKey} yTick={yToman ? faTickMoney : undefined} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "currentColor", fillOpacity: 0.04 }} />
        <FaLegend />
        {series.map((s) =>
          s.kind === "line" ? (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: s.color, strokeWidth: 0 }}
            />
          ) : (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              fill={s.color}
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
          )
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* ToolAreaChart — سطحی                                                */
/* ------------------------------------------------------------------ */

export function ToolAreaChart({
  data,
  xKey,
  series,
  height = 240,
  yToman = false,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: ChartSeries[];
  height?: number;
  yToman?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.03} />
            </linearGradient>
          ))}
        </defs>
        <Grid />
        <FaXAxis xKey={xKey} />
        <FaYAxis xKey={xKey} yTick={yToman ? faTickMoney : undefined} />
        <Tooltip content={<ChartTooltip />} />
        <FaLegend />
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2.5}
            fill={`url(#grad-${s.key})`}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* ToolSimpleBars — میله‌های افقی HTML (سبک، بدون SVG) برای تفکیک کوچک   */
/* ------------------------------------------------------------------ */

export function ToolSimpleBars({
  items,
  toman = true,
}: {
  items: { label: string; value: number; color?: string; note?: string }[];
  toman?: boolean;
}) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.label}>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-muted-foreground">{i.label}</span>
            <span className="font-bold tabular-nums text-foreground">
              {toman ? formatCompactToman(i.value) : formatNumber(Math.round(i.value))}
              {i.note ? <span className="mr-1 font-normal text-muted-foreground"> {i.note}</span> : null}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-[width] duration-500 ease-out"
              style={{
                width: `${Math.max(2, (Math.abs(i.value) / max) * 100)}%`,
                background: i.color ?? CHART_COLORS.primary,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* سلول رنگی برای ستون‌های شرطی (سود/زیان) */
export { Cell };
