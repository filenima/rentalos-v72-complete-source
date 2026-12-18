"use client";

// ════════════════════════════════════════════════════════════════
// AtRiskTab — رادار ریزش (v8-admin) — مرکز هشدار زودهنگام Churn
// ----------------------------------------------------------------
// هر سازمانِ در معرض خطر با امتیاز ۰–۱۰۰، دلیل‌های خطر، و اقدام
// پیشنهادی. داده از GET /api/platform/at-risk (محاسبهٔ سمت سرور).
// اقدامات سریع: ارسال پیام + مشاهدهٔ سازمان + تمدید تست.
// ════════════════════════════════════════════════════════════════

import * as React from "react";
import {
  Radar,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Flame,
  TrendingDown,
  Eye,
  Mail,
  CalendarClock,
  ShieldAlert,
  FileText,
  Users2,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/lib/persian";
import { TabCardsSkeleton, TabError, TabListSkeleton } from "@/components/views/superadmin/tab-states";

interface AtRiskTenant {
  id: string;
  name: string;
  plan: string;
  status: string;
  createdAt: string;
  riskScore: number;
  riskLevel: "high" | "medium" | "low";
  reasons: string[];
  daysSinceLastLogin: number | null;
  userCount: number;
  trialDaysLeft: number | null;
  licenseStatus: string | null;
  recentDocs: number;
  suggestedAction: string;
}

interface AtRiskData {
  summary: { total: number; high: number; medium: number; low: number };
  tenants: AtRiskTenant[];
}

const PLAN_LABELS: Record<string, string> = {
  starter: "پایه",
  basic: "پایه",
  business: "تجاری",
  pro: "حرفه‌ای",
  enterprise: "سازمانی",
  accountant: "حسابدار",
};

export function AtRiskTab({ token }: { token: string }) {
  const [data, setData] = React.useState<AtRiskData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "high" | "medium">("all");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/platform/at-risk", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: "no-store",
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "خطا در دریافت داده");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطای شبکه");
    } finally {
      setLoading(false);
    }
  }, [token]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const list = (data?.tenants ?? []).filter((t) =>
    filter === "all" ? true : t.riskLevel === filter
  );

  return (
    <div className="space-y-4" dir="rtl">
      {/* هدر + خلاصه */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/15 to-red-500/15">
            <Radar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold">رادار ریزش — حساب‌های در معرض خطر</h3>
            <p className="text-[11px] text-muted-foreground">
              هشدار زودهنگام بر پایهٔ بی‌فعالتی، پایان تست، لایسنس و استفادهٔ واقعی
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="ms-auto h-8 gap-1.5 text-[12px]">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          به‌روزرسانی
        </Button>
      </div>

      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "کل در معرض خطر", value: data.summary.total, icon: TrendingDown, cls: "text-foreground" },
            { label: "خطر بحرانی", value: data.summary.high, icon: Flame, cls: "text-red-600 dark:text-red-400" },
            { label: "خطر متوسط", value: data.summary.medium, icon: AlertTriangle, cls: "text-amber-600 dark:text-amber-400" },
            { label: "پایش ملایم", value: data.summary.low, icon: Eye, cls: "text-emerald-600 dark:text-emerald-400" },
          ].map(({ label, value, icon: Icon, cls }) => (
            <div key={label} className="rounded-xl border bg-card p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">{label}</span>
                <Icon className={cn("h-4 w-4", cls)} aria-hidden="true" />
              </div>
              <p className={cn("mt-1 text-xl font-extrabold tabular-nums", cls)}>
                {toPersianDigits(value)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* فیلتر */}
      <div className="flex gap-1.5">
        {([
          ["all", "همه"],
          ["high", "بحرانی"],
          ["medium", "متوسط"],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11.5px] font-medium transition",
              filter === k
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ADMIN-UPGRADE — خطای قابل تلاش دوباره به‌جای متن خام */}
      {error && !data && !loading ? (
        <TabError
          onRetry={() => void load()}
          label="دریافت رادار ریزش ناموفق بود"
          hint={error}
          busy={loading}
        />
      ) : loading && !data ? (
        /* ADMIN-UPGRADE — اسکلتون خلاصه + فهرست به‌جای اسپینر */
        <>
          <TabCardsSkeleton count={4} />
          <TabListSkeleton rows={4} />
        </>
      ) : data && list.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
          سازمانی در این دسته نیست — همهٔ حساب‌ها سالم‌اند.
        </p>
      ) : (
        <div className="space-y-2.5">
          {list.map((t) => (
            <div
              key={t.id}
              className={cn(
                "rounded-xl border bg-card p-3.5 transition hover:shadow-sm",
                t.riskLevel === "high" && "border-red-300/60 dark:border-red-800/50",
                t.riskLevel === "medium" && "border-amber-300/60 dark:border-amber-800/50"
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                {/* امتیاز خطر */}
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl font-extrabold",
                    t.riskLevel === "high"
                      ? "bg-red-500/10 text-red-600 dark:text-red-400"
                      : t.riskLevel === "medium"
                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  )}
                  title="امتیاز خطر (۰–۱۰۰)"
                >
                  <span className="text-sm tabular-nums">{toPersianDigits(t.riskScore)}</span>
                  <span className="text-[8px] font-medium opacity-70">خطر</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[13px] font-bold">{t.name}</p>
                    <Badge variant="secondary" className="text-[9.5px]">
                      {PLAN_LABELS[t.plan] ?? t.plan}
                    </Badge>
                    {t.licenseStatus && t.licenseStatus !== "ACTIVE" && (
                      <Badge variant="destructive" className="gap-1 text-[9.5px]">
                        <ShieldAlert className="h-2.5 w-2.5" />
                        لایسنس {t.licenseStatus === "SUSPENDED" ? "معلق" : "منقضی"}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users2 className="h-3 w-3" />
                      {toPersianDigits(t.userCount)} کاربر
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      {t.daysSinceLastLogin === null
                        ? "بدون ورود"
                        : `${toPersianDigits(t.daysSinceLastLogin)} روز از آخرین ورود`}
                    </span>
                    {t.trialDaysLeft !== null && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" />
                        {t.trialDaysLeft > 0
                          ? `${toPersianDigits(t.trialDaysLeft)} روز تا پایان تست`
                          : "تست تمام شده"}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {toPersianDigits(t.recentDocs)} فاکتور در ۷ روز
                    </span>
                  </div>
                </div>
              </div>

              {/* دلایل خطر */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {t.reasons.map((r) => (
                  <span
                    key={r}
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
                  >
                    <AlertTriangle className="h-2.5 w-2.5 text-amber-500" />
                    {r}
                  </span>
                ))}
              </div>

              {/* اقدام پیشنهادی */}
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/[0.04] p-2.5">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                <div className="flex-1">
                  <p className="text-[11px] leading-5 text-foreground/85">{t.suggestedAction}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 shrink-0 gap-1 text-[10.5px]"
                  onClick={() => {
                    // پرش به تب پیام‌های گروهی با نام سازمان پیش‌پرشده (اگر موجود باشد)
                    window.dispatchEvent(
                      new CustomEvent("superadmin:send-message", { detail: { tenantName: t.name } })
                    );
                  }}
                >
                  <Mail className="h-3 w-3" />
                  پیام
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
