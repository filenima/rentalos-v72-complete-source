import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/rental/branches — لیست شعب + تعداد تجهیزات هر شعبه
export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const [branches, grouped] = await Promise.all([
      db.rentalBranch.findMany({
        where: { tenantId },
        orderBy: { createdAt: "asc" },
        take: 200,
      }),
      db.equipment.groupBy({
        by: ["branchId"],
        where: { tenantId, deletedAt: null },
        _count: { id: true },
      }),
    ]);

    const countMap = new Map<string, number>();
    for (const g of grouped) {
      if (g.branchId) countMap.set(g.branchId, g._count.id);
    }

    const data = branches.map((b) => ({
      ...b,
      equipmentCount: countMap.get(b.id) ?? 0,
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Rental branches GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت شعب" },
      { status: 500 }
    );
  }
}

// POST /api/rental/branches — ایجاد شعبه جدید
export async function POST(req: NextRequest) {
  try {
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

    if (!name || !String(name).trim()) {
      return NextResponse.json(
        { success: false, error: "نام شعبه الزامی است" },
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

    // FIX(HUNTER-4): اعمال سهمیه شعبه پلن سمت سرور — «شعبهٔ ۲» در پلن
    // شروع/رشد (سقف ۱ شعبه) باید با خطای ۴۰۳ + راهنمای ارتقا متوقف شود
    // (سازمانی = ۳ شعبه). شمارش روی RentalBranch انجام می‌شود (نه Warehouse
    // حسابداری) و شعب غیرفعال سهمیه را آزاد می‌کنند.
    const { checkRentalBranchQuota, quotaResponse } = await import("@/lib/license-quota");
    const brQuota = await checkRentalBranchQuota(tenantId);
    if (!brQuota.ok) {
      return quotaResponse(brQuota);
    }

    // کد خودکار BR-## در صورت عدم وارد کردن
    let finalCode = code?.trim() || null;
    if (!finalCode) {
      const count = await db.rentalBranch.count({ where: { tenantId } });
      let i = count + 1;
      let candidate = `BR-${String(i).padStart(2, "0")}`;
      // اطمینان از یکتایی
      for (;;) {
        const dup = await db.rentalBranch.findFirst({
          where: { tenantId, code: candidate },
          select: { id: true },
        });
        if (!dup) break;
        i += 1;
        candidate = `BR-${String(i).padStart(2, "0")}`;
      }
      finalCode = candidate;
    } else {
      const dup = await db.rentalBranch.findFirst({
        where: { tenantId, code: finalCode },
        select: { id: true },
      });
      if (dup) {
        return NextResponse.json(
          { success: false, error: "این کد شعبه قبلاً ثبت شده است" },
          { status: 400 }
        );
      }
    }

    const branch = await db.rentalBranch.create({
      data: {
        tenantId,
        name: String(name).trim(),
        code: finalCode,
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        managerName: managerName?.trim() || null,
        city: city?.trim() || null,
        isActive: isActive !== false,
      },
    });

    return NextResponse.json({
      success: true,
      data: branch,
      message: "شعبه با موفقیت ایجاد شد",
    });
  } catch (error) {
    console.error("Rental branches POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ایجاد شعبه" },
      { status: 500 }
    );
  }
}
