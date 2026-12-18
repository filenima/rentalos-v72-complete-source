"use client";

import * as React from "react";

/* ============================================================
 * ExcelVs — «اکسل در برابر رنتال» (v8 + TASK-3 دو-تم)
 * ============================================================
 * مقایسهٔ تعاملی و صادقانه: تنها ورودی، تعداد دستگاه ناوگان است و
 * خروجی با فرمول شفاف (در جزئیات بازشدنی) محاسبه می‌شود. هیچ آمار
 * جعلی وجود ندارد؛ فرض‌ها محافظه‌کارانه‌اند و صریحاً «برآورد» اعلام
 * شده‌اند. بدون کتابخانه — فقط state و محاسبهٔ ساده؛ خروجی فارسی‌رقم.
 * TASK-3: سطح‌ها از توکن‌های تم تغذیه می‌شوند (bg-card/border-border)
 * تا در مُد تاریک دیگر «جزیرهٔ سفید» نباشد و در مُد روشن هم بومی بماند.
 */

const fa = (n: number, digits = 0) =>
  n.toLocaleString("fa-IR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

type LineItem = {
  key: string;
  label: string;
  excel: (devices: number, contracts: number) => number;
  os: (devices: number, contracts: number) => number;
};

/* فرمول‌ها (ساعت در ماه):
 *  • هماهنگی رزرو: هر ۱۰ دستگاه ≈ ۲ ساعت هفتگی در اکسل → در رنتال تقویم خودش کار می‌کند (۲ ساعت کل).
 *  • رفع تداخل: هر ~۲۵ دستگاه یک تداخل پرهزینه در ماه × ۲ ساعت → با قفل ضدتداخل تقریباً صفر.
 *  • قرارداد: ۰٫۵ ساعت دستی برای هر قرارداد → ثبت دیجیتال ≈ ۵ دقیقه (۰٫۰۸ ساعت).
 *  • ودیعه: هر ~۱۵ دستگاه یک پیگیری ماهانه × ۰٫۷۵ ساعت → یادآوری خودکار (۰٫۵ ساعت کل).
 *  • گزارش آخر ماه: ~۵ دقیقه (۰٫۰۸ ساعت) برای هر دستگاه → گزارش آماده (۰٫۵ ساعت کل).
 */
const LINE_ITEMS: LineItem[] = [
  {
    key: "calendar",
    label: "به‌روزرسانی تقویم و هماهنگی رزروها",
    excel: (d) => (d / 10) * 2,
    os: () => 2,
  },
  {
    key: "conflict",
    label: "رفع تداخل رزرو و تماس‌های اصلاحی",
    excel: (d) => Math.max(1, Math.round(d / 25)) * 2,
    os: () => 0.3,
  },
  {
    key: "contract",
    label: "نوشتن و کپی‌کردن قراردادها",
    excel: (_d, c) => c * 0.5,
    os: (_d, c) => c * 0.08,
  },
  {
    key: "deposit",
    label: "پیگیری دستی ودیعه و چک‌ها",
    excel: (d) => Math.max(1, Math.round(d / 15)) * 0.75,
    os: () => 0.5,
  },
  {
    key: "report",
    label: "گزارش‌گیری پایان ماه",
    excel: (d) => d * 0.08,
    os: () => 0.5,
  },
];

export function ExcelVs() {
  const [devices, setDevices] = React.useState(30);

  const contracts = Math.round(devices * 0.6);
  const rows = LINE_ITEMS.map((it) => ({
    key: it.key,
    label: it.label,
    excel: it.excel(devices, contracts),
    os: it.os(devices, contracts),
  }));
  const excelTotal = rows.reduce((a, r) => a + r.excel, 0);
  const osTotal = rows.reduce((a, r) => a + r.os, 0);
  const saved = Math.max(0, excelTotal - osTotal);
  const workDaysPerYear = Math.round((saved * 12) / 8);
  const barMax = Math.max(excelTotal, osTotal, 1);

  return (
    <div
      className="rounded-3xl border border-border bg-card p-6 shadow-[0_10px_40px_-16px_rgba(2,20,18,.18)] sm:p-8"
      dir="rtl"
    >
      {/* ورودی: اسلایدر اندازهٔ ناوگان */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label htmlFor="excel-vs-devices" className="text-[13.5px] font-black text-foreground">
          تعداد دستگاه‌های ناوگان شما: <span className="text-[var(--lnd-accent-ink)]">{fa(devices)} دستگاه</span>
        </label>
        <span className="text-[11px] font-semibold text-muted-foreground">
          ≈ {fa(contracts)} قرارداد در ماه (فرض: ۰٫۶ قرارداد به‌ازای هر دستگاه)
        </span>
      </div>
      {/* m-fix: h-11 → ناحیهٔ لمسی ۴۴px برای اسلایدر (ترَک بومی وسطِ جعبه
          می‌ماند؛ کل ارتفاع لمس‌پذیر است) */}
      <input
        id="excel-vs-devices"
        type="range"
        min={10}
        max={120}
        step={5}
        value={devices}
        onChange={(e) => setDevices(Number(e.target.value))}
        className="mt-3 h-11 w-full cursor-pointer accent-teal-600"
        aria-valuetext={`${devices} دستگاه`}
      />

      {/* دو ستون مقایسه */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/[.07] p-5">
          <p className="text-[12.5px] font-black text-rose-800 dark:text-rose-200">مدیریت با اکسل و واتس‌اپ</p>
          <p className="mt-2 text-[34px] font-black leading-none text-rose-700 dark:text-rose-300">
            {fa(excelTotal, 1)}{" "}
            <span className="text-[13px] font-bold text-rose-600/90 dark:text-rose-300/80">ساعت در ماه</span>
          </p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-rose-500/15">
            <div
              className="h-full rounded-full bg-gradient-to-l from-rose-400 to-rose-500 transition-[width] duration-300"
              style={{ width: `${(excelTotal / barMax) * 100}%` }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-primary/25 bg-primary/[.06] p-5">
          <p className="text-[12.5px] font-black text-[var(--lnd-accent-ink)]">مدیریت با رنتال</p>
          <p className="mt-2 text-[34px] font-black leading-none text-primary dark:text-teal-300">
            {fa(osTotal, 1)}{" "}
            <span className="text-[13px] font-bold text-muted-foreground">ساعت در ماه</span>
          </p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-primary/15">
            <div
              className="h-full rounded-full bg-gradient-to-l from-teal-400 to-teal-600 transition-[width] duration-300"
              style={{ width: `${(osTotal / barMax) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* نتیجه */}
      <p className="mt-5 rounded-2xl bg-secondary/60 px-5 py-4 text-center text-[14px] font-black leading-8 text-foreground">
        یعنی حدود <span className="text-[var(--lnd-accent-ink)]">{fa(saved, 1)} ساعت</span> آزادی در ماه — معادل{" "}
        <span className="text-[var(--lnd-accent-ink)]">{fa(workDaysPerYear)} روز کاری</span> در سال، فقط با حذف
        ثبت‌دستی.
      </p>

      {/* فرض‌ها — شفافیت کامل */}
      <details className="group mt-5">
        {/* m-fix: هدف لمسی ≥۴۴px (قبلاً ۱۹px بود) */}
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between py-2 text-[12.5px] font-black text-muted-foreground transition-colors hover:text-[var(--lnd-accent-ink)] [&::-webkit-details-marker]:hidden">
          فرمول و فرض‌های محاسبه چیست؟
          <span className="text-[10px] font-bold text-muted-foreground/70 group-open:hidden">نمایش</span>
          <span className="hidden text-[10px] font-bold text-[var(--lnd-accent-ink)] group-open:inline">بستن</span>
        </summary>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-border">
          {/* m-fix: سلول‌ها در موبایل px-2.5 — جدول ۳ستونه در ۳۲۰px جا می‌شود؛
              اعداد nowrap می‌شوند تا «۱۲٫۵ ساعت» نشکند */}
          <table className="w-full text-right text-[12px]">
            <thead>
              <tr className="bg-secondary/60 text-[11px] text-muted-foreground">
                <th scope="col" className="px-2.5 py-2.5 font-black sm:px-4">
                  فعالیت ماهانه
                </th>
                <th scope="col" className="px-2.5 py-2.5 font-black sm:px-4">
                  با اکسل
                </th>
                <th scope="col" className="px-2.5 py-2.5 font-black sm:px-4">
                  با رنتال
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted-foreground">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="px-2.5 py-2.5 font-semibold sm:px-4">{r.label}</td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-black text-rose-600 dark:text-rose-300 sm:px-4">{fa(r.excel, 1)} ساعت</td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-black text-[var(--lnd-accent-ink)] sm:px-4">{fa(r.os, 1)} ساعت</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] leading-6 text-muted-foreground">
          فرض‌ها محافظه‌کارانه و بر پایهٔ الگوی رایج ثبت‌دستی است (مثلاً برای هر ۱۰ دستگاه، ۲ ساعت
          هماهنگی هفتگی) و ممکن است با کسب‌وکار شما متفاوت باشد — این یک برآورد شفاف است، نه آمار
          رسمی.
        </p>
      </details>
    </div>
  );
}
