"use client";

// ═══════════════════════════════════════════════════════════════════
// داشبورد سوپرادمین — «مرکز فرماندهی» پرمیوم (ADMIN-UPGRADE)
// -------------------------------------------------------------------
// بازطراحی کامل داشبورد به‌عنوان اتاق فرمان پلتفرم:
//  ① هدر قهرمان: بنر گرادیانی برند + تاریخ/ساعت زندهٔ جلالی + قرص وضعیت
//     پلتفرم + دکمه‌های اقدام سریع (رفرش، تیکت‌ها، وبلاگ، سلامت، سئو)
//  ② ردیف ۶ KPI: شمارش انیمیشنی (requestAnimationFrame)، نشان دلتای
//     هفتگی (▲/▼)، اسپارک‌لاین SVG هفتگی و کاشی آیکون گرادیانی
//  ③ نمودار روند درآمد/ثبت‌نام با سوییچر بازهٔ ۷/۳۰/۹۰ روز + تولتیپ تومانی
//  ④ دونات سهم پلن‌ها (با برچسب مرکزی) + قیف تبدیل گرادیانی
//  ⑤ فید رخداد زنده: ادغام audit + رخدادهای سازمان + ورودهای کاربران
//     (با مکان جغرافیایی واقعی) — رفرش خودکار هر ۳۰ ثانیه فقط وقتی
//     تب مرورگر_VISIBLE است + ردیف shimmer حین نوسازی
//  ⑥ کارت امتیاز گوگل مپ (عمومی /api/google-maps) با ستارهٔ کسری طلایی
//  ⑦ شبکهٔ سلامت سیستم: DB / API / WebSocket / موتور سئو + نوار سرویس‌ها
//  ⑸ جدول‌های پایانی: ۵ سازمان برتر + ۵ مقالهٔ تازه بلاگ
//
// همهٔ فراخوانی‌ها موازی (Promise.allSettled) با تایم‌اوت ۱۵ ثانیه
// (AbortController) + اسکلتون/حالت خطای مستقل برای هر کارت + دکمهٔ تلاش
// دوباره. داده‌ها ۱۰۰٪ واقعی‌اند — هیچ عدد نمایشی وجود ندارد.
// ═══════════════════════════════════════════════════════════════════

import * as React from "react";
import {
  AreaChart,
  Area,
  PieChart as RPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Building2,
  Users as UsersIcon,
  UserPlus,
  LogIn,
  ShieldCheck,
  Radio,
  Activity as ActivityIcon,
  RefreshCw,
  Loader2,
  HeartPulse,
  Database as DatabaseIcon,
  Zap,
  Wallet,
  Ticket as TicketIcon,
  FileText,
  ExternalLink,
  Star,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Rocket,
  ArrowDown,
  PenLine,
  CalendarDays,
  Clock,
  Search,
  Server,
  Brain,
  Wifi,
  Cpu,
  TrendingDown,
  Target,
  HardDrive,
  // ADMIN-UPGRADE(100x) — پنل «تمرکز امروز»
  MessageSquareQuote,
  Bug as BugIcon,
  ShieldX,
  Receipt,
  Hourglass,
  Inbox,
  Newspaper,
  ChevronLeft,
  ListChecks,
  Mail as MailIcon,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  toPersianDigits,
  formatCompactToman,
  formatNumber,
  toJalali,
  formatJalaliDayLabel,
} from "@/lib/persian";
import { useToast } from "@/hooks/use-toast";
// مرکز اقدام‌ها — کارت‌های «نیاز به توجه» (یک fetch واحد؛ حفظ رفتار قبلی)
import { ActionCenter, type ActionCenterData } from "@/components/views/superadmin/action-center";
// hook مشترک هشدارها — همان /api/platform/action-center برای KPI تیکت‌های باز
import { useAdminAlerts } from "@/components/views/superadmin/admin-alerts";

// ─── انواع ───
interface TrendDatum {
  day: string;
  count: number;
}

interface StatsShape {
  counts?: {
    tenants?: number;
    activeTenants?: number;
    users?: number;
    activeLicenses?: number;
    activeTrials?: number;
    invoices?: number;
    products?: number;
    purchasedLicenses?: number;
    activePurchases?: number;
    auditLogs?: number;
  };
  billing?: { subscriptionRevenueToman?: number; activeSubscriptions?: number; noSalesYet?: boolean };
  planDistribution?: { plan: string; count: number }[];
  recentTenants?: { id: string; name: string; plan: string; status: string; createdAt: string; users: number; invoices: number }[];
  recentLogins?: { id: string; name: string; email: string; lastLogin: string | null; tenant?: string }[];
}

interface UserShape {
  id: string;
  name: string;
  email: string;
  isTrial: boolean;
  createdAt: string;
}

interface TenantShape {
  id: string;
  name: string;
  plan: string;
  status: string;
  createdAt: string;
  counts: { users: number; invoices: number; products: number; parties: number };
  license: { status: string; startDate: string | null; amountToman: number | null } | null;
}

interface AnalyticsShape {
  revenue?: { mrr?: number; arr?: number; growth?: number };
  funnel?: { visitors?: number; signups?: number; trials?: number; conversions?: number };
  users?: { total?: number; active?: number; trial?: number; newThisMonth?: number; churn?: number };
  errors?: { today?: number };
}

interface SaasShape {
  mrrToman?: number;
  arrToman?: number;
  churn?: { ratePct?: number; churnedLast30?: number };
  planDistribution?: { plan: string; planName: string; count: number; pct: number }[];
}

interface BlogSchedShape {
  stats?: { published?: number; scheduled?: number; drafts?: number; intervalDays?: number; paused?: boolean; nextSlot?: string | null; today?: number; lastPublishedAt?: string | null; statusScheduled?: number };
  /** ADMIN-UPGRADE(100x) — صف کامل انتشار از همان GET /api/platform/blog/scheduler (بدون فراخوانی جدید) */
  queue?: { id: string; title: string; slug: string; category: string; status: string; scheduledPublishAt: string; scheduleOrder: number }[];
  recent?: { id: string; title: string; slug: string; publishedAt: string }[];
}

interface AuditShape {
  id: string;
  action: string;
  entity?: string | null;
  createdAt: string;
  superAdmin?: { username: string } | null;
}

interface PlatformEventShape {
  id: string;
  action: string;
  entity?: string | null;
  createdAt: string;
  tenant?: { name?: string | null } | null;
}

/** ورودهای اخیر — از /api/platform/login-activity با مکان جغرافیایی غنی‌شده */
interface LoginLogShape {
  id: string;
  createdAt: string;
  /** ADMIN-UPGRADE — برای شمار «کاربران فعال» یکتا در بازهٔ KPI */
  userId?: string | null;
  user?: { name?: string | null; email?: string | null; username?: string | null } | null;
  tenant?: { name?: string | null } | null;
  location?: string | null;
  uaBrowser?: string | null;
}

interface PresenceShape {
  onlineUsers?: number;
  onlineTenants?: number;
  todaySignups?: number;
}

/** بج عمومی گوگل مپ — /api/google-maps */
interface GMapsBadgeShape {
  active: boolean;
  ratingValue?: number;
  reviewCount?: number;
  mapsUrl?: string;
  writeReviewUrl?: string;
}

interface BlogPostShape {
  id: string;
  slug: string;
  title: string;
  category: string;
  publishedAt?: string | null;
  readingTime?: number;
}

interface HealthShape {
  status?: string;
  responseTimeMs?: number;
  /** فیلدهای واقعیِ پاسخ /api/health/detailed — سنجش حافظهٔ هیپ و RSS فرایند */
  memory?: { rssMB?: number; heapUsedMB?: number; heapTotalMB?: number };
  services?: {
    database?: { status?: string; latencyMs?: number };
    ai?: { status?: string };
    realtime?: { status?: string; port?: number };
  };
  uptimeSeconds?: number;
}

/** آیتم فید زنده — ادغام سه منبع رخداد */
interface FeedItem {
  id: string;
  kind: "audit" | "event" | "login";
  title: string;
  sub: string | null;
  geo: string | null;
  at: string;
}

// ─── ثابت‌ها ───
const DAY = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15_000;
const FEED_POLL_MS = 30_000;

const PLAN_COLORS: Record<string, string> = {
  free: "hsl(var(--muted-foreground))",
  basic: "hsl(var(--success))",
  pro: "hsl(var(--primary))",
  enterprise: "hsl(var(--warning))",
  mini: "hsl(var(--chart-5))",
};
const PLAN_LABELS: Record<string, string> = {
  free: "رایگان",
  basic: "پایه",
  pro: "حرفه‌ای",
  enterprise: "سازمانی",
  mini: "مینی",
  starter: "استارتر",
  business: "کسب‌وکار",
  accountant: "حسابدار",
};

const BLOG_CATEGORY_FA: Record<string, string> = {
  ACCOUNTING: "حسابداری",
  TAX: "مالیات",
  PAYROLL: "حقوق و دستمزد",
  TUTORIAL: "آموزش",
  NEWS: "اخبار",
  MODIAN: "مودیان",
};

// ─── ابزارها ───

/** fetch با تایم‌اوت ۱۵ ثانیه (AbortController) — هرگز پرتاب نمی‌کند */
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

/** شمار روزهای اخیر به‌صورت کلیدهای محلی YYYY-MM-DD */
function lastNDays(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/** bucket کردن رکوردها بر اساس تاریخ در n روز اخیر */
function bucketByDay(dates: (string | number | null | undefined)[], n: number): TrendDatum[] {
  const keys = lastNDays(n);
  const map = new Map<string, number>(keys.map((k) => [k, 0]));
  for (const raw of dates) {
    if (!raw) continue;
    const t = typeof raw === "number" ? raw : Date.parse(raw);
    if (!Number.isFinite(t)) continue;
    const key = new Date(t).toISOString().slice(0, 10);
    if (map.has(key)) map.set(key, (map.get(key) || 0) + 1);
  }
  return keys.map((k) => ({ day: k, count: map.get(k) || 0 }));
}

/** شمار رکوردهای n روز اخیر */
function sumRecent(dates: (string | number | null | undefined)[], n: number): number {
  return sumRange(dates, n, 0);
}

/** شمار رکوردها در بازهٔ [fromDays پیش، toDays پیش) — برای دلتای هفتگی */
function sumRange(dates: (string | number | null | undefined)[], fromDays: number, toDays: number): number {
  const hi = Date.now() - toDays * DAY;
  const lo = Date.now() - fromDays * DAY;
  return dates.filter((raw) => {
    if (!raw) return false;
    const t = typeof raw === "number" ? raw : Date.parse(raw);
    return Number.isFinite(t) && t >= lo && t < hi;
  }).length;
}

/** جمع مبالغ (تومان) رکوردهای مالی در بازهٔ [fromDays پیش، toDays پیش) */
function sumAmountRange(
  items: { d: string | number | null; v: number }[],
  fromDays: number,
  toDays: number
): number {
  const hi = Date.now() - toDays * DAY;
  const lo = Date.now() - fromDays * DAY;
  return items.reduce((s, it) => {
    if (!it.d) return s;
    const t = typeof it.d === "number" ? it.d : Date.parse(it.d);
    return Number.isFinite(t) && t >= lo && t < hi ? s + it.v : s;
  }, 0);
}

/** زمان نسبی فارسی — «۳ دقیقه پیش» */
function timeAgoFa(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  const diff = Date.now() - t;
  if (diff < 0) return "—";
  const m = Math.floor(diff / 60000);
  if (m < 1) return "همین حالا";
  if (m < 60) return `${toPersianDigits(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${toPersianDigits(h)} ساعت پیش`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${toPersianDigits(d)} روز پیش`;
  return toJalali(new Date(t));
}

/** اسپارک‌لاین SVG کوچک (بدون کتابخانهٔ چارت) */
function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  const n = values.length;
  if (n < 2) return <div className="h-9" aria-hidden="true" />;
  const max = Math.max(...values, 1);
  const w = 120;
  const h = 36;
  const step = w / (n - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(h - (v / max) * (h - 6) - 3).toFixed(1)}`);
  const line = `M${pts.join(" L")}`;
  const area = `${line} L${w},${h} L0,${h} Z`;
  const lastIdx = n - 1;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full" preserveAspectRatio="none" aria-hidden="true">
      <path d={area} fill={color} opacity={0.12} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lastIdx * step} cy={h - (values[lastIdx] / max) * (h - 6) - 3} r={2.4} fill={color} />
    </svg>
  );
}

/** شمارش انیمیشنی با requestAnimationFrame (easeOutCubic) — از مقدار قبلی به جدید */
function CountUp({
  value,
  format,
  duration = 900,
}: {
  value: number;
  format: (n: number) => string;
  duration?: number;
}) {
  const [display, setDisplay] = React.useState(0);
  const rafRef = React.useRef<number | null>(null);
  const prevRef = React.useRef(0);

  React.useEffect(() => {
    const from = prevRef.current;
    const to = Number.isFinite(value) ? value : 0;
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (to === from || reduced || duration <= 0) {
      setDisplay(to);
      prevRef.current = to;
      return;
    }
    const t0 = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setDisplay(from + (to - from) * ease(p));
      if (p < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        prevRef.current = to;
      }
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      prevRef.current = to;
    };
  }, [value, duration]);

  return <span className="tnum tabular-nums">{format(display)}</span>;
}

/** ردیف ۵ ستارهٔ طلایی با پرشدگی کسری (عرض درصدی لایهٔ رویی) */
function StarRow({ value, size = "h-5 w-5" }: { value: number; size?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="relative inline-flex shrink-0" dir="ltr" aria-hidden="true">
      <span className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(size, "text-amber-500/30")} />
        ))}
      </span>
      <span className="absolute inset-y-0 start-0 flex gap-0.5 overflow-hidden" style={{ width: `${pct}%` }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(size, "shrink-0 fill-amber-400 text-amber-400")} />
        ))}
      </span>
    </span>
  );
}

/** نشان دلتای هفتگی — ▲/▼ یا «ثابت» */
function DeltaBadge({ delta, kind }: { delta: number; kind: "count" | "toman" }) {
  if (delta === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
        بدون تغییر هفتگی
      </span>
    );
  }
  const up = delta > 0;
  const num = kind === "toman" ? formatCompactToman(Math.abs(delta)) : toPersianDigits(Math.abs(delta));
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold tnum",
        up
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
      )}
      title={`نسبت به هفتهٔ گذشته: ${up ? "افزایش" : "کاهش"} ${num}`}
    >
      {up ? "▲" : "▼"} {num}
      <span className="font-medium opacity-70">این هفته</span>
    </span>
  );
}

/** حالت خالی دوستانه */
function EmptyState({
  icon: Icon,
  title,
  hint,
  ctaLabel,
  onCta,
}: {
  icon: React.ElementType;
  title: string;
  hint: string;
  ctaLabel?: string;
  onCta?: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-bold text-foreground/80">{title}</p>
      <p className="max-w-[300px] text-[10px] leading-relaxed text-muted-foreground">{hint}</p>
      {ctaLabel && onCta && (
        <Button
          variant="outline"
          size="sm"
          className="mt-1 h-7 border-primary/40 text-[11px] hover:bg-primary/5 hover:text-primary"
          onClick={onCta}
        >
          {ctaLabel}
        </Button>
      )}
    </div>
  );
}

/** حالت خطای کارت + دکمهٔ تلاش دوباره */
function CardError({ onRetry, label }: { onRetry: () => void; label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center" role="alert">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="text-xs font-medium text-muted-foreground">{label || "دریافت داده ناموفق بود"}</p>
      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={onRetry}>
        <RefreshCw className="h-3 w-3" />
        تلاش دوباره
      </Button>
    </div>
  );
}

/** کاشی سلامت با نقطهٔ ضربان‌دار رنگی */
function HealthTile({
  icon: Icon,
  label,
  status,
  detail,
}: {
  icon: React.ElementType;
  label: string;
  status: "up" | "degraded" | "down" | "unknown";
  detail: string;
}) {
  const dotClass =
    status === "up"
      ? "bg-emerald-500"
      : status === "degraded"
        ? "bg-amber-500"
        : status === "down"
          ? "bg-rose-500"
          : "bg-muted-foreground/40";
  const stateLabel =
    status === "up" ? "سالم" : status === "degraded" ? "با هشدار" : status === "down" ? "قطع" : "در حال بررسی";
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
        {status === "up" && (
          <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", dotClass)} />
        )}
        <span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", dotClass, status === "unknown" && "animate-pulse")} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold">{label}</p>
        <p className="truncate text-[10px] text-muted-foreground tnum" title={detail}>
          {detail}
        </p>
      </div>
      <span className="flex flex-col items-end gap-1">
        <Icon className="h-4 w-4 text-muted-foreground/50" aria-hidden="true" />
        <span
          className={cn(
            "text-[9px] font-bold",
            status === "up" && "text-emerald-600 dark:text-emerald-400",
            status === "degraded" && "text-amber-600 dark:text-amber-400",
            status === "down" && "text-rose-600 dark:text-rose-400",
            status === "unknown" && "text-muted-foreground"
          )}
        >
          {stateLabel}
        </span>
      </span>
    </div>
  );
}

/** چیپ کوچک وضعیت سرویس جانبی */
function MiniChip({ label, ok }: { label: string; ok: boolean | null }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium",
        ok === null && "border-border/60 bg-muted/40 text-muted-foreground",
        ok === true && "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        ok === false && "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          ok === null ? "bg-muted-foreground/40" : ok ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
        )}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

/** پوستهٔ مشترک کارت پرمیوم: گوشهٔ ۲xl + حاشیهٔ نازک + هاور lift */
function PremiumCard({
  className,
  children,
  delay = 0,
}: {
  className?: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <Card
      className={cn(
        "card-hover animate-fade-in-up overflow-hidden rounded-2xl border-border/60 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg",
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </Card>
  );
}

// ─── کارت KPI پرمیوم ───
function KpiCard({
  icon: Icon,
  label,
  value,
  format,
  delta,
  deltaKind = "count",
  sub,
  tileClass,
  sparkValues,
  sparkColor,
  pulse,
  loading,
  errored,
  onRetry,
  delay = 0,
}: {
  icon: React.ElementType;
  label: string;
  value: number | null;
  format: (n: number) => string;
  delta?: number | null;
  deltaKind?: "count" | "toman";
  sub?: string;
  tileClass: string;
  sparkValues?: number[];
  sparkColor?: string;
  pulse?: { tone: "live" | "ok" | "warn"; label: string };
  loading?: boolean;
  errored?: boolean;
  onRetry?: () => void;
  delay?: number;
}) {
  return (
    <PremiumCard delay={delay} className="group">
      <CardContent className="p-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 truncate text-[11px] font-medium text-muted-foreground">{label}</p>
            {loading ? (
              <Skeleton className="h-7 w-20" />
            ) : errored ? (
              <div className="flex flex-col items-start gap-1">
                <p className="text-2xl font-extrabold leading-none tracking-tight text-muted-foreground/60">—</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="text-[10px] font-bold text-destructive underline decoration-dotted underline-offset-2"
                >
                  خطا — تلاش دوباره
                </button>
              </div>
            ) : (
              <p className="text-2xl font-extrabold leading-none tracking-tight">
                {value == null ? "—" : <CountUp value={value} format={format} />}
              </p>
            )}
            {sub && !errored && <p className="mt-1.5 truncate text-[10px] text-muted-foreground">{sub}</p>}
            {!loading && !errored && delta != null && (
              <div className="mt-1.5">
                <DeltaBadge delta={delta} kind={deltaKind} />
              </div>
            )}
          </div>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-sm transition-transform duration-300 group-hover:scale-110",
              tileClass
            )}
          >
            <Icon className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
        </div>
        {/* اسپارک‌لاین هفتگی یا نشان وضعیت زنده */}
        <div className="mt-2 h-9">
          {loading ? (
            <Skeleton className="h-full w-full" />
          ) : pulse ? (
            <div className="flex h-9 items-center gap-2">
              {pulse.tone === "ok" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                  <span
                    className={cn(
                      "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
                      pulse.tone === "live" ? "bg-emerald-500" : "bg-amber-500"
                    )}
                  />
                  <span
                    className={cn(
                      "relative inline-flex h-2.5 w-2.5 rounded-full",
                      pulse.tone === "live" ? "bg-emerald-500" : "bg-amber-500"
                    )}
                  />
                </span>
              )}
              <span className="text-[10px] font-medium text-muted-foreground">{pulse.label}</span>
            </div>
          ) : (
            <MiniSparkline values={sparkValues || []} color={sparkColor || "hsl(var(--primary))"} />
          )}
        </div>
      </CardContent>
    </PremiumCard>
  );
}

// ─── کامپوننت اصلی ───

/* ═══ ADMIN-UPGRADE(100x) — پنل «تمرکز امروز» ═══
 * چک‌لیست موارد نیازمند اقدامِ امروز + انتشارهای امروز بلاگ.
 * همهٔ اعداد از همان دو منبع موجود می‌آیند (هیچ فراخوانی تازه‌ای نیست):
 *   • شمارنده‌ها: hook مشترک useAdminAlerts → GET /api/platform/action-center
 *   • انتشارهای امروز: GET /api/platform/blog/scheduler (stats.today + queue)
 * هیچ عدد نمایشی وجود ندارد — صفر یعنی صفر. */
const FOCUS_ITEMS: {
  key: keyof Pick<
    ActionCenterData,
    | "pendingReviews"
    | "ticketsOpen"
    | "bugReportsPending"
    | "newLeads"
    | "errorsToday"
    | "failedLogins24h"
    | "overdueInstallments"
    | "trialsExpiringSoon"
    | "failedEmails24h"
  >;
  label: string;
  tab: string;
  icon: LucideIcon;
}[] = [
  { key: "pendingReviews", label: "نظرات در انتظار تأیید", tab: "site-reviews", icon: MessageSquareQuote },
  { key: "ticketsOpen", label: "تیکت‌های باز", tab: "tickets", icon: TicketIcon },
  { key: "bugReportsPending", label: "گزارش‌های باگ بررسی‌نشده", tab: "bug-reports", icon: BugIcon },
  { key: "newLeads", label: "لیدهای در انتظار تماس", tab: "leads-inbox", icon: Inbox },
  { key: "errorsToday", label: "خطاهای امروز", tab: "errors", icon: AlertTriangle },
  { key: "failedLogins24h", label: "ورودهای ناموفق (۲۴ ساعت)", tab: "login-activity", icon: ShieldX },
  { key: "overdueInstallments", label: "اقساط سررسیدشده", tab: "installments-admin", icon: Receipt },
  { key: "trialsExpiringSoon", label: "تریال‌های در حال انقضا", tab: "users", icon: Hourglass },
  { key: "failedEmails24h", label: "خطای ارسال ایمیل", tab: "smtp-settings", icon: MailIcon },
];

/** مرزهای «امروز» به وقت تهران (UTC+3:30 ثابت — بدون ساعت تابستانی) */
function tehranTodayBounds(nowMs: number): { startMs: number; endMs: number } {
  const offsetMs = 3.5 * 60 * 60 * 1000;
  const tehran = new Date(nowMs + offsetMs);
  const startLocal = Date.UTC(tehran.getUTCFullYear(), tehran.getUTCMonth(), tehran.getUTCDate());
  return { startMs: startLocal - offsetMs, endMs: startLocal - offsetMs + 24 * 60 * 60 * 1000 };
}

function TodayFocus({
  alertsData,
  alertsLoading,
  alertsError,
  onRetryAlerts,
  blogSched,
  blogLoading,
  blogFailed,
  onRetryBlog,
  onNavigate,
}: {
  alertsData: ActionCenterData | null;
  alertsLoading: boolean;
  alertsError: boolean;
  onRetryAlerts: () => void;
  blogSched: BlogSchedShape | null;
  blogLoading: boolean;
  blogFailed: boolean;
  onRetryBlog: () => void;
  onNavigate?: (tab: string) => void;
}) {
  // چک‌لیست — فقط آیتم‌های با شمارِ > 0؛ همهٔ اعداد واقعی‌اند
  const focusRows = React.useMemo(
    () =>
      FOCUS_ITEMS.map((it) => ({
        ...it,
        count: alertsData ? Math.max(0, Number(alertsData[it.key]) || 0) : 0,
      })),
    [alertsData]
  );
  const attentionRows = focusRows.filter((r) => r.count > 0);
  const attentionTotal = attentionRows.reduce((s, r) => s + r.count, 0);

  // انتشارهای امروز — نوبت‌های امروز از صف انتشار (همان GET زمان‌بند)
  const scheduledToday = React.useMemo(() => {
    const { startMs, endMs } = tehranTodayBounds(Date.now());
    return (blogSched?.queue || [])
      .filter((q) => {
        const t = Date.parse(q.scheduledPublishAt);
        return Number.isFinite(t) && t >= startMs && t < endMs;
      })
      .sort((a, b) => Date.parse(a.scheduledPublishAt) - Date.parse(b.scheduledPublishAt));
  }, [blogSched]);
  const publishedToday = blogSched?.stats?.today ?? 0;
  const nextSlot = blogSched?.stats?.nextSlot ?? null;

  const alertsSkeleton = alertsLoading && !alertsData;

  return (
    <section aria-label="تمرکز امروز" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* چک‌لیست تمرکز امروز */}
      <PremiumCard className="lg:col-span-2" delay={0}>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ListChecks className="h-4 w-4 text-primary" aria-hidden="true" />
                تمرکز امروز
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                {attentionTotal > 0
                  ? `${toPersianDigits(attentionTotal)} مورد در ${toPersianDigits(attentionRows.length)} حوزه نیازمند اقدام امروز است`
                  : "چک‌لیست امروز — همهٔ حوزه‌ها پاک هستند"}
              </CardDescription>
            </div>
            <Badge
              variant={attentionTotal > 0 ? "default" : "secondary"}
              className={cn("gap-1 text-[10px]", attentionTotal > 0 && "bg-warning/15 text-warning border-0")}
            >
              {toJalali(new Date())}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {alertsSkeleton ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : alertsError && !alertsData ? (
            <CardError onRetry={onRetryAlerts} label="دریافت چک‌لیست امروز ناموفق بود" />
          ) : attentionRows.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="امروز چیز نیازمند توجهی نیست"
              hint="تیکت، باگ، نظر سایت، لید و خطاهای امروز بررسی شدند — همه‌چیز مرتب است."
            />
          ) : (
            <ul className="space-y-1.5" role="list" aria-label="موارد نیازمند اقدام امروز">
              {attentionRows.map((row) => {
                const Icon = row.icon;
                return (
                  <li key={row.key} role="listitem">
                    <button
                      type="button"
                      disabled={!onNavigate}
                      onClick={() => onNavigate?.(row.tab)}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-2.5 text-start transition-all",
                        "hover:-translate-y-px hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      )}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-bold">{row.label}</span>
                      <span className="shrink-0 text-base font-extrabold text-warning tnum tabular-nums">
                        {toPersianDigits(row.count)}
                      </span>
                      {onNavigate && (
                        <ChevronLeft
                          className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-all group-hover:-translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </PremiumCard>

      {/* انتشارهای امروز بلاگ — نوبت‌های امروز + منتشرشدهٔ امروز */}
      <PremiumCard delay={60}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Newspaper className="h-4 w-4 text-primary" aria-hidden="true" />
            انتشارهای امروز بلاگ
          </CardTitle>
          <CardDescription className="text-xs">نوبت‌های صف انتشار برای امروز — ساعت ۹:۰۰</CardDescription>
        </CardHeader>
        <CardContent>
          {blogLoading && !blogSched ? (
            <div className="space-y-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          ) : blogFailed && !blogSched ? (
            <CardError onRetry={onRetryBlog} label="دریافت وضعیت زمان‌بند ناموفق بود" />
          ) : (
            <div className="space-y-3">
              {/* دو شمارندهٔ واقعی: منتشرشدهٔ امروز + نوبت‌های امروز */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-2.5 text-center">
                  <p className="text-xl font-extrabold text-emerald-600 tnum tabular-nums dark:text-emerald-400">
                    {toPersianDigits(publishedToday)}
                  </p>
                  <p className="text-[10px] font-bold text-muted-foreground">منتشرشدهٔ امروز</p>
                </div>
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-2.5 text-center">
                  <p className="text-xl font-extrabold text-amber-600 tnum tabular-nums dark:text-amber-400">
                    {toPersianDigits(scheduledToday.length)}
                  </p>
                  <p className="text-[10px] font-bold text-muted-foreground">نوبت‌دارِ امروز</p>
                </div>
              </div>

              {/* نوبت‌های امروز از صف واقعی */}
              {scheduledToday.length > 0 ? (
                <ul className="space-y-1.5" aria-label="مقاله‌های امروز صف انتشار">
                  {scheduledToday.slice(0, 4).map((q) => (
                    <li
                      key={q.id}
                      className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <p className="min-w-0 flex-1 truncate text-[11px] font-bold" title={q.title}>
                        {q.title}
                      </p>
                    </li>
                  ))}
                  {scheduledToday.length > 4 && (
                    <li className="px-2.5 text-[10px] text-muted-foreground tnum">
                      و {toPersianDigits(scheduledToday.length - 4)} نوبت دیگر
                    </li>
                  )}
                </ul>
              ) : (
                <p className="rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                  نوبتی برای امروز در صف نیست
                  {nextSlot ? ` — نوبت بعدی: ${formatJalaliDayLabel(nextSlot)}` : ""}
                </p>
              )}

              {onNavigate && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-full text-[11px] hover:border-primary/40 hover:text-primary"
                  onClick={() => onNavigate("blog-editor")}
                >
                  مدیریت صف انتشار
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </PremiumCard>
    </section>
  );
}


/** F4 — شاخص‌های فشردهٔ سلامت از /api/platform/vitals (کش ۶۰ثانیه‌ای سمت سرور) */
interface VitalsShape {
  dbLatencyMs: number;
  dbStatus: "up" | "down";
  upload: { files: number; totalBytes: number; error?: string };
  memory: { rssMB: number; heapUsedMB: number; heapTotalMB: number };
  cached?: boolean;
}

/** قالب‌بندی خلاصهٔ حجم بایت — مگابایت/گیگابایت فارسی */
function formatCompactBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "۰";
  if (bytes >= 1_073_741_824) return `${formatNumber(bytes / 1_073_741_824, 1)} گیگابایت`;
  return `${formatNumber(bytes / 1_048_576, 1)} مگابایت`;
}

export function DashboardTab({
  token,
  onNavigate,
}: {
  token: string;
  onNavigate?: (tab: string) => void;
}) {
  const { toast } = useToast();
  const [range, setRange] = React.useState<"7" | "30" | "90">("30");
  // ADMIN-UPGRADE — بازهٔ ردیف KPI رشد (۷/۳۰/۹۰ روز) جدا از بازهٔ نمودار روند
  const [kpiRange, setKpiRange] = React.useState<"7" | "30" | "90">("30");
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [fetchedAt, setFetchedAt] = React.useState<Date | null>(null);
  const [seoBusy, setSeoBusy] = React.useState<"" | "rebuild" | "reindex">("");

  const [stats, setStats] = React.useState<StatsShape | null>(null);
  const [users, setUsers] = React.useState<UserShape[]>([]);
  const [tenants, setTenants] = React.useState<TenantShape[]>([]);
  const [errorLogs, setErrorLogs] = React.useState<{ createdAt: string }[]>([]);
  const [analytics, setAnalytics] = React.useState<AnalyticsShape | null>(null);
  const [saas, setSaas] = React.useState<SaasShape | null>(null);
  const [audit, setAudit] = React.useState<AuditShape[]>([]);
  const [health, setHealth] = React.useState<HealthShape | null>(null);
  const [blogSched, setBlogSched] = React.useState<BlogSchedShape | null>(null);
  const [events, setEvents] = React.useState<PlatformEventShape[]>([]);
  const [loginLogs, setLoginLogs] = React.useState<LoginLogShape[]>([]);
  // ADMIN-UPGRADE — فید سبک ۸تایی (poll ۳۰ثانیه‌ای)؛ جفت KPI روی loginLogs کامل می‌ماند
  const [feedLogins, setFeedLogins] = React.useState<LoginLogShape[]>([]);
  const [presence, setPresence] = React.useState<PresenceShape | null>(null);
  const [gmaps, setGmaps] = React.useState<GMapsBadgeShape | null>(null);
  const [blogPosts, setBlogPosts] = React.useState<BlogPostShape[]>([]);
  const [feedPulsing, setFeedPulsing] = React.useState(false);
  const [fetchErrors, setFetchErrors] = React.useState<Record<string, boolean>>({});
  const [miniServices, setMiniServices] = React.useState<Record<string, boolean | null>>({
    modian: null,
    chat: null,
    audit: null,
    seo: null,
  });

  // hook مشترک هشدارهای زنگ هدر — همان /api/platform/action-center
  const adminAlerts = useAdminAlerts(token);

  // F4 — شاخص‌های فشردهٔ سلامت (پینگ DB + حجم پوشهٔ upload + حافظهٔ فرایند)
  // fetch سبک مستقل با یک‌بار فراخوانی در mount — سمت سرور ۶۰ ثانیه کش می‌شود.
  const [vitals, setVitals] = React.useState<VitalsShape | null>(null);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/platform/vitals", {
          cache: "no-store",
          headers: { Authorization: `Bearer ${token}` },
        });
        const j = (await res.json().catch(() => null)) as { success?: boolean; data?: VitalsShape } | null;
        if (!cancelled && j?.success && j.data) setVitals(j.data);
      } catch {
        /* ردیف غیرحیاتی است — خطا نادیده گرفته می‌شود */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // ─── بارگذاری کامل (همهٔ منابع، موازی) ───
  const load = React.useCallback(async () => {
    setLoading(true);
    setRefreshing(true);
    const headers = { Authorization: `Bearer ${token}` };
    const errs: Record<string, boolean> = {};

    const results = await Promise.allSettled([
      fetchJson<{ success?: boolean; data?: StatsShape }>("/api/platform/stats", { headers }),
      fetchJson<{ success?: boolean; data?: UserShape[] }>("/api/platform/users?take=500", { headers }),
      fetchJson<{ success?: boolean; data?: TenantShape[] }>("/api/platform/tenants", { headers }),
      fetchJson<{ success?: boolean; data?: { createdAt: string }[] }>("/api/platform/errors?limit=200", { headers }),
      fetchJson<{ success?: boolean; data?: AnalyticsShape }>("/api/platform/analytics", { headers }),
      fetchJson<{ success?: boolean; data?: SaasShape }>("/api/platform/saas-metrics", { headers }),
      fetchJson<{ success?: boolean; data?: AuditShape[] }>("/api/platform/audit?limit=10", { headers }),
      fetchJson<HealthShape>("/api/health/detailed", { headers }),
      fetchJson<{ success?: boolean; data?: BlogSchedShape }>("/api/platform/blog/scheduler", { headers }),
      fetchJson<{ success?: boolean; data?: PlatformEventShape[] }>("/api/platform/events?limit=6", { headers }),
      fetchJson<{ success?: boolean; data?: { logs?: LoginLogShape[] } }>("/api/platform/login-activity?limit=200&range=30d", { headers }),
      fetchJson<{ success?: boolean; data?: PresenceShape }>("/api/platform/presence", { headers }),
      fetchJson<{ success?: boolean; data?: GMapsBadgeShape }>("/api/google-maps"),
      fetchJson<{ success?: boolean; data?: BlogPostShape[] }>("/api/blog/list?limit=5"),
    ]);
    const [
      rStats, rUsers, rTenants, rErrors, rAnalytics, rSaas, rAudit, rHealth, rBlog, rEvents, rLogins, rPresence, rGmaps, rPosts,
    ] = results;

    if (rStats.status === "fulfilled" && rStats.value?.success && rStats.value.data) setStats(rStats.value.data);
    else errs.stats = true;

    if (rUsers.status === "fulfilled" && rUsers.value?.success && Array.isArray(rUsers.value.data)) setUsers(rUsers.value.data);
    else errs.users = true;

    if (rTenants.status === "fulfilled" && rTenants.value?.success && Array.isArray(rTenants.value.data)) setTenants(rTenants.value.data);
    else errs.tenants = true;

    if (rErrors.status === "fulfilled" && rErrors.value?.success && Array.isArray(rErrors.value.data)) setErrorLogs(rErrors.value.data);
    else errs.errors = true;

    if (rAnalytics.status === "fulfilled" && rAnalytics.value?.success && rAnalytics.value.data) setAnalytics(rAnalytics.value.data);
    else errs.analytics = true;

    if (rSaas.status === "fulfilled" && rSaas.value?.success && rSaas.value.data) setSaas(rSaas.value.data);
    else errs.saas = true;

    if (rAudit.status === "fulfilled" && rAudit.value?.success && Array.isArray(rAudit.value.data)) setAudit(rAudit.value.data);
    else errs.audit = true;

    if (rHealth.status === "fulfilled" && rHealth.value) setHealth(rHealth.value);
    else errs.health = true;

    if (rBlog.status === "fulfilled" && rBlog.value?.success && rBlog.value.data) setBlogSched(rBlog.value.data);
    else errs.blogSched = true;

    if (rEvents.status === "fulfilled" && rEvents.value?.success && Array.isArray(rEvents.value.data)) setEvents(rEvents.value.data);
    else errs.events = true;

    if (rLogins.status === "fulfilled" && rLogins.value?.success && Array.isArray(rLogins.value.data?.logs)) setLoginLogs(rLogins.value.data.logs);
    else errs.logins = true;

    if (rPresence.status === "fulfilled" && rPresence.value?.success && rPresence.value.data) setPresence(rPresence.value.data);
    else errs.presence = true;

    if (rGmaps.status === "fulfilled" && rGmaps.value?.success && rGmaps.value.data) setGmaps(rGmaps.value.data);
    else errs.gmaps = true;

    if (rPosts.status === "fulfilled" && rPosts.value?.success && Array.isArray(rPosts.value.data)) setBlogPosts(rPosts.value.data);
    else errs.blogPosts = true;

    // چک زندهٔ mini-serviceها از طریق گیت‌وی (XTransformPort) — هر پاسخی یعنی زنده
    const probe = async (port: number) => {
      try {
        const res = await fetch(`/?XTransformPort=${port}`, { signal: AbortSignal.timeout(4000) });
        return res.ok || res.status < 500;
      } catch {
        return false;
      }
    };
    const [m, c, a, s] = await Promise.all([probe(3031), probe(3032), probe(3034), probe(3035)]);
    setMiniServices({ modian: m, chat: c, audit: a, seo: s });

    setFetchErrors(errs);
    setFetchedAt(new Date());
    setLoading(false);
    setRefreshing(false);
  }, [token]);

  React.useEffect(() => {
    void load();
  }, [load]);

  // ─── فید زنده — رفرش سبک هر ۳۰ ثانیه فقط وقتی تب دیده می‌شود ───
  const loadFeed = React.useCallback(async () => {
    setFeedPulsing(true);
    const headers = { Authorization: `Bearer ${token}` };
    const minDelay = new Promise((resolve) => setTimeout(resolve, 700));
    const fetches = (async () => {
      const [rAudit, rEvents, rLogins, rPresence] = await Promise.allSettled([
        fetchJson<{ success?: boolean; data?: AuditShape[] }>("/api/platform/audit?limit=10", { headers }),
        fetchJson<{ success?: boolean; data?: PlatformEventShape[] }>("/api/platform/events?limit=6", { headers }),
        fetchJson<{ success?: boolean; data?: { logs?: LoginLogShape[] } }>("/api/platform/login-activity?limit=8", { headers }),
        fetchJson<{ success?: boolean; data?: PresenceShape }>("/api/platform/presence", { headers }),
      ]);
      if (rAudit.status === "fulfilled" && rAudit.value?.success && Array.isArray(rAudit.value.data)) setAudit(rAudit.value.data);
      if (rEvents.status === "fulfilled" && rEvents.value?.success && Array.isArray(rEvents.value.data)) setEvents(rEvents.value.data);
      if (rLogins.status === "fulfilled" && rLogins.value?.success && Array.isArray(rLogins.value.data?.logs)) setFeedLogins(rLogins.value.data.logs);
      if (rPresence.status === "fulfilled" && rPresence.value?.success && rPresence.value.data) setPresence(rPresence.value.data);
    })();
    await Promise.all([fetches, minDelay]);
    setFeedPulsing(false);
  }, [token]);

  React.useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void loadFeed();
    };
    const id = window.setInterval(tick, FEED_POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [loadFeed]);

  // ─── ساعت/تاریخ زندهٔ تهران (جلالی) ───
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const jalaliDate = React.useMemo(
    () =>
      now
        ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
            timeZone: "Asia/Tehran",
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(now)
        : "",
    [now]
  );
  const tehranClock = React.useMemo(
    () =>
      now
        ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
            timeZone: "Asia/Tehran",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }).format(now)
        : "",
    [now]
  );

  // ─── اقدامات سئو (حفظ رفتار قبلی — POST /api/platform/seo-files) ───
  const runSeoAction = React.useCallback(
    async (action: "rebuild" | "reindex") => {
      setSeoBusy(action);
      try {
        const res = await fetch("/api/platform/seo-files", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ action }),
        });
        const j = (await res.json().catch(() => null)) as { success?: boolean; message?: string; error?: string } | null;
        if (j?.success) {
          toast({ title: action === "rebuild" ? "بازسازی سئو انجام شد" : "اعلان ایندکس ارسال شد", description: j.message || "" });
          void load();
        } else {
          toast({ title: "خطا", description: j?.error || "عملیات ناموفق بود", variant: "destructive" });
        }
      } catch {
        toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
      } finally {
        setSeoBusy("");
      }
    },
    [token, toast, load]
  );

  // ─── محاسبات مشتق ───
  const userDates = React.useMemo(() => users.map((u) => u.createdAt), [users]);
  const trialDates = React.useMemo(() => users.filter((u) => u.isTrial).map((u) => u.createdAt), [users]);
  const tenantDates = React.useMemo(() => tenants.map((t) => t.createdAt), [tenants]);
  const revenueDates = React.useMemo(
    () =>
      tenants
        .filter((t) => t.license?.status === "ACTIVE" && t.license?.amountToman)
        .map((t) => ({ d: t.license?.startDate || t.createdAt, v: t.license?.amountToman || 0 })),
    [tenants]
  );
  const errorDates = React.useMemo(() => errorLogs.map((e) => e.createdAt), [errorLogs]);

  const sparkUsers = React.useMemo(() => bucketByDay(userDates, 7).map((d) => d.count), [userDates]);
  const sparkTenants = React.useMemo(() => bucketByDay(tenantDates, 7).map((d) => d.count), [tenantDates]);
  const sparkTrials = React.useMemo(() => bucketByDay(trialDates, 7).map((d) => d.count), [trialDates]);
  // FIX(BH-4/F5): اسپارک‌لاین درآمد = «مجموع تومان» در هر روز، نه شمارِ رکوردها
  const sparkRevenue = React.useMemo(() => {
    const sums = new Map<string, number>();
    for (const r of revenueDates) {
      const key = new Date(r.d).toISOString().slice(0, 10);
      sums.set(key, (sums.get(key) ?? 0) + (r.v || 0)); // FIX(F4): فیلد درست v (نه amountToman) — قبلاً اسپارک درآمد همیشه صفر بود
    }
    const days = [...sums.keys()].sort();
    const last7 = days.slice(-7);
    const max = Math.max(1, ...last7.map((d) => sums.get(d) ?? 0));
    return last7.map((d) => (sums.get(d) ?? 0) / max); // نرمال ۰..۱ مثل بقیهٔ اسپارک‌ها
  }, [revenueDates]);

  // ═══ ADMIN-UPGRADE — مشتقات ردیف KPI «رشد و نگهداشت SaaS» (بازهٔ دلخواه) ═══
  const kpiDays = Number(kpiRange);
  // کاربران فعال در بازه — یوزرهای یکتای واردشده (از ۲۰۰ ورود اخیر)
  const activeUsersInRange = React.useMemo(
    () => new Set(loginLogs.map((l) => l.userId).filter((v): v is string => !!v)).size,
    [loginLogs]
  );
  // روند روزانهٔ یوزرهای فعال یکتا در بازهٔ KPI
  const activeUsersSpark = React.useMemo(() => {
    const keys = lastNDays(kpiDays);
    const map = new Map<string, Set<string>>(keys.map((k) => [k, new Set<string>() as Set<string>]));
    for (const l of loginLogs) {
      if (!l.userId) continue;
      const t = Date.parse(l.createdAt);
      if (!Number.isFinite(t)) continue;
      const key = new Date(t).toISOString().slice(0, 10);
      const set = map.get(key);
      if (set) set.add(l.userId);
    }
    return keys.map((k) => map.get(k)?.size || 0);
  }, [loginLogs, kpiDays]);
  // ثبت‌نام جدید در بازه + دلتا نسبت به بازهٔ قبل (هم‌طول)
  const signupsInRange = sumRange(userDates, kpiDays, 0);
  const signupsPrevRange = sumRange(userDates, kpiDays * 2, kpiDays);
  const signupsSpark = React.useMemo(
    () => bucketByDay(userDates, kpiDays).map((d) => d.count),
    [userDates, kpiDays]
  );
  // نرخ تبدیل تریال به پرداختی — از قیف واقعی analytics
  const funnelForKpi = { visitors: 0, signups: 0, trials: 0, conversions: 0, ...(analytics?.funnel || {}) };
  const trialToPaidPct =
    (funnelForKpi.trials || 0) > 0
      ? Math.round(((funnelForKpi.conversions || 0) / funnelForKpi.trials) * 1000) / 10
      : null;
  // نرخ ریزش — ترجیحاً saas-metrics (ریزش واقعی لایسنس) با fallback analytics
  const churnPct = saas?.churn?.ratePct ?? (analytics?.users?.churn != null ? analytics.users.churn : null);

  // KPIها
  const activeTenantsCount = tenants.length > 0 ? tenants.filter((t) => t.status === "active").length : (stats?.counts?.activeTenants ?? 0);
  const totalUsers = analytics?.users?.total ?? stats?.counts?.users ?? users.length;
  const monthRevenue = stats?.billing?.subscriptionRevenueToman || analytics?.revenue?.mrr || saas?.mrrToman || 0;
  const onlineUsers = presence?.onlineUsers ?? null;
  const ticketsOpen = adminAlerts.data?.ticketsOpen ?? null;
  const trialsThisWeek = sumRecent(trialDates, 7);

  // دلتاهای هفتگی (جاری منهای گذشته)
  const orgsDelta = sumRange(tenantDates, 7, 0) - sumRange(tenantDates, 14, 7);
  const usersDelta = sumRange(userDates, 7, 0) - sumRange(userDates, 14, 7);
  const revenueDelta = sumAmountRange(revenueDates, 7, 0) - sumAmountRange(revenueDates, 14, 7);
  const trialsDelta = trialsThisWeek - sumRange(trialDates, 14, 7);
  const todayErrors = analytics?.errors?.today ?? sumRecent(errorDates, 1);
  // درصد مصرف هیپ Node — از فیلدهای واقعی /api/health/detailed (heapUsedMB/heapTotalMB)
  const heapTotalMB = health?.memory?.heapTotalMB ?? 0;
  const memoryPct = heapTotalMB > 0 ? Math.round(((health?.memory?.heapUsedMB ?? 0) / heapTotalMB) * 100) : 0;

  // دادهٔ نمودار درآمد/ثبت‌نام در بازهٔ انتخابی
  const chartData = React.useMemo(() => {
    const days = Number(range);
    const signupMap = new Map(bucketByDay(userDates, days).map((d) => [d.day, d.count]));
    const revMap = new Map<string, number>();
    for (const r of revenueDates) {
      if (!r.d) continue;
      const t = typeof r.d === "number" ? r.d : Date.parse(r.d);
      if (!Number.isFinite(t)) continue;
      const k = new Date(t).toISOString().slice(0, 10);
      revMap.set(k, (revMap.get(k) || 0) + r.v);
    }
    return lastNDays(days).map((k) => ({
      day: k,
      signups: signupMap.get(k) || 0,
      revenueM: Math.round(((revMap.get(k) || 0) / 1_000_000) * 10) / 10,
    }));
  }, [userDates, revenueDates, range]);
  const chartTotal = React.useMemo(
    () => chartData.reduce((s, d) => s + d.signups, 0) + chartData.reduce((s, d) => s + d.revenueM, 0),
    [chartData]
  );

  // قیف تبدیل
  const funnel = { visitors: 0, signups: 0, trials: 0, conversions: 0, ...(analytics?.funnel || {}) };
  const funnelSteps = [
    { label: "بازدید احراز‌شده", value: funnel.visitors || 0, color: "hsl(var(--primary))" },
    { label: "ثبت‌نام", value: funnel.signups || 0, color: "hsl(var(--chart-5))" },
    { label: "تریال", value: funnel.trials || 0, color: "hsl(var(--warning))" },
    { label: "خرید لایسنس", value: funnel.conversions || 0, color: "hsl(var(--success))" },
  ];
  const maxFunnel = Math.max(1, ...funnelSteps.map((s) => s.value));
  const funnelTotal = funnelSteps.reduce((s, f) => s + f.value, 0);

  // دونات پلن‌ها
  const planData = React.useMemo(() => {
    const dist = saas?.planDistribution || (stats?.planDistribution || []).map((p) => ({
      plan: p.plan,
      planName: PLAN_LABELS[p.plan] || p.plan,
      count: p.count,
      pct: 0,
    }));
    return dist.filter((p) => p.count > 0);
  }, [saas, stats]);
  const planTotal = planData.reduce((s, p) => s + p.count, 0);

  // ۵ سازمان برتر
  const topTenants = React.useMemo(
    () => [...tenants].sort((a, b) => (b.counts?.invoices || 0) - (a.counts?.invoices || 0)).slice(0, 5),
    [tenants]
  );

  // فید زنده — ادغام سه منبع
  const feedItems = React.useMemo(() => {
    const items: FeedItem[] = [];
    for (const a of audit) {
      items.push({
        id: `a-${a.id}`,
        kind: "audit",
        title: a.action,
        sub: a.superAdmin?.username || "سیستم",
        geo: null,
        at: a.createdAt,
      });
    }
    for (const ev of events) {
      items.push({
        id: `e-${ev.id}`,
        kind: "event",
        title: ev.action,
        sub: ev.tenant?.name || null,
        geo: null,
        at: ev.createdAt,
      });
    }
    for (const l of feedLogins.length > 0 ? feedLogins : loginLogs) {
      items.push({
        id: `l-${l.id}`,
        kind: "login",
        title: l.user?.name || l.user?.username || l.user?.email || "کاربر",
        sub: l.tenant?.name || null,
        geo: l.location || null,
        at: l.createdAt,
      });
    }
    items.sort((x, y) => Date.parse(y.at) - Date.parse(x.at));
    return items.slice(0, 14);
  }, [audit, events, loginLogs, feedLogins]);

  const feedLoading = loading && feedItems.length === 0;
  const feedFailed =
    !loading && feedItems.length === 0 && !!fetchErrors.audit && !!fetchErrors.events && !!fetchErrors.logins;

  const rangeDays = Number(range);
  const numFmt = (n: number) => toPersianDigits(Math.round(n));
  const tomanFmt = (n: number) => formatCompactToman(Math.round(n));

  const heroStatus: { state: "up" | "degraded" | "down" | "loading" | "unknown"; label: string } = health
    ? health.status === "healthy"
      ? { state: "up", label: "پلتفرم سالم است" }
      : { state: "degraded", label: "پلتفرم با هشدار" }
    : loading
      ? { state: "loading", label: "در حال بررسی وضعیت…" }
      : { state: "unknown", label: "وضعیت نامشخص" };

  return (
    <div className="space-y-6">
      {/* ═══ ① هدر قهرمان — بنر گرادیانی برند ═══ */}
      <section
        aria-label="سربرگ مرکز فرماندهی"
        className="animate-fade-in-up relative overflow-hidden rounded-2xl bg-gradient-to-l from-teal-950 via-teal-900 to-emerald-800 p-5 text-white shadow-lg sm:p-6 dark:from-teal-950 dark:via-teal-900 dark:to-emerald-900"
      >
        {/* تزئین: هاله‌های نوری + شبکهٔ ظریف */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(620px 220px at 88% -30%, rgba(45,212,191,0.28), transparent), radial-gradient(420px 200px at 8% 130%, rgba(251,191,36,0.14), transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-teal-200/90">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              داشبورد سوپرادمین رنتال
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">مرکز فرماندهی</h2>
            {/* تاریخ و ساعت زندهٔ جلالی */}
            <p className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-teal-100/85">
              <CalendarDays className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              <span>{jalaliDate || "…"}</span>
              <span className="h-1 w-1 rounded-full bg-teal-300/50" aria-hidden="true" />
              <Clock className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              <span className="tabular-nums font-bold tracking-wide" dir="ltr" aria-live="off">
                {tehranClock || "--:--:--"}
              </span>
            </p>
          </div>
          {/* قرص وضعیت پلتفرم */}
          <div
            className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-sm"
            role="status"
            aria-label={`وضعیت پلتفرم: ${heroStatus.label}`}
          >
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              {heroStatus.state === "up" && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              )}
              <span
                className={cn(
                  "relative inline-flex h-2.5 w-2.5 rounded-full",
                  heroStatus.state === "up" && "bg-emerald-400",
                  heroStatus.state === "degraded" && "bg-amber-400",
                  heroStatus.state === "down" && "bg-rose-400",
                  (heroStatus.state === "loading" || heroStatus.state === "unknown") && "bg-teal-200/60 animate-pulse"
                )}
              />
            </span>
            <span className="text-xs font-bold">{heroStatus.label}</span>
            {health?.responseTimeMs != null && heroStatus.state === "up" && (
              <span className="hidden text-[10px] text-teal-100/70 tnum sm:inline">
                پاسخ {toPersianDigits(Math.round(health.responseTimeMs))} میلی‌ثانیه
              </span>
            )}
          </div>
        </div>

        {/* اقدامات سریع */}
        <div className="relative mt-5 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => void load()}
            disabled={refreshing}
            className="h-9 gap-1.5 rounded-xl bg-white text-teal-950 shadow-md hover:bg-teal-50"
          >
            {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {refreshing ? "در حال به‌روزرسانی…" : "به‌روزرسانی داده‌ها"}
          </Button>
          {onNavigate && (
            <>
              <Button
                size="sm"
                variant="ghost"
                className="relative h-9 gap-1.5 rounded-xl border border-white/15 bg-white/10 text-teal-50 backdrop-blur-sm hover:bg-white/20 hover:text-white"
                onClick={() => onNavigate("tickets")}
              >
                <TicketIcon className="h-3.5 w-3.5" />
                مشاهدهٔ تیکت‌ها
                {ticketsOpen != null && ticketsOpen > 0 && (
                  <span className="absolute -top-1.5 -start-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-extrabold text-teal-950 tnum">
                    {toPersianDigits(ticketsOpen)}
                  </span>
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-9 gap-1.5 rounded-xl border border-white/15 bg-white/10 text-teal-50 backdrop-blur-sm hover:bg-white/20 hover:text-white"
                onClick={() => onNavigate("blog-editor")}
              >
                <PenLine className="h-3.5 w-3.5" />
                وبلاگ جدید
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-9 gap-1.5 rounded-xl border border-white/15 bg-white/10 text-teal-50 backdrop-blur-sm hover:bg-white/20 hover:text-white"
                onClick={() => onNavigate("health")}
              >
                <HeartPulse className="h-3.5 w-3.5" />
                سلامت سیستم
              </Button>
            </>
          )}
          {/* اقدامات سئو — حفظ رفتار قبلی */}
          <Button
            size="sm"
            variant="ghost"
            className="h-9 gap-1.5 rounded-xl text-teal-100/80 hover:bg-white/10 hover:text-white"
            disabled={seoBusy !== ""}
            onClick={() => void runSeoAction("rebuild")}
          >
            {seoBusy === "rebuild" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            بازسازی سئو
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-9 gap-1.5 rounded-xl text-teal-100/80 hover:bg-white/20 hover:text-white"
            disabled={seoBusy !== ""}
            onClick={() => void runSeoAction("reindex")}
          >
            {seoBusy === "reindex" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            ایندکس فوری
          </Button>
          {fetchedAt && (
            <span className="ms-auto hidden text-[10px] text-teal-100/60 tnum md:inline">
              آخرین همگام‌سازی: {fetchedAt.toLocaleTimeString("fa-IR")}
            </span>
          )}
        </div>
      </section>

      {/* ═══ ② ردیف ۶ KPI ═══ */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" role="list" aria-label="شاخص‌های کلیدی">
        <div role="listitem">
          <KpiCard
            icon={Building2}
            label="سازمان‌های فعال"
            value={fetchErrors.tenants && tenants.length === 0 ? null : activeTenantsCount}
            format={numFmt}
            delta={fetchErrors.tenants ? null : orgsDelta}
            sub={`از ${toPersianDigits(stats?.counts?.tenants ?? tenants.length)} سازمان ثبت‌شده`}
            tileClass="from-teal-500/20 to-teal-600/5 text-teal-600 dark:text-teal-400"
            sparkValues={sparkTenants}
            sparkColor="#0d9488"
            loading={loading && tenants.length === 0 && !fetchErrors.tenants}
            errored={fetchErrors.tenants && tenants.length === 0}
            onRetry={() => void load()}
            delay={40}
          />
        </div>
        <div role="listitem">
          <KpiCard
            icon={UsersIcon}
            label="کاربران کل"
            value={fetchErrors.analytics && fetchErrors.stats && users.length === 0 ? null : totalUsers}
            format={numFmt}
            delta={fetchErrors.users ? null : usersDelta}
            sub={`${toPersianDigits(sumRecent(userDates, 7))} نفر در ۷ روز اخیر`}
            tileClass="from-emerald-500/20 to-emerald-600/5 text-emerald-600 dark:text-emerald-400"
            sparkValues={sparkUsers}
            sparkColor="#059669"
            loading={loading && users.length === 0 && !fetchErrors.users}
            errored={fetchErrors.analytics && fetchErrors.stats && fetchErrors.users && users.length === 0}
            onRetry={() => void load()}
            delay={90}
          />
        </div>
        <div role="listitem">
          <KpiCard
            icon={Wallet}
            label="MRR (درآمد ماهانه)"
            value={monthRevenue}
            format={tomanFmt}
            delta={revenueDelta}
            deltaKind="toman"
            sub={stats?.billing?.noSalesYet ? "هنوز فروشی ثبت نشده" : "درآمد تکرارشوندهٔ ماهانه"}
            tileClass="from-amber-500/20 to-amber-600/5 text-amber-600 dark:text-amber-400"
            sparkValues={sparkRevenue}
            sparkColor="#d97706"
            loading={loading && !stats && !saas && !analytics}
            errored={!!fetchErrors.stats && !!fetchErrors.saas && !!fetchErrors.analytics}
            onRetry={() => void load()}
            delay={140}
          />
        </div>
        <div role="listitem">
          <KpiCard
            icon={Radio}
            label="کاربران آنلاین"
            value={onlineUsers}
            format={numFmt}
            sub={
              presence
                ? `${toPersianDigits(presence.todaySignups ?? 0)} ثبت‌نام امروز · ${toPersianDigits(presence.onlineTenants ?? 0)} سازمان`
                : "به‌صورت لحظه‌ای"
            }
            tileClass="from-emerald-500/20 to-green-600/5 text-emerald-600 dark:text-emerald-400"
            pulse={{ tone: "live", label: "زنده — هم‌اکنون" }}
            loading={loading && !presence && !fetchErrors.presence}
            errored={!!fetchErrors.presence && !presence}
            onRetry={() => void load()}
            delay={190}
          />
        </div>
        <div role="listitem">
          <KpiCard
            icon={TicketIcon}
            label="تیکت‌های باز"
            value={ticketsOpen}
            format={numFmt}
            sub={ticketsOpen != null && ticketsOpen > 0 ? "در انتظار پاسخ شما" : "موردی باز نیست"}
            tileClass="from-rose-500/20 to-rose-600/5 text-rose-600 dark:text-rose-400"
            pulse={
              ticketsOpen === 0
                ? { tone: "ok", label: "همهٔ تیکت‌ها پاسخ داده شده‌اند" }
                : { tone: "warn", label: "در انتظار پاسخ شما" }
            }
            loading={adminAlerts.loading && !adminAlerts.data}
            errored={adminAlerts.error && !adminAlerts.data}
            onRetry={adminAlerts.refresh}
            delay={240}
          />
        </div>
        <div role="listitem">
          <KpiCard
            icon={UserPlus}
            label="ثبت‌نام آزمایشی این هفته"
            value={fetchErrors.users ? null : trialsThisWeek}
            format={numFmt}
            delta={fetchErrors.users ? null : trialsDelta}
            sub={`مجموع تریال‌ها: ${toPersianDigits(users.filter((u) => u.isTrial).length)}`}
            tileClass="from-orange-500/20 to-orange-600/5 text-orange-600 dark:text-orange-400"
            sparkValues={sparkTrials}
            sparkColor="#ea580c"
            loading={loading && users.length === 0 && !fetchErrors.users}
            errored={!!fetchErrors.users && users.length === 0}
            onRetry={() => void load()}
            delay={290}
          />
        </div>
      </div>

      {/* ═══ ②-ب — ردیف KPI رشد و نگهداشت SaaS + انتخاب بازه (ADMIN-UPGRADE) ═══ */}
      <section aria-label="رشد و نگهداشت SaaS" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Target className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            رشد و نگهداشت SaaS
          </h3>
          <ToggleGroup
            type="single"
            value={kpiRange}
            onValueChange={(v) => v && setKpiRange(v as "7" | "30" | "90")}
            variant="outline"
            size="sm"
            className="gap-1"
            aria-label="بازهٔ شاخص‌های رشد"
          >
            <ToggleGroupItem value="7" className="h-7 px-2.5 text-[11px]">۷ روز</ToggleGroupItem>
            <ToggleGroupItem value="30" className="h-7 px-2.5 text-[11px]">۳۰ روز</ToggleGroupItem>
            <ToggleGroupItem value="90" className="h-7 px-2.5 text-[11px]">۹۰ روز</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" role="list" aria-label="شاخص‌های رشد و نگهداشت">
          <div role="listitem">
            <KpiCard
              icon={UsersIcon}
              label={`کاربران فعال ${kpiRange === "7" ? "۷" : kpiRange === "30" ? "۳۰" : "۹۰"} روزه`}
              value={fetchErrors.logins && loginLogs.length === 0 ? null : activeUsersInRange}
              format={numFmt}
              sub={`${toPersianDigits(loginLogs.length)} ورود اخیر پایش شد`}
              tileClass="from-teal-500/20 to-teal-600/5 text-teal-600 dark:text-teal-400"
              sparkValues={activeUsersSpark}
              sparkColor="#0d9488"
              loading={loading && loginLogs.length === 0 && !fetchErrors.logins}
              errored={!!fetchErrors.logins && loginLogs.length === 0}
              onRetry={() => void load()}
              delay={40}
            />
          </div>
          <div role="listitem">
            <KpiCard
              icon={Rocket}
              label="نرخ تبدیل تریال به پرداختی"
              value={fetchErrors.analytics ? null : trialToPaidPct}
              format={(n) => `${toPersianDigits(Math.round(n * 10) / 10)}٪`}
              sub={
                funnelForKpi.trials > 0
                  ? `${toPersianDigits(funnelForKpi.conversions || 0)} خرید از ${toPersianDigits(funnelForKpi.trials)} تریال`
                  : "هنوز تریالی برای محاسبه نیست"
              }
              tileClass="from-amber-500/20 to-amber-600/5 text-amber-600 dark:text-amber-400"
              loading={loading && !analytics && !fetchErrors.analytics}
              errored={!!fetchErrors.analytics}
              onRetry={() => void load()}
              delay={90}
            />
          </div>
          <div role="listitem">
            <KpiCard
              icon={TrendingDown}
              label="نرخ ریزش (Churn)"
              value={fetchErrors.saas && fetchErrors.analytics ? null : churnPct}
              format={(n) => `${toPersianDigits(Math.round(n * 10) / 10)}٪`}
              sub={
                saas?.churn?.churnedLast30 != null
                  ? `${toPersianDigits(saas.churn.churnedLast30)} ریزش در ۳۰ روز اخیر`
                  : "بدون ریزش ثبت‌شده"
              }
              tileClass="from-rose-500/20 to-rose-600/5 text-rose-600 dark:text-rose-400"
              pulse={
                churnPct != null && churnPct > 0
                  ? { tone: "warn", label: "نیاز به توجه" }
                  : { tone: "ok", label: "ریزشی ثبت نشده" }
              }
              loading={loading && !saas && !analytics}
              errored={!!fetchErrors.saas && !!fetchErrors.analytics}
              onRetry={() => void load()}
              delay={140}
            />
          </div>
          <div role="listitem">
            <KpiCard
              icon={UserPlus}
              label={`ثبت‌نام جدید (${kpiRange === "7" ? "۷" : kpiRange === "30" ? "۳۰" : "۹۰"} روز)`}
              value={fetchErrors.users ? null : signupsInRange}
              format={numFmt}
              delta={fetchErrors.users ? null : signupsInRange - signupsPrevRange}
              sub={`دورهٔ قبل: ${toPersianDigits(signupsPrevRange)} نفر`}
              tileClass="from-emerald-500/20 to-emerald-600/5 text-emerald-600 dark:text-emerald-400"
              sparkValues={signupsSpark}
              sparkColor="#059669"
              loading={loading && users.length === 0 && !fetchErrors.users}
              errored={!!fetchErrors.users && users.length === 0}
              onRetry={() => void load()}
              delay={190}
            />
          </div>
        </div>
      </section>

      {/* ═══ مرکز اقدام‌ها — کارت‌های «نیاز به توجه» (حفظ رفتار قبلی) ═══ */}
      <ActionCenter token={token} onNavigate={onNavigate} />

      {/* ═══ ADMIN-UPGRADE(100x) — تمرکز امروز: چک‌لیست اقدام + انتشارهای امروز ═══ */}
      <TodayFocus
        alertsData={adminAlerts.data}
        alertsLoading={adminAlerts.loading}
        alertsError={adminAlerts.error}
        onRetryAlerts={adminAlerts.refresh}
        blogSched={blogSched}
        blogLoading={loading}
        blogFailed={!!fetchErrors.blogSched}
        onRetryBlog={() => void load()}
        onNavigate={onNavigate}
      />

      {/* ═══ ③ نمودار روند درآمد/ثبت‌نام ═══ */}
      <PremiumCard delay={80}>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ActivityIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                روند ثبت‌نام و درآمد — {toPersianDigits(rangeDays)} روز اخیر
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                کاربران تازه‌ثبت‌نام‌شده و درآمد لایسنس‌های فعال در هر روز
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden items-center gap-1.5 text-[10px] text-muted-foreground sm:flex">
                <span className="h-2 w-2 rounded-full bg-teal-600" aria-hidden="true" />
                ثبت‌نام
                <span className="mx-1 h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                درآمد (تومان)
              </span>
              <ToggleGroup
                type="single"
                value={range}
                onValueChange={(v) => v && setRange(v as "7" | "30" | "90")}
                variant="outline"
                size="sm"
                className="gap-1"
                aria-label="بازهٔ نمودار"
              >
                <ToggleGroupItem value="7" className="h-8 px-3 text-xs">۷ روز</ToggleGroupItem>
                <ToggleGroupItem value="30" className="h-8 px-3 text-xs">۳۰ روز</ToggleGroupItem>
                <ToggleGroupItem value="90" className="h-8 px-3 text-xs">۹۰ روز</ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>
        </CardHeader>
        <CardContent className="h-64">
          {loading && users.length === 0 ? (
            <Skeleton className="h-full w-full" />
          ) : fetchErrors.users && chartTotal === 0 ? (
            <CardError onRetry={() => void load()} label="دریافت روند ثبت‌نام ناموفق بود" />
          ) : chartTotal === 0 ? (
            <EmptyState
              icon={UserPlus}
              title="هنوز ثبت‌نامی ندارید"
              hint="لینک دعوت یا کمپین پیامکی را از تب «پیام‌های گروهی» بفرستید؛ با اولین ثبت‌نام واقعی، روند اینجا رسم می‌شود."
              ctaLabel="ارسال پیام گروهی"
              onCta={onNavigate ? () => onNavigate("messaging") : undefined}
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="signupFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0d9488" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v: string) => toJalali(new Date(v)).slice(5)}
                  interval="preserveStartEnd"
                  minTickGap={28}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="signups"
                  width={30}
                  tick={{ fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <YAxis yAxisId="revenue" orientation="right" hide />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload?.length) {
                      const datum = payload[0]?.payload as { day?: string; signups?: number; revenueM?: number } | undefined;
                      if (!datum) return null;
                      return (
                        <div dir="rtl" className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
                          <p className="mb-1.5 font-bold">{label ? formatJalaliDayLabel(String(label)) : datum.day}</p>
                          <p className="flex items-center gap-1.5 tnum">
                            <span className="h-2 w-2 rounded-full bg-teal-600" aria-hidden="true" />
                            {toPersianDigits(datum.signups ?? 0)} ثبت‌نام
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 tnum">
                            <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                            {formatCompactToman(Math.round((datum.revenueM ?? 0) * 1_000_000))}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenueM"
                  stroke="#f59e0b"
                  strokeWidth={1.8}
                  fill="url(#revenueFill)"
                  isAnimationActive={false}
                />
                <Area
                  yAxisId="signups"
                  type="monotone"
                  dataKey="signups"
                  stroke="#0d9488"
                  strokeWidth={2.2}
                  fill="url(#signupFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </PremiumCard>

      {/* ═══ ④ دونات پلن‌ها + قیف تبدیل ═══ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PremiumCard delay={120}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              سهم پلن‌ها از سازمان‌ها
            </CardTitle>
            <CardDescription className="text-xs">توزیع پلن فعال سازمان‌های ثبت‌شده</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && planData.length === 0 ? (
              <Skeleton className="h-48 w-full" />
            ) : fetchErrors.saas && fetchErrors.stats && planData.length === 0 ? (
              <CardError onRetry={() => void load()} label="دریافت توزیع پلن‌ها ناموفق بود" />
            ) : planData.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="هنوز سازمانی ثبت نشده"
                hint="با اولین ثبت‌نام کاربر، سازمان او خودکار ساخته می‌شود و سهم پلن‌ها اینجا رسم می‌شود."
                ctaLabel="مدیریت سازمان‌ها"
                onCta={onNavigate ? () => onNavigate("tenants") : undefined}
              />
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="relative h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <RPieChart>
                      <Pie
                        data={planData}
                        dataKey="count"
                        nameKey="planName"
                        innerRadius="62%"
                        outerRadius="90%"
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {planData.map((p) => (
                          <Cell key={p.plan} fill={PLAN_COLORS[p.plan] || "hsl(var(--chart-2))"} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload?.length) {
                            const p = payload[0];
                            return (
                              <div dir="rtl" className="rounded-md border border-border bg-popover px-3 py-1.5 text-xs shadow-sm">
                                {p.name}: <span className="font-bold tnum">{formatNumber(Number(p.value))}</span>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </RPieChart>
                  </ResponsiveContainer>
                  {/* برچسب مرکزی */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-2xl font-extrabold tnum tabular-nums">{toPersianDigits(planTotal)}</p>
                    <p className="text-[10px] text-muted-foreground">سازمان</p>
                  </div>
                </div>
                <div className="w-full flex-1 space-y-1.5">
                  {planData.map((p) => (
                    <div key={p.plan} className="flex items-center justify-between text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: PLAN_COLORS[p.plan] || "hsl(var(--chart-2))" }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{p.planName || PLAN_LABELS[p.plan] || p.plan}</span>
                      </div>
                      <span className="shrink-0 text-muted-foreground tnum">
                        {formatNumber(p.count)} سازمان · {toPersianDigits(p.pct ?? 0)}٪
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </PremiumCard>

        <PremiumCard delay={160}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ArrowDown className="h-4 w-4 text-primary" aria-hidden="true" />
              قیف تبدیل
            </CardTitle>
            <CardDescription className="text-xs">از بازدید احراز‌شده تا خرید واقعی</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading && !analytics ? (
              [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-9 w-full" />)
            ) : fetchErrors.analytics && funnelTotal === 0 ? (
              <CardError onRetry={() => void load()} label="دریافت قیف تبدیل ناموفق بود" />
            ) : funnelTotal === 0 ? (
              <EmptyState
                icon={Search}
                title="قیف تبدیل هنوز خالی است"
                hint="پس از اولین بازدیدها و ثبت‌نام‌ها، نرخ تبدیل هر مرحله به‌صورت واقعی اینجا محاسبه می‌شود."
                ctaLabel="مشاهدهٔ تحلیل‌ها"
                onCta={onNavigate ? () => onNavigate("analytics") : undefined}
              />
            ) : (
              funnelSteps.map((s, i) => {
                // درصد هر مرحله — نسبت به سرِ قیف؛ اگر سر صفر باشد، نسبت به مرحلهٔ قبل
                const head = funnelSteps[0].value;
                const prev = i > 0 ? funnelSteps[i - 1].value : 0;
                const ref = head > 0 ? head : prev;
                const pct = i > 0 && ref > 0 ? Math.round((s.value / ref) * 100) : null;
                return (
                  <div key={s.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{s.label}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-9 text-[10px] font-medium text-muted-foreground tnum">
                          {pct != null ? `${toPersianDigits(pct)}٪` : "—"}
                        </span>
                        <span className="min-w-12 text-end font-bold tnum">{formatNumber(s.value)}</span>
                      </span>
                    </div>
                    <div className="relative h-6 overflow-hidden rounded-md bg-muted">
                      <div
                        className="h-full rounded-md transition-all duration-700"
                        style={{
                          width: `${Math.max((s.value / maxFunnel) * 100, s.value > 0 ? 4 : 0)}%`,
                          backgroundColor: s.color,
                          opacity: 0.85,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
            {!loading && !fetchErrors.analytics && (funnel.signups || 0) > 0 && (
              <p className="pt-1 text-center text-[10px] text-muted-foreground">
                نرخ تبدیل تریال به خرید:{" "}
                <span className="font-bold tnum">
                  {toPersianDigits(funnel.trials > 0 ? Math.round(((funnel.conversions || 0) / funnel.trials) * 100) : 0)}٪
                </span>
              </p>
            )}
          </CardContent>
        </PremiumCard>
      </div>

      {/* ═══ ⑤ فید زندهٔ فعالیت + ⑥ کارت گوگل مپ ═══ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* فید زنده */}
        <PremiumCard className="lg:col-span-2" delay={200}>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>
                  جریان زندهٔ فعالیت
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  رخدادهای مدیریتی و ورود کاربران — نوسازی خودکار هر ۳۰ ثانیه
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-[11px] text-primary"
                onClick={() => void loadFeed()}
                disabled={feedPulsing}
              >
                {feedPulsing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                نوسازی
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* ردیف shimmer حین نوسازی */}
            {feedPulsing && (
              <div
                className="mb-2 h-1.5 w-full animate-pulse rounded-full bg-gradient-to-l from-primary/50 via-primary/20 to-transparent"
                aria-hidden="true"
              />
            )}
            <div
              className={cn(
                "max-h-[420px] space-y-1 overflow-y-auto pe-1 transition-opacity",
                feedPulsing && "opacity-60"
              )}
              style={{ scrollbarWidth: "thin" }}
              role="log"
              aria-label="رخدادهای زندهٔ پلتفرم"
            >
              {feedLoading ? (
                [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-11 w-full" />)
              ) : feedFailed ? (
                <CardError onRetry={() => void loadFeed()} label="دریافت رخدادها ناموفق بود" />
              ) : feedItems.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">رخدادی ثبت نشده است</p>
              ) : (
                feedItems.map((item) => {
                  const meta =
                    item.kind === "login"
                      ? { Icon: LogIn, kindLabel: "ورود", tile: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" }
                      : item.kind === "audit"
                        ? { Icon: ShieldCheck, kindLabel: "مدیریت", tile: "bg-teal-500/10 text-teal-600 dark:text-teal-400" }
                        : { Icon: Zap, kindLabel: "رخداد", tile: "bg-amber-500/10 text-amber-600 dark:text-amber-400" };
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-muted/50"
                    >
                      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", meta.tile)}>
                        <meta.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-bold" title={item.title}>
                          {item.kind === "login" ? `ورود: ${item.title}` : item.title}
                        </p>
                        <p className="flex items-center gap-1 truncate text-[10px] text-muted-foreground">
                          {meta.kindLabel}
                          {item.sub ? ` · ${item.sub}` : ""}
                          {item.geo && (
                            <>
                              <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                              {item.geo}
                            </>
                          )}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground tnum">{timeAgoFa(item.at)}</span>
                    </div>
                  );
                })
              )}
            </div>
            {onNavigate && feedItems.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 w-full text-xs text-primary"
                onClick={() => onNavigate("audit-live")}
              >
                مشاهدهٔ جریان زندهٔ کامل
              </Button>
            )}
          </CardContent>
        </PremiumCard>

        {/* کارت امتیاز گوگل مپ */}
        <PremiumCard delay={240}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              امتیاز گوگل مپ
            </CardTitle>
            <CardDescription className="text-xs">نمایش ستاره در نتایج جستجوی گوگل</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && !gmaps ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-9 w-full" />
              </div>
            ) : fetchErrors.gmaps ? (
              <CardError onRetry={() => void load()} label="دریافت وضعیت گوگل مپ ناموفق بود" />
            ) : gmaps?.active && gmaps.ratingValue && gmaps.reviewCount ? (
              <div className="flex h-full flex-col gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StarRow value={gmaps.ratingValue} size="h-5 w-5" />
                    <span className="text-lg font-extrabold tnum tabular-nums">
                      {gmaps.ratingValue.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}
                    </span>
                    <span className="text-[10px] text-muted-foreground">از ۵</span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    بر اساس <span className="font-bold tnum">{toPersianDigits(gmaps.reviewCount)}</span> نظر در گوگل مپ
                  </p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Button size="sm" className="h-9 gap-1.5 rounded-xl bg-amber-500 text-white shadow-sm hover:bg-amber-600" asChild>
                    <a
                      href={gmaps.mapsUrl || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="مشاهدهٔ پروفایل در گوگل مپ"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      مشاهده در گوگل مپ
                    </a>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 rounded-xl"
                    onClick={() => onNavigate?.("google-maps")}
                  >
                    مدیریت
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col gap-3">
                <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                      ستاره گوگل مپ در نتایج جستجو فعال نیست
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      امتیاز و تعداد نظرات پروفایل کسب‌وکار خود را از تب «نظرات گوگل مپ» ثبت کنید تا ستاره‌ها کنار سایت
                      در گوگل نمایش داده شوند.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="mt-auto h-9 gap-1.5 rounded-xl"
                  onClick={() => onNavigate?.("google-maps")}
                >
                  <Star className="h-3.5 w-3.5" />
                  فعال‌سازی ستاره‌ها
                </Button>
              </div>
            )}
          </CardContent>
        </PremiumCard>
      </div>

      {/* ═══ ⑦ شبکهٔ سلامت سیستم ═══ */}
      <PremiumCard delay={280}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <HeartPulse className="h-4 w-4 text-primary" aria-hidden="true" />
            سلامت سیستم
          </CardTitle>
          <CardDescription className="text-xs">وضعیت لحظه‌ای زیرساخت و سرویس‌های جانبی پلتفرم</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && !health ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : fetchErrors.health ? (
            <CardError onRetry={() => void load()} label="دریافت وضعیت سلامت ناموفق بود" />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <HealthTile
                  icon={DatabaseIcon}
                  label="دیتابیس SQLite"
                  status={health?.services?.database?.status === "up" ? "up" : health ? "down" : "unknown"}
                  detail={`تأخیر ${toPersianDigits(health?.services?.database?.latencyMs ?? 0)} میلی‌ثانیه`}
                />
                <HealthTile
                  icon={Server}
                  label="API اصلی"
                  status={health?.status === "healthy" ? "up" : health ? "degraded" : "unknown"}
                  detail={`پاسخ ${toPersianDigits(Math.round(health?.responseTimeMs ?? 0))} میلی‌ثانیه`}
                />
                <HealthTile
                  icon={Wifi}
                  label="سرویس WebSocket"
                  status={health?.services?.realtime?.status === "up" ? "up" : health ? "down" : "unknown"}
                  detail={
                    health?.services?.realtime?.port
                      ? `پورت ${toPersianDigits(health.services.realtime.port)}`
                      : "Realtime چت"
                  }
                />
                <HealthTile
                  icon={Search}
                  label="موتور سئو (SEO-worker)"
                  status={miniServices.seo === true ? "up" : miniServices.seo === false ? "down" : "unknown"}
                  detail="پورت ۳۰۳۵"
                />
              </div>
              {/* F4 — ردیف فشردهٔ شاخص‌های زنده: تأخیر DB، حجم upload، حافظهٔ فرایند */}
              {vitals && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-[10.5px] text-muted-foreground">
                  <span className="flex items-center gap-1.5" title="پینگ مستقیم دیتابیس (SELECT 1)">
                    <DatabaseIcon
                      className={cn(
                        "h-3 w-3",
                        vitals.dbStatus === "up" ? "text-emerald-500" : "text-rose-500"
                      )}
                      aria-hidden="true"
                    />
                    تأخیر DB: <strong className="tnum text-foreground">{toPersianDigits(vitals.dbLatencyMs)} میلی‌ثانیه</strong>
                  </span>
                  <span className="flex items-center gap-1.5" title="حجم بازگشتی پوشهٔ upload پروژه">
                    <HardDrive className="h-3 w-3" aria-hidden="true" />
                    پوشهٔ آپلود: <strong className="tnum text-foreground">{formatCompactBytes(vitals.upload.totalBytes)}</strong>
                    {vitals.upload.files > 0 && (
                      <span className="tnum">({toPersianDigits(vitals.upload.files)} فایل)</span>
                    )}
                    {vitals.upload.error && <span className="text-rose-500">{vitals.upload.error}</span>}
                  </span>
                  <span className="flex items-center gap-1.5" title="حافظهٔ فرایند Node (rss / heap)">
                    <Cpu className="h-3 w-3" aria-hidden="true" />
                    حافظه: <strong className="tnum text-foreground">
                      {toPersianDigits(vitals.memory.rssMB)} / {toPersianDigits(vitals.memory.heapTotalMB)} مگابایت
                    </strong>
                  </span>
                  {vitals.cached && <span className="ms-auto text-[9.5px]">کش ۶۰ ثانیه‌ای</span>}
                </div>
              )}
              {/* نوار سرویس‌های جانبی */}
              <div className="flex flex-wrap items-center gap-1.5">
                <MiniChip label="مودیان مک" ok={miniServices.modian} />
                <MiniChip label="پخش رخداد" ok={miniServices.audit} />
                <MiniChip
                  label="هوش مصنوعی"
                  ok={health?.services?.ai?.status === "up" ? true : health ? false : null}
                />
                <MiniChip
                  label={`حافظهٔ هیپ ${toPersianDigits(memoryPct)}٪`}
                  ok={memoryPct < 85}
                />
                <MiniChip
                  label={`خطاهای امروز ${toPersianDigits(todayErrors)}`}
                  ok={todayErrors === 0}
                />
                <span className="ms-auto hidden items-center gap-1 text-[10px] text-muted-foreground tnum lg:flex">
                  <Cpu className="h-3 w-3" aria-hidden="true" />
                  حافظهٔ فرایند: {toPersianDigits(Math.round(health?.memory?.rssMB ?? 0))} مگابایت
                </span>
              </div>
            </>
          )}
        </CardContent>
      </PremiumCard>

      {/* ═══ ⑧ جدول‌های پایانی: ۵ سازمان برتر + ۵ مقالهٔ بلاگ ═══ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PremiumCard delay={320}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              پرکاربردترین سازمان‌ها
            </CardTitle>
            <CardDescription className="text-xs">بر اساس تعداد فاکتور صادرشده</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {loading && tenants.length === 0 ? (
              [1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full" />)
            ) : fetchErrors.tenants && tenants.length === 0 ? (
              <CardError onRetry={() => void load()} label="دریافت سازمان‌ها ناموفق بود" />
            ) : topTenants.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="سازمانی برای نمایش نیست"
                hint="پرکاربردترین سازمان‌ها بر اساس تعداد فاکتور، پس از اولین فعالیت کاربران اینجا ظاهر می‌شوند."
                ctaLabel="مدیریت کاربران"
                onCta={onNavigate ? () => onNavigate("users") : undefined}
              />
            ) : (
              topTenants.map((t, i) => (
                <div
                  key={t.id}
                  className="flex items-center gap-2.5 rounded-xl border border-border/40 bg-muted/20 p-2 transition-colors hover:bg-muted/40"
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold tnum",
                      i === 0
                        ? "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm"
                        : i === 1
                          ? "bg-gradient-to-br from-zinc-300 to-zinc-400 text-zinc-800 dark:from-zinc-500 dark:to-zinc-600 dark:text-white"
                          : i === 2
                            ? "bg-gradient-to-br from-orange-400 to-orange-600 text-white"
                            : "bg-muted text-muted-foreground"
                    )}
                    aria-label={`رتبهٔ ${toPersianDigits(i + 1)}`}
                  >
                    {toPersianDigits(i + 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold" title={t.name}>
                      {t.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground tnum">
                      {toPersianDigits(t.counts?.users ?? 0)} کاربر · {toPersianDigits(t.counts?.products ?? 0)} کالا
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                      {PLAN_LABELS[t.plan] || t.plan}
                    </Badge>
                    <span className="flex items-center gap-0.5 text-[10px] font-bold text-muted-foreground tnum">
                      <Zap className="h-2.5 w-2.5 text-amber-500" aria-hidden="true" />
                      {toPersianDigits(t.counts?.invoices ?? 0)} فاکتور
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </PremiumCard>

        <PremiumCard delay={360}>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                  تازه‌ترین مقالات بلاگ
                </CardTitle>
                <CardDescription className="text-xs">آخرین مقالات منتشرشدهٔ عمومی</CardDescription>
              </div>
              {blogSched?.stats && (
                <Badge variant="secondary" className="gap-1 text-[9px] tnum">
                  <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                  {toPersianDigits(blogSched.stats.published ?? 0)} منتشرشده · {toPersianDigits(blogSched.stats.scheduled ?? 0)} در صف
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {loading && blogPosts.length === 0 ? (
              [1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full" />)
            ) : fetchErrors.blogPosts && blogPosts.length === 0 ? (
              <CardError onRetry={() => void load()} label="دریافت مقالات بلاگ ناموفق بود" />
            ) : blogPosts.length === 0 ? (
              <EmptyState
                icon={PenLine}
                title="هنوز مقاله‌ای منتشر نشده"
                hint="با اولین انتشار مقاله از ویرایشگر بلاگ، فهرست تازه‌ترین‌ها اینجا نمایش داده می‌شود."
                ctaLabel="ساخت وبلاگ"
                onCta={onNavigate ? () => onNavigate("blog-editor") : undefined}
              />
            ) : (
              blogPosts.map((p) => (
                <a
                  key={p.id}
                  href={`/blog/${p.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2.5 rounded-xl border border-border/40 bg-muted/20 p-2 transition-colors hover:bg-muted/40"
                  aria-label={`مقالهٔ ${p.title} — بازکردن در سایت`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold transition-colors group-hover:text-primary" title={p.title}>
                      {p.title}
                    </p>
                    <p className="text-[10px] text-muted-foreground tnum">
                      {BLOG_CATEGORY_FA[p.category] || p.category} · {toPersianDigits(p.readingTime ?? 0)} دقیقه مطالعه
                      {p.publishedAt ? ` · ${formatJalaliDayLabel(p.publishedAt)}` : ""}
                    </p>
                  </div>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                </a>
              ))
            )}
          </CardContent>
        </PremiumCard>
      </div>

      {/* فوتر: یادداشت اعتماد */}
      <div className="flex flex-wrap items-center justify-center gap-3 pb-2 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          داده‌های این داشبورد صددرصد واقعی هستند
        </span>
        <span className="flex items-center gap-1">
          <Server className="h-3 w-3" aria-hidden="true" />
          بدون هیچ دادهٔ نمایشی
        </span>
        <span className="flex items-center gap-1">
          <Brain className="h-3 w-3" aria-hidden="true" />
          فید فعالیت هر ۳۰ ثانیه در پس‌زمینه تازه می‌شود
        </span>
      </div>
    </div>
  );
}
