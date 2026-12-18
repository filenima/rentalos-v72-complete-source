"use client";

// ============ رنتال v2 — تب «ورودهای اخیر» (پنل سوپرادمین) ============
// فید زندهٔ ورودهای موفق با مکان واقعی IP، دستگاه و مرورگر:
// ۱) ۴ کارت آمار: ورودهای ۲۴ ساعت / کاربر یکتا / IP یکتا / کل بازه
// ۲) فیلتر بازه (۲۴ ساعت / ۷ روز / ۳۰ روز) + جستجوی کاربر/ایمیل/IP
// ۳) جدول: زمان جلالی، کاربر + سازمان، IP + مکان/ISP، دستگاه/مرورگر
// API: /api/platform/login-activity
// ----------------------------------------------------------------------------

import * as React from "react";
import {
  LogIn,
  Users,
  Globe,
  Activity,
  RefreshCw,
  Search,
  MonitorSmartphone,
  Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toJalali } from "@/lib/persian";

interface LoginLogRow {
  id: string;
  createdAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  tenantId: string;
  userId: string | null;
  user: { id: string; email: string; name: string; username: string; isActive: boolean } | null;
  tenant: { name: string; plan: string } | null;
  location?: string | null;
  isp?: string | null;
  uaDevice?: string;
  uaBrowser?: string;
}

interface LoginActivityStats {
  totalInRange: number;
  logins24h: number;
  uniqueUsers24h: number;
  uniqueIps24h: number;
  range: string;
}

type LoginActivityResponse = {
  success?: boolean;
  error?: string;
  data?: { logs?: LoginLogRow[]; stats?: LoginActivityStats };
};

function apiFetch(path: string, token: string, options: RequestInit = {}) {
  return fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  sub,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: "emerald" | "rose" | "violet" | "amber";
  sub?: string;
}) {
  const bgCls =
    tone === "emerald"
      ? "bg-emerald-100 dark:bg-emerald-900/30"
      : tone === "rose"
      ? "bg-rose-100 dark:bg-rose-900/30"
      : tone === "violet"
      ? "bg-violet-100 dark:bg-violet-900/30"
      : "bg-amber-100 dark:bg-amber-900/30";
  const textCls =
    tone === "emerald"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "rose"
      ? "text-rose-600 dark:text-rose-400"
      : tone === "violet"
      ? "text-violet-600 dark:text-violet-400"
      : "text-amber-600 dark:text-amber-400";
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`h-10 w-10 shrink-0 rounded-lg flex items-center justify-center ${bgCls}`}>
          <Icon className={`h-5 w-5 ${textCls}`} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground leading-tight">{label}</p>
          <p className="text-lg font-bold leading-tight">{value}</p>
          {sub && <p className="text-[10px] text-muted-foreground leading-tight truncate">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export function LoginActivityTab({ token }: { token: string }) {
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [logs, setLogs] = React.useState<LoginLogRow[]>([]);
  const [stats, setStats] = React.useState<LoginActivityStats | null>(null);

  const [range, setRange] = React.useState("7d");
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = React.useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("range", range);
        params.set("limit", "100");
        if (debouncedSearch) params.set("q", debouncedSearch);
        const res = await apiFetch(`/api/platform/login-activity?${params.toString()}`, token);
        const json = (await res.json()) as LoginActivityResponse;
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.error || "خطا در دریافت ورودهای اخیر");
        }
        setLogs(Array.isArray(json.data.logs) ? json.data.logs : []);
        setStats(json.data.stats ?? null);
      } catch (e) {
        toast({
          title: "خطا در دریافت داده‌ها",
          description: e instanceof Error ? e.message : "خطای شبکه",
          variant: "destructive",
        });
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, toast, range, debouncedSearch]
  );

  React.useEffect(() => {
    void load();
  }, [load]);

  // رفرش خودکار هر ۶۰ ثانیه (فقط وقتی تب باز است)
  React.useEffect(() => {
    const iv = window.setInterval(() => void load(true), 60_000);
    return () => window.clearInterval(iv);
  }, [load]);

  const rangeLabel = range === "24h" ? "۲۴ ساعت اخیر" : range === "30d" ? "۳۰ روز اخیر" : "۷ روز اخیر";

  return (
    <div className="space-y-4">
      {/* هدر */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <LogIn className="h-4 w-4 text-primary" />
            ورودهای اخیر
          </h2>
          <p className="text-[11px] text-muted-foreground">
            فید زندهٔ ورودهای موفق کاربران با مکان واقعی IP، اپراتور و دستگاه — هر ۶۰ ثانیه
            خودکار به‌روز می‌شود
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          بروزرسانی
        </Button>
      </div>

      {/* کارت‌های آمار */}
      {loading && !stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="ورودهای ۲۴ ساعت اخیر"
            value={toPersianDigits(stats?.logins24h ?? 0)}
            icon={LogIn}
            tone="emerald"
          />
          <StatCard
            label="کاربر یکتا (۲۴ ساعت)"
            value={toPersianDigits(stats?.uniqueUsers24h ?? 0)}
            icon={Users}
            tone="violet"
          />
          <StatCard
            label="IP یکتا (۲۴ ساعت)"
            value={toPersianDigits(stats?.uniqueIps24h ?? 0)}
            icon={Globe}
            tone="amber"
            sub="شبکه‌های متفاوت"
          />
          <StatCard
            label={`کل ورودها — ${rangeLabel}`}
            value={toPersianDigits(stats?.totalInRange ?? 0)}
            icon={Activity}
            tone="rose"
          />
        </div>
      )}

      {/* جدول ورودها */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            فید ورودها
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* فیلترها */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-48 sm:max-w-72">
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی کاربر، ایمیل یا IP…"
                className="h-8 text-xs pr-8"
                aria-label="جستجوی ورودها"
              />
            </div>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger className="h-8 text-xs w-32">
                <SelectValue placeholder="بازه" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">۲۴ ساعت اخیر</SelectItem>
                <SelectItem value="7d">۷ روز اخیر</SelectItem>
                <SelectItem value="30d">۳۰ روز اخیر</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : logs.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <LogIn className="h-10 w-10 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-semibold">ورودی در این بازه ثبت نشده است</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                با ورود کاربران به سیستم، رکورد ورود آن‌ها با زمان، IP، مکان و دستگاه در این فید
                نمایش داده می‌شود. بازهٔ زمانی را تغییر دهید یا جستجو را پاک کنید.
              </p>
            </div>
          ) : (
            <div className="max-h-[28rem] overflow-y-auto rounded-lg border border-border">
              <Table className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[11px] h-9">زمان</TableHead>
                    <TableHead className="text-[11px] h-9">کاربر / سازمان</TableHead>
                    <TableHead className="text-[11px] h-9">IP / مکان</TableHead>
                    <TableHead className="text-[11px] h-9">دستگاه / مرورگر</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((l) => (
                    <TableRow key={l.id}>
                      {/* زمان */}
                      <TableCell className="text-[11px] tnum text-muted-foreground whitespace-nowrap">
                        {toJalali(new Date(l.createdAt))}
                      </TableCell>
                      {/* کاربر */}
                      <TableCell className="max-w-44">
                        <div className="flex flex-col">
                          <span className="truncate font-medium">
                            {l.user?.name || l.user?.username || l.user?.email || "کاربر حذف‌شده"}
                          </span>
                          {l.user?.email && l.user?.name && (
                            <span
                              dir="ltr"
                              className="text-[10px] text-muted-foreground truncate text-right"
                            >
                              {l.user.email}
                            </span>
                          )}
                          {l.tenant?.name && (
                            <Badge variant="outline" className="text-[9px] h-4 mt-0.5 w-fit">
                              {l.tenant.name}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      {/* IP + مکان */}
                      <TableCell className="max-w-40">
                        <div dir="ltr" className="text-right">
                          <span className="block font-mono text-[11px] truncate">
                            {l.ipAddress || "—"}
                          </span>
                          {(l.location || l.isp) && (
                            <span
                              dir="rtl"
                              className="block text-[10px] text-muted-foreground truncate"
                              title={[l.location, l.isp].filter(Boolean).join(" · ")}
                            >
                              {l.location || ""}
                              {l.location && l.isp ? " · " : ""}
                              {l.isp || ""}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      {/* دستگاه */}
                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <MonitorSmartphone className="h-3.5 w-3.5" />
                          {/* FIX(HUNTER-6): فال‌بک برای فیلدهای اختیاری — رندر «undefined» ممنوع */}
                          {l.uaDevice || "نامشخص"} · {l.uaBrowser || "نامشخص"}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {logs.length > 0 && (
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              مکان IPها از کش جغرافیایی سیستم خوانده می‌شود؛ IPهای تازه در پس‌زمینه غنی‌سازی
              می‌شوند و با بروزرسانی بعدی، شهر دقیق ظاهر می‌شود. برای مشاهدهٔ جزئیات هر کاربر از
              تب «عملیات کاربران» بخش نشست‌ها را ببینید.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
