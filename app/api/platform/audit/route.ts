import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";

// GET /api/platform/audit — لاگ ممیزی پلتفرم
// ─── 9-FIX (ارتقای لاگ ممیزی) ───
// فیلترهای جدید: entity (نوع موجودیت)، from/to (بازهٔ تاریخ میلادی)،
// q (جستجوی آزاد در جزئیات/IP)، adminId (مدیر مشخص)
// خروجی CSV: ?format=csv — همان فیلترها، حداکثر ۵۰۰۰ رکورد، با BOM برای اکسل.
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "json").toLowerCase();
    const limit = Math.min(Number(searchParams.get("limit") || 50), 500);
    // FIX(v4-audit#8): پارامتر skip برای صفحه‌بندی
    const skip = Math.max(Number(searchParams.get("skip") || "0"), 0);
    const action = searchParams.get("action");
    // FIX(1-6): فیلتر tenantId — تاریخچهٔ عملیات سوپرادمین روی یک سازمان مشخص
    // (اکشن‌های tenant-scoped رکوردهای entityId=tenantId دارند)
    const tenantId = searchParams.get("tenantId");
    // 9-FIX: فیلترهای جدید
    const entity = searchParams.get("entity");
    const q = searchParams.get("q")?.trim();
    const adminId = searchParams.get("adminId");
    const fromRaw = searchParams.get("from");
    const toRaw = searchParams.get("to");

    const where: Record<string, unknown> = {};
    if (action) where.action = { contains: action };
    if (tenantId) where.entityId = tenantId;
    if (entity) where.entity = { contains: entity };
    if (adminId) where.superAdminId = adminId;
    if (q) {
      where.OR = [
        { details: { contains: q } },
        { ipAddress: { contains: q } },
        { entity: { contains: q } },
        { action: { contains: q } },
      ];
    }
    if (fromRaw || toRaw) {
      const createdAt: Record<string, Date> = {};
      if (fromRaw) {
        const d = new Date(fromRaw);
        if (Number.isFinite(d.getTime())) createdAt.gte = d;
      }
      if (toRaw) {
        // «تا» این تاریخ = پایان روز (تا شامل خود روز باشد)
        const d = new Date(toRaw);
        if (Number.isFinite(d.getTime())) {
          d.setHours(23, 59, 59, 999);
          createdAt.lte = d;
        }
      }
      if (Object.keys(createdAt).length > 0) where.createdAt = createdAt;
    }

    // ─── خروجی CSV (حداکثر ۵۰۰۰ رکورد) ───
    if (format === "csv") {
      const rows = await db.platformAuditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 5000,
        include: { superAdmin: { select: { username: true } } },
      });
      const esc = (v: unknown): string => {
        const s =
          v === null || v === undefined
            ? ""
            : typeof v === "string"
              ? v
              : JSON.stringify(v);
        return `"${s.replace(/"/g, '""')}"`;
      };
      const header = [
        "زمان (میلادی)",
        "مدیر",
        "عملیات",
        "موجودیت",
        "شناسه موجودیت",
        "جزئیات",
        "IP",
      ];
      const lines = rows.map((r) =>
        [
          r.createdAt.toISOString(),
          r.superAdmin?.username ?? "",
          r.action,
          r.entity,
          r.entityId ?? "",
          r.details ?? "",
          r.ipAddress ?? "",
        ]
          .map(esc)
          .join(",")
      );
      const csv = `\uFEFF${header.map(esc).join(",")}\n${lines.join("\n")}`;
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="audit-log-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    const logs = await db.platformAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      // FIX(v4-audit#8): صفحه‌بندی — skip/total برای مرور فراتر از N تای اخیر
      skip,
      include: {
        superAdmin: { select: { username: true } },
      },
    });
    const total = await db.platformAuditLog.count({ where });

    return NextResponse.json({ success: true, data: logs, total, skip, take: limit });
  } catch (error) {
    console.error("Platform audit error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت لاگ‌ها" },
      { status: 500 }
    );
  }
}
