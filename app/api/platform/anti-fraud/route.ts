import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { getAntiFraudLimits, saveAntiFraudLimits } from "@/lib/system-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/platform/anti-fraud — مدیریت سد ضدتقلب ثبت‌نام (سوپرادمین)
// query: ?type=device|phone|email|ip — فیلتر نوع کلید
//        ?q=< substring جستجو
//        ?status=atLimit|blocked|exempt|custom — فیلتر وضعیت (رنتال v2)
//        ?limit=50
export async function GET(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;

    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const q = url.searchParams.get("q")?.trim();
    const status = url.searchParams.get("status");
    const limit = Math.min(200, Number(url.searchParams.get("limit")) || 50);

    const where: Record<string, unknown> = {};
    if (type && ["device", "phone", "email", "ip"].includes(type)) {
      where.guardType = type;
    }
    if (q) {
      where.guardKey = { contains: q };
    }
    if (status === "blocked") where.blocked = true;
    if (status === "exempt") where.exempt = true;
    if (status === "custom") where.customLimit = { not: null };

    const [guardsRaw, stats, limits] = await Promise.all([
      db.registrationGuard.findMany({
        where,
        orderBy: [{ lastSeen: "desc" }],
        take: limit,
      }),
      db.registrationGuard.groupBy({
        by: ["guardType"],
        _count: { _all: true },
        _sum: { count: true },
      }),
      getAntiFraudLimits(),
    ]);

    // رنتال v2 — فیلتر سمت حافظه برای «به‌سقف‌رسیده» (وابسته به سقف مؤثر هر کلید)
    let guards = guardsRaw;
    if (status === "atLimit") {
      guards = guardsRaw.filter((r) => {
        const cap =
          r.customLimit !== null && r.customLimit !== undefined
            ? r.customLimit
            : r.guardType === "device"
              ? limits.device
              : r.guardType === "phone"
                ? limits.phone
                : r.guardType === "email"
                  ? limits.email
                  : limits.ip;
        return !r.exempt && !r.blocked && cap > 0 && r.count >= cap;
      });
    }

    // رنتال v2 — مکان/ISP آخرین IP هر کلید (کش‌محور + غنی‌سازی پس‌زمینه)
    try {
      const { resolveIpGeo, formatLocation, enrichIpGeo } = await import("@/lib/ip-geo");
      const uniqueIps = Array.from(
        new Set(guards.map((g) => g.lastIp).filter((ip): ip is string => !!ip && ip !== "unknown"))
      );
      const locByKey = new Map<string, { loc: string; isp: string | null }>();
      await Promise.all(
        uniqueIps.map(async (ip) => {
          const g = await resolveIpGeo(ip, { online: false }).catch(() => null);
          locByKey.set(ip, { loc: g ? formatLocation(g) : "نامشخص", isp: g?.isp ?? null });
        })
      );
      guards = guards.map((g) => {
        const l = g.lastIp ? locByKey.get(g.lastIp) : undefined;
        return {
          ...g,
          lastIpLocation: l?.loc ?? null,
          lastIpIsp: l?.isp ?? null,
        };
      });
      // غنی‌سازی پس‌زمینه IPهای نامشخص — رفرش بعدی شهر را نشان می‌دهد
      for (const ip of uniqueIps.slice(0, 40)) {
        const l = locByKey.get(ip);
        if (!l || l.loc.includes("نامشخص")) enrichIpGeo(ip);
      }
    } catch {
      /* مکان اختیاری است */
    }

    const total = stats.reduce((acc, s) => acc + s._count._all, 0);
    const blockedCount = await db.registrationGuard.count({ where: { blocked: true } });
    const exemptCount = await db.registrationGuard.count({ where: { exempt: true } });
    const customCount = await db.registrationGuard.count({ where: { customLimit: { not: null } } });
    // کلیدهای «به سقف رسیده» — سقف لایهٔ خودشان را پر کرده‌اند و در حال رد شدن‌اند
    const atLimitCount = (
      await db.registrationGuard.findMany({
        select: { guardType: true, count: true, exempt: true, blocked: true, customLimit: true },
      })
    ).filter(
      (r) =>
        !r.exempt &&
        !r.blocked &&
        (() => {
          const cap =
            r.customLimit !== null && r.customLimit !== undefined
              ? r.customLimit
              : r.guardType === "device"
                ? limits.device
                : r.guardType === "phone"
                  ? limits.phone
                  : r.guardType === "email"
                    ? limits.email
                    : limits.ip;
          return cap > 0 && r.count >= cap;
        })()
    ).length;

    return NextResponse.json({
      success: true,
      data: {
        guards,
        stats: {
          total,
          blocked: blockedCount,
          exempt: exemptCount,
          atLimit: atLimitCount,
          custom: customCount,
          byType: stats.map((s) => ({
            type: s.guardType,
            keys: s._count._all,
            registrations: s._sum.count ?? 0,
          })),
        },
        limits,
      },
    });
  } catch (error) {
    console.error("Anti-fraud list error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت فهرست ضدتقلب" },
      { status: 500 }
    );
  }
}

// PUT /api/platform/anti-fraud — به‌روزرسانی سقف‌های ثبت‌نام (سوپرادمین)
// body: { enabled?: boolean, device?: number, phone?: number, email?: number, ip?: number }
// اثر فوری — کش تنظیمات باطل می‌شود و ثبت‌نام بعدی با سقف جدید ارزیابی می‌شود.
export async function PUT(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;

    const body = (await req.json().catch(() => ({}))) as {
      enabled?: boolean;
      device?: number;
      phone?: number;
      email?: number;
      ip?: number;
    };

    const limits = await saveAntiFraudLimits(body);

    await db.auditLog
      .create({
        data: {
          tenantId: "PLATFORM",
          action: "ANTI_FRAUD_LIMITS_UPDATE",
          entity: "SystemSettings",
          entityId: "anti_fraud_limits",
          changes: JSON.stringify(limits),
        },
      })
      .catch(() => {
        /* audit نباید عملیات را متوقف کند */
      });

    return NextResponse.json({
      success: true,
      data: limits,
      message: "سقف‌های ثبت‌نام به‌روزرسانی شد",
    });
  } catch (error) {
    console.error("Anti-fraud limits update error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی سقف‌ها" },
      { status: 500 }
    );
  }
}
