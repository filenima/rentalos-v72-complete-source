"use client";

import * as React from "react";

/**
 * OfferCountdown (v8) — شمارش معکوس پیشنهاد
 * ===========================================================================
 * ضرب‌الاجل «پایان هفتهٔ کاری ایران» (پنجشنبه ۲۳:۵۹) — همیشه زنده و
 * منطقی، بدون نیاز به سرور. تایمر فقط وقتی در viewport است می‌چرخد
 * (صرفه‌جویی باتری موبایل). استایل توکن-محور: در هر دو مُد روشن/تاریک
 * و روی هر پس‌زمینه‌ای خوانا است (نسخهٔ v5 فقط روی سطح تیره جواب می‌داد).
 */

const FA = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const fa = (n: number) =>
  String(n).padStart(2, "0").replace(/\d/g, (d) => FA[Number(d)]);

function endOfWeek(): number {
  const now = new Date();
  const day = now.getDay(); // 0=یکشنبه ... 4=پنجشنبه، 5=جمعه
  let daysLeft = (4 - day + 7) % 7;
  if (daysLeft === 0 && now.getHours() >= 23 && now.getMinutes() >= 59) {
    daysLeft = 7;
  }
  const end = new Date(now);
  end.setDate(now.getDate() + daysLeft);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

export function OfferCountdown({ compact = true }: { compact?: boolean }) {
  const [left, setLeft] = React.useState<number | null>(null);
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const target = endOfWeek();
    const calc = () => Math.max(0, target - Date.now());
    setLeft(calc());

    let id: number | undefined;
    const start = () => {
      if (id !== undefined) return;
      setLeft(calc());
      id = window.setInterval(() => setLeft(calc()), 1000);
    };
    const stop = () => {
      if (id === undefined) return;
      window.clearInterval(id);
      id = undefined;
    };

    const el = ref.current;
    if (el && typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) (e.isIntersecting ? start : stop)();
        },
        { threshold: 0.01 }
      );
      io.observe(el);
      return () => {
        io.disconnect();
        stop();
      };
    }
    start();
    return stop;
  }, []);

  if (left === null) {
    return (
      <div ref={ref} className="flex items-center gap-1.5" aria-hidden="true">
        <span className="tabular-nums text-muted-foreground">--:--:--</span>
      </div>
    );
  }

  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);

  return (
    <div
      ref={ref}
      className="flex items-center gap-1.5"
      role="timer"
      aria-label={`پایان پیشنهاد: ${fa(h)} ساعت و ${fa(m)} دقیقه و ${fa(s)} ثانیه دیگر`}
      dir="ltr"
    >
      <TimeBox v={h} compact={compact} />
      <span className="font-bold text-muted-foreground/60">:</span>
      <TimeBox v={m} compact={compact} />
      <span className="font-bold text-muted-foreground/60">:</span>
      <TimeBox v={s} compact={compact} />
    </div>
  );
}

function TimeBox({ v, compact }: { v: number; compact?: boolean }) {
  return (
    <span
      className={`rounded-lg border border-border bg-card font-mono font-bold tabular-nums text-foreground shadow-sm ${
        compact ? "min-w-[2.4rem] px-1.5 py-1 text-[13px]" : "min-w-[3.2rem] px-2 py-1.5 text-lg"
      }`}
    >
      {fa(v)}
    </span>
  );
}
