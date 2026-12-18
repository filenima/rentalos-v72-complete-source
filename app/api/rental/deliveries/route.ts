import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/rental/deliveries — لیست تحویل/بازگشت (+ فیلتر type و reservationId)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const reservationId = searchParams.get("reservationId");

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const deliveries = await db.deliveryRecord.findMany({
      where: {
        tenantId,
        ...(type && ["DELIVERY", "RETURN"].includes(type) ? { type } : {}),
        ...(reservationId ? { reservationId } : {}),
      },
      include: {
        reservation: {
          select: {
            id: true,
            code: true,
            customerName: true,
            customerPhone: true,
            status: true,
            startDate: true,
            endDate: true,
            equipment: {
              select: { id: true, code: true, name: true, category: true },
            },
          },
        },
        equipment: {
          select: { id: true, code: true, name: true, category: true },
        },
      },
      orderBy: { recordedAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ success: true, data: deliveries });
  } catch (error) {
    console.error("Rental deliveries GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت سوابق تحویل" },
      { status: 500 }
    );
  }
}

// POST /api/rental/deliveries — ثبت تحویل یا بازگشت
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      reservationId,
      type,
      conditionNotes,
      damageReported,
      damageNotes,
      operatorName,
      odometerOrHours,
      photos,
    } = body as {
      reservationId?: string;
      type?: string;
      conditionNotes?: string;
      damageReported?: boolean;
      damageNotes?: string;
      operatorName?: string;
      odometerOrHours?: string;
      photos?: string[];
    };

    if (!reservationId) {
      return NextResponse.json(
        { success: false, error: "انتخاب رزرو الزامی است" },
        { status: 400 }
      );
    }
    if (!type || !["DELIVERY", "RETURN"].includes(type)) {
      return NextResponse.json(
        { success: false, error: "نوع سند (تحویل/بازگشت) الزامی است" },
        { status: 400 }
      );
    }

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const reservation = await db.reservation.findFirst({
      where: { id: reservationId, tenantId, deletedAt: null },
      include: { equipment: { select: { id: true, condition: true } } },
    });
    if (!reservation) {
      return NextResponse.json(
        { success: false, error: "رزرو یافت نشد" },
        { status: 404 }
      );
    }

    // قواعد وضعیت: DELIVERY فقط برای ACTIVE؛ RETURN برای ACTIVE/OVERDUE
    if (type === "DELIVERY" && !["ACTIVE"].includes(reservation.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "تحویل فقط برای رزرو در حال اجاره قابل ثبت است",
        },
        { status: 400 }
      );
    }
    if (type === "RETURN" && !["ACTIVE", "OVERDUE"].includes(reservation.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "بازگشت فقط برای رزرو فعال/معوق قابل ثبت است",
        },
        { status: 400 }
      );
    }

    // FIX(HUNTER-3): تضمین ترتیب جریان سند — RETURN بدون سند DELIVERY قبلی رد می‌شود
    // و DELIVERY تکراری برای همان رزرو نیز پذیرفته نیست.
    const priorDelivery = await db.deliveryRecord.findFirst({
      where: { reservationId, tenantId, type: "DELIVERY" },
      select: { id: true },
    });
    if (type === "RETURN" && !priorDelivery) {
      return NextResponse.json(
        {
          success: false,
          error: "ابتدا سند تحویل (DELIVERY) را ثبت کنید — بازگشت قبل از تحویل ممکن نیست",
        },
        { status: 400 }
      );
    }
    if (type === "DELIVERY" && priorDelivery) {
      return NextResponse.json(
        {
          success: false,
          error: "برای این رزرو قبلاً سند تحویل ثبت شده است",
        },
        { status: 400 }
      );
    }

    // عکس‌ها به‌صورت JSON
    const photoList = Array.isArray(photos)
      ? photos.map((p) => String(p).trim()).filter(Boolean)
      : [];

    // شرط قبل/بعد — DELIVERY ثبت «قبل»، RETURN ثبت «بعد»
    const isDelivery = type === "DELIVERY";

    const record = await db.deliveryRecord.create({
      data: {
        tenantId,
        reservationId,
        equipmentId: reservation.equipmentId,
        type,
        conditionBefore: isDelivery
          ? conditionNotes?.trim() || reservation.equipment.condition || null
          : null,
        conditionAfter: isDelivery ? null : conditionNotes?.trim() || null,
        damageReported: Boolean(damageReported),
        damageNotes: damageReported
          ? damageNotes?.trim() || "خسارت گزارش‌شده"
          : null,
        operatorName: operatorName?.trim() || null,
        odometerOrHours: odometerOrHours?.trim() || null,
        photos: photoList.length > 0 ? JSON.stringify(photoList) : null,
        recordedAt: new Date(),
      },
      include: {
        reservation: {
          select: {
            id: true,
            code: true,
            customerName: true,
            customerPhone: true,
            status: true,
            startDate: true,
            endDate: true,
            equipment: {
              select: { id: true, code: true, name: true, category: true },
            },
          },
        },
        equipment: {
          select: { id: true, code: true, name: true, category: true },
        },
      },
    });

    // خسارت اعلام‌شده در بازگشت → تجهیز آسیب‌دیده
    if (type === "RETURN" && damageReported) {
      await db.equipment.update({
        where: { id: reservation.equipmentId },
        data: { status: "DAMAGED" },
      });
    }

    return NextResponse.json({
      success: true,
      data: record,
      message: isDelivery ? "سند تحویل ثبت شد" : "سند بازگشت ثبت شد",
    });
  } catch (error) {
    console.error("Rental deliveries POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت سند تحویل" },
      { status: 500 }
    );
  }
}
