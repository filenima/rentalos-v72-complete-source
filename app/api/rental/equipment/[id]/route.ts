import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";
import { parseFlexibleDate } from "@/lib/persian";
// FIX(W1-a): سقف مبالغ ریالی — جلوگیری از نوشتن مقادیر بزرگ‌تر از Int (خطای P2023)
import { validateRentalMoney } from "@/lib/rental-money";
// FIX(P0-v49): اعتبارسنجی آدرس تصویر — جلوگیری از تزریق URL در <img>
import { sanitizeImageUrl } from "@/lib/image-url";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const VALID_STATUS = [
  "AVAILABLE",
  "RENTED",
  "RESERVED",
  "MAINTENANCE",
  "DAMAGED",
  "RETIRED",
];
const VALID_CONDITION = ["NEW", "GOOD", "FAIR", "POOR"];

// FIX(HUNTER-5): پارسر محلی حذف شد — parseFlexibleDate مشترک استفاده می‌شود
// (ارقام فارسی، اسلش، سال شمسی ۱۳۰۰–۱۴۹۹، رد ماه ۱۳/روز ۳۲/سال ۱۵۰۰)

// GET /api/rental/equipment/[id] — جزئیات یک تجهیز
export async function GET(req: NextRequest, routeCtx: RouteContext) {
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

    const equipment = await db.equipment.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    });
    if (!equipment) {
      return NextResponse.json(
        { success: false, error: "تجهیز یافت نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: equipment });
  } catch (error) {
    console.error("Rental equipment GET by id error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت تجهیز" },
      { status: 500 }
    );
  }
}

// PATCH /api/rental/equipment/[id] — ویرایش تجهیز (شامل انتقال بین شعب)
export async function PATCH(req: NextRequest, routeCtx: RouteContext) {
  try {
    const { id } = await routeCtx.params;
    const body = await req.json().catch(() => ({}));
    const {
      name,
      category,
      serialNumber,
      brand,
      model,
      description,
      purchasePrice,
      purchaseDate,
      dailyRate,
      weeklyRate,
      monthlyRate,
      depositAmount,
      branchId,
      imageUrl,
      condition,
      status,
      nextServiceAt,
    } = body as {
      name?: string;
      category?: string;
      serialNumber?: string;
      brand?: string;
      model?: string;
      description?: string;
      purchasePrice?: number;
      purchaseDate?: string;
      dailyRate?: number;
      weeklyRate?: number;
      monthlyRate?: number;
      depositAmount?: number;
      branchId?: string | null;
      imageUrl?: string;
      condition?: string;
      status?: string;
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

    const existing = await db.equipment.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "تجهیز یافت نشد" },
        { status: 404 }
      );
    }

    if (status !== undefined && !VALID_STATUS.includes(status)) {
      return NextResponse.json(
        { success: false, error: "وضعیت تجهیز نامعتبر است" },
        { status: 400 }
      );
    }
    // FIX(BUGHUNT-P3#9): گذاشتن تجهیزِ در اجاره در وضعیت AVAILABLE/RETIRED
    // از طریق PATCH، هماهنگی رزرو↔تجهیز را می‌شکند (دوبل‌رزرو از ویترین).
    // مانند گارد DELETE: اگر رزرو فعالی وجود دارد، تغییر به این وضعیت‌ها ممنوع.
    if (
      status !== undefined &&
      (status === "AVAILABLE" || status === "RETIRED") &&
      existing.status !== status
    ) {
      const activeReservation = await db.reservation.findFirst({
        where: {
          equipmentId: id,
          tenantId,
          status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
        },
        select: { id: true },
      });
      if (activeReservation) {
        return NextResponse.json(
          {
            success: false,
            error: "این تجهیز رزرو/اجارهٔ فعال دارد — ابتدا رزرو را تسویه/ببندید، سپس وضعیت را تغییر دهید",
          },
          { status: 409 }
        );
      }
    }
    if (condition !== undefined && !VALID_CONDITION.includes(condition)) {
      return NextResponse.json(
        { success: false, error: "وضعیت ظاهری نامعتبر است" },
        { status: 400 }
      );
    }
    if (name !== undefined && !String(name).trim()) {
      return NextResponse.json(
        { success: false, error: "نام تجهیز نمی‌تواند خالی باشد" },
        { status: 400 }
      );
    }
    // FIX(W1-a): سقف Int ریال در ویرایش — همان نگهبان POST
    const moneyErr = validateRentalMoney({
      "قیمت خرید": purchasePrice,
      "نرخ اجاره روزانه": dailyRate,
      "نرخ اجاره هفتگی": weeklyRate,
      "نرخ اجاره ماهانه": monthlyRate,
      "ودیعه": depositAmount,
    });
    if (moneyErr) {
      return NextResponse.json(
        { success: false, error: moneyErr },
        { status: 400 }
      );
    }

    // اعتبارسنجی شعبه هدف (انتقال تجهیز)
    if (branchId) {
      const branch = await db.rentalBranch.findFirst({
        where: { id: branchId, tenantId },
        select: { id: true },
      });
      if (!branch) {
        return NextResponse.json(
          { success: false, error: "شعبه هدف یافت نشد" },
          { status: 400 }
        );
      }
    }

    const purchaseDateParsed =
      purchaseDate !== undefined
        ? purchaseDate
          ? parseFlexibleDate(purchaseDate)
          : null
        : undefined;
    const nextServiceParsed =
      nextServiceAt !== undefined
        ? nextServiceAt
          ? parseFlexibleDate(nextServiceAt)
          : null
        : undefined;

    const updated = await db.equipment.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(category !== undefined ? { category: String(category).trim() } : {}),
        ...(serialNumber !== undefined
          ? { serialNumber: serialNumber?.trim() || null }
          : {}),
        ...(brand !== undefined ? { brand: brand?.trim() || null } : {}),
        ...(model !== undefined ? { model: model?.trim() || null } : {}),
        ...(description !== undefined
          ? { description: description?.trim() || null }
          : {}),
        ...(purchasePrice !== undefined
          ? { purchasePrice: Math.max(0, Math.trunc(Number(purchasePrice) || 0)) }
          : {}),
        ...(purchaseDateParsed !== undefined
          ? { purchaseDate: purchaseDateParsed }
          : {}),
        ...(dailyRate !== undefined
          ? { dailyRate: Math.max(0, Math.trunc(Number(dailyRate) || 0)) }
          : {}),
        ...(weeklyRate !== undefined
          ? {
              weeklyRate:
                weeklyRate != null
                  ? Math.max(0, Math.trunc(Number(weeklyRate)))
                  : null,
            }
          : {}),
        ...(monthlyRate !== undefined
          ? {
              monthlyRate:
                monthlyRate != null
                  ? Math.max(0, Math.trunc(Number(monthlyRate)))
                  : null,
            }
          : {}),
        ...(depositAmount !== undefined
          ? {
              depositAmount: Math.max(
                0,
                Math.trunc(Number(depositAmount) || 0)
              ),
            }
          : {}),
        ...(branchId !== undefined
          ? { branchId: branchId || null, currentBranchId: branchId || null }
          : {}),
        ...(imageUrl !== undefined ? { imageUrl: sanitizeImageUrl(imageUrl) } : {}),
        ...(condition !== undefined ? { condition } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(nextServiceParsed !== undefined
          ? { nextServiceAt: nextServiceParsed }
          : {}),
      },
      include: { branch: { select: { id: true, name: true, code: true } } },
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "تجهیز با موفقیت به‌روزرسانی شد",
    });
  } catch (error) {
    console.error("Rental equipment PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی تجهیز" },
      { status: 500 }
    );
  }
}

// DELETE /api/rental/equipment/[id] — حذف نرم تجهیز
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

    const existing = await db.equipment.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "تجهیز یافت نشد" },
        { status: 404 }
      );
    }

    // اگر در اجاره فعال است، حذف ممنوع
    const activeRental = await db.reservation.findFirst({
      where: {
        equipmentId: id,
        tenantId,
        deletedAt: null,
        status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
      },
      select: { id: true, code: true },
    });
    if (activeRental) {
      return NextResponse.json(
        {
          success: false,
          error: "این تجهیز در رزرو/اجاره فعال است و قابل حذف نیست",
        },
        { status: 400 }
      );
    }

    await db.equipment.update({
      where: { id },
      data: { deletedAt: new Date(), status: "RETIRED" },
    });

    return NextResponse.json({
      success: true,
      data: { id },
      message: "تجهیز با موفقیت حذف شد (از رده خارج)",
    });
  } catch (error) {
    console.error("Rental equipment DELETE error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در حذف تجهیز" },
      { status: 500 }
    );
  }
}
