"use client";

import * as React from "react";
import { convertHeicIfNeeded } from "@/lib/heic-convert";
import {
  Truck,
  Plus,
  Loader2,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  Package,
  User,
  Gauge,
  Camera,
  ArrowLeft,
  Wrench,
  X,
  ShieldAlert,
  ClipboardList,
  Upload,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toEnglishDigits } from "@/lib/persian";
import { authFetch } from "@/lib/auth-fetch";
import {
  DELIVERY_TYPE_BADGE,
  DELIVERY_TYPE_LABEL,
  RESERVATION_STATUS_LABEL,
  jalaliShort,
} from "@/lib/rental-format";

/* ============ انواع ============ */
interface DeliveryReservation {
  id: string;
  code: string;
  customerName: string;
  customerPhone?: string | null;
  status: string;
  startDate: string;
  endDate: string;
  equipment?: { id: string; code: string; name: string; category: string } | null;
}

interface DeliveryRecord {
  id: string;
  reservationId: string;
  equipmentId: string;
  type: string;
  photos?: string | null;
  conditionBefore?: string | null;
  conditionAfter?: string | null;
  damageReported: boolean;
  damageNotes?: string | null;
  operatorName?: string | null;
  odometerOrHours?: string | null;
  recordedAt: string;
  createdAt: string;
  reservation?: DeliveryReservation | null;
  equipment?: { id: string; code: string; name: string; category: string } | null;
}

/** FIX(H2): عکس سند با جایگزین در صورت خطا — آیکون «شکستهٔ» مرورگر هرگز خام نمایش داده نمی‌شود */
function DeliveryPhoto({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = React.useState(false);
  // اگر URL عوض شد، تلاش مجدد برای نمایش
  React.useEffect(() => setFailed(false), [src]);
  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        title="عکس در دسترس نیست"
        className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-border/60 bg-muted text-muted-foreground shrink-0"
      >
        <Camera className="h-4 w-4" />
        <span className="text-[8px] leading-none">در دسترس نیست</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="h-14 w-14 rounded-lg object-cover border border-border/60 shrink-0"
      onError={() => setFailed(true)}
    />
  );
}

/* ============ کامپوننت اصلی ============ */
export function RentalDelivery() {
  const { toast } = useToast();

  const [records, setRecords] = React.useState<DeliveryRecord[]>([]);
  const [reservations, setReservations] = React.useState<DeliveryReservation[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  const [typeFilter, setTypeFilter] = React.useState("ALL");

  // دیالوگ ثبت سند
  const [createOpen, setCreateOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [form, setForm] = React.useState({
    type: "DELIVERY" as "DELIVERY" | "RETURN",
    reservationId: "",
    conditionNotes: "",
    damageReported: false,
    damageNotes: "",
    operatorName: "",
    odometerOrHours: "",
    photos: [""] as string[],
  });

  // پیشنهاد ثبت تعمیر بعد از خسارت
  const [repairTarget, setRepairTarget] = React.useState<DeliveryRecord | null>(null);
  const [repairSubmitting, setRepairSubmitting] = React.useState(false);

  // FIX(H2): آپلود عکس سند (به‌جای صرفاً URL دستی) — همان الگوی image-upload.tsx
  const photoInputRef = React.useRef<HTMLInputElement>(null);
  const [photoUploading, setPhotoUploading] = React.useState(false);

  const fetchAll = React.useCallback(
    async (silent = false) => {
      try {
        if (silent) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const [dlRes, resRes] = await Promise.all([
          authFetch(
            `/api/rental/deliveries${typeFilter !== "ALL" ? `?type=${typeFilter}` : ""}`,
            { cache: "no-store" }
          ),
          authFetch("/api/rental/reservations", { cache: "no-store" }),
        ]);

        if (!dlRes.ok) {
          const j = await dlRes.json().catch(() => ({}));
          throw new Error(j?.error || "خطا در دریافت سوابق تحویل");
        }
        const dlJson = await dlRes.json().catch(() => ({}));
        const resJson = await resRes.json().catch(() => ({}));

        setRecords(Array.isArray(dlJson?.data) ? dlJson.data : []);
        setReservations(Array.isArray(resJson?.data) ? resJson.data : []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [typeFilter]
  );

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll, refreshKey]);

  // رزروهای قابل انتخاب بر اساس نوع سند
  const eligibleReservations = React.useMemo(() => {
    if (form.type === "DELIVERY") {
      return reservations.filter((r) => r.status === "ACTIVE");
    }
    return reservations.filter((r) => ["ACTIVE", "OVERDUE"].includes(r.status));
  }, [reservations, form.type]);

  /* ---- ثبت سند ---- */
  const handleSubmit = async () => {
    if (!form.reservationId) {
      toast({
        title: "اطلاعات ناقص است",
        description: "انتخاب رزرو الزامی است.",
        variant: "destructive",
      });
      return;
    }
    if (form.damageReported && !form.damageNotes.trim()) {
      toast({
        title: "اطلاعات ناقص است",
        description: "شرح خسارت را وارد کنید.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSubmitting(true);
      const res = await authFetch("/api/rental/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId: form.reservationId,
          type: form.type,
          conditionNotes: form.conditionNotes.trim() || null,
          damageReported: form.damageReported,
          damageNotes: form.damageReported ? form.damageNotes.trim() : null,
          operatorName: form.operatorName.trim() || null,
          // FIX(H2): ارقام فارسی کارکرد/کیلومتر قبل از ارسال نرمال می‌شوند — قبلاً
          // «۱۲۵۰» با ارقام فارسی خام در DB ذخیره می‌شد
          odometerOrHours: toEnglishDigits(form.odometerOrHours).trim() || null,
          photos: form.photos.map((p) => p.trim()).filter(Boolean),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت سند");
      }
      toast({
        title: form.type === "DELIVERY" ? "سند تحویل ثبت شد" : "سند بازگشت ثبت شد",
        description: json?.message ?? "",
      });
      const created = json?.data as DeliveryRecord | undefined;
      setCreateOpen(false);
      setForm({
        type: "DELIVERY",
        reservationId: "",
        conditionNotes: "",
        damageReported: false,
        damageNotes: "",
        operatorName: "",
        odometerOrHours: "",
        photos: [""],
      });
      refresh();
      // اگر بازگشت با خسارت بود → پیشنهاد ثبت تعمیر
      if (created && form.damageReported && form.type === "RETURN") {
        setRepairTarget(created);
      }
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

  /* ---- ایجاد تعمیر پیش‌پرشده از روی خسارت ---- */
  const handleCreateRepair = async () => {
    if (!repairTarget) return;
    try {
      setRepairSubmitting(true);
      const res = await authFetch("/api/rental/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          equipmentId: repairTarget.equipmentId,
          type: "DAMAGE_FIX",
          title: `رفع خسارت بازگشت — ${repairTarget.reservation?.code ?? ""}`,
          description:
            repairTarget.damageNotes ??
            "خسارت گزارش‌شده هنگام بازگشت تجهیز از اجاره",
          startDate: repairTarget.recordedAt,
          vendorName: null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت تعمیر");
      }
      toast({
        title: "سابقه تعمیر ایجاد شد",
        description: "در ماژول «تعمیرات و سرویس» پیگیری کنید.",
      });
      setRepairTarget(null);
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setRepairSubmitting(false);
    }
  };

  /* ---- FIX(H2): آپلود عکس سند از طریق /api/files/upload ---- */
  const uploadPhoto = async (originalFile: File) => {
    // FIX(v62 — عکس آیفون): HEIC قبل از اعتبارسنجی به JPEG تبدیل می‌شود
    let file = originalFile;
    try {
      file = await convertHeicIfNeeded(originalFile);
    } catch {
      /* فایل اصلی ادامه می‌دهد */
    }
    if (!file.type.startsWith("image/") && file.type !== "") {
      toast({
        title: "فایل نامعتبر",
        description: "فقط فایل تصویری مجاز است.",
        variant: "destructive",
      });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "حجم فایل زیاد است",
        description: "حجم عکس نباید بیش از ۱۰ مگابایت باشد.",
        variant: "destructive",
      });
      return;
    }
    try {
      setPhotoUploading(true);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("hoshhesab_user_token") ||
            localStorage.getItem("hoshhesab_admin_token")
          : null;
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/files/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      const json = await res.json().catch(() => null);
      const url = json?.data?.url ?? json?.url;
      if (!res.ok || !json?.success || !url) {
        throw new Error(json?.error || "خطا در آپلود عکس");
      }
      // اولین خانهٔ خالی پر می‌شود؛ وگرنه ردیف جدید
      setForm((f) => {
        const photos = [...f.photos];
        const emptyIdx = photos.findIndex((p) => !p.trim());
        if (emptyIdx >= 0) photos[emptyIdx] = url;
        else photos.push(url);
        return { ...f, photos };
      });
      toast({ title: "عکس آپلود شد", description: "آدرس عکس به سند اضافه شد." });
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setPhotoUploading(false);
    }
  };

  /* ---- رندر ---- */
  if (loading && records.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال بارگذاری سوابق تحویل…</span>
      </div>
    );
  }

  if (error && records.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">دریافت سوابق ناموفق بود</p>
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

  const deliveryCount = records.filter((r) => r.type === "DELIVERY").length;
  const returnCount = records.filter((r) => r.type === "RETURN").length;
  const damageCount = records.filter((r) => r.damageReported).length;

  const stats = [
    {
      icon: Truck,
      label: "تحویل به مشتری",
      value: toPersianDigits(deliveryCount),
      accent: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    },
    {
      icon: ArrowLeft,
      label: "بازگشت از مشتری",
      value: toPersianDigits(returnCount),
      accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    },
    {
      icon: ShieldAlert,
      label: "خسارت گزارش‌شده",
      value: toPersianDigits(damageCount),
      accent: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    },
  ];

  /* ---- گروه‌بندی بر اساس رزرو برای تایم‌لاین وضعیت ---- */
  const photosOf = (r: DeliveryRecord): string[] => {
    if (!r.photos) return [];
    try {
      const parsed = JSON.parse(r.photos);
      return Array.isArray(parsed) ? parsed.filter((p) => typeof p === "string") : [];
    } catch {
      return [];
    }
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">اجاره تجهیزات</p>
          <h2 className="text-xl font-bold text-foreground">تحویل و بازگشت</h2>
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
                type: "DELIVERY",
                reservationId: "",
                conditionNotes: "",
                damageReported: false,
                damageNotes: "",
                operatorName: "",
                odometerOrHours: "",
                photos: [""],
              });
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            سند جدید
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
      <div className="grid grid-cols-3 gap-3">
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

      {/* فیلتر نوع */}
      <div className="flex items-center gap-2">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px] h-11" aria-label="فیلتر نوع سند">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همه اسناد</SelectItem>
            <SelectItem value="DELIVERY">تحویل به مشتری</SelectItem>
            <SelectItem value="RETURN">بازگشت از مشتری</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* لیست اسناد */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {records.length === 0 ? (
          <Card className="lg:col-span-2">
            <CardContent className="py-12 flex flex-col items-center text-center">
              <ClipboardList className="h-9 w-9 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">سند تحویل/بازگشتی ثبت نشده است</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                برای رزروهای فعال سند تحویل و بازگشت ثبت کنید.
              </p>
              <Button
                size="sm"
                className="mt-3 gap-1.5"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                ثبت سند تحویل
              </Button>
            </CardContent>
          </Card>
        ) : (
          records.map((r) => {
            const photos = photosOf(r);
            return (
              <Card key={r.id} className="card-hover">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${
                          r.type === "DELIVERY"
                            ? "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                        }`}
                      >
                        {r.type === "DELIVERY" ? (
                          <Truck className="h-4 w-4" />
                        ) : (
                          <ArrowLeft className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {r.equipment?.name ?? "—"}
                        </p>
                        <p className="text-[10px] text-muted-foreground tnum">
                          {r.reservation?.code ?? ""} · {r.reservation?.customerName ?? ""} ·{" "}
                          {jalaliShort(r.recordedAt)}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] shrink-0 ${DELIVERY_TYPE_BADGE[r.type] ?? ""}`}
                    >
                      {DELIVERY_TYPE_LABEL[r.type] ?? r.type}
                    </Badge>
                  </div>

                  {/* تایم‌لاین وضعیت تجهیز: قبل → بعد */}
                  <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                    <p className="text-[10px] text-muted-foreground mb-1.5 flex items-center gap-1">
                      <Package className="h-3 w-3" />
                      وضعیت تجهیز (قبل ← بعد)
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-1 rounded-md bg-background border border-border/60">
                        {r.conditionBefore ?? "—"}
                      </span>
                      <ArrowLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span
                        className={`px-2 py-1 rounded-md border ${
                          r.conditionAfter
                            ? "bg-background border-border/60"
                            : "text-muted-foreground border-dashed"
                        }`}
                      >
                        {r.conditionAfter ?? "در انتظار بازگشت"}
                      </span>
                    </div>
                  </div>

                  {/* جزئیات */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[11px] text-muted-foreground">
                    {r.operatorName && (
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        اپراتور: {r.operatorName}
                      </span>
                    )}
                    {r.odometerOrHours && (
                      <span className="flex items-center gap-1 tnum">
                        <Gauge className="h-3 w-3" />
                        کارکرد: {toPersianDigits(r.odometerOrHours)}
                      </span>
                    )}
                    {photos.length > 0 && (
                      <span className="flex items-center gap-1">
                        <Camera className="h-3 w-3" />
                        {toPersianDigits(photos.length)} عکس
                      </span>
                    )}
                  </div>

                  {/* خسارت */}
                  {r.damageReported && (
                    <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                      <p className="text-[11px] font-medium text-destructive flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        خسارت گزارش‌شده
                      </p>
                      <p className="text-[11px] text-destructive/80 mt-1 leading-relaxed">
                        {r.damageNotes ?? "—"}
                      </p>
                      {r.type === "RETURN" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 gap-1.5 mt-2 text-destructive hover:bg-destructive/10"
                          onClick={() => setRepairTarget(r)}
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          ثبت درخواست تعمیر
                        </Button>
                      )}
                    </div>
                  )}

                  {/* عکس‌ها */}
                  {photos.length > 0 && (
                    <div className="flex items-center gap-2 mt-3 overflow-x-auto">
                      {photos.map((p, i) => (
                        <DeliveryPhoto
                          key={i}
                          src={p}
                          alt={`عکس ${toPersianDigits(i + 1)} — ${r.equipment?.name ?? ""}`}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* دیالوگ: سند جدید */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          // FIX(H2): ریست فرم هنگام بستن — عدم نشت دادهٔ فرم به بازشدن بعدی
          setCreateOpen(open);
          if (!open) {
            setForm({
              type: "DELIVERY",
              reservationId: "",
              conditionNotes: "",
              damageReported: false,
              damageNotes: "",
              operatorName: "",
              odometerOrHours: "",
              photos: [""],
            });
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>سند تحویل / بازگشت</DialogTitle>
            <DialogDescription>
              وضعیت تجهیز هنگام خروج و برگشت را مستند کنید — شرط قبل/بعد ثبت می‌شود.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>نوع سند *</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, type: v as "DELIVERY" | "RETURN", reservationId: "" }))
                  }
                >
                  <SelectTrigger className="w-full h-11" aria-label="نوع سند">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DELIVERY">تحویل به مشتری</SelectItem>
                    <SelectItem value="RETURN">بازگشت از مشتری</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>رزرو *</Label>
                <Select
                  value={form.reservationId || undefined}
                  onValueChange={(v) => setForm((f) => ({ ...f, reservationId: v }))}
                >
                  <SelectTrigger className="w-full h-11" aria-label="انتخاب رزرو">
                    <SelectValue
                      placeholder={
                        form.type === "DELIVERY" ? "رزروهای در حال اجاره…" : "رزروهای فعال/معوق…"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleReservations.length === 0 ? (
                      <div className="px-3 py-4 text-xs text-muted-foreground text-center">
                        رزرو مناسبی وجود ندارد
                      </div>
                    ) : (
                      eligibleReservations.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.code} — {r.customerName} · {r.equipment?.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.reservationId && (() => {
              const r = eligibleReservations.find((x) => x.id === form.reservationId);
              if (!r) return null;
              return (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">وضعیت رزرو</span>
                    <span>{RESERVATION_STATUS_LABEL[r.status] ?? r.status}</span>
                  </div>
                  <div className="flex justify-between tnum">
                    <span className="text-muted-foreground">بازه</span>
                    <span>
                      {jalaliShort(r.startDate)} تا {jalaliShort(r.endDate)}
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-1.5">
              <Label htmlFor="dl-cond">
                شرح وضعیت {form.type === "DELIVERY" ? "هنگام تحویل" : "هنگام بازگشت"}
              </Label>
              <Textarea
                id="dl-cond"
                value={form.conditionNotes}
                onChange={(e) => setForm((f) => ({ ...f, conditionNotes: e.target.value }))}
                placeholder="مثلاً: سالم و کامل همراه کابل و باتری"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dl-op">اپراتور</Label>
                <Input
                  id="dl-op"
                  value={form.operatorName}
                  onChange={(e) => setForm((f) => ({ ...f, operatorName: e.target.value }))}
                  placeholder="نام تحویل‌گیرنده/دهنده"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dl-odo">ساعت کارکرد / کیلومتر</Label>
                <Input
                  id="dl-odo"
                  value={form.odometerOrHours}
                  onChange={(e) => setForm((f) => ({ ...f, odometerOrHours: e.target.value }))}
                  placeholder="مثلاً: 1250"
                  className="h-11 tnum"
                />
              </div>
            </div>

            {/* عکس‌ها */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5" />
                عکس‌ها (آدرس URL یا آپلود)
              </Label>
              {form.photos.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={p}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        photos: f.photos.map((x, idx) => (idx === i ? e.target.value : x)),
                      }))
                    }
                    placeholder="https://…"
                    className="h-11"
                    dir="ltr"
                  />
                  {form.photos.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 shrink-0 text-muted-foreground"
                      aria-label="حذف عکس"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          photos: f.photos.filter((_, idx) => idx !== i),
                        }))
                      }
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 text-xs"
                  onClick={() => setForm((f) => ({ ...f, photos: [...f.photos, ""] }))}
                >
                  <Plus className="h-3 w-3" />
                  افزودن عکس
                </Button>
                {/* FIX(H2): دوربین قبلاً بی‌عمل بود — حالا به ورودی فایل مخفی و /api/files/upload وصل شده */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 text-xs"
                  disabled={photoUploading}
                  onClick={() => photoInputRef.current?.click()}
                >
                  {photoUploading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  آپلود عکس
                </Button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadPhoto(f);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>

            {/* خسارت */}
            <div className="rounded-lg border border-border/60 p-3 space-y-2">
              <div className="flex items-center space-x-2 space-x-reverse">
                <Checkbox
                  id="dl-damage"
                  checked={form.damageReported}
                  onCheckedChange={(v) =>
                    setForm((f) => ({ ...f, damageReported: Boolean(v) }))
                  }
                  aria-label="گزارش خسارت"
                />
                <Label htmlFor="dl-damage" className="text-xs cursor-pointer">
                  خسارت گزارش می‌شود
                </Label>
              </div>
              {form.damageReported && (
                <div className="space-y-1.5">
                  <Label htmlFor="dl-dnotes">شرح خسارت</Label>
                  <Textarea
                    id="dl-dnotes"
                    value={form.damageNotes}
                    onChange={(e) => setForm((f) => ({ ...f, damageNotes: e.target.value }))}
                    placeholder="مثلاً: شکستن قاب کنترل و خط روی بدنه"
                    rows={2}
                  />
                </div>
              )}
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
                <Truck className="h-4 w-4" />
              )}
              ثبت سند
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* دیالوگ: پیشنهاد ثبت تعمیر */}
      <Dialog
        open={!!repairTarget}
        onOpenChange={(open) => !open && setRepairTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-destructive" />
              ثبت درخواست تعمیر؟
            </DialogTitle>
            <DialogDescription>
              در این سند بازگشت، خسارت گزارش شده است. یک سابقه تعمیر از نوع «رفع خسارت» با
              اطلاعات زیر ایجاد می‌شود:
            </DialogDescription>
          </DialogHeader>
          {repairTarget && (
            <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">تجهیز</span>
                <span className="font-medium">{repairTarget.equipment?.name ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">نوع</span>
                <span>رفع خسارت (DAMAGE_FIX)</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed pt-1 border-t border-border/60 mt-1">
                {repairTarget.damageNotes ?? "خسارت گزارش‌شده هنگام بازگشت"}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setRepairTarget(null)} disabled={repairSubmitting}>
              بعداً
            </Button>
            <Button
              onClick={handleCreateRepair}
              disabled={repairSubmitting}
              className="gap-1.5 h-11"
            >
              {repairSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wrench className="h-4 w-4" />
              )}
              ثبت تعمیر
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
