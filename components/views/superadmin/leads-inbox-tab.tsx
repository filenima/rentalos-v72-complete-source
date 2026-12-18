"use client";

import * as React from "react";
import {
  Target,
  RefreshCw,
  Phone,
  User,
  Building2,
  MessageSquare,
  Clock,
  Loader2,
  CheckCircle2,
  Search,
  RotateCcw,
  Trash2,
  MessageCircle,
  AlertTriangle,
  CheckCheck,
  Hourglass,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/lib/persian";

/* ============================================================
 * LeadsInboxTab — صندوق لیدهای سایت (FIX BH-4/F3 + ارتقای 4b → 100x)
 * ============================================================
 * لیدهای ثبت‌شده از لندینگ/پاپ‌آپ خروج/ویجت تماس → GET /api/leads
 * (SiteLead در DB). گردش کار: NEW → CONTACTED → QUALIFIED / CONVERTED
 * / LOST + بازگشت به «جدید» برای لیدهای بسته‌شده.
 * + لینک سریع واتساپ/tel، صفحهٔ مبدأ لید، حذف لید اسپم/تستی و آمار دقیق سرور.
 *
 * ارتقای 100x:
 *  • فیلتر وضعیت (چیپ‌های شمار‌دار از آمار سرور) + انتخاب گروهی
 *    و اقدام دسته‌ای «تماس گرفته‌شده» (همان PATCH تک‌آیتمی، حلقه‌ای)
 *  • نشانگر مهلت پاسخ ۲ ساعته (SLA) — واقعی از createdAt لیدهای NEW
 *    + شمار «مهلت‌گذشته» و سن قدیمی‌ترین لید پاسخ‌داده‌نشده
 *  • اسکلتون بارگذاری + ردیف‌های memo شده
 * ============================================================ */

interface Lead {
  id: string;
  name: string;
  phone: string;
  businessType: string | null;
  message: string | null;
  source: string;
  page: string | null;
  status: string;
  createdAt: string;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  NEW: { label: "جدید", cls: "bg-teal-500/15 text-teal-600" },
  CONTACTED: { label: "تماس گرفته شد", cls: "bg-amber-500/15 text-amber-600" },
  QUALIFIED: { label: "واجد شرایط", cls: "bg-violet-500/15 text-violet-600" },
  CONVERTED: { label: "تبدیل به مشتری", cls: "bg-emerald-500/15 text-emerald-600" },
  LOST: { label: "از دست رفت", cls: "bg-rose-500/15 text-rose-600" },
};

const SOURCE_LABELS: Record<string, string> = {
  "exit-intent": "پاپ‌آپ خروج",
  landing: "لندینگ",
  floating: "ویجت تماس",
  blog: "بلاگ",
  pricing: "تعرفه",
  contact: "تماس",
};

/** مهلت پاسخ‌گویی — تعهد ۲ ساعت کاری (همان وعدهٔ فرم لندینگ) */
const SLA_MS = 2 * 60 * 60 * 1000;

function timeAgoFa(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "همین حالا";
  if (m < 60) return `${toPersianDigits(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${toPersianDigits(h)} ساعت پیش`;
  return `${toPersianDigits(Math.floor(h / 24))} روز پیش`;
}

/** سن خوانای لید برای آمار پاسخ‌گویی */
function ageLabel(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "کمتر از یک ساعت";
  if (h < 24) return `${toPersianDigits(h)} ساعت`;
  return `${toPersianDigits(Math.floor(h / 24))} روز`;
}

/** لینک واتساپ — 09xxxxxxxxx → https://wa.me/989xxxxxxxxx با پیام پیش‌فرض */
function whatsappHref(phone: string, name: string): string {
  const intl = phone.startsWith("0") ? `98${phone.slice(1)}` : phone;
  const text = encodeURIComponent(
    `سلام ${name}، از رنتال تماس می‌گیرم. درخواست مشاورهٔ شما را دریافت کردیم.`
  );
  return `https://wa.me/${intl}?text=${text}`;
}

export function LeadsInboxTab({ token }: { token: string }) {
  const { toast } = useToast();
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState("");
  const [updating, setUpdating] = React.useState<string | null>(null);
  // آمار دقیق از سرور (شمارش کل لیدهای DB — نه فقط ۲۰۰ ردیف اخیر)
  const [serverStats, setServerStats] = React.useState<Record<string, number>>({});
  // ADMIN-UPGRADE(100x) — فیلتر وضعیت + انتخاب گروهی
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setLeads(json.leads ?? []);
        setServerStats(json.stats?.byStatus ?? {});
      } else {
        toast({ title: "خطا", description: json.error || "دریافت لیدها ناموفق بود", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
        // به‌روزرسانی هم‌زمان شمارنده‌های وضعیت
        setServerStats((prev) => {
          const old = { ...prev };
          const row = leads.find((l) => l.id === id);
          if (row) old[row.status] = Math.max(0, (old[row.status] ?? 0) - 1);
          old[status] = (old[status] ?? 0) + 1;
          return old;
        });
        if (selected.has(id)) {
          setSelected((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }
      } else {
        toast({ title: "خطا", description: json.error || "به‌روزرسانی ناموفق بود", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setUpdating(null);
    }
  };

  // ADMIN-UPGRADE(100x) — اقدام دسته‌ای «تماس گرفته‌شده» روی انتخاب‌شده‌ها
  // (همان PATCH تک‌آیتمی موجود، حلقه‌ای — بدون endpoint جدید)
  const bulkContacted = React.useCallback(async () => {
    const ids = [...selected];
    if (ids.length === 0) return;
    setBulkBusy(true);
    let done = 0;
    let failed = 0;
    for (const id of ids) {
      try {
        const res = await fetch("/api/leads", {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ id, status: "CONTACTED" }),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) done += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
    setBulkBusy(false);
    setSelected(new Set());
    toast({
      title: "ثبت گروهی انجام شد",
      description: `${toPersianDigits(done)} لید «تماس گرفته‌شده» شد${failed > 0 ? ` — ${toPersianDigits(failed)} مورد ناموفق` : ""}`,
      variant: failed > 0 ? "destructive" : "default",
    });
    await load();
  }, [selected, token, toast, load]);

  // حذف لید اسپم/تستی — DELETE /api/leads?id=… (ارتقای 4b)
  const removeLead = async (id: string, name: string) => {
    if (!window.confirm(`لید «${name}» برای همیشه حذف شود؟ این عمل قابل بازگشت نیست.`)) return;
    setUpdating(id);
    try {
      const res = await fetch(`/api/leads?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const row = leads.find((l) => l.id === id);
        setLeads((prev) => prev.filter((l) => l.id !== id));
        if (row) {
          setServerStats((prev) => ({ ...prev, [row.status]: Math.max(0, (prev[row.status] ?? 0) - 1) }));
        }
        toast({ title: "حذف شد", description: "لید حذف شد" });
      } else {
        toast({ title: "خطا", description: json.error || "حذف ناموفق بود", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setUpdating(null);
    }
  };

  // فیلترها: جستجو + وضعیت (فقط روی ردیف‌های بارگذاری‌شدهٔ اخیر)
  const filtered = React.useMemo(() => {
    const needle = q.trim();
    return leads.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (!needle) return true;
      return l.name.includes(needle) || l.phone.includes(needle) || (l.businessType ?? "").includes(needle);
    });
  }, [leads, q, statusFilter]);

  const byStatus = React.useMemo(() => {
    // شمارش از آمار سرور (کل DB) — اگر نبود، از ردیف‌های بارگذاری‌شده
    const keys = new Set([...Object.keys(serverStats), ...leads.map((l) => l.status)]);
    const m: Record<string, number> = {};
    for (const k of keys) {
      m[k] = serverStats[k] ?? leads.filter((l) => l.status === k).length;
    }
    return m;
  }, [leads, serverStats]);

  // ADMIN-UPGRADE(100x) — آمار پاسخ‌گویی (واقعی): مهلت‌گذشته‌ها + قدیمی‌ترین پاسخ‌داده‌نشده
  const slaStats = React.useMemo(() => {
    const openLeads = leads.filter((l) => l.status === "NEW");
    const overdue = openLeads.filter((l) => Date.now() - new Date(l.createdAt).getTime() > SLA_MS);
    const oldest = openLeads.reduce<string | null>(
      (acc, l) => (!acc || new Date(l.createdAt) < new Date(acc) ? l.createdAt : acc),
      null
    );
    return { openCount: openLeads.length, overdueCount: overdue.length, oldestAt: oldest };
  }, [leads]);

  // انتخاب گروهی
  const selectableIds = React.useMemo(() => filtered.filter((l) => l.status === "NEW").map((l) => l.id), [filtered]);
  const allNewSelected = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id));
  const toggleSelectAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allNewSelected) selectableIds.forEach((id) => next.delete(id));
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

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Target className="h-5 w-5 text-teal-600" aria-hidden="true" />
            صندوق لیدها
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            درخواست‌های مشاورهٔ ثبت‌شده از لندینگ، پاپ‌آپ خروج و ویجت تماس — تا ۲ ساعت کاری پاسخ بدهید تا سرد نشوند.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو (نام / شماره / نوع)"
            className="h-9 w-52 text-[12px]"
            aria-label="جستجوی لید"
          />
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="gap-1.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
            به‌روزرسانی
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-border/60 py-0">
          <CardContent className="p-4">
            <p className="text-[11px] font-bold text-muted-foreground">کل لیدها</p>
            <p className="mt-1 text-2xl font-black tabular-nums">
              {toPersianDigits(Object.values(byStatus).reduce((a, b) => a + b, 0))}
            </p>
          </CardContent>
        </Card>
        {Object.entries(STATUS_META).map(([k, meta]) => (
          <Card key={k} className={cn("border-border/60 py-0", statusFilter === k && "ring-2 ring-teal-500/30")}>
            <CardContent className="p-4">
              <p className="text-[11px] font-bold text-muted-foreground">{meta.label}</p>
              <p className="mt-1 text-2xl font-black tabular-nums">{toPersianDigits(byStatus[k] ?? 0)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ADMIN-UPGRADE(100x) — نوار وضعیت پاسخ‌گویی (SLA) — واقعی از createdAt لیدهای باز */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-2.5 text-[11.5px]",
          slaStats.overdueCount > 0
            ? "border-rose-500/30 bg-rose-500/5"
            : "border-emerald-500/25 bg-emerald-500/5"
        )}
        role="status"
      >
        <span className="flex items-center gap-1.5 font-bold">
          <Hourglass className={cn("h-4 w-4", slaStats.overdueCount > 0 ? "text-rose-600" : "text-emerald-600")} aria-hidden="true" />
          پاسخ‌گویی (تعهد ۲ ساعت کاری):
        </span>
        <span className="text-muted-foreground">
          لیدهای باز: <strong className="text-foreground tnum">{toPersianDigits(slaStats.openCount)}</strong>
        </span>
        {slaStats.overdueCount > 0 ? (
          <span className="flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400 tnum">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {toPersianDigits(slaStats.overdueCount)} لید مهلت‌گذشته
          </span>
        ) : (
          <span className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            هیچ لیدی از مهلت نگذشته
          </span>
        )}
        {slaStats.oldestAt && (
          <span className="text-muted-foreground">
            قدیمی‌ترین لید باز: <strong className="text-foreground">{ageLabel(slaStats.oldestAt)}</strong>
          </span>
        )}
      </div>

      <Card className="border-border/60">
        <CardHeader className="border-b border-border/50 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-[14px]">
              <Phone className="h-4 w-4 text-teal-600" aria-hidden="true" />
              {toPersianDigits(filtered.length)} لید
            </CardTitle>
            {/* ADMIN-UPGRADE(100x) — فیلتر وضعیت */}
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="فیلتر وضعیت لیدها">
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === "ALL"}
                onClick={() => setStatusFilter("ALL")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition",
                  statusFilter === "ALL" ? "bg-teal-600 text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
                )}
              >
                همه
              </button>
              {Object.entries(STATUS_META).map(([k, meta]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === k}
                  onClick={() => setStatusFilter(k)}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition tnum",
                    statusFilter === k ? "bg-teal-600 text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
                  )}
                >
                  {meta.label} ({toPersianDigits(byStatus[k] ?? 0)})
                </button>
              ))}
            </div>
          </div>

          {/* ADMIN-UPGRADE(100x) — نوار اقدام گروهی */}
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2 text-[11.5px] font-bold">
              <Checkbox
                checked={allNewSelected}
                onCheckedChange={toggleSelectAll}
                disabled={selectableIds.length === 0}
                aria-label="انتخاب همهٔ لیدهای جدید قابل‌دیدن"
              />
              انتخاب لیدهای جدید
            </label>
            {selected.size > 0 && (
              <span className="text-[11px] font-bold text-primary tnum">
                {toPersianDigits(selected.size)} لید انتخاب شده
              </span>
            )}
            <div className="ms-auto flex items-center gap-2">
              <Button
                size="sm"
                className="h-8 gap-1 text-[11px]"
                disabled={selected.size === 0 || bulkBusy}
                onClick={() => void bulkContacted()}
              >
                {bulkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                ثبت گروهی «تماس گرفته شد»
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
        </CardHeader>
        <CardContent className="p-0">
          {loading && leads.length === 0 ? (
            <div className="divide-y divide-border/40" aria-busy="true" aria-label="در حال دریافت لیدها">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-4">
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-40 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-64 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-14 text-center text-muted-foreground">
              <Target className="h-8 w-8 opacity-40" aria-hidden="true" />
              <p className="text-[13px] font-semibold">
                {leads.length === 0
                  ? "هنوز لیدی ثبت نشده — پس از اولین درخواست مشاوره اینجا نمایش داده می‌شود"
                  : "نتیجه‌ای برای جستجو/فیلتر یافت نشد"}
              </p>
            </div>
          ) : (
            <ul className="max-h-[32rem] divide-y divide-border/40 overflow-y-auto">
              {filtered.map((l) => (
                <LeadRow
                  key={l.id}
                  lead={l}
                  busy={updating === l.id}
                  selected={selected.has(l.id)}
                  selectable={l.status === "NEW"}
                  onToggleSelect={() => toggleSelect(l.id)}
                  onSetStatus={(status) => void setStatus(l.id, status)}
                  onRemove={() => void removeLead(l.id, l.name)}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ═══ ردیف لید — memo شده ═══ */
const LeadRow = React.memo(function LeadRow({
  lead,
  busy,
  selected,
  selectable,
  onToggleSelect,
  onSetStatus,
  onRemove,
}: {
  lead: Lead;
  busy: boolean;
  selected: boolean;
  selectable: boolean;
  onToggleSelect: () => void;
  onSetStatus: (status: string) => void;
  onRemove: () => void;
}) {
  const meta = STATUS_META[lead.status] ?? STATUS_META.NEW;
  // نشانگر مهلت پاسخ ۲ ساعته — فقط برای لیدهای NEW (واقعی از createdAt)
  const overdue = lead.status === "NEW" && Date.now() - new Date(lead.createdAt).getTime() > SLA_MS;
  return (
    <li className={cn("flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-muted/40", selected && "bg-primary/5")}>
      {selectable ? (
        <Checkbox
          checked={selected}
          onCheckedChange={onToggleSelect}
          aria-label={`انتخاب لید ${lead.name}`}
        />
      ) : null}
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-[13px] font-black text-teal-700 dark:text-teal-300">
        {lead.name.trim().slice(0, 2)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-[13.5px] font-extrabold">
            <User className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            {lead.name}
          </span>
          <Badge className={cn("text-[10px]", meta.cls)}>{meta.label}</Badge>
          <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground">
            {SOURCE_LABELS[lead.source] ?? lead.source}
          </Badge>
          {overdue && (
            <Badge className="gap-1 border-0 bg-rose-500/15 text-[10px] font-bold text-rose-600 dark:text-rose-400" title="بیشتر از ۲ ساعت از ثبت لید گذشته است">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              مهلت پاسخ گذشته
            </Badge>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
          <a
            href={`tel:${lead.phone}`}
            className="flex items-center gap-1 font-bold text-teal-600 hover:underline"
            dir="ltr"
          >
            <Phone className="h-3 w-3" aria-hidden="true" />
            {lead.phone}
          </a>
          <a
            href={whatsappHref(lead.phone, lead.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-bold text-emerald-600 hover:underline"
            title="گفتگو در واتساپ"
          >
            <MessageCircle className="h-3 w-3" aria-hidden="true" />
            واتساپ
          </a>
          {lead.businessType && (
            <span className="flex items-center gap-1">
              <Building2 className="h-3 w-3" aria-hidden="true" />
              {lead.businessType}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {timeAgoFa(lead.createdAt)}
          </span>
          {lead.page && (
            <span
              className="max-w-[14rem] truncate rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]"
              dir="ltr"
              title={lead.page}
            >
              {lead.page}
            </span>
          )}
        </div>
        {lead.message && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-5 text-muted-foreground/90">
            <MessageSquare className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            {lead.message}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : (
          <>
            {lead.status === "NEW" && (
              <Button size="sm" variant="outline" className="h-8 gap-1 text-[11px]" onClick={() => onSetStatus("CONTACTED")}>
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                تماس گرفتم
              </Button>
            )}
            {lead.status === "CONTACTED" && (
              <Button size="sm" variant="outline" className="h-8 gap-1 text-[11px]" onClick={() => onSetStatus("QUALIFIED")}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                واجد شرایط
              </Button>
            )}
            {(lead.status === "QUALIFIED" || lead.status === "CONTACTED") && (
              <Button size="sm" className="h-8 gap-1 bg-emerald-600 text-[11px] hover:bg-emerald-700" onClick={() => onSetStatus("CONVERTED")}>
                تبدیل شد
              </Button>
            )}
            {lead.status !== "LOST" && lead.status !== "CONVERTED" && (
              <Button size="sm" variant="ghost" className="h-8 text-[11px] text-muted-foreground" onClick={() => onSetStatus("LOST")}>
                از دست رفت
              </Button>
            )}
            {(lead.status === "LOST" || lead.status === "CONVERTED") && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1 text-[11px]"
                onClick={() => onSetStatus("NEW")}
                title="بازگشت به چرخهٔ پیگیری"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                بازگشایی
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
              onClick={onRemove}
              title="حذف لید (اسپم/تست)"
              aria-label={`حذف لید ${lead.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </li>
  );
});
