import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// GET /api/platform/at-risk — مرکز هشدار زودهنگام ریزش (Churn Radar)
// ------------------------------------------------------------
// v8-admin: هر سازمان (tenant) یک «امتیاز خطر ۰–۱۰۰» می‌گیرد از ترکیب:
//  • روز از آخرین ورود هر کاربر (وزن ۳۵ — بی‌فعالیتی قوی‌ترین سیگنال)
//  • پایان نزدیک تریال (وزن ۲۵ — آخرین فرصت تبدیل)
//  • لایسنس منقضی/معلق (وزن ۲۰)
//  • حجم استفادهٔ واقعی (فاکتور/اسناد اخیر — وزن ۱۵)
//  • سازمان تازه‌سازِ بدون فعال‌سازی (وزن ۵)
// خروجی: لیست مرتب بر اساس خطر + خلاصهٔ شمارشی + پیشنهاد اقدام.
// ============================================================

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

export async function GET(req: NextRequest) {
  // 9-FIX: الگوی اشتباه auth.ok — requireSuperAdmin هیچ‌وقت ok برنمی‌گرداند
  // (یا {error} برمی‌گرداند یا {admin})؛ نتیجه: همیشه success:false با ۲۰۰
  // و تب «رادار ریزش» کاملاً از کار افتاده بود. الگوی درست همان `"error" in auth` است.
  const auth = await requireSuperAdmin(req);
  if ("error" in auth && auth.error) {
    return auth.error;
  }
  try {
    const now = Date.now();
    const DAY = 86_400_000;

    const tenants = await db.tenant.findMany({
      where: { status: { in: ["active", "suspended"] } },
      select: {
        id: true,
        name: true,
        plan: true,
        status: true,
        createdAt: true,
        users: {
          select: { lastLogin: true, isDemo: true, isTrial: true, trialEndsAt: true },
        },
        licenses: {
          select: { status: true, endDate: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: {
            invoices: true,
            journalEntries: true,
            rentalContracts: true,
          },
        },
      },
    });

    // اسناد اخیر هر tenant (۷ روز گذشته) — برای سنجش استفادهٔ واقعی
    const recentCutoff = new Date(now - 7 * DAY);
    const recentInvoices = await db.invoice.findMany({
      where: { createdAt: { gte: recentCutoff } },
      select: { tenantId: true },
    });
    const recentDocsByTenant = new Map<string, number>();
    for (const inv of recentInvoices) {
      recentDocsByTenant.set(inv.tenantId, (recentDocsByTenant.get(inv.tenantId) ?? 0) + 1);
    }

    const out: AtRiskTenant[] = [];
    for (const t of tenants) {
      const realUsers = t.users.filter((u) => !u.isDemo);
      if (realUsers.length === 0) continue;

      const reasons: string[] = [];
      let score = 0;

      // ۱) بی‌فعالتی — قوی‌ترین سیگنال
      const lastLogins = realUsers
        .map((u) => (u.lastLogin ? u.lastLogin.getTime() : 0))
        .filter((x) => x > 0);
      const lastLogin = lastLogins.length ? Math.max(...lastLogins) : null;
      const daysSince = lastLogin ? Math.floor((now - lastLogin) / DAY) : null;
      if (daysSince === null) {
        score += 20;
        reasons.push("هیچ کاربری تا امروز وارد نشده است");
      } else if (daysSince >= 30) {
        score += 35;
        reasons.push(`${daysSince} روز از آخرین ورود گذشته است`);
      } else if (daysSince >= 14) {
        score += 25;
        reasons.push(`${daysSince} روز از آخرین ورود گذشته است`);
      } else if (daysSince >= 7) {
        score += 12;
        reasons.push(`${daysSince} روز از آخرین ورود گذشته است`);
      }

      // ۲) تریال در حال پایان
      const trialEnds = realUsers
        .map((u) => (u.isTrial && u.trialEndsAt ? u.trialEndsAt.getTime() : 0))
        .filter((x) => x > 0);
      const trialDaysLeft = trialEnds.length
        ? Math.ceil((Math.max(...trialEnds) - now) / DAY)
        : null;
      if (trialDaysLeft !== null) {
        if (trialDaysLeft <= 0) {
          score += 25;
          reasons.push("دورهٔ تست رایگان به پایان رسیده است");
        } else if (trialDaysLeft <= 2) {
          score += 22;
          reasons.push(`فقط ${trialDaysLeft} روز تا پایان تست رایگان`);
        } else if (trialDaysLeft <= 5) {
          score += 12;
          reasons.push(`${trialDaysLeft} روز تا پایان تست رایگان`);
        }
      }

      // ۳) وضعیت لایسنس
      const lic = t.licenses[0] ?? null;
      if (lic) {
        if (lic.status === "SUSPENDED") {
          score += 20;
          reasons.push("لایسنس معلق است");
        } else if (lic.status === "EXPIRED") {
          score += 18;
          reasons.push("لایسنس منقضی شده است");
        } else if (lic.status === "ACTIVE" && lic.endDate) {
          const daysToExpiry = Math.ceil((lic.endDate.getTime() - now) / DAY);
          if (daysToExpiry <= 7 && daysToExpiry > 0) {
            score += 10;
            reasons.push(`${daysToExpiry} روز تا انقضای لایسنس`);
          }
        }
      }

      // ۴) استفادهٔ واقعی — سازمانِ بی‌سند در هفتهٔ اخیر
      const recentDocs = recentDocsByTenant.get(t.id) ?? 0;
      const ageDays = Math.floor((now - t.createdAt.getTime()) / DAY);
      if (ageDays > 7 && recentDocs === 0) {
        score += 15;
        reasons.push("در ۷ روز گذشته هیچ فاکتوری صادر نشده است");
      } else if (recentDocs >= 3) {
        score -= 10; // استفادهٔ فعال = کاهش خطر
      }

      // ۵) تازه‌سازِ راه‌نیافته
      if (ageDays <= 3 && (daysSince === null || (daysSince !== null && daysSince >= 2))) {
        score += 5;
        reasons.push("سازمان تازه ساخته شده ولی فعال نشده است");
      }

      score = Math.max(0, Math.min(100, score));
      if (score < 15) continue; // سالم — لیست نکن

      const riskLevel = score >= 55 ? "high" : score >= 30 ? "medium" : "low";
      const suggestedAction =
        riskLevel === "high"
          ? trialDaysLeft !== null && trialDaysLeft > 0
            ? "تماس/پیام بازگشت + پیشنهاد تمدید تست یا تخفیف اولین ماه"
            : "تماس شخصی مدیر موفقیت مشتری + بررسی مانع استفاده (پشتیبانی فعال)"
          : riskLevel === "medium"
            ? "ایمیل/پیام مشارکتی + معرفی ماژول بلااستفادهٔ مرتبط با شغلش"
            : "پایش — هنوز اقدام فوری لازم نیست";

      out.push({
        id: t.id,
        name: t.name,
        plan: t.plan,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        riskScore: score,
        riskLevel,
        reasons,
        daysSinceLastLogin: daysSince,
        userCount: realUsers.length,
        trialDaysLeft,
        licenseStatus: lic?.status ?? null,
        recentDocs,
        suggestedAction,
      });
    }

    out.sort((a, b) => b.riskScore - a.riskScore);

    return NextResponse.json({
      success: true,
      summary: {
        total: out.length,
        high: out.filter((x) => x.riskLevel === "high").length,
        medium: out.filter((x) => x.riskLevel === "medium").length,
        low: out.filter((x) => x.riskLevel === "low").length,
      },
      tenants: out.slice(0, 100),
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "خطای سرور" },
      { status: 500 }
    );
  }
}
