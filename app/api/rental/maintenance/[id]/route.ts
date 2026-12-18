import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validateRentalMoney } from "@/lib/rental-money";
import { getAuthContext } from "@/lib/auth";
import { parseFlexibleDate } from "@/lib/persian";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** فاصله پیش‌فرض سرویس بعدی: ۹۰ روز */
const SERVICE_INTERVAL_DAYS = 90;

// PATCH /api/rental/maintenance/[id] — گذار وضعیت تعمیر
// action: START | COMPLETE | CANCEL | UPDATE
export async function PATCH(req: NextRequest, routeCtx: RouteContext) {
  try {
    const { id } = await routeCtx.params;
    const body = await req.json().catch(() => ({}));
    const {
      action,
      endDate,
      cost,
      downtimeHours,
      description,
      nextServiceAt,
    } = body as {
      action?: string;
      endDate?: string;
      cost?: number;
      downtimeHours?: number;
      description?: string;
      nextServiceAt?: string;
    };

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const record = await db.maintenanceRecord.findFirst({
      where: { id, tenantId },
      include: { equipment: { select: { id: true, code: true, name: true } } },
    });
    if (!record) {
      return NextResponse.json(
        { success: false, error: "سابقه تعمیر یافت نشد" },
        { status: 404 }
      );
    }

    const equipmentId = record.equipmentId;

    /* ─── START: شروع تعمیر → تجهیز به تعمیرات ─── */
    if (action === "START") {
      if (record.status !== "SCHEDULED") {
        return NextResponse.json(
          { success: false, error: "فقط تعمیر زمان‌بندی‌شده قابل شروع است" },
          { status: 400 }
        );
      }
      const updated = await db.maintenanceRecord.update({
        where: { id },
        data: { status: "IN_PROGRESS" },
      });
      await db.equipment.update({
        where: { id: equipmentId },
        data: { status: "MAINTENANCE" },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "تعمیر آغاز شد و تجهیز به تعمیرات رفت",
      });
    }

    /* ─── COMPLETE: پایان → تجهیز آزاد + زمان سرویس بعدی ─── */
    if (action === "COMPLETE") {
      if (!["SCHEDULED", "IN_PROGRESS"].includes(record.status)) {
        return NextResponse.json(
          { success: false, error: "این تعمیر قابل تکمیل نیست" },
          { status: 400 }
        );
      }
      // FIX(HUNTER-5): پارسر امن مشترک (ارقام فارسی/اسلش/سال شمسی/رد ماه ۱۳)
      const end = endDate ? parseFlexibleDate(endDate) : new Date();
      // FIX: تاریخ پایان نامعتبر باعث کرش end.getTime() (TS18047) می‌شد — 400 برمی‌گردانیم
      if (!end) {
        return NextResponse.json(
          { success: false, error: "تاریخ پایان نامعتبر است" },
          { status: 400 }
        );
      }
      if (end.getTime() < record.startDate.getTime()) {
        return NextResponse.json(
          {
            success: false,
            error: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع تعمیر باشد",
          },
          { status: 400 }
        );
      }
      // FIX: تاریخ سرویس بعدی نامعتبر بی‌صدا null می‌شد — اعتبارسنجی صریح
      if (nextServiceAt && !parseFlexibleDate(nextServiceAt)) {
        return NextResponse.json(
          { success: false, error: "تاریخ سرویس بعدی نامعتبر است" },
          { status: 400 }
        );
      }
      const nextService =
        nextServiceAt !== undefined
          ? nextServiceAt
            ? parseFlexibleDate(nextServiceAt)
            : null
          : new Date(end.getTime() + SERVICE_INTERVAL_DAYS * 86_400_000);

      const updated = await db.maintenanceRecord.update({
        where: { id },
        data: {
          status: "DONE",
          endDate: end,
          ...(cost !== undefined
            ? { cost: Math.max(0, Math.trunc(Number(cost) || 0)) }
            : {}),
          ...(downtimeHours !== undefined
            ? { downtimeHours: Math.max(0, Math.trunc(Number(downtimeHours) || 0)) }
            : {}),
          nextServiceAt: nextService,
        },
      });

      // تجهیز آزاد می‌شود مگر تعمیر دیگری در جریان باشد
      const otherInProgress = await db.maintenanceRecord.findFirst({
        where: {
          equipmentId,
          tenantId,
          id: { not: id },
          status: "IN_PROGRESS",
        },
        select: { id: true },
      });
      // FIX(HUNTER-9): فیلتر tenantId روی خواندن تجهیز — findUnique با id تنها
      // الگوی پرریسک IDOR است؛ دفاع‌درعمق حتی با equipmentId tenant-دار.
      const eq = await db.equipment.findFirst({
        where: { id: equipmentId, tenantId },
        select: { status: true },
      });
      if (!otherInProgress && eq?.status === "MAINTENANCE") {
        await db.equipment.update({
          where: { id: equipmentId },
          data: {
            status: "AVAILABLE",
            lastServiceAt: end,
            nextServiceAt: nextService,
          },
        });
      } else {
        await db.equipment.update({
          where: { id: equipmentId },
          data: { lastServiceAt: end, nextServiceAt: nextService },
        });
      }

      return NextResponse.json({
        success: true,
        data: updated,
        message: "تعمیر تکمیل شد و تجهیز آماده اجاره است",
      });
    }

    /* ─── CANCEL ─── */
    if (action === "CANCEL") {
      if (["DONE", "CANCELLED"].includes(record.status)) {
        return NextResponse.json(
          { success: false, error: "این تعمیر قابل لغو نیست" },
          { status: 400 }
        );
      }
      const updated = await db.maintenanceRecord.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      // اگر تجهیز فقط به‌خاطر همین تعمیر در تعمیرات بود → آزاد
      if (record.status === "IN_PROGRESS") {
        const otherInProgress = await db.maintenanceRecord.findFirst({
          where: {
            equipmentId,
            tenantId,
            id: { not: id },
            status: "IN_PROGRESS",
          },
          select: { id: true },
        });
        // FIX(HUNTER-9): فیلتر tenantId روی خواندن تجهیز (دفاع‌درعمق — الگوی findUnique با id تنها)
        const eq = await db.equipment.findFirst({
          where: { id: equipmentId, tenantId },
          select: { status: true },
        });
        if (!otherInProgress && eq?.status === "MAINTENANCE") {
          await db.equipment.update({
            where: { id: equipmentId },
            data: { status: "AVAILABLE" },
          });
        }
      }
      return NextResponse.json({
        success: true,
        data: updated,
        message: "تعمیر لغو شد",
      });
    }

    /* ─── ویرایش مستقیم ─── */
    if (!action) {
      const end = endDate !== undefined ? (endDate ? parseFlexibleDate(endDate) : null) : undefined;
      const nextService =
        nextServiceAt !== undefined
          ? nextServiceAt
            ? parseFlexibleDate(nextServiceAt)
            : null
          : undefined;
      const updated = await db.maintenanceRecord.update({
        where: { id },
        data: {
          ...(description !== undefined
            ? { description: description?.trim() || null }
            : {}),
          ...(cost !== undefined
            ? { cost: Math.max(0, Math.trunc(Number(cost) || 0)) }
            : {}),
          ...(downtimeHours !== undefined
            ? {
                downtimeHours: Math.max(
                  0,
                  Math.trunc(Number(downtimeHours) || 0)
                ),
              }
            : {}),
          ...(end !== undefined ? { endDate: end } : {}),
          ...(nextService !== undefined ? { nextServiceAt: nextService } : {}),
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "سابقه تعمیر به‌روزرسانی شد",
      });
    }

    return NextResponse.json(
      { success: false, error: "اکشن نامعتبر است" },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "MONEY_OVERFLOW") {
      return NextResponse.json(
        { success: false, error: (error as Error & { messageFa?: string }).messageFa || "مبلغ از سقف مجاز بیشتر است" },
        { status: 400 }
      );
    }
    console.error("Rental maintenance PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی تعمیر" },
      { status: 500 }
    );
  }
}
