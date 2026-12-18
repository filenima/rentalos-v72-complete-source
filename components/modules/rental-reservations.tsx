"use client";

import * as React from "react";
import {
  CalendarDays,
  Plus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  AlertTriangle,
  CheckCircle2,
  PlayCircle,
  Undo2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  CalendarRange,
  ListTodo,
  Phone,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  toPersianDigits,
  toEnglishDigits,
  JALALI_MONTHS,
  gregorianToJalali,
  jalaliToGregorian,
} from "@/lib/persian";
import { authFetch } from "@/lib/auth-fetch";
import { JalaliDatePicker } from "@/components/ui/jalali-date-picker";
import {
  EQUIPMENT_STATUS_LABEL,
  RESERVATION_STATUS_BADGE,
  RESERVATION_STATUS_LABEL,
  formatToman,
  jalaliShort,
} from "@/lib/rental-format";

/* ============ انواع ============ */
interface EquipmentLite {
  id: string;
  code: string;
  name: string;
  category: string;
  status: string;
  dailyRate: number;
  depositAmount: number;
}

interface Reservation {
  id: string;
  code: string;
  equipmentId: string;
  customerName: string;
  customerPhone?: string | null;
  startDate: string;
  endDate: string;
  actualReturnDate?: string | null;
  dailyRate: number;
  days: number;
  subtotal: number;
  discount: number;
  depositAmount: number;
  lateFee: number;
  damageFee: number;
  totalAmount: number;
  status: string;
  notes?: string | null;
  equipment?: EquipmentLite | null;
}

interface MaintenanceLite {
  id: string;
  equipmentId: string;
  status: string;
  startDate: string;
  endDate?: string | null;
}

/* ============ تقویم جلالی ============ */
const DAY_MS = 86_400_000;

function toGreg(jy: number, jm: number, jd: number): Date {
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  return new Date(gy, gm - 1, gd, 12, 0, 0);
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** تعداد روزهای یک ماه شمسی (۲۹/۳۰/۳۱) */
function jalaliMonthDays(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  const yearStart = toGreg(jy, 1, 1);
  const nextYearStart = toGreg(jy + 1, 1, 1);
  const yearDays = Math.round((nextYearStart.getTime() - yearStart.getTime()) / DAY_MS);
  return yearDays - 336; // اسفند: ۲۹ یا ۳۰
}

type CellKind = "available" | "reserved" | "rented" | "overdue" | "maintenance" | "blocked";

/** FIX(H2): فرم خالی مشترک — همهٔ مسیرهای باز/بستن دیالوگ از همین استفاده می‌کنند تا فرم کهنه نشت نکند */
const EMPTY_RESERVATION_FORM = {
  equipmentId: "",
  customerName: "",
  customerPhone: "",
  startDate: "",
  endDate: "",
  discount: "",
  deposit: "",
  notes: "",
};

const CELL_STYLE: Record<CellKind, string> = {
  available: "bg-emerald-100/60 dark:bg-emerald-950/30",
  reserved: "bg-amber-200/80 dark:bg-amber-900/40",
  rented: "bg-teal-300/90 dark:bg-teal-800/60",
  overdue: "bg-red-300/90 dark:bg-red-900/60",
  maintenance: "bg-orange-200/80 dark:bg-orange-900/40",
  blocked: "bg-zinc-200 dark:bg-zinc-800",
};

const CELL_LABEL: Record<CellKind, string> = {
  available: "آزاد",
  reserved: "رزرو",
  rented: "اجاره",
  overdue: "دیرکرد",
  maintenance: "تعمیرات",
  blocked: "خارج از سرویس",
};

interface Interval {
  s: number; // timestamp شروع روز
  e: number; // timestamp پایان روز
  kind: CellKind;
}

/* ============ کامپوننت اصلی ============ */
export function RentalReservations() {
  const { toast } = useToast();

  const [reservations, setReservations] = React.useState<Reservation[]>([]);
  const [equipment, setEquipment] = React.useState<EquipmentLite[]>([]);
  const [maintenance, setMaintenance] = React.useState<MaintenanceLite[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  // فیلترها
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // حالت تقویم
  const today = React.useMemo(() => new Date(), []);
  const [viewJy, setViewJy] = React.useState(() => {
    const [jy] = gregorianToJalali(
      today.getFullYear(),
      today.getMonth() + 1,
      today.getDate()
    );
    return jy;
  });
  const [viewJm, setViewJm] = React.useState(() => {
    const [, jm] = gregorianToJalali(
      today.getFullYear(),
      today.getMonth() + 1,
      today.getDate()
    );
    return jm;
  });

  // دیالوگ رزرو جدید
  const [createOpen, setCreateOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [actionId, setActionId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    equipmentId: "",
    customerName: "",
    customerPhone: "",
    startDate: "",
    endDate: "",
    discount: "",
    deposit: "",
    notes: "",
  });

  // دیالوگ بازگشت
  const [returnTarget, setReturnTarget] = React.useState<Reservation | null>(null);
  const [returnForm, setReturnForm] = React.useState({
    returnDate: "",
    damageFee: "",
    paidAmount: "",
  });

  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchAll = React.useCallback(
    async (silent = false) => {
      try {
        if (silent) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const [resRes, eqRes, mntRes] = await Promise.all([
          authFetch(`/api/rental/reservations?${statusFilter !== "ALL" ? `status=${statusFilter}` : ""}${debouncedSearch ? `${statusFilter !== "ALL" ? "&" : ""}search=${encodeURIComponent(debouncedSearch)}` : ""}`, {
            cache: "no-store",
          }),
          authFetch("/api/rental/equipment", { cache: "no-store" }),
          authFetch("/api/rental/maintenance", { cache: "no-store" }),
        ]);

        if (!resRes.ok) {
          const j = await resRes.json().catch(() => ({}));
          throw new Error(j?.error || "خطا در دریافت رزروها");
        }
        const resJson = await resRes.json().catch(() => ({}));
        const eqJson = await eqRes.json().catch(() => ({}));
        const mntJson = await mntRes.json().catch(() => ({}));

        setReservations(Array.isArray(resJson?.data) ? resJson.data : []);
        setEquipment(Array.isArray(eqJson?.data) ? eqJson.data : []);
        setMaintenance(Array.isArray(mntJson?.data) ? mntJson.data : []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter, debouncedSearch]
  );

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll, refreshKey]);

  /* ---- تقویم: ساخت روزهای ماه ---- */
  const monthDays = React.useMemo(() => {
    const count = jalaliMonthDays(viewJy, viewJm);
    const days: Date[] = [];
    for (let jd = 1; jd <= count; jd += 1) {
      days.push(toGreg(viewJy, viewJm, jd));
    }
    return days;
  }, [viewJy, viewJm]);

  /* ---- تقویم: بازه‌های اشغال per تجهیز ---- */
  const intervalsByEquipment = React.useMemo(() => {
    const map = new Map<string, Interval[]>();
    const addInterval = (
      equipmentId: string,
      startIso: string,
      endIso: string | null | undefined,
      kind: CellKind
    ) => {
      const s = startOfDay(new Date(startIso)).getTime();
      const e = startOfDay(new Date(endIso ?? startIso)).getTime();
      if (e < s) return;
      const arr = map.get(equipmentId) ?? [];
      arr.push({ s, e, kind });
      map.set(equipmentId, arr);
    };

    for (const r of reservations) {
      if (!["CONFIRMED", "ACTIVE", "OVERDUE"].includes(r.status)) continue;
      const kind: CellKind =
        r.status === "OVERDUE" ? "overdue" : r.status === "ACTIVE" ? "rented" : "reserved";
      addInterval(r.equipmentId, r.startDate, r.endDate, kind);
    }
    for (const m of maintenance) {
      if (!["SCHEDULED", "IN_PROGRESS"].includes(m.status)) continue;
      addInterval(m.equipmentId, m.startDate, m.endDate ?? m.startDate, "maintenance");
    }
    return map;
  }, [reservations, maintenance]);

  const dayKind = React.useCallback(
    (eq: EquipmentLite, ts: number): CellKind => {
      if (["DAMAGED", "RETIRED"].includes(eq.status)) return "blocked";
      const intervals = intervalsByEquipment.get(eq.id);
      if (intervals) {
        let kind: CellKind | null = null;
        for (const it of intervals) {
          if (ts >= it.s && ts <= it.e) {
            // اولویت: دیرکرد > اجاره > رزرو > تعمیرات
            if (it.kind === "overdue") return "overdue";
            if (it.kind === "rented") kind = "rented";
            if (it.kind === "reserved" && kind !== "rented") kind = "reserved";
            if (it.kind === "maintenance" && !kind) kind = "maintenance";
          }
        }
        if (kind) return kind;
      }
      return "available";
    },
    [intervalsByEquipment]
  );

  const todayTs = React.useMemo(() => startOfDay(today).getTime(), [today]);

  /* ---- محاسبات فرم رزرو ---- */
  const selectedEq = equipment.find((e) => e.id === form.equipmentId);
  const calcDays = React.useMemo(() => {
    if (!form.startDate || !form.endDate) return 0;
    const a = new Date(form.startDate);
    const b = new Date(form.endDate);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
    const dayA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const dayB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.max(0, Math.round((dayB - dayA) / DAY_MS) + 1);
  }, [form.startDate, form.endDate]);

  const calcSubtotal = calcDays * (selectedEq?.dailyRate ?? 0);
  // FIX(HUNTER-3): پشتیبانی از ارقام فارسی — Number("") NaN می‌شد و تخفیف بی‌صدا ۰ می‌شد
  const calcDiscount = Math.max(
    0,
    Math.round(Number(toEnglishDigits(form.discount)) * 10) || 0
  );
  const calcTotal = Math.max(0, calcSubtotal - calcDiscount);

  /* ---- ایجاد رزرو ---- */
  const handleCreate = async () => {
    if (!form.equipmentId) {
      toast({
        title: "اطلاعات ناقص است",
        description: "انتخاب تجهیز الزامی است.",
        variant: "destructive",
      });
      return;
    }
    if (!form.customerName.trim()) {
      toast({
        title: "اطلاعات ناقص است",
        description: "نام مشتری الزامی است.",
        variant: "destructive",
      });
      return;
    }
    if (!form.startDate || !form.endDate) {
      toast({
        title: "اطلاعات ناقص است",
        description: "تاریخ شروع و پایان الزامی است.",
        variant: "destructive",
      });
      return;
    }
    // FIX(HUNTER-5): اعتبارسنجی بازه سمت کلاینت — قبلاً فقط API خطا می‌داد و
    // کاربر بعد از انتظار شبکه با خطا روبه‌رو می‌شد. مقایسه رشته‌ای ISO
    // (YYYY-MM-DD) معتبر است؛ رزرو هم‌روز (end == start) مجاز است.
    if (form.endDate < form.startDate) {
      toast({
        title: "بازه تاریخ نامعتبر است",
        description: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSubmitting(true);
      const res = await authFetch("/api/rental/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          equipmentId: form.equipmentId,
          customerName: form.customerName.trim(),
          // FIX(H2): ارقام فارسی تلفن پیش از ذخیره نرمال می‌شوند — «۰۹۱۲…» خام در DB نمی‌رود
          customerPhone: toEnglishDigits(form.customerPhone).trim() || null,
          startDate: form.startDate,
          endDate: form.endDate,
          discount: calcDiscount,
          depositAmount:
            form.deposit.trim() !== ""
              // FIX(HUNTER-3): ارقام فارسی ودیعه قبل از ضرب در ۱۰ نرمال می‌شوند
              ? Math.max(0, Math.round(Number(toEnglishDigits(form.deposit)) * 10))
              : selectedEq?.depositAmount ?? 0,
          notes: form.notes.trim() || null,
          status: "CONFIRMED",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت رزرو");
      }
      toast({
        title: "رزرو ثبت شد",
        description: `کد رزرو: ${json?.data?.code ?? "—"} · ${toPersianDigits(
          json?.data?.days ?? calcDays
        )} روز`,
      });
      setCreateOpen(false);
      setForm({ ...EMPTY_RESERVATION_FORM });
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

  /* ---- اکشن‌های گذار وضعیت ---- */
  const handleAction = async (
    r: Reservation,
    action: "CONFIRM" | "START" | "CANCEL" | "MARK_OVERDUE"
  ) => {
    try {
      setActionId(r.id);
      const res = await authFetch(`/api/rental/reservations/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در اجرای عملیات");
      }
      toast({ title: "انجام شد", description: json?.message ?? "وضعیت به‌روزرسانی شد." });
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

  /* ---- بازگشت (با دیرکرد) ---- */
  const openReturn = (r: Reservation) => {
    setReturnTarget(r);
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
    setReturnForm({ returnDate: iso, damageFee: "", paidAmount: "" });
  };

  const handleReturn = async () => {
    if (!returnTarget) return;
    try {
      setSubmitting(true);
      const res = await authFetch(`/api/rental/reservations/${returnTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RETURN",
          returnDate: returnForm.returnDate || undefined,
          damageFee:
            returnForm.damageFee.trim() !== ""
              // FIX(HUNTER-3): ارقام فارسی جریمهٔ خسارت نرمال می‌شوند
              ? Math.max(0, Math.round(Number(toEnglishDigits(returnForm.damageFee)) * 10))
              : undefined,
          paidAmount:
            returnForm.paidAmount.trim() !== ""
              // FIX(HUNTER-3): ارقام فارسی مبلغ پرداختی نرمال می‌شوند
              ? Math.max(0, Math.round(Number(toEnglishDigits(returnForm.paidAmount)) * 10))
              : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت بازگشت");
      }
      toast({
        title: "بازگشت ثبت شد",
        description:
          json?.daysLate > 0
            ? `${toPersianDigits(json.daysLate)} روز دیرکرد · جریمه: ${formatToman(
                json?.lateFee ?? 0
              )}`
            : "بدون دیرکرد — تجهیز آزاد شد.",
      });
      setReturnTarget(null);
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

  /* ---- رندر: بارگذاری ---- */
  if (loading && reservations.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال بارگذاری رزروها…</span>
      </div>
    );
  }

  if (error && reservations.length === 0 && equipment.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">دریافت رزروها ناموفق بود</p>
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

  /* ---- آمار ---- */
  const activeCount = reservations.filter((r) =>
    ["CONFIRMED", "ACTIVE", "OVERDUE"].includes(r.status)
  ).length;
  const inRentCount = reservations.filter((r) => ["ACTIVE", "OVERDUE"].includes(r.status)).length;
  const overdueCount = reservations.filter((r) => r.status === "OVERDUE").length;
  const monthRevenue = reservations
    .filter((r) => r.status === "RETURNED")
    .reduce((s, r) => s + r.totalAmount, 0);

  const stats = [
    {
      icon: CalendarDays,
      label: "رزروهای فعال",
      value: toPersianDigits(activeCount),
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: PlayCircle,
      label: "در اجاره",
      value: toPersianDigits(inRentCount),
      accent: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    },
    {
      icon: AlertTriangle,
      label: "سررسید گذشته",
      value: toPersianDigits(overdueCount),
      accent: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    },
    {
      icon: CheckCircle2,
      label: "درآمد تسویه‌شده",
      value: formatToman(monthRevenue),
      accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    },
  ];

  // FIX: قبلاً فقط تجهیزات AVAILABLE قابل انتخاب بودند — رزرو بازه‌های غیرهم‌پوشان
  // برای تجهیز رزروشده/در اجاره از UI ناممکن بود در حالی که API تداخل را کنترل می‌کند (409).
  const bookableEquipment = equipment.filter((e) =>
    ["AVAILABLE", "RESERVED", "RENTED"].includes(e.status)
  );

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">اجاره تجهیزات</p>
          <h2 className="text-xl font-bold text-foreground">رزرو و تقویم اجاره</h2>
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
            // FIX(H2): ریست قبل از باز کردن — فرمِ لغوشده به بازشدن بعدی نشت نمی‌کند
            onClick={() => {
              setForm({ ...EMPTY_RESERVATION_FORM });
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            رزرو جدید
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <div className="flex items-center gap-2 text-xs text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>به‌روزرسانی ناموفق بود: {error}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 text-destructive"
            onClick={() => {
              setError(null);
              refresh();
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            تلاش مجدد
          </Button>
        </div>
      )}

      {/* آمار */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="card-hover">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.accent}`}>
                    <Icon className="h-4 w-4" />
                  </div>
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

      {/* تب‌ها */}
      <Tabs defaultValue="list" className="w-full">
        <TabsList className="h-11">
          <TabsTrigger value="list" className="gap-1.5 px-4 h-9">
            <ListTodo className="h-4 w-4" />
            لیست رزروها
          </TabsTrigger>
          <TabsTrigger value="calendar" className="gap-1.5 px-4 h-9">
            <CalendarRange className="h-4 w-4" />
            تقویم موجودی
          </TabsTrigger>
        </TabsList>

        {/* ─────── تب لیست ─────── */}
        <TabsContent value="list" className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی مشتری، کد رزرو یا تلفن…"
                className="ps-9 h-11"
                aria-label="جستجوی رزروها"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[170px] h-11" aria-label="فیلتر وضعیت">
                <SelectValue placeholder="همه وضعیت‌ها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
                {Object.entries(RESERVATION_STATUS_LABEL).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card className="card-hover">
            <CardContent className="p-0">
              <div className="overflow-x-auto rounded-xl">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-start">کد / مشتری</TableHead>
                      <TableHead className="text-start">تجهیز</TableHead>
                      <TableHead className="text-start">بازه اجاره</TableHead>
                      <TableHead className="text-start">مدت</TableHead>
                      <TableHead className="text-start">مبلغ نهایی</TableHead>
                      <TableHead className="text-start">وضعیت</TableHead>
                      <TableHead className="text-start w-[210px]">اقدامات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reservations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="py-12">
                          <div className="flex flex-col items-center justify-center text-center">
                            <CalendarDays className="h-9 w-9 text-muted-foreground/50 mb-2" />
                            <p className="text-sm text-muted-foreground">رزروی یافت نشد</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              با دکمه «رزرو جدید» اولین رزرو را ثبت کنید.
                            </p>
                            <Button
                              size="sm"
                              className="mt-3 gap-1.5"
                              onClick={() => {
                                setForm({ ...EMPTY_RESERVATION_FORM });
                                setCreateOpen(true);
                              }}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              رزرو جدید
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      reservations.map((r) => (
                        <TableRow key={r.id} className="hover:bg-muted/40">
                          <TableCell>
                            <p className="text-sm font-medium">{r.customerName}</p>
                            <p className="text-[10px] text-muted-foreground tnum">
                              {r.code}
                              {r.customerPhone ? ` · ${toPersianDigits(r.customerPhone)}` : ""}
                            </p>
                          </TableCell>
                          <TableCell>
                            <p className="text-xs">{r.equipment?.name ?? "—"}</p>
                            <p className="text-[10px] text-muted-foreground tnum">
                              {r.equipment?.code ?? ""}
                            </p>
                          </TableCell>
                          <TableCell className="tnum text-[11px] whitespace-nowrap">
                            {jalaliShort(r.startDate)}
                            <span className="text-muted-foreground"> تا </span>
                            {jalaliShort(r.endDate)}
                            {r.status === "OVERDUE" && (
                              <p className="text-[10px] text-destructive mt-0.5">دیرکرد!</p>
                            )}
                          </TableCell>
                          <TableCell className="tnum text-xs">
                            {toPersianDigits(r.days)} روز
                          </TableCell>
                          <TableCell className="tnum text-xs">
                            <p>{formatToman(r.totalAmount)}</p>
                            {r.lateFee > 0 && (
                              <p className="text-[10px] text-destructive mt-0.5">
                                + دیرکرد {formatToman(r.lateFee)}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={`text-[10px] ${RESERVATION_STATUS_BADGE[r.status] ?? ""}`}
                            >
                              {RESERVATION_STATUS_LABEL[r.status] ?? r.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 flex-wrap">
                              {r.status === "DRAFT" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-9 gap-1"
                                  disabled={actionId === r.id}
                                  onClick={() => handleAction(r, "CONFIRM")}
                                >
                                  {actionId === r.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  )}
                                  تأیید
                                </Button>
                              )}
                              {(r.status === "DRAFT" || r.status === "CONFIRMED") && (
                                <>
                                  <Button
                                    size="sm"
                                    className="h-9 gap-1 bg-teal-600 hover:bg-teal-700 text-white"
                                    disabled={actionId === r.id}
                                    onClick={() => handleAction(r, "START")}
                                  >
                                    <PlayCircle className="h-3.5 w-3.5" />
                                    شروع
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-9 w-9 text-destructive hover:bg-destructive/10"
                                    aria-label="لغو رزرو"
                                    disabled={actionId === r.id}
                                    onClick={() => handleAction(r, "CANCEL")}
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                              {(r.status === "ACTIVE" || r.status === "OVERDUE") && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-9 gap-1"
                                  disabled={actionId === r.id}
                                  onClick={() => openReturn(r)}
                                >
                                  <Undo2 className="h-3.5 w-3.5" />
                                  ثبت بازگشت
                                </Button>
                              )}
                              {["RETURNED", "CANCELLED"].includes(r.status) && (
                                <span className="text-[10px] text-muted-foreground">
                                  {r.status === "RETURNED"
                                    ? `بازگشت: ${jalaliShort(r.actualReturnDate)}`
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
        </TabsContent>

        {/* ─────── تب تقویم ─────── */}
        <TabsContent value="calendar" className="space-y-4">
          <Card className="card-hover">
            <CardHeader className="pb-3 flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarRange className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base">
                    تقویم موجودی — {JALALI_MONTHS[viewJm - 1]} {toPersianDigits(viewJy)}
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    وضعیت هر تجهیز در روزهای ماه · {toPersianDigits(equipment.length)} تجهیز
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  aria-label="ماه قبل"
                  onClick={() => {
                    if (viewJm === 1) {
                      setViewJm(12);
                      setViewJy((y) => y - 1);
                    } else {
                      setViewJm((m) => m - 1);
                    }
                  }}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs"
                  onClick={() => {
                    const [jy, jm] = gregorianToJalali(
                      today.getFullYear(),
                      today.getMonth() + 1,
                      today.getDate()
                    );
                    setViewJy(jy);
                    setViewJm(jm);
                  }}
                >
                  این ماه
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  aria-label="ماه بعد"
                  onClick={() => {
                    if (viewJm === 12) {
                      setViewJm(1);
                      setViewJy((y) => y + 1);
                    } else {
                      setViewJm((m) => m + 1);
                    }
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {/* راهنمای رنگ */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-3 text-[10px] text-muted-foreground">
                {(Object.keys(CELL_LABEL) as CellKind[]).map((k) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span className={`inline-block h-3 w-3 rounded-sm ${CELL_STYLE[k]}`} />
                    {CELL_LABEL[k]}
                  </span>
                ))}
              </div>

              {equipment.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <Package className="h-9 w-9 text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">تجهیزی برای نمایش تقویم وجود ندارد</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border/60">
                  <div className="min-w-full">
                    {/* سربرگ روزها */}
                    <div
                      className="grid border-b border-border/60 bg-muted/50 sticky top-0 z-[2]"
                      style={{
                        gridTemplateColumns: `180px repeat(${monthDays.length}, minmax(30px, 1fr))`,
                      }}
                    >
                      <div className="px-3 py-2 text-[11px] font-medium text-muted-foreground border-e border-border/60 sticky start-0 bg-muted/50 z-[3]">
                        تجهیز
                      </div>
                      {monthDays.map((d) => {
                        const [jd] = gregorianToJalali(
                          d.getFullYear(),
                          d.getMonth() + 1,
                          d.getDate()
                        );
                        const isToday = startOfDay(d).getTime() === todayTs;
                        return (
                          <div
                            key={d.toISOString()}
                            className={`py-2 text-center text-[10px] tnum ${
                              isToday
                                ? "bg-primary/15 font-bold text-primary"
                                : "text-muted-foreground"
                            }`}
                            title={jalaliShort(d.toISOString())}
                          >
                            {toPersianDigits(jd)}
                          </div>
                        );
                      })}
                    </div>

                    {/* ردیف تجهیزات */}
                    <div className="max-h-[480px] overflow-y-auto">
                      {equipment.map((eq, idx) => (
                        <div
                          key={eq.id}
                          className={`grid ${
                            idx % 2 === 0 ? "bg-background" : "bg-muted/20"
                          }`}
                          style={{
                            gridTemplateColumns: `180px repeat(${monthDays.length}, minmax(30px, 1fr))`,
                          }}
                        >
                          <div className="px-3 py-2 border-e border-border/60 sticky start-0 z-[1] bg-inherit self-stretch flex items-center">
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium truncate">{eq.name}</p>
                              <p className="text-[9px] text-muted-foreground tnum">
                                {eq.code} · {EQUIPMENT_STATUS_LABEL[eq.status] ?? eq.status}
                              </p>
                            </div>
                          </div>
                          {monthDays.map((d) => {
                            const kind = dayKind(eq, startOfDay(d).getTime());
                            const isToday = startOfDay(d).getTime() === todayTs;
                            return (
                              <div
                                key={d.toISOString()}
                                className={`h-7 border-s border-border/30 ${CELL_STYLE[kind]} ${
                                  isToday ? "ring-2 ring-primary/60 ring-inset" : ""
                                }`}
                                title={`${eq.name} · ${toPersianDigits(
                                  jalaliShort(d.toISOString())
                                )} · ${CELL_LABEL[kind]}`}
                                role="gridcell"
                                aria-label={`${eq.name} ${CELL_LABEL[kind]}`}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* دیالوگ: رزرو جدید */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) {
            setForm({ ...EMPTY_RESERVATION_FORM });
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>رزرو جدید</DialogTitle>
            <DialogDescription>
              سیستم به‌صورت خودکار از تداخل بازه‌های اجاره جلوگیری می‌کند. مبالغ به تومان.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>تجهیز *</Label>
              <Select
                value={form.equipmentId || undefined}
                onValueChange={(v) => setForm((f) => ({ ...f, equipmentId: v }))}
              >
                <SelectTrigger className="w-full h-11" aria-label="انتخاب تجهیز">
                  <SelectValue placeholder="تجهیزات قابل رزرو…" />
                </SelectTrigger>
                <SelectContent>
                  {bookableEquipment.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-muted-foreground text-center">
                      تجهیز قابل رزروی موجود نیست
                    </div>
                  ) : (
                    bookableEquipment.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.name} — {eq.code} ({formatToman(eq.dailyRate)}/روز)
                        {eq.status !== "AVAILABLE" &&
                          ` · ${EQUIPMENT_STATUS_LABEL[eq.status] ?? eq.status}`}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="res-cname">نام مشتری *</Label>
                <Input
                  id="res-cname"
                  value={form.customerName}
                  onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  placeholder="مثلاً: شرکت ساختمانی پارس"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="res-cphone">تلفن مشتری</Label>
                <Input
                  id="res-cphone"
                  value={form.customerPhone}
                  onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
                  placeholder="۰۹۱۲…"
                  className="h-11 tnum"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="res-start">تاریخ شروع *</Label>
                <JalaliDatePicker
                  id="res-start"
                  value={form.startDate}
                  onChange={(d) => setForm((f) => ({ ...f, startDate: d ?? "" }))}
                  placeholder="انتخاب تاریخ"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="res-end">تاریخ پایان *</Label>
                <JalaliDatePicker
                  id="res-end"
                  value={form.endDate}
                  onChange={(d) => setForm((f) => ({ ...f, endDate: d ?? "" }))}
                  placeholder="انتخاب تاریخ"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="res-discount">تخفیف (تومان)</Label>
                <Input
                  id="res-discount"
                  inputMode="numeric"
                  value={form.discount}
                  onChange={(e) => setForm((f) => ({ ...f, discount: e.target.value }))}
                  placeholder="0"
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="res-deposit">ودیعه (تومان)</Label>
                <Input
                  id="res-deposit"
                  inputMode="numeric"
                  value={form.deposit}
                  onChange={(e) => setForm((f) => ({ ...f, deposit: e.target.value }))}
                  placeholder={
                    selectedEq ? String(Math.trunc(selectedEq.depositAmount / 10)) : "پیش‌فرض تجهیز"
                  }
                  className="h-11 tnum"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="res-notes">یادداشت</Label>
              <Textarea
                id="res-notes"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="شرایط خاص، محل تحویل…"
                rows={2}
              />
            </div>

            {/* پیش‌فاکتور زنده */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2">
              <p className="text-xs font-medium text-primary flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                محاسبه خودکار
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-muted-foreground">مدت</p>
                  <p className="text-sm font-bold tnum">
                    {toPersianDigits(calcDays)} روز
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">جمع جزء</p>
                  <p className="text-sm font-bold tnum">{formatToman(calcSubtotal)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">مبلغ نهایی</p>
                  <p className="text-sm font-bold tnum text-primary">
                    {formatToman(calcTotal)}
                  </p>
                </div>
              </div>
              {selectedEq && (
                <p className="text-[10px] text-muted-foreground">
                  نرخ روزانه {selectedEq.name}: {formatToman(selectedEq.dailyRate)}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="h-11"
              onClick={() => {
                setCreateOpen(false);
                setForm({ ...EMPTY_RESERVATION_FORM });
              }}
              disabled={submitting}
            >
              انصراف
            </Button>
            <Button onClick={handleCreate} disabled={submitting} className="gap-1.5 h-11">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              ثبت رزرو
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* دیالوگ: ثبت بازگشت */}
      <Dialog
        open={!!returnTarget}
        onOpenChange={(open) => !open && setReturnTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Undo2 className="h-4 w-4" />
              ثبت بازگشت — {returnTarget?.code ?? ""}
            </DialogTitle>
            <DialogDescription>
              دیرکرد به‌صورت خودکار محاسبه می‌شود: هر روز تأخیر × نرخ روزانه × ۱٫۵
            </DialogDescription>
          </DialogHeader>

          {returnTarget && (
            <div className="space-y-3">
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">مشتری</span>
                  <span className="font-medium">{returnTarget.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">تجهیز</span>
                  <span className="font-medium">
                    {returnTarget.equipment?.name ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between tnum">
                  <span className="text-muted-foreground">پایان برنامه‌ای</span>
                  <span className="font-medium">{jalaliShort(returnTarget.endDate)}</span>
                </div>
                <div className="flex justify-between tnum">
                  <span className="text-muted-foreground">مبلغ فعلی</span>
                  <span className="font-medium">{formatToman(returnTarget.totalAmount)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ret-date">تاریخ بازگشت واقعی</Label>
                <JalaliDatePicker
                  id="ret-date"
                  value={returnForm.returnDate}
                  onChange={(d) => setReturnForm((f) => ({ ...f, returnDate: d ?? "" }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ret-damage">جریمه خسارت (تومان)</Label>
                  <Input
                    id="ret-damage"
                    inputMode="numeric"
                    value={returnForm.damageFee}
                    onChange={(e) =>
                      setReturnForm((f) => ({ ...f, damageFee: e.target.value }))
                    }
                    placeholder="0"
                    className="h-11 tnum"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ret-paid">مبلغ پرداختی (تومان)</Label>
                  <Input
                    id="ret-paid"
                    inputMode="numeric"
                    value={returnForm.paidAmount}
                    onChange={(e) =>
                      setReturnForm((f) => ({ ...f, paidAmount: e.target.value }))
                    }
                    placeholder="0"
                    className="h-11 tnum"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setReturnTarget(null)} disabled={submitting}>
              انصراف
            </Button>
            <Button onClick={handleReturn} disabled={submitting} className="gap-1.5 h-11">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Undo2 className="h-4 w-4" />
              )}
              ثبت بازگشت
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
