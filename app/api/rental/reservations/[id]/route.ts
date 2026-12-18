import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";
import { parseFlexibleDate } from "@/lib/persian";
import { validateRentalMoney } from "@/lib/rental-money";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const DAY_MS = 86_400_000;

/** شروع روز (حذف ساعت) */
function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// GET /api/rental/reservations/[id] — جزئیات رزرو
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

    const reservation = await db.reservation.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        equipment: {
          select: {
            id: true,
            code: true,
            name: true,
            category: true,
            status: true,
            dailyRate: true,
            depositAmount: true,
          },
        },
      },
    });
    if (!reservation) {
      return NextResponse.json(
        { success: false, error: "رزرو یافت نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: reservation });
  } catch (error) {
    console.error("Rental reservation GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت رزرو" },
      { status: 500 }
    );
  }
}

// PATCH /api/rental/reservations/[id] — گذار وضعیت + همگام‌سازی تجهیز + دیرکرد
// action: CONFIRM | START | RETURN | CANCEL | MARK_OVERDUE | UPDATE
export async function PATCH(req: NextRequest, routeCtx: RouteContext) {
  try {
    const { id } = await routeCtx.params;
    const body = await req.json().catch(() => ({}));
    const {
      action,
      returnDate,
      damageFee,
      paidAmount,
      notes,
      customerName,
      customerPhone,
      startDate,
      endDate,
      discount,
    } = body as {
      action?: string;
      returnDate?: string;
      damageFee?: number;
      paidAmount?: number;
      notes?: string;
      customerName?: string;
      customerPhone?: string;
      startDate?: string;
      endDate?: string;
      discount?: number;
    };

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const reservation = await db.reservation.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { equipment: { select: { id: true, code: true, name: true } } },
    });
    if (!reservation) {
      return NextResponse.json(
        { success: false, error: "رزرو یافت نشد" },
        { status: 404 }
      );
    }

    const equipmentId = reservation.equipmentId;

    /* ─── ویرایش عمومی ─── */
    if (action === "UPDATE") {
      if (!["DRAFT", "CONFIRMED"].includes(reservation.status)) {
        return NextResponse.json(
          { success: false, error: "فقط رزرو پیش‌نویس/تأییدشده قابل ویرایش است" },
          { status: 400 }
        );
      }
      // FIX(HUNTER-5): پارسر امن مشترک (ارقام فارسی/اسلش/سال شمسی/رد ماه ۱۳)
      const newStart = startDate ? parseFlexibleDate(startDate) : undefined;
      const newEnd = endDate ? parseFlexibleDate(endDate) : undefined;
      if (
        (startDate && !newStart) ||
        (endDate && !newEnd)
      ) {
        return NextResponse.json(
          { success: false, error: "تاریخ نامعتبر است" },
          { status: 400 }
        );
      }
      const s = newStart ?? reservation.startDate;
      const e = newEnd ?? reservation.endDate;
      if (e.getTime() < s.getTime()) {
        return NextResponse.json(
          {
            success: false,
            error: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد",
          },
          { status: 400 }
        );
      }
      // بررسی تداخل با رزروهای دیگر (به‌جز خودش)
      if (newStart || newEnd) {
        // FIX(v54-bug): همان قاعدهٔ POST — مرزهای inclusive + فقط وضعیت‌های اشغال‌کننده
        // (قبلاً exclusive بود و جابه‌جایی تاریخ به روزِ شروع/پایان رزرو دیگر بی‌صدا مجاز می‌شد)
        const overlapping = await db.reservation.findFirst({
          where: {
            equipmentId,
            tenantId,
            deletedAt: null,
            id: { not: id },
            status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
            startDate: { lte: e },
            endDate: { gte: s },
          },
          select: { id: true },
        });
        if (overlapping) {
          return NextResponse.json(
            {
              success: false,
              error: "این تجهیز در بازه انتخابی رزرو شده است",
            },
            { status: 409 }
          );
        }
      }
      const days = Math.max(1, Math.round((e.getTime() - s.getTime()) / DAY_MS) + 1);
      const subtotal = reservation.dailyRate * days;
      const discountRial =
        discount !== undefined
          ? Math.max(0, Math.trunc(Number(discount) || 0))
          : reservation.discount;
      // FIX(BH-2): گارد سرریز Int32 — قبل از هر update بازمحاسبه‌شده (الگوی POST)
      const totalCalc =
        Math.max(0, subtotal - discountRial + reservation.lateFee + reservation.damageFee);
      const moneyErr = validateRentalMoney({
        "جمع رزرو": subtotal,
        "مبلغ نهایی": totalCalc,
        "تخفیف": discountRial,
      });
      if (moneyErr) {
        return NextResponse.json({ success: false, error: moneyErr }, { status: 400 });
      }
      const updated = await db.reservation.update({
        where: { id },
        data: {
          ...(customerName !== undefined
            ? { customerName: String(customerName).trim() }
            : {}),
          ...(customerPhone !== undefined
            ? { customerPhone: customerPhone?.trim() || null }
            : {}),
          ...(newStart ? { startDate: newStart } : {}),
          ...(newEnd ? { endDate: newEnd } : {}),
          days,
          subtotal,
          discount: discountRial,
          totalAmount: totalCalc,
          ...(notes !== undefined ? { notes: notes?.trim() || null } : {}),
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "رزرو به‌روزرسانی شد",
      });
    }

    /* ─── CONFIRM: پیش‌نویس → تأییدشده ─── */
    if (action === "CONFIRM") {
      if (reservation.status !== "DRAFT") {
        return NextResponse.json(
          { success: false, error: "فقط رزرو پیش‌نویس قابل تأیید است" },
          { status: 400 }
        );
      }
      // FIX(HUNTER-3): چون DRAFT دیگر بازه را قفل نمی‌کند، هنگام تأیید باید تداخل با
      // رزروهای اشغال‌کنندهٔ دیگر دوباره بررسی شود (وگرنه دو پیش‌نویس هم‌پوشان هر دو قابل تأیید می‌شدند)
      // FIX(v54-bug): مرزها inclusive شدند ((startDate <= endDate AND endDate >= startDate)
      // — هم‌راستا با POST و شمارش روزهای اجاره که هر دو روز مرزی را اشغال می‌کند)
      const conflict = await db.reservation.findFirst({
        where: {
          equipmentId,
          tenantId,
          deletedAt: null,
          id: { not: id },
          status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
          startDate: { lte: reservation.endDate },
          endDate: { gte: reservation.startDate },
        },
        select: { id: true, code: true },
      });
      if (conflict) {
        return NextResponse.json(
          {
            success: false,
            error: "این تجهیز در بازهٔ این رزرو اشغال است",
            conflict: conflict.code,
          },
          { status: 409 }
        );
      }
      const updated = await db.reservation.update({
        where: { id },
        data: { status: "CONFIRMED" },
      });
      if (reservation.status === "DRAFT") {
        // FIX(HUNTER-9): فیلتر tenantId روی خواندن تجهیز — findUnique فقط با id
        // الگوی پرریسک IDOR است؛ حتی‌که equipmentId از رزرو tenant-دار می‌آید،
        // برای دفاع‌درعمق فیلتر می‌شود.
        const eq = await db.equipment.findFirst({
          where: { id: equipmentId, tenantId },
          select: { status: true },
        });
        if (eq?.status === "AVAILABLE") {
          await db.equipment.update({
            where: { id: equipmentId },
            data: { status: "RESERVED" },
          });
        }
      }
      return NextResponse.json({
        success: true,
        data: updated,
        message: "رزرو تأیید شد",
      });
    }

    /* ─── START: تأییدشده → در حال اجاره ─── */
    if (action === "START") {
      if (!["CONFIRMED", "DRAFT"].includes(reservation.status)) {
        return NextResponse.json(
          { success: false, error: "فقط رزرو تأییدشده قابل شروع است" },
          { status: 400 }
        );
      }
      // FIX(HUNTER-3): شروع مستقیم از DRAFT هم باید تداخل را کنترل کند (چون DRAFT دیگر قفل نمی‌کند)
      // FIX(v54-bug): مرزها inclusive شدند — هم‌راستا با POST (توضیح کامل در route.ts)
      const conflict = await db.reservation.findFirst({
        where: {
          equipmentId,
          tenantId,
          deletedAt: null,
          id: { not: id },
          status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
          startDate: { lte: reservation.endDate },
          endDate: { gte: reservation.startDate },
        },
        select: { id: true, code: true },
      });
      if (conflict) {
        return NextResponse.json(
          {
            success: false,
            error: "این تجهیز در بازهٔ این رزرو اشغال است",
            conflict: conflict.code,
          },
          { status: 409 }
        );
      }
      const updated = await db.reservation.update({
        where: { id },
        data: { status: "ACTIVE" },
      });
      // FIX(BH-2): START وضعیت تجهیز را بی‌بررسی بازنویسی نمی‌کند — اگر بین‌راه
      // MAINTENANCE/DAMAGED/RETIRED شده، اجاره نباید آغاز شود (الگوی RETURN).
      const eqForStart = await db.equipment.findFirst({
        where: { id: equipmentId, tenantId },
        select: { status: true },
      });
      if (
        eqForStart &&
        ["MAINTENANCE", "DAMAGED", "RETIRED"].includes(eqForStart.status)
      ) {
        // برگرداندن رزرو به CONFIRMED — تجهیز آماده نیست
        await db.reservation.update({
          where: { id },
          data: { status: "CONFIRMED" },
        });
        return NextResponse.json(
          {
            success: false,
            error: `تجهیز در وضعیت «${
              eqForStart.status === "MAINTENANCE"
                ? "تعمیرات"
                : eqForStart.status === "DAMAGED"
                  ? "آسیب‌دیده"
                  : "از رده خارج"
            }» است و قابل تحویل نیست — ابتدا وضعیت تجهیز را در بخش تعمیرات اصلاح کنید`,
          },
          { status: 409 }
        );
      }
      await db.equipment.update({
        where: { id: equipmentId },
        data: { status: "RENTED" },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "اجاره آغاز شد",
      });
    }

    /* ─── MARK_OVERDUE: فعال → سررسید گذشته (کرون/دستی) ─── */
    if (action === "MARK_OVERDUE") {
      if (reservation.status !== "ACTIVE") {
        return NextResponse.json(
          { success: false, error: "فقط اجاره فعال قابل علامت‌گذاری دیرکرد است" },
          { status: 400 }
        );
      }
      const updated = await db.reservation.update({
        where: { id },
        data: { status: "OVERDUE" },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: "به‌عنوان سررسید گذشته علامت‌گذاری شد",
      });
    }

    /* ─── RETURN: بازگشت + دیرکرد + شمارنده‌های تجهیز ─── */
    if (action === "RETURN") {
      if (!["ACTIVE", "OVERDUE"].includes(reservation.status)) {
        return NextResponse.json(
          { success: false, error: "فقط اجاره فعال/معوق قابل بازگشت است" },
          { status: 400 }
        );
      }
      const actualReturn = returnDate
        ? parseFlexibleDate(returnDate)
        : new Date();
      if (!actualReturn) {
        return NextResponse.json(
          {
            success: false,
            error: "تاریخ بازگشت نامعتبر است — قالب صحیح: 2026-05-11 یا ۱۴۰۵/۰۸/۱۵",
          },
          { status: 400 }
        );
      }

      // محاسبه دیرکرد: هر روز تأخیر × نرخ روزانه × ۱٫۵
      const plannedEnd = startOfDay(reservation.endDate);
      const returnDay = startOfDay(actualReturn);
      const daysLate = Math.max(
        0,
        Math.round((returnDay.getTime() - plannedEnd.getTime()) / DAY_MS)
      );
      const lateFee = Math.trunc(daysLate * reservation.dailyRate * 1.5);
      const damageFeeRial =
        damageFee !== undefined
          ? Math.max(0, Math.trunc(Number(damageFee) || 0))
          : reservation.damageFee;
      const paidRial =
        paidAmount !== undefined
          ? Math.max(0, Math.trunc(Number(paidAmount) || 0))
          : reservation.paidAmount;

      const totalAmount =
        Math.max(0, reservation.subtotal - reservation.discount) +
        lateFee +
        damageFeeRial;

      // FIX(BH-2): گارد سرریز Int32 روی همهٔ مبالغ بازگشت
      const moneyErr = validateRentalMoney({
        "دیرکرد": lateFee,
        "خسارت": damageFeeRial,
        "پرداختی": paidRial,
        "مبلغ نهایی": totalAmount,
      });
      if (moneyErr) {
        return NextResponse.json({ success: false, error: moneyErr }, { status: 400 });
      }

      const updated = await db.reservation.update({
        where: { id },
        data: {
          status: "RETURNED",
          actualReturnDate: actualReturn,
          lateFee,
          damageFee: damageFeeRial,
          totalAmount,
          paidAmount: paidRial,
        },
      });

      // همگام‌سازی تجهیز + شمارنده‌های denormalized
      const stillBusy = await db.reservation.findFirst({
        where: {
          equipmentId,
          tenantId,
          deletedAt: null,
          id: { not: id },
          status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
        },
        select: { id: true },
      });
      // FIX(HUNTER-9): فیلتر tenantId روی خواندن تجهیز (دفاع‌درعمق — الگوی findUnique با id تنها)
      const eqNow = await db.equipment.findFirst({
        where: { id: equipmentId, tenantId },
        select: { status: true },
      });
      // FIX(HUNTER-3): اگر تجهیز هنگام بازگشت آسیب‌دیده/در تعمیرات علامت خورده،
      // وضعیتش نباید با AVAILABLE/RESERVED بازنویسی شود (تجهیز خراب اجاره داده می‌شد)
      const nextEqStatus =
        eqNow && ["DAMAGED", "MAINTENANCE"].includes(eqNow.status)
          ? null
          : stillBusy
            ? "RESERVED"
            : "AVAILABLE";
      await db.equipment.update({
        where: { id: equipmentId },
        data: {
          ...(nextEqStatus ? { status: nextEqStatus } : {}),
          totalRentals: { increment: 1 },
          totalRevenue: { increment: totalAmount },
        },
      });

      return NextResponse.json({
        success: true,
        data: updated,
        daysLate,
        lateFee,
        message:
          daysLate > 0
            ? `بازگشت ثبت شد — ${daysLate} روز دیرکرد`
            : "بازگشت ثبت شد",
      });
    }

    /* ─── CANCEL: لغو رزرو ─── */
    if (action === "CANCEL") {
      if (["RETURNED", "CANCELLED"].includes(reservation.status)) {
        return NextResponse.json(
          { success: false, error: "این رزرو قابل لغو نیست" },
          { status: 400 }
        );
      }
      const updated = await db.reservation.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      // FIX: همگام‌سازی وضعیت تجهیز پس از لغو — قبلاً فقط رزروهای غیرفعال بررسی می‌شدند
      // و لغوی اجارهٔ ACTIVE/OVERDUE تجهیز را برای همیشه در RENTED گیر می‌انداخت.
      const otherBusy = await db.reservation.findFirst({
        where: {
          equipmentId,
          tenantId,
          deletedAt: null,
          id: { not: id },
          status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
        },
        select: { id: true, status: true },
      });
      // FIX(HUNTER-9): فیلتر tenantId روی خواندن تجهیز (دفاع‌درعمق — الگوی findUnique با id تنها)
      const eq = await db.equipment.findFirst({
        where: { id: equipmentId, tenantId },
        select: { status: true },
      });
      if (eq && (eq.status === "RESERVED" || eq.status === "RENTED")) {
        const nextStatus = !otherBusy
          ? "AVAILABLE"
          : otherBusy.status === "ACTIVE" || otherBusy.status === "OVERDUE"
            ? "RENTED"
            : "RESERVED";
        await db.equipment.update({
          where: { id: equipmentId },
          data: { status: nextStatus },
        });
      }
      return NextResponse.json({
        success: true,
        data: updated,
        message: "رزرو لغو شد",
      });
    }

    return NextResponse.json(
      { success: false, error: "اکشن نامعتبر است" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Rental reservation PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در به‌روزرسانی رزرو" },
      { status: 500 }
    );
  }
}
