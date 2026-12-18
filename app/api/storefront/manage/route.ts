import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";
import { getStorefrontByTenant, decryptCardNumber, encryptCardNumber } from "@/lib/storefront-auth";
import {
  validateStorefrontSlug,
  isValidStorefrontTemplate,
  normalizeCardNumber,
  isValidCardNumber,
  formatCardNumberForDisplay,
  normalizeSheba,
  isValidSheba,
  formatShebaForDisplay,
} from "@/lib/storefront";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/storefront/manage — تنظیمات + آمار فروشگاه مالک (auth: requireUser)
export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;
    const { tenantId } = auth.user;

    const storefront = await getStorefrontByTenant(tenantId);

    // آمار — همیشه محاسبه می‌شود (حتی قبل از فعال‌سازی برای پیش‌نمایش)
    const stats = {
      ordersByStatus: { PENDING: 0, AWAITING_RECEIPT: 0, AWAITING_APPROVAL: 0, APPROVED: 0, REJECTED: 0, SHIPPED: 0 } as Record<string, number>,
      approvedRevenueRial: "0",
      totalOrders: 0,
      views: 0,
      customers: 0,
      products: 0,
      equipment: 0,
    };
    const productsCount = await db.product.count({ where: { tenantId, deletedAt: null } });
    stats.products = productsCount;
    // FIX(v63 — تجهیزات در ویترین): آمار تجهیزات اجاره‌ای نمایش‌داده‌شده در ویترین
    stats.equipment = await db.equipment.count({
      where: { tenantId, deletedAt: null, status: { in: ["AVAILABLE", "RESERVED"] } },
    });

    if (storefront) {
      const grouped = await db.storefrontOrder.groupBy({
        by: ["status"],
        where: { storefrontId: storefront.id },
        _count: { _all: true },
      });
      for (const g of grouped) stats.ordersByStatus[g.status] = g._count._all;
      stats.totalOrders = grouped.reduce((sum, g) => sum + g._count._all, 0);

      const revenue = await db.storefrontOrder.aggregate({
        where: { storefrontId: storefront.id, status: { in: ["APPROVED", "SHIPPED"] } },
        _sum: { totalRial: true },
      });
      stats.approvedRevenueRial = (revenue._sum.totalRial ?? 0n).toString();
      stats.views = storefront.viewCount;
      stats.customers = await db.storefrontCustomer.count({ where: { storefrontId: storefront.id } });
    }

    const shop = storefront
      ? {
          id: storefront.id,
          slug: storefront.slug,
          title: storefront.title,
          description: storefront.description,
          template: storefront.template,
          accentColor: storefront.accentColor,
          isActive: storefront.isActive,
          phone: storefront.phone,
          address: storefront.address,
          city: storefront.city,
          lat: storefront.lat,
          lng: storefront.lng,
          socialInstagram: storefront.socialInstagram,
          socialTelegram: storefront.socialTelegram,
          socialWhatsapp: storefront.socialWhatsapp,
          // کارت کامل رمزگشایی می‌شود تا فرم قابل ویرایش باشد؛ نمایش پنل ماسک می‌شود
          cardNumber: formatCardNumberForDisplay(decryptCardNumber(storefront.cardNumberEnc)),
          cardNumberSet: !!storefront.cardNumberEnc,
          cardHolderName: storefront.cardHolderName,
          cardImage: storefront.cardImage,
          // v61: شبا برای واریز/ساتنا — رمزگشایی برای فرم قابل ویرایش
          sheba: formatShebaForDisplay(decryptCardNumber(storefront.shebaEnc)),
          shebaSet: !!storefront.shebaEnc,
          seoTitle: storefront.seoTitle,
          seoDescription: storefront.seoDescription,
          createdAt: storefront.createdAt.toISOString(),
        }
      : null;

    return NextResponse.json({ success: true, shop, stats });
  } catch (error) {
    console.error("[storefront manage GET] error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت تنظیمات فروشگاه" },
      { status: 500 }
    );
  }
}

// PUT /api/storefront/manage — upsert تنظیمات (ایجاد اگر نبود)
export async function PUT(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;
    const { tenantId } = auth.user;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "درخواست نامعتبر" }, { status: 400 });
    }
    const b = body as Record<string, unknown>;

    const existing = await getStorefrontByTenant(tenantId);

    // ── slug: هنگام ایجاد الزامی؛ هنگام ویرایش فقط اگر ارسال شده باشد ──
    let slug: string;
    if (existing) {
      const slugInput = b.slug === undefined ? existing.slug : String(b.slug);
      const v = validateStorefrontSlug(slugInput);
      if (!v.ok) return NextResponse.json({ success: false, error: v.error }, { status: 400 });
      slug = v.slug;
      if (slug !== existing.slug) {
        const taken = await db.storefront.findFirst({
          where: { slug, tenantId: { not: tenantId } },
          select: { id: true },
        });
        if (taken) {
          return NextResponse.json(
            { success: false, error: "این نام فروشگاه قبلاً گرفته شده است" },
            { status: 409 }
          );
        }
      }
    } else {
      const v = validateStorefrontSlug(b.slug);
      if (!v.ok) return NextResponse.json({ success: false, error: v.error }, { status: 400 });
      slug = v.slug;
      const taken = await db.storefront.findFirst({
        where: { slug, tenantId: { not: tenantId } },
        select: { id: true },
      });
      if (taken) {
        return NextResponse.json(
          { success: false, error: "این نام فروشگاه قبلاً گرفته شده است" },
          { status: 409 }
        );
      }
    }

    // ── عنوان: الزامی ──
    const title = String(b.title ?? existing?.title ?? "").trim();
    if (title.length < 2 || title.length > 100) {
      return NextResponse.json(
        { success: false, error: "عنوان فروشگاه باید ۲ تا ۱۰۰ نویسه باشد" },
        { status: 400 }
      );
    }

    const str = (key: string, max: number): string | null | undefined => {
      if (!(key in b)) return undefined;
      if (b[key] === null) return null;
      const v = String(b[key]).trim();
      return v ? v.slice(0, max) : null;
    };

    // قالب
    let template = existing?.template ?? "modern";
    if (b.template !== undefined) {
      const t = String(b.template);
      if (!isValidStorefrontTemplate(t)) {
        return NextResponse.json(
          { success: false, error: "قالب انتخابی نامعتبر است" },
          { status: 400 }
        );
      }
      template = t;
    }

    // رنگ تاکیدی — hex ۶/۷ نویسه یا خالی
    let accentColor = existing?.accentColor ?? null;
    if (b.accentColor !== undefined) {
      const a = String(b.accentColor ?? "").trim();
      if (a && !/^#?[0-9a-fA-F]{6}$/.test(a)) {
        return NextResponse.json(
          { success: false, error: "رنگ تاکیدی باید کد hex معتبر باشد (مثال: 10b981)" },
          { status: 400 }
        );
      }
      accentColor = a ? (a.startsWith("#") ? a : `#${a}`) : null;
    }

    // موقعیت — بازه منطقی ایران/جهان
    let lat = existing?.lat ?? null;
    let lng = existing?.lng ?? null;
    if ("lat" in b || "lng" in b) {
      const latNum = b.lat === null || b.lat === undefined || b.lat === "" ? null : Number(b.lat);
      const lngNum = b.lng === null || b.lng === undefined || b.lng === "" ? null : Number(b.lng);
      for (const [label, v] of [["عرض", latNum], ["طول", lngNum]] as const) {
        if (v !== null && (!Number.isFinite(v) || Math.abs(v) > 180)) {
          return NextResponse.json(
            { success: false, error: `${label} جغرافیایی معتبر نیست` },
            { status: 400 }
          );
        }
      }
      lat = latNum;
      lng = lngNum;
    }

    // کارت پرداخت — نرمال‌سازی + اعتبارسنجی شماره؛ خالی = حذف
    let cardNumberEnc = existing?.cardNumberEnc ?? null;
    if ("cardNumber" in b) {
      if (b.cardNumber === null || String(b.cardNumber).trim() === "") {
        cardNumberEnc = null;
      } else {
        const digits = normalizeCardNumber(String(b.cardNumber));
        if (!isValidCardNumber(digits)) {
          return NextResponse.json(
            { success: false, error: "شماره کارت باید ۱۶ رقم (یا کارت ۱۹-۲۰ رقمی) باشد" },
            { status: 400 }
          );
        }
        cardNumberEnc = encryptCardNumber(digits);
      }
    }

    // v61: شماره شبا — نرمال‌سازی + اعتبارسنجی IR+۲۲رقم؛ خالی = حذف
    let shebaEnc = existing?.shebaEnc ?? null;
    if ("sheba" in b) {
      if (b.sheba === null || String(b.sheba).trim() === "") {
        shebaEnc = null;
      } else {
        const normalized = normalizeSheba(String(b.sheba));
        if (!isValidSheba(normalized)) {
          return NextResponse.json(
            { success: false, error: "شماره شبا باید «IR» + ۲۴ رقم باشد (۲۶ نویسه)" },
            { status: 400 }
          );
        }
        shebaEnc = encryptCardNumber(normalized);
      }
    }

    // فعال‌سازی
    let isActive = existing?.isActive ?? false;
    if (b.isActive !== undefined) isActive = Boolean(b.isActive);
    // فعال‌سازی بدون کارت پرداخت مجاز است ولی هشدار می‌دهد (UI راهنمایی می‌کند)

    const data = {
      tenantId,
      slug,
      title,
      description: str("description", 2000) ?? existing?.description ?? null,
      template,
      accentColor,
      isActive,
      phone: str("phone", 30) ?? existing?.phone ?? null,
      address: str("address", 300) ?? existing?.address ?? null,
      city: str("city", 60) ?? existing?.city ?? null,
      lat,
      lng,
      socialInstagram: str("socialInstagram", 100) ?? existing?.socialInstagram ?? null,
      socialTelegram: str("socialTelegram", 100) ?? existing?.socialTelegram ?? null,
      socialWhatsapp: str("socialWhatsapp", 100) ?? existing?.socialWhatsapp ?? null,
      cardNumberEnc,
      cardHolderName: str("cardHolderName", 80) ?? existing?.cardHolderName ?? null,
      cardImage: str("cardImage", 300) ?? existing?.cardImage ?? null,
      shebaEnc,
      seoTitle: str("seoTitle", 100) ?? existing?.seoTitle ?? null,
      seoDescription: str("seoDescription", 300) ?? existing?.seoDescription ?? null,
    };

    const storefront = await db.storefront.upsert({
      where: { tenantId },
      update: data,
      create: data,
      select: {
        id: true,
        slug: true,
        title: true,
        isActive: true,
        template: true,
      },
    });

    // لاگ ممیزی
    await db.auditLog.create({
      data: {
        tenantId,
        userId: auth.user.userId,
        action: existing ? "UPDATE" : "CREATE",
        entity: "Storefront",
        entityId: storefront.id,
        changes: JSON.stringify({
          slug: storefront.slug,
          title: storefront.title,
          isActive: storefront.isActive,
          template: storefront.template,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      shop: storefront,
      message: existing ? "تنظیمات فروشگاه ذخیره شد" : "فروشگاه شما ساخته شد",
    });
  } catch (error) {
    console.error("[storefront manage PUT] error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { success: false, error: "خطا در ذخیره تنظیمات فروشگاه" },
      { status: 500 }
    );
  }
}
