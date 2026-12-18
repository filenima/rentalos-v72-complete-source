import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const VALID_STATUS = ["PENDING", "SIGNED", "SETTLED", "DISPUTED"];

// PATCH /api/rental/contracts/[id] — امضا / تسویه / بازگشت ودیعه / تغییر وضعیت
// action: SIGN | RETURN_DEPOSIT | SET_STATUS
export async function PATCH(req: NextRequest, routeCtx: RouteContext) {
  try {
    const { id } = await routeCtx.params;
    const body = await req.json().catch(() => ({}));
    const {
      action,
      customerSignature,
      signedByName,
      status,
      terms,
      depositReturned,
    } = body as {
      action?: string;
      customerSignature?: string;
      signedByName?: string;
      status?: string;
      terms?: string;
      depositReturned?: boolean;
    };

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const contract = await db.rentalContract.findFirst({
      where: { id, tenantId },
    });
    if (!contract) {
      return NextResponse.json(
        { success: false, error: "قرارداد یافت نشد" },
        { status: 404 }
      );
    }

    /* ─── امضای دیجیتال مشتری ─── */
    if (action === "SIGN") {
      // FIX(HUNTER-3): امضا باید dataURL تصویر باشد — قبلاً هر رشتهٔ «data:» پذیرفته می‌شد
      if (
        !customerSignature ||
        !String(customerSignature).startsWith("data:image/")
      ) {
        return NextResponse.json(
          { success: false, error: "امضای معتبر الزامی است" },
          { status: 400 }
        );
      }
      if (!signedByName || !String(signedByName).trim()) {
        return NextResponse.json(
          { success: false, error: "نام امضاکننده الزامی است" },
          { status: 400 }
        );
      }
      if (contract.status === "SETTLED") {
        return NextResponse.json(
          { success: false, error: "قرارداد تسویه‌شده قابل امضا نیست" },
          { status: 400 }
        );
      }
      const updated = await db.rentalContract.update({
        where: { id },
        data: {
          customerSignature: String(customerSignature),
          signedByName: String(signedByName).trim(),
          signedAt: new Date(),
          status: "SIGNED",
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "قرارداد امضا شد",
      });
    }

    /* ─── بازگشت ودیعه ─── */
    if (action === "RETURN_DEPOSIT") {
      if (contract.depositReturned) {
        return NextResponse.json(
          { success: false, error: "ودیعه این قرارداد قبلاً برگردانده شده است" },
          { status: 400 }
        );
      }
      const updated = await db.rentalContract.update({
        where: { id },
        data: {
          depositReturned: true,
          depositReturnDate: new Date(),
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "بازگشت ودیعه ثبت شد",
      });
    }

    /* ─── تغییر وضعیت دستی ─── */
    if (action === "SET_STATUS") {
      if (!status || !VALID_STATUS.includes(status)) {
        return NextResponse.json(
          { success: false, error: "وضعیت قرارداد نامعتبر است" },
          { status: 400 }
        );
      }
      const updated = await db.rentalContract.update({
        where: { id },
        data: { status },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "وضعیت قرارداد به‌روزرسانی شد",
      });
    }

    /* ─── ویرایش مستقیم فیلدها ─── */
    if (!action) {
      const updated = await db.rentalContract.update({
        where: { id },
        data: {
          ...(terms !== undefined ? { terms: terms?.trim() || null } : {}),
          ...(status !== undefined && VALID_STATUS.includes(status)
            ? { status }
            : {}),
          ...(depositReturned !== undefined
            ? {
                depositReturned: Boolean(depositReturned),
                ...(depositReturned && !contract.depositReturned
                  ? { depositReturnDate: new Date() }
                  : {}),
              }
            : {}),
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "قرارداد به‌روزرسانی شد",
      });
    }

    return NextResponse.json(
      { success: false, error: "اکشن نامعتبر است" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Rental contract PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی قرارداد" },
      { status: 500 }
    );
  }
}
