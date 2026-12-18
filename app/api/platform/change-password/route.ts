import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { rateLimitCheck } from "@/lib/rate-limit";
import { validatePassword } from "@/lib/password-policy";
import { getPasswordPolicy } from "@/lib/system-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/platform/change-password — تغییر رمز عبور سوپرادمین (FIX v4-admin)
 * ==========================================================================
 * پیادهٔ درخواست ممیزی: «هیچ UI برای تغییر رمز سوپرادمین وجود ندارد» —
 * bootstrap پیام «از تنظیمات تغییر دهید» می‌داد ولی چنین بخشی نبود.
 *
 * امنیت:
 *  - نیازمند رمز فعلی (تأیید مجدد) — توکن دزدیده‌شده به‌تنهایی کافی نیست
 *  - سیاست رمز از SystemSettings (همان سیاست کاربران)
 *  - محدودیت نرخ ۵ تلاش / ۱۵ دقیقه / IP
 *  - ثبت ممیزی پلتفرم (بدون هش یا رمز در لاگ)
 */

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-real-ip")?.trim() ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const limited = rateLimitCheck(`platform:pwd:${ip}`, 5, 15 * 60);
    if (!limited.ok) {
      return NextResponse.json(
        { success: false, error: "تلاش بیش از حد؛ ۱۵ دقیقه بعد دوباره امتحان کنید" },
        { status: 429 }
      );
    }

    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;
    const superAdminId = auth.admin.id; // FIX(T13): requireSuperAdmin «admin» برمی‌گرداند نه superAdmin — قبلاً .id روی undefined خطای ۵۰۰ می‌داد

    const body = await req.json().catch(() => null);
    const currentPassword = String(body?.currentPassword || "");
    const newPassword = String(body?.newPassword || "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: "رمز فعلی و رمز جدید الزامی است" },
        { status: 400 }
      );
    }

    const admin = await db.superAdmin.findUnique({ where: { id: superAdminId } });
    if (!admin || !admin.password) {
      return NextResponse.json(
        { success: false, error: "حساب سوپرادمین یافت نشد" },
        { status: 404 }
      );
    }

    // تأیید رمز فعلی
    const ok = await bcrypt.compare(currentPassword, admin.password);
    if (!ok) {
      await db.platformAuditLog
        .create({
          data: {
            superAdminId: admin.id,
            action: "PASSWORD_CHANGE_FAILED",
            entity: "SuperAdmin",
            entityId: admin.id,
            ipAddress: ip,
          },
        })
        .catch(() => {});
      return NextResponse.json(
        { success: false, error: "رمز عبور فعلی نادرست است" },
        { status: 401 }
      );
    }

    // سیاست رمز
    const policy = await getPasswordPolicy();
    const validation = validatePassword(newPassword, policy);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.errors?.[0] || "رمز جدید مطابق سیاست امنیتی نیست" },
        { status: 400 }
      );
    }

    // نباید با رمز فعلی یکسان باشد
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, error: "رمز جدید نباید با رمز فعلی یکسان باشد" },
        { status: 400 }
      );
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.superAdmin.update({
      where: { id: admin.id },
      data: { password: hashed },
    });

    await db.platformAuditLog
      .create({
        data: {
          superAdminId: admin.id,
          action: "PASSWORD_CHANGED",
          entity: "SuperAdmin",
          entityId: admin.id,
          ipAddress: ip,
        },
      })
      .catch(() => {});

    return NextResponse.json({
      success: true,
      message:
        "رمز عبور سوپرادمین تغییر کرد. توکن‌های فعال تا ۷ روز معتبر می‌مانند — برای ابطال فوری، از این دستگاه خارج و دوباره وارد شوید.",
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "خطا در تغییر رمز" },
      { status: 500 }
    );
  }
}
