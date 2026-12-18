import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/rental/contracts — لیست قراردادها
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const contracts = await db.rentalContract.findMany({
      where: {
        tenantId,
        ...(status && ["PENDING", "SIGNED", "SETTLED", "DISPUTED"].includes(status)
          ? { status }
          : {}),
      },
      include: {
        reservation: {
          select: {
            id: true,
            code: true,
            customerName: true,
            customerPhone: true,
            startDate: true,
            endDate: true,
            days: true,
            dailyRate: true,
            subtotal: true,
            discount: true,
            depositAmount: true,
            lateFee: true,
            damageFee: true,
            totalAmount: true,
            status: true,
            equipment: {
              select: {
                id: true,
                code: true,
                name: true,
                category: true,
                serialNumber: true,
                brand: true,
                model: true,
                condition: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ success: true, data: contracts });
  } catch (error) {
    console.error("Rental contracts GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت قراردادها" },
      { status: 500 }
    );
  }
}

// POST /api/rental/contracts — ایجاد قرارداد از روی رزرو
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { reservationId, terms } = body as {
      reservationId?: string;
      terms?: string;
    };

    if (!reservationId) {
      return NextResponse.json(
        { success: false, error: "انتخاب رزرو الزامی است" },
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
      include: { equipment: { select: { id: true, code: true, name: true } } },
    });
    if (!reservation) {
      return NextResponse.json(
        { success: false, error: "رزرو یافت نشد" },
        { status: 404 }
      );
    }
    if (!["CONFIRMED", "ACTIVE"].includes(reservation.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "قرارداد فقط برای رزرو تأییدشده یا در حال اجاره قابل صدور است",
        },
        { status: 400 }
      );
    }

    // یک قرارداد برای هر رزرو
    // FIX(HUNTER-9): فیلتر tenantId صریح — قبلاً فقط reservationId بود؛
    // reservation همین بالا tenant-اعتبارسنجی شده است ولی طبق قاعدهٔ «هر کوئری با
    // ctx.tenantId» فیلتر اضافه شد (دفاع‌درعمق).
    const existingContract = await db.rentalContract.findFirst({
      where: { reservationId, tenantId },
      select: { id: true, contractNumber: true },
    });
    if (existingContract) {
      return NextResponse.json(
        {
          success: false,
          error: `برای این رزرو قبلاً قرارداد ${existingContract.contractNumber} صادر شده است`,
        },
        { status: 409 }
      );
    }

    // شماره یکتا CT-####
    const count = await db.rentalContract.count({ where: { tenantId } });
    let i = count + 1;
    let contractNumber = `CT-${String(i).padStart(4, "0")}`;

    const contractInclude = {
      reservation: {
        select: {
          id: true,
          code: true,
          customerName: true,
          customerPhone: true,
          startDate: true,
          endDate: true,
          days: true,
          dailyRate: true,
          subtotal: true,
          discount: true,
          depositAmount: true,
          lateFee: true,
          damageFee: true,
          totalAmount: true,
          status: true,
          equipment: {
            select: {
              id: true,
              code: true,
              name: true,
              category: true,
              serialNumber: true,
              brand: true,
              model: true,
              condition: true,
            },
          },
        },
      },
    } as const;

    // FIX(BH-4): retry-on-P2002 — دو صدور هم‌زمان قرارداد شمارهٔ CT-#### یکسان
    // می‌گرفتند (چک dup خارج از تراکنش است) و درخواست دوم روی
    // @@unique([tenantId, contractNumber]) با P2002 و پاسخ 500 می‌مرد.
    // همچنین P2002 روی reservationId@unique (صدور موازی قرارداد برای یک رزرو)
    // حالا 409 تمیز می‌دهد نه 500. الگوی app/api/products/route.ts:319-331.
    let contract: unknown = null;
    for (let attempt = 0; attempt < 3 && !contract; attempt++) {
      if (attempt > 0) {
        i += 1;
        contractNumber = `CT-${String(i).padStart(4, "0")}`;
      }
      try {
        contract = await db.rentalContract.create({
          data: {
            tenantId,
            reservationId,
            contractNumber,
            terms: terms?.trim() || null,
            depositAmount: reservation.depositAmount,
            status: "PENDING",
          },
          include: contractInclude,
        });
      } catch (error) {
        const prismaCode =
          error && typeof error === "object" && "code" in error
            ? String((error as { code: unknown }).code)
            : undefined;
        const target = JSON.stringify(
          (error as { meta?: { target?: unknown } })?.meta?.target ?? ""
        );
        if (prismaCode === "P2002" && target.includes("reservationId")) {
          // صدور دوبارهٔ قرارداد برای همین رزرو در درخواست موازی → 409 تمیز
          return NextResponse.json(
            {
              success: false,
              error: "برای این رزرو قبلاً قرارداد صادر شده است",
            },
            { status: 409 }
          );
        }
        if (prismaCode === "P2002" && target.includes("contractNumber")) {
          continue; // تصادم شمارهٔ قرارداد → شمارهٔ بعدی و تلاش دوباره
        }
        throw error;
      }
    }
    if (!contract) {
      throw new Error("CONTRACT_NUMBER_RETRY_EXHAUSTED");
    }

    return NextResponse.json({
      success: true,
      data: contract,
      message: "قرارداد با موفقیت صادر شد",
    });
  } catch (error) {
    console.error("Rental contracts POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در صدور قرارداد" },
      { status: 500 }
    );
  }
}
