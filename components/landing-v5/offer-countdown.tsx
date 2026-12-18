"use client";

import * as React from "react";

/**
 * OfferCountdown — شمارش معکوس پیشنهاد (v5)
 * ضرب‌الاجل «پایان هفته» — همیشه زنده و منطقی (هر هفته تمدید می‌شود)،
 * بدون نیاز به سرور. رندر سمت کلاینت فقط بعد از mount (بدون ناهماهنگی SSR).
 */

const FA = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const fa = (n: number) => String(n).padStart(2, "0").replace(/\d/g, (d) => FA[Number(d)]);

function endOfWeek(): number {
  const now = new Date();
  // پنجشنبه ۲۳:۵۹ (پایان هفتهٔ کاری ایران)
  const day = now.getDay(); // 0=یکشنبه ... 4=پنجشنبه، 5=جمعه
  let daysLeft = (4 - day + 7) % 7;
  if (daysLeft === 0 && now.getHours() >= 23 && now.getMinutes() >= 59) daysLeft = 7;
  const end = new Date(now);
  end.setDate(now.getDate() + daysLeft);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

export function OfferCountdown({ compact = false }: { compact?: boolean }) {
  const [left, setLeft] = React.useState<number | null>(null);

  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const target = endOfWeek();
    const calc = () => Math.max(0, target - Date.now());
    setLeft(calc());

    // FIX(PERF-6/7): تایمر فقط وقتی در viewport است می‌چرخد — خارج از دید
    // کاملاً متوقف می‌شود (صرفه‌جویی باتری موبایل + کاهش کار اصلی-thread)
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
      <div ref={ref} className="flex items-center gap-2" aria-hidden="true">
        <span className="tabular-nums text-white/90">--:--:--</span>
      </div>
    );
  }

  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);

  return (
    <div
      ref={ref}
      className="flex items-center gap-2"
      role="timer"
      aria-label={`پایان پیشنهاد: ${fa(h)} ساعت و ${fa(m)} دقیقه و ${fa(s)} ثانیه دیگر`}
      dir="ltr"
    >
      <TimeBox v={h} label="ساعت" compact={compact} />
      <span className="text-white/40">:</span>
      <TimeBox v={m} label="دقیقه" compact={compact} />
      <span className="text-white/40">:</span>
      <TimeBox v={s} label="ثانیه" compact={compact} />
    </div>
  );
}

function TimeBox({ v, label, compact }: { v: number; label: string; compact?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span
        className={`rounded-lg bg-white/10 font-mono font-bold tabular-nums text-white ring-1 ring-white/15 backdrop-blur-sm ${
          compact ? "min-w-[2.6rem] px-1.5 py-1 text-sm" : "min-w-[3.4rem] px-2 py-1.5 text-lg"
        }`}
      >
        {fa(v)}
      </span>
      {!compact && <span className="mt-1.5 text-[10px] font-medium text-white/55">{label}</span>}
    </div>
  );
}
