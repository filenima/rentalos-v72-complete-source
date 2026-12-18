import { NextRequest, NextResponse } from "next/server";
import { getStorefrontBySlug, getStorefrontProducts, decryptCardNumber, getTenantName } from "@/lib/storefront-auth";
import { formatCardNumberForDisplay } from "@/lib/storefront";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/storefront/[slug] — داده‌های عمومی فروشگاه
// بدون احراز هویت: کالاها به‌صورت زنده از Product همان tenant همگام می‌شوند.
// شماره کارت برای مشتری کامل (گروه‌بندی‌شده) برمی‌گردد — مشتری برای پرداخت باید ببیندش.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const storefront = await getStorefrontBySlug(slug);
    if (!storefront || !storefront.isActive) {
      return NextResponse.json(
        { success: false, error: "فروشگاه یافت نشد یا فعال نیست" },
        { status: 404 }
      );
    }

    const products = await getStorefrontProducts(storefront.tenantId);
    const tenantName = await getTenantName(storefront.tenantId);

    const shop = {
      slug: storefront.slug,
      title: storefront.title,
      description: storefront.description,
      template: storefront.template,
      accentColor: storefront.accentColor,
      phone: storefront.phone,
      address: storefront.address,
      city: storefront.city,
      lat: storefront.lat,
      lng: storefront.lng,
      socialInstagram: storefront.socialInstagram,
      socialTelegram: storefront.socialTelegram,
      socialWhatsapp: storefront.socialWhatsapp,
      // شماره کارت کامل (گروه‌بندی ۴-رقمی) — لازم برای پرداخت مشتری
      cardNumber: formatCardNumberForDisplay(decryptCardNumber(storefront.cardNumberEnc)),
      cardHolderName: storefront.cardHolderName,
      cardImage: storefront.cardImage,
      tenantName,
    };

    return NextResponse.json({ success: true, shop, products });
  } catch (error) {
    console.error("[storefront GET] error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت اطلاعات فروشگاه" },
      { status: 500 }
    );
  }
}
