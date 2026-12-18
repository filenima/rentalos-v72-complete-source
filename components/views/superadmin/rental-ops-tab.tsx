"use client";

// ═══════════════════════════════════════════════════════════════════
// داشبورد «عملیات اجاره» (F4) — آمار واقعی بین‌مستأجری ماژول Rental
// -------------------------------------------------------------------
// منبع داده: GET /api/platform/rental-ops (گارد requireSuperAdmin) —
// فقط count/aggregate/groupBy سبک روی مدل‌های Equipment / Reservation /
// RentalContract / RentalBranch / MaintenanceRecord. هیچ عدد نمایشی
// وجود ندارد؛ حالت‌های بارگذاری/خالی/خطا از tab-states استاندارد.
// ═══════════════════════════════════════════════════════════════════

import * as React from "react";
import {
  Forklift,
  Package,
  CalendarCheck,
  CalendarPlus,
  FileSignature,
  TrendingUp,
  Wrench,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Building2,
  Boxes,
  Clock,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TabCardsSkeleton,
  TabTableSkeleton,
  TabEmpty,
  TabError,
} from "@/components/views/superadmin/tab-states";
import { toPersianDigits, toJalali, formatCompactToman, formatToman } from "@/lib/persian";

// ─── شکل دادهٔ پاسخ API (هم‌راستا با app/api/platform/rental-ops) ───
interface RentalOpsData {
  equipment: {
    total: number;
    rented: number;
    available: number;
    reserved: number;
    maintenance: number;
    damaged: number;
    retired: number;
    activeFleet: number;
    utilizationPct: number;
  };
  reservations: { activeToday: number; createdToday: number; overdue: number };
  contracts: { active: number; signed: number };
  revenueThisMonth: { billed: number; collected: number; lateFee: number; damageFee: number };
  maintenanceOpen: number;
  branches: number;
  tenants: { withEquipment: number; withReservations: number };
  categories: { category: string; count: number }[];
  recentReservations: {
    code: string;
    customerName: string;
    status: string;
    startDate: string;
    endDate: string;
    totalAmount: number;
    paidAmount: number;
    equipmentName: string;
    equipmentCategory: string;
    tenantName: string;
  }[];
  generatedAt: string;
}

const RES_STATUS_LABELS: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  CONFIRMED: "تأییدشده",
  ACTIVE: "در جریان اجاره",
  RETURNED: "بازگشته",
  OVERDUE: "دیرکرد",
  CANCELLED: "لغوشده",
};

const RES_STATUS_CLS: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  CONFIRMED: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  RETURNED: "bg-zinc-100 text-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-300",
  OVERDUE: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  CANCELLED: "bg-muted text-muted-foreground line-through",
};

/** KPI card — همان زبان بصری کارت‌های داشبورد مرکز فرمان */
function OpsStat({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const toneCls =
    tone === "success"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "warning"
        ? "text-amber-600 dark:text-amber-400"
        : tone === "danger"
          ? "text-rose-600 dark:text-rose-400"
          : "text-foreground";
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className={`mt-2 text-xl font-extrabold tnum ${toneCls}`}>{value}</p>
      {hint && <p className="mt-1 text-[10.5px] leading-4 text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function RentalOpsTab({ token }: { token: string }) {
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<RentalOpsData | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  const load = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/platform/rental-ops", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${token}` },
      });
      const j = (await res.json().catch(() => null)) as
        | { success?: boolean; data?: RentalOpsData; error?: string }
        | null;
      if (j?.success && j.data) {
        setData(j.data);
        setFailed(false);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const eq = data?.equipment;
  const rev = data?.revenueThisMonth;

  const fleetChips = eq
    ? [
        { label: "آزاد", value: eq.available, cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" },
        { label: "در اجاره", value: eq.rented, cls: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300" },
        { label: "رزروشده", value: eq.reserved, cls: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300" },
        { label: "تعمیرات", value: eq.maintenance, cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
        { label: "خسارتی", value: eq.damaged, cls: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300" },
        { label: "از رده خارج", value: eq.retired, cls: "bg-muted text-muted-foreground" },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Forklift className="h-5 w-5 text-primary" />
            داشبورد عملیات اجاره
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            آمار واقعی تجهیزات، رزروها و قراردادهای همهٔ سازمان‌های اجاره‌دار
            {data && (
              <span className="tnum"> — آخرین به‌روزرسانی: {toJalali(new Date(data.generatedAt))}</span>
            )}
          </p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={refreshing} className="gap-2">
          {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          بازخوانی
        </Button>
      </div>

      {/* خطا */}
      {failed && !data && (
        <TabError
          onRetry={() => void load()}
          label="دریافت آمار عملیات اجاره ناموفق بود"
          busy={refreshing}
        />
      )}

      {/* اسکلتون بارگذاری */}
      {loading && !data && (
        <div className="space-y-4">
          <TabCardsSkeleton count={6} />
          <TabTableSkeleton rows={5} cols={6} />
        </div>
      )}

      {/* بدنه */}
      {data && eq && rev && (
        <>
          {/* هشدارهای عملیاتی */}
          {(data.reservations.overdue > 0 || data.maintenanceOpen > 0) && (
            <div className="flex flex-wrap gap-2">
              {data.reservations.overdue > 0 && (
                <Badge variant="outline" className="gap-1.5 border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertTriangle className="h-3 w-3" />
                  {toPersianDigits(data.reservations.overdue)} رزرو دیرکرد دارد
                </Badge>
              )}
              {data.maintenanceOpen > 0 && (
                <Badge variant="outline" className="gap-1.5 border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                  <Wrench className="h-3 w-3" />
                  {toPersianDigits(data.maintenanceOpen)} تعمیر/سرویس در جریان است
                </Badge>
              )}
            </div>
          )}

          {/* ردیف KPI */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <OpsStat
              icon={Boxes}
              label="کل تجهیزات"
              value={toPersianDigits(eq.total)}
              hint={`ناوگان فعال: ${toPersianDigits(eq.activeFleet)} دستگاه`}
            />
            <OpsStat
              icon={Activity}
              label="بهره‌وری ناوگان"
              value={`${toPersianDigits(eq.utilizationPct)}٪`}
              hint={`${toPersianDigits(eq.rented)} دستگاه در اجاره`}
              tone={eq.utilizationPct >= 50 ? "success" : eq.utilizationPct > 0 ? "warning" : "default"}
            />
            <OpsStat
              icon={CalendarCheck}
              label="رزرو فعال امروز"
              value={toPersianDigits(data.reservations.activeToday)}
              hint={`${toPersianDigits(data.reservations.createdToday)} رزرو جدید امروز`}
            />
            <OpsStat
              icon={FileSignature}
              label="قراردادهای فعال"
              value={toPersianDigits(data.contracts.active)}
              hint={`${toPersianDigits(data.contracts.signed)} امضاشده`}
            />
            <OpsStat
              icon={TrendingUp}
              label="درآمد ماه جاری"
              value={formatCompactToman(rev.billed)}
              hint={`وصول‌شده: ${formatCompactToman(rev.collected)}`}
              tone="success"
            />
            <OpsStat
              icon={Clock}
              label="دیرکرد و خسارت (ماه)"
              value={formatCompactToman(rev.lateFee + rev.damageFee)}
              hint={`دیرکرد: ${formatToman(rev.lateFee)}`}
              tone={rev.lateFee + rev.damageFee > 0 ? "danger" : "default"}
            />
          </div>

          {/* بهره‌وری ناوگان + تفکیک وضعیت */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-primary" />
                وضعیت ناوگان
              </CardTitle>
              <CardDescription className="text-xs">
                نسبت دستگاه‌های در حال اجاره به ناوگان فعال (بدون از‌رده‌خارج)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-bold tnum">{toPersianDigits(eq.utilizationPct)}٪</span>
                  <span className="text-muted-foreground tnum">
                    {toPersianDigits(eq.rented)} از {toPersianDigits(eq.activeFleet)}
                  </span>
                </div>
                <Progress value={eq.utilizationPct} className="h-2.5" />
              </div>
              <div className="flex flex-wrap gap-2">
                {fleetChips.map((c) => (
                  <span
                    key={c.label}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold tnum ${c.cls}`}
                  >
                    {c.label}: {toPersianDigits(c.value)}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  سازمان‌های دارای تجهیز: <strong className="tnum text-foreground">{toPersianDigits(data.tenants.withEquipment)}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <CalendarCheck className="h-3.5 w-3.5" />
                  سازمان‌های دارای رزرو: <strong className="tnum text-foreground">{toPersianDigits(data.tenants.withReservations)}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5" />
                  شعب فعال: <strong className="tnum text-foreground">{toPersianDigits(data.branches)}</strong>
                </span>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* دسته‌بندی تجهیزات */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Package className="h-4 w-4 text-primary" />
                  دسته‌بندی تجهیزات
                </CardTitle>
                <CardDescription className="text-xs">پرتعدادترین دسته‌ها در کل پلتفرم</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.categories.length === 0 ? (
                  <TabEmpty icon={Package} title="هنوز تجهیزی ثبت نشده است" hint="با ثبت اولین تجهیز در ماژول اجاره سازمان‌ها، آمار اینجا نمایش داده می‌شود." />
                ) : (
                  data.categories.map((c) => {
                    const max = data.categories[0]?.count || 1;
                    const pct = Math.round((c.count / max) * 100);
                    return (
                      <div key={c.category}>
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="font-bold">{c.category}</span>
                          <span className="tnum text-muted-foreground">{toPersianDigits(c.count)} دستگاه</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {/* فعالیت اخیر رزروها */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CalendarPlus className="h-4 w-4 text-primary" />
                  آخرین رزروها
                </CardTitle>
                <CardDescription className="text-xs">۶ رزرو اخیر همهٔ سازمان‌ها</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {data.recentReservations.length === 0 ? (
                  <div className="px-4 pb-4">
                    <TabEmpty icon={CalendarPlus} title="هنوز رزروی ثبت نشده است" hint="اولین رزرو اجاره به‌محض ثبت اینجا ظاهر می‌شود." />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right text-[11px]">کد</TableHead>
                        <TableHead className="text-right text-[11px]">سازمان / مشتری</TableHead>
                        <TableHead className="text-right text-[11px]">تجهیز</TableHead>
                        <TableHead className="text-right text-[11px]">بازه</TableHead>
                        <TableHead className="text-right text-[11px]">مبلغ</TableHead>
                        <TableHead className="text-right text-[11px]">وضعیت</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentReservations.map((r) => (
                        <TableRow key={r.code}>
                          <TableCell className="text-[11px] font-bold tnum">{toPersianDigits(r.code)}</TableCell>
                          <TableCell className="max-w-40 text-[11px]">
                            <p className="truncate font-bold" title={r.tenantName}>{r.tenantName}</p>
                            <p className="truncate text-[10px] text-muted-foreground" title={r.customerName}>{r.customerName}</p>
                          </TableCell>
                          <TableCell className="max-w-36 text-[11px]">
                            <p className="truncate" title={r.equipmentName}>{r.equipmentName}</p>
                            <p className="text-[10px] text-muted-foreground">{r.equipmentCategory}</p>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-[10.5px] text-muted-foreground tnum">
                            {toJalali(new Date(r.startDate))}
                            <br />
                            تا {toJalali(new Date(r.endDate))}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-[10.5px] tnum">{formatToman(r.totalAmount)}</TableCell>
                          <TableCell>
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${RES_STATUS_CLS[r.status] || RES_STATUS_CLS.DRAFT}`}>
                              {RES_STATUS_LABELS[r.status] || r.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
