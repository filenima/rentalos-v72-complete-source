"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Reveal (v8) — انیمیشن ورود هنگام اسکرول
 * ===========================================================================
 * جزیرهٔ کلاینتِ کوچک با یک IntersectionObserver مشترک؛ فقط transition
 * روی transform/opacity (GPU). محتوای HTML از ابتدا در DOM است (سئو +
 * کاربر بدون JS) — این کامپوننت فقط انیمیشن است.
 * شبکهٔ ایمنی: اگر IO به هر دلیلی فعال نشد (کرالر/اسکرین‌شات/تب
 * پس‌زمینه)، حداکثر پس از ۲.۲ ثانیه محتوا نمایان می‌شود.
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
  as?: "div" | "section" | "li" | "article" | "figure" | "span";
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
        "transition-[transform,opacity] duration-700 ease-[cubic-bezier(.22,1,.36,1)]",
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
