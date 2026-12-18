"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Reveal — انیمیشن ورود هنگام اسکرول (v5)
 * ============================================================
 * جایگزین سبک framer-motion: یک IntersectionObserver مشترک برای
 * «همهٔ» کارت‌ها + فقط transition روی transform/opacity → روی ضعیف‌ترین
 * لپ‌تاپ هم بدون لگ اجرا می‌شود (انیمیشن‌ها GPU-accelerated می‌مانند).
 */

let sharedObserver: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.rv = "in";
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
  }
  return sharedObserver;
}

export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li" | "article" | "span";
}) {
  const ref = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.dataset.rv = "in";
      return;
    }
    const io = getObserver();
    io.observe(el);
    // FIX(PERF/SEO): شبکهٔ ایمنی — حتی اگر IntersectionObserver به هر دلیلی
    // فعال نشد (اسکرین‌شات تمام‌صفحه، کرالر، تب پس‌زمینه)، حداکثر پس از
    // ۲.۲ ثانیه محتوا نمایان می‌شود؛ محتوای نامرئی برای سئو/پیش‌نمایش ریسک است.
    const fallback = window.setTimeout(() => {
      el.dataset.rv = "in";
      io.unobserve(el);
    }, 2200);
    return () => {
      window.clearTimeout(fallback);
      io.unobserve(el);
    };
  }, []);

  return (
    <Tag
      // @ts-expect-error polymorphic ref
      ref={ref}
      data-rv="out"
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        "transition-[transform,opacity] duration-700 ease-[cubic-bezier(.22,1,.36,1)]", /* FIX(PERF-6/4): will-change دائمی روی ۲۵ نمونه = ۲۵ لایهٔ VRAM؛ transition خودش کامپوزیت می‌شود */
        "data-[rv=in]:translate-y-0 data-[rv=in]:opacity-100 data-[rv=in]:scale-100",
        "data-[rv=out]:translate-y-7 data-[rv=out]:opacity-0 data-[rv=out]:scale-[.985]",
        "motion-reduce:transition-none motion-reduce:data-[rv=out]:translate-y-0 motion-reduce:data-[rv=out]:opacity-100",
        className
      )}
    >
      {children}
    </Tag>
  );
}
