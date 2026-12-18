"use client";

import * as React from "react";
import { toPersianDigits } from "@/lib/persian";

/**
 * AnimatedCounter — شمارندهٔ متحرک برای نوار آمار (جزیرهٔ کلاینت کوچک)
 * با IntersectionObserver فقط وقتی وارد دید شد شروع می‌شود؛ مدت ~۱٫۶s.
 * V7: پراپ locale برای جداکننده/ارقام محلی از سمت سرور (تابع را نمی‌شود
 * از سرور-کامپوننت پاس کرد؛ locale رشته‌ای و قابل‌سریال‌سازی است).
 */
export function AnimatedCounter({
  value,
  suffix = "",
  duration = 1600,
  format,
  locale,
  className = "",
}: {
  value: number;
  suffix?: string;
  duration?: number;
  format?: (n: number) => string;
  locale?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = React.useState(0);
  const started = React.useRef(false);
  const fmt = React.useMemo(
    () => (format ? format : locale ? (n: number) => n.toLocaleString(locale) : toPersianDigits),
    [format, locale]
  );

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || started.current) return;
        started.current = true;
        const t0 = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - t0) / duration);
          // easeOutExpo
          const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
          setDisplay(Math.round(eased * value));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        io.disconnect();
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {fmt(display)}
      {suffix}
    </span>
  );
}
