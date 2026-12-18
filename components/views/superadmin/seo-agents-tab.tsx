"use client";

// ============ رنتال — تب «ایجنت‌های سئو» (پنل سوپرادمین) ============
// ۵ ایجنت تحلیلگر سئو که واقعاً روی دیتابیس/فایل‌سیستم/HTTP اجرا می‌شوند:
//   • گیج دایره‌ای امتیاز کل (میانگین وزنی) + دکمهٔ «اجرای تحلیل کامل»
//   • ۵ کارت ایجنت با گیج امتیاز، برداشت‌ها (wins)، مشکلات و اکشن‌ها
//   • بازشدن جزئیات هر ایجنت + دکمهٔ اجرای اکشن‌های ممکن (تکمیل متا)
// API: GET/POST /api/platform/seo-agents
// ----------------------------------------------------------------------------

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSearch,
  Settings2,
  MapPin,
  Lightbulb,
  Award,
  RefreshCw,
  Loader2,
  ChevronDown,
  Sparkles,
  Trophy,
  AlertTriangle,
  Info,
  AlertOctagon,
  Zap,
  Clock,
  Bot,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toJalali } from "@/lib/persian";

// ─── انواع ───
type Severity = "critical" | "warning" | "info";

interface AgentIssue {
  severity: Severity;
  text: string;
}

interface AgentAction {
  id: string;
  label: string;
  applies: boolean;
}

interface WorstPost {
  slug: string;
  title: string;
  score: number;
  problems?: string[];
}

interface AgentData {
  id: string;
  name: string;
  icon: string;
  score: number;
  summary: string;
  wins: string[];
  issues: AgentIssue[];
  actions: AgentAction[];
  worstPosts?: WorstPost[];
}

interface AnalysisData {
  analyzedAt: string;
  durationMs: number;
  overallScore: number;
  agents: AgentData[];
}

const AGENT_ICONS: Record<string, LucideIcon> = {
  "on-page": FileSearch,
  technical: Settings2,
  "geo-local": MapPin,
  "content-strategy": Lightbulb,
  authority: Award,
};

const SEVERITY_META: Record<Severity, { label: string; icon: LucideIcon; badge: string }> = {
  critical: { label: "بحرانی", icon: AlertOctagon, badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800" },
  warning: { label: "هشدار", icon: AlertTriangle, badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800" },
  info: { label: "فرصت", icon: Info, badge: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 border-sky-200 dark:border-sky-800" },
};

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-500";
  if (score >= 60) return "text-sky-500";
  if (score >= 40) return "text-amber-500";
  return "text-red-500";
}
function scoreStroke(score: number): string {
  if (score >= 80) return "#10b981";
  if (score >= 60) return "#0ea5e9";
  if (score >= 40) return "#f59e0b";
  return "#ef4444";
}

/** گیج دایره‌ای امتیاز (SVG) */
function ScoreGauge({ score, size = 56, stroke = 6, label }: { score: number; size?: number; stroke?: number; label?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.min(100, Math.max(0, score)) / 100) * c;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="stroke-muted" fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          stroke={scoreStroke(score)}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: off }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-bold leading-none ${scoreColor(score)}`} style={{ fontSize: size / 4 }}>
          {toPersianDigits(score)}
        </span>
        {label && <span className="text-[8px] text-muted-foreground mt-0.5">از ۱۰۰</span>}
      </div>
    </div>
  );
}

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
export function SeoAgentsTab({ token }: { token?: string }) {
  const { toast } = useToast();
  const [data, setData] = React.useState<AnalysisData | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [acting, setActing] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const runAnalysis = React.useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/platform/seo-agents", token);
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.error || `خطای ${res.status}`);
      setData(json.data as AnalysisData);
      toast({
        title: "تحلیل کامل شد",
        description: `امتیاز کل سلامت سئو: ${toPersianDigits(json.data.overallScore)} از ۱۰۰`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در اجرای تحلیل");
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  const applyAction = React.useCallback(
    async (agentId: string, actionId: string) => {
      if (!token) return;
      setActing(`${agentId}:${actionId}`);
      try {
        const res = await apiFetch("/api/platform/seo-agents", token, {
          method: "POST",
          body: JSON.stringify({ agent: agentId, action: actionId }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) throw new Error(json?.error || `خطای ${res.status}`);
        toast({ title: "اکشن اجرا شد", description: json.message || "" });
        await runAnalysis(); // تازه‌سازی امتیازها
      } catch (e) {
        toast({ title: "خطا در اجرای اکشن", description: e instanceof Error ? e.message : "", variant: "destructive" });
      } finally {
        setActing(null);
      }
    },
    [token, toast, runAnalysis]
  );

  return (
    <div className="space-y-6">
      {/* ─── هدر ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              ایجنت‌های سئو
              <Badge variant="secondary" className="text-[10px]">
                {toPersianDigits(5)} ایجنت
              </Badge>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              تحلیل زندهٔ آن‌پیج، تکنیکال، GEO، استراتژی محتوا و اعتبار — با محاسبهٔ واقعی از دیتابیس
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {data?.analyzedAt && (
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              آخرین تحلیل: {toJalali(new Date(data.analyzedAt))}
            </span>
          )}
          <Button onClick={runAnalysis} disabled={loading || !token} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            {loading ? "در حال تحلیل…" : data ? "تحلیل دوباره" : "اجرای تحلیل کامل"}
          </Button>
        </div>
      </div>

      {/* خطا */}
      {error && (
        <Alert variant="destructive">
          <AlertOctagon className="h-4 w-4" />
          <AlertTitle>تحلیل ناموفق بود</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* حالت خالی */}
      {!data && !loading && !error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="border-dashed">
            <CardContent className="py-16 flex flex-col items-center text-center gap-4">
              <div className="relative">
                <div className="h-20 w-20 rounded-2xl bg-muted flex items-center justify-center">
                  <Bot className="h-10 w-10 text-muted-foreground/50" />
                </div>
                <span className="absolute -top-1 -end-1 flex h-5 w-5">
                  <span className="absolute h-full w-full rounded-full bg-emerald-500 opacity-40 animate-ping" />
                  <span className="h-5 w-5 rounded-full bg-emerald-500/30" />
                </span>
              </div>
              <div>
                <p className="font-semibold">ایجنت‌ها در انتظار فرمان شما هستند</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  ۵ ایجنت تخصصی، محتوای منتشرشده، سایت‌مپ، صفحات شهرها، ۳۰ کلیدواژهٔ صنعت اجاره و
                  کانال‌های اعتبارسازی را عمیقاً بررسی می‌کنند و امتیاز واقعی می‌دهند.
                </p>
              </div>
              <Button onClick={runAnalysis} disabled={!token} size="lg" className="gap-2">
                <Sparkles className="h-4 w-4" />
                اجرای تحلیل کامل
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── امتیاز کل + کارت‌های ایجنت ─── */}
      {data && (
        <>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="overflow-hidden">
              <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-5">
                <ScoreGauge score={data.overallScore} size={96} stroke={9} label />
                <div className="flex-1 min-w-0 text-center sm:text-start">
                  <p className="font-bold">امتیاز کل سلامت سئو</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-6">
                    میانگین وزنی ۵ ایجنت — آن‌پیج ۳۰٪ · تکنیکال ۲۰٪ · GEO ۲۰٪ · محتوا ۲۰٪ · اعتبار ۱۰٪
                    {" · "}
                    <span className="font-mono" dir="ltr">
                      {toPersianDigits(Math.round(data.durationMs / 100) / 10)}s
                    </span>
                  </p>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mt-3">
                    {data.agents.map((a) => {
                      const Icon = AGENT_ICONS[a.id] || Bot;
                      return (
                        <Badge key={a.id} variant="outline" className="gap-1 text-[10px]">
                          <Icon className="h-3 w-3" />
                          {a.name}: {toPersianDigits(a.score)}
                        </Badge>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <div className="grid gap-3 lg:grid-cols-2">
            {data.agents.map((agent, idx) => {
              const Icon = AGENT_ICONS[agent.icon] || AGENT_ICONS[agent.id] || Bot;
              const isOpen = expanded === agent.id;
              const applicable = agent.actions.filter((a) => a.applies);
              return (
                <motion.div
                  key={agent.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.06, 0.35) }}
                  className={isOpen ? "lg:col-span-2" : ""}
                >
                  <Card className="h-full transition-all hover:shadow-md">
                    <CardContent className="p-4 space-y-3">
                      {/* سربرگ کارت */}
                      <div
                        className="flex items-center gap-3 cursor-pointer"
                        onClick={() => setExpanded(isOpen ? null : agent.id)}
                      >
                        <ScoreGauge score={agent.score} size={56} stroke={6} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold flex items-center gap-1.5">
                            <Icon className="h-4 w-4 text-primary" />
                            {agent.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground leading-5 mt-0.5 line-clamp-2">
                            {agent.summary}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </div>

                      {/* نشان‌های سریع */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {agent.wins.length > 0 && (
                          <Badge className="text-[10px] gap-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <Trophy className="h-3 w-3" /> {toPersianDigits(agent.wins.length)} نقطهٔ قوت
                          </Badge>
                        )}
                        {agent.issues.length > 0 && (
                          <Badge className="text-[10px] gap-1 bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            <AlertTriangle className="h-3 w-3" /> {toPersianDigits(agent.issues.length)} مورد بهبود
                          </Badge>
                        )}
                        {applicable.length > 0 && (
                          <Badge className="text-[10px] gap-1 bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                            <Zap className="h-3 w-3" /> اکشن خودکار موجود
                          </Badge>
                        )}
                      </div>

                      {/* جزئیات بازشو */}
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="grid gap-3 md:grid-cols-2 pt-1">
                              {/* نقاط قوت */}
                              <div className="rounded-lg border bg-card p-3">
                                <p className="text-xs font-semibold flex items-center gap-1.5 mb-2 text-emerald-600 dark:text-emerald-400">
                                  <Trophy className="h-3.5 w-3.5" /> نقاط قوت
                                </p>
                                {agent.wins.length === 0 ? (
                                  <p className="text-[11px] text-muted-foreground">نقطه قوت خاصی ثبت نشده است.</p>
                                ) : (
                                  <ul className="space-y-1.5">
                                    {agent.wins.map((w, i) => (
                                      <li key={i} className="text-[11px] leading-5 flex items-start gap-1.5">
                                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                                        {w}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>

                              {/* مشکلات */}
                              <div className="rounded-lg border bg-card p-3">
                                <p className="text-xs font-semibold flex items-center gap-1.5 mb-2 text-amber-600 dark:text-amber-400">
                                  <AlertTriangle className="h-3.5 w-3.5" /> موارد بهبود
                                </p>
                                {agent.issues.length === 0 ? (
                                  <p className="text-[11px] text-muted-foreground">مشکلی یافت نشد — عالی!</p>
                                ) : (
                                  <ul className="space-y-1.5">
                                    {agent.issues.map((iss, i) => {
                                      const sm = SEVERITY_META[iss.severity];
                                      const SmIcon = sm.icon;
                                      return (
                                        <li key={i} className="text-[11px] leading-5 flex items-start gap-1.5">
                                          <Badge className={`text-[9px] shrink-0 mt-0.5 h-fit border ${sm.badge}`}>
                                            <SmIcon className="h-2.5 w-2.5" />
                                            {sm.label}
                                          </Badge>
                                          <span className="min-w-0">{iss.text}</span>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>

                              {/* بدترین محتواها (فقط ایجنت آن‌پیج) */}
                              {agent.id === "on-page" && (agent.worstPosts?.length ?? 0) > 0 && (
                                <div className="rounded-lg border bg-card p-3 md:col-span-2">
                                  <p className="text-xs font-semibold mb-2">
                                    ۲۰ محتوای ضعیف‌تر (امتیاز صعودی)
                                  </p>
                                  <ScrollArea className="max-h-56">
                                    <div className="space-y-1.5 pe-2">
                                      {agent.worstPosts!.map((p) => (
                                        <div
                                          key={p.slug}
                                          className="flex items-center gap-2 rounded-md border bg-background/60 px-2.5 py-1.5"
                                        >
                                          <span className={`text-[11px] font-bold font-mono w-8 text-center ${scoreColor(p.score)}`}>
                                            {toPersianDigits(p.score)}
                                          </span>
                                          <span className="text-[11px] truncate flex-1" dir="rtl">
                                            {p.title}
                                          </span>
                                          <span className="text-[10px] text-muted-foreground font-mono shrink-0 hidden sm:inline" dir="ltr">
                                            /{p.slug}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </ScrollArea>
                                </div>
                              )}

                              {/* اکشن‌ها */}
                              {agent.actions.length > 0 && (
                                <div className="md:col-span-2 flex flex-wrap gap-2 pt-1">
                                  {agent.actions.map((act) => {
                                    const key = `${agent.id}:${act.id}`;
                                    const busy = acting === key;
                                    return (
                                      <Button
                                        key={act.id}
                                        size="sm"
                                        variant={act.applies ? "default" : "outline"}
                                        className="gap-1.5"
                                        disabled={!act.applies || busy}
                                        title={act.applies ? "اجرا می‌شود" : "راهنما — اکشن دستی/گزارشی"}
                                        onClick={() => applyAction(agent.id, act.id)}
                                      >
                                        {busy ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : act.applies ? (
                                          <Zap className="h-3.5 w-3.5" />
                                        ) : (
                                          <Info className="h-3.5 w-3.5" />
                                        )}
                                        {act.label}
                                      </Button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
