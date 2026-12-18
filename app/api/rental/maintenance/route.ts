import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validateRentalMoney } from "@/lib/rental-money";
import { getAuthContext } from "@/lib/auth";
import { parseFlexibleDate } from "@/lib/persian";

export const runtime = "nodejs";

const VALID_STATUS = ["SCHEDULED", "IN_PROGRESS", "DONE", "CANCELLED"];
const VALID_TYPE = ["REPAIR", "SERVICE", "INSPECTION", "DAMAGE_FIX"];

// GET /api/rental/maintenance — لیست تعمیرات + فیلتر وضعیت
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const equipmentId = searchParams.get("equipmentId");

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const records = await db.maintenanceRecord.findMany({
      where: {
        tenantId,
        ...(status && VALID_STATUS.includes(status) ? { status } : {}),
        ...(equipmentId ? { equipmentId } : {}),
      },
      include: {
        equipment: {
          select: {
            id: true,
            code: true,
            name: true,
            category: true,
            status: true,
            nextServiceAt: true,
            lastServiceAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    console.error("Rental maintenance GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت سوابق تعمیرات" },
      { status: 500 }
    );
  }
}

// POST /api/rental/maintenance — ثبت تعمیر/سرویس جدید
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      equipmentId,
      type,
      title,
      description,
      cost,
      vendorName,
      startDate,
      endDate,
      downtimeHours,
      nextServiceAt,
    } = body as {
      equipmentId?: string;
      type?: string;
      title?: string;
      description?: string;
      cost?: number;
      vendorName?: string;
      startDate?: string;
      endDate?: string;
      downtimeHours?: number;
      nextServiceAt?: string;
    };

    if (!equipmentId) {
      return NextResponse.json(
        { success: false, error: "انتخاب تجهیز الزامی است" },
        { status: 400 }
      );
    }
    if (!title || !String(title).trim()) {
      return NextResponse.json(
        { success: false, error: "عنوان تعمیر الزامی است" },
        { status: 400 }
      );
    }
    if (!startDate) {
      return NextResponse.json(
        { success: false, error: "تاریخ شروع الزامی است" },
        { status: 400 }
      );
    }
    if (type && !VALID_TYPE.includes(type)) {
      return NextResponse.json(
        { success: false, error: "نوع تعمیر نامعتبر است" },
        { status: 400 }
      );
    }

    // FIX(HUNTER-5): پارسر امن مشترک (ارقام فارسی «۱۴۰۵/۰۸/۱۵»، اسلش، سال
    // شمسی ۱۳۰۰–۱۴۹۹، رد ماه ۱۳/روز ۳۲/سال ۱۵۰۰ با پیام فارسی)
    const start = parseFlexibleDate(startDate);
    if (!start) {
      return NextResponse.json(
        {
          success: false,
          error: "تاریخ شروع نامعتبر است — قالب صحیح: 2026-05-11 یا ۱۴۰۵/۰۸/۱۵",
        },
        { status: 400 }
      );
    }
    const end = endDate ? parseFlexibleDate(endDate) : null;
    if (endDate && !end) {
      return NextResponse.json(
        {
          success: false,
          error: "تاریخ پایان نامعتبر است — قالب صحیح: 2026-05-11 یا ۱۴۰۵/۰۸/۱۵",
        },
        { status: 400 }
      );
    }
    // FIX: تاریخ پایان قبل از شروع پذیرفته می‌شد — رکورد نامعتبر ساخته می‌شد
    if (end && end.getTime() < start.getTime()) {
      return NextResponse.json(
        {
          success: false,
          error: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد",
        },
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

    const equipment = await db.equipment.findFirst({
      where: { id: equipmentId, tenantId, deletedAt: null },
    });
    if (!equipment) {
      return NextResponse.json(
        { success: false, error: "تجهیز یافت نشد" },
        { status: 404 }
      );
    }

    const nextServiceParsed = nextServiceAt ? parseFlexibleDate(nextServiceAt) : null;

    const record = await db.maintenanceRecord.create({
      data: {
        tenantId,
        equipmentId,
        type: VALID_TYPE.includes(type || "") ? (type as string) : "REPAIR",
        title: String(title).trim(),
        description: description?.trim() || null,
        // FIX(BH-2): گارد سرریز Int32 روی هزینهٔ تعمیر
        cost: (() => {
          const v = Math.max(0, Math.trunc(Number(cost) || 0));
          const err = validateRentalMoney({ "هزینه تعمیر": v });
          if (err) {
            throw Object.assign(new Error("MONEY_OVERFLOW"), { messageFa: err });
          }
          return v;
        })(),
        vendorName: vendorName?.trim() || null,
        startDate: start,
        endDate: end,
        downtimeHours: Math.max(0, Math.trunc(Number(downtimeHours) || 0)),
        status: "SCHEDULED",
        nextServiceAt: nextServiceParsed,
      },
      include: {
        equipment: {
          select: {
            id: true,
            code: true,
            name: true,
            category: true,
            status: true,
            nextServiceAt: true,
            lastServiceAt: true,
          },
        },
      },
    });

    // اگر سرویس تاریخ آینده دارد → روی تجهیز ثبت شود
    if (nextServiceParsed) {
      await db.equipment.update({
        where: { id: equipmentId },
        data: { nextServiceAt: nextServiceParsed },
      });
    }

    return NextResponse.json({
      success: true,
      data: record,
      message: "سابقه تعمیر ثبت شد",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "MONEY_OVERFLOW") {
      return NextResponse.json(
        { success: false, error: (error as Error & { messageFa?: string }).messageFa || "مبلغ از سقف مجاز بیشتر است" },
        { status: 400 }
      );
    }
    console.error("Rental maintenance POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت تعمیر" },
      { status: 500 }
    );
  }
}
