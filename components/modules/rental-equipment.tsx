"use client";

import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Package,
  Plus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  QrCode,
  Pencil,
  Trash2,
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Wrench,
  Wallet,
  MapPin,
  X,
  Images,
  Upload,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
// FIX(P0-v49): آپلود تصویر واقعی برای هر تجهیز + انتخاب از مدیریت فایل‌ها
import { ImageUpload } from "@/components/ux/image-upload";
import { FileManagerDialog } from "@/components/file-manager-dialog";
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
// Task 8-FIX: ویزارد درون‌ریزی با نگاشت دستی ستون‌ها (همهٔ فرمت‌های اکسل)
import { ImportWizardDialog } from "@/components/modules/import-wizard";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CONDITION_LABEL,
  EQUIPMENT_STATUS_BADGE,
  EQUIPMENT_STATUS_LABEL,
  formatToman,
  jalaliShort,
} from "@/lib/rental-format";

/* ============ انواع ============ */
interface Equipment {
  id: string;
  code: string;
  name: string;
  category: string;
  serialNumber?: string | null;
  brand?: string | null;
  model?: string | null;
  description?: string | null;
  purchasePrice: number;
  purchaseDate?: string | null;
  dailyRate: number;
  weeklyRate?: number | null;
  monthlyRate?: number | null;
  depositAmount: number;
  status: string;
  condition: string;
  imageUrl?: string | null;
  qrToken?: string | null;
  branchId?: string | null;
  branch?: { id: string; name: string; code?: string | null } | null;
  totalRentals: number;
  totalRevenue: number;
  createdAt: string;
}

interface Branch {
  id: string;
  name: string;
  code?: string | null;
}

interface EquipmentForm {
  name: string;
  category: string;
  serialNumber: string;
  brand: string;
  model: string;
  purchasePrice: string; // تومان
  purchaseDate: string;
  dailyRate: string; // تومان
  weeklyRate: string;
  monthlyRate: string;
  depositAmount: string;
  branchId: string;
  imageUrl: string;
  condition: string;
  description: string;
}

const EMPTY_FORM: EquipmentForm = {
  name: "",
  category: "",
  serialNumber: "",
  brand: "",
  model: "",
  purchasePrice: "",
  purchaseDate: "",
  dailyRate: "",
  weeklyRate: "",
  monthlyRate: "",
  depositAmount: "",
  branchId: "NONE",
  imageUrl: "",
  condition: "NEW",
  description: "",
};

/** ورودی تومان (رشته) → ریال عددی */
function tomanToRial(v: string): number {
  // FIX(HUNTER-3): ارقام فارسی/عربی (۰-۹) قبل از parse به لاتین تبدیل می‌شوند —
  // قبلاً با regex حذف می‌شدند و قیمت وارد‌شده بی‌صدا ۰ ثبت می‌شد
  const n = Number(toEnglishDigits(String(v)).replace(/[^\d.-]/g, ""));
  return Math.max(0, Math.round((Number.isFinite(n) ? n : 0) * 10));
}

/** ریال → رشتهٔ تومان برای فرم ویرایش */
function rialToTomanStr(rial: number | null | undefined): string {
  if (rial == null || rial === 0) return "";
  return String(Math.trunc(rial / 10));
}

/** FIX(H2): تصویر تجهیز با جایگزین در صورت خطا — آیکون «شکستهٔ» مرورگر هرگز خام نمایش داده نمی‌شود */
function EquipmentThumb({
  src,
  alt,
  className,
  iconClass,
}: {
  src: string;
  alt: string;
  className: string;
  iconClass: string;
}) {
  const [failed, setFailed] = React.useState(false);
  // اگر URL عوض شد (ویرایش)، تلاش مجدد برای نمایش
  React.useEffect(() => setFailed(false), [src]);
  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        title="تصویر بارگذاری نشد"
        className={`flex items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0 ${className}`}
      >
        <Package className={iconClass} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

/* ============ کامپوننت اصلی ============ */
export function RentalEquipment() {
  const { toast } = useToast();

  const [items, setItems] = React.useState<Equipment[]>([]);
  const [branches, setBranches] = React.useState<Branch[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  // فیلترها
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");

  // دیالوگ‌ها
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Equipment | null>(null);
  const [form, setForm] = React.useState<EquipmentForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = React.useState(false);
  const [qrItem, setQrItem] = React.useState<Equipment | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  // FIX(P0-v49): انتخاب تصویر از مدیریت فایل‌ها
  const [filePickerOpen, setFilePickerOpen] = React.useState(false);
  // Task 8-FIX: ویزارد درون‌ریزی اکسل تجهیزات (نگاشت دستی ستون‌ها)
  const [importOpen, setImportOpen] = React.useState(false);

  // جستجو با تأخیر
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

        const params = new URLSearchParams();
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (categoryFilter !== "ALL") params.set("category", categoryFilter);
        if (debouncedSearch) params.set("search", debouncedSearch);

        const [eqRes, brRes] = await Promise.all([
          authFetch(`/api/rental/equipment?${params.toString()}`, {
            cache: "no-store",
          }),
          authFetch("/api/rental/branches", { cache: "no-store" }),
        ]);

        if (!eqRes.ok) {
          const j = await eqRes.json().catch(() => ({}));
          throw new Error(j?.error || "خطا در دریافت تجهیزات");
        }
        const eqJson = await eqRes.json().catch(() => ({}));
        const brJson = await brRes.json().catch(() => ({}));

        setItems(Array.isArray(eqJson?.data) ? eqJson.data : []);
        setBranches(Array.isArray(brJson?.data) ? brJson.data : []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter, categoryFilter, debouncedSearch]
  );

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll, refreshKey]);

  /* ---- آمار ---- */
  const totalCount = items.length;
  const availableCount = items.filter((e) => e.status === "AVAILABLE").length;
  const rentedCount = items.filter(
    (e) => e.status === "RENTED" || e.status === "RESERVED"
  ).length;
  const maintenanceCount = items.filter(
    (e) => e.status === "MAINTENANCE" || e.status === "DAMAGED"
  ).length;
  const totalValue = items.reduce((s, e) => s + e.purchasePrice, 0);

  /* ---- باز کردن فرم ایجاد/ویرایش ---- */
  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (eq: Equipment) => {
    setEditing(eq);
    setForm({
      name: eq.name,
      category: eq.category,
      serialNumber: eq.serialNumber ?? "",
      brand: eq.brand ?? "",
      model: eq.model ?? "",
      purchasePrice: rialToTomanStr(eq.purchasePrice),
      purchaseDate: eq.purchaseDate ? eq.purchaseDate.split("T")[0] : "",
      dailyRate: rialToTomanStr(eq.dailyRate),
      weeklyRate: rialToTomanStr(eq.weeklyRate),
      monthlyRate: rialToTomanStr(eq.monthlyRate),
      depositAmount: rialToTomanStr(eq.depositAmount),
      branchId: eq.branchId ?? "NONE",
      imageUrl: eq.imageUrl ?? "",
      condition: eq.condition ?? "NEW",
      description: eq.description ?? "",
    });
    setFormOpen(true);
  };

  /* ---- ثبت فرم ---- */
  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast({
        title: "اطلاعات ناقص است",
        description: "نام تجهیز الزامی است.",
        variant: "destructive",
      });
      return;
    }
    // FIX(v62 — «همه فیلدها اجباری بودن»): دسته‌بندی اختیاری شد — اگر انتخاب
    // نشود «سایر» ثبت می‌شود (دقیقاً مثل مسیر درون‌ریزی؛ ناسازگاری قبلی رفع شد)
    const categoryValue = form.category?.trim() || "سایر";
    try {
      setSubmitting(true);
      const payload = {
        name: form.name.trim(),
        category: categoryValue,
        serialNumber: form.serialNumber.trim() || null,
        brand: form.brand.trim() || null,
        model: form.model.trim() || null,
        purchasePrice: tomanToRial(form.purchasePrice),
        purchaseDate: form.purchaseDate || null,
        dailyRate: tomanToRial(form.dailyRate),
        weeklyRate: form.weeklyRate.trim()
          ? tomanToRial(form.weeklyRate)
          : null,
        monthlyRate: form.monthlyRate.trim()
          ? tomanToRial(form.monthlyRate)
          : null,
        depositAmount: tomanToRial(form.depositAmount),
        branchId: form.branchId === "NONE" ? null : form.branchId,
        imageUrl: form.imageUrl.trim() || null,
        condition: form.condition,
        description: form.description.trim() || null,
      };
      const res = await authFetch(
        editing ? `/api/rental/equipment/${editing.id}` : "/api/rental/equipment",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت تجهیز");
      }
      toast({
        title: editing ? "تجهیز به‌روزرسانی شد" : "تجهیز ثبت شد",
        description: editing
          ? `تغییرات ${payload.name} ذخیره شد.`
          : `کد تجهیز: ${json?.data?.code ?? "—"}`,
      });
      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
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

  /* ---- حذف نرم ---- */
  const handleDelete = async (eq: Equipment) => {
    if (
      !window.confirm(
        `حذف «${eq.name}» (${eq.code})؟ تجهیز از رده خارج و از لیست حذف می‌شود.`
      )
    ) {
      return;
    }
    try {
      setDeletingId(eq.id);
      const res = await authFetch(`/api/rental/equipment/${eq.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در حذف تجهیز");
      }
      toast({ title: "تجهیز حذف شد", description: eq.name });
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  /* ---- رندر: بارگذاری اولیه ---- */
  if (loading && items.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال بارگذاری تجهیزات…</span>
      </div>
    );
  }

  /* ---- رندر: خطا ---- */
  if (error && items.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">
            دریافت تجهیزات ناموفق بود
          </p>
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

  const stats = [
    {
      icon: Boxes,
      label: "کل تجهیزات",
      value: toPersianDigits(totalCount),
      sub: "ثبت‌شده در سیستم",
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: CheckCircle2,
      label: "آماده اجاره",
      value: toPersianDigits(availableCount),
      sub: "آزاد",
      accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    },
    {
      icon: Package,
      label: "در اجاره / رزرو",
      value: toPersianDigits(rentedCount),
      sub: "در دست مشتری",
      accent: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    },
    {
      icon: Wrench,
      label: "تعمیرات / آسیب",
      value: toPersianDigits(maintenanceCount),
      sub: "خارج از سرویس",
      accent: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    },
    {
      icon: Wallet,
      label: "ارزش سرمایه",
      value: formatToman(totalValue),
      sub: "قیمت خرید کل",
      accent: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">اجاره تجهیزات</p>
          <h2 className="text-xl font-bold text-foreground">مدیریت تجهیزات</h2>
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
          {/* Task 8-FIX: درون‌ریزی گروهی با نگاشت دستی ستون‌ها */}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-11"
            onClick={() => setImportOpen(true)}
            title="درون‌ریزی هوشمند — همهٔ فرمت‌های اکسل + نگاشت دستی ستون‌ها"
          >
            <Upload className="h-4 w-4" />
            درون‌ریزی اکسل
          </Button>
          <Button size="sm" className="gap-1.5 h-11" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            تجهیز جدید
          </Button>
        </div>
      </div>

      {/* بنر خطای غیرمرگبار */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <div className="flex items-center gap-2 text-xs text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>به‌روزرسانی لیست ناموفق بود: {error}</span>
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
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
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
                <p className="text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* فیلترها */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو بر اساس نام، کد، سریال یا برند…"
                className="ps-9 h-11"
                aria-label="جستجوی تجهیزات"
              />
            </div>
            <div className="grid grid-cols-2 md:flex gap-3 md:w-auto">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[150px] h-11" aria-label="فیلتر وضعیت">
                  <SelectValue placeholder="همه وضعیت‌ها" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
                  {Object.entries(EQUIPMENT_STATUS_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-[150px] h-11" aria-label="فیلتر دسته‌بندی">
                  <SelectValue placeholder="همه دسته‌ها" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">همه دسته‌ها</SelectItem>
                  {EQUIPMENT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* لیست: جدول در دسکتاپ */}
      <Card className="hidden md:block card-hover">
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-xl">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start">کد / تجهیز</TableHead>
                  <TableHead className="text-start">دسته‌بندی</TableHead>
                  <TableHead className="text-start">شعبه</TableHead>
                  <TableHead className="text-start">نرخ روزانه</TableHead>
                  <TableHead className="text-start">ودیعه</TableHead>
                  <TableHead className="text-start">وضعیت</TableHead>
                  <TableHead className="text-start w-[140px]">اقدامات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12">
                      <div className="flex flex-col items-center justify-center text-center">
                        <Boxes className="h-9 w-9 text-muted-foreground/50 mb-2" />
                        <p className="text-sm text-muted-foreground">
                          تجهیزی یافت نشد
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          اولین تجهیز خود را با دکمه «تجهیز جدید» ثبت کنید.
                        </p>
                        <Button
                          size="sm"
                          className="mt-3 gap-1.5"
                          onClick={() => setFormOpen(true)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          تجهیز جدید
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((eq) => (
                    <TableRow key={eq.id} className="hover:bg-muted/40">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {eq.imageUrl ? (
                            <EquipmentThumb
                              src={eq.imageUrl}
                              alt={eq.name}
                              className="h-9 w-9 rounded-lg object-cover border border-border/60 shrink-0"
                              iconClass="h-4 w-4"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
                              <Package className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{eq.name}</p>
                            <p className="text-[10px] text-muted-foreground tnum">
                              {eq.code}
                              {eq.serialNumber ? ` · سریال: ${eq.serialNumber}` : ""}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">
                          {eq.category}
                        </Badge>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {EQUIPMENT_CONDITION_LABEL[eq.condition] ?? eq.condition}
                        </p>
                      </TableCell>
                      <TableCell>
                        {eq.branch ? (
                          <span className="text-xs flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            {eq.branch.name}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        {formatToman(eq.dailyRate)}
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        {formatToman(eq.depositAmount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${EQUIPMENT_STATUS_BADGE[eq.status] ?? ""}`}
                        >
                          {EQUIPMENT_STATUS_LABEL[eq.status] ?? eq.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            aria-label={`نمایش QR ${eq.name}`}
                            onClick={() => setQrItem(eq)}
                          >
                            <QrCode className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            aria-label={`ویرایش ${eq.name}`}
                            onClick={() => openEdit(eq)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-destructive hover:bg-destructive/10"
                            aria-label={`حذف ${eq.name}`}
                            disabled={deletingId === eq.id}
                            onClick={() => handleDelete(eq)}
                          >
                            {deletingId === eq.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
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

      {/* لیست: کارت در موبایل */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {items.length === 0 ? (
          <Card>
            <CardContent className="py-10 flex flex-col items-center text-center">
              <Boxes className="h-9 w-9 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">تجهیزی یافت نشد</p>
            </CardContent>
          </Card>
        ) : (
          items.map((eq) => (
            <Card key={eq.id} className="card-hover">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  {eq.imageUrl ? (
                    <EquipmentThumb
                      src={eq.imageUrl}
                      alt={eq.name}
                      className="h-12 w-12 rounded-lg object-cover border border-border/60 shrink-0"
                      iconClass="h-5 w-5"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
                      <Package className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium truncate">{eq.name}</p>
                      <Badge
                        variant="secondary"
                        className={`text-[10px] ${EQUIPMENT_STATUS_BADGE[eq.status] ?? ""}`}
                      >
                        {EQUIPMENT_STATUS_LABEL[eq.status] ?? eq.status}
                      </Badge>
                    </div>
                    <p className="text-[10px] text-muted-foreground tnum mt-0.5">
                      {eq.code} · {eq.category}
                      {eq.branch ? ` · ${eq.branch.name}` : ""}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                      <span className="tnum">نرخ: {formatToman(eq.dailyRate)}</span>
                      <span className="tnum">ودیعه: {formatToman(eq.depositAmount)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/60">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-10 gap-1.5 flex-1"
                    onClick={() => setQrItem(eq)}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-10 gap-1.5 flex-1"
                    onClick={() => openEdit(eq)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    ویرایش
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-10 gap-1.5 flex-1 text-destructive hover:bg-destructive/10"
                    disabled={deletingId === eq.id}
                    onClick={() => handleDelete(eq)}
                  >
                    {deletingId === eq.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    حذف
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* دیالوگ: ایجاد/ویرایش تجهیز */}
      <Dialog open={formOpen} onOpenChange={(open) => {
        setFormOpen(open);
        if (!open) {
          setEditing(null);
          setForm(EMPTY_FORM);
        }
      }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? `ویرایش تجهیز — ${editing.code}` : "تجهیز جدید"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "اطلاعات تجهیز را به‌روزرسانی کنید."
                : "کد تجهیز به‌صورت خودکار (EQ-###) تولید می‌شود. مبالغ به تومان وارد می‌شوند."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eq-name">نام تجهیز *</Label>
                <Input
                  id="eq-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="مثلاً: ژنراتور ۵۰ کاوا"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                {/* FIX(v62): دسته‌بندی اختیاری — پیش‌فرض «سایر» */}
                <Label>دسته‌بندی — اختیاری</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                >
                  <SelectTrigger className="w-full h-11" aria-label="دسته‌بندی">
                    <SelectValue placeholder="انتخاب دسته (پیش‌فرض: سایر)" />
                  </SelectTrigger>
                  <SelectContent>
                    {EQUIPMENT_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eq-serial">شماره سریال</Label>
                <Input
                  id="eq-serial"
                  value={form.serialNumber}
                  onChange={(e) => setForm((f) => ({ ...f, serialNumber: e.target.value }))}
                  placeholder="SN-..."
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eq-brand">برند</Label>
                <Input
                  id="eq-brand"
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  placeholder="مثلاً: هیوندای"
                  className="h-11"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eq-model">مدل</Label>
                <Input
                  id="eq-model"
                  value={form.model}
                  onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                  placeholder="مثلاً: DHY6000X"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label>وضعیت ظاهری</Label>
                <Select
                  value={form.condition}
                  onValueChange={(v) => setForm((f) => ({ ...f, condition: v }))}
                >
                  <SelectTrigger className="w-full h-11" aria-label="وضعیت ظاهری">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(EQUIPMENT_CONDITION_LABEL).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eq-price">قیمت خرید (تومان)</Label>
                <Input
                  id="eq-price"
                  inputMode="numeric"
                  value={form.purchasePrice}
                  onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                  placeholder="مثلاً: 80000000"
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eq-pdate">تاریخ خرید</Label>
                <JalaliDatePicker
                  id="eq-pdate"
                  value={form.purchaseDate}
                  onChange={(d) => setForm((f) => ({ ...f, purchaseDate: d ?? "" }))}
                  placeholder="انتخاب تاریخ"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eq-daily">نرخ روزانه (تومان)</Label>
                <Input
                  id="eq-daily"
                  inputMode="numeric"
                  value={form.dailyRate}
                  onChange={(e) => setForm((f) => ({ ...f, dailyRate: e.target.value }))}
                  placeholder="مثلاً: 1500000"
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eq-weekly">نرخ هفتگی</Label>
                <Input
                  id="eq-weekly"
                  inputMode="numeric"
                  value={form.weeklyRate}
                  onChange={(e) => setForm((f) => ({ ...f, weeklyRate: e.target.value }))}
                  placeholder="اختیاری"
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eq-monthly">نرخ ماهانه</Label>
                <Input
                  id="eq-monthly"
                  inputMode="numeric"
                  value={form.monthlyRate}
                  onChange={(e) => setForm((f) => ({ ...f, monthlyRate: e.target.value }))}
                  placeholder="اختیاری"
                  className="h-11 tnum"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="eq-deposit">ودیعه (تومان)</Label>
                <Input
                  id="eq-deposit"
                  inputMode="numeric"
                  value={form.depositAmount}
                  onChange={(e) => setForm((f) => ({ ...f, depositAmount: e.target.value }))}
                  placeholder="مثلاً: 5000000"
                  className="h-11 tnum"
                />
              </div>
              <div className="space-y-1.5">
                <Label>شعبه</Label>
                <Select
                  value={form.branchId}
                  onValueChange={(v) => setForm((f) => ({ ...f, branchId: v }))}
                >
                  <SelectTrigger className="w-full h-11" aria-label="شعبه">
                    <SelectValue placeholder="بدون شعبه" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">بدون شعبه</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                        {b.code ? ` (${b.code})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eq-image">تصویر تجهیز</Label>
              {/* FIX(P0-v49): قبلاً فقط چسباندن URL بود — حالا آپلود مستقیم
                  (تبدیل خودکار AVIF) + انتخاب از مدیریت فایل‌ها + URL دستی */}
              <ImageUpload
                value={form.imageUrl || undefined}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                label="آپلود تصویر تجهیز (خودکار AVIF)"
                className="w-full"
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFilePickerOpen(true)}
                >
                  <Images className="h-4 w-4" aria-hidden />
                  انتخاب از مدیریت فایل‌ها
                </Button>
                {form.imageUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm((f) => ({ ...f, imageUrl: "" }))}
                  >
                    حذف تصویر
                  </Button>
                ) : null}
              </div>
              <Input
                id="eq-image"
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                placeholder="/uploads/… یا https://… (اختیاری)"
                className="h-9 text-[12px]"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eq-desc">توضیحات</Label>
              <Textarea
                id="eq-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="ویژگی‌ها، لوازم همراه، نکات نگهداری…"
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="h-11"
              onClick={() => {
                setFormOpen(false);
                setEditing(null);
                setForm(EMPTY_FORM);
              }}
              disabled={submitting}
            >
              انصراف
            </Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-1.5 h-11">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editing ? "ذخیره تغییرات" : "ثبت تجهیز"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FIX(P0-v49): مدیریت فایل‌ها — انتخاب تصویر از فایل‌های آپلودشدهٔ قبلی */}
      <FileManagerDialog
        open={filePickerOpen}
        onOpenChange={setFilePickerOpen}
        token={typeof window !== "undefined" ? localStorage.getItem("hoshhesab_user_token") || "" : ""}
        onSelect={(url) => {
          setForm((f) => ({ ...f, imageUrl: url }));
          setFilePickerOpen(false);
        }}
        title="انتخاب تصویر تجهیز"
        description="از تصاویر آپلودشدهٔ قبلی یکی را انتخاب کنید یا فایل جدید بفرستید — همه به AVIF تبدیل می‌شوند."
        currentUrl={form.imageUrl || null}
      />

      {/* Task 8-FIX: ویزارد درون‌ریزی تجهیزات — نگاشت دستی ستون‌ها + همهٔ فرمت‌های اکسل */}
      <ImportWizardDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        entity="equipment"
        lockEntity
        onImportFinished={refresh}
        title="درون‌ریزی تجهیزات اجاره"
        description="فایل اکسل/CSV تجهیزات را بارگذاری کنید، ستون‌ها را بررسی و در صورت نیاز دستی نگاشت کنید و سپس درون‌ریزی را اجرای کنید — ستون‌هایی که خودکار درست تشخیص داده نمی‌شوند را می‌توانید خودتان تعیین کنید."
      />

      {/* دیالوگ: نمایش QR */}
      <Dialog open={!!qrItem} onOpenChange={(open) => !open && setQrItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              برچسب QR تجهیز
            </DialogTitle>
            <DialogDescription>
              این کد را چاپ کنید و روی بدنهٔ تجهیز بچسبانید — با اسکن، شناسه تجهیز
              قابل ردیابی است.
            </DialogDescription>
          </DialogHeader>
          {qrItem && (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="rounded-xl border border-border/60 bg-white p-4">
                <QRCodeSVG
                  value={`RENTALOS|${qrItem.code}|${qrItem.name}|${qrItem.serialNumber ?? ""}`}
                  size={180}
                  level="M"
                  className="mx-auto block"
                />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold">{qrItem.name}</p>
                <p className="text-xs text-muted-foreground tnum mt-0.5">
                  {qrItem.code}
                  {qrItem.serialNumber ? ` · سریال ${qrItem.serialNumber}` : ""}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {qrItem.category} ·{" "}
                  {EQUIPMENT_STATUS_LABEL[qrItem.status] ?? qrItem.status}
                </p>
              </div>
              <Button
                variant="outline"
                className="gap-1.5 h-11"
                onClick={() => setQrItem(null)}
              >
                <X className="h-4 w-4" />
                بستن
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
