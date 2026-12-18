import * as React from "react";

/* ============================================================
 * MinimalLoader — «تک‌لودرِ بی‌متن» رنتال (v62)
 * ============================================================
 * طبق خواستهٔ مالک (v62):
 *   • فقط «یک» لودینگ در کل محصول وجود دارد و فقط هنگام باز شدن
 *     پنل کاربر نمایش داده می‌شود — هیچ مسیر عمومی/لندینگ لودینگ ندارد.
 *   • داخل لودینگ «هیچ متنی» نیست: نه نام برند، نه زیرنویس، نه مرحله،
 *     نه نکته، نه وضعیت — فقط نشان برند (انیمیشن draw-on) + یک نوار
 *     پیشرفت باریک. صدا-خاموش، سبک و بدون یک بایت JS انیمیشن.
 *   • دو مُد روشن/تاریک با توکن‌های --lnd-*؛ بدون فلش رنگی هنگام لود.
 *   • prefers-reduced-motion → همهٔ انیمیشن‌ها خاموش.
 *   • صفر وابستگی (بدون framer/radix) → بدون هزینهٔ باندل اضافه.
 *
 * Props متنی (label/sublabel/hint) فقط برای سازگاری با فراخوان‌های
 * قبلی پذیرفته می‌شوند و «رندر نمی‌شوند».
 */

export function AjarbanMark({
  className = "h-12 w-12",
  stroke,
  check,
}: {
  className?: string;
  /** رنگ استروک بدنه/حلقه‌ها — پیش‌فرض: توکن تم */
  stroke?: string;
  /** رنگ تیک — پیش‌فرض: کهربای برند */
  check?: string;
}) {
  const body = stroke ?? "var(--lnd-accent-ink, #0f766e)";
  const tick = check ?? "var(--lnd-glow-text, #f59e0b)";
  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      role="img"
      aria-label="رنتال"
      fill="none"
    >
      {/* بدنهٔ جعبه/تقویم */}
      <rect
        x="18" y="22" width="60" height="56" rx="13"
        stroke={body}
        strokeWidth="4.5" strokeLinecap="round"
        strokeDasharray="232" className="ajl-box"
      />
      {/* حلقه‌های تقویم */}
      <path
        d="M34 12 v10"
        stroke={body}
        strokeWidth="4.5" strokeLinecap="round"
        strokeDasharray="26" className="ajl-hang"
      />
      <path
        d="M62 12 v10"
        stroke={body}
        strokeWidth="4.5" strokeLinecap="round"
        strokeDasharray="26" className="ajl-hang"
      />
      {/* تیک برند */}
      <path
        d="M34 52 l10 10 l20 -21"
        stroke={tick}
        strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="50" className="ajl-check"
      />
    </svg>
  );
}

export interface MinimalLoaderProps {
  /** (نادیده گرفته می‌شود — لودر بی‌متن است) */
  label?: string;
  /** (نادیده گرفته می‌شود — لودر بی‌متن است) */
  sublabel?: string;
  /** (نادیده گرفته می‌شود — لودر بی‌متن است) */
  hint?: string;
  /** اندازهٔ نشان */
  size?: "sm" | "md" | "lg";
  /** screen = تمام‌صفحه، card = درون‌کارت */
  variant?: "screen" | "card";
  /** روی پس‌زمینهٔ تیره — نشان روشن */
  dark?: boolean;
  /** aria-label وضعیت (فقط برای صفحه‌خوان) */
  ariaLabel?: string;
}

const SIZES: Record<NonNullable<MinimalLoaderProps["size"]>, string> = {
  sm: "h-10 w-10",
  md: "h-16 w-16 sm:h-20 sm:w-20",
  lg: "h-20 w-20 sm:h-24 sm:w-24",
};

/**
 * تک‌لودر بی‌متن — نشان برند + نوار پیشرفت. هیچ متن بصری‌ای رندر نمی‌شود.
 */
export function MinimalLoader({
  size = "md",
  variant = "screen",
  dark = false,
  ariaLabel = "در حال بارگذاری",
}: MinimalLoaderProps) {
  const ink = dark ? "#f0fdfa" : undefined;
  const tick = dark ? "#fbbf24" : undefined;
  const barTrack = dark
    ? "mt-5 h-[3px] w-36 overflow-hidden rounded-full bg-white/10"
    : "mt-5 h-[3px] w-36 overflow-hidden rounded-full bg-[var(--lnd-divider,rgba(15,118,110,.18))]";
  const mark = (
    <div className="flex flex-col items-center" aria-hidden="true">
      <AjarbanMark className={SIZES[size]} stroke={ink} check={tick} />
      {/* نوار پیشرفت باریک — یک‌تکه، نفس‌کش */}
      <div className={barTrack}>
        <div className="ajl-bar h-full w-[55%] rounded-full bg-gradient-to-l from-teal-300 via-teal-400 to-amber-400" />
      </div>
    </div>
  );

  if (variant === "card") {
    return (
      <div
        dir="rtl"
        role="status"
        aria-live="polite"
        aria-label={ariaLabel}
        className="flex w-full flex-col items-center justify-center py-8"
      >
        {mark}
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      lang="fa"
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[var(--lnd-loader-bg,#f7f5ef)] px-4 text-[var(--lnd-text,#1c1917)] dark:bg-[#0a1f1c] dark:text-[#e7f5f2]"
    >
      {mark}
    </div>
  );
}

export default MinimalLoader;
