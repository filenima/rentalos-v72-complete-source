"use client";

import * as React from "react";
import {
  Building2,
  Plus,
  Loader2,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  Pencil,
  Trash2,
  MapPin,
  Phone,
  User,
  ArrowLeftRight,
  Boxes,
  Package,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { EQUIPMENT_STATUS_BADGE, EQUIPMENT_STATUS_LABEL } from "@/lib/rental-format";

/* ============ انواع ============ */
interface Branch {
  id: string;
  name: string;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
  managerName?: string | null;
  city?: string | null;
  isActive: boolean;
  equipmentCount?: number;
  createdAt: string;
}

interface EquipmentLite {
  id: string;
  code: string;
  name: string;
  status: string;
  branchId?: string | null;
  branch?: { id: string; name: string } | null;
}

interface BranchForm {
  name: string;
  code: string;
  city: string;
  managerName: string;
  phone: string;
  address: string;
  isActive: boolean;
}

const EMPTY_FORM: BranchForm = {
  name: "",
  code: "",
  city: "",
  managerName: "",
  phone: "",
  address: "",
  isActive: true,
};

/* ============ کامپوننت اصلی ============ */
export function RentalBranches() {
  const { toast } = useToast();

  const [branches, setBranches] = React.useState<Branch[]>([]);
  const [equipment, setEquipment] = React.useState<EquipmentLite[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  // دیالوگ فرم شعبه
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Branch | null>(null);
  const [form, setForm] = React.useState<BranchForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  // دیالوگ انتقال تجهیز
  const [transferOpen, setTransferOpen] = React.useState(false);
  const [transferEquipmentId, setTransferEquipmentId] = React.useState("");
  const [transferTargetId, setTransferTargetId] = React.useState("");
  const [transferring, setTransferring] = React.useState(false);

  const fetchAll = React.useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const [brRes, eqRes] = await Promise.all([
        authFetch("/api/rental/branches", { cache: "no-store" }),
        authFetch("/api/rental/equipment", { cache: "no-store" }),
      ]);

      if (!brRes.ok) {
        const j = await brRes.json().catch(() => ({}));
        throw new Error(j?.error || "خطا در دریافت شعب");
      }
      const brJson = await brRes.json().catch(() => ({}));
      const eqJson = await eqRes.json().catch(() => ({}));

      setBranches(Array.isArray(brJson?.data) ? brJson.data : []);
      setEquipment(Array.isArray(eqJson?.data) ? eqJson.data : []);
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

  /* ---- فرم شعبه ---- */
  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (b: Branch) => {
    setEditing(b);
    setForm({
      name: b.name,
      code: b.code ?? "",
      city: b.city ?? "",
      managerName: b.managerName ?? "",
      phone: b.phone ?? "",
      address: b.address ?? "",
      isActive: b.isActive,
    });
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast({
        title: "اطلاعات ناقص است",
        description: "نام شعبه الزامی است.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSubmitting(true);
      const res = await authFetch(
        editing ? `/api/rental/branches/${editing.id}` : "/api/rental/branches",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name.trim(),
            code: form.code.trim() || null,
            city: form.city.trim() || null,
            managerName: form.managerName.trim() || null,
            // FIX(H2): ارقام فارسی تلفن شعبه پیش از ذخیره نرمال می‌شوند
            phone: toEnglishDigits(form.phone).trim() || null,
            address: form.address.trim() || null,
            isActive: form.isActive,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت شعبه");
      }
      toast({
        title: editing ? "شعبه به‌روزرسانی شد" : "شعبه ایجاد شد",
        description: json?.data?.code ? `کد شعبه: ${json.data.code}` : form.name.trim(),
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

  /* ---- حذف شعبه ---- */
  const handleDelete = async (b: Branch) => {
    if (!window.confirm(`حذف شعبه «${b.name}»؟ این عمل قابل بازگشت نیست.`)) return;
    try {
      setDeletingId(b.id);
      const res = await authFetch(`/api/rental/branches/${b.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در حذف شعبه");
      }
      toast({ title: "شعبه حذف شد", description: b.name });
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

  /* ---- انتقال تجهیز ---- */
  const handleTransfer = async () => {
    if (!transferEquipmentId || !transferTargetId) {
      toast({
        title: "اطلاعات ناقص است",
        description: "تجهیز و شعبه هدف را انتخاب کنید.",
        variant: "destructive",
      });
      return;
    }
    const eq = equipment.find((e) => e.id === transferEquipmentId);
    if (eq?.branchId === transferTargetId) {
      toast({
        title: "تغییری لازم نیست",
        description: "تجهیز از قبل در همین شعبه است.",
      });
      return;
    }
    try {
      setTransferring(true);
      const res = await authFetch(`/api/rental/equipment/${transferEquipmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId: transferTargetId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در انتقال تجهیز");
      }
      toast({
        title: "تجهیز منتقل شد",
        description: `${eq?.name ?? ""} → ${
          branches.find((b) => b.id === transferTargetId)?.name ?? ""
        }`,
      });
      setTransferOpen(false);
      setTransferEquipmentId("");
      setTransferTargetId("");
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setTransferring(false);
    }
  };

  /* ---- رندر ---- */
  if (loading && branches.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال بارگذاری شعب…</span>
      </div>
    );
  }

  if (error && branches.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">دریافت شعب ناموفق بود</p>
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

  const activeCount = branches.filter((b) => b.isActive).length;
  const totalEquipment = equipment.length;
  const unassigned = equipment.filter((e) => !e.branchId).length;

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">اجاره تجهیزات</p>
          <h2 className="text-xl font-bold text-foreground">مدیریت شعب</h2>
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
            variant="outline"
            size="sm"
            className="gap-1.5 h-11"
            onClick={() => {
              setTransferEquipmentId("");
              setTransferTargetId("");
              setTransferOpen(true);
            }}
          >
            <ArrowLeftRight className="h-4 w-4" />
            انتقال تجهیز
          </Button>
          <Button size="sm" className="gap-1.5 h-11" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            شعبه جدید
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
        {[
          {
            icon: Building2,
            label: "کل شعب",
            value: toPersianDigits(branches.length),
            sub: `${toPersianDigits(activeCount)} فعال`,
            accent: "bg-primary/10 text-primary",
          },
          {
            icon: Boxes,
            label: "کل تجهیزات",
            value: toPersianDigits(totalEquipment),
            sub: "تخصیص‌یافته و آزاد",
            accent: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
          },
          {
            icon: Package,
            label: "بدون شعبه",
            value: toPersianDigits(unassigned),
            sub: "نیازمند تخصیص",
            accent: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
          },
          {
            icon: ArrowLeftRight,
            label: "آخرین انتقال",
            value: "—",
            sub: "با دکمه «انتقال تجهیز»",
            accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
          },
        ].map((s) => {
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
                <p className="text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* لیست شعب */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {branches.length === 0 ? (
          <Card className="md:col-span-2 xl:col-span-3">
            <CardContent className="py-12 flex flex-col items-center text-center">
              <Building2 className="h-9 w-9 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">شعبه‌ای ثبت نشده است</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                برای شرکت‌های چندشعبه‌ای، شعب انبار و دفاتر را تعریف کنید.
              </p>
              <Button
                size="sm"
                className="mt-3 gap-1.5"
                onClick={() => setFormOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                شعبه جدید
              </Button>
            </CardContent>
          </Card>
        ) : (
          branches.map((b) => (
            <Card key={b.id} className="card-hover">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium truncate">{b.name}</p>
                        <Badge
                          variant="secondary"
                          className={`text-[9px] ${
                            b.isActive
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                          }`}
                        >
                          {b.isActive ? "فعال" : "غیرفعال"}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground tnum mt-0.5">
                        {b.code ?? "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9"
                      aria-label={`ویرایش ${b.name}`}
                      onClick={() => openEdit(b)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive hover:bg-destructive/10"
                      aria-label={`حذف ${b.name}`}
                      disabled={deletingId === b.id || (b.equipmentCount ?? 0) > 0}
                      onClick={() => handleDelete(b)}
                      title={
                        (b.equipmentCount ?? 0) > 0
                          ? "ابتدا تجهیزات شعبه را منتقل کنید"
                          : "حذف شعبه"
                      }
                    >
                      {deletingId === b.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{b.city ?? "بدون شهر"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="h-3 w-3 shrink-0" />
                    <span>{b.managerName ?? "بدون مدیر"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground tnum">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span dir="ltr">{b.phone ? toPersianDigits(b.phone) : "—"}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/60">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Boxes className="h-3.5 w-3.5" />
                    {toPersianDigits(b.equipmentCount ?? 0)} تجهیز
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1 text-xs"
                    onClick={() => {
                      setTransferEquipmentId("");
                      setTransferTargetId(b.id);
                      setTransferOpen(true);
                    }}
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    انتقال به این شعبه
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* دیالوگ: فرم شعبه */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditing(null);
            setForm(EMPTY_FORM);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `ویرایش شعبه — ${editing.name}` : "شعبه جدید"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "اطلاعات شعبه را به‌روزرسانی کنید."
                : "کد شعبه در صورت خالی بودن به‌صورت خودکار (BR-##) تولید می‌شود."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="br-name">نام شعبه *</Label>
                <Input
                  id="br-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="مثلاً: انبار مرکزی"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="br-code">کد شعبه</Label>
                <Input
                  id="br-code"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="BR-01"
                  className="h-11 tnum"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="br-city">شهر</Label>
                <Input
                  id="br-city"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  placeholder="مثلاً: تهران"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="br-manager">مدیر شعبه</Label>
                <Input
                  id="br-manager"
                  value={form.managerName}
                  onChange={(e) => setForm((f) => ({ ...f, managerName: e.target.value }))}
                  placeholder="نام مدیر"
                  className="h-11"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="br-phone">تلفن</Label>
              <Input
                id="br-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="۰۲۱…"
                className="h-11 tnum"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="br-address">آدرس</Label>
              <Input
                id="br-address"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="آدرس کامل شعبه/انبار"
                className="h-11"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3">
              <div>
                <Label htmlFor="br-active" className="text-xs cursor-pointer">
                  شعبه فعال
                </Label>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  شعب غیرفعال در انتخاب‌ها نمایش داده نمی‌شوند
                </p>
              </div>
              <Switch
                id="br-active"
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                aria-label="وضعیت فعال شعبه"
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
                <Building2 className="h-4 w-4" />
              )}
              {editing ? "ذخیره تغییرات" : "ثبت شعبه"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* دیالوگ: انتقال تجهیز بین شعب */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4" />
              انتقال تجهیز بین شعب
            </DialogTitle>
            <DialogDescription>
              تجهیز انتخابی به شعبه هدف منتقل می‌شود — شعبه فعلی و شعبه مقصد هر دو به‌روز
              می‌شوند.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>تجهیز *</Label>
              <Select
                value={transferEquipmentId || undefined}
                onValueChange={setTransferEquipmentId}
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
                    equipment.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.name} — {eq.code}
                        {eq.branch ? ` (${eq.branch.name})` : " (بدون شعبه)"}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {transferEquipmentId && (() => {
              const eq = equipment.find((e) => e.id === transferEquipmentId);
              if (!eq) return null;
              return (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs flex items-center justify-between">
                  <span className="text-muted-foreground">وضعیت فعلی</span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="secondary"
                      className={`text-[10px] ${EQUIPMENT_STATUS_BADGE[eq.status] ?? ""}`}
                    >
                      {EQUIPMENT_STATUS_LABEL[eq.status] ?? eq.status}
                    </Badge>
                    <span className="text-[11px]">{eq.branch?.name ?? "بدون شعبه"}</span>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-1.5">
              <Label>شعبه هدف *</Label>
              <Select value={transferTargetId || undefined} onValueChange={setTransferTargetId}>
                <SelectTrigger className="w-full h-11" aria-label="انتخاب شعبه هدف">
                  <SelectValue placeholder="انتخاب شعبه…" />
                </SelectTrigger>
                <SelectContent>
                  {branches
                    .filter((b) => b.isActive)
                    .map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name} — {b.code ?? "—"}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setTransferOpen(false)} disabled={transferring}>
              انصراف
            </Button>
            <Button onClick={handleTransfer} disabled={transferring} className="gap-1.5 h-11">
              {transferring ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowLeftRight className="h-4 w-4" />
              )}
              انتقال
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
