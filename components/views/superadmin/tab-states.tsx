"use client";

// ═══════════════════════════════════════════════════════════════════
// حالت‌های مشترک تب‌های سوپرادمین (ADMIN-UPGRADE — گذار سازگاری)
// -------------------------------------------------------------------
// استاندارد سه‌گانهٔ هر تب: اسکلتون بارگذاری + حالت خالی + خطای
// قابل تلاش دوباره — همگی فارسی، بدون ایموجی، با متغیرهای تم
// (بدون آبی/ایندیگو). برای یکدست‌سازی ~۶۰ تب پنل ساخته شد تا هر تب
// فقط چند خط تغییر کند و رفتار همه‌جا یکسان باشد.
// ═══════════════════════════════════════════════════════════════════

import * as React from "react";
import { AlertTriangle, Inbox, RotateCcw, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** ─── اسکلتون جدول — cols ستون × rows ردیف با عرض طبیعی تصادفی ─── */
export function TabTableSkeleton({
  rows = 6,
  cols = 5,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  const widths = ["w-24", "w-16", "w-20", "w-32", "w-14", "w-28", "w-10"];
  return (
    <div className={cn("space-y-2.5 p-3", className)} role="status" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-3">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton
              key={c}
              className={cn("h-4 shrink-0", widths[(r + c) % widths.length])}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** ─── اسکلتون کارت‌های آماری — شبکهٔ count تایی ─── */
export function TabCardsSkeleton({
  count = 4,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-4", className)}
      role="status"
      aria-label="در حال بارگذاری"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-4">
          <Skeleton className="mb-3 h-3 w-24" />
          <Skeleton className="mb-2 h-7 w-20" />
          <Skeleton className="h-2.5 w-28" />
        </div>
      ))}
    </div>
  );
}

/** ─── اسکلتون فهرست آیتمی (ردیف‌های بلند مثل رادار ریزش) ─── */
export function TabListSkeleton({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2.5", className)} role="status" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
          <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-2.5 w-3/5" />
          </div>
          <Skeleton className="h-7 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/** ─── حالت خالی فارسی — آیکون + عنوان + راهنما + اقدام اختیاری ─── */
export function TabEmpty({
  icon: Icon = Inbox,
  title,
  hint,
  actionLabel,
  onAction,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center",
        className
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-bold text-foreground/85">{title}</p>
      {hint && (
        <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      )}
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" className="mt-1.5 h-8 gap-1.5 text-xs" onClick={onAction}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

/** ─── خطای قابل تلاش دوباره — فارسی + دکمه ─── */
export function TabError({
  onRetry,
  label = "دریافت اطلاعات ناموفق بود",
  hint,
  busy,
  className,
}: {
  onRetry: () => void;
  label?: string;
  hint?: string;
  busy?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-destructive/40 bg-destructive/5 px-6 py-8 text-center",
        className
      )}
      role="alert"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="text-xs font-bold text-destructive">{label}</p>
      {hint && <p className="max-w-sm text-[10.5px] leading-relaxed text-muted-foreground">{hint}</p>}
      <Button variant="outline" size="sm" className="mt-1 h-8 gap-1.5 text-xs" onClick={onRetry} disabled={busy}>
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        تلاش دوباره
      </Button>
    </div>
  );
}
