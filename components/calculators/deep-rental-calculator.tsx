"use client";

import * as React from "react";
import { CalendarDays, Calculator, Plus, Trash2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toPersianDigits } from "@/lib/persian";
import {
  computeDeepRental,
  sampleHolidays1404ISO,
  type DeviceRate,
} from "@/lib/rental-calc";

/* ============================================================
 * DeepRentalCalculator — ماشین‌حساب عمیق روزهای اجاره (v59)
 * ============================================================
 *  • «روز کاری» (پنجشنبه/جمعه + تعطیلات رسمی حساب نمی‌شوند)
 *  • «محاسبه از فردا» (روز تحویل شمرده نمی‌شود)
 *  • توالی روزانه/هفتگی/ماهانه با درصد افزایش پله‌ای
 *  • درصد per-دستگاه (هر دستگاه ضریب خودش)
 *  • خروجی: جمع کل + تفکیک هر دستگاه + جدول روزها
 * ============================================================ */

const fa = (n: number) => toPersianDigits(n.toLocaleString("fa-IR"));

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
function plusDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  return new Date(d.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

export function DeepRentalCalculator() {
  const [startDate, setStartDate] = React.useState(todayISO());
  const [endDate, setEndDate] = React.useState(plusDaysISO(todayISO(), 14));
  const [countFromTomorrow, setCountFromTomorrow] = React.useState(true);
  const [businessDaysOnly, setBusinessDaysOnly] = React.useState(false);
  const [progUnit, setProgUnit] = React.useState<"day" | "week" | "month">("week");
  const [progPercent, setProgPercent] = React.useState(5);
  const [weekendSurcharge, setWeekendSurcharge] = React.useState(0);
  const [devices, setDevices] = React.useState<DeviceRate[]>([
    { name: "ژنراتور ۵۰۰ کاوا", dailyRate: 1_500_000, percentDelta: 0, qty: 1 },
    { name: "کمپرسور باد", dailyRate: 800_000, percentDelta: -10, qty: 2 },
  ]);

  const holidays = React.useMemo(() => sampleHolidays1404ISO(), []);

  const result = React.useMemo(() => {
    try {
      return computeDeepRental({
        startDate,
        endDate,
        countFromTomorrow,
        businessDaysOnly,
        holidays,
        progression: { unit: progUnit, percentPerStep: progPercent },
        devices: devices.filter((d) => d.name.trim() && d.dailyRate > 0),
        weekendSurchargePercent: weekendSurcharge,
      });
    } catch {
      return null;
    }
  }, [startDate, endDate, countFromTomorrow, businessDaysOnly, progUnit, progPercent, weekendSurcharge, devices, holidays]);

  const setDevice = (i: number, patch: Partial<DeviceRate>) =>
    setDevices((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  const inputCls = "h-11 bg-background";

  return (
    <div dir="rtl" className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        {/* ===== ورودی‌ها ===== */}
        <div className="space-y-5 rounded-2xl border bg-card p-5">
          <h3 className="flex items-center gap-2 text-[14px] font-extrabold">
            <CalendarDays className="h-4.5 w-4.5 text-emerald-600" aria-hidden="true" />
            بازه و قواعد شمارش
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="drc-start" className="mb-1.5 block text-[12px] font-bold">تاریخ تحویل</Label>
              <Input
                id="drc-start"
                type="date"
                className={inputCls}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value || todayISO())}
              />
            </div>
            <div>
              <Label htmlFor="drc-end" className="mb-1.5 block text-[12px] font-bold">تاریخ بازگشت</Label>
              <Input
                id="drc-end"
                type="date"
                className={inputCls}
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value || startDate)}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border bg-background/60 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-bold">محاسبه از فردا</p>
                <p className="text-[11px] text-muted-foreground">روز تحویل (امروز) شمرده نمی‌شود — قاعدهٔ رایج اجارهٔ تجهیزات</p>
              </div>
              <Switch checked={countFromTomorrow} onCheckedChange={setCountFromTomorrow} aria-label="محاسبه از فردا" />
            </div>
            <div className="h-px bg-border" />
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-bold">فقط روز کاری</p>
                <p className="text-[11px] text-muted-foreground">پنجشنبه، جمعه و تعطیلات رسمی (نوروز و…) حساب نمی‌شود</p>
              </div>
              <Switch checked={businessDaysOnly} onCheckedChange={setBusinessDaysOnly} aria-label="فقط روز کاری" />
            </div>
            {!businessDaysOnly && (
              <>
                <div className="h-px bg-border" />
                <div>
                  <Label htmlFor="drc-wknd" className="mb-1.5 block text-[12px] font-bold">
                    درصد اضافهٔ پنجشنبه/جمعه: {toPersianDigits(weekendSurcharge)}٪
                  </Label>
                  <input
                    id="drc-wknd"
                    type="range"
                    min={0}
                    max={50}
                    step={5}
                    value={weekendSurcharge}
                    onChange={(e) => setWeekendSurcharge(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                    aria-label="درصد شارژ آخر هفته"
                  />
                </div>
              </>
            )}
          </div>

          {/* توالی */}
          <div>
            <Label className="mb-1.5 block text-[12px] font-bold">توالی افزایش نرخ</Label>
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    { v: "day", l: "روزانه" },
                    { v: "week", l: "هفتگی" },
                    { v: "month", l: "ماهانه" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => setProgUnit(o.v)}
                    aria-pressed={progUnit === o.v}
                    className={`h-10 rounded-xl border px-4 text-[12.5px] font-bold transition ${
                      progUnit === o.v
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-border bg-background text-muted-foreground hover:border-emerald-500/30"
                    }`}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
              <div className="relative flex-1">
                <Input
                  dir="ltr"
                  inputMode="decimal"
                  className={`${inputCls} text-right`}
                  value={progPercent}
                  onChange={(e) => setProgPercent(Math.min(100, Math.max(0, Number(e.target.value.replace(/[^\d.]/g, "")) || 0)))}
                  aria-label="درصد افزایش هر پله"
                />
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-bold text-muted-foreground">٪</span>
              </div>
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">
              مثلاً هفتگی +{toPersianDigits(progPercent)}٪ یعنی نرخ هر هفته {toPersianDigits(progPercent)}٪ گران‌تر از هفتهٔ قبل.
            </p>
          </div>
        </div>

        {/* ===== دستگاه‌ها ===== */}
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-[14px] font-extrabold">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-600" aria-hidden="true" />
              دستگاه‌ها و ضریب هر کدام
            </h3>
            <Button
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-full"
              onClick={() => setDevices((p) => [...p, { name: "", dailyRate: 1_000_000, percentDelta: 0, qty: 1 }])}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              دستگاه
            </Button>
          </div>

          <ul className="space-y-3" role="list">
            {devices.map((d, i) => (
              <li key={i} className="rounded-xl border bg-background/60 p-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="col-span-2 sm:col-span-2">
                    <Input
                      className="h-10 bg-background"
                      placeholder="نام دستگاه"
                      value={d.name}
                      onChange={(e) => setDevice(i, { name: e.target.value })}
                      maxLength={40}
                      aria-label={`نام دستگاه ${i + 1}`}
                    />
                  </div>
                  <div>
                    <Input
                      dir="ltr"
                      inputMode="numeric"
                      className="h-10 bg-background text-right"
                      placeholder="نرخ روزانه"
                      value={d.dailyRate || ""}
                      onChange={(e) => setDevice(i, { dailyRate: Number(e.target.value.replace(/[^\d]/g, "").slice(0, 10)) || 0 })}
                      aria-label={`نرخ روزانه دستگاه ${i + 1}`}
                    />
                  </div>
                  <div>
                    <Input
                      dir="ltr"
                      inputMode="numeric"
                      className="h-10 bg-background text-right"
                      placeholder="تعداد"
                      value={d.qty || ""}
                      onChange={(e) => setDevice(i, { qty: Number(e.target.value.replace(/[^\d]/g, "").slice(0, 3)) || 0 })}
                      aria-label={`تعداد دستگاه ${i + 1}`}
                    />
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <label className="flex-1 text-[11.5px] font-bold text-muted-foreground" htmlFor={`pct-${i}`}>
                    تعدیل این دستگاه: {d.percentDelta > 0 ? "+" : ""}{toPersianDigits(d.percentDelta)}٪
                  </label>
                  <input
                    id={`pct-${i}`}
                    type="range"
                    min={-50}
                    max={100}
                    step={5}
                    value={d.percentDelta}
                    onChange={(e) => setDevice(i, { percentDelta: Number(e.target.value) })}
                    className="flex-[2] accent-emerald-600"
                    aria-label={`درصد تعدیل دستگاه ${i + 1}`}
                  />
                  {devices.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDevices((p) => p.filter((_, idx) => idx !== i))}
                      aria-label={`حذف دستگاه ${i + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-red-500/10 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ===== نتیجه ===== */}
      {result && (
        <div className="space-y-4">
          {/* جمع کل */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-l from-emerald-500/10 to-teal-500/5 p-6 text-center">
            <Calculator className="mx-auto mb-2 h-6 w-6 text-emerald-600" aria-hidden="true" />
            <p className="text-[12px] font-bold text-muted-foreground">مبلغ کل اجارهٔ این بازه</p>
            <p className="mt-1 text-3xl font-black tabular-nums tracking-tight text-emerald-700 dark:text-emerald-300 sm:text-4xl">
              {fa(result.totalToman)} <span className="text-base font-extrabold">تومان</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
              <span>{toPersianDigits(result.spanDays)} روز تقویمی</span>
              <span>•</span>
              <span>{toPersianDigits(result.totalChargedDays)} روز-دستگاه شمرده‌شده</span>
              {result.skippedWeekend > 0 && (
                <>
                  <span>•</span>
                  <span>{toPersianDigits(result.skippedWeekend)} روز آخر هفته بدون‌حساب</span>
                </>
              )}
              {result.skippedHoliday > 0 && (
                <>
                  <span>•</span>
                  <span>{toPersianDigits(result.skippedHoliday)} روز تعطیل رسمی بدون‌حساب</span>
                </>
              )}
            </div>
          </div>

          {/* تفکیک دستگاه‌ها */}
          {result.devices.length > 0 && (
            <div className="overflow-hidden rounded-2xl border bg-card">
              <table className="w-full text-[12.5px]">
                <caption className="sr-only">تفکیک مبلغ اجاره به تفکیک دستگاه</caption>
                <thead>
                  <tr className="border-b bg-muted/50 text-muted-foreground">
                    <th scope="col" className="p-3 text-right font-bold">دستگاه</th>
                    <th scope="col" className="p-3 text-center font-bold">تعداد</th>
                    <th scope="col" className="p-3 text-center font-bold">روز شمرده</th>
                    <th scope="col" className="p-3 text-center font-bold">میانگین روزانه</th>
                    <th scope="col" className="p-3 text-center font-bold">جمع</th>
                  </tr>
                </thead>
                <tbody>
                  {result.devices.map((d, i) => (
                    <tr key={i} className={i > 0 ? "border-t" : ""}>
                      <td className="p-3 font-bold">
                        {d.name}
                        {d.percentDelta !== 0 && (
                          <span className="mr-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                            {d.percentDelta > 0 ? "+" : ""}{toPersianDigits(d.percentDelta)}٪
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center tabular-nums">{toPersianDigits(d.qty)}</td>
                      <td className="p-3 text-center tabular-nums">{toPersianDigits(d.chargedDays)}</td>
                      <td className="p-3 text-center tabular-nums">{fa(d.avgDailyToman)}</td>
                      <td className="p-3 text-center font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{fa(d.totalToman)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ریز روزها */}
          {result.timeline.length > 0 && (
            <details className="rounded-2xl border bg-card">
              <summary className="cursor-pointer select-none p-4 text-[13px] font-extrabold">
                ریز روزها و پله‌های نرخ ({toPersianDigits(result.timeline.length)} روز اول — نرخ پایه ضریبی)
              </summary>
              <ul className="max-h-80 space-y-1.5 overflow-y-auto border-t px-4 py-3 text-[12px]" role="list">
                {result.timeline.map((t) => (
                  <li
                    key={t.dateISO}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 ${
                      t.charged ? "bg-emerald-500/[.06]" : "bg-muted/40 text-muted-foreground line-through"
                    }`}
                  >
                    <span className="font-semibold">{t.jalaliLabel}</span>
                    <span className="flex items-center gap-2">
                      {!t.charged && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold">
                          {t.reason === "weekend" ? "آخر هفته" : t.reason === "holiday" ? "تعطیل رسمی" : "روز تحویل"}
                        </span>
                      )}
                      <span dir="ltr" className="tabular-nums font-bold">×{t.baseRateToman.toFixed(2)}</span>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        پلهٔ {toPersianDigits(t.weekIndex)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
