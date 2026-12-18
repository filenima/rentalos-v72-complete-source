import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ════════════════════════════════════════════════════════════════
// 9-FIX — API گیت‌وی: نظارت واقعی بر کلیدهای API همهٔ سازمان‌ها
// -------------------------------------------------------------------
// GET    /api/platform/api-keys — لیست کلیدها (با نام سازمان) + آمار
// PATCH  /api/platform/api-keys — فعال/غیرفعال‌کردن کلید { id, isActive }
// DELETE /api/platform/api-keys — ابطال کامل کلید { id }
//
// نکته: «ساخت» کلید فقط از پنل کاربرِ خود سازمان انجام می‌شود
// (POST /api/api-keys با نقش ADMIN آن tenant) — این‌جا سطح پلتفرم است.
// همهٔ تغییرات در PlatformAuditLog ثبت می‌شود.
// ════════════════════════════════════════════════════════════════

function safeParseScopes(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const keys = await db.apiKey.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      include: { tenant: { select: { name: true } } },
    });

    const now = Date.now();
    const DAY = 86_400_000;
    const formatted = keys.map((k) => {
      const expiresAt = k.expiresAt ? k.expiresAt.toISOString() : null;
      const daysToExpiry = k.expiresAt
        ? Math.ceil((k.expiresAt.getTime() - now) / DAY)
        : null;
      return {
        id: k.id,
        name: k.name,
        tenantName: k.tenant?.name ?? "—",
        tenantId: k.tenantId,
        keyPrefix: `${k.keyPrefix.slice(0, 8)}****`,
        scopes: safeParseScopes(k.scopes),
        lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
        expiresAt,
        daysToExpiry,
        isActive: k.isActive,
        createdBy: k.createdBy ?? null,
        createdAt: k.createdAt.toISOString(),
      };
    });

    const stats = {
      total: keys.length,
      active: keys.filter((k) => k.isActive).length,
      inactive: keys.filter((k) => !k.isActive).length,
      expiringSoon: keys.filter(
        (k) =>
          k.isActive &&
          k.expiresAt &&
          k.expiresAt.getTime() - now < 7 * DAY &&
          k.expiresAt.getTime() > now
      ).length,
      neverUsed: keys.filter((k) => !k.lastUsedAt).length,
    };

    return NextResponse.json({ success: true, data: formatted, stats });
  } catch (error) {
    console.error("Platform api-keys error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت کلیدهای API" },
      { status: 500 }
    );
  }
}

// PATCH — فعال/غیرفعال‌کردن کلید (بدون حذف — قابل بازگشت)
export async function PATCH(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const id = body?.id;
    const isActive = body?.isActive;
    if (!id || typeof isActive !== "boolean") {
      return NextResponse.json(
        { success: false, error: "پارامترهای id و isActive الزامی است" },
        { status: 400 }
      );
    }

    const key = await db.apiKey.findUnique({ where: { id } });
    if (!key) {
      return NextResponse.json(
        { success: false, error: "کلید یافت نشد" },
        { status: 404 }
      );
    }

    const updated = await db.apiKey.update({
      where: { id },
      data: { isActive },
    });

    await db.platformAuditLog.create({
      data: {
        superAdminId: auth.admin.id,
        action: isActive ? "ACTIVATE_API_KEY" : "DEACTIVATE_API_KEY",
        entity: "ApiKey",
        entityId: id,
        details: JSON.stringify({
          keyName: key.name,
          tenantId: key.tenantId,
          keyPrefix: key.keyPrefix.slice(0, 8),
        }),
        ipAddress:
          req.headers.get("x-real-ip") ??
          req.headers.get("x-forwarded-for") ??
          "unknown",
      },
    });

    return NextResponse.json({
      success: true,
      data: { id: updated.id, isActive: updated.isActive },
    });
  } catch (error) {
    console.error("Platform api-keys PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در تغییر وضعیت کلید" },
      { status: 500 }
    );
  }
}

// DELETE — ابطال کامل (حذف) کلید — غیرقابل بازگشت
export async function DELETE(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const id = body?.id;
    if (!id) {
      return NextResponse.json(
        { success: false, error: "پارامتر id الزامی است" },
        { status: 400 }
      );
    }

    const key = await db.apiKey.findUnique({ where: { id } });
    if (!key) {
      return NextResponse.json(
        { success: false, error: "کلید یافت نشد" },
        { status: 404 }
      );
    }

    await db.apiKey.delete({ where: { id } });

    await db.platformAuditLog.create({
      data: {
        superAdminId: auth.admin.id,
        action: "REVOKE_API_KEY",
        entity: "ApiKey",
        entityId: id,
        details: JSON.stringify({
          keyName: key.name,
          tenantId: key.tenantId,
          keyPrefix: key.keyPrefix.slice(0, 8),
        }),
        ipAddress:
          req.headers.get("x-real-ip") ??
          req.headers.get("x-forwarded-for") ??
          "unknown",
      },
    });

    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("Platform api-keys DELETE error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ابطال کلید" },
      { status: 500 }
    );
  }
}
