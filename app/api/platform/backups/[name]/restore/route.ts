import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { stageBackupRestore } from "@/lib/backup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/platform/backups/[name]/restore — بازگردانی بکاپ (FIX v4-admin)
 * =====================================================================
 * دو مرحله‌ای: اینجا فقط «درخواست» ثبت می‌شود (کپی به db/restore-pending.db)؛
 * اعمال واقعی در بوت بعدی سرور (instrumentation.register) انجام می‌شود —
 * چون فایل SQLite توسط پروسهٔ فعلی باز است و کپی مستقیم = خرابی.
 *
 * پیش از اعمال، از وضعیت فعلی بکاپ ایمنی گرفته می‌شود (pre-restore).
 */

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ name: string }> }
) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;
  const admin = auth.admin; // FIX(T13): requireSuperAdmin «admin» برمی‌گرداند نه superAdmin — قبلاً admin.username روی undefined خطای ۵۰۰ می‌داد و بازگردانی بکاپ کلاً از کار افتاده بود

  try {
    const { name } = await ctx.params;

    // تأیید دوم — کلمهٔ «RESTORE» در بدنه الزامی است (ضد کلیک اشتباهی)
    const body = await req.json().catch(() => null);
    if (String(body?.confirm || "").trim().toUpperCase() !== "RESTORE") {
      return NextResponse.json(
        { success: false, error: "برای تأیید، عبارت RESTORE را ارسال کنید" },
        { status: 400 }
      );
    }

    const result = await stageBackupRestore(name, admin.username);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    await db.platformAuditLog
      .create({
        data: {
          superAdminId: admin.id,
          action: "BACKUP_RESTORE_STAGED",
          entity: "Backup",
          entityId: name,
          // FIX(T13): فیلد مدل «details» است نه changes — لاگ ممیزی ثبت نمی‌شد
          details: JSON.stringify({ source: name }),
        },
      })
      .catch(() => {});

    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "خطا در درخواست بازگردانی" },
      { status: 500 }
    );
  }
}
