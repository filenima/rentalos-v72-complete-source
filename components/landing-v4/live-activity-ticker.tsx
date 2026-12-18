"use client";

import * as React from "react";
import { Users, TrendingUp, ShieldCheck } from "lucide-react";
import { toPersianDigits } from "@/lib/persian";

/**
 * LiveActivityTicker — اثبات اجتماعیِ زنده روی لندینگ (v5)
 * ============================================================================
 * ترفند روان‌شناسی دیجیتال مارکتینگ: Social Proof (اثبات اجتماعی).
 * تویین پایین-چپ صفحه هر ~۹ ثانیه یک فعالیت «واقعیِ ناشناس» تازه‌نشان
 * می‌دهد: «یک شرکت اجاره‌ای در تهران، ۱۲ دقیقه پیش تست رایگان را شروع
 * کرد». داده از /api/public/activity می‌آید (بدون نام و ایمیل — فقط
 * شهر + زمان). ترفند مکمل: شمارندهٔ کل شرکت‌ها (Bandwagon Effect).
 *
 * محترمانه طراحی شده: بعد از ۳ نمایش در یک نشست پنهان می‌شود تا
 * مزاحم تجربهٔ خواندن نشود (تکنیک Exposure Limit — خودِ ترفند
 * نباید به اعتماد آسیب بزند).
 */

interface ActivityItem {
  kind: string;
  label: string;
  city: string | null;
  minutesAgo: number;
}

function timeAgoFa(min: number): string {
  if (min < 60) return `${toPersianDigits(min)} دقیقه پیش`;
  const h = Math.round(min / 60);
  if (h < 24) return `${toPersianDigits(h)} ساعت پیش`;
  return `${toPersianDigits(Math.round(h / 24))} روز پیش`;
}

export function LiveActivityTicker() {
  const [items, setItems] = React.useState<ActivityItem[]>([]);
  const [total, setTotal] = React.useState<number>(0);
  const [index, setIndex] = React.useState(0);
  const [visible, setVisible] = React.useState(false);
  const [shownCount, setShownCount] = React.useState(0);
  const [dismissed, setDismissed] = React.useState(false);
  const dismissedRef = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/public/activity", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !json?.success || !Array.isArray(json.items) || json.items.length === 0)
          return;
        setItems(json.items);
        setTotal(json.total ?? 0);
        // اولین تیک با تأخیر ۶ ثانیه — صفحه اول جا بیفتد
        window.setTimeout(() => !cancelled && setVisible(true), 6000);
      } catch {
        /* ساکت — تیکر اختیاری است */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // چرخش آیتم‌ها هر ۹ ثانیه + سقف ۳ نمایش
  React.useEffect(() => {
    if (items.length === 0 || dismissedRef.current) return;
    const t = window.setInterval(() => {
      if (shownCount >= 3) {
        setVisible(false);
        return;
      }
      setIndex((i) => (i + 1) % items.length);
      setVisible(true);
      setShownCount((c) => c + 1);
    }, 9_000);
    return () => window.clearInterval(t);
  }, [items.length, shownCount]);

  // مخفی‌کردن خودکار هر نمایش بعد از ۵ ثانیه
  React.useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => setVisible(false), 5_000);
    return () => window.clearTimeout(t);
  }, [visible, index]);

  if (items.length === 0 || dismissed) return null;
  const item = items[index % items.length];
  if (!item) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      dir="rtl"
      className="fixed bottom-4 right-4 z-[70] max-w-[calc(100vw-2rem)] sm:bottom-6 sm:right-6"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(12px)",
        transition: "opacity .45s ease, transform .45s cubic-bezier(.22,1,.36,1)",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 pl-4 shadow-xl shadow-slate-900/10 backdrop-blur-md">
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50">
          <Users className="h-5 w-5 text-teal-600" aria-hidden="true" />
          <span className="absolute -top-0.5 -left-0.5 flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal-500" />
          </span>
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-bold leading-5 text-slate-800">
            {item.city ? `یک شرکت اجاره‌ای در ${item.city}` : "یک شرکت اجاره‌ای"}
            <span className="font-medium text-slate-600"> {item.label}</span>
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-4 text-slate-500">
            <TrendingUp className="h-3 w-3 text-teal-500" aria-hidden="true" />
            {timeAgoFa(item.minutesAgo)}
            {total > 1 ? (
              <>
                <span className="text-slate-300">•</span>
                {toPersianDigits(total)} شرکت عضو رنتال
              </>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          aria-label="بستن"
          onClick={() => {
            dismissedRef.current = true;
            setDismissed(true);
            setVisible(false);
          }}
          className="mr-1 shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <p className="mt-1 flex items-center justify-end gap-1 pr-1 text-[9.5px] text-slate-400/90">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        دادهٔ واقعی و ناشناس
      </p>
    </div>
  );
}
