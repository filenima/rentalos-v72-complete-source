import { NextRequest, NextResponse } from "next/server";
import { statSync } from "fs";
import { join } from "path";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { getAntiFraudLimits } from "@/lib/system-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ─── راند ۱۳ (R13-3) — مرکز اقدام‌ها ───
// GET /api/platform/action-center — یک فراخوانی سریع و فقط‌خواندنی که
// همهٔ شمارنده‌های «نیاز به توجه» سوپرادمین را با کوئری‌های count کارا
// جمع می‌کند تا داشبورد به‌جای ۶ fetch جدا، فقط یک fetch بزند.
//
// پاسخ: { success, data: {
//   ticketsOpen,          // تیکت‌های پشتیبانی باز
//   bugReportsPending,    // گزارش باگ OPEN + IN_REVIEW (بررسی‌نشده)
//   trialsExpiringSoon,   // تریال‌های ≤۳ روز مانده به انقضا
//   trialsExpired,        // تریال‌های منقضی‌شده (هنوز isTrial)
//   errorsToday,          // خطاهای ثبت‌شده از نیمه‌شب تهران
//   scheduledPosts,       // مقالات در صف انتشار بلاگ
//   antiFraudAtLimit,     // کلیدهای ثبت‌نام به سقف رسیده
//   failedLogins24h,      // ADMIN-UPGRADE: ورودهای ناموفق ۲۴ ساعت اخیر
//                          // (SecurityEvent type=LOGIN_FAILED + AuditLog اکشن‌های
//                          //  LOGIN_FAILED/LOGIN_FAIL/LOGIN_ERROR — دو منبع واقعی)
//   overdueInstallments,  // ADMIN-UPGRADE: اقساط سررسیدشدهٔ پرداخت‌نشده
//                          //  (LicenseInstallment با وضعیت OVERDUE یا PENDINGِ گذشته)
//   failedEmails24h,      // ADMIN-UPGRADE: ایمیل‌های ناموفق صف ارسال ۲۴ ساعت اخیر
//   atRiskTenants,         // ADMIN-UPGRADE: سازمان‌های فعالِ در معرض ریزش —
//                          //  آخرین ورود همهٔ کاربران واقعی‌شان ≥۱۴ روز پیش است
//   dbSizeBytes,          // حجم فایل دیتابیس (برای نوار وضعیت)
//   generatedAt,          // ISO زمان محاسبه
// }}

/** نیمه‌شب امروز به وقت تهران تبدیل‌شده به UTC — مبنای «امروز» برای صاحب فارسی‌زبان */
function tehranStartOfToday(): Date {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tehran",
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(now);
    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value || 0);
    const tehranNowUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour") % 24,
      get("minute"),
      get("second")
    );
    const offsetMs = tehranNowUtc - now.getTime();
    return new Date(Date.UTC(get("year"), get("month") - 1, get("day"), 0, 0, 0) - offsetMs);
  } catch {
    // fallback: نیمه‌شب ساعت سرور
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
}

/** حجم فایل دیتابیس (بایت) — فقط خواندن، بدون باز کردن هندل */
function getDbSizeBytes(): number | null {
  try {
    // DATABASE_URL=file:../db/custom.db نسبت به prisma/ — همان رزولوشن Prisma
    const dbPath = join(process.cwd(), "db", "custom.db");
    return statSync(dbPath).size;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const now = new Date();
    const DAY = 24 * 60 * 60 * 1000;
    const since24h = new Date(now.getTime() - DAY);

    const [
      ticketsOpen,
      bugReportsPending,
      trialsExpiringSoon,
      trialsExpired,
      errorsToday,
      scheduledPosts,
      failedLoginSecEvents,
      failedLoginAuditLogs,
      overdueInstallments,
      failedEmails24h,
      lastLoginByTenant,
      activeTenantHeads,
      newLeads,
      pendingReviews,
    ] = await Promise.all([
        // تیکت‌های باز — همان تعریف stats.open در /api/tickets/all
        db.supportTicket.count({ where: { status: "OPEN" } }),
        // باگ‌های بررسی‌نشده — OPEN (خوانده‌نشده) + IN_REVIEW (در جریان بررسی)
        db.bugReport.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
        // تریال‌های ≤۳ روز مانده (غیردمو، حذف‌نشده، هنوز منقضی نشده)
        db.user.count({
          where: {
            isTrial: true,
            isDemo: false,
            deletedAt: null,
            trialEndsAt: { gte: now, lte: new Date(now.getTime() + 3 * DAY) },
          },
        }),
        // تریال‌های منقضی‌شده که هنوز isTrial دارند (فرصت پیگیری/تبدیل)
        db.user.count({
          where: {
            isTrial: true,
            isDemo: false,
            deletedAt: null,
            trialEndsAt: { lt: now },
          },
        }),
        // خطاهای امروز از نیمه‌شب تهران
        db.errorLog.count({ where: { createdAt: { gte: tehranStartOfToday() } } }),
        // مقالات در صف انتشار — همان تعریف صف در blog/scheduler
        db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } }),
        // ADMIN-UPGRADE — ورودهای ناموفق ۲۴ ساعت اخیر، منبع ۱: رویدادهای SIEM
        db.securityEvent.count({
          where: { type: "LOGIN_FAILED", timestamp: { gte: since24h } },
        }),
        // ADMIN-UPGRADE — ورودهای ناموفق ۲۴ ساعت اخیر، منبع ۲: AuditLog
        // (security-check همین مجموعه اکشن‌ها را «ورود ناموفق» می‌شمارد)
        db.auditLog.count({
          where: { action: { in: ["LOGIN_FAILED", "LOGIN_FAIL", "LOGIN_ERROR"] }, createdAt: { gte: since24h } },
        }),
        // ADMIN-UPGRADE — اقساط سررسیدشدهٔ پرداخت‌نشده (شکست/تأخیر پرداخت):
        // یا کرون آن‌ها را OVERDUE کرده یا هنوز PENDING هستند ولی سررسیدشان گذشته
        db.licenseInstallment.count({
          where: { OR: [{ status: "OVERDUE" }, { status: "PENDING", dueDate: { lt: now } }] },
        }),
        // ADMIN-UPGRADE — ایمیل‌های ناموفق صف ارسال در ۲۴ ساعت اخیر
        db.emailQueue.count({
          where: { status: "FAILED", createdAt: { gte: since24h } },
        }),
        // ADMIN-UPGRADE — آخرین ورودِ هر سازمان (فقط کاربران واقعی) برای
        // سیگنال «سازمان در معرض ریزش»: max(lastLogin) به تفکیک tenantId
        db.user.groupBy({
          by: ["tenantId"],
          where: { isDemo: false, deletedAt: null },
          _max: { lastLogin: true },
        }),
        // سازمان‌های فعال/معلق — فقط شناسه و تاریخ ایجاد (سبک)
        db.tenant.findMany({
          where: { status: { in: ["active", "suspended"] } },
          select: { id: true, createdAt: true },
        }),
        // ADMIN-UPGRADE(4b) — لیدهای جدید در انتظار اولین تماس (صندوق لیدها)
        db.siteLead.count({ where: { status: "NEW" } }),
        // ADMIN-UPGRADE(100x) — نظرات سایت در انتظار تأیید (تب «مدیریت نظرات سایت»)
        db.siteReview.count({ where: { status: "PENDING" } }),
      ]);

    // کلیدهای ثبت‌نام به سقف رسیده — همان منطق /api/platform/anti-fraud
    let antiFraudAtLimit = 0;
    try {
      const limits = await getAntiFraudLimits();
      const guards = await db.registrationGuard.findMany({
        select: { guardType: true, count: true, exempt: true, blocked: true, customLimit: true },
      });
      // FIX(HUNTER-7): سقف اختصاصی هر کلید (customLimit) در شمارش «به‌سقف‌رسیده»
      // لحاظ شود — قبلاً فقط سقف سراسری دید می‌شد و این عدد با تب ضدتقلب
      // ناسازگار می‌شد (کلیدهای نامحدود/با سقف اختصاصی اشتباه شمرده می‌شدند).
      const globalCap = (t: string): number =>
        t === "device" ? limits.device : t === "phone" ? limits.phone : t === "email" ? limits.email : limits.ip;
      antiFraudAtLimit = guards.filter((r) => {
        if (r.exempt || r.blocked) return false;
        const cap =
          r.customLimit !== null && r.customLimit !== undefined ? r.customLimit : globalCap(r.guardType);
        return cap > 0 && r.count >= cap;
      }).length;
    } catch {
      antiFraudAtLimit = 0;
    }

    // ADMIN-UPGRADE — سازمان‌های در معرض ریزش: فعال، قدیمی‌تر از ۱۴ روز و
    // بدون هیچ ورودی از ۱۴ روز گذشته (هم‌راستا با وزن «بی‌فعالیتی» در
    // /api/platform/at-risk — همان سیگنال قوی ریزش، این‌جا فقط شمارش سبک)
    const inactiveCutoff = new Date(now.getTime() - 14 * DAY);
    const lastLoginMap = new Map(
        lastLoginByTenant.map((g) => [g.tenantId, g._max.lastLogin ?? null])
    );
    const atRiskTenants = activeTenantHeads.filter((t) => {
        if (t.createdAt >= inactiveCutoff) return false; // تازه‌ساز هنوز مهلت دارد
        const last = lastLoginMap.get(t.id);
        return last == null || last < inactiveCutoff;
    }).length;

    return NextResponse.json({
      success: true,
      data: {
        ticketsOpen,
        bugReportsPending,
        trialsExpiringSoon,
        trialsExpired,
        errorsToday,
        scheduledPosts,
        antiFraudAtLimit,
        // ADMIN-UPGRADE — جمع دو منبع (SIEM + AuditLog)؛ هر دو شمارش واقعی‌اند
        failedLogins24h: failedLoginSecEvents + failedLoginAuditLogs,
        overdueInstallments,
        failedEmails24h,
        atRiskTenants,
        // ADMIN-UPGRADE(4b) — لیدهای NEW (در انتظار اولین تماس)
        newLeads,
        // ADMIN-UPGRADE(100x) — نظرات ثبت‌شدهٔ لندینگ در انتظار تأیید مدیر
        pendingReviews,
        dbSizeBytes: getDbSizeBytes(),
        generatedAt: now.toISOString(),
      },
    });
  } catch (error) {
    console.error("Action-center error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در محاسبهٔ مرکز اقدام‌ها" },
      { status: 500 }
    );
  }
}

// 9-FIX: nudge recompile after prisma client regen
