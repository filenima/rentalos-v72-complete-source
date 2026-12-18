"use client";

// ============ ویترین اجاره (R15-C) — سفارش‌های من (مشتری واردشده) ============

import * as React from "react";
import { Loader2, Package, ReceiptText, SearchX } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toPersianDigits } from "@/lib/persian";
import {
  rialToTomanLabel,
  storefrontOrderStatusColor,
  STOREFRONT_ORDER_STATUS_FA,
  type StorefrontOrderItemDTO,
} from "@/lib/storefront";
import { formatJalaliDayLabel } from "@/lib/persian";

export interface SfCustomerOrder {
  id: string;
  items: StorefrontOrderItemDTO[];
  totalRial: string;
  status: string;
  note: string | null;
  createdAt: string;
}

interface OrdersHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
}

export function OrdersHistoryDialog({ open, onOpenChange, slug }: OrdersHistoryDialogProps) {
  const [orders, setOrders] = React.useState<SfCustomerOrder[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const res = await fetch(`/api/storefront/${encodeURIComponent(slug)}/customer/me`, {
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !json?.success) {
          setError(json?.error || "خطا در دریافت سفارش‌ها");
          setOrders([]);
          return;
        }
        setOrders(json.orders as SfCustomerOrder[]);
      } catch {
        if (!cancelled) setError("خطای شبکه — دوباره تلاش کنید");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, slug]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary" aria-hidden="true">
              <ReceiptText className="h-4.5 w-4.5" />
            </span>
            سفارش‌های من
          </DialogTitle>
          <DialogDescription>وضعیت سفارش‌های ثبت‌شده شما در این ویترین</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="در حال بارگذاری">
            <Skeleton className="h-28 w-full rounded-3xl" />
            <Skeleton className="h-28 w-full rounded-3xl" />
            <Skeleton className="h-28 w-full rounded-3xl" />
          </div>
        ) : error ? (
          <p role="alert" className="py-8 text-center text-sm font-bold text-red-600">{error}</p>
        ) : orders && orders.length > 0 ? (
          <ul className="max-h-[60vh] space-y-3 overflow-y-auto pl-1" role="list">
            {orders.map((o) => (
              <li key={o.id} className="rounded-3xl border border-border/60 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-extrabold">
                    <ReceiptText className="h-4 w-4 text-primary" aria-hidden="true" />
                    سفارش {formatJalaliDayLabel(o.createdAt)}
                  </span>
                  <Badge variant="outline" className={storefrontOrderStatusColor(o.status)}>
                    {STOREFRONT_ORDER_STATUS_FA[o.status] ?? o.status}
                  </Badge>
                </div>
                <ul className="mt-3 space-y-2" role="list">
                  {o.items.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between gap-2 rounded-xl bg-muted/40 px-3 py-1.5 text-[13px]">
                      <span className="flex min-w-0 items-center gap-2">
                        <Package className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="shrink-0 text-muted-foreground">×{toPersianDigits(item.qty)}</span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{rialToTomanLabel(String(BigInt(item.priceRial) * BigInt(item.qty)))}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between rounded-2xl bg-primary/[0.06] px-3.5 py-2.5 text-sm font-extrabold">
                  <span>جمع کل</span>
                  <span className="tabular-nums text-primary">{rialToTomanLabel(o.totalRial)}</span>
                </div>
                {o.note ? <p className="mt-2.5 rounded-xl bg-muted/50 px-3 py-2 text-xs leading-5 text-muted-foreground">یادداشت: {o.note}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-muted/60" aria-hidden="true">
              <SearchX className="h-7 w-7 text-muted-foreground/60" />
            </span>
            <p className="text-sm font-extrabold">هنوز سفارشی ثبت نکرده‌اید</p>
            <p className="max-w-[250px] text-xs leading-6 text-muted-foreground">
              از کالاهای ویترین انتخاب کنید و اولین سفارش خود را ثبت کنید.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
