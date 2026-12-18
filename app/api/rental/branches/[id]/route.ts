import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/rental/branches/[id] — ویرایش شعبه
export async function PATCH(req: NextRequest, routeCtx: RouteContext) {
  try {
    const { id } = await routeCtx.params;
    const body = await req.json().catch(() => ({}));
    const { name, code, address, phone, managerName, city, isActive } = body as {
      name?: string;
      code?: string;
      address?: string;
      phone?: string;
      managerName?: string;
      city?: string;
      isActive?: boolean;
    };

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const existing = await db.rentalBranch.findFirst({
      where: { id, tenantId },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "شعبه یافت نشد" },
        { status: 404 }
      );
    }

    if (name !== undefined && !String(name).trim()) {
      return NextResponse.json(
        { success: false, error: "نام شعبه نمی‌تواند خالی باشد" },
        { status: 400 }
      );
    }

    if (code && code.trim() && code.trim() !== existing.code) {
      const dup = await db.rentalBranch.findFirst({
        where: { tenantId, code: code.trim(), NOT: { id } },
        select: { id: true },
      });
      if (dup) {
        return NextResponse.json(
          { success: false, error: "این کد شعبه قبلاً ثبت شده است" },
          { status: 400 }
        );
      }
    }

    const updated = await db.rentalBranch.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(code !== undefined ? { code: code?.trim() || null } : {}),
        ...(address !== undefined ? { address: address?.trim() || null } : {}),
        ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
        ...(managerName !== undefined
          ? { managerName: managerName?.trim() || null }
          : {}),
        ...(city !== undefined ? { city: city?.trim() || null } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "شعبه با موفقیت به‌روزرسانی شد",
    });
  } catch (error) {
    console.error("Rental branch PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی شعبه" },
      { status: 500 }
    );
  }
}

// DELETE /api/rental/branches/[id] — حذف شعبه (فقط بدون تجهیز)
export async function DELETE(req: NextRequest, routeCtx: RouteContext) {
  try {
    const { id } = await routeCtx.params;

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const existing = await db.rentalBranch.findFirst({
      where: { id, tenantId },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "شعبه یافت نشد" },
        { status: 404 }
      );
    }

    const equipmentCount = await db.equipment.count({
      where: { tenantId, branchId: id, deletedAt: null },
    });
    if (equipmentCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `این شعبه دارای ${equipmentCount} تجهیز است — ابتدا تجهیزات را منتقل کنید`,
        },
        { status: 400 }
      );
    }

    await db.rentalBranch.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      data: { id },
      message: "شعبه با موفقیت حذف شد",
    });
  } catch (error) {
    console.error("Rental branch DELETE error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در حذف شعبه" },
      { status: 500 }
    );
  }
}
