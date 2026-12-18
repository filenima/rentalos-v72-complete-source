"use client";

import * as React from "react";

/**
 * Reveal — انیمیشن ظاهرشدن هنگام اسکرول برای لندینگ سرور-رندرشده
 * ===========================================================================
 * FIX(v4-landing): لندینگ جدید «/» سرور-رندر است (بدون framer-motion)؛ این
 * جزیرهٔ کلاینتِ کوچک با IntersectionObserver کلاس reveal را فعال می‌کند.
 * محتوای HTML از ابتدا موجود است (سئو + کاربر بدون JS) — فقط انیمیشن است.
 */

export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "figure";
}) {
  const ref = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("is-revealed");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const t = window.setTimeout(
              () => el.classList.add("is-revealed"),
              delay
            );
            io.disconnect();
            return () => window.clearTimeout(t);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [delay]);

  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement & HTMLElement & HTMLLIElement>}
      className={`ros-reveal ${className}`}
    >
      {children}
    </Tag>
  );
}
