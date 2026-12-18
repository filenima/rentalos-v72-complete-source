"use client";

import * as React from "react";
import {
  Star,
  RefreshCw,
  Check,
  X,
  Trash2,
  Sparkles,
  Loader2,
  Search,
  MessageSquareQuote,
  CheckCheck,
  ListChecks,
  Eye,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { toPersianDigits, toJalali } from "@/lib/persian";

/* ============================================================
 * ReviewsTab — مدیریت نظرات سایت (v53 → ADMIN-UPGRADE 100x)
 * ============================================================
 * نظرات ثبت‌شده از فرم لندینگ → GET /api/superadmin/reviews
 * گردش کار: PENDING → APPROVED (نمایش در سایت) / REJECTED
 * + featured (نمایش اول کاروسل) + حذف + ویرایش سریع
 *
 * ارتقای 100x:
 *  • انتخاب گروهی + اقدام دسته‌ای (تأیید/رد همهٔ انتخاب‌شده‌ها)
 *    — با همان PATCH تک‌آیتمی موجود، بدون endpoint جدید
 *  • کشوی جزئیات نظر (Sheet) با متن کامل + همهٔ اقدامات
 *  • توزیع امتیازها (واقعی — از همان دادهٔ بارگذاری‌شده)
 *  • اسکلتون بارگذاری به‌جای اسپینر + ردیف‌های memo شده
 * ============================================================ */

interface Review {
  id: string;
  name: string;
  role: string | null;
  org: string | null;
  content: string;
  rating: number;
  status: string;
  featured: boolean;
  createdAt: string;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "در انتظار تأیید", cls: "bg-amber-500/15 text-amber-600" },
  APPROVED: { label: "تأییدشده", cls: "bg-emerald-500/15 text-emerald-600" },
  REJECTED: { label: "ردشده", cls: "bg-rose-500/15 text-rose-600" },
};

function timeAgoFa(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "همین حالا";
  if (m < 60) return `${toPersianDigits(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${toPersianDigits(h)} ساعت پیش`;
  return `${toPersianDigits(Math.floor(h / 24))} روز پیش`;
}

/** تاریخ کامل شمسی برای کشوی جزئیات */
function fullJalaliFa(iso: string): string {
  try {
    return toJalali(new Date(iso));
  } catch {
    return iso;
  }
}

export function ReviewsTab({ token }: { token: string }) {
  const { toast } = useToast();
  const [reviews, setReviews] = React.useState<Review[]>([]);
  const [stats, setStats] = React.useState<{ counts: Record<string, number>; avgRating: number; approvedCount: number } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [q, setQ] = React.useState("");
  // ADMIN-UPGRADE(100x) — انتخاب گروهی + کشوی جزئیات
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [detailId, setDetailId] = React.useState<string | null>(null);
  // v5-b: ایجاد نظر جدید توسط ادمین
  const [createOpen, setCreateOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newRole, setNewRole] = React.useState("");
  const [newOrg, setNewOrg] = React.useState("");
  const [newRating, setNewRating] = React.useState(5);
  const [newFeatured, setNewFeatured] = React.useState(false);
  const [newContent, setNewContent] = React.useState("");

  // v5-b: ثبت نظر ادمین‌ساخته (پیش‌فرض APPROVED — نمایش فوری در کاروسل لندینگ)
  const submitCreate = async () => {
    if (newName.trim().length < 2) {
      toast({ title: "نام نمایشی الزامی است", variant: "destructive" });
      return;
    }
    if (newContent.trim().length < 10) {
      toast({ title: "متن نظر کوتاه است", description: "حداقل ۱۰ حرف وارد کنید.", variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/superadmin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newName.trim(),
          role: newRole.trim() || null,
          org: newOrg.trim() || null,
          rating: newRating,
          featured: newFeatured,
          content: newContent.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) throw new Error(data.error || "خطا در ثبت نظر");
      toast({ title: "نظر ایجاد شد", description: "نظر جدید در کاروسل نظرات صفحهٔ اصلی نمایش داده می‌شود." });
      setCreateOpen(false);
      setNewName(""); setNewRole(""); setNewOrg(""); setNewRating(5); setNewFeatured(false); setNewContent("");
      void load();
    } catch (e) {
      toast({ title: "خطا", description: e instanceof Error ? e.message : "ثبت نظر ناموفق بود", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/superadmin/reviews", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        reviews?: Review[];
        stats?: { counts: Record<string, number>; avgRating: number; approvedCount: number };
        error?: string;
      };
      if (!res.ok || !data.success) throw new Error(data.error || "خطا در دریافت نظرات");
      setReviews(data.reviews ?? []);
      setStats(data.stats ?? null);
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "دریافت نظرات ناموفق بود",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const act = React.useCallback(
    async (id: string, action: string) => {
      setBusyId(id);
      try {
        const res = await fetch("/api/superadmin/reviews", {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ id, action }),
        });
        const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
        if (!res.ok || !data.success) throw new Error(data.error || "عملیات ناموفق بود");
        toast({ title: "انجام شد", description: "وضعیت نظر به‌روزرسانی شد." });
        await load();
      } catch (e) {
        toast({
          title: "خطا",
          description: e instanceof Error ? e.message : "عملیات ناموفق بود",
          variant: "destructive",
        });
      } finally {
        setBusyId(null);
      }
    },
    [token, toast, load]
  );

  // ADMIN-UPGRADE(100x) — اقدام دسته‌ای روی انتخاب‌شده‌ها (همان PATCH تک‌آیتمی، حلقه‌ای)
  const bulkAct = React.useCallback(
    async (action: "approve" | "reject") => {
      if (selected.size === 0) return;
      setBulkBusy(true);
      let done = 0;
      let failed = 0;
      for (const id of selected) {
        try {
          const res = await fetch("/api/superadmin/reviews", {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify({ id, action }),
          });
          const data = (await res.json().catch(() => ({}))) as { success?: boolean };
          if (res.ok && data.success) done += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      }
      setBulkBusy(false);
      setSelected(new Set());
      toast({
        title: action === "approve" ? "تأیید گروهی انجام شد" : "رد گروهی انجام شد",
        description: `${toPersianDigits(done)} نظر ${action === "approve" ? "تأیید" : "رد"} شد${
          failed > 0 ? ` — ${toPersianDigits(failed)} مورد ناموفق بود` : ""
        }`,
        variant: failed > 0 ? "destructive" : "default",
      });
      await load();
    },
    [selected, token, toast, load]
  );

  const filtered = React.useMemo(
    () =>
      reviews.filter((r) => {
        if (filter !== "ALL" && r.status !== filter) return false;
        if (!q.trim()) return true;
        const needle = q.trim();
        return r.name.includes(needle) || r.content.includes(needle) || (r.org ?? "").includes(needle);
      }),
    [reviews, filter, q]
  );

  const pendingCount = React.useMemo(() => reviews.filter((r) => r.status === "PENDING").length, [reviews]);

  // انتخاب گروهی — فقط آیتم‌های قابل‌دیدن؛ همه/هیچ‌کدام روی همان فهرست فیلترشده
  const selectableIds = React.useMemo(() => filtered.map((r) => r.id), [filtered]);
  const allVisibleSelected = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id));
  const toggleSelectAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) selectableIds.forEach((id) => next.delete(id));
      else selectableIds.forEach((id) => next.add(id));
      return next;
    });
  };
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // توزیع امتیازها — واقعی از همان رکوردهای بارگذاری‌شده
  const ratingDist = React.useMemo(() => {
    const dist = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));
    const max = Math.max(1, ...dist.map((d) => d.count));
    return { dist, max };
  }, [reviews]);

  // ردیف انتخاب‌شده برای کشوی جزئیات
  const detailReview = React.useMemo(
    () => reviews.find((r) => r.id === detailId) ?? null,
    [reviews, detailId]
  );

  return (
    <div className="space-y-5">
      {/* آمار */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
              <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-black tnum">{toPersianDigits(pendingCount)}</p>
              <p className="text-[11px] text-muted-foreground">در انتظار تأیید</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600">
              <Check className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-black tnum">{toPersianDigits(stats?.approvedCount ?? 0)}</p>
              <p className="text-[11px] text-muted-foreground">نمایش‌داده‌شده در سایت</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600">
              <Star className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-black tnum" dir="ltr">{toPersianDigits(String(stats?.avgRating ?? "۵"))}</p>
              <p className="text-[11px] text-muted-foreground">میانگین امتیاز</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-black tnum">{toPersianDigits(reviews.filter((r) => r.featured).length)}</p>
              <p className="text-[11px] text-muted-foreground">نظر شاخص</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* نوار ابزار */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-[14px] font-extrabold">مدیریت نظرات سایت</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="h-9">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              <span className="ms-1.5 hidden sm:inline">به‌روزرسانی</span>
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)} className="h-9">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="ms-1.5 hidden sm:inline">افزودن نظر</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[12px] font-bold transition",
                  filter === f
                    ? "bg-teal-600 text-white"
                    : "bg-muted text-muted-foreground hover:bg-muted/70"
                )}
              >
                {f === "ALL"
                  ? `همه (${toPersianDigits(reviews.length)})`
                  : `${STATUS_META[f].label} (${toPersianDigits(stats?.counts?.[f] ?? reviews.filter((r) => r.status === f).length)})`}
              </button>
            ))}
            <div className="relative ms-auto w-full sm:w-64">
              <Search className="absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجو در نظرات…"
                className="h-9 ps-9 text-[12.5px]"
              />
            </div>
          </div>

          {/* توزیع امتیازها — واقعی از دادهٔ بارگذاری‌شده */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
            <span className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              توزیع امتیازها:
            </span>
            {ratingDist.dist.map((d) => (
              <span key={d.star} className="flex items-center gap-1" title={`${toPersianDigits(d.count)} نظر ${toPersianDigits(d.star)} ستاره`}>
                <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  {toPersianDigits(d.star)}
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                </span>
                <span className="relative h-1.5 w-14 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span
                    className="absolute inset-y-0 start-0 rounded-full bg-amber-400/80"
                    style={{ width: `${(d.count / ratingDist.max) * 100}%` }}
                  />
                </span>
                <span className="text-[10px] text-muted-foreground tnum">{toPersianDigits(d.count)}</span>
              </span>
            ))}
          </div>

          {/* نوار اقدام گروهی */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] font-bold">
              <Checkbox
                checked={allVisibleSelected}
                onCheckedChange={toggleSelectAll}
                disabled={selectableIds.length === 0}
                aria-label="انتخاب همهٔ نظرات قابل‌دیدن"
              />
              انتخاب همه ({toPersianDigits(filtered.length)})
            </label>
            {selected.size > 0 && (
              <span className="text-[11px] font-bold text-primary tnum">
                {toPersianDigits(selected.size)} نظر انتخاب شده
              </span>
            )}
            <div className="ms-auto flex items-center gap-2">
              <Button
                size="sm"
                className="h-8 gap-1 bg-emerald-600 text-[11px] hover:bg-emerald-500"
                disabled={selected.size === 0 || bulkBusy}
                onClick={() => void bulkAct("approve")}
              >
                {bulkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                تأیید گروهی
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1 border-rose-500/40 text-[11px] text-rose-600 hover:bg-rose-500/10"
                disabled={selected.size === 0 || bulkBusy}
                onClick={() => void bulkAct("reject")}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                رد گروهی
              </Button>
              {selected.size > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-[11px] text-muted-foreground"
                  disabled={bulkBusy}
                  onClick={() => setSelected(new Set())}
                >
                  پاک کردن انتخاب
                </Button>
              )}
            </div>
          </div>

          {/* لیست نظرات — اسکرول بلند */}
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="در حال بارگذاری نظرات">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-xl border p-4">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                    <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                    <div className="ms-auto h-3 w-12 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="mt-3 h-3.5 w-full animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
              <MessageSquareQuote className="h-8 w-8 opacity-40" aria-hidden="true" />
              <p className="text-[13px]">
                {reviews.length === 0
                  ? "هنوز نظری ثبت نشده — پس از اولین ثبت نظر از فرم سایت، اینجا نمایش داده می‌شود."
                  : "نظری با این فیلتر یافت نشد."}
              </p>
            </div>
          ) : (
            <div className="max-h-[520px] space-y-3 overflow-y-auto pe-1">
              {filtered.map((r) => (
                <ReviewRow
                  key={r.id}
                  review={r}
                  busy={busyId === r.id}
                  selected={selected.has(r.id)}
                  onToggleSelect={() => toggleSelect(r.id)}
                  onAct={(action) => void act(r.id, action)}
                  onOpenDetail={() => setDetailId(r.id)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ADMIN-UPGRADE(100x) — کشوی جزئیات نظر */}
      <Sheet open={detailId !== null} onOpenChange={(o) => !o && setDetailId(null)}>
        <SheetContent side="left" className="w-full sm:max-w-md overflow-y-auto" dir="rtl">
          {detailReview ? (
            <>
              <SheetHeader>
                <SheetTitle className="flex flex-wrap items-center gap-2 text-base">
                  <span>{detailReview.name}</span>
                  <Badge className={cn("text-[10.5px]", STATUS_META[detailReview.status]?.cls ?? "")}>
                    {STATUS_META[detailReview.status]?.label ?? detailReview.status}
                  </Badge>
                  {detailReview.featured && (
                    <Badge className="bg-violet-500/15 text-[10.5px] text-violet-600">شاخص</Badge>
                  )}
                </SheetTitle>
                <SheetDescription className="text-xs leading-relaxed">
                  {detailReview.role ? `${detailReview.role} — ` : ""}
                  {fullJalaliFa(detailReview.createdAt)} · {timeAgoFa(detailReview.createdAt)}
                  {detailReview.org ? ` · ${detailReview.org}` : ""}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                <div className="flex items-center gap-1" aria-label={`امتیاز ${toPersianDigits(detailReview.rating)}`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn("h-4 w-4", i < detailReview.rating ? "fill-emerald-400 text-emerald-400" : "text-stone-300")}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="rounded-xl border border-border/60 bg-muted/20 p-4 text-[13px] leading-7 text-foreground/90">
                  «{detailReview.content}»
                </p>
                <div className="flex flex-wrap gap-2">
                  {detailReview.status !== "APPROVED" && (
                    <Button
                      size="sm"
                      className="h-9 bg-emerald-600 hover:bg-emerald-500"
                      disabled={busyId === detailReview.id}
                      onClick={() => void act(detailReview.id, "approve").then(() => setDetailId(null))}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      تأیید و نمایش در سایت
                    </Button>
                  )}
                  {detailReview.status !== "REJECTED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 border-rose-500/40 text-rose-600 hover:bg-rose-500/10"
                      disabled={busyId === detailReview.id}
                      onClick={() => void act(detailReview.id, "reject").then(() => setDetailId(null))}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      رد
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9"
                    disabled={busyId === detailReview.id}
                    onClick={() => void act(detailReview.id, detailReview.featured ? "unfeature" : "feature")}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {detailReview.featured ? "حذف از شاخص" : "نمایش اول کاروسل"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-rose-600 hover:bg-rose-500/10"
                    disabled={busyId === detailReview.id}
                    onClick={() => void act(detailReview.id, "delete").then(() => setDetailId(null))}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    حذف
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              نظری انتخاب نشده است
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* v5-b: دیالوگ ایجاد نظر جدید (ادمین) — برای نقل‌قول‌های آفلاین مشتریان */}
      <Dialog open={createOpen} onOpenChange={(o) => !o && setCreateOpen(false)}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>افزودن نظر جدید</DialogTitle>
            <DialogDescription>
              نظر با وضعیت «تأییدشده» ثبت می‌شود و بلافاصله در کاروسل نظرات صفحهٔ اصلی نمایش داده می‌شود.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="new-r-name" className="text-xs">نام نمایشی *</Label>
              <Input id="new-r-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="مثلاً: رضا ک." maxLength={60} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-r-role" className="text-xs">عنوان شغلی</Label>
                <Input id="new-r-role" value={newRole} onChange={(e) => setNewRole(e.target.value)} placeholder="مدیر اجاره‌خانه" maxLength={80} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-r-org" className="text-xs">نوع کسب‌وکار / شهر</Label>
                <Input id="new-r-org" value={newOrg} onChange={(e) => setNewOrg(e.target.value)} placeholder="اجاره دوربین — تهران" maxLength={80} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">امتیاز</Label>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="امتیاز نظر">
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={newRating === r}
                    onClick={() => setNewRating(r)}
                    className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
                    title={`${r} ستاره`}
                  >
                    <Star className={cn("h-5 w-5", r <= newRating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-r-content" className="text-xs">متن نظر *</Label>
              <Textarea
                id="new-r-content"
                rows={4}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="متن نظر مشتری..."
                maxLength={600}
              />
              <p className="text-[10px] text-muted-foreground">{toPersianDigits(String(newContent.length))} / {toPersianDigits("600")} حرف</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <Checkbox checked={newFeatured} onCheckedChange={(v) => setNewFeatured(v === true)} aria-label="نمایش در صدر کاروسل" />
              نمایش در صدر کاروسل (نظر شاخص)
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>انصراف</Button>
            <Button onClick={() => void submitCreate()} disabled={creating || newName.trim().length < 2 || newContent.trim().length < 10}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              ثبت نظر (تأییدشده)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ═══ ردیف نظر — memo شده ═══ */
const ReviewRow = React.memo(function ReviewRow({
  review,
  busy,
  selected,
  onToggleSelect,
  onAct,
  onOpenDetail,
}: {
  review: Review;
  busy: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onAct: (action: string) => void;
  onOpenDetail: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-colors",
        review.status === "PENDING" ? "border-amber-500/30 bg-amber-500/[.04]" : "border-border bg-card",
        selected && "ring-2 ring-primary/40"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox
          checked={selected}
          onCheckedChange={onToggleSelect}
          aria-label={`انتخاب نظر ${review.name}`}
          className="me-0.5"
        />
        <span className="text-[13px] font-extrabold text-foreground">{review.name}</span>
        {review.role ? <span className="text-[11px] text-muted-foreground">— {review.role}</span> : null}
        <Badge className={cn("text-[10.5px]", STATUS_META[review.status]?.cls ?? "")}>
          {STATUS_META[review.status]?.label ?? review.status}
        </Badge>
        {review.featured && (
          <Badge className="bg-violet-500/15 text-[10.5px] text-violet-600">شاخص</Badge>
        )}
        <span className="ms-auto text-[11px] text-muted-foreground">{timeAgoFa(review.createdAt)}</span>
      </div>

      <div className="mt-1.5 flex items-center gap-1" aria-label={`امتیاز ${toPersianDigits(review.rating)}`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={cn("h-3.5 w-3.5", i < review.rating ? "fill-emerald-400 text-emerald-400" : "text-stone-300")}
            aria-hidden="true"
          />
        ))}
        {review.org ? <span className="ms-2 text-[11px] text-muted-foreground">{review.org}</span> : null}
      </div>

      <p className="mt-2.5 text-[12.5px] leading-6 text-foreground/85">
        «{review.content.length > 180 ? `${review.content.slice(0, 180)}…` : review.content}»
      </p>

      {review.content.length > 180 && (
        <button
          type="button"
          onClick={onOpenDetail}
          className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
        >
          <Eye className="h-3 w-3" aria-hidden="true" />
          نمایش متن کامل
        </button>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {review.status !== "APPROVED" && (
          <Button size="sm" className="h-8 bg-emerald-600 hover:bg-emerald-500" disabled={busy} onClick={() => onAct("approve")}>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            تأیید و نمایش
          </Button>
        )}
        {review.status !== "REJECTED" && (
          <Button size="sm" variant="outline" className="h-8 border-rose-500/40 text-rose-600 hover:bg-rose-500/10" disabled={busy} onClick={() => onAct("reject")}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            رد
          </Button>
        )}
        <Button size="sm" variant="outline" className="h-8" disabled={busy} onClick={() => onAct(review.featured ? "unfeature" : "feature")}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {review.featured ? "حذف از شاخص" : "نمایش اول"}
        </Button>
        <Button size="sm" variant="ghost" className="h-8 text-[11px] text-muted-foreground" onClick={onOpenDetail}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          جزئیات
        </Button>
        <Button size="sm" variant="outline" className="h-8 text-rose-600 hover:bg-rose-500/10" disabled={busy} onClick={() => onAct("delete")}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          حذف
        </Button>
      </div>
    </div>
  );
});
