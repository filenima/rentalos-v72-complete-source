"use client";

import * as React from "react";
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Phone,
  RefreshCw,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authFetch } from "@/lib/auth-fetch";
import { toPersianDigits, formatJalaliDayLabel } from "@/lib/persian";

/* ============================================================
 * StorefrontReservations — رزروهای دریافتی ویترین اجاره (v59)
 * ============================================================
 * مشتری‌ها از صفحهٔ عمومی ویترین (تقویم شمسی) درخواست رزرو می‌فرستند؛
 * مالک همین‌جا تأیید/رد می‌کند. «شبکهٔ رزرو» = مشتری بدون زنگ‌زدن قفل می‌کند.
 * ============================================================ */

interface OwnerReservation {
  id: string;
  code: string;
  productName: string;
  customerName: string;
  customerPhone: string;
  startDate: string;
  endDate: string;
  days: number;
  qty: number;
  note: string | null;
  status: string; // PENDING | APPROVED | REJECTED
  createdAt: string;
}

const STATUS_FA: Record<string, string> = {
  PENDING: "در انتظار تأیید",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};
const STATUS_COLOR: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
};

export function StorefrontReservations() {
  const [tab, setTab] = React.useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [rows, setRows] = React.useState<OwnerReservation[] | null>(null);
  const [counts, setCounts] = React.useState<Record<string, number>>({});
  const [loading, setLoading] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [err, setErr] = React.useState("");

  const load = React.useCallback(async (status: string) => {
    setLoading(true);
    setErr("");
    try {
      const res = await authFetch(`/api/storefront/manage/reservations${status !== "ALL" ? `?status=${status}` : ""}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setRows(json.reservations as OwnerReservation[]);
        setCounts(json.counts || {});
      } else {
        setRows([]);
        setErr(json?.message || "ویترین اجاره هنوز ساخته نشده است");
      }
    } catch {
      setRows([]);
      setErr("خطا در دریافت رزروها");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load(tab);
  }, [tab, load]);

  const act = async (id: string, action: "approve" | "reject") => {
    setBusyId(id);
    try {
      const res = await authFetch("/api/storefront/manage/reservations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      if (res.ok) {
        await load(tab);
      }
    } catch {
      /* silent */
    } finally {
      setBusyId(null);
    }
  };

  const pending = counts["PENDING"] ?? 0;

  return (
    <div className="space-y-4" dir="rtl">
      {/* فیلتر وضعیت */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="hide-scrollbar flex items-center gap-2 overflow-x-auto">
          {(["PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={tab === s ? "default" : "outline"}
              className="h-10 shrink-0 rounded-full px-4 text-[12.5px] font-bold"
              onClick={() => setTab(s)}
            >
              {s === "PENDING" ? <Clock className="h-3.5 w-3.5" aria-hidden="true" /> : null}
              {STATUS_FA[s]}
              {counts[s] ? (
                <span className={tab === s ? "opacity-70" : "text-primary"}>{toPersianDigits(counts[s])}</span>
              ) : null}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="outline" className="h-10 gap-2 rounded-full px-4 text-[12.5px] font-bold" onClick={() => void load(tab)}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          به‌روزرسانی
        </Button>
      </div>

      {pending > 0 && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-[12.5px] font-bold leading-6 text-amber-700 dark:text-amber-300">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          {toPersianDigits(pending)} درخواست رزرو در انتظار تأیید شماست — سریع تأیید کنید تا مشتری نزد رقیب نرود.
        </p>
      )}

      {/* لیست */}
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
      ) : rows && rows.length > 0 ? (
        <ul className="grid gap-3 lg:grid-cols-2" role="list">
          {rows.map((r) => (
            <li
              key={r.id}
              className="rounded-3xl border border-border/60 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-2 text-[14px] font-extrabold">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {r.productName}
                    <span className="text-[12px] font-medium text-muted-foreground">×{toPersianDigits(r.qty)}</span>
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] font-medium tracking-wider text-muted-foreground" dir="ltr">
                    {r.code}
                  </p>
                </div>
                <Badge variant="outline" className={STATUS_COLOR[r.status] ?? ""}>
                  {STATUS_FA[r.status] ?? r.status}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl bg-muted/40 px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
                <span className="font-extrabold text-foreground">{r.customerName}</span>
                <a href={`tel:${r.customerPhone}`} dir="ltr" className="flex items-center gap-1 font-extrabold text-primary hover:underline">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {toPersianDigits(r.customerPhone)}
                </a>
              </div>

              <p className="mt-2.5 flex flex-wrap items-center rounded-2xl bg-emerald-500/[0.08] px-3.5 py-2.5 text-[12.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                {formatJalaliDayLabel(r.startDate)} تا {formatJalaliDayLabel(r.endDate)}
                <span className="mr-2 font-bold text-emerald-600/80 dark:text-emerald-400/80">
                  ({toPersianDigits(r.days)} روز)
                </span>
              </p>

              {r.note ? <p className="mt-2.5 text-[12px] leading-6 text-muted-foreground">«{r.note}»</p> : null}

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/50 pt-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  ثبت: {formatJalaliDayLabel(r.createdAt)}
                </p>
                {r.status === "PENDING" ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      disabled={busyId === r.id}
                      className="h-9 gap-1.5 rounded-full bg-emerald-600 px-4 text-[12px] font-bold hover:bg-emerald-500"
                      onClick={() => void act(r.id, "approve")}
                    >
                      {busyId === r.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      تأیید رزرو
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === r.id}
                      className="h-9 gap-1.5 rounded-full border-red-500/30 px-4 text-[12px] font-bold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      onClick={() => void act(r.id, "reject")}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      رد
                    </Button>
                  </div>
                ) : r.status === "APPROVED" ? (
                  <span className="flex items-center gap-1 text-[11.5px] font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    نهایی‌شده
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-muted/60" aria-hidden="true">
            <CalendarCheck className="h-7 w-7 text-muted-foreground/50" />
          </span>
          <p className="text-sm font-extrabold text-foreground/80">
            {err || (tab === "PENDING" ? "رزروی در انتظار تأیید ندارید" : "موردی برای نمایش نیست")}
          </p>
          <p className="max-w-xs text-[12px] leading-6 text-muted-foreground">
            مشتری‌ها از دکمهٔ «رزرو» در ویترین اجاره شما، با تقویم شمسی درخواست می‌فرستند.
          </p>
        </div>
      )}
    </div>
  );
}
