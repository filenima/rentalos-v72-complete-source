"use client";

import * as React from "react";
import {
  Wrench,
  Plus,
  Loader2,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  PlayCircle,
  CheckCircle2,
  XCircle,
  CalendarClock,
  Clock,
  User,
  Package,
  Gauge,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toEnglishDigits } from "@/lib/persian";
import { authFetch } from "@/lib/auth-fetch";
import { JalaliDatePicker } from "@/components/ui/jalali-date-picker";
import {
  MAINTENANCE_STATUS_BADGE,
  MAINTENANCE_STATUS_LABEL,
  MAINTENANCE_TYPE_LABEL,
  formatToman,
  jalaliShort,
} from "@/lib/rental-format";

/* ============ انواع ============ */
interface MaintenanceEquipment {
  id: string;
  code: string;
  name: string;
  category: string;
  status: string;
  nextServiceAt?: string | null;
  lastServiceAt?: string | null;
}

interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  type: string;
  title: string;
  description?: string | null;
  cost: number;
  vendorName?: string | null;
  startDate: string;
  endDate?: string | null;
  downtimeHours: number;
  status: string;
  nextServiceAt?: string | null;
  createdAt: string;
  equipment?: MaintenanceEquipment | null;
}

interface EquipmentFull extends MaintenanceEquipment {
  dailyRate: number;
}

/* ============ کامپوننت اصلی ============ */
export function RentalMaintenance() {
  const { toast } = useToast();

  const [records, setRecords] = React.useState<MaintenanceRecord[]>([]);
  const [equipment, setEquipment] = React.useState<EquipmentFull[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  const [statusFilter, setStatusFilter] = React.useState("ALL");

  // دیالوگ ثبت
  const [createOpen, setCreateOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [actionId, setActionId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    equipmentId: "",
    type: "REPAIR",
    title: "",
    description: "",
    cost: "",
    vendorName: "",
    startDate: "",
    endDate: "",
    downtimeHours: "",
  });

  const fetchAll = React.useCallback(
    async (silent = false) => {
      try {
        if (silent) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const [mntRes, eqRes] = await Promise.all([
          authFetch(
            `/api/rental/maintenance${statusFilter !== "ALL" ? `?status=${statusFilter}` : ""}`,
            { cache: "no-store" }
          ),
          authFetch("/api/rental/equipment", { cache: "no-store" }),
        ]);

        if (!mntRes.ok) {
          const j = await mntRes.json().catch(() => ({}));
          throw new Error(j?.error || "خطا در دریافت تعمیرات");
        }
        const mntJson = await mntRes.json().catch(() => ({}));
        const eqJson = await eqRes.json().catch(() => ({}));

        setRecords(Array.isArray(mntJson?.data) ? mntJson.data : []);
        setEquipment(Array.isArray(eqJson?.data) ? eqJson.data : []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll, refreshKey]);

  /* ---- پنل سرویس‌های نزدیک ---- */
  const DAY_MS = 86_400_000;
  const upcomingServices = React.useMemo(() => {
    const now = Date.now();
    return equipment
      .filter((e) => e.nextServiceAt)
      .map((e) => {
        const due = new Date(e.nextServiceAt as string).getTime();
        const daysLeft = Math.ceil((due - now) / DAY_MS);
        return { ...e, daysLeft };
      })
      .filter((e) => e.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [equipment]);

  /* ---- ثبت تعمیر ---- */
  const handleSubmit = async () => {
    if (!form.equipmentId) {
      toast({
        title: "اطلاعات ناقص است",
        description: "انتخاب تجهیز الزامی است.",
        variant: "destructive",
      });
      return;
    }
    if (!form.title.trim()) {
      toast({
        title: "اطلاعات ناقص است",
        description: "عنوان تعمیر الزامی است.",
        variant: "destructive",
      });
      return;
    }
    if (!form.startDate) {
      toast({
        title: "اطلاعات ناقص است",
        description: "تاریخ شروع الزامی است.",
        variant: "destructive",
      });
      return;
    }
    // FIX(HUNTER-5): اعتبارسنجی بازه سمت کلاینت — تاریخ پایان (اختیاری) نباید
    // قبل از تاریخ شروع باشد (مقایسه رشته‌ای ISO معتبر است)
    if (form.endDate && form.endDate < form.startDate) {
      toast({
        title: "بازه تاریخ نامعتبر است",
        description: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSubmitting(true);
      const res = await authFetch("/api/rental/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          equipmentId: form.equipmentId,
          type: form.type,
          title: form.title.trim(),
          description: form.description.trim() || null,
          cost: form.cost.trim()
            // FIX(HUNTER-3): ارقام فارسی هزینه قبل از parse نرمال می‌شوند (قبلاً بی‌صدا ۰ می‌شد)
            ? Math.max(0, Math.round(Number(toEnglishDigits(form.cost)) * 10))
            : 0,
          vendorName: form.vendorName.trim() || null,
          startDate: form.startDate,
          endDate: form.endDate || null,
          downtimeHours: form.downtimeHours.trim()
            // FIX(HUNTER-3): ارقام فارسی ساعت توقف نرمال می‌شوند
            ? Math.max(0, Math.round(Number(toEnglishDigits(form.downtimeHours))))
            : 0,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت تعمیر");
      }
      toast({ title: "سابقه تعمیر ثبت شد", description: form.title.trim() });
      setCreateOpen(false);
      setForm({
        equipmentId: "",
        type: "REPAIR",
        title: "",
        description: "",
        cost: "",
        vendorName: "",
        startDate: "",
        endDate: "",
        downtimeHours: "",
      });
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  /* ---- گذار وضعیت ---- */
  const handleAction = async (
    m: MaintenanceRecord,
    action: "START" | "COMPLETE" | "CANCEL"
  ) => {
    try {
      setActionId(m.id);
      const res = await authFetch(`/api/rental/maintenance/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در اجرای عملیات");
      }
      toast({ title: "انجام شد", description: json?.message ?? "" });
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setActionId(null);
    }
  };

  /* ---- رندر ---- */
  if (loading && records.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال بارگذاری تعمیرات…</span>
      </div>
    );
  }

  if (error && records.length === 0 && equipment.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">دریافت تعمیرات ناموفق بود</p>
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

  const scheduledCount = records.filter((r) => r.status === "SCHEDULED").length;
  const inProgressCount = records.filter((r) => r.status === "IN_PROGRESS").length;
  const doneCount = records.filter((r) => r.status === "DONE").length;
  const totalCost = records
    .filter((r) => r.status === "DONE")
    .reduce((s, r) => s + r.cost, 0);

  const stats = [
    {
      icon: CalendarClock,
      label: "زمان‌بندی‌شده",
      value: toPersianDigits(scheduledCount),
      accent: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    },
    {
      icon: Wrench,
      label: "در حال انجام",
      value: toPersianDigits(inProgressCount),
      accent: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    },
    {
      icon: CheckCircle2,
      label: "انجام‌شده",
      value: toPersianDigits(doneCount),
      accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    },
    {
      icon: Gauge,
      label: "هزینه تعمیرات",
      value: formatToman(totalCost),
      accent: "bg-primary/10 text-primary",
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">اجاره تجهیزات</p>
          <h2 className="text-xl font-bold text-foreground">تعمیرات و سرویس</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-11"
            onClick={refresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            به‌روزرسانی
          </Button>
          <Button
            size="sm"
            className="gap-1.5 h-11"
            onClick={() => {
              setForm({
                equipmentId: "",
                type: "REPAIR",
                title: "",
                description: "",
                cost: "",
                vendorName: "",
                startDate: "",
                endDate: "",
                downtimeHours: "",
              });
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            ثبت تعمیر
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>به‌روزرسانی ناموفق بود: {error}</span>
        </div>
      )}

      {/* آمار */}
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
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* پنل سرویس‌های نزدیک */}
      {upcomingServices.length > 0 && (
        <Card className="border-amber-300/60 dark:border-amber-800/50">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base">سرویس دوره‌ای نزدیک</CardTitle>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  تجهیزاتی که سرویس بعدی‌شان در ۱۴ روز آینده است
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {upcomingServices.map((e) => (
                <div
                  key={e.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${
                    e.daysLeft <= 0
                      ? "border-destructive/40 bg-destructive/5"
                      : e.daysLeft <= 3
                        ? "border-amber-400/50 bg-amber-50 dark:bg-amber-950/20"
                        : "border-border/60"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{e.name}</p>
                    <p className="text-[10px] text-muted-foreground tnum">
                      {e.code} · موعد: {jalaliShort(e.nextServiceAt)}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={`text-[10px] shrink-0 ${
                      e.daysLeft <= 0
                        ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                    }`}
                  >
                    {e.daysLeft <= 0
                      ? "سررسید گذشته"
                      : `${toPersianDigits(e.daysLeft)} روز مانده`}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* فیلتر + لیست */}
      <Card className="card-hover">
        <CardHeader className="pb-3 flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Wrench className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base">سوابق تعمیرات</CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {toPersianDigits(records.length)} سابقه
              </p>
            </div>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] h-9" aria-label="فیلتر وضعیت تعمیر">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
              {Object.entries(MAINTENANCE_STATUS_LABEL).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start">عنوان</TableHead>
                  <TableHead className="text-start">تجهیز</TableHead>
                  <TableHead className="text-start">بازه</TableHead>
                  <TableHead className="text-start">هزینه</TableHead>
                  <TableHead className="text-start">وضعیت</TableHead>
                  <TableHead className="text-start w-[190px]">اقدامات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-12">
                      <div className="flex flex-col items-center justify-center text-center">
                        <Wrench className="h-9 w-9 text-muted-foreground/50 mb-2" />
                        <p className="text-sm text-muted-foreground">سابقه تعمیری وجود ندارد</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          سرویس دوره‌ای و تعمیرات تجهیزات را اینجا پیگیری کنید.
                        </p>
                        <Button
                          size="sm"
                          className="mt-3 gap-1.5"
                          onClick={() => setCreateOpen(true)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          ثبت تعمیر/سرویس
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  records.map((m) => (
                    <TableRow key={m.id} className="hover:bg-muted/40">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[9px] shrink-0">
                            {MAINTENANCE_TYPE_LABEL[m.type] ?? m.type}
                          </Badge>
                          <p className="text-sm font-medium truncate max-w-[200px]">
                            {m.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                          {m.vendorName && (
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {m.vendorName}
                            </span>
                          )}
                          {m.downtimeHours > 0 && (
                            <span className="flex items-center gap-1 tnum">
                              <Clock className="h-3 w-3" />
                              {toPersianDigits(m.downtimeHours)} ساعت توقف
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs">{m.equipment?.name ?? "—"}</p>
                        <p className="text-[10px] text-muted-foreground tnum">
                          {m.equipment?.code ?? ""}
                        </p>
                      </TableCell>
                      <TableCell className="tnum text-[11px] whitespace-nowrap">
                        {jalaliShort(m.startDate)}
                        <span className="text-muted-foreground"> تا </span>
                        {m.endDate ? jalaliShort(m.endDate) : "—"}
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        {m.cost > 0 ? formatToman(m.cost) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${MAINTENANCE_STATUS_BADGE[m.status] ?? ""}`}
                        >
                          {MAINTENANCE_STATUS_LABEL[m.status] ?? m.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 flex-wrap">
                          {m.status === "SCHEDULED" && (
                            <>
                              <Button
                                size="sm"
                                className="h-9 gap-1 bg-orange-600 hover:bg-orange-700 text-white"
                                disabled={actionId === m.id}
                                onClick={() => handleAction(m, "START")}
                              >
                                {actionId === m.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <PlayCircle className="h-3.5 w-3.5" />
                                )}
                                شروع
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 text-destructive hover:bg-destructive/10"
                                aria-label="لغو تعمیر"
                                disabled={actionId === m.id}
                                onClick={() => handleAction(m, "CANCEL")}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          {m.status === "IN_PROGRESS" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 gap-1 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                              disabled={actionId === m.id}
                              onClick={() => handleAction(m, "COMPLETE")}
                            >
                              {actionId === m.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              تکمیل
                            </Button>
                          )}
                          {["DONE", "CANCELLED"].includes(m.status) && (
                            <span className="text-[10px] text-muted-foreground">
                              {m.status === "DONE" && m.nextServiceAt
                                ? `سرویس بعد: ${jalaliShort(m.nextServiceAt)}`
                                : "—"}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* دیالوگ: ثبت تعمیر */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          // FIX(H2): ریست فرم هنگام بستن — بازکردن از دکمهٔ حالت خالی فرم کهنه نشان نمی‌داد
          setCreateOpen(open);
          if (!open) {
            setForm({
              equipmentId: "",
              type: "REPAIR",
              title: "",
              description: "",
              cost: "",
              vendorName: "",
              startDate: "",
              endDate: "",
              downtimeHours: "",
            });
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>ثبت تعمیر / سرویس</DialogTitle>
            <DialogDescription>
              پس از «شروع»، وضعیت تجهیز به تعمیرات تغییر می‌کند و با «تکمیل» آزاد می‌شود.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>تجهیز *</Label>
                <Select
                  value={form.equipmentId || undefined}
                  onValueChange={(v) => setForm((f) => ({ ...f, equipmentId: v }))}
                >
                  <SelectTrigger className="w-full h-11" aria-label="انتخاب تجهیز">
                    <SelectValue placeholder="انتخاب تجهیز…" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipment.length === 0 ? (
                      <div className="px-3 py-4 text-xs text-muted-foreground text-center">
                        تجهیزی ثبت نشده است
                      </div>
                    ) : (
                      equipment.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.name} — {e.code}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>نوع *</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}
                >
                  <SelectTrigger className="w-full h-11" aria-label="نوع تعمیر">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(MAINTENANCE_TYPE_LABEL).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mnt-title">عنوان *</Label>
              <Input
                id="mnt-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="مثلاً: تعویض فیلتر روغن و سرویس ۲۵۰ ساعته"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mnt-desc">شرح</Label>
              <Textarea
                id="mnt-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="قطعات تعویضی، علائم خرابی…"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mnt-start">تاریخ شروع *</Label>
                <JalaliDatePicker
                  id="mnt-start"
                  value={form.startDate}
                  onChange={(d) => setForm((f) => ({ ...f, startDate: d ?? "" }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mnt-end">تاریخ پایان (تقریبی)</Label>
                <JalaliDatePicker
                  id="mnt-end"
                  value={form.endDate}
                  onChange={(d) => setForm((f) => ({ ...f, endDate: d ?? "" }))}
                  placeholder="اختیاری"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mnt-cost">هزینه (تومان)</Label>
                <Input
                  id="mnt-cost"
                  inputMode="numeric"
                  value={form.cost}
                  onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))}
                  placeholder="0"
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mnt-vendor">تعمیرکار</Label>
                <Input
                  id="mnt-vendor"
                  value={form.vendorName}
                  onChange={(e) => setForm((f) => ({ ...f, vendorName: e.target.value }))}
                  placeholder="نام تعمیرکار/شرکت"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mnt-downtime">ساعت توقف</Label>
                <Input
                  id="mnt-downtime"
                  inputMode="numeric"
                  value={form.downtimeHours}
                  onChange={(e) => setForm((f) => ({ ...f, downtimeHours: e.target.value }))}
                  placeholder="0"
                  className="h-11 tnum"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setCreateOpen(false)} disabled={submitting}>
              انصراف
            </Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-1.5 h-11">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Package className="h-4 w-4" />
              )}
              ثبت تعمیر
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
