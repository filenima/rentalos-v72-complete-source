import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";
import { persianSearchVariants, parseFlexibleDate } from "@/lib/persian";
// FIX(W1-a): سقف مبالغ ریالی — جلوگیری از نوشتن مقادیر بزرگ‌تر از Int (خطای P2023)
import { validateRentalMoney } from "@/lib/rental-money";
// FIX(P0-v49): اعتبارسنجی آدرس تصویر — جلوگیری از تزریق URL در <img>
import { sanitizeImageUrl } from "@/lib/image-url";

export const runtime = "nodejs";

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

// GET /api/rental/equipment — لیست تجهیزات با فیلتر
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const branchId = searchParams.get("branchId");
    const search = searchParams.get("search")?.trim();

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    // جستجوی فارسی — واریانت‌های ی/ک عربی
    const nameVariants = search ? persianSearchVariants(search) : [];

    const equipment = await db.equipment.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(status && VALID_STATUS.includes(status) ? { status } : {}),
        ...(category ? { category } : {}),
        ...(branchId ? { branchId } : {}),
        ...(nameVariants.length > 0
          ? {
              OR: nameVariants.flatMap((v) => [
                { name: { contains: v } },
                { code: { contains: v } },
                { serialNumber: { contains: v } },
                { brand: { contains: v } },
                { model: { contains: v } },
              ]),
            }
          : {}),
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
      // FIX(HUNTER-4): سقف لیست ۲۰۰ بود در حالی که پلن سازمانی «تا ۱۰۰۰ تجهیز»
      // می‌فروشد — مشتری پول‌دهد تجهیزهای ۲۰۱ به بعد را در کاتالوگ نمی‌دید.
      take: 1000,
    });

    return NextResponse.json({ success: true, data: equipment });
  } catch (error) {
    console.error("Rental equipment GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت تجهیزات" },
      { status: 500 }
    );
  }
}

// POST /api/rental/equipment — ایجاد تجهیز (کد خودکار EQ-###)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      name,
      category,
      serialNumber,
      brand,
      model,
      purchasePrice,
      purchaseDate,
      dailyRate,
      weeklyRate,
      monthlyRate,
      depositAmount,
      branchId,
      imageUrl,
      condition,
      description,
    } = body as {
      name?: string;
      category?: string;
      serialNumber?: string;
      brand?: string;
      model?: string;
      purchasePrice?: number;
      purchaseDate?: string;
      dailyRate?: number;
      weeklyRate?: number;
      monthlyRate?: number;
      depositAmount?: number;
      branchId?: string;
      imageUrl?: string;
      condition?: string;
      description?: string;
    };

    if (!name || !String(name).trim()) {
      return NextResponse.json(
        { success: false, error: "نام تجهیز الزامی است" },
        { status: 400 }
      );
    }
    // FIX(v62 — «همه فیلدها اجباری بودن»): دسته‌بندی اختیاری — پیش‌فرض «سایر»
    // (هم‌راستا با مسیر درون‌ریزی mapped/route.ts که همین پیش‌فرض را دارد)
    const effectiveCategory =
      category && String(category).trim() ? String(category).trim() : "سایر";
    if (condition && !VALID_CONDITION.includes(condition)) {
      return NextResponse.json(
        { success: false, error: "وضعیت ظاهری نامعتبر است" },
        { status: 400 }
      );
    }
    // FIX(W1-a): سقف Int ریال — قیمت خرید ماشین‌آلات سنگین واقعاً می‌تواند از
    // ۲.۱ میلیارد ریال عبور کند؛ بدون این نگهبان ثبت موفق است اما لیست
    // تجهیزات برای همیشه 500 می‌شود (ستون Int پرش می‌شود).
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

    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    // FIX(HUNTER-4): اعمال سهمیه تجهیز پلن سمت سرور — «تجهیز ۵۱» در پلن شروع
    // (سقف ۵۰) باید با خطای ۴۰۳ + راهنمای ارتقا متوقف شود (مینی ۱۰ / رشد ۲۵۰ /
    // سازمانی ۱۰۰۰). قبلاً سقف فقط در متن بازاریابی پلن بود و API مستقیم قابل
    // دور زدن بود. حذف نرم (soft-delete) تجهیز سهمیه را آزاد می‌کند.
    const { checkEquipmentQuota, quotaResponse } = await import("@/lib/license-quota");
    const eqQuota = await checkEquipmentQuota(tenantId);
    if (!eqQuota.ok) {
      return quotaResponse(eqQuota);
    }

    // اعتبارسنجی شعبه (در صورت انتخاب)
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

    // تولید کد یکتا EQ-###
    const count = await db.equipment.count({ where: { tenantId } });
    let i = count + 1;
    let code = `EQ-${String(i).padStart(3, "0")}`;
    for (;;) {
      const dup = await db.equipment.findFirst({
        where: { tenantId, code },
        select: { id: true },
      });
      if (!dup) break;
      i += 1;
      code = `EQ-${String(i).padStart(3, "0")}`;
    }

    const purchaseDateParsed = purchaseDate
      ? parseFlexibleDate(purchaseDate)
      : null;

    const equipmentInclude = {
      branch: { select: { id: true, name: true, code: true } },
    } as const;

    // FIX(BH-4): retry-on-P2002 — دو ایجاد هم‌زمان تجهیز کد EQ-### یکسان
    // می‌گرفتند (چک dup خارج از تراکنش است) و درخواست دوم روی
    // @@unique([tenantId, code]) با P2002 و پاسخ 500 می‌مرد.
    // الگوی app/api/products/route.ts:319-331.
    let equipment: unknown = null;
    for (let attempt = 0; attempt < 3 && !equipment; attempt++) {
      if (attempt > 0) {
        i += 1;
        code = `EQ-${String(i).padStart(3, "0")}`;
      }
      try {
        equipment = await db.equipment.create({
          data: {
            tenantId,
            code,
            name: String(name).trim(),
            category: effectiveCategory,
            serialNumber: serialNumber?.trim() || null,
            brand: brand?.trim() || null,
            model: model?.trim() || null,
            description: description?.trim() || null,
            purchasePrice: Math.max(0, Math.trunc(Number(purchasePrice) || 0)),
            purchaseDate: purchaseDateParsed,
            dailyRate: Math.max(0, Math.trunc(Number(dailyRate) || 0)),
            weeklyRate:
              weeklyRate != null ? Math.max(0, Math.trunc(Number(weeklyRate))) : null,
            monthlyRate:
              monthlyRate != null
                ? Math.max(0, Math.trunc(Number(monthlyRate)))
                : null,
            depositAmount: Math.max(0, Math.trunc(Number(depositAmount) || 0)),
            branchId: branchId || null,
            currentBranchId: branchId || null,
            imageUrl: sanitizeImageUrl(imageUrl),
            condition: VALID_CONDITION.includes(condition || "")
              ? (condition as string)
              : "NEW",
            status: "AVAILABLE",
            qrToken: `QR-${code}`,
          },
          include: equipmentInclude,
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
          continue; // تصادم کد تجهیز → کد بعدی و تلاش دوباره
        }
        throw error;
      }
    }
    if (!equipment) {
      throw new Error("EQUIPMENT_CODE_RETRY_EXHAUSTED");
    }

    return NextResponse.json({
      success: true,
      data: equipment,
      message: "تجهیز با موفقیت ثبت شد",
    });
  } catch (error) {
    console.error("Rental equipment POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت تجهیز" },
      { status: 500 }
    );
  }
}
