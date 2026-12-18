import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============ رنتال v2 — فید زندهٔ ورودها (تب «ورودهای اخیر» سوپرادمین) ============
// منبع: AuditLog با action=LOGIN (مسیرهای login و 2fa/verify هر دو ثبت می‌کنند)
// + غنی‌سازی مکان IP از IpGeoCache (کش‌محور) + غنی‌سازی پس‌زمینه برای IPهای تازه
// query: ?limit=50&range=24h|7d|30d&q=<جستجوی کاربر/ایمیل/IP>
// ----------------------------------------------------------------------------

/** پارس سادهٔ User-Agent → دستگاه/مرورگر فارسی (سبک — بدون کتابخانهٔ خارجی) */
function parseUa(ua: string | null | undefined): { device: string; browser: string } {
  if (!ua || ua === "unknown") return { device: "نامشخص", browser: "نامشخص" };
  let device = "دسکتاپ";
  if (/iPhone|iPad|iPod/i.test(ua)) device = /iPad/i.test(ua) ? "آیپد" : "آیفون";
  else if (/Android/i.test(ua)) device = /Mobile/i.test(ua) ? "اندروید" : "تبلت اندرویدی";
  else if (/Windows/i.test(ua)) device = "ویندوز";
  else if (/Macintosh|Mac OS X/i.test(ua)) device = "مک";
  else if (/Linux/i.test(ua)) device = "لینوکس";
  else if (/Bot|crawler|spider/i.test(ua)) device = "ربات";

  let browser = "نامشخص";
  if (/Edg\//i.test(ua)) browser = "اج";
  else if (/SamsungBrowser/i.test(ua)) browser = "مرورگر سامسونگ";
  else if (/OPR|Opera/i.test(ua)) browser = "اپرا";
  else if (/Chrome|CriOS/i.test(ua)) browser = "کروم";
  else if (/Firefox|FxiOS/i.test(ua)) browser = "فایرفاکس";
  else if (/Safari/i.test(ua)) browser = "سافاری";
  return { device, browser };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;

    const url = new URL(req.url);
    const limit = Math.min(200, Number(url.searchParams.get("limit")) || 50);
    const range = url.searchParams.get("range") || "7d";
    const q = url.searchParams.get("q")?.trim().toLowerCase();

    const rangeMs =
      range === "24h" ? 24 * 3600_000 : range === "30d" ? 30 * 24 * 3600_000 : 7 * 24 * 3600_000;
    const since = new Date(Date.now() - rangeMs);

    const where: Record<string, unknown> = {
      action: "LOGIN",
      createdAt: { gte: since },
    };
    if (q) {
      // جستجو روی ایمیل/نام کاربر یا IP — از طریق رابطهٔ user
      where.OR = [
        { ipAddress: { contains: q } },
        { userAgent: { contains: q } },
        { user: { is: { OR: [{ email: { contains: q } }, { name: { contains: q } }, { username: { contains: q } }] } } },
      ];
    }

    const [logs, totalInRange, logins24h, uniqueUsers24h, uniqueIps24h] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          createdAt: true,
          ipAddress: true,
          userAgent: true,
          tenantId: true,
          userId: true,
          user: {
            select: { id: true, email: true, name: true, username: true, isActive: true },
          },
          tenant: { select: { name: true, plan: true } },
        },
      }),
      db.auditLog.count({ where: { action: "LOGIN", createdAt: { gte: since } } }),
      db.auditLog.count({
        where: { action: "LOGIN", createdAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
      }),
      (async () => {
        const rows = await db.auditLog.findMany({
          where: { action: "LOGIN", createdAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
          select: { userId: true },
          distinct: ["userId"],
        });
        return rows.length;
      })(),
      // FIX(HUNTER-6): شمارش IP یکتا با groupBy — قبلاً «همهٔ» ردیف‌های LOGIN ۲۴ ساعت
      // بارگذاری و در حافظه Set می‌شد؛ این تب هر ۶۰ ثانیه poll می‌کند و با رشد
      // حجم ورودها (هزاران ردیف) هر بار منتقل می‌شد. groupBy فقط ردیف‌های یکتا برمی‌گرداند.
      (async () => {
        const rows = await db.auditLog.groupBy({
          by: ["ipAddress"],
          where: { action: "LOGIN", createdAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
        });
        return rows.filter((r) => r.ipAddress).length;
      })(),
    ]);

    // غنی‌سازی مکان — کش‌محور + پس‌زمینه برای IPهای بدون کش
    let logsEnriched = logs;
    try {
      const { resolveIpGeo, formatLocation, enrichIpGeo } = await import("@/lib/ip-geo");
      const uniqueIps = Array.from(
        new Set(logs.map((l) => l.ipAddress).filter((ip): ip is string => !!ip && ip !== "unknown"))
      );
      const locByKey = new Map<string, { loc: string; isp: string | null }>();
      await Promise.all(
        uniqueIps.slice(0, 80).map(async (ip) => {
          const g = await resolveIpGeo(ip, { online: false }).catch(() => null);
          locByKey.set(ip, { loc: g ? formatLocation(g) : "نامشخص", isp: g?.isp ?? null });
        })
      );
      logsEnriched = logs.map((l) => {
        const g = l.ipAddress ? locByKey.get(l.ipAddress) : undefined;
        const ua = parseUa(l.userAgent);
        return {
          ...l,
          location: g?.loc ?? null,
          isp: g?.isp ?? null,
          uaDevice: ua.device,
          uaBrowser: ua.browser,
        };
      });
      // غنی‌سازی پس‌زمینهٔ IPهای نامشخص — رفرش بعدی شهر را نشان می‌دهد
      for (const ip of uniqueIps.slice(0, 40)) {
        const g = locByKey.get(ip);
        if (!g || g.loc.includes("نامشخص")) enrichIpGeo(ip);
      }
    } catch {
      /* مکان اختیاری است — فید هرگز نباید خطا بدهد */
      logsEnriched = logs.map((l) => {
        const ua = parseUa(l.userAgent);
        return { ...l, location: null, isp: null, uaDevice: ua.device, uaBrowser: ua.browser };
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        logs: logsEnriched,
        stats: {
          totalInRange,
          logins24h,
          uniqueUsers24h,
          uniqueIps24h,
          range,
        },
      },
    });
  } catch (error) {
    console.error("Login activity error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت ورودهای اخیر" },
      { status: 500 }
    );
  }
}
