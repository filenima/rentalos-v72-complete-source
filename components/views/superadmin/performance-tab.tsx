"use client";

// ════════════════════════════════════════════════════════════════
// تب «بهینه‌سازی و سرعت» (ADMIN-UPGRADE) — اتاق کنترل کارایی پلتفرم
// ----------------------------------------------------------------
//  • سنجه‌های زندهٔ فرایند Node از /api/health/detailed: زمان پاسخ،
//    آپ‌تایم، حافظهٔ هیپ/RSS، تأخیر دیتابیس — با اسکلتون و تلاش دوباره
//  • «سنجش زندهٔ مسیرها»: اندازه‌گیری client-side زمان پاسخ ۴ مسیر
//    کلیدی (سلامت، صفحهٔ اصلی، حضور آنلاین، مرکز اقدام‌ها) با نمودار
//    میله‌ای کوچک از ۵ سنجش اخیر + کدگذاری رنگی سبز/کهربایی/قرمز
//  • ترکیب (بدون بازنویسی) اجزای موجود:
//      - SlowQueriesPanel — ردیاب کوئری‌های کند دیتابیس
//      - SecurityHeadersWidget — امتیاز هدرهای امنیتی (سرعت+امنیت)
//      - StatusStrip — نوار وضعیت زندهٔ سرور و ساعت تهران
//  همهٔ اعداد واقعی‌اند؛ هیچ دادهٔ نمایشی وجود ندارد.
// ════════════════════════════════════════════════════════════════

import * as React from "react";
import {
        Gauge,
        Timer,
        MemoryStick,
        Database as DatabaseIcon,
        HeartPulse,
        RefreshCw,
        Loader2,
        Server,
        HardDrive,
        Activity as ActivityIcon,
        Cpu,
        AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toPersianDigits, formatNumber } from "@/lib/persian";
// اجزای موجود — فقط ترکیب می‌شوند (بدون بازنویسی)
import { SlowQueriesPanel } from "@/components/views/superadmin/slow-queries-panel";
import { SecurityHeadersWidget } from "@/components/views/superadmin/security-headers-widget";
import { StatusStrip } from "@/components/views/superadmin/status-strip";

// ─── انواع ───
interface DetailedHealthShape {
        status?: string;
        responseTimeMs?: number;
        uptimeSeconds?: number;
        nodeVersion?: string;
        memory?: { rssMB?: number; heapUsedMB?: number; heapTotalMB?: number };
        services?: { database?: { status?: string; latencyMs?: number } };
}

/** نتیجهٔ یک سنجش مسیر */
interface ProbeResult {
        ms: number | null;
        ok: boolean;
}

/** یک مسیر قابل‌سنجش — بدون/با توکن */
interface ProbeTarget {
        key: string;
        label: string;
        path: string;
        auth: boolean;
}

const FETCH_TIMEOUT_MS = 12_000;
const PROBE_HISTORY = 5;

const PROBE_TARGETS: ProbeTarget[] = [
        { key: "health", label: "سلامت عمومی", path: "/api/health", auth: false },
        { key: "home", label: "صفحهٔ اصلی سایت", path: "/?__perf=1", auth: false },
        { key: "presence", label: "حضور کاربران", path: "/api/platform/presence", auth: true },
        { key: "action", label: "مرکز اقدام‌ها", path: "/api/platform/action-center", auth: true },
];

// ─── ابزارها ───
/** fetch با تایم‌اوت — هرگز پرتاب نمی‌کند */
async function fetchJson<T>(path: string, init?: RequestInit): Promise<T | null> {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
        try {
                const res = await fetch(path, { ...init, signal: ctrl.signal });
                if (!res.ok) return null;
                return (await res.json().catch(() => null)) as T | null;
        } catch {
                return null;
        } finally {
                clearTimeout(timer);
        }
}

/** آپ‌تایم → متن فارسی خوانا */
function formatUptimeFa(seconds: number): string {
        if (!Number.isFinite(seconds) || seconds <= 0) return "—";
        const d = Math.floor(seconds / 86400);
        const h = Math.floor((seconds % 86400) / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        if (d > 0) return `${toPersianDigits(d)} روز و ${toPersianDigits(h)} ساعت`;
        if (h > 0) return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
        return `${toPersianDigits(m)} دقیقه`;
}

/** رنگ زمان پاسخ — سبز < ۳۰۰ms، کهربایی < ۱۰۰۰ms، قرمز بالاتر */
function latencyToneClass(ms: number | null | undefined): string {
        if (ms == null || !Number.isFinite(ms)) return "text-muted-foreground";
        if (ms < 300) return "text-success";
        if (ms < 1000) return "text-warning";
        return "text-destructive";
}

// ═══════════════ کامپوننت اصلی ═══════════════
export function PerformanceTab({ token }: { token: string }) {
        // ─── ① سنجه‌های فرایند از /api/health/detailed ───
        const [health, setHealth] = React.useState<DetailedHealthShape | null>(null);
        const [healthLoading, setHealthLoading] = React.useState(true);
        const [healthError, setHealthError] = React.useState(false);

        const loadHealth = React.useCallback(async () => {
                setHealthLoading(true);
                const json = await fetchJson<DetailedHealthShape>("/api/health/detailed", {
                        headers: { Authorization: `Bearer ${token}` },
                });
                if (json) {
                        setHealth(json);
                        setHealthError(false);
                } else {
                        setHealthError(true);
                }
                setHealthLoading(false);
        }, [token]);

        React.useEffect(() => {
                void loadHealth();
        }, [loadHealth]);

        // ─── ② سنجش زندهٔ مسیرها (client-side) ───
        // تاریخچهٔ هر مسیر: آرایهٔ ProbeResult (جدیدترین آخر)
        const [probes, setProbes] = React.useState<Record<string, ProbeResult[]>>({});
        const [probing, setProbing] = React.useState(false);

        const runProbes = React.useCallback(async () => {
                setProbing(true);
                const headers = { Authorization: `Bearer ${token}` };
                const results: Record<string, ProbeResult[]> = {};
                await Promise.all(
                        PROBE_TARGETS.map(async (t) => {
                                const t0 = performance.now();
                                let ms: number | null = null;
                                let ok = false;
                                try {
                                        const res = await fetch(t.path, {
                                                headers: t.auth ? headers : undefined,
                                                cache: "no-store",
                                                signal: AbortSignal.timeout(10_000),
                                        });
                                        ms = Math.round(performance.now() - t0);
                                        ok = res.ok;
                                } catch {
                                        ms = Math.round(performance.now() - t0);
                                        ok = false;
                                }
                                // فقط پاسخ JSON معتبر را «موفق» می‌شماریم (صفحهٔ اصلی HTML است — ok کافی است)
                                results[t.key] = [{ ms, ok }];
                        })
                );
                // ادغام با تاریخچهٔ قبلی (حداکثر PROBE_HISTORY مورد)
                setProbes((prev) => {
                        const next: Record<string, ProbeResult[]> = { ...prev };
                        for (const t of PROBE_TARGETS) {
                                const history = [...(prev[t.key] || []), ...(results[t.key] || [])];
                                next[t.key] = history.slice(-PROBE_HISTORY);
                        }
                        return next;
                });
                setProbing(false);
        }, [token]);

        React.useEffect(() => {
                void runProbes();
        }, [runProbes]);

        // ─── سنجه‌های مشتق ───
        const heapPct =
                health?.memory && health.memory.heapTotalMB && health.memory.heapTotalMB > 0
                        ? Math.round(((health.memory.heapUsedMB ?? 0) / health.memory.heapTotalMB) * 100)
                        : null;

        const metricCards: {
                icon: React.ElementType;
                label: string;
                value: string;
                sub: string;
                tone?: string;
        }[] = [
                {
                        icon: Timer,
                        label: "زمان پاسخ سرور",
                        value: health?.responseTimeMs != null ? `${toPersianDigits(Math.round(health.responseTimeMs))} ms` : "—",
                        sub: "از /api/health/detailed",
                        tone: latencyToneClass(health?.responseTimeMs),
                },
                {
                        icon: DatabaseIcon,
                        label: "تأخیر دیتابیس",
                        value:
                                health?.services?.database?.latencyMs != null
                                        ? `${toPersianDigits(Math.round(health.services.database.latencyMs))} ms`
                                        : "—",
                        sub: health?.services?.database?.status === "up" ? "اتصال برقرار است" : "وضعیت نامشخص",
                        tone: latencyToneClass(health?.services?.database?.latencyMs),
                },
                {
                        icon: MemoryStick,
                        label: "حافظهٔ هیپ فرایند",
                        value: health?.memory ? `${toPersianDigits(Math.round(health.memory.heapUsedMB ?? 0))} MB` : "—",
                        sub:
                                heapPct != null
                                        ? `${toPersianDigits(heapPct)}٪ از ${toPersianDigits(Math.round(health?.memory?.heapTotalMB ?? 0))} مگابایت`
                                        : "از مجموع هیپ",
                        tone: heapPct != null && heapPct > 85 ? "text-warning" : undefined,
                },
                {
                        icon: HardDrive,
                        label: "حافظهٔ کل فرایند (RSS)",
                        value: health?.memory?.rssMB != null ? `${toPersianDigits(Math.round(health.memory.rssMB))} MB` : "—",
                        sub: "مصرف واقعی سیستم‌عامل",
                },
        ];

        return (
                <div className="space-y-4">
                        {/* ═══ سربرگ ═══ */}
                        <Card>
                                <CardContent className="p-4 sm:p-6">
                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                                <div className="min-w-0 space-y-1.5">
                                                        <h2 className="flex items-center gap-2 text-base font-extrabold">
                                                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                                        <Gauge className="h-4.5 w-4.5" aria-hidden="true" />
                                                                </span>
                                                                بهینه‌سازی و سرعت
                                                        </h2>
                                                        <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                                                                اتاق کنترل کارایی پلتفرم — سنجه‌های زندهٔ سرور، سنجش واقعی زمان پاسخ مسیرهای کلیدی از
                                                                مرورگر شما، ردیابی کوئری‌های کند دیتابیس و امتیاز هدرهای امنیتی، همه در یک نما.
                                                        </p>
                                                </div>
                                                {/* نوار وضعیت زندهٔ سرور + ساعت تهران (کامپوننت موجود) */}
                                                <div className="flex items-center gap-2">
                                                        <StatusStrip />
                                                        <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="h-8 px-2.5 text-[11px] gap-1.5 shrink-0"
                                                                onClick={() => {
                                                                        void loadHealth();
                                                                        void runProbes();
                                                                }}
                                                                disabled={healthLoading || probing}
                                                        >
                                                                {healthLoading || probing ? (
                                                                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                                                ) : (
                                                                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                                                )}
                                                                به‌روزرسانی سنجه‌ها
                                                        </Button>
                                                </div>
                                        </div>
                                </CardContent>
                        </Card>

                        {/* ═══ ① چهار سنجهٔ زندهٔ فرایند ═══ */}
                        {healthError && !health ? (
                                <Card>
                                        <CardContent className="p-6">
                                                <div className="flex flex-col items-center justify-center gap-3 text-center py-6">
                                                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                                                                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                                                        </span>
                                                        <div>
                                                                <p className="text-sm font-bold">دریافت سنجه‌های سرور ناموفق بود</p>
                                                                <p className="text-[11px] text-muted-foreground mt-1">
                                                                        اتصال به /api/health/detailed برقرار نشد — توکن یا سرور را بررسی کنید.
                                                                </p>
                                                        </div>
                                                        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => void loadHealth()}>
                                                                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                                                تلاش دوباره
                                                        </Button>
                                                </div>
                                        </CardContent>
                                </Card>
                        ) : (
                                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="list" aria-label="سنجه‌های زندهٔ سرور">
                                        {metricCards.map((m) => {
                                                const Icon = m.icon;
                                                return (
                                                        <Card key={m.label} role="listitem" className="card-hover">
                                                                <CardContent className="p-4">
                                                                        {healthLoading && !health ? (
                                                                                <div className="space-y-2.5">
                                                                                        <Skeleton className="h-8 w-8 rounded-lg" />
                                                                                        <Skeleton className="h-4 w-20" />
                                                                                        <Skeleton className="h-7 w-16" />
                                                                                        <Skeleton className="h-2.5 w-24" />
                                                                                </div>
                                                                        ) : (
                                                                                <>
                                                                                        <div className="flex items-center gap-2 mb-2.5">
                                                                                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                                                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                                                                                </span>
                                                                                                <p className="text-[11px] font-medium text-muted-foreground truncate">{m.label}</p>
                                                                                        </div>
                                                                                        <p className={cn("text-2xl font-extrabold leading-none tracking-tight tnum", m.tone)}>
                                                                                                {m.value}
                                                                                        </p>
                                                                                        <p className="text-[10px] text-muted-foreground mt-1.5 truncate">{m.sub}</p>
                                                                                </>
                                                                        )}
                                                                </CardContent>
                                                        </Card>
                                                );
                                        })}
                                </div>
                        )}

                        {/* ═══ ② سنجش زندهٔ مسیرها از مرورگر ═══ */}
                        <Card>
                                <CardHeader className="pb-2">
                                        <CardTitle className="flex items-center gap-2 text-sm">
                                                <ActivityIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                                                سنجش زندهٔ مسیرهای کلیدی
                                        </CardTitle>
                                        <CardDescription className="text-xs">
                                                زمان پاسخ واقعی که کاربر تجربه می‌کند — اندازه‌گیری از مرورگر شما، در همین لحظه
                                        </CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                        <div className="overflow-x-auto">
                                                <table className="w-full text-xs" dir="rtl">
                                                        <thead>
                                                                <tr className="border-b border-border bg-muted/40">
                                                                        <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">مسیر</th>
                                                                        <th className="px-4 py-2.5 text-center font-medium text-muted-foreground">آخرین سنجش</th>
                                                                        <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">روند ۵ سنجش اخیر</th>
                                                                        <th className="px-4 py-2.5 text-end font-medium text-muted-foreground">وضعیت</th>
                                                                </tr>
                                                        </thead>
                                                        <tbody>
                                                                {PROBE_TARGETS.map((t) => {
                                                                        const history = probes[t.key] || [];
                                                                        const last = history[history.length - 1];
                                                                        const worst = Math.max(150, ...history.map((h) => h.ms ?? 0));
                                                                        return (
                                                                                <tr key={t.key} className="border-b border-border/50 last:border-0">
                                                                                        <td className="px-4 py-3">
                                                                                                <p className="font-medium">{t.label}</p>
                                                                                                <code className="text-[10px] font-mono text-muted-foreground" dir="ltr">
                                                                                                        {t.path}
                                                                                                </code>
                                                                                        </td>
                                                                                        <td className="px-4 py-3 text-center">
                                                                                                {probing && history.length === 0 ? (
                                                                                                        <Loader2 className="h-3.5 w-3.5 animate-spin mx-auto text-muted-foreground" aria-hidden="true" />
                                                                                                ) : (
                                                                                                        <span className={cn("text-sm font-extrabold tnum", latencyToneClass(last?.ms))}>
                                                                                                                {last?.ms != null ? `${toPersianDigits(last.ms)} ms` : "—"}
                                                                                                        </span>
                                                                                                )}
                                                                                        </td>
                                                                                        <td className="px-4 py-3">
                                                                                                {/* نمودار میله‌ای افقی کوچک از ۵ سنجش اخیر */}
                                                                                                <div className="flex items-end gap-1 h-8" dir="ltr" aria-hidden="true">
                                                                                                        {history.length === 0
                                                                                                                ? Array.from({ length: PROBE_HISTORY }).map((_, i) => (
                                                                                                                                <span key={i} className="w-3 rounded-sm bg-muted" style={{ height: "20%" }} />
                                                                                                                  ))
                                                                                                                : Array.from({ length: PROBE_HISTORY }).map((_, i) => {
                                                                                                                                const h = history[i];
                                                                                                                                if (!h || h.ms == null) {
                                                                                                                                        return <span key={i} className="w-3 rounded-sm bg-muted" style={{ height: "15%" }} />;
                                                                                                                                }
                                                                                                                                const pct = Math.max(12, Math.round((h.ms / worst) * 100));
                                                                                                                                const tone = h.ms < 300 ? "bg-success/70" : h.ms < 1000 ? "bg-warning/70" : "bg-destructive/70";
                                                                                                                                return (
                                                                                                                                        <span
                                                                                                                                                key={i}
                                                                                                                                                className={cn("w-3 rounded-sm transition-all", tone, !h.ok && "opacity-40")}
                                                                                                                                                style={{ height: `${pct}%` }}
                                                                                                                                        />
                                                                                                                                );
                                                                                                                  })}
                                                                                                </div>
                                                                                        </td>
                                                                                        <td className="px-4 py-3 text-end">
                                                                                                {last == null ? (
                                                                                                        <span className="text-[10px] text-muted-foreground">در انتظار سنجش</span>
                                                                                                ) : last.ok ? (
                                                                                                        <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[10px] font-bold text-success">
                                                                                                                سالم
                                                                                                        </span>
                                                                                                ) : (
                                                                                                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-[10px] font-bold text-destructive">
                                                                                                                ناموفق
                                                                                                        </span>
                                                                                                )}
                                                                                        </td>
                                                                                </tr>
                                                                        );
                                                                })}
                                                        </tbody>
                                                </table>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5">
                                                <p className="text-[10px] text-muted-foreground">
                                                        سبز: زیر ۳۰۰ میلی‌ثانیه · کهربایی: زیر ۱ ثانیه · قرمز: کندتر — مبنای رنگ همان تجربهٔ واقعی کاربر است
                                                </p>
                                                <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-7 px-2.5 text-[11px] gap-1.5"
                                                        onClick={() => void runProbes()}
                                                        disabled={probing}
                                                >
                                                        {probing ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Server className="h-3 w-3" aria-hidden="true" />}
                                                        سنجش مجدد
                                                </Button>
                                        </div>
                                </CardContent>
                        </Card>

                        {/* ═══ ③ ردیاب کوئری‌های کند دیتابیس (کامپوننت موجود) ═══ */}
                        <section aria-label="کوئری‌های کند دیتابیس">
                                <SlowQueriesPanel token={token} />
                        </section>

                        {/* ═══ ④ امتیاز هدرهای امنیتی — بر سرعت و امنیت deliver اثر دارد (کامپوننت موجود) ═══ */}
                        <section aria-label="امتیاز هدرهای امنیتی">
                                <SecurityHeadersWidget token={token} />
                        </section>

                        {/* ═══ پانوشت: خلاصهٔ فرایند ═══ */}
                        <Card>
                                <CardContent className="p-4">
                                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-muted-foreground">
                                                <span className="inline-flex items-center gap-1.5">
                                                        <HeartPulse className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                                                        وضعیت: {health?.status === "healthy" ? "سالم" : health?.status || "نامشخص"}
                                                </span>
                                                {health?.uptimeSeconds != null && (
                                                        <span className="inline-flex items-center gap-1.5 tnum">
                                                                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                                                                آپ‌تایم: {formatUptimeFa(health.uptimeSeconds)}
                                                        </span>
                                                )}
                                                {health?.nodeVersion && (
                                                        <span className="inline-flex items-center gap-1.5" dir="ltr">
                                                                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                                                                Node v{health.nodeVersion}
                                                        </span>
                                                )}
                                                {heapPct != null && (
                                                        <span className="inline-flex items-center gap-1.5 tnum">
                                                                <MemoryStick className="h-3.5 w-3.5" aria-hidden="true" />
                                                                هیپ: {formatNumber(heapPct)}٪
                                                        </span>
                                                )}
                                        </div>
                                </CardContent>
                        </Card>
                </div>
        );
}
