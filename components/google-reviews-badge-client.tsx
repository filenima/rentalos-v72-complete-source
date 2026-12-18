"use client";

import * as React from "react";
import { Star, ExternalLink } from "lucide-react";

// ============================================================
// GoogleReviewsBadgeClient (v37) — بج امتیاز گوگل در صفحات کلاینت
// ============================================================
// نسخهٔ کلاینتِ سبکِ GoogleReviewsBadge — از /api/google-maps می‌خواند
// (کش مرورگر ۵ دقیقه). در فوتر لندینگ و سرتیتر بخش نظرات استفاده می‌شود.
// اگر داده فعال نباشد → null (هیچ فضایی اشغال نمی‌شود).
// ============================================================

interface GMapsData {
 active: boolean;
 ratingValue?: number;
 reviewCount?: number;
 mapsUrl?: string;
}

export function GoogleReviewsBadgeClient({
 variant = "pill",
}: {
 variant?: "pill" | "inline" | "hero";
}) {
 const [data, setData] = React.useState<GMapsData | null>(null);

 React.useEffect(() => {
  let cancelled = false;
  fetch("/api/google-maps", { cache: "default" })
  .then((r) => r.json())
  .then((j) => {
   if (!cancelled && j?.success && j.data?.active) setData(j.data);
  })
  .catch(() => {});
  return () => {
  cancelled = true;
  };
 }, []);

 if (!data?.active || !data.ratingValue || !data.reviewCount) return null;

 const faRating = data.ratingValue.toLocaleString("fa-IR", { maximumFractionDigits: 1 });
 const faCount = data.reviewCount.toLocaleString("fa-IR");
 const full = Math.round(data.ratingValue);

 const stars = (
 <span className="inline-flex items-center gap-0.5" aria-hidden="true">
  {[1, 2, 3, 4, 5].map((i) => (
  <Star
   key={i}
   className={`h-3.5 w-3.5 ${i <= full ? "fill-amber-400 text-amber-400" : "fill-muted text-muted-foreground/30"}`}
  />
  ))}
  </span>
 );

 if (variant === "hero") {
 return (
 <a
 href={data.mapsUrl || "#"}
 target="_blank"
 rel="noopener noreferrer"
 className="group inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/15"
 aria-label={`امتیاز ${faRating} از ۵ بر اساس ${faCount} نظر در گوگل — مشاهده در گوگل مپ`}
 >
 <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
 <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.09 3.58-5.17 3.58-8.81Z" />
 <path fill="#34A853" d="M12 24c3.24 0 5.96-1.08 7.94-2.91l-3.86-3c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z" />
 <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09Z" />
 <path fill="#EA4335" d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.42-3.42A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.29 6.63l3.98 3.09C6.22 6.88 8.87 4.77 12 4.77Z" />
 </svg>
 <span className="text-sm font-bold text-white">{faRating}</span>
 {stars}
 <span dir="rtl" className="text-xs font-medium text-slate-200">
 ({faCount} نظر در گوگل)
 </span>
 <ExternalLink className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:-translate-y-0.5" aria-hidden="true" />
 </a>
 );
 }

 if (variant === "inline") {
 return (
  <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
  {stars}
  <span dir="rtl">
  {faRating} از {faCount} نظر در گوگل
  </span>
 </span>
 );
 }

 return (
 <a
  href={data.mapsUrl || "#"}
  target="_blank"
  rel="noopener noreferrer"
  className="group inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50/70 px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition-all hover:border-amber-300 hover:shadow-sm dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
  aria-label={`امتیاز ${faRating} از ۵ بر اساس ${faCount} نظر در گوگل`}
 >
 {stars}
 <span>
  {faRating} از {faCount} نظر گوگل
 </span>
 <ExternalLink className="h-3 w-3 opacity-60 transition-opacity group-hover:opacity-100" />
 </a>
 );
}
