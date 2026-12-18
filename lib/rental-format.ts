// ============================================================
// رنتال — ابزارهای مشترک قالب‌بندی و برچسب‌های فارسی
// مبالغ در DB به «ریال» (Int) ذخیره می‌شوند؛ در UI به «تومان» نمایش داده می‌شوند.
// ============================================================

import { toPersianDigits, formatNumber, toJalali } from "@/lib/persian";

/* ============ پول ============ */

/**
 * قالب‌بندی فشردهٔ مبلغ — ورودی «ریال»، خروجی تومان با ارقام فارسی.
 * مثال: ۱۵٬۰۰۰٬۰۰۰ ریال → «۱٫۵ میلیون تومان»
 */
export function formatToman(rial: number): string {
  const toman = Math.trunc((Number(rial) || 0) / 10);
  const abs = Math.abs(toman);
  if (abs >= 1_000_000_000) {
    return `${formatNumber(toman / 1_000_000_000, 2)} میلیارد تومان`;
  }
  if (abs >= 1_000_000) {
    return `${formatNumber(toman / 1_000_000, 1)} میلیون تومان`;
  }
  if (abs >= 1_000) {
    return `${formatNumber(toman / 1_000, 0)} هزار تومان`;
  }
  return `${formatNumber(toman)} تومان`;
}

/** قالب‌بندی کامل با جداکنندهٔ هزارگان — ورودی «ریال»، خروجی تومان دقیق */
export function formatTomanFull(rial: number): string {
  const toman = Math.trunc((Number(rial) || 0) / 10);
  return `${formatNumber(toman)} تومان`;
}

/** درصد با ارقام فارسی — مثال: ۳۴٫۵٪ */
export function formatPercent(value: number, decimals = 1): string {
  return `${formatNumber(value, decimals)}٪`;
}

/* ============ تاریخ ============ */

/** تاریخ ISO به رشتهٔ شمسی کوتاه (۱۴۰۵/۰۳/۱۲) */
export function jalaliShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return toJalali(d);
}

/** تعداد روز بین دو تاریخ ISO (فقط تاریخ، بدون ساعت) */
export function daysBetween(startIso: string, endIso: string): number {
  const a = new Date(startIso);
  const b = new Date(endIso);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  const dayA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const dayB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((dayB - dayA) / 86_400_000);
}

/* ============ تجهیزات ============ */

export const EQUIPMENT_CATEGORIES = [
  "ژنراتور",
  "بالابر",
  "کمپرسور",
  "دوربین",
  "نورپردازی",
  "تجهیزات پزشکی",
  "تجهیزات مجالس",
  "ماشین‌آلات ساختمانی",
  "سایر",
] as const;

export const EQUIPMENT_STATUS_LABEL: Record<string, string> = {
  AVAILABLE: "آزاد",
  RENTED: "اجاره‌داده",
  RESERVED: "رزروشده",
  MAINTENANCE: "تعمیرات",
  DAMAGED: "آسیب‌دیده",
  RETIRED: "از رده خارج",
};

/** رنگ بج وضعیت تجهیز — پالت زمردی/کهربایی (بدون آبی) */
export const EQUIPMENT_STATUS_BADGE: Record<string, string> = {
  AVAILABLE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  RENTED: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  RESERVED: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  MAINTENANCE: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  DAMAGED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  RETIRED: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

export const EQUIPMENT_CONDITION_LABEL: Record<string, string> = {
  NEW: "نو",
  GOOD: "خوب",
  FAIR: "قابل قبول",
  POOR: "فرسوده",
};

/* ============ رزرو ============ */

export const RESERVATION_STATUS_LABEL: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  CONFIRMED: "تأییدشده",
  ACTIVE: "در حال اجاره",
  RETURNED: "بازگشت‌شده",
  OVERDUE: "سررسید گذشته",
  CANCELLED: "لغوشده",
};

export const RESERVATION_STATUS_BADGE: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  CONFIRMED: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ACTIVE: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  RETURNED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  OVERDUE: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  CANCELLED: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

/* ============ قرارداد ============ */

export const CONTRACT_STATUS_LABEL: Record<string, string> = {
  PENDING: "در انتظار امضا",
  SIGNED: "امضاشده",
  SETTLED: "تسویه‌شده",
  DISPUTED: "متنازع",
};

export const CONTRACT_STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  SIGNED: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  SETTLED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  DISPUTED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

/* ============ تحویل ============ */

export const DELIVERY_TYPE_LABEL: Record<string, string> = {
  DELIVERY: "تحویل به مشتری",
  RETURN: "بازگشت از مشتری",
};

export const DELIVERY_TYPE_BADGE: Record<string, string> = {
  DELIVERY: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  RETURN: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

/* ============ تعمیرات ============ */

export const MAINTENANCE_STATUS_LABEL: Record<string, string> = {
  SCHEDULED: "زمان‌بندی‌شده",
  IN_PROGRESS: "در حال انجام",
  DONE: "انجام‌شده",
  CANCELLED: "لغوشده",
};

export const MAINTENANCE_STATUS_BADGE: Record<string, string> = {
  SCHEDULED: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  IN_PROGRESS: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  DONE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  CANCELLED: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

export const MAINTENANCE_TYPE_LABEL: Record<string, string> = {
  REPAIR: "تعمیر",
  SERVICE: "سرویس دوره‌ای",
  INSPECTION: "بازرسی",
  DAMAGE_FIX: "رفع خسارت",
};

/* ============ کمکی ============ */

/** شمارنده با ارقام فارسی */
export function faNum(n: number | string): string {
  return toPersianDigits(n);
}
