import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getStorefrontBySlug } from "@/lib/storefront-auth";
import { getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
 * POST /api/storefront/[slug]/reservations — ثبت رزرو تجهیز توسط مشتری (عمومی)
 * ============================================================
 * درخواست: { productId, customerName, customerPhone, startISO, endISO, qty, note }
 * پاسخ: { success, code: "RSV-XXXX", message }
 *
 *  • بازهٔ تاریخ از UI شمسی می‌آید اما ISO/UTC ارسال می‌شود
 *  • اعتبارسنجی: نام ≥۲، موبایل ۰۹xxxxxxxxx، بازه در آینده و ≤ ۹۰ روز
 *  • نرخ محدود: ۵ رزرو / ۱۰ دقیقه / IP (بدون نیاز به لاگین)
 * ============================================================ */

const RATE = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const e = RATE.get(ip);
  if (!e || e.resetAt < now) {
    RATE.set(ip, { count: 1, resetAt: now + 10 * 60_000 });
    return false;
  }
  e.count += 1;
  return e.count > 5;
}

// پاک‌سازی دوره‌ای
if (typeof globalThis !== "undefined") {
  const g = globalThis as { __sfResRateCleanup?: NodeJS.Timeout };
  if (!g.__sfResRateCleanup) {
    g.__sfResRateCleanup = setInterval(() => {
      const now = Date.now();
      for (const [k, v] of RATE) if (v.resetAt < now) RATE.delete(k);
    }, 15 * 60_000);
    g.__sfResRateCleanup.unref?.();
  }
}

function genCode(): string {
  return `RSV-${Date.now().toString(36).toUpperCase().slice(-4)}${Math.random()
    .toString(36)
    .toUpperCase()
    .slice(2, 5)}`;
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    // FIX(BUGHUNT-P3#13): XFF اولویت‌دار قابل‌جعل است — منبع واحد lib/rate-limit
    const ip = getClientIp(req);
    if (rateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: "درخواست‌های رزرو زیاد است — چند دقیقه بعد دوباره تلاش کنید" },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      productId?: string;
      customerName?: string;
      customerPhone?: string;
      startISO?: string;
      endISO?: string;
      qty?: number;
      note?: string;
    } | null;

    if (!body?.productId || !body.customerName || !body.customerPhone || !body.startISO || !body.endISO) {
      return NextResponse.json({ success: false, error: "اطلاعات رزرو ناقص است" }, { status: 400 });
    }

    const name = String(body.customerName).trim().slice(0, 60);
    const phone = String(body.customerPhone).replace(/\D/g, "");
    if (name.length < 2) {
      return NextResponse.json({ success: false, error: "نام را کامل وارد کنید" }, { status: 400 });
    }
    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json({ success: false, error: "شمارهٔ موبایل معتبر نیست (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)" }, { status: 400 });
    }

    const start = new Date(body.startISO);
    const end = new Date(body.endISO);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json({ success: false, error: "بازهٔ تاریخ نامعتبر است" }, { status: 400 });
    }
    const dayMs = 86_400_000;
    const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / dayMs) + 1);
    if (days > 90) {
      return NextResponse.json({ success: false, error: "بازهٔ رزرو حداکثر ۹۰ روز است" }, { status: 400 });
    }
    if (start.getTime() < Date.now() - dayMs) {
      return NextResponse.json({ success: false, error: "تاریخ شروع نمی‌تواند در گذشته باشد" }, { status: 400 });
    }

    const qty = Math.min(Math.max(1, Number(body.qty) || 1), 99);
    const note = String(body.note || "").trim().slice(0, 400);

    const storefront = await getStorefrontBySlug(slug);
    if (!storefront || !storefront.isActive) {
      return NextResponse.json({ success: false, error: "فروشگاه فعال نیست" }, { status: 404 });
    }

    // snapshot نام کالا — کالا باید متعلق به همین فروشگاه باشد
    // FIX(T13): پرادما فیلد isActive روی Product ندارد (نرم‌حذف با deletedAt
    // است) — select ناشناخته در Prisma خطای اعتبارسنجی می‌دهد و «هر» رزرو
    // ۵۰۰ می‌شد؛ ضمناً id انتخاب نشده بود و FK رزرو خراب می‌شد.
    //
    // FIX(v63 — تجهیزات در ویترین): اگر productId با «EQ:» شروع شود،
    // رزرو برای تجهیز اجاره‌ای است و از جدول Equipment اعتبارسنجی می‌شود
    // (وضعیت AVAILABLE/RESERVED فقط) — تفکیک سبد فروش از رزرو اجاره.
    const rawProductId = String(body.productId);
    let productId = rawProductId;
    let productName = "";
    let equipmentId: string | null = null;

    if (rawProductId.startsWith("EQ:")) {
      equipmentId = rawProductId.slice(3);
      const equipment = await db.equipment.findFirst({
        where: {
          id: equipmentId,
          tenantId: storefront.tenantId,
          deletedAt: null,
          status: { in: ["AVAILABLE", "RESERVED"] },
        },
        select: { id: true, name: true },
      });
      if (!equipment) {
        return NextResponse.json(
          { success: false, error: "این تجهیز دیگر در دسترس نیست" },
          { status: 404 }
        );
      }
      productId = `EQ:${equipment.id}`;
      productName = equipment.name;
    } else {
      const product = await db.product.findFirst({
        where: { id: rawProductId, tenantId: storefront.tenantId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!product) {
        return NextResponse.json({ success: false, error: "این کالا دیگر در دسترس نیست" }, { status: 404 });
      }
      productId = product.id;
      productName = product.name;
    }

    const res = await db.storefrontReservation.create({
      data: {
        storefrontId: storefront.id,
        productId,
        productName,
        equipmentId,
        customerName: name,
        customerPhone: phone,
        startDate: start,
        endDate: end,
        days,
        qty,
        note: note || null,
        status: "PENDING",
        code: genCode(),
      },
      select: { code: true },
    });

    return NextResponse.json({
      success: true,
      code: res.code,
      message: "درخواست رزرو ثبت شد — مالک فروشگاه برای تأیید با شما تماس می‌گیرد.",
    });
  } catch (error) {
    console.error("Storefront reservation error:", error);
    return NextResponse.json({ success: false, error: "خطا در ثبت رزرو" }, { status: 500 });
  }
}
