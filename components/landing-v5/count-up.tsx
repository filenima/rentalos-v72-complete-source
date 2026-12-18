"use client";

import * as React from "react";

/**
 * CountUp — شمارندهٔ انیمیشنی با ارقام فارسی (v5)
 * یک requestAnimationFrame سبک؛ توقف کامل هنگام خروج از ویو
 * (frame-loop فقط تا پایان شمارش زنده است — صفر لگ).
 */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
function toFa(n: number): string {
  return String(Math.round(n)).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}
function groupFa(n: number): string {
  return toFa(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
}

export function CountUp({
  to,
  duration = 1600,
  suffix = "",
  prefix = "",
  grouping = true,
  className,
}: {
  to: number;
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

    if (typeof IntersectionObserver === "undefined") {
      run();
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

  const shown = grouping ? groupFa(val) : toFa(val);
  return (
    <span ref={ref} className={className} dir="rtl">
      {prefix}
      {shown}
      {suffix}
    </span>
  );
}
