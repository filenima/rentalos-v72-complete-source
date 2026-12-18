"use client";

import * as React from "react";
import { CalendarDays, ChevronRight, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  JALALI_MONTHS,
  gregorianToJalali,
  jalaliToGregorian,
  toPersianDigits,
  formatJalaliDayLabel,
} from "@/lib/persian";

/* ============================================================
 * ShamsiRangePicker — انتخاب بازهٔ تاریخ شمسی (v59)
 * ============================================================
 *  • دو ماه کنار هم (موبایل: یک ماه با ناوبری)
 *  • انتخاب «از» و «تا» — بازه با رنگ برجسته می‌شود
 *  • ایام گذشته غیرفعال؛ فقط transform/opacity انیمیشن
 *  • سبک: صفر وابستگی خارجی — فقط توابع جلالیِ lib/persian
 * ============================================================ */

export interface ShamsiRange {
  startISO: string | null; // «از» — YYYY-MM-DD میلادی (ISO محلی)
  endISO: string | null; // «تا»
}

/** شنبه تا جمعه — ترتیب ستون‌های تقویم ایرانی */
const WEEK_DAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function toISO(y: number, m: number, d: number): string {
  const [gy, gm, gd] = jalaliToGregorian(y, m, d);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

function todayJalali(): { y: number; m: number; d: number } {
  const t = gregorianToJalali(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate()
  );
  return { y: t[0], m: t[1], d: t[2] };
}

function daysInJalaliMonth(y: number, m: number): number {
  if (m <= 6) return 31;
  if (m <= 11) return 30;
  // اسفند — سال کبیسه ۳۰ روز
  const [gy, gm, gd] = jalaliToGregorian(y + 1, 1, 1);
  const nextYearStart = new Date(Date.UTC(gy, gm - 1, gd));
  const [py, pm, pd] = jalaliToGregorian(y, 12, 30);
  const guess = new Date(Date.UTC(py, pm - 1, pd));
  return guess.getTime() < nextYearStart.getTime() ? 30 : 29;
}

/** ایندکس روز هفتهٔ جلالی (۰=شنبه … ۶=جمعه) از تاریخ میلادی ISO */
function weekdayIndexFromISO(iso: string): number {
  const dt = new Date(`${iso}T00:00:00`);
  // getDay: 0=یکشنبه … 6=شنبه → شنبه=0: (getDay()+1)%7
  return (dt.getDay() + 1) % 7;
}

export function ShamsiRangePicker({
  value,
  onChange,
  maxMonthsAhead = 6,
}: {
  value: ShamsiRange;
  onChange: (v: ShamsiRange) => void;
  maxMonthsAhead?: number;
}) {
  // FIX(v61-lint): آرگومان useMemo باید inline باشد (react-hooks/use-memo)
  const today = React.useMemo(() => todayJalali(), []);
  const [viewY, setViewY] = React.useState(today.y);
  const [viewM, setViewM] = React.useState(today.m);

  // بازهٔ مجاز: از امروز تا maxMonthsAhead ماه بعد
  const maxY = today.m + maxMonthsAhead > 12 ? today.y + 1 : today.y;
  const maxM = ((today.m + maxMonthsAhead - 1) % 12) + 1;
  const atMaxView = viewY === maxY && viewM === maxM;
  const atMinView = viewY === today.y && viewM === today.m;

  const nextMonth = () => {
    if (viewM === 12) {
      setViewY((y) => y + 1);
      setViewM(1);
    } else setViewM((m) => m + 1);
  };
  const prevMonth = () => {
    if (viewM === 1) {
      setViewY((y) => y - 1);
      setViewM(12);
    } else setViewM((m) => m - 1);
  };

  // هر کلیک: اولین کلیک = شروع؛ دومین کلیک بعد از شروع = پایان؛ کلیک قبل از شروع = شروع جدید
  const pick = (dayISO: string) => {
    if (!value.startISO || (value.startISO && value.endISO)) {
      onChange({ startISO: dayISO, endISO: null });
    } else if (dayISO > value.startISO) {
      onChange({ startISO: value.startISO, endISO: dayISO });
    } else {
      onChange({ startISO: dayISO, endISO: null });
    }
  };

  const inRange = (iso: string) =>
    value.startISO && value.endISO && iso > value.startISO && iso < value.endISO;

  const daysBetween = React.useMemo(() => {
    if (!value.startISO || !value.endISO) return 0;
    const a = new Date(`${value.startISO}T00:00:00`).getTime();
    const b = new Date(`${value.endISO}T00:00:00`).getTime();
    return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
  }, [value.startISO, value.endISO]);

  // رندر یک ماه
  const renderMonth = (y: number, m: number) => {
    const dim = daysInJalaliMonth(y, m);
    const firstISO = toISO(y, m, 1);
    const lead = weekdayIndexFromISO(firstISO);
    const cells: Array<number | null> = [
      ...Array.from({ length: lead }, () => null),
      ...Array.from({ length: dim }, (_, i) => i + 1),
    ];
    return (
      <div key={`${y}-${m}`} className="min-w-0 flex-1">
        <p className="mb-2.5 text-center text-[12.5px] font-extrabold text-foreground">
          {JALALI_MONTHS[m - 1]} {toPersianDigits(y)}
        </p>
        <div className="mb-1 grid grid-cols-7 gap-1 text-center">
          {WEEK_DAYS.map((w) => (
            <span key={w} className="py-0.5 text-[10.5px] font-bold text-muted-foreground/80" aria-hidden="true">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <span key={`e${i}`} aria-hidden="true" />;
            const iso = toISO(y, m, d);
            const past = iso < toISO(today.y, today.m, today.d);
            const isStart = value.startISO === iso;
            const isEnd = value.endISO === iso;
            const between = inRange(iso);
            return (
              <button
                key={iso}
                type="button"
                disabled={past}
                onClick={() => pick(iso)}
                aria-label={formatJalaliDayLabel(iso)}
                aria-pressed={isStart || isEnd}
                title={isStart ? "شروع اجاره" : isEnd ? "پایان اجاره" : undefined}
                className={cn(
                  "relative flex h-10 items-center justify-center rounded-xl text-[12.5px] font-extrabold transition-all duration-150 active:scale-90",
                  past && "cursor-not-allowed text-muted-foreground/30",
                  !past && !isStart && !isEnd && !between &&
                    "text-foreground/85 hover:bg-primary/10 hover:text-primary",
                  between && "bg-primary/[0.09] text-primary",
                  (isStart || isEnd) &&
                    "scale-105 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25"
                )}
              >
                {toPersianDigits(d)}
                {isStart && (
                  <span className="absolute -bottom-0.5 right-1/2 h-1 w-1 translate-x-1/2 rounded-full bg-white/90" aria-hidden="true" />
                )}
                {isEnd && (
                  <span className="absolute -top-0.5 right-1/2 h-1 w-1 translate-x-1/2 rounded-full bg-white/90" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div dir="rtl" className="rounded-3xl border border-border/60 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* ناوبری ماه */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={nextMonth}
          disabled={atMaxView}
          aria-label="ماه بعد"
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border/70 text-foreground/70 transition hover:border-primary/50 hover:text-primary disabled:opacity-30"
        >
          <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
        <span className="flex items-center gap-2 rounded-full bg-primary/[0.08] px-4 py-1.5 text-[12.5px] font-extrabold text-primary">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          انتخاب بازهٔ اجاره
        </span>
        <button
          type="button"
          onClick={prevMonth}
          disabled={atMinView}
          aria-label="ماه قبل"
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border/70 text-foreground/70 transition hover:border-primary/50 hover:text-primary disabled:opacity-30"
        >
          <ChevronRight className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>

      {/* تقویم‌ها — دسکتاپ دو ماه، موبایل یک ماه */}
      <div className="flex gap-5">
        {renderMonth(viewY, viewM)}
        {/* ماه دوم فقط دسکتاپ */}
        <div className="hidden min-w-0 flex-1 sm:block">
          {viewM === 12
            ? renderMonth(viewY + 1, 1)
            : renderMonth(viewY, viewM + 1)}
        </div>
      </div>

      {/* خلاصهٔ بازه */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-primary/[0.06] px-4 py-3">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-bold text-foreground/80">
          <span className="rounded-full bg-background px-2.5 py-1 shadow-sm">
            {value.startISO ? formatJalaliDayLabel(value.startISO) : "تاریخ شروع"}
          </span>
          <span aria-hidden="true" className="text-muted-foreground">→</span>
          <span className="rounded-full bg-background px-2.5 py-1 shadow-sm">
            {value.endISO ? formatJalaliDayLabel(value.endISO) : "تاریخ پایان"}
          </span>
        </p>
        {daysBetween > 0 && (
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
            {toPersianDigits(daysBetween)} روز اجاره
          </span>
        )}
      </div>
    </div>
  );
}
