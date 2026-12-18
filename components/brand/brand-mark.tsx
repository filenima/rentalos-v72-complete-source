"use client";

import * as React from "react";

/**
 * BrandMark — نشان برند «هوش» (وایت‌لیبل‌پذیر)
 *
 * v16: نشان پیش‌فرض جدید رنتال — «تقویم + تیک کهربایی» هم‌هویت
 * با فاوآیکون و ست آیکون regenerated (scripts/gen-icons.mjs).
 * اگر logoUrl تنظیم شده باشد تصویر سفارشی رندر می‌شود؛ در صورت خرابی/
 * نالود شدن تصویر (onError) خودکار به همین نشان پیش‌فرض برمی‌گردیم.
 */
export function BrandMark({
  className = "h-9 w-9",
  logoUrl,
  appName = "رنتال",
}: {
  className?: string;
  logoUrl?: string;
  appName?: string;
}) {
  const gradientId = React.useId();
  const sheenId = `${gradientId}-sheen`;
  const [imgBroken, setImgBroken] = React.useState(false);

  if (logoUrl && !imgBroken) {
    return (
      <img
        src={logoUrl}
        alt={appName}
        className={`${className} rounded-xl object-cover`}
        onError={() => setImgBroken(true)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 30 30"
      role="img"
      aria-label={appName}
      className={`${className} rounded-xl select-none drop-shadow-[0_2px_8px_rgba(18,48,74,0.35)] transition-transform duration-200`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* گرادیان اصلی — زمرد→تیل (هویت رنتال + فاوآیکون جدید) */}
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="0.5" stopColor="#10b981" />
          <stop offset="1" stopColor="#115e59" />
        </linearGradient>
        {/* درخشش داخلی — سفید محو از بالا (حس شیشه‌ای) */}
        <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* پس‌زمینه‌ی گرادیانی + هاله‌ی داخلی */}
      <rect x="0.5" y="0.5" width="29" height="29" rx="9.5" fill={`url(#${gradientId})`} />
      <rect x="0.5" y="0.5" width="29" height="29" rx="9.5" fill={`url(#${sheenId})`} />
      {/* خط نوری دور قاب — حس شیشه‌ای */}
      <rect
        x="1.1"
        y="1.1"
        width="27.8"
        height="27.8"
        rx="9"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.25"
        strokeWidth="0.7"
      />
      {/* نشان رنتال — تقویم با تیک کهربایی (بدون گلیف قدیمی «ه») */}
      <g fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round">
        <rect x="8.2" y="9" width="13.6" height="13.2" rx="2.9" />
        <path d="M11.8 6.9 v2.6" />
        <path d="M18.2 6.9 v2.6" />
        <path d="M8.2 13.3 h13.6" strokeOpacity="0.85" strokeWidth="1.1" />
      </g>
      <path d="M12.2 17.6 l2.6 2.6 l5 -5.4" fill="none" stroke="#fbbf24" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      {/* اسپارک — نشانگر هوشمندی، گوشه‌ی بالا-راست */}
      <path
        d="M25.8,3.5 c0.3,0.75 0.75,1.2 1.4,1.4 c-0.65,0.2 -1.1,0.65 -1.4,1.4 c-0.3,-0.75 -0.75,-1.2 -1.4,-1.4 c0.65,-0.2 1.1,-0.65 1.4,-1.4 Z"
        fill="#ffffff"
        fillOpacity="0.95"
      />
      {/* نقطه‌های ریز هم‌راستا با اسپارک — حس داده و نمودار */}
      <circle cx="24.1" cy="2.6" r="0.45" fill="#ffffff" fillOpacity="0.6" />
      <circle cx="27.2" cy="8.1" r="0.4" fill="#ffffff" fillOpacity="0.5" />
    </svg>
  );
}
