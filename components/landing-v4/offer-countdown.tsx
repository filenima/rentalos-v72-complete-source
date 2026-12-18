"use client";

import * as React from "react";
import { Timer } from "lucide-react";
import { toPersianDigits } from "@/lib/persian";

/**
 * OfferCountdown — شمارش معکوس پایان پیشنهاد سالانه (W1-c / v6)
 * ============================================================================
 * ترفند روان‌شناسی: Scarcity/Urgency — «پیشنهاد ۲ ماه رایگان پرداخت سالانه
 * تا پایان همین ماه» با شمارش معکوس زنده. محترمانه: پس از پایان ماه،
 * خودکار به پایان ماه بعد می‌چسبد (عدم وعدهٔ دروغین).
 *
 * Hydration-safe: تا قبل از mount فقط «--» است؛ پس از mount هر ثانیه
 * آپدیت می‌شود. tabular-nums + عرض ثابت → بدون Layout Shift.
 */

function endOfMonth(from: Date): Date {
  return new Date(from.getFullYear(), from.getMonth() + 1, 1, 0, 0, 0, 0);
}

function diffParts(target: number, now: number) {
  const ms = Math.max(0, target - now);
  const totalSec = Math.floor(ms / 1000);
  return {
    d: Math.floor(totalSec / 86400),
    h: Math.floor((totalSec % 86400) / 3600),
    m: Math.floor((totalSec % 3600) / 60),
    s: totalSec % 60,
  };
}

export function OfferCountdown({ className = "" }: { className?: string }) {
  const [parts, setParts] = React.useState<{ d: number; h: number; m: number; s: number } | null>(null);

  React.useEffect(() => {
    const tick = () => {
      const now = Date.now();
      let target = endOfMonth(new Date(now)).getTime();
      if (target <= now) target = endOfMonth(new Date(target)).getTime();
      setParts(diffParts(target, now));
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);

  const cells: { v: number; label: string }[] = parts
    ? [
        { v: parts.d, label: "روز" },
        { v: parts.h, label: "ساعت" },
        { v: parts.m, label: "دقیقه" },
        { v: parts.s, label: "ثانیه" },
      ]
    : [
        { v: 0, label: "روز" },
        { v: 0, label: "ساعت" },
        { v: 0, label: "دقیقه" },
        { v: 0, label: "ثانیه" },
      ];

  return (
    <div
      dir="rtl"
      role="timer"
      aria-label="شمارش معکوس پایان پیشنهاد سالانه"
      className={`inline-flex max-w-full items-center gap-2 rounded-2xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 sm:gap-3 sm:px-4 ${className}`}
    >
      <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-extrabold text-amber-800 sm:text-xs">
        <Timer className="h-4 w-4" aria-hidden="true" />
        پایان پیشنهاد «۲ ماه رایگان» سالانه
      </span>
      <span className="flex items-center gap-1 sm:gap-1.5" aria-hidden={!parts}>
        {cells.map((c, i) => (
          <React.Fragment key={c.label}>
            {i > 0 ? <span className="text-[11px] font-black text-amber-500">:</span> : null}
            <span className="flex min-w-[2.4rem] flex-col items-center rounded-lg bg-white px-1 py-0.5 shadow-sm">
              <span className="text-[14px] font-black leading-5 tabular-nums text-slate-900 sm:text-[15px]">
                {parts ? toPersianDigits(String(c.v).padStart(2, "۰")) : "––"}
              </span>
              <span className="text-[8.5px] font-bold leading-3 text-slate-400">{c.label}</span>
            </span>
          </React.Fragment>
        ))}
      </span>
    </div>
  );
}
