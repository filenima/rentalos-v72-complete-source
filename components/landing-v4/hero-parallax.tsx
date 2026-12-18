"use client";

import * as React from "react";

/**
 * HeroParallax — جزیرهٔ کلاینتِ کوچک برای پارالاکس اشاره‌گر (v7 / W1-c)
 * ===========================================================================
 * روی wrapper دو متغیر CSS می‌نویسد: ‎--par-x و --par-y (هرکدام −۱..+۱).
 * کارت‌های شیشه‌ای هیرو با calc(var(--par-x)*Npx) عمق‌های متفاوت می‌گیرند
 * و حس سه‌بعدیِ زنده می‌سازد — «خیره‌کننده» بدون هزینهٔ رندر.
 *
 * اصول سرعت:
 *  • فقط transform (GPU) — هیچ layout/paint))؛
 *  • rAF با lerp نرم و توقف خودکار وقتی به هدف رسید (۰ فریم بیکار)؛
 *  • فقط برای pointer:fine (دسکتاپ) و با احترام کامل به
 *    prefers-reduced-motion فعال می‌شود؛
 *  • progressive enhancement: بدون این جزیره، طراحی کامل و بی‌نقص است
 *    (مقدار پیش‌فرض متغیرها صفر است).
 */
export function HeroParallax({
  children,
  className = "",
  style,
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "className" | "style">) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let raf = 0;
    let tx = 0,
      ty = 0, // هدف
      cx = 0,
      cy = 0; // مقدار جاری (lerp)

    const loop = () => {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      el.style.setProperty("--par-x", cx.toFixed(4));
      el.style.setProperty("--par-y", cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.0015 || Math.abs(ty - cy) > 0.0015) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      wake();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      wake();
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={className} style={style} {...rest}>
      {children}
    </div>
  );
}
