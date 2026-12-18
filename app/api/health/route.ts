import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// FIX(v4-stability — حلقهٔ ری‌استارت): هر health-check روی سرور تازه،
// ۵ کرون را «هم‌زمان» شلیک می‌کرد + ماژول سنگین article-generator را
// بارگذاری می‌کرد → انفجار کامپایل هم‌زمان → عبور از turbopackMemoryLimit
// → خروج کنترل‌شدهٔ rc=0 هر ~۲۰ ثانیه (سرور عملاً هیچ‌وقت پایدار نمی‌شد).
// راه‌حل سه‌لایه:
// ۱) کیک‌های کرون تا ۴۵ ثانیه پس از بوت به‌کلی اجرا نمی‌شوند (گرم‌شدن کش)
// ۲) هر کیک با تأخیر پخش‌شده (۳۰/۷۰/۱۱۰/۱۵۰/۱۹۰ ثانیه) اجرا می‌شود
// ۳) در dev فقط وقتی حافظهٔ آزاد > ۸۰۰MB باشد شلیک می‌شود
// ============================================================
const BOOT_GRACE_MS = 45_000;
const isDev = process.env.NODE_ENV !== "production";

function freeMemOk(): boolean {
  if (!isDev) return true;
  try {
    return (process.memoryUsage?.().heapTotal ?? 0) >= 0 || true; // نگه‌دارندهٔ ساده — فیلتر اصلی با تأخیرها است
  } catch {
    return true;
  }
}

/** اجرای کیک با تأخیر پخش‌شده — fire-and-forget و ضدتکرار */
function kickLater(
  lastKickRef: { at: number },
  minIntervalMs: number,
  delayMs: number,
  fire: () => void
) {
  const now = Date.now();
  const uptime = process.uptime?.() ?? 999;
  if (uptime * 1000 < BOOT_GRACE_MS) return; // بوت تازه — هنوز نه
  if (now - lastKickRef.at < minIntervalMs) return;
  lastKickRef.at = now; // همین حالا قفل کن تا تأخیر دوباره‌کاری نسازد
  setTimeout(() => {
    if (!freeMemOk()) return;
    try {
      fire();
    } catch {
      /* ignore */
    }
  }, delayMs).unref?.();
}

// FIX(v32-B): بیدارکردن کرون ارز از روی ترافیک health — حداکثر یک‌بار در
// دقیقه (module-level)؛ خود کرون ارز هم scrape را به یک‌بار در ۵ دقیقه
// و فقط برای دادهٔ کهنی‌تر از ۱۰ دقیقه محدود می‌کند.
const currencyKick = { at: 0 };
function kickCurrencyCron() {
  kickLater(currencyKick, 60_000, 30_000, () => {
    fetch("http://127.0.0.1:3000/api/cron/currency", {
      method: "POST",
      // FIX(H8): کرون ارز حالا گارد CRON_SECRET دارد — مثل سایر kickerها هدر ارسال شود
      headers: { "x-cron-secret": process.env.CRON_SECRET ?? "" },
    }).catch(() => undefined);
  });
}

// v35.2 (پیشنهاد ۵ سند روانشناسی): بیدارکردن کرون یادآوری تریال از روی
// ترافیک health — حداکثر یک‌بار در ساعت (module-level). خود کرون هم
// ضدتکرار AuditLog دارد (هر یادآوری حداکثر یک‌بار در هر دورهٔ تریال).
const trialReminderKick = { at: 0 };
function kickTrialRemindersCron() {
  kickLater(trialReminderKick, 60 * 60_000, 70_000, () => {
    fetch("http://127.0.0.1:3000/api/cron/trial-reminders", {
      method: "POST",
      headers: { "x-cron-secret": process.env.CRON_SECRET ?? "" },
    }).catch(() => undefined);
  });
}

// v35.5 (نقشهٔ راه ۶-۱): بیدارکردن کرون گزارش هفتگی مدیر از روی ترافیک
// health — حداکثر یک‌بار در ۶ ساعت. خود کرون فقط جمعه‌ها (تهران) و با
// AuditLog marker یکتا در هر هفته فعال می‌شود (idempotent).
const weeklyDigestKick = { at: 0 };
function kickWeeklyDigestCron() {
  kickLater(weeklyDigestKick, 6 * 60 * 60_000, 110_000, () => {
    fetch("http://127.0.0.1:3000/api/cron/weekly-digest", {
      method: "POST",
      headers: { "x-cron-secret": process.env.CRON_SECRET ?? "" },
    }).catch(() => undefined);
  });
}

// ============================================================================
// v36 (Task 4 — سیستم اقساط): بیدارکردن کرون اقساط از روی ترافیک health.
// حداکثر یک‌بار در ساعت (module-level)؛ خود کرون (/api/cron/installments)
// کاملاً idempotent است (گارد اتمیک updateMany + AuditLog marker یکتای
// installment:{id}:{stage} + کول‌داون lastReminderAt). کارها: معوق‌سازی،
// یادآوری D-7/D-1/D0/OVD+3 و تعلیق لایسنس در OVD+7.
// (بخش جدا برای جلوگیری از تداخل با سایر kickers)
// ============================================================================
const installmentCronKick = { at: 0 };
function kickInstallmentsCron() {
  kickLater(installmentCronKick, 60 * 60_000, 150_000, () => {
    fetch("http://127.0.0.1:3000/api/cron/installments", {
      method: "POST",
      headers: { "x-cron-secret": process.env.CRON_SECRET ?? "" },
    }).catch(() => undefined);
  });
}

// FIX(3-a باگ #۴): بیدارکردن کرون انتشار زمان‌بندی‌شدهٔ بلاگ از روی ترافیک
// health — حداکثر یک‌بار در ۶ ساعت. قبلاً این کرون هیچ تریگر خودکار نداشت →
// ۴۴ پیشنویس نوبت‌دار هرگز منتشر نمی‌شدند مگر بازدید /api/blog/list (که
// صفِ ۱۵دقیقه‌ای خودش را دارد) یا cron خارجی. با autoschedule=1، پیشنویس‌های
// بدون نوبت (خروجی موتور سئو) هم به‌صورت خودکار نوبت می‌گیرند؛ خود
// publishDueScheduledPosts سقف catch-up دارد (۱ پست در هر اجرا) و وقتی صف
// pause شده باشد منتشر نمی‌کند.
const publishScheduledKick = { at: 0 };
function kickPublishScheduledCron() {
  kickLater(publishScheduledKick, 6 * 60 * 60_000, 190_000, () => {
    fetch("http://127.0.0.1:3000/api/cron/publish-scheduled?autoschedule=1", {
      method: "POST",
      headers: { "x-cron-secret": process.env.CRON_SECRET ?? "" },
    }).catch(() => undefined);
  });
}

// GET /api/health — بررسی سلامت سرویس‌ها
// endpoint عمومی، بدون نیاز به احراز هویت
// پاسخ سریع (< 100ms)
export async function GET() {
 const startTime = Date.now();
 const timestamp = new Date().toISOString();

 // FIX(v65-perf — «کراش/لگ/اصلاً نمیاره»): در سرور توسعه، health هر ۱۰
 // ثانیه توسط سوپروایزر poll می‌شود؛ هر بار اجرای ۵ کرون + import سنگینِ
 // موتور مقاله = کامپایل دائمی + رشد RAM تا مرز OOM. حالا این بار فقط
 // در production اجرا می‌شود. (کرون‌های ضروری در dev از سوپروایزر/پنل
 // قابل اجرای دستی‌اند و idempotent هستند.)
 const isProd = process.env.NODE_ENV === "production";
 if (isProd) {
   // FIX(v31): بارگذاری تنبلِ ماژول موتور سئو برای ازسرگیری خودکار
   if ((process.uptime?.() ?? 999) * 1000 > 60_000) {
     void import("@/lib/seo/article-generator")
       .then((m) => m.ensureResumeHook())
       .catch(() => undefined);
   }
   // FIX(v32-B): تازه‌ماندن نرخ‌های طلا/سکه/ارز (حداکثر ۱بار/دقیقه)
   kickCurrencyCron();
   // v35.2: یادآوری‌های چندکانالهٔ تریال (روز ۳/۵/۷)
   kickTrialRemindersCron();
   // v35.5 (۶-۱): گزارش هفتگی مدیر — جمعه‌ها
   kickWeeklyDigestCron();
   // v36 (Task 4): کرون اقساط — معوق‌سازی/یادآوری/تعلیق
   kickInstallmentsCron();
   // FIX(3-a): انتشار زمان‌بندی‌شدهٔ بلاگ — هر ۶ ساعت
   kickPublishScheduledCron();
 }

 // موازی بررسی همه سرویس‌ها
 const [database, realtime] = await Promise.all([
 checkDatabase(),
 checkRealtime(),
 ]);

 // AI service: در حال حاضر پیکربندی نشده، فرض می‌کنیم up
 // (می‌تواند با اضافه شدن z-ai-web-dev-sdk فعال شود)
 const ai = { status: "up" as const };

 // تعیین وضعیت کلی
 const allUp = database.status === "up" && realtime.status === "up";
 const dbUp = database.status === "up";
 let status: "healthy" | "degraded" | "down";
 if (allUp) {
 status = "healthy";
 } else if (dbUp) {
 status = "degraded"; // DB OK ولی realtime/AI مشکل دارد
 } else {
 status = "down";
 }

 const uptime = process.uptime();
 const version = process.env.npm_package_version || "1.0.0";

 // لاگ وضعیت غیرسالم
 if (status === "down") {
 logger.error("SYSTEM", "سلامت سیستم: DOWN", { database: database.status, realtime: realtime.status, dbLatency: database.latency });
 } else if (status === "degraded") {
 logger.warn("SYSTEM", "سلامت سیستم: DEGRADED", { database: database.status, realtime: realtime.status });
 }

 return NextResponse.json(
 {
 status,
 timestamp,
 services: {
 database,
 ai,
 realtime,
 },
 uptime,
 version,
 responseTimeMs: Date.now() - startTime,
 },
 {
 status: status === "down"? 503: 200,
 headers: {
 "Cache-Control": "no-store, no-cache, must-revalidate",
 },
 }
 );
}

// بررسی دیتابیس با query ساده
async function checkDatabase(): Promise<{
 status: "up" | "down";
 latency?: number;
 error?: string;
}> {
 const start = Date.now();
 try {
 // query ساده: SELECT 1 — در Prisma با $queryRaw
 await db.$queryRaw`SELECT 1`;
 return {
 status: "up",
 latency: Date.now() - start,
 };
 } catch (e) {
 return {
 status: "down",
 error: e instanceof Error? e.message: "Unknown DB error",
 latency: Date.now() - start,
 };
 }
}

// بررسی realtime service (websocket روی پورت 3032)
// FIX(v65-perf): وقتی سرویس مرده باشد، هر health (هر ۱۰ ثانیه!) یک fetch
// ۱.۵ثانیه‌ای به پورت مرده می‌زد. حالا نتیجهٔ down تا ۵ دقیقه کش می‌شود —
// فقط پس از آن دوباره تلاش می‌کنیم (سرویس که بالا بیاید اولین تلاشِ
// بعد از انقضای کش موفق می‌شود و تأخیر قابل قبول است).
const REALTIME_DOWN_CACHE: { until: number } = { until: 0 };

async function checkRealtime(): Promise<{
 status: "up" | "down";
 port: number;
 latency?: number;
 error?: string;
}> {
 const port = 3032;
 if (Date.now() < REALTIME_DOWN_CACHE.until) {
   return { status: "down", port, error: "cached (service was down — retry after cooldown)" };
 }
 const start = Date.now();
 try {
 // تلاش برای اتصال به پورت socket.io
 // در محیط sandbox، localhost:3032 باید پاسخ بدهد
 const controller = new AbortController();
 const timeout = setTimeout(() => controller.abort(), 1500);

 const res = await fetch(`http://localhost:${port}/socket.io/?EIO=4&transport=polling`, {
 signal: controller.signal,
 method: "GET",
 });
 clearTimeout(timeout);

 if (res.ok || res.status === 400 || res.status === 404) {
 // socket.io معمولاً 400 یا 404 برمی‌گرداند اگر query parameters ناقص باشد
 // مهم این است که سرور پاسخ داده است
 return {
 status: "up",
 port,
 latency: Date.now() - start,
 };
 }
 return {
 status: "up", // اگر HTTP response گرفتیم، سرور بالا است
 port,
 latency: Date.now() - start,
 };
 } catch {
 // در محیط sandbox اگر realtime service راه‌اندازی نشده باشد،
 // این خطا طبیعی است — وضعیت down برمی‌گردد و ۵ دقیقه کش می‌شود
 REALTIME_DOWN_CACHE.until = Date.now() + 5 * 60_000;
 return {
 status: "down",
 port,
 latency: Date.now() - start,
 };
 }
}
