"use client";

import * as React from "react";
import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
import {
 ArrowUpRight,
 ArrowDownRight,
 Plus,
 Download,
 Sparkles,
 FileText,
 Clock,
 BarChart3,
 Rocket,
 Package,
 Users,
 BookOpen,
 Landmark,
 TrendingUp,
 TrendingDown,
 Wallet,
 Loader2,
 RefreshCw,
 Activity,
 Zap,
 Truck,
 PackageCheck,
 FileSignature,
 Gauge,
 Wrench,
 CalendarDays,
 CalendarClock,
 AlertTriangle,
 Boxes,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ux/empty-state";
import { exportToCSV } from "@/components/ux/export-utils";
import { MigrationWizard } from "@/components/ux/migration-wizard";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, formatNumber } from "@/lib/persian";
import { authFetch, getAuthToken } from "@/lib/auth-fetch";
import { useCachedData, scopedKey } from "@/lib/client-cache";
// USER-CONTENT(3-d): متن‌های خوش‌آمد داشبورد از پنل سوپرادمین قابل‌ویرایش است
import { getUserContent, useUserContentOverrides } from "@/lib/user-content";
// v35.1: کارت «گام‌های طلایی» تریال — پیشنهاد ۱ سند روانشناسی فروش
import { TrialProgressCard } from "@/components/dashboard/trial-progress-card";
import { WeeklyValueBanner } from "@/components/dashboard/weekly-value-banner";
// v35.5: کارت «گزارش هفتگی مدیر» + اشتراک واتساپ/تلگرام — نقشهٔ راه ۶-۱
import { WeeklyDigestCard } from "@/components/dashboard/weekly-digest-card";
// v35.7 (۴-۵): بلاگ‌لینک از داشبورد — مقالهٔ مرتبط با ماژول فعال
import { RelatedArticleCard } from "@/components/dashboard/related-article-card";

/* ============ داده‌ها (خالی — برای کاربر جدید) ============ */
// RENTAL OS: برچسب‌های KPI حالت خالی — تمرکز بر عملیات اجاره
const KPIS: {
 id: string;
 label: string;
 trend: "up" | "down";
 positive: boolean;
}[] = [
 { id: "deliveries", label: "تحویل‌های امروز", trend: "up", positive: true },
 { id: "returns", label: "بازگشت‌های امروز", trend: "up", positive: true },
 { id: "contracts", label: "قراردادهای فعال", trend: "up", positive: true },
 { id: "utilization", label: "نرخ بهره‌وری ناوگان", trend: "up", positive: true },
];

const CASH_FLOW_DATA: { day: string; in: number; out: number }[] = [];
const EXPENSE_BREAKDOWN: { name: string; value: number; color: string }[] = [];
// RENTAL OS: هشدارهای ثابت — action اختیاری برای هدایت به ماژول مرتبط (اجاره)
const ALERTS: {
 type: "warning" | "info" | "success" | "danger";
 title: string;
 message: string;
 count: number;
 action?: "rental-maintenance" | "rental-contracts" | "rental-delivery" | "rental-reservations" | "rental-equipment";
}[] = [];

/* ============ داشبورد ============ */
// FIX(21-C): شکل داده‌ی کش‌شده‌ی داشبورد (برای stale-while-revalidate)
interface DashSnapshot {
 kpis: { revenue: number; expenses: number; profit: number; cash: number; receivable: number; payable: number };
 counts: { invoices: number; parties: number; products: number; checks: number; employees: number; pendingReminders: number; lowStockProducts: number };
 recentInvoices: { id: string; number: string; partyName: string; total: number; status: string; type: string; date: string }[];
 dueChecks: { id: string; amount: number; dueDate: string; type: string }[];
 // RENTAL OS: شاخص‌های عملیات اجاره (additive — کلید اختیاری برای سازگاری)
 rental?: RentalSnapshot | null;
}

// RENTAL OS: شاخص‌های اجاره از /api/dashboard (فیلد rental)
interface RentalSnapshot {
 deliveriesToday: number;
 returnsToday: number;
 activeContracts: number;
 overdueContracts: number;
 overdueReservations: number;
 lateFeesTotal: number;
 rentalRevenueMonth: number;
 fleet: { total: number; rented: number; reserved: number; maintenance: number; available: number; damaged: number; retired: number; active: number };
 utilization: number;
 maintenance: { open: number; scheduled: number; overdueService: number };
 reservationsToday: RentalDashReservation[];
 reservationsTomorrow: RentalDashReservation[];
 dailyRevenue: { date: string; revenue: number }[];
}

interface RentalDashReservation {
 id: string;
 code: string;
 customerName: string;
 customerPhone?: string | null;
 startDate: string;
 endDate: string;
 status: string;
 totalAmount: number;
 equipmentName: string;
 equipmentCode: string;
}

// وضعیت‌های rental برای تقویم کوچک
function rentalStatusBadge(status: string): { label: string; cls: string } {
 switch (status) {
 case "ACTIVE":
 return { label: "در حال اجاره", cls: "bg-success/10 text-success" };
 case "OVERDUE":
 return { label: "سررسیدنشده", cls: "bg-destructive/10 text-destructive animate-glow-pulse" };
 case "RETURNED":
 return { label: "بازگشت‌شده", cls: "bg-muted text-muted-foreground" };
 case "DRAFT":
 return { label: "پیش‌نویس", cls: "bg-muted text-muted-foreground" };
 case "CANCELLED":
 return { label: "لغوشده", cls: "bg-muted text-muted-foreground" };
 default:
 return { label: "تأییدشده", cls: "bg-primary/10 text-primary" };
 }
}

export function Dashboard() {
 const { toast } = useToast();
const [migrationOpen, setMigrationOpen] = React.useState(false);
 // USER-CONTENT(3-d): متن‌های خوش‌آمد از سوپرادمین قابل‌ویرایش — با تغییر
 // override ها دوباره رندر می‌شود (fallback امن به متن پیش‌فرض کد)
 const userContentOverrides = useUserContentOverrides();
 void userContentOverrides;
 const welcomeTitle = getUserContent("dashboard.welcome_title", "به رنتال خوش آمدید");
 const welcomeSubtitle = getUserContent(
 "dashboard.welcome_subtitle",
 "سامانهٔ مدیریت اجارهٔ تجهیزات شما آماده است. برای شروع، اولین تجهیز خود را ثبت کنید و نخستین رزرو را در تقویم اجاره ایجاد کنید تا داشبورد عملیات با داده‌های واقعی شما پر شود."
 );
 // FIX(21-C — کش SWR، تعمیم الگوی WH-6): داده‌های داشبورد stale-while-revalidate
 // می‌شوند — بازگشت به داشبورد آنی از کش رندر می‌شود و در پس‌زمینه بی‌صدا
 // تازه می‌شود؛ اسپینر فقط در اولین بازدیدِ بدون کش ظاهر می‌شود.
 const dashboardCache = useCachedData<DashSnapshot>(
 scopedKey("dashboard_main", getAuthToken()),
 async () => {
 const res = await authFetch("/api/dashboard", { cache: "no-store" });
 if (!res.ok) {
 const errJson = await res.json().catch(() => ({}));
 if (res.status === 401) throw new Error("نشست منقضی شده. لطفاً دوباره وارد شوید.");
 throw new Error(errJson?.error || "خطا در دریافت اطلاعات داشبورد");
 }
 const json = await res.json();
 if (!json.success || !json.data) throw new Error(json?.error || "داده‌ای از سرور دریافت نشد");
 // استفاده از فاکتورهای اخیر از پاس داشبورد (در صورت وجود) — از فراخوانی مجزا خودداری کن
 let recentInvoices: { id: string; number: string; partyName: string; total: number; status: string; type: string; date: string }[] = (json.data.recentInvoices || []).map((inv: Record<string, unknown>) => ({
 id: String(inv.id || ""),
 number: String(inv.number || inv.invoiceNumber || "—"),
 partyName: String(inv.partyName || (inv.party as { name?: string })?.name || "—"),
 total: Number(inv.total || inv.totalAmount || 0),
 status: String(inv.status || "DRAFT"),
 type: String(inv.type || "SALE"),
 date: String(inv.date || inv.createdAt || ""),
 }));
 // fallback: اگر داشبورد فاکتورها را برنگرداند، جداگانه بگیر
 if (recentInvoices.length === 0) {
 try {
 const invRes = await authFetch("/api/v1/invoices?limit=5", { cache: "no-store" });
 if (invRes.ok) {
 const invJson = await invRes.json();
 if (invJson.success && Array.isArray(invJson.data)) {
 recentInvoices = invJson.data.slice(0, 5).map((inv: Record<string, unknown>) => ({
 id: String(inv.id || ""),
 number: String(inv.number || inv.invoiceNumber || "—"),
 partyName: String(inv.partyName || (inv.party as { name?: string })?.name || "—"),
 total: Number(inv.total || inv.totalAmount || 0),
 status: String(inv.status || "DRAFT"),
 type: String(inv.type || "SALE"),
 date: String(inv.date || inv.createdAt || ""),
 }));
 }
 }
 } catch {
 // ignore invoice fetch error
 }
 }
 return {
 kpis: json.data.kpis || { revenue: 0, expenses: 0, profit: 0, cash: 0, receivable: 0, payable: 0 },
 counts: json.data.counts || { invoices: 0, parties: 0, products: 0, checks: 0, employees: 0, pendingReminders: 0, lowStockProducts: 0 },
 recentInvoices,
 dueChecks: (json.data.dueChecks || []).map((c: Record<string, unknown>) => ({
 id: String(c.id || ""),
 amount: Number(c.amount || 0),
 dueDate: String(c.dueDate || ""),
 type: String(c.type || "PAYABLE"),
 })),
 // RENTAL OS: شاخص‌های عملیات اجاره (اگر ماژول فعال باشد)
 rental: (json.data.rental as RentalSnapshot | null | undefined) || null,
 } satisfies DashSnapshot;
 }
 );
 const dashData = dashboardCache.data;
 const loading = dashboardCache.loading; // فقط اولین بازدیدِ بدون کش
 const refreshing = dashboardCache.refreshing; // به‌روزرسانی خاموش پس‌زمینه
 const dashError = dashboardCache.error;
 const refreshDashboard = dashboardCache.refresh;

 // RENTAL OS: تقویم کوچک اجاره — رزروها از /api/rental/reservations (کش SWR)
 const reservationsCache = useCachedData<RentalDashReservation[]>(
 scopedKey("dashboard_rental_reservations", getAuthToken()),
 async () => {
 const res = await authFetch("/api/rental/reservations", { cache: "no-store" });
 if (!res.ok) return []; // graceful — ماژول اجاره ممکن است خالی باشد
 const json = await res.json().catch(() => null);
 if (!json?.success || !Array.isArray(json.data)) return [];
 return json.data.map(
 (r: Record<string, unknown>) => ({
 id: String(r.id || ""),
 code: String(r.code || "—"),
 customerName: String(r.customerName || "—"),
 customerPhone: (r.customerPhone as string | null) || null,
 startDate: String(r.startDate || ""),
 endDate: String(r.endDate || ""),
 status: String(r.status || "CONFIRMED"),
 totalAmount: Number(r.totalAmount || 0),
 equipmentName: String((r.equipment as { name?: string } | null)?.name || "—"),
 equipmentCode: String((r.equipment as { code?: string } | null)?.code || ""),
 })
 );
 }
 );
 const allReservations = reservationsCache.data || [];

 // ─── مشتقات اجاره (امروز/فردا + شمارش وضعیت‌ها) ───
 const rental = dashData?.rental || null;
 const rentalHasData =
 (rental?.fleet?.total || 0) > 0 || allReservations.length > 0 || (rental?.activeContracts || 0) > 0;

 const { todayRes, tomorrowRes } = React.useMemo(() => {
 const DAY_MS = 86_400_000;
 const startOfToday = new Date();
 startOfToday.setHours(0, 0, 0, 0);
 const startOfTomorrow = new Date(startOfToday.getTime() + DAY_MS);
 const endOfTomorrow = new Date(startOfToday.getTime() + 2 * DAY_MS);
 const isToday = (d: string) => {
 const t = new Date(d).getTime();
 return t >= startOfToday.getTime() && t < startOfTomorrow.getTime();
 };
 const isTomorrow = (d: string) => {
 const t = new Date(d).getTime();
 return t >= startOfTomorrow.getTime() && t < endOfTomorrow.getTime();
 };
 const today = allReservations.filter(
 (r) => r.status !== "CANCELLED" && (isToday(r.startDate) || isToday(r.endDate) || (new Date(r.startDate) < startOfToday && new Date(r.endDate) >= startOfTomorrow))
 );
 const tomorrow = allReservations.filter(
 (r) => r.status !== "CANCELLED" && (isTomorrow(r.startDate) || isTomorrow(r.endDate))
 );
 return { todayRes: today.slice(0, 6), tomorrowRes: tomorrow.slice(0, 6) };
 }, [allReservations]);

 const calendarCount = todayRes.length + tomorrowRes.length;

 const openInvoiceForm = React.useCallback(() => {
 window.dispatchEvent(new CustomEvent("hoshhesab:new-invoice"));
 }, []);

 // Quick Access — ارسال رویداد navigate به app-shell برای هدایت + باز کردن دیالوگ ماژول
 const quickNavigate = React.useCallback(
 (module: string, action?: string) => {
 window.dispatchEvent(
 new CustomEvent("hoshhesab:navigate", {
 detail: { module, action },
 })
 );
 },
 []
 );

 const exportMonthly = React.useCallback(() => {
 const invoices = dashData?.recentInvoices || [];
 if (invoices.length === 0) {
 toast({
 title: "فاکتوری برای خروجی وجود ندارد",
 description: "ابتدا اولین فاکتور خود را ثبت کنید.",
 });
 return;
 }
 try {
 const rows = invoices.map((inv) => ({
 number: inv.number,
 party: inv.partyName,
 amount: inv.total,
 status: inv.status,
 }));
 exportToCSV(rows, `گزارش-فاکتورها-${new Date().toISOString().slice(0, 10)}`);
 toast({
 title: "خروجی گرفته شد",
 description: `${toPersianDigits(rows.length)} فاکتور در فایل CSV ذخیره شد.`,
 });
 } catch {
 toast({
 title: "خطا در خروجی",
 description: "امکان تولید فایل CSV نبود.",
 variant: "destructive",
 });
 }
 }, [dashData, toast]);

 const hasData = (dashData?.recentInvoices?.length || 0) > 0 || (dashData?.dueChecks?.length || 0) > 0;
 const kpis = dashData?.kpis;
 const counts = dashData?.counts;
 const recentInvoices = dashData?.recentInvoices || [];
 const dueChecks = dashData?.dueChecks || [];

 return (
 <motion.div
 className="space-y-5"
 initial="hidden"
 animate="visible"
 variants={{
 hidden: {},
 visible: { transition: { staggerChildren: 0.08 } },
 }}
 >
 {/* v35.1 — کارت «گام‌های طلایی تا ارزش کامل» (فقط کاربر تریال؛ خودش تشخیص می‌دهد) */}
 <TrialProgressCard />

 {/* v35.2 — بنر «گزارش ارزش هفتگی» (پیشنهاد ۳ سند روانشناسی؛ برای همه با فعالیت هفتگی) */}
 <WeeklyValueBanner />

 {/* v35.5 (۶-۱) — گزارش هفتگی مدیر: خلاصه + اشتراک واتساپ/تلگرام */}
 <WeeklyDigestCard />

 {/* v35.7 (۴-۵) — مقالهٔ مرتبط با ماژول فعال (یادگیری حین کار) */}
 <RelatedArticleCard />

 {/* کارت خوش‌آمدگویی برای کاربران جدید — RENTAL OS: فقط وقتی هیچ داده‌ای نیست */}
 {!hasData && !rentalHasData && (
 <Card className="relative overflow-hidden border-0 bg-primary text-primary-foreground">
 <div className="relative p-5 md:p-6">
 <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
 <div>
 <div className="flex items-center gap-2 mb-2">
 <Badge className="bg-primary-foreground/15 text-primary-foreground border-0 gap-1">
 <Sparkles className="h-3 w-3" />
 شروع کار
 </Badge>
 </div>
 <h2 className="text-xl md:text-2xl font-bold mb-1.5">
 {/* USER-CONTENT(3-d): عنوان/زیرمتن خوش‌آمد — قابل‌ویرایش از پنل سوپرادمین */}
 {welcomeTitle}
 </h2>
 <p className="text-primary-foreground/80 text-sm max-w-xl leading-relaxed">
 {welcomeSubtitle}
 </p>
 </div>
 <div className="flex flex-wrap gap-2 shrink-0">
 <Button
 size="sm"
 className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 gap-1.5"
 data-tour="new-invoice"
 onClick={() => quickNavigate("rental-equipment")}
 >
 <Plus className="h-4 w-4" />
 ثبت اولین تجهیز
 </Button>
 <Button
 size="sm"
 variant="secondary"
 className="bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground border-0 gap-1.5"
 onClick={() => setMigrationOpen(true)}
 >
 <Rocket className="h-4 w-4" />
 انتقال از نرم‌افزار دیگر
 </Button>
 </div>
 </div>
 </div>
 </Card>
 )}

 {/* Quick Access — دسترسی سریع حرفه‌ای (همیشه نمایش) */}
 <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
 <Card className="card-hover border-primary/20 bg-gradient-to-br from-background to-primary/5 backdrop-blur-sm">
 <div className="p-4 sm:p-5">
 <div className="flex items-center justify-between mb-4">
 <div className="flex items-center gap-2">
 <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
 <Sparkles className="h-4 w-4 text-primary" />
 </div>
 <div>
 <h3 className="text-sm font-semibold text-foreground">دسترسی سریع اجاره</h3>
 <p className="text-[11px] text-muted-foreground">شروع سریع کارهای پرتکرار عملیات اجاره</p>
 </div>
 </div>
 <Badge variant="secondary" className="text-[10px] gap-1">
 <Clock className="h-3 w-3" />
 میانبر
 </Badge>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 max-lg:auto-cols-[38%] max-lg:grid-flow-col max-lg:overflow-x-auto max-lg:pb-1 max-lg:snap-x max-lg:snap-mandatory max-lg:-mx-1 max-lg:px-1 max-lg:overscroll-x-contain compact-scroll">
 <QuickAccessButton
 icon={Zap}
 label="رزرو جدید"
 subtitle="تقویم اجاره"
 accent="bg-primary/10 text-primary hover:bg-primary/20"
 onClick={() => quickNavigate("rental-reservations")}
 />
 <QuickAccessButton
 icon={Plus}
 label="تجهیز جدید"
 subtitle="افزودن به ناوگان"
 accent="bg-primary/10 text-primary hover:bg-primary/20"
 onClick={() => quickNavigate("rental-equipment")}
 />
 <QuickAccessButton
 icon={Truck}
 label="تحویل و بازگشت"
 subtitle="اسناد امروز"
 accent="bg-info/10 text-info hover:bg-info/20"
 onClick={() => quickNavigate("rental-delivery")}
 />
 <QuickAccessButton
 icon={FileSignature}
 label="قرارداد اجاره"
 subtitle="صدور رسمی"
 accent="bg-success/10 text-success hover:bg-success/20"
 onClick={() => quickNavigate("rental-contracts")}
 />
 <QuickAccessButton
 icon={Wrench}
 label="تعمیر و سرویس"
 subtitle="نگهداشت ناوگان"
 accent="bg-warning/10 text-warning hover:bg-warning/20"
 onClick={() => quickNavigate("rental-maintenance")}
 />
 <QuickAccessButton
 icon={Users}
 label="مشتری جدید"
 subtitle="طرف‌حساب"
 accent="bg-violet/10 text-violet hover:bg-violet/20"
 onClick={() => quickNavigate("crm", "new-party")}
 />
 </div>
 {/* ردیف دوم میانبرهای مفید */}
 <div className="mt-2.5 pt-3 border-t border-border/50 flex flex-wrap gap-1.5">
 <Button
 variant="ghost"
 size="sm"
 className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={() => quickNavigate("rental-asset-roi")}
 >
 <TrendingUp className="h-3 w-3" />
 سودآوری دارایی‌ها
 </Button>
 <Button
 variant="ghost"
 size="sm"
 className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={() => quickNavigate("rental-branches")}
 >
 <Landmark className="h-3 w-3" />
 شعب و انبارها
 </Button>
 <Button
 variant="ghost"
 size="sm"
 className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={() => quickNavigate("reports-builder")}
 >
 <BarChart3 className="h-3 w-3" />
 گزارش‌ساز اجاره
 </Button>
 <Button
 variant="ghost"
 size="sm"
 className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={openInvoiceForm}
 >
 <FileText className="h-3 w-3" />
 فاکتور و صورتحساب
 </Button>
 <Button
 variant="ghost"
 size="sm"
 className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={() => quickNavigate("ai")}
 >
 <Sparkles className="h-3 w-3" />
 دستیار هوشمند
 </Button>
 <Button
 variant="ghost"
 size="sm"
 className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={() => quickNavigate("account")}
 >
 <Users className="h-3 w-3" />
 حساب کاربری
 </Button>
 </div>
 </div>
 </Card>
 </motion.div>

 <MigrationWizard open={migrationOpen} onOpenChange={setMigrationOpen} />

 {/* هدر صفحه + اقدام اصلی */}
 <motion.div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
 <div>
 <p className="text-xs text-muted-foreground mb-0.5">سلام، کاربر گرامی</p>
 <h2 className="text-xl font-bold text-foreground">وضعیت عملیات اجاره امروز</h2>
 {/* FIX(21-C): نشانگر خاموشِ به‌روزرسانی پس‌زمینه — دادهٔ کش‌شده همان لحظه
     نمایش داده می‌شود و این چیپ کوچک فقط خبر می‌دهد که تازه‌سازی در جریان است */}
 {refreshing && !loading && dashData && (
 <span className="inline-flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground/80">
 <Loader2 className="h-3 w-3 animate-spin" />
 به‌روزرسانی...
 </span>
 )}
 {/* خطای fetch وقتی هیچ دادهٔ کش‌ای نداریم → دکمه تلاش مجدد (نه اسپینر بی‌پایان) */}
 {dashError && !dashData && !loading && (
 <span className="inline-flex items-center gap-2 mt-1 text-[11px] text-destructive">
 خطا در دریافت داده‌ها
 <Button
 variant="ghost"
 size="sm"
 className="h-6 px-2 text-[11px] gap-1"
 onClick={refreshDashboard}
 >
 <RefreshCw className="h-3 w-3" />
 تلاش مجدد
 </Button>
 </span>
 )}
 </div>
 <div className="flex items-center gap-2">
 <Button
 variant="outline"
 size="sm"
 className="gap-1.5 h-9"
 onClick={exportMonthly}
 >
 <Download className="h-3.5 w-3.5" />
 <span className="hidden sm:inline">گزارش ماهانه</span>
 <span className="sm:hidden">گزارش</span>
 </Button>
 <Button
 size="sm"
 className="gap-1.5 h-9"
 data-tour="new-invoice"
 onClick={() => quickNavigate("rental-reservations")}
 >
 <Plus className="h-3.5 w-3.5" />
 رزرو جدید
 </Button>
 </div>
 </motion.div>

 {/* ردیف ۱: KPI کارت‌ها — واقعی یا خالی */}
 <div className="kpi-gradient-border">
 <div className="kpi-gradient-inner p-1 sm:p-1.5">
 <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
 {loading? (
 // حالت بارگذاری — اسکلتون شیمر حرفه‌ای
 Array.from({ length: 4 }).map((_, i) => (
 <Card key={i} className="p-4 rounded-xl border-border/50 relative overflow-hidden">
 <div className="flex items-start justify-between mb-3">
 <div className="h-3 w-20 skeleton-shimmer rounded" />
 <div className="h-5 w-5 skeleton-shimmer rounded" />
 </div>
 <div className="h-8 w-32 skeleton-shimmer rounded mb-2" />
 <div className="h-1.5 w-full skeleton-shimmer rounded-full" />
 </Card>
 ))
 ): kpis && (hasData || rentalHasData)? (
 // RENTAL OS: اگر دادهٔ اجاره هست، KPIهای عملیات اجاره نمایش داده می‌شوند؛
 // در غیر این صورت fallback به KPIهای مالی (سازگاری با کسب‌وکارهای موجود)
 rental && rentalHasData? (
 <>
 <KPICard
 label="تحویل‌های امروز"
 value={formatNumber(rental.deliveriesToday)}
 numericValue={rental.deliveriesToday}
 unit="تحویل"
 trend="up"
 positive={true}
 icon={Truck}
 delay={0}
 />
 <KPICard
 label="بازگشت‌های امروز"
 value={formatNumber(rental.returnsToday)}
 numericValue={rental.returnsToday}
 unit="بازگشت"
 trend={rental.returnsToday > rental.deliveriesToday? "down": "up"}
 positive={true}
 icon={PackageCheck}
 delay={60}
 />
 <KPICard
 label={rental.overdueContracts > 0? "قراردادهای فعال (سررسیدنشده!)": "قراردادهای فعال"}
 value={formatNumber(rental.activeContracts)}
 numericValue={rental.activeContracts}
 unit="قرارداد"
 trend={rental.overdueContracts > 0? "down": "up"}
 positive={rental.overdueContracts === 0}
 icon={FileSignature}
 delay={120}
 />
 <KPICard
 label="نرخ بهره‌وری ناوگان"
 value={toPersianDigits(formatNumber(rental.utilization))}
 numericValue={rental.utilization}
 unit="٪"
 trend={rental.utilization >= 50? "up": "down"}
 positive={rental.utilization >= 40}
 icon={Gauge}
 delay={180}
 />
 </>
 ): (
 <>
 <KPICard
 label="درآمد این ماه"
 value={formatNumber(kpis.revenue)}
 numericValue={kpis.revenue}
 unit="ریال"
 trend="up"
 positive={true}
 icon={TrendingUp}
 delay={0}
 />
 <KPICard
 label="سود خالص"
 value={formatNumber(kpis.profit)}
 numericValue={kpis.profit}
 unit="ریال"
 trend={kpis.profit >= 0? "up": "down"}
 positive={kpis.profit >= 0}
 icon={Wallet}
 delay={60}
 />
 <KPICard
 label="هزینه‌های این ماه"
 value={formatNumber(kpis.expenses)}
 numericValue={kpis.expenses}
 unit="ریال"
 trend="down"
 positive={false}
 icon={TrendingDown}
 delay={120}
 />
 <KPICard
 label="مطالبات معوق"
 value={formatNumber(kpis.receivable)}
 numericValue={kpis.receivable}
 unit="ریال"
 trend="down"
 positive={true}
 icon={ArrowDownRight}
 delay={180}
 />
 </>
 )
 ): (
 // حالت خالی
 KPIS.map((kpi, i) => (
 <EmptyKPICard key={kpi.id} kpi={kpi} delay={i * 60} />
 ))
 )}
 </div>
 </div>
 </div>

 {/* آمار سریع — RENTAL OS: وضعیت ناوگان و تقویم اجاره */}
 {rental && rentalHasData? (
 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
 <MiniStat
 label="درآمد اجارهٔ ماه جاری"
 text={compactRial(rental.rentalRevenueMonth)}
 icon={Wallet}
 />
 <MiniStat label="تجهیزات ناوگان" value={rental.fleet.total} icon={Boxes} />
 <MiniStat label="در اجاره" value={rental.fleet.rented} icon={Package} />
 <MiniStat
 label="در تعمیر"
 value={rental.fleet.maintenance}
 icon={Wrench}
 highlight={rental.fleet.maintenance > 0}
 />
 <MiniStat
 label="رزروهای امروز"
 value={todayRes.length}
 icon={CalendarDays}
 />
 <MiniStat
 label="دیرکردها (سررسیدنشده)"
 value={rental.overdueReservations}
 icon={AlertTriangle}
 highlight={rental.overdueReservations > 0}
 />
 </div>
 ): counts && (counts.invoices > 0 || counts.parties > 0 || counts.products > 0) && (
 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
 <MiniStat label="فاکتورها" value={counts.invoices} icon={FileText} />
 <MiniStat label="طرف‌حساب‌ها" value={counts.parties} icon={Users} />
 <MiniStat label="محصولات" value={counts.products} icon={Package} />
 <MiniStat label="چک‌ها" value={counts.checks} icon={Landmark} />
 <MiniStat label="کارکنان" value={counts.employees} icon={Users} />
 <MiniStat
 label="یادآوری‌ها"
 value={counts.pendingReminders}
 icon={Clock}
 highlight={counts.pendingReminders > 0}
 />
 </div>
 )}

 {/* ============ ویجت امتیاز سلامت مالی — جدید ============ */}
 <FinancialHealthWidget kpis={kpis} hasData={hasData} />

 {/* ============ RENTAL OS: تقویم کوچک رزروهای امروز/فردا ============ */}
 <RentalCalendarWidget
 today={todayRes}
 tomorrow={tomorrowRes}
 totalCount={calendarCount}
 onOpenModule={() => quickNavigate("rental-reservations")}
 onNewReservation={() => quickNavigate("rental-reservations")}
 />

 {/* ردیف ۲: نمودارها — RENTAL OS: درآمد اجاره + وضعیت ناوگان */}
 <motion.div className="grid grid-cols-1 lg:grid-cols-3 gap-4" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
 {/* درآمد اجاره — ۳۰ روز گذشته */}
 <Card className="lg:col-span-2 card-hover rounded-xl backdrop-blur-sm border-border/50 bg-gradient-to-br from-card to-primary/3 shadow-sm hover:shadow-md transition-all duration-200">
 <div className="flex items-center justify-between p-4 pb-2">
 <div>
 <h3 className="font-semibold text-sm">درآمد اجاره</h3>
 <p className="text-[11px] text-muted-foreground">
 ۳۰ روز گذشته — میلیون تومان در روز
 </p>
 </div>
 <div className="flex items-center gap-3 text-[11px]">
 <span className="flex items-center gap-1.5">
 <span className="h-2 w-2 rounded-full bg-primary" />
 درآمد روزانهٔ اجاره
 </span>
 </div>
 </div>
 {rental && rental.dailyRevenue && rental.dailyRevenue.some((d) => d.revenue > 0)? (
 <RentalRevenueChart data={rental.dailyRevenue} />
 ): (
 <EmptyState
 icon={BarChart3}
 title="هنوز داده‌ای برای نمایش وجود ندارد"
 description="پس از ثبت اولین رزروها و تحویل‌ها، روند درآمد روزانهٔ اجاره به‌صورت خودکار اینجا رسم می‌شود."
 className="py-8"
 />
 )}
 </Card>

 {/* وضعیت ناوگان — بهره‌وری */}
 <Card className="card-hover rounded-xl backdrop-blur-sm border-border/50 bg-gradient-to-br from-card to-primary/3 shadow-sm hover:shadow-md transition-all duration-200">
 <div className="p-4 pb-2">
 <h3 className="font-semibold text-sm">وضعیت ناوگان</h3>
 <p className="text-[11px] text-muted-foreground">توزیع تجهیزات بر اساس وضعیت</p>
 </div>
 {rental && rentalHasData && rental.fleet.total > 0? (
 <FleetStatusWidget
 fleet={rental.fleet}
 utilization={rental.utilization}
 onOpenModule={() => quickNavigate("rental-equipment")}
 />
 ): (
 <EmptyState
 icon={Gauge}
 title="ناوگانی ثبت نشده است"
 description="با ثبت تجهیزات اجاره‌ای، وضعیت ناوگان و نرخ بهره‌وری در این نمودار نمایش داده می‌شود."
 className="py-6"
 />
 )}
 </Card>
 </motion.div>

 {/* هشدارهای هوشمند — RENTAL OS: تعمیرات، دیرکرد و سرویس‌های سررسیدنشده */}
 {(() => {
 const rentalAlerts: {
 type: "warning" | "info" | "success" | "danger";
 title: string;
 message: string;
 count: number;
 action?: "rental-maintenance" | "rental-contracts" | "rental-delivery";
 }[] = [];
 if (rental && rentalHasData) {
 if (rental.overdueReservations > 0 || rental.overdueContracts > 0) {
 rentalAlerts.push({
 type: "danger",
 title: "قراردادهای سررسیدنشده",
 message: `${toPersianDigits(rental.overdueReservations)} رزرو دیرکرد دارد${rental.lateFeesTotal > 0? ` — جمع دیرکرد محاسبه‌شده: ${compactRial(rental.lateFeesTotal)}`: ""}`,
 count: rental.overdueReservations,
 action: "rental-contracts",
 });
 }
 if (rental.maintenance.overdueService > 0) {
 rentalAlerts.push({
 type: "warning",
 title: "هشدار تعمیرات سررسیده",
 message: `${toPersianDigits(rental.maintenance.overdueService)} تجهیز سرویس دوره‌ای سررسیدنشده دارند — برای جلوگیری از خرابی ناگهانی برنامه‌ریزی کنید`,
 count: rental.maintenance.overdueService,
 action: "rental-maintenance",
 });
 }
 if (rental.fleet.maintenance > 0) {
 rentalAlerts.push({
 type: "info",
 title: "تجهیزات در تعمیر",
 message: `${toPersianDigits(rental.fleet.maintenance)} تجهیز خارج از مدار اجاره است — ${toPersianDigits(rental.maintenance.scheduled)} سرویس زمان‌بندی‌شده در راه است`,
 count: rental.fleet.maintenance,
 action: "rental-maintenance",
 });
 }
 if (rental.deliveriesToday > 0 || rental.returnsToday > 0) {
 rentalAlerts.push({
 type: "success",
 title: "برنامهٔ امروز عملیات",
 message: `${toPersianDigits(rental.deliveriesToday)} تحویل و ${toPersianDigits(rental.returnsToday)} بازگشت امروز — اسناد تحویل را در ماژول حمل و تحویل ثبت کنید`,
 count: rental.deliveriesToday + rental.returnsToday,
 action: "rental-delivery",
 });
 }
 }
 const allAlerts = [...rentalAlerts, ...ALERTS];
 if (allAlerts.length === 0) return null;
 return (
 <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
 {allAlerts.map((alert, i) => (
 <div
 key={i}
 className="flex items-start gap-3 rounded-lg border p-3 bg-muted/40 cursor-pointer hover:bg-muted/70 transition-colors"
 onClick={() => alert.action && quickNavigate(alert.action)}
 >
 <div className="flex-1 min-w-0">
 <div className="flex items-center justify-between gap-2">
 <p className="text-xs font-medium">{alert.title}</p>
 <Badge
 variant="secondary"
 className={`text-[10px] h-5 tnum animate-glow-pulse ${
 alert.type === "danger"
? "bg-destructive/10 text-destructive"
: alert.type === "warning"
? "bg-warning/10 text-warning"
: alert.type === "success"
? "bg-success/10 text-success"
: "bg-primary/10 text-primary"
 }`}
 >
 {toPersianDigits(alert.count)}
 </Badge>
 </div>
 <p className="text-[11px] opacity-80 mt-0.5">{alert.message}</p>
 </div>
 </div>
 ))}
 </div>
 );
 })()}

 {/* ردیف ۳: فاکتورهای اخیر + چک‌های سررسید */}
 <motion.div className="grid grid-cols-1 lg:grid-cols-3 gap-4" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
 {/* فاکتورهای اخیر — واقعی یا خالی */}
 <Card className="lg:col-span-2 card-hover rounded-xl backdrop-blur-sm border-border/50 bg-gradient-to-br from-card to-primary/3 shadow-sm hover:shadow-md transition-all duration-200">
 <div className="flex items-center justify-between p-4 pb-3 border-b border-border">
 <div className="flex items-center gap-2">
 <h3 className="font-semibold text-sm">فاکتورهای اخیر</h3>
 {recentInvoices.length > 0 && (
 <Badge variant="secondary" className="text-[10px] h-5 tnum">
 {toPersianDigits(recentInvoices.length)}
 </Badge>
 )}
 </div>
 <Button
 variant="ghost"
 size="sm"
 className="text-xs h-7 gap-1 text-muted-foreground"
 onClick={() => quickNavigate("invoices")}
 >
 مشاهده همه
 </Button>
 </div>
 {recentInvoices.length > 0? (
 <div className="divide-y divide-border max-h-80 overflow-y-auto">
 {recentInvoices.map((inv) => (
 <div
 key={inv.id}
 className="flex items-center justify-between gap-3 p-3 hover:bg-muted/40 transition-colors cursor-pointer"
 onClick={() => quickNavigate("invoices")}
 >
 <div className="flex items-center gap-3 min-w-0">
 <div
 className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${
 inv.type === "SALE"
? "bg-success/10 text-success"
: "bg-warning/10 text-warning"
 }`}
 >
 <FileText className="h-4 w-4" />
 </div>
 <div className="min-w-0">
 <p className="text-xs font-medium text-foreground truncate tnum">
 {inv.number}
 </p>
 <p className="text-[11px] text-muted-foreground truncate">
 {inv.partyName}
 </p>
 </div>
 </div>
 <div className="text-left shrink-0">
 <p className="text-xs font-bold text-foreground tnum">
 {toPersianDigits(formatNumber(inv.total))}
 <span className="text-[10px] text-muted-foreground font-normal mr-1">ریال</span>
 </p>
 <Badge
 variant="secondary"
 className={`text-[10px] h-5 mt-1 ${
 inv.status === "PAID" || inv.status === "SETTLED"
? "bg-success/10 text-success"
: inv.status === "DRAFT"
? "bg-muted text-muted-foreground"
: "bg-warning/10 text-warning"
 }`}
 >
 {inv.status === "PAID" || inv.status === "SETTLED"
? "تسویه"
: inv.status === "DRAFT"
? "پیش‌نویس"
: inv.status === "SENT"
? "ارسال شده"
: inv.status === "OVERDUE"
? "سررسید گذشته"
: "در انتظار"}
 </Badge>
 </div>
 </div>
 ))}
 </div>
 ): (
 <EmptyState
 icon={FileText}
 title="هنوز فاکتوری ثبت نشده"
 description="صورتحساب اجاره و فاکتورهای مشتریان را ثبت کنید تا در این لیست نمایش داده شود."
 action={
 <Button size="sm" className="gap-1.5" onClick={openInvoiceForm}>
 <Plus className="h-3.5 w-3.5" />
 ثبت اولین فاکتور
 </Button>
 }
 />
 )}
 </Card>

 {/* چک‌های سررسید — واقعی یا خالی */}
 <Card className="card-hover rounded-xl backdrop-blur-sm border-border/50 bg-gradient-to-br from-card to-primary/3 shadow-sm hover:shadow-md transition-all duration-200">
 <div className="flex items-center justify-between p-4 pb-3 border-b border-border">
 <div className="flex items-center gap-2">
 <h3 className="font-semibold text-sm">چک‌های سررسید</h3>
 {dueChecks.length > 0 && (
 <Badge variant="secondary" className="text-[10px] h-5 tnum">
 {toPersianDigits(dueChecks.length)}
 </Badge>
 )}
 </div>
 <Button
 variant="ghost"
 size="sm"
 className="text-xs h-7 text-muted-foreground"
 onClick={() => quickNavigate("treasury")}
 >
 همه
 </Button>
 </div>
 {dueChecks.length > 0? (
 <div className="divide-y divide-border max-h-80 overflow-y-auto">
 {dueChecks.map((chk) => (
 <div
 key={chk.id}
 className="flex items-center justify-between gap-3 p-3 hover:bg-muted/40 transition-colors cursor-pointer"
 onClick={() => quickNavigate("treasury")}
 >
 <div className="flex items-center gap-3 min-w-0">
 <div
 className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${
 chk.type === "RECEIVABLE"
? "bg-success/10 text-success"
: "bg-warning/10 text-warning"
 }`}
 >
 <Landmark className="h-4 w-4" />
 </div>
 <div className="min-w-0">
 <p className="text-xs font-medium text-foreground">
 {chk.type === "RECEIVABLE"? "چک دریافتی": "چک پرداختی"}
 </p>
 <p className="text-[11px] text-muted-foreground tnum">
 سررسید:{" "}
 {(() => {
 try {
 return new Intl.DateTimeFormat("fa-IR", {
 month: "short",
 day: "numeric",
 }).format(new Date(chk.dueDate));
 } catch {
 return "—";
 }
 })()}
 </p>
 </div>
 </div>
 <div className="text-left shrink-0">
 <p className="text-xs font-bold text-foreground tnum">
 {toPersianDigits(formatNumber(chk.amount))}
 <span className="text-[10px] text-muted-foreground font-normal mr-1">ریال</span>
 </p>
 </div>
 </div>
 ))}
 </div>
 ): (
 <EmptyState
 icon={Clock}
 title="چکی برای نمایش وجود ندارد"
 description="با ثبت اولین چک دریافتی یا پرداختی، لیست سررسیدها اینجا نمایش داده می‌شود."
 className="py-6"
 />
 )}
 </Card>
 </motion.div>
 </motion.div>
 );
}

/* ============ Quick Access Button ============ */
function QuickAccessButton({
 icon: Icon,
 label,
 subtitle,
 accent,
 onClick,
}: {
 icon: React.ComponentType<{ className?: string }>;
 label: string;
 subtitle?: string;
 accent: string;
 onClick: () => void;
}) {
 return (
 <button
 onClick={onClick}
 // MOBILE(v19): snap در حالت carousel موبایل + min-h لمس ۵۶px (استاندارد ۴۴+)
 className="group flex flex-col items-center justify-center gap-2 p-3 min-h-[84px] rounded-xl border border-border snap-start active:scale-95 hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 transition-all text-center"
 >
 <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent} transition-transform group-hover:scale-110 group-active:scale-95`}>
 <Icon className="h-5 w-5" />
 </div>
 <div className="flex flex-col gap-0.5">
 <span className="text-xs font-semibold text-foreground">{label}</span>
 {subtitle && (
 <span className="text-[10px] text-muted-foreground">{subtitle}</span>
 )}
 </div>
 </button>
 );
}

/* ============ ویجت امتیاز سلامت مالی — تحلیل هوشمند ============ */
function FinancialHealthWidget({
 kpis,
 hasData,
}: {
 kpis?: { revenue: number; expenses: number; profit: number; cash: number; receivable: number; payable: number };
 hasData: boolean;
}) {
 // محاسبه‌ی امتیاز سلامت مالی (0..100) بر اساس KPIها
 const score = React.useMemo(() => {
 if (!kpis) return 0;
 let s = 50; // امتیاز پایه
 // سود مثبت = +
 if (kpis.profit > 0) s += 15;
 else if (kpis.profit < 0) s -= 15;
 // موجودی نقدی کافی = +
 if (kpis.cash > 0) s += 10;
 // مطالبات کمتر از بدهی = +
 if (kpis.receivable > 0 && kpis.payable > 0) {
 if (kpis.receivable < kpis.payable) s += 10;
 else s -= 5;
 }
 // درآمد بیشتر از هزینه = +
 if (kpis.revenue > kpis.expenses) s += 15;
 else s -= 10;
 return Math.max(0, Math.min(100, s));
 }, [kpis]);

 const level = React.useMemo(() => {
 if (!hasData) return { label: "بدون داده", color: "text-muted-foreground", bg: "bg-muted", desc: "برای محاسبه‌ی امتیاز، داده‌های مالی نیاز است" };
 if (score >= 80) return { label: "عالی", color: "text-success", bg: "bg-success", desc: "وضعیت مالی کسبوکار شما بسیار مطلوب است" };
 if (score >= 60) return { label: "خوب", color: "text-info", bg: "bg-info", desc: "وضعیت مالی پایدار است، فرصت بهبود وجود دارد" };
 if (score >= 40) return { label: "متوسط", color: "text-warning", bg: "bg-warning", desc: "نیاز به توجه در مدیریت جریان نقدی" };
 return { label: "ضعیف", color: "text-destructive", bg: "bg-destructive", desc: "وضعیت مالی نیازمند اقدام فوری است" };
 }, [score, hasData]);

 // شعاع دایره امتیاز
 const radius = 52;
 const circumference = 2 * Math.PI * radius;
 const strokeDashoffset = circumference - (score / 100) * circumference;

 return (
 <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
 <Card className="card-hover rounded-xl backdrop-blur-sm border-border/50 bg-gradient-to-br from-card via-card to-primary/5 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
 <div className="p-4 sm:p-5">
 <div className="flex items-center justify-between mb-4">
 <div className="flex items-center gap-2">
 <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
 <Activity className="h-4 w-4 text-primary" />
 </div>
 <div>
 <h3 className="text-sm font-semibold text-foreground">امتیاز سلامت مالی</h3>
 <p className="text-[11px] text-muted-foreground">تحلیل هوشمند وضعیت کسبوکار</p>
 </div>
 </div>
 <Badge variant="outline" className={`text-[10px] gap-1 ${level.color} border-current/30`}>
 <span className={`h-1.5 w-1.5 rounded-full ${level.bg} animate-pulse`} />
 {level.label}
 </Badge>
 </div>

 <div className="flex items-center gap-4 sm:gap-6">
 {/* دایره امتیاز */}
 <div className="relative shrink-0">
 <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
 <defs>
 <linearGradient id="health-grad" x1="0" y1="0" x2="1" y2="1">
 <stop offset="0%" className={hasData? (score >= 60? "stop-success": score >= 40? "stop-warning": "stop-destructive"): "stop-muted-foreground"} />
 <stop offset="100%" className={hasData? (score >= 60? "stop-teal-400": score >= 40? "stop-amber-400": "stop-red-400"): "stop-muted-foreground/50"} />
 </linearGradient>
 </defs>
 {/* پس‌زمینه دایره */}
 <circle cx="60" cy="60" r={radius} className="stroke-muted/30" strokeWidth="8" fill="none" />
 {/* پیشرفت امتیاز */}
 <circle
 cx="60"
 cy="60"
 r={radius}
 className={hasData? "stroke-[url(#health-grad)]": "stroke-muted-foreground/40"}
 strokeWidth="8"
 fill="none"
 strokeLinecap="round"
 strokeDasharray={circumference}
 strokeDashoffset={hasData? strokeDashoffset: circumference}
 style={{ transition: "stroke-dashoffset 1.2s ease-out" }}
 />
 </svg>
 {/* عدد امتیاز در وسط */}
 <div className="absolute inset-0 flex flex-col items-center justify-center">
 <span className="text-3xl font-bold text-foreground tnum">
 {hasData? toPersianDigits(String(score)): "—"}
 </span>
 <span className="text-[10px] text-muted-foreground">از ۱۰۰</span>
 </div>
 </div>

 {/* توضیحات + شاخص‌ها */}
 <div className="flex-1 min-w-0 space-y-2">
 <p className="text-xs text-muted-foreground leading-relaxed">{level.desc}</p>
 {hasData && kpis && (
 <div className="grid grid-cols-2 gap-2 pt-2">
 <HealthMetric label="نقدینگی" value={kpis.cash > 0? "مطلوب": "ضعیف"} positive={kpis.cash > 0} />
 <HealthMetric label="سودآوری" value={kpis.profit >= 0? "مثبت": "منفی"} positive={kpis.profit >= 0} />
 <HealthMetric label="بدهی" value={kpis.payable > 0? "دارای بدهی": "بدون بدهی"} positive={kpis.payable === 0} />
 <HealthMetric label="مطالبات" value={kpis.receivable > 0? "در جریان": "بدون طلب"} positive={kpis.receivable === 0} />
 </div>
 )}
 </div>
 </div>
 </div>
 </Card>
 </motion.div>
 );
}

/* ============ شاخص کوچک سلامت ============ */
function HealthMetric({ label, value, positive }: { label: string; value: string; positive: boolean }) {
 return (
 <div className="flex items-center gap-1.5 rounded-lg bg-background/50 px-2 py-1.5 border border-border/30">
 <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${positive? "bg-success": "bg-warning"}`} />
 <div className="flex flex-col min-w-0">
 <span className="text-[10px] text-muted-foreground leading-tight">{label}</span>
 <span className="text-[11px] font-medium text-foreground leading-tight truncate">{value}</span>
 </div>
 </div>
 );
}

/* ============ کارت KPI خالی ============ */
function EmptyKPICard({
 kpi,
 delay,
}: {
 kpi: { id: string; label: string; trend: "up" | "down"; positive: boolean };
 delay: number;
}) {
 const isUp = kpi.trend === "up";
 const positive = kpi.positive;

 return (
 <Card
 className="card-hover rounded-xl backdrop-blur-sm bg-card/80 p-4 animate-stagger opacity-70 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 border-dashed border-border/50 group"
 style={{ animationDelay: `${delay}ms` }}
 >
 {/* gradient accent subtle */}
 <div
 aria-hidden
 className="pointer-events-none absolute -top-8 -end-8 h-20 w-20 rounded-full opacity-10 blur-2xl transition-opacity duration-300 group-hover:opacity-20"
 style={{
 background:
 "radial-gradient(circle, var(--muted-foreground) 0%, transparent 70%)",
 }}
 />
 <div className="flex items-start justify-between mb-2">
 <p className="text-xs text-muted-foreground">{kpi.label}</p>
 <div
 className={`flex items-center gap-0.5 text-[11px] font-medium px-1.5 py-0.5 rounded-full ${
 positive? "bg-success/5 text-success/70": "bg-destructive/5 text-destructive/70"
 }`}
 >
 {isUp? (
 <ArrowUpRight className="h-3 w-3" />
 ): (
 <ArrowDownRight className="h-3 w-3" />
 )}
 {toPersianDigits("۰")}٪
 </div>
 </div>
 <p className="text-2xl font-bold text-muted-foreground/60 tnum leading-tight mb-2">
 —
 </p>
 {/* اسپارک‌لاین خالی — با نقاط نقطه‌چین */}
 <div className="relative h-8 w-full">
 <svg className="sparkline h-8 w-full" viewBox="0 0 100 30" preserveAspectRatio="none">
 <path d="M0,15 Q25,20 50,15 T100,15" className="stroke-muted-foreground/20" strokeWidth="1.5" fill="none" strokeDasharray="3,3" />
 </svg>
 <span className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground/60">
 بدون داده
 </span>
 </div>
 </Card>
 );
}

/* ============ کارت KPI واقعی ============ */
function KPICard({
 label,
 value,
 numericValue,
 unit,
 trend,
 positive,
 icon: Icon,
 delay,
}: {
 label: string;
 value: string;
 numericValue?: number;
 unit?: string;
 trend: "up" | "down";
 positive: boolean;
 icon: React.ComponentType<{ className?: string }>;
 delay: number;
}) {
 const isUp = trend === "up";
 // ضریب نمایش تصادفی برای اسپارک‌لاین (در محصول واقعی از داده‌های تاریخی استفاده می‌شود)
 const sparkPath = React.useMemo(() => {
 const pts: string[] = [];
 let y = 15;
 for (let i = 0; i <= 10; i++) {
 y += (Math.sin(i * 1.3 + delay * 0.01) * 4) + (positive? -1: 1);
 y = Math.max(4, Math.min(26, y));
 pts.push(`${i * 10},${y.toFixed(1)}`);
 }
 return `M${pts.join(" L")}`;
 }, [delay, positive]);

 return (
 <Card
 className="card-hover rounded-xl backdrop-blur-sm bg-card/80 p-4 animate-stagger relative overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-primary/40 transition-all duration-300 border-border/50 group"
 style={{ animationDelay: `${delay}ms` }}
 >
 {/* gradient accent top-right — انیمیشن در hover */}
 <div
 aria-hidden
 className="pointer-events-none absolute -top-10 -end-10 h-28 w-28 rounded-full opacity-15 blur-2xl transition-all duration-500 group-hover:opacity-40 group-hover:scale-125"
 style={{
 background:
 positive
? "radial-gradient(circle, hsl(var(--success, 142 71% 45%)) 0%, transparent 70%)"
: "radial-gradient(circle, hsl(var(--warning, 38 92% 50%)) 0%, transparent 70%)",
 }}
 />
 {/* خط تاکیدی بالایی */}
 <div
 aria-hidden
 className={`pointer-events-none absolute top-0 inset-x-0 h-0.5 ${positive? "bg-success/40": "bg-warning/40"} transform origin-right scale-x-0 group-hover:scale-x-100 transition-transform duration-500`}
 />
 <div className="flex items-start justify-between mb-2 relative">
 <div className="flex items-center gap-2">
 <div
 className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 ${
 positive? "bg-success/10 text-success": "bg-warning/10 text-warning"
 }`}
 >
 <Icon className="h-4 w-4" />
 </div>
 <div>
 <p className="text-xs text-muted-foreground leading-tight">{label}</p>
 <p className="text-[9px] text-muted-foreground/60 mt-0.5">این ماه</p>
 </div>
 </div>
 <div
 className={`flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
 positive? "bg-success/10 text-success": "bg-destructive/10 text-destructive"
 }`}
 >
 {isUp? (
 <ArrowUpRight className="h-3 w-3" />
 ): (
 <ArrowDownRight className="h-3 w-3" />
 )}
 <AnimatedNumber value={Math.abs(((numericValue || 0) % 100) + 5)} duration={0.6} />
 <span className="text-[9px]">٪</span>
 </div>
 </div>
 <p className="text-xl sm:text-2xl font-bold text-foreground tnum leading-tight mb-2 animate-count-up truncate">
 {numericValue!== undefined && numericValue > 0? (
 <AnimatedNumber value={numericValue} />
 ): (
 toPersianDigits(value)
 )}
 {unit && (
 <span className="text-xs text-muted-foreground font-normal mr-1">
 {unit}
 </span>
 )}
 </p>
 {/* اسپارک‌لاین + نوار پیشرفت + اندیکاتور زنده */}
 <div className="relative h-8">
 <svg className="sparkline h-8 w-full" viewBox="0 0 100 30" preserveAspectRatio="none">
 <defs>
 <linearGradient id={`grad-${delay}`} x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" className={positive? "stop-success/30": "stop-warning/30"} />
 <stop offset="100%" className="stop-transparent" />
 </linearGradient>
 </defs>
 <path d={`${sparkPath} L100,30 L0,30 Z`} fill={`url(#grad-${delay})`} className="opacity-60" />
 <path d={sparkPath} className={positive? "stroke-success": "stroke-warning"} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
 </svg>
 {/* اندیکاتور نقطه‌ای پالس‌دار در انتهای اسپارک‌لاین */}
 <span className={`absolute end-0 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full ${positive? "bg-success": "bg-warning"} shadow-sm`}>
 <span className={`absolute inset-0 rounded-full animate-ping ${positive? "bg-success": "bg-warning"} opacity-50`} />
 </span>
 </div>
 </Card>
 );
}

/* ============ AnimatedNumber — شمارش پویا با framer-motion ============ */
function AnimatedNumber({ value, duration = 0.9 }: { value: number; duration?: number }) {
 const ref = React.useRef<HTMLSpanElement>(null);
 const inView = useInView(ref, { once: true, margin: "-40px" });
 const mv = useMotionValue(0);
 const rounded = useTransform(mv, (latest) => toPersianDigits(formatNumber(Math.round(latest))));

 React.useEffect(() => {
 if (!inView) return;
 const controls = animate(mv, value, {
 duration,
 ease: [0.22, 1, 0.36, 1],
 });
 return () => controls.stop();
 }, [inView, value, mv, duration]);

 return <motion.span ref={ref}>{rounded}</motion.span>;
}

/* ============ RENTAL OS: قالب فشردهٔ ریال → تومان ============ */
function compactRial(rial: number): string {
 const toman = Math.trunc((Number(rial) || 0) / 10);
 const abs = Math.abs(toman);
 if (abs >= 1_000_000_000) return `${formatNumber(toman / 1_000_000_000, 1)} میلیارد تومان`;
 if (abs >= 1_000_000) return `${formatNumber(toman / 1_000_000, 1)} میلیون تومان`;
 if (abs >= 1_000) return `${formatNumber(toman / 1_000, 0)} هزار تومان`;
 return `${formatNumber(toman)} تومان`;
}

/* ============ RENTAL OS: تقویم کوچک رزروهای امروز/فردا ============ */
function RentalCalendarWidget({
 today,
 tomorrow,
 totalCount,
 onOpenModule,
 onNewReservation,
}: {
 today: RentalDashReservation[];
 tomorrow: RentalDashReservation[];
 totalCount: number;
 onOpenModule: () => void;
 onNewReservation: () => void;
}) {
 const startOfToday = new Date();
 startOfToday.setHours(0, 0, 0, 0);
 const DAY_MS = 86_400_000;

 const isSameDay = (iso: string, ref: Date) => {
 const d = new Date(iso);
 return (
 d.getFullYear() === ref.getFullYear() &&
 d.getMonth() === ref.getMonth() &&
 d.getDate() === ref.getDate()
 );
 };

 const renderItem = (r: RentalDashReservation, dayOffset: 0 | 1) => {
 const ref = new Date(startOfToday.getTime() + dayOffset * DAY_MS);
 const startsThatDay = isSameDay(r.startDate, ref);
 const endsThatDay = isSameDay(r.endDate, ref);
 const badge = rentalStatusBadge(r.status);
 const indicator =
 startsThatDay && dayOffset === 0
? { label: "تحویل امروز", cls: "bg-primary/10 text-primary" }
: endsThatDay
? { label: "بازگشت امروز", cls: "bg-success/10 text-success" }
: startsThatDay
? { label: "شروع فردا", cls: "bg-primary/10 text-primary" }
: null;
 return (
 <div
 key={r.id}
 className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border/60 bg-background/50 hover:bg-muted/50 transition-colors cursor-pointer"
 onClick={onOpenModule}
 >
 <div className="flex items-center gap-2.5 min-w-0">
 <div
 className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
 r.status === "OVERDUE"
? "bg-destructive/10 text-destructive"
: startsThatDay
? "bg-primary/10 text-primary"
: "bg-success/10 text-success"
 }`}
 >
 <CalendarDays className="h-4 w-4" />
 </div>
 <div className="min-w-0">
 <p className="text-xs font-medium text-foreground truncate">
 {r.equipmentName}
 </p>
 <p className="text-[10px] text-muted-foreground truncate tnum">
 {r.code} · {r.customerName}
 </p>
 </div>
 </div>
 <div className="flex flex-col items-end gap-1 shrink-0">
 {indicator && (
 <Badge variant="secondary" className={`text-[9px] h-4 px-1.5 ${indicator.cls}`}>
 {indicator.label}
 </Badge>
 )}
 <Badge variant="secondary" className={`text-[9px] h-4 px-1.5 ${badge.cls}`}>
 {badge.label}
 </Badge>
 </div>
 </div>
 );
 };

 return (
 <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
 <Card className="card-hover rounded-xl backdrop-blur-sm border-border/50 bg-gradient-to-br from-card to-primary/3 shadow-sm hover:shadow-md transition-all duration-200">
 <div className="flex items-center justify-between p-4 pb-3 border-b border-border">
 <div className="flex items-center gap-2">
 <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
 <CalendarClock className="h-4 w-4 text-primary" />
 </div>
 <div>
 <h3 className="font-semibold text-sm">تقویم اجاره — امروز و فردا</h3>
 <p className="text-[11px] text-muted-foreground">
 {totalCount > 0
? `${toPersianDigits(today.length)} رزرو امروز · ${toPersianDigits(tomorrow.length)} رزرو فردا`
: "رزروی برای امروز و فردا ثبت نشده"}
 </p>
 </div>
 </div>
 <div className="flex items-center gap-1.5">
 <Button
 size="sm"
 className="h-7 gap-1 text-[11px]"
 onClick={onNewReservation}
 >
 <Plus className="h-3 w-3" />
 رزرو جدید
 </Button>
 <Button
 variant="ghost"
 size="sm"
 className="text-xs h-7 text-muted-foreground"
 onClick={onOpenModule}
 >
 تقویم کامل
 </Button>
 </div>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
 <div>
 <p className="text-[11px] font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
 <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
 امروز
 </p>
 <div className="space-y-2 max-h-64 overflow-y-auto compact-scroll">
 {today.length > 0? (
 today.map((r) => renderItem(r, 0))
 ): (
 <p className="text-[11px] text-muted-foreground/70 py-3 text-center border border-dashed border-border/60 rounded-lg">
 رزروی برای امروز نیست
 </p>
 )}
 </div>
 </div>
 <div>
 <p className="text-[11px] font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
 <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
 فردا
 </p>
 <div className="space-y-2 max-h-64 overflow-y-auto compact-scroll">
 {tomorrow.length > 0? (
 tomorrow.map((r) => renderItem(r, 1))
 ): (
 <p className="text-[11px] text-muted-foreground/70 py-3 text-center border border-dashed border-border/60 rounded-lg">
 رزروی برای فردا ثبت نشده
 </p>
 )}
 </div>
 </div>
 </div>
 </Card>
 </motion.div>
 );
}

/* ============ RENTAL OS: نمودار درآمد اجارهٔ ۳۰ روز ============ */
function RentalRevenueChart({ data }: { data: { date: string; revenue: number }[] }) {
 // نرمال‌سازی به میلیون تومان برای مقیاس خوانا
 const series = data.map((d) => Math.round(d.revenue / 10_000_000)); // ریال → میلیون تومان
 const max = Math.max(...series, 1);
 const W = 100;
 const H = 34;
 const pts = series.map((v, i) => {
 const x = (i / Math.max(1, series.length - 1)) * W;
 const y = H - (v / max) * (H - 4) - 2;
 return `${x.toFixed(2)},${y.toFixed(2)}`;
 });
 const linePath = `M${pts.join(" L")}`;
 const areaPath = `${linePath} L${W},${H} L0,${H} Z`;
 const totalRevenue = data.reduce((s, d) => s + d.revenue, 0);

 return (
 <div className="px-4 pb-4">
 <div className="flex items-center justify-between mb-2">
 <p className="text-xs text-muted-foreground">
 مجموع ۳۰ روز:{" "}
 <span className="font-bold text-foreground">{compactRial(totalRevenue)}</span>
 </p>
 <p className="text-[10px] text-muted-foreground tnum">
 اوج روزانه: {compactRial(max * 10_000_000)}
 </p>
 </div>
 <svg
 className="w-full h-32"
 viewBox={`0 0 ${W} ${H}`}
 preserveAspectRatio="none"
 role="img"
 aria-label="روند درآمد روزانهٔ اجاره در ۳۰ روز گذشته"
 >
 <defs>
 <linearGradient id="rental-rev-grad" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" className="stop-primary/40" />
 <stop offset="100%" className="stop-transparent" />
 </linearGradient>
 </defs>
 {[0.25, 0.5, 0.75].map((f) => (
 <line
 key={f}
 x1="0"
 x2={W}
 y1={H * f}
 y2={H * f}
 className="stroke-border/60"
 strokeWidth="0.2"
 strokeDasharray="1,1"
 />
 ))}
 <motion.path
 d={areaPath}
 fill="url(#rental-rev-grad)"
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 transition={{ duration: 0.8 }}
 />
 <motion.path
 d={linePath}
 className="stroke-primary"
 strokeWidth="0.6"
 fill="none"
 strokeLinecap="round"
 strokeLinejoin="round"
 initial={{ pathLength: 0 }}
 animate={{ pathLength: 1 }}
 transition={{ duration: 1.2, ease: "easeOut" }}
 />
 <circle
 cx={W}
 cy={pts.length > 0? Number(pts[pts.length - 1].split(",")[1]): H}
 r="0.9"
 className="fill-primary"
 />
 </svg>
 <div className="flex items-center justify-between mt-1 text-[9px] text-muted-foreground/70 tnum">
 <span>۳۰ روز پیش</span>
 <span>امروز</span>
 </div>
 </div>
 );
}

/* ============ RENTAL OS: ویجت وضعیت ناوگان (نوار انباشته + بهره‌وری) ============ */
function FleetStatusWidget({
 fleet,
 utilization,
 onOpenModule,
}: {
 fleet: { total: number; rented: number; reserved: number; maintenance: number; available: number; damaged: number; retired: number; active: number };
 utilization: number;
 onOpenModule: () => void;
}) {
 const segments = [
 { key: "rented", label: "اجاره‌داده", value: fleet.rented, cls: "bg-primary", text: "text-primary" },
 { key: "reserved", label: "رزروشده", value: fleet.reserved, cls: "bg-warning", text: "text-warning" },
 { key: "maintenance", label: "تعمیرات", value: fleet.maintenance, cls: "bg-destructive", text: "text-destructive" },
 { key: "damaged", label: "آسیب‌دیده", value: fleet.damaged, cls: "bg-muted-foreground/50", text: "text-muted-foreground" },
 { key: "available", label: "آزاد", value: fleet.available, cls: "bg-success", text: "text-success" },
 ].filter((s) => s.value > 0);
 const base = Math.max(1, fleet.total);

 return (
 <div className="px-4 pb-4 space-y-3">
 {/* عدد بهره‌وری */}
 <div className="flex items-end justify-between">
 <div>
 <p className="text-2xl font-bold text-foreground tnum leading-tight">
 {toPersianDigits(formatNumber(utilization))}
 <span className="text-xs text-muted-foreground font-normal mr-1">٪</span>
 </p>
 <p className="text-[10px] text-muted-foreground">نرخ بهره‌وری ناوگان (اجاره‌داده + رزروشده)</p>
 </div>
 <Badge variant="secondary" className={`text-[10px] h-5 tnum ${utilization >= 60? "bg-success/10 text-success": utilization >= 35? "bg-warning/10 text-warning": "bg-destructive/10 text-destructive"}`}>
 <Gauge className="h-3 w-3 ml-1" />
 {utilization >= 60? "بهره‌وری بالا": utilization >= 35? "بهره‌وری متوسط": "ظرفیت آزاد"}
 </Badge>
 </div>

 {/* نوار انباشته */}
 <div className="h-3 w-full rounded-full overflow-hidden flex bg-muted" role="img" aria-label="توزیع وضعیت ناوگان">
 {segments.map((s, i) => (
 <motion.div
 key={s.key}
 className={s.cls}
 initial={{ width: 0 }}
 animate={{ width: `${(s.value / base) * 100}%` }}
 transition={{ duration: 0.7, delay: i * 0.08, ease: "easeOut" }}
 title={`${s.label}: ${s.value}`}
 />
 ))}
 </div>

 {/* راهنما */}
 <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
 {segments.map((s) => (
 <div key={s.key} className="flex items-center gap-1.5 text-[10px]">
 <span className={`h-2 w-2 rounded-full shrink-0 ${s.cls}`} />
 <span className="text-muted-foreground">{s.label}</span>
 <span className={`font-bold tnum ms-auto ${s.text}`}>{toPersianDigits(formatNumber(s.value))}</span>
 </div>
 ))}
 {fleet.retired > 0 && (
 <div className="flex items-center gap-1.5 text-[10px]">
 <span className="h-2 w-2 rounded-full shrink-0 bg-muted-foreground/30" />
 <span className="text-muted-foreground">از رده خارج</span>
 <span className="font-bold tnum ms-auto text-muted-foreground">{toPersianDigits(formatNumber(fleet.retired))}</span>
 </div>
 )}
 </div>

 <Button
 variant="ghost"
 size="sm"
 className="w-full h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
 onClick={onOpenModule}
 >
 مشاهده تجهیزات ناوگان
 </Button>
 </div>
 );
}

/* ============ آمار سریع (MiniStat) ============ */
function MiniStat({
 label,
 value,
 text,
 icon: Icon,
 highlight = false,
}: {
 label: string;
 value?: number;
 text?: string;
 icon: React.ComponentType<{ className?: string }>;
 highlight?: boolean;
}) {
 return (
 <Card
 className={`p-3 flex items-center gap-2.5 card-hover rounded-xl backdrop-blur-sm bg-card/80 shadow-sm hover:shadow-md transition-all duration-200 border-border/50 ${
 highlight? "border-warning/30 bg-warning/5": "hover:border-primary/20"
 }`}
 >
 <div
 className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
 highlight
? "bg-warning/10 text-warning"
: "bg-primary/10 text-primary"
 }`}
 >
 <Icon className="h-4 w-4" />
 </div>
 <div className="min-w-0">
 <p className="text-lg font-bold text-foreground tnum leading-tight">
 {text !== undefined? text: toPersianDigits(formatNumber(value || 0))}
 </p>
 <p className="text-[10px] text-muted-foreground truncate">{label}</p>
 </div>
 </Card>
 );
}
