import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// PATCH /api/platform/anti-fraud/[id] — عملیات روی یک کلید (سوپرادمین)
// body: { blocked?: boolean, exempt?: boolean, note?: string, resetCount?: boolean, customLimit?: number|null }
//   blocked=true  → مسدود دستی (حتی با سقف صفر)
//   exempt=true   → معافیت دائمی از سقفِ لایهٔ خود (مثلاً دستگاه مشتری سازمانی)
//   resetCount    → صفرکردن شمارنده (کاملاً آزاد؛ معادل «حذف سابقهٔ این کلید»)
//   customLimit   → رنتال v2 — سقف اختصاصی این کلید (null = پیروی از سقف سراسری،
//                   ۰ = بدون سقف برای همین کلید، N>۰ = سقف اختصاصی)
// DELETE /api/platform/anti-fraud/[id] — حذف کامل رکورد
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const { blocked, exempt, note, resetCount, customLimit } = body as {
      blocked?: boolean;
      exempt?: boolean;
      note?: string;
      resetCount?: boolean;
      customLimit?: number | null;
    };

    const existing = await db.registrationGuard.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "رکورد یافت نشد" },
        { status: 404 }
      );
    }

    // اعتبارسنجی سقف اختصاصی: عدد صحیح ۰ تا ۹۹۹ یا null
    // FIX(HUNTER-7): فقط typeof number پذیرفته می‌شود — قبلاً Number(customLimit)
    // اجازه می‌داد "" → 0 (یعنی «نامحدود»!)، "5" → 5، true → 1 و [] → 0 به‌صورت
    // بی‌صدا ذخیره شوند (نقض قرارداد API و خطر معکوس‌شدن قصد مدیر).
    let customLimitValue: number | null | undefined;
    if (customLimit !== undefined) {
      if (customLimit === null) customLimitValue = null;
      else if (
        typeof customLimit !== "number" ||
        !Number.isInteger(customLimit) ||
        customLimit < 0 ||
        customLimit > 999
      ) {
        return NextResponse.json(
          { success: false, error: "سقف اختصاصی باید عددی بین ۰ تا ۹۹۹ یا null باشد" },
          { status: 400 }
        );
      } else {
        customLimitValue = customLimit;
      }
    }

    // FIX(HUNTER-7): یادداشت باید رشتهٔ محدود باشد — مقدار غیررشته‌ای قبلاً به Prisma
    // می‌رسید و خطای 500 می‌داد؛ حالا 400 شفاف برمی‌گردد.
    if (note !== undefined && (typeof note !== "string" || note.length > 2000)) {
      return NextResponse.json(
        { success: false, error: "یادداشت باید متنی حداکثر ۲۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const updated = await db.registrationGuard.update({
      where: { id },
      data: {
        ...(typeof blocked === "boolean" ? { blocked } : {}),
        ...(typeof exempt === "boolean" ? { exempt } : {}),
        ...(note !== undefined ? { note } : {}),
        ...(resetCount === true ? { count: 0 } : {}),
        ...(customLimitValue !== undefined ? { customLimit: customLimitValue } : {}),
      },
    });

    // audit log
    await db.auditLog.create({
      data: {
        tenantId: "PLATFORM",
        action: "ANTI_FRAUD_UPDATE",
        entity: "RegistrationGuard",
        entityId: id,
        changes: JSON.stringify({
          guardKey: existing.guardKey,
          blockedBefore: existing.blocked,
          blockedAfter: updated.blocked,
          exemptBefore: existing.exempt,
          exemptAfter: updated.exempt,
          countBefore: existing.count,
          countAfter: updated.count,
          customLimitBefore: existing.customLimit,
          customLimitAfter: updated.customLimit,
          note: note || null,
        }),
      },
    }).catch(() => {
      /* audit نباید عملیات را متوقف کند */
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Anti-fraud update error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی رکورد" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;
    const { id } = await params;

    const existing = await db.registrationGuard.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "رکورد یافت نشد" },
        { status: 404 }
      );
    }

    await db.registrationGuard.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        tenantId: "PLATFORM",
        action: "ANTI_FRAUD_DELETE",
        entity: "RegistrationGuard",
        entityId: id,
        changes: JSON.stringify({ guardKey: existing.guardKey, count: existing.count }),
      },
    }).catch(() => {
      /* audit نباید عملیات را متوقف کند */
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Anti-fraud delete error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در حذف رکورد" },
      { status: 500 }
    );
  }
}
