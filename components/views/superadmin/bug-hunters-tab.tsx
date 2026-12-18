"use client";

// ============ رنتال — تب «شکارچیان باگ» (پنل سوپرادمین) ============
// ۱۰ شکارچی تشخیصی که به‌صورت واقعی روی دیتابیس/فایل‌سیستم/HTTP اجرا می‌شوند:
//   • header با دکمهٔ «اسکن کامل» + نوار پیشرفت متحرک
//   • گرید ۱۰ کارت شکارچی (آیکون + نام + شمار یافته بر اساس شدت + وضعیت)
//   • بازشدن یافته‌های هر شکارچی + نشان شدت + دکمهٔ «اصلاح خودکار»
//   • زمان آخرین اسکن (جلالی) + خلاصهٔ کلی
// API: GET/POST /api/platform/bug-hunters
// ----------------------------------------------------------------------------

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  KeyRound,
  HeartPulse,
  Database,
  Search,
  Gauge,
  ShieldAlert,
  Smartphone,
  Bug,
  Link2,
  Webhook,
  RefreshCw,
  Loader2,
  ChevronDown,
  Wrench,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Info,
  ScanSearch,
  CircleCheck,
  Clock,
  ListChecks,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toJalali } from "@/lib/persian";

// ─── انواع ───
type Severity = "critical" | "warning" | "info";

interface Finding {
  id: string;
  hunter: string;
  severity: Severity;
  title: string;
  detail: string;
  count?: number;
  fixable: boolean;
  fixed?: boolean;
}

interface HunterData {
  id: string;
  name: string;
  ok: boolean;
  durationMs: number;
  bySeverity: { critical: number; warning: number; info: number };
  fixableCount: number;
  findings: Finding[];
}

interface ScanData {
  scannedAt: string;
  durationMs: number;
  summary: { critical: number; warning: number; info: number; fixed: number; hunters: number };
  hunters: HunterData[];
}

// ─── نگاشت آیکون/توضیح شکارچی‌ها (سمت کلاینت) ───
const HUNTER_META: Record<string, { icon: LucideIcon; desc: string; tone: string }> = {
  "auth-session": { icon: KeyRound, desc: "مسیرهای ورود، توکن‌ها و هش رمزها", tone: "text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-900/30" },
  "api-health": { icon: HeartPulse, desc: "پینگ داخلی مسیرهای عمومی حیاتی", tone: "text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/30" },
  "db-integrity": { icon: Database, desc: "ردیف‌های یتیم، slug ها و حجم جداول", tone: "text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/30" },
  "seo-audit": { icon: Search, desc: "متادیتا، alt تصاویر و محتوای نازک", tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30" },
  performance: { icon: Gauge, desc: "کش، مقالات سنگین و جداول عظیم", tone: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30" },
  security: { icon: ShieldAlert, desc: "ورودهای ناموفق، نشست‌های کهنه و سوپرادمین‌ها", tone: "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30" },
  "mobile-ux": { icon: Smartphone, desc: "viewport و عرض‌های ثابت موبایل", tone: "text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-900/30" },
  "runtime-errors": { icon: Bug, desc: "خطاهای ۷ روز اخیر و الگوهای تکرار", tone: "text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30" },
  "content-links": { icon: Link2, desc: "لینک‌های شکستهٔ داخلی مقالات", tone: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30" },
  integrations: { icon: Webhook, desc: "وب‌هوک‌ها، صف ایمیل و صف انتشار", tone: "text-teal-600 dark:text-teal-400 bg-teal-100 dark:bg-teal-900/30" },
};

const SEVERITY_META: Record<Severity, { label: string; icon: LucideIcon; badge: string; dot: string }> = {
  critical: { label: "بحرانی", icon: AlertOctagon, badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800", dot: "bg-red-500" },
  warning: { label: "هشدار", icon: AlertTriangle, badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800", dot: "bg-amber-500" },
  info: { label: "اطلاع", icon: Info, badge: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 border-sky-200 dark:border-sky-800", dot: "bg-sky-500" },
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

// ─── کامپوننت اصلی ───
export function BugHuntersTab({ token }: { token?: string }) {
  const { toast } = useToast();
  const [data, setData] = React.useState<ScanData | null>(null);
  const [scanning, setScanning] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [fixing, setFixing] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // انیمیشن پیشرفت — تا ۹۰٪ قبل از رسیدن پاسخ پیش می‌رود (صادقانه: زمان‌محور)
  React.useEffect(() => {
    if (!scanning) return;
    setProgress(8);
    const t = setInterval(() => {
      setProgress((p) => (p < 90 ? p + Math.max(1, (90 - p) / 8) : p));
    }, 300);
    return () => clearInterval(t);
  }, [scanning]);

  const runScan = React.useCallback(
    async (hunterId?: string) => {
      if (!token) return;
      setScanning(true);
      setError(null);
      if (!hunterId) setData(null);
      try {
        const res = await apiFetch(`/api/platform/bug-hunters${hunterId ? `?hunter=${encodeURIComponent(hunterId)}` : ""}`, token);
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.error || `خطای ${res.status}`);
        }
        setProgress(100);
        setData((prev) => {
          if (!hunterId || !prev) return json.data as ScanData;
          // اسکن تکی: فقط همان شکارچی به‌روز شود
          const next = { ...prev, hunters: prev.hunters.map((h) => (h.id === hunterId ? (json.data as ScanData).hunters[0] : h)) };
          const all = next.hunters.flatMap((h) => h.findings);
          next.summary = {
            critical: all.filter((f) => f.severity === "critical").length,
            warning: all.filter((f) => f.severity === "warning").length,
            info: all.filter((f) => f.severity === "info").length,
            fixed: all.filter((f) => f.fixed).length,
            hunters: next.hunters.length,
          };
          next.scannedAt = (json.data as ScanData).scannedAt;
          return next;
        });
        if (!hunterId) {
          const s = (json.data as ScanData).summary;
          toast({
            title: "اسکن کامل شد",
            description: `${toPersianDigits(s.critical)} بحرانی · ${toPersianDigits(s.warning)} هشدار · ${toPersianDigits(s.info)} اطلاع`,
          });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطا در اجرای اسکن");
      } finally {
        setScanning(false);
        setTimeout(() => setProgress(0), 600);
      }
    },
    [token, toast]
  );

  const applyFix = React.useCallback(
    async (hunterId: string) => {
      if (!token) return;
      setFixing(hunterId);
      try {
        const res = await apiFetch("/api/platform/bug-hunters", token, {
          method: "POST",
          body: JSON.stringify({ hunter: hunterId }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) throw new Error(json?.error || `خطای ${res.status}`);
        toast({
          title: json.data?.fixedCount > 0 ? "اصلاح انجام شد" : "اصلاح خودکاری اعمال نشد",
          description: json.data?.message || "",
        });
        // بعد از اصلاح، همان شکارچی دوباره اسکن می‌شود تا وضعیت تازه ببینیم
        await runScan(hunterId);
      } catch (e) {
        toast({ title: "خطا در اصلاح", description: e instanceof Error ? e.message : "", variant: "destructive" });
      } finally {
        setFixing(null);
      }
    },
    [token, toast, runScan]
  );

  // اصلاح خودکار همهٔ موارد امن — همهٔ شکارچی‌های دارای یافتهٔ قابل‌اصلاح، پشت‌سرهم
  const applyAllFixes = React.useCallback(async () => {
    if (!token || !data) return;
    const targets = data.hunters.filter((h) => h.fixableCount > 0 && h.ok).map((h) => h.id);
    if (targets.length === 0) return;
    setFixing("__all__");
    let fixedTotal = 0;
    try {
      for (const id of targets) {
        try {
          const res = await apiFetch("/api/platform/bug-hunters", token, {
            method: "POST",
            body: JSON.stringify({ hunter: id }),
          });
          const json = await res.json().catch(() => null);
          if (res.ok && json?.success) fixedTotal += Number(json.data?.fixedCount) || 0;
        } catch {
          /* شکارچی بعدی */
        }
      }
      toast({
        title: fixedTotal > 0 ? `${toPersianDigits(fixedTotal)} یافته اصلاح شد` : "چیز قابل اصلاح خودکاری یافت نشد",
        description: `${toPersianDigits(targets.length)} شکارچی بررسی شد.`,
      });
      await runScan(); // اسکن دوباره برای وضعیت تازه
    } finally {
      setFixing(null);
    }
  }, [token, toast, data, runScan]);

  const totalCritical = data?.summary.critical ?? 0;
  const totalWarning = data?.summary.warning ?? 0;
  const totalFixable =
    data?.hunters.reduce((a, h) => a + h.fixableCount, 0) ?? 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-6">
        {/* ─── هدر ─── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-red-500/20">
              <ScanSearch className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                شکارچیان باگ
                <Badge variant="secondary" className="text-[10px]">
                  {toPersianDigits(10)} شکارچی
                </Badge>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                تشخیص خودکار باگ‌های امنیتی، دیتابیسی، سئو و زیرساختی — با دادهٔ واقعی، نه حدس
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {data?.scannedAt && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    آخرین اسکن: {toJalali(new Date(data.scannedAt))}
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <span dir="ltr">{new Date(data.scannedAt).toLocaleString("fa-IR")}</span>
                </TooltipContent>
              </Tooltip>
            )}
            {totalFixable > 0 && (
              <Button
                onClick={applyAllFixes}
                disabled={scanning || fixing !== null || !token}
                variant="outline"
                className="gap-2 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
              >
                {fixing === "__all__" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wrench className="h-4 w-4" />
                )}
                اصلاح خودکار موارد امن ({toPersianDigits(totalFixable)})
              </Button>
            )}
            <Button onClick={() => runScan()} disabled={scanning || !token} className="gap-2">
              {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {scanning ? "در حال اسکن…" : "اسکن کامل"}
            </Button>
          </div>
        </div>

        {/* نوار پیشرفت اسکن */}
        {scanning && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium flex items-center gap-2">
                  <Bug className="h-4 w-4 text-primary animate-pulse" />
                  شکارچیان در حال بازرسی سیستم هستند…
                </p>
                <span className="text-xs font-mono text-primary">{toPersianDigits(Math.round(progress))}٪</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </motion.div>
        )}

        {/* خطا */}
        {error && (
          <Alert variant="destructive">
            <AlertOctagon className="h-4 w-4" />
            <AlertTitle>اسکن ناموفق بود</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* خلاصهٔ کلی */}
        {data && !scanning && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="border-red-200 dark:border-red-900/50">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertOctagon className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-xl font-bold">{toPersianDigits(totalCritical)}</p>
                  <p className="text-[11px] text-muted-foreground">یافتهٔ بحرانی</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-amber-200 dark:border-amber-900/50">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-xl font-bold">{toPersianDigits(totalWarning)}</p>
                  <p className="text-[11px] text-muted-foreground">هشدار</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center">
                  <ListChecks className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                </div>
                <div>
                  <p className="text-xl font-bold">{toPersianDigits(data.summary.info)}</p>
                  <p className="text-[11px] text-muted-foreground">یافتهٔ اطلاعی</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <Wrench className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-xl font-bold">{toPersianDigits(totalFixable)}</p>
                  <p className="text-[11px] text-muted-foreground">قابل اصلاح خودکار</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* حالت خالی — قبل از اولین اسکن */}
        {!data && !scanning && !error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="border-dashed">
              <CardContent className="py-16 flex flex-col items-center text-center gap-4">
                <div className="relative">
                  <div className="h-20 w-20 rounded-2xl bg-muted flex items-center justify-center">
                    <Bug className="h-10 w-10 text-muted-foreground/50" />
                  </div>
                  <span className="absolute -top-1 -end-1 h-5 w-5 rounded-full bg-primary animate-ping" />
                  <span className="absolute -top-1 -end-1 h-5 w-5 rounded-full bg-primary/30" />
                </div>
                <div>
                  <p className="font-semibold">هنوز اسکنی اجرا نشده است</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-md">
                    ۱۰ شکارچی آماده‌اند تا احراز هویت، API ها، دیتابیس، سئو، کارایی، امنیت، موبایل،
                    خطاها، لینک‌ها و یکپارچگی‌ها را با دادهٔ واقعی بازرسی کنند.
                  </p>
                </div>
                <Button onClick={() => runScan()} disabled={!token} size="lg" className="gap-2">
                  <ScanSearch className="h-4 w-4" />
                  شروع اسکن کامل
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ─── گرید کارت‌های شکارچی ─── */}
        {data && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {data.hunters.map((h, idx) => {
              const meta = HUNTER_META[h.id] || { icon: Bug, desc: "", tone: "bg-muted text-muted-foreground" };
              const Icon = meta.icon;
              const isOpen = expanded === h.id;
              const hasProblem = h.bySeverity.critical + h.bySeverity.warning > 0;
              return (
                <motion.div
                  key={h.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.4) }}
                >
                  <Card
                    className={`h-full transition-all hover:shadow-md cursor-pointer group ${
                      hasProblem ? "border-amber-200/70 dark:border-amber-900/40" : ""
                    } ${!h.ok ? "opacity-70 border-dashed" : ""}`}
                    onClick={() => setExpanded(isOpen ? null : h.id)}
                  >
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`h-9 w-9 shrink-0 rounded-lg flex items-center justify-center ${meta.tone}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">
                              {h.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">{meta.desc}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {h.ok ? (
                            h.bySeverity.critical > 0 ? (
                              <AlertOctagon className="h-4 w-4 text-red-500" />
                            ) : h.bySeverity.warning > 0 ? (
                              <AlertTriangle className="h-4 w-4 text-amber-500" />
                            ) : (
                              <CircleCheck className="h-4 w-4 text-emerald-500" />
                            )
                          ) : (
                            <span className="text-[10px] text-muted-foreground">خطای اجرا</span>
                          )}
                          <ChevronDown
                            className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
                          />
                        </div>
                      </div>

                      {/* شمار یافته‌ها بر اساس شدت */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {h.bySeverity.critical > 0 && (
                          <Badge className={`text-[10px] gap-1 border ${SEVERITY_META.critical.badge}`}>
                            <AlertOctagon className="h-3 w-3" /> {toPersianDigits(h.bySeverity.critical)} بحرانی
                          </Badge>
                        )}
                        {h.bySeverity.warning > 0 && (
                          <Badge className={`text-[10px] gap-1 border ${SEVERITY_META.warning.badge}`}>
                            <AlertTriangle className="h-3 w-3" /> {toPersianDigits(h.bySeverity.warning)} هشدار
                          </Badge>
                        )}
                        {h.bySeverity.info > 0 && (
                          <Badge className={`text-[10px] gap-1 border ${SEVERITY_META.info.badge}`}>
                            <Info className="h-3 w-3" /> {toPersianDigits(h.bySeverity.info)} اطلاع
                          </Badge>
                        )}
                        {h.bySeverity.critical + h.bySeverity.warning + h.bySeverity.info === 0 && (
                          <Badge variant="secondary" className="text-[10px] gap-1">
                            <CircleCheck className="h-3 w-3 text-emerald-500" /> بدون یافته
                          </Badge>
                        )}
                        <span className="text-[10px] text-muted-foreground ms-auto font-mono" dir="ltr">
                          {toPersianDigits(Math.round(h.durationMs / 100) / 10)}s
                        </span>
                      </div>

                      {/* دکمهٔ اصلاح خودکار */}
                      {h.fixableCount > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full gap-1.5 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          disabled={fixing !== null}
                          onClick={(e) => {
                            e.stopPropagation();
                            applyFix(h.id);
                          }}
                        >
                          {fixing === h.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Wrench className="h-3.5 w-3.5" />
                          )}
                          اصلاح خودکار ({toPersianDigits(h.fixableCount)} مورد)
                        </Button>
                      )}

                      {/* لیست یافته‌ها (بازشو) */}
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ScrollArea className="max-h-72 rounded-lg border bg-background/60">
                              <div className="p-2 space-y-2">
                                {h.findings.length === 0 && (
                                  <p className="text-xs text-muted-foreground text-center py-4">
                                    این شکارچی یافته‌ای گزارش نکرد.
                                  </p>
                                )}
                                {h.findings.map((f) => {
                                  const sm = SEVERITY_META[f.severity];
                                  const SmIcon = sm.icon;
                                  return (
                                    <div key={f.id} className="rounded-md border bg-card p-2.5 space-y-1.5">
                                      <div className="flex items-start justify-between gap-2">
                                        <p className="text-xs font-semibold flex items-center gap-1.5 leading-5">
                                          <span className={`inline-block h-1.5 w-1.5 rounded-full shrink-0 mt-1.5 ${sm.dot}`} />
                                          {f.title}
                                        </p>
                                        <Badge className={`text-[9px] shrink-0 border ${sm.badge}`}>
                                          <SmIcon className="h-2.5 w-2.5" />
                                          {sm.label}
                                        </Badge>
                                      </div>
                                      <p className="text-[11px] text-muted-foreground leading-5 whitespace-pre-line">
                                        {f.detail}
                                      </p>
                                      {(f.fixable || f.fixed) && (
                                        <div className="pt-0.5">
                                          {f.fixed ? (
                                            <Badge className="text-[9px] gap-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                              <CheckCircle2 className="h-2.5 w-2.5" /> اصلاح شد
                                            </Badge>
                                          ) : (
                                            <Badge variant="outline" className="text-[9px] gap-1">
                                              <Wrench className="h-2.5 w-2.5" /> قابل اصلاح خودکار
                                            </Badge>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </ScrollArea>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
