import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";
import { persianSearchVariants, parseFlexibleDate } from "@/lib/persian";
// FIX(W1-a): سقف مبالغ ریالی — جلوگیری از نوشتن مقادیر بزرگ‌تر از Int (خطای P2023)
import { validateRentalMoney } from "@/lib/rental-money";

export const runtime = "nodejs";

const VALID_STATUS = [
  "DRAFT",
  "CONFIRMED",
  "ACTIVE",
  "RETURNED",
  "OVERDUE",
  "CANCELLED",
];

const DAY_MS = 86_400_000;

// GET /api/rental/reservations — لیست رزروها (با تجهیز) + فیلتر وضعیت
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const equipmentId = searchParams.get("equipmentId");
    const search = searchParams.get("search")?.trim();

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const nameVariants = search ? persianSearchVariants(search) : [];

    const reservations = await db.reservation.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(status && VALID_STATUS.includes(status) ? { status } : {}),
        ...(equipmentId ? { equipmentId } : {}),
        ...(nameVariants.length > 0
          ? {
              OR: nameVariants.flatMap((v) => [
                { customerName: { contains: v } },
                { code: { contains: v } },
                { customerPhone: { contains: v } },
              ]),
            }
          : {}),
      },
      include: {
        equipment: {
          select: {
            id: true,
            code: true,
            name: true,
            category: true,
            status: true,
            dailyRate: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ success: true, data: reservations });
  } catch (error) {
    console.error("Rental reservations GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت رزروها" },
      { status: 500 }
    );
  }
}

// POST /api/rental/reservations — ایجاد رزرو با بررسی تداخل (409)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      equipmentId,
      customerName,
      customerPhone,
      customerNationalId,
      startDate,
      endDate,
      discount,
      depositAmount,
      notes,
      status: initialStatus,
      branchId,
    } = body as {
      equipmentId?: string;
      customerName?: string;
      customerPhone?: string;
      customerNationalId?: string;
      startDate?: string;
      endDate?: string;
      discount?: number;
      depositAmount?: number;
      notes?: string;
      status?: string;
      branchId?: string;
    };

    // اعتبارسنجی
    if (!equipmentId) {
      return NextResponse.json(
        { success: false, error: "انتخاب تجهیز الزامی است" },
        { status: 400 }
      );
    }
    if (!customerName || !String(customerName).trim()) {
      return NextResponse.json(
        { success: false, error: "نام مشتری الزامی است" },
        { status: 400 }
      );
    }
    if (!startDate || !endDate) {
      return NextResponse.json(
        { success: false, error: "تاریخ شروع و پایان اجاره الزامی است" },
        { status: 400 }
      );
    }

    // FIX(HUNTER-5): پارسر امن مشترک — ارقام فارسی («۱۴۰۵/۰۸/۱۵»)، جداکنندهٔ
    // «/» (سافاری)، تشخیص سال شمسی ۱۳۰۰–۱۴۹۹ و رد ماه ۱۳/روز ۳۲/سال ۱۵۰۰
    // (قبلاً JS Date سرریز می‌کرد و «2026-13-01» را ۲۰۲۷ می‌پذیرفت!)
    const start = parseFlexibleDate(startDate);
    const end = parseFlexibleDate(endDate);
    if (!start || !end) {
      return NextResponse.json(
        {
          success: false,
          error: "تاریخ شروع/پایان نامعتبر است — قالب صحیح: 2026-05-11 یا ۱۴۰۵/۰۸/۱۵",
        },
        { status: 400 }
      );
    }
    if (end.getTime() < start.getTime()) {
      return NextResponse.json(
        { success: false, error: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد" },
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

    // FIX(HUNTER-4): اعمال سهمیه رزرو سالانه پلن سمت سرور — وعدهٔ اصلی پلن مینی
    // «۵ رزرو در ماه (۶۰ در سال)» قبلاً هیچ‌جا اعمال نمی‌شد (maxInvoices فقط در
    // مسیر فاکتور حسابداری چک می‌شد) و پلن رایگان عملاً نامحدود بود.
    // رزروهای لغوشده و حذف‌شده حساب نمی‌شوند؛ کاربر دمو محدود نیست.
    const { checkReservationQuota, quotaResponse } = await import("@/lib/license-quota");
    const resQuota = await checkReservationQuota(tenantId, ctx.userId);
    if (!resQuota.ok) {
      return quotaResponse(resQuota);
    }

    const equipment = await db.equipment.findFirst({
      where: { id: equipmentId, tenantId, deletedAt: null },
    });
    if (!equipment) {
      return NextResponse.json(
        { success: false, error: "تجهیز یافت نشد" },
        { status: 404 }
      );
    }
    if (["MAINTENANCE", "DAMAGED", "RETIRED"].includes(equipment.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "این تجهیز در دسترس نیست (تعمیرات/آسیب‌دیده/از رده خارج)",
        },
        { status: 400 }
      );
    }

    // FIX(HUNTER-9): اعتبارسنجی شعبهٔ انتخابی در برابر tenant — قبلاً branchId
    // بدنهٔ درخواست بدون هیچ کنترلی ذخیره می‌شد؛ کاربر tenant A می‌توانست رزرو خود
    // را به شعبهٔ tenant B وصل کند (تزریق FK بین-tenantی / آلودگی داده و نشت
    // احتمالی نام شعبه). همان الگوی equipment/route.ts اعمال شد.
    if (branchId) {
      const branch = await db.rentalBranch.findFirst({
        where: { id: branchId, tenantId },
        select: { id: true },
      });
      if (!branch) {
        return NextResponse.json(
          { success: false, error: "شعبه انتخابی یافت نشد" },
          { status: 400 }
        );
      }
    }

    // ─── بررسی تداخل بازه ───
    // FIX(v54-bug): مرزها «inclusive» شدند (startDate <= end AND endDate >= start).
    // روزهای اجاره در محاسبهٔ days هر دو روز شروع و پایان را شامل می‌شوند
    // (days = end - start + 1) و تقویم UI هم ts >= s && ts <= e را اشغال می‌داند؛
    // اما چک قبلی exclusive بود و روزِ «پایان/شروع مشترک» را مجاز می‌گذاشت —
    // یعنی یک رزرو تک‌روزه روی روزِ شروعِ رزرو موجود بدون خطا ثبت می‌شد و
    // همان تجهیز در همان روز به دو مشتری داده می‌شد (دوبل‌بوکینگ واقعی؛
    // تست‌شده: رزرو ۱۲-۰۱..۱۲-۰۵ موجود + رزرو ۱۲-۰۱..۱۲-۰۱ → قبلاً ۲۰۰!).
    // FIX(HUNTER-3): فقط وضعیت‌های واقعاً اشغال‌کننده (CONFIRMED/ACTIVE/OVERDUE) مانع
    // رزرو می‌شوند — DRAFT پیش‌نویس است و نباید بازه را قفل کند.
    // FIX(BH-2): چک تداخل + ایجاد در «یک تراکنش اتمیک» — دو درخواست هم‌زمان
    // دیگر نمی‌توانند هر دو از چک رد شوند و double-book کنند (TOCTOU).
    const overlapCheck = {
      equipmentId,
      tenantId,
      deletedAt: null,
      // FIX(T13): `as const` آرایه را readonly می‌کند و Prisma فقط آرایهٔ
      // mutable می‌پذیرد — با حذف آن فقط خطای تایپ رفع می‌شود (رفتار یکسان).
      status: { in: ["CONFIRMED", "ACTIVE", "OVERDUE"] },
      startDate: { lte: end },
      endDate: { gte: start },
    };

    // محاسبات مالی
    const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1);
    const dailyRate = equipment.dailyRate;
    const subtotal = dailyRate * days;
    const discountRial = Math.max(0, Math.trunc(Number(discount) || 0));
    const deposit =
      depositAmount != null
        ? Math.max(0, Math.trunc(Number(depositAmount)))
        : equipment.depositAmount;
    const totalAmount = Math.max(0, subtotal - discountRial);
    // FIX(W1-a): سقف Int ریال — اجارهٔ طولانیِ تجهیز گران می‌تواند جمع مبلغ را
    // از ۲.۱ میلیارد ریال ببرد؛ بدون این نگهبان سند ثبت می‌شود اما بعداً
    // لیست رزروها و داشبورد با P2023 از کار می‌افتند.
    const moneyErr = validateRentalMoney({
      "جمع مبلغ اجاره": subtotal,
      "مبلغ نهایی": totalAmount,
      "ودیعه": deposit,
    });
    if (moneyErr) {
      return NextResponse.json(
        { success: false, error: moneyErr },
        { status: 400 }
      );
    }

    // کد یکتا RES-####
    const count = await db.reservation.count({ where: { tenantId } });
    let i = count + 1;
    let code = `RES-${String(i).padStart(4, "0")}`;
    for (;;) {
      const dup = await db.reservation.findFirst({
        where: { tenantId, code },
        select: { id: true },
      });
      if (!dup) break;
      i += 1;
      code = `RES-${String(i).padStart(4, "0")}`;
    }

    const status =
      initialStatus && ["DRAFT", "CONFIRMED"].includes(initialStatus)
        ? initialStatus
        : "CONFIRMED";

    const reservationInclude = {
      equipment: {
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          status: true,
          dailyRate: true,
        },
      },
    } as const;

    // FIX(BH-4): retry-on-P2002 — چک یکتایی کد RES-#### خارج از تراکنش است؛
    // دو ایجاد هم‌زمان رزرو کد یکسان می‌گرفتند و درخواست دوم روی
    // @@unique([tenantId, code]) با P2002 و پاسخ 500 می‌مرد.
    // الگوی app/api/products/route.ts:319-331.
    let reservation: unknown = null;
    for (let attempt = 0; attempt < 3 && !reservation; attempt++) {
      if (attempt > 0) {
        i += 1;
        code = `RES-${String(i).padStart(4, "0")}`;
      }
      try {
        reservation = await db.$transaction(async (tx) => {
          // بازبینی تداخل داخل تراکنش ( serialization نهایی SQLite/Prisma)
          const overlapping = await tx.reservation.findFirst({
            where: overlapCheck,
            select: { id: true, code: true },
          });
          if (overlapping) {
            throw Object.assign(new Error("RESERVATION_CONFLICT"), {
              conflict: overlapping.code,
            });
          }
          return tx.reservation.create({
            data: {
              tenantId,
              code,
              equipmentId,
              customerName: String(customerName).trim(),
              customerPhone: customerPhone?.trim() || null,
              customerNationalId: customerNationalId?.trim() || null,
              startDate: start,
              endDate: end,
              dailyRate,
              days,
              subtotal,
              discount: discountRial,
              depositAmount: deposit,
              totalAmount,
              status,
              notes: notes?.trim() || null,
              source: "PANEL",
              branchId: branchId || equipment.branchId || null,
            },
            include: reservationInclude,
          });
        });
      } catch (error) {
        const prismaCode =
          error && typeof error === "object" && "code" in error
            ? String((error as { code: unknown }).code)
            : undefined;
        const target = JSON.stringify(
          (error as { meta?: { target?: unknown } })?.meta?.target ?? ""
        );
        if (prismaCode === "P2002" && target.includes("code")) {
          continue; // تصادم کد رزرو → کد بعدی و تلاش دوباره
        }
        throw error; // RESERVATION_CONFLICT و بقیهٔ خطاها → catch بیرونی
      }
    }
    if (!reservation) {
      throw new Error("RESERVATION_CODE_RETRY_EXHAUSTED");
    }

    // همگام‌سازی وضعیت تجهیز در صورت تأیید
    if (status === "CONFIRMED" && equipment.status === "AVAILABLE") {
      await db.equipment.update({
        where: { id: equipmentId },
        data: { status: "RESERVED" },
      });
    }

    return NextResponse.json({
      success: true,
      data: reservation,
      message: "رزرو با موفقیت ثبت شد",
    });
  } catch (error) {
    // FIX(BH-2): خطای تضاد از تراکنش → پاسخ ۴۰۹ تمیز (نه ۵۰۰)
    if (error instanceof Error && error.message === "RESERVATION_CONFLICT") {
      const conflict = (error as Error & { conflict?: string }).conflict;
      return NextResponse.json(
        {
          success: false,
          error: "این تجهیز در بازه انتخابی رزرو شده است",
          ...(conflict ? { conflict } : {}),
        },
        { status: 409 }
      );
    }
    console.error("Rental reservations POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت رزرو" },
      { status: 500 }
    );
  }
}
