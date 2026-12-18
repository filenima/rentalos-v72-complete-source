"use client";

import * as React from "react";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Coins,
  Activity,
  AlertTriangle,
  Loader2,
  RefreshCw,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Lightbulb,
  Target,
  Percent,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, formatNumber } from "@/lib/persian";
import { authFetch } from "@/lib/auth-fetch";
import { EQUIPMENT_STATUS_BADGE, EQUIPMENT_STATUS_LABEL, formatToman } from "@/lib/rental-format";

/* ============ انواع ============ */
interface RoiItem {
  equipmentId: string;
  code: string;
  name: string;
  category: string;
  status: string;
  purchasePrice: number;
  dailyRate: number;
  totalRevenue: number;
  rentalCount: number;
  daysRented90: number;
  utilization: number; // 0..1
  monthlyRevenueEstimate: number;
  roi: number | null;
  paybackRatio: number; // 0..100
  perf: "PROFITABLE" | "AVERAGE" | "LOW" | "UNKNOWN";
}

interface RoiSummary {
  totalCapital: number;
  totalRevenue: number;
  avgUtilization: number;
  lowPerformers: number;
  equipmentCount: number;
  windowDays: number;
}

type SortKey =
  | "name"
  | "purchasePrice"
  | "totalRevenue"
  | "utilization"
  | "monthlyRevenueEstimate"
  | "roi"
  | "paybackRatio"
  | "daysRented90";

const PERF_LABEL: Record<RoiItem["perf"], string> = {
  PROFITABLE: "سودآور",
  AVERAGE: "متوسط",
  LOW: "کم‌بازده",
  UNKNOWN: "نامشخص",
};

const PERF_BADGE: Record<RoiItem["perf"], string> = {
  PROFITABLE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  AVERAGE: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  LOW: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  UNKNOWN: "bg-muted text-muted-foreground",
};

/** گرادیانت نوار بازگشت سرمایه بر اساس عملکرد */
function paybackGradient(perf: RoiItem["perf"]): string {
  switch (perf) {
    case "PROFITABLE":
      return "bg-gradient-to-l from-emerald-500 to-teal-400";
    case "AVERAGE":
      return "bg-gradient-to-l from-amber-500 to-amber-300";
    case "LOW":
      return "bg-gradient-to-l from-red-600 to-red-400";
    default:
      return "bg-muted-foreground/40";
  }
}

/* ============ کامپوننت اصلی ============ */
export function RentalAssetRoi() {
  const { toast } = useToast();

  const [items, setItems] = React.useState<RoiItem[]>([]);
  const [summary, setSummary] = React.useState<RoiSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  // مرتب‌سازی و فیلتر
  const [sortKey, setSortKey] = React.useState<SortKey>("roi");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  const [onlyLow, setOnlyLow] = React.useState(false);

  const fetchAll = React.useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await authFetch("/api/rental/asset-roi", { cache: "no-store" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "خطا در محاسبه بهره‌وری سرمایه");
      }
      const json = await res.json().catch(() => ({}));
      if (json?.data?.items) {
        setItems(json.data.items as RoiItem[]);
        setSummary(json.data.summary as RoiSummary);
      } else {
        setItems([]);
        setSummary(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll, refreshKey]);

  /* ---- مرتب‌سازی ---- */
  const sortedItems = React.useMemo(() => {
    const filtered = onlyLow ? items.filter((it) => it.perf === "LOW") : items;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortKey === "name") {
        return a.name.localeCompare(b.name, "fa") * dir;
      }
      const av = (a[sortKey] as number | null) ?? -Infinity;
      const bv = (b[sortKey] as number | null) ?? -Infinity;
      return (av - bv) * dir;
    });
  }, [items, onlyLow, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const SortHeader = ({ label, k, className }: { label: string; k: SortKey; className?: string }) => (
    <TableHead className={`text-start ${className ?? ""}`}>
      <button
        type="button"
        className="inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
        onClick={() => toggleSort(k)}
        aria-label={`مرتب‌سازی بر اساس ${label}`}
      >
        {label}
        {sortKey === k ? (
          sortDir === "asc" ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </TableHead>
  );

  /* ---- رندر ---- */
  if (loading && items.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال محاسبه بهره‌وری سرمایه…</span>
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">محاسبه بهره‌وری ناموفق بود</p>
          <p className="text-xs text-muted-foreground mt-1">{error}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => {
            setError(null);
            refresh();
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          تلاش مجدد
        </Button>
      </div>
    );
  }

  const lowItems = items.filter((it) => it.perf === "LOW");

  const stats = [
    {
      icon: Wallet,
      label: "کل سرمایه",
      value: summary ? formatToman(summary.totalCapital) : "—",
      sub: summary ? `${toPersianDigits(summary.equipmentCount)} تجهیز` : "",
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: Coins,
      label: "کل درآمد تسویه‌شده",
      value: summary ? formatToman(summary.totalRevenue) : "—",
      sub: "از رزروهای بازگشت‌شده",
      accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    },
    {
      icon: Activity,
      label: "میانگین بهره‌وری",
      value: summary ? `${formatNumber(summary.avgUtilization * 100, 1)}٪` : "—",
      sub: summary ? `${toPersianDigits(summary.windowDays)} روز گذشته` : "",
      accent: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    },
    {
      icon: TrendingDown,
      label: "تجهیزات کم‌بازده",
      value: summary ? toPersianDigits(summary.lowPerformers) : "—",
      sub: "ROI زیر ۱۵٪",
      accent: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5 flex items-center gap-1">
            <Target className="h-3 w-3" />
            تحلیل هوشمند سرمایه
          </p>
          <h2 className="text-xl font-bold text-foreground">بهره‌وری سرمایه</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            کدام تجهیزات سرمایه شما را برمی‌گردانند و کدام خوابانده‌اند؟
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-11"
            onClick={() => void fetchAll(true)}
            disabled={refreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            محاسبه مجدد
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>به‌روزرسانی ناموفق بود: {error}</span>
        </div>
      )}

      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="card-hover">
              <CardContent className="p-4">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg mb-2 ${s.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-lg font-bold text-foreground tnum leading-tight mt-0.5">
                  {s.value}
                </p>
                {s.sub && <p className="text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* هشدار کم‌بازده‌ها */}
      {lowItems.length > 0 && !onlyLow && (
        <Card className="border-red-300/60 dark:border-red-800/50 bg-red-50/50 dark:bg-red-950/20">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 shrink-0">
                <Lightbulb className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {toPersianDigits(lowItems.length)} تجهیز کم‌بازده شناسایی شد
                </p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  این دستگاه‌ها سرمایه شما را خوابانده‌اند — فروش یا اجارهٔ بلندمدت را بررسی
                  کنید:{" "}
                  {lowItems
                    .slice(0, 4)
                    .map((it) => `${it.name} (${it.code})`)
                    .join("، ")}
                  {lowItems.length > 4 ? " و…" : ""}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 mt-2 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
                  onClick={() => setOnlyLow(true)}
                >
                  <TrendingDown className="h-3.5 w-3.5" />
                  نمایش فقط کم‌بازده‌ها
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* فیلتر + جدول */}
      <Card className="card-hover">
        <CardHeader className="pb-3 flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Percent className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base">تحلیل per تجهیز</CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {toPersianDigits(sortedItems.length)} تجهیز · بهره‌وری در{" "}
                {toPersianDigits(summary?.windowDays ?? 90)} روز گذشته
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="only-low" className="text-xs cursor-pointer text-muted-foreground">
              فقط کم‌بازده‌ها
            </Label>
            <Switch
              id="only-low"
              checked={onlyLow}
              onCheckedChange={setOnlyLow}
              aria-label="نمایش فقط تجهیزات کم‌بازده"
            />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortHeader label="تجهیز" k="name" />
                  <SortHeader label="قیمت خرید" k="purchasePrice" />
                  <SortHeader label="درآمد کل" k="totalRevenue" />
                  <SortHeader label="بهره‌وری ۹۰ روزه" k="utilization" />
                  <SortHeader label="درآمد ماهانه (تخمینی)" k="monthlyRevenueEstimate" />
                  <SortHeader label="ROI" k="roi" />
                  <SortHeader label="بازگشت سرمایه" k="paybackRatio" />
                  <TableHead className="text-start">وضعیت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12">
                      <div className="flex flex-col items-center justify-center text-center">
                        <Target className="h-9 w-9 text-muted-foreground/50 mb-2" />
                        <p className="text-sm text-muted-foreground">
                          {onlyLow ? "تجهیز کم‌بازده‌ای وجود ندارد — عالی!" : "تجهیزی ثبت نشده است"}
                        </p>
                        {!onlyLow && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            قیمت خرید و نرخ اجاره تجهیزات را ثبت کنید تا تحلیل فعال شود.
                          </p>
                        )}
                        {/* RENTAL OS(W1-a): اقدام سریع — هدایت به ماژول تجهیزات اجاره‌ای */}
                        {!onlyLow && (
                          <Button
                            size="sm"
                            className="mt-3 gap-1.5"
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent("hoshhesab:navigate", {
                                  detail: { module: "rental-equipment" },
                                })
                              )
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                            ثبت اولین تجهیز
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedItems.map((it) => (
                    <TableRow key={it.equipmentId} className="hover:bg-muted/40">
                      <TableCell>
                        <p className="text-sm font-medium truncate max-w-[180px]">{it.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p className="text-[10px] text-muted-foreground tnum">{it.code}</p>
                          <Badge
                            variant="secondary"
                            className={`text-[9px] ${EQUIPMENT_STATUS_BADGE[it.status] ?? ""}`}
                          >
                            {EQUIPMENT_STATUS_LABEL[it.status] ?? it.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        {it.purchasePrice > 0 ? (
                          formatToman(it.purchasePrice)
                        ) : (
                          <span className="text-muted-foreground text-[10px]">ثبت نشده</span>
                        )}
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        <p className={it.totalRevenue > 0 ? "text-emerald-700 dark:text-emerald-400" : ""}>
                          {formatToman(it.totalRevenue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tnum">
                          {toPersianDigits(it.rentalCount)} اجاره ·{" "}
                          {toPersianDigits(it.daysRented90)} روز
                        </p>
                      </TableCell>
                      <TableCell className="w-[120px]">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden shrink-0">
                            <div
                              className={`h-full rounded-full ${
                                it.utilization >= 0.5
                                  ? "bg-gradient-to-l from-emerald-500 to-teal-400"
                                  : it.utilization >= 0.2
                                    ? "bg-gradient-to-l from-amber-500 to-amber-300"
                                    : "bg-red-400"
                              }`}
                              style={{ width: `${Math.min(100, it.utilization * 100)}%` }}
                            />
                          </div>
                          <span className="text-xs tnum font-medium shrink-0">
                            {formatNumber(it.utilization * 100, 0)}٪
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        {formatToman(it.monthlyRevenueEstimate)}
                      </TableCell>
                      <TableCell>
                        {it.roi === null ? (
                          <span className="text-[10px] text-muted-foreground">نامشخص</span>
                        ) : (
                          <span
                            className={`text-sm font-bold tnum flex items-center gap-1 ${
                              it.perf === "PROFITABLE"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : it.perf === "LOW"
                                  ? "text-red-700 dark:text-red-400"
                                  : "text-amber-700 dark:text-amber-400"
                            }`}
                          >
                            {it.perf === "PROFITABLE" ? (
                              <TrendingUp className="h-3.5 w-3.5" />
                            ) : it.perf === "LOW" ? (
                              <TrendingDown className="h-3.5 w-3.5" />
                            ) : null}
                            {formatNumber(it.roi, 1)}٪
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="w-[150px]">
                        <div className="space-y-1">
                          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${paybackGradient(it.perf)}`}
                              style={{ width: `${Math.min(100, Math.max(2, it.paybackRatio))}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-muted-foreground tnum">
                            {formatNumber(it.paybackRatio, 0)}٪ بازگشت سرمایه
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Badge
                            variant="secondary"
                            className={`text-[10px] ${PERF_BADGE[it.perf]}`}
                          >
                            {PERF_LABEL[it.perf]}
                          </Badge>
                          {it.perf === "LOW" && (
                            <p className="text-[9px] text-red-600 dark:text-red-400 leading-tight max-w-[130px]">
                              سرمایه خوابانده — فروش/اجاره بلندمدت
                            </p>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* راهنما */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-6 rounded-full bg-gradient-to-l from-emerald-500 to-teal-400" />
              سودآور (ROI ≥ ۵۰٪)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-6 rounded-full bg-gradient-to-l from-amber-500 to-amber-300" />
              متوسط (۱۵–۵۰٪)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-6 rounded-full bg-red-400" />
              کم‌بازده (زیر ۱۵٪)
            </span>
            <span className="ms-auto">
              ROI = درآمد تجمعی ÷ قیمت خرید · بهره‌وری = روزهای اجاره در ۹۰ روز گذشته
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
