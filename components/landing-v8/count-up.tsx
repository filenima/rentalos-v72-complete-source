"use client";

import * as React from "react";

/**
 * CountUp (v8) — شمارندهٔ انیمیشنی با ارقام فارسی
 * ===========================================================================
 * • یک requestAnimationFrame سبک؛ فقط وقتی وارد viewport شد شروع می‌شود.
 * • پشتیبانی از اعشار (۴٫۹) + جداکنندهٔ هزارگان فارسی (٬).
 * • prefers-reduced-motion: مقدار نهایی فوراً نمایش داده می‌شود.
 */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function formatFa(n: number, decimals = 0, grouping = true): string {
  const fixed = n.toFixed(decimals);
  const [int, dec] = fixed.split(".");
  const grouped = grouping
    ? int.replace(/\B(?=(\d{3})+(?!\d))/g, "٬")
    : int;
  const latin = dec ? `${grouped}.${dec}` : grouped;
  return latin.replace(/\d/g, (d) => FA_DIGITS[Number(d)]).replace(".", "٫");
}

export function CountUp({
  to,
  decimals = 0,
  duration = 1600,
  suffix = "",
  prefix = "",
  grouping = true,
  className,
}: {
  to: number;
  decimals?: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  grouping?: boolean;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [val, setVal] = React.useState(0);
  const started = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        // easeOutExpo — شروع سریع، فرود نرم
        const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        setVal(to * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVal(to);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started.current) {
          started.current = true;
          run();
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);

  return (
    <span ref={ref} className={className} dir="rtl">
      {prefix}
      {formatFa(val, decimals, grouping)}
      {suffix}
    </span>
  );
}
