import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getStorefrontBySlug, getStorefrontProducts, decryptCardNumber, getTenantName } from "@/lib/storefront-auth";
import { formatCardNumberForDisplay, formatShebaForDisplay, type StorefrontProductDTO } from "@/lib/storefront";
import { getSiteUrl } from "@/lib/seo";
import { ShopPage } from "@/components/storefront/shop-page";

// هوش (R15-C) — صفحه‌ی عمومی فروشگاه آنلاین هر کسب‌وکار: /shop/[slug]
// Server Component: SEO کامل (generateMetadata + JSON-LD Store/LocalBusiness) و
// داده اولیه SSR برای مشتری؛ کامپوننت کلاینت فقط تعامل را اضافه می‌کند.

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * R15-G (T2/ایندکس): آدرس پایهٔ canonical از تنظیمات برندینگ (getSiteUrl —
 * همان منبع واحد sitemap/robots/llms.txt). قبلاً از هدر درخواست ساخته می‌شد که
 * در استقرار دودامنه (ofoghplus.ir + hoosh.nobatime.ir) یعنی canonical روی
 * هر هاست متفاوت و تقسیم سیگنال ایندکس؛ در سندباکس هم canonical به
 * localhost:3000 اشاره می‌کرد. حالا canonical همیشه دامنهٔ اصلی برند است.
 */
async function resolveBaseUrl(): Promise<string> {
  return (await getSiteUrl()).replace(/\/+$/, "");
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug).catch(() => null);
  if (!storefront || !storefront.isActive) {
    return {
      title: "فروشگاه یافت نشد",
      robots: { index: false, follow: false },
    };
  }

  const base = await resolveBaseUrl();
  const canonical = `${base}/shop/${storefront.slug}`;
  const title = storefront.seoTitle?.trim() || `${storefront.title} | ویترین رنتال`;
  const description =
    storefront.seoDescription?.trim() ||
    storefront.description?.trim() ||
    `خرید آنلاین از ${storefront.title} — ارسال سفارش با یک کلیک و پرداخت امن کارت‌به‌کارت.`;

  return {
    title,
    description,
    alternates: { canonical },
    // هر فروشگاه عمومی و ایندکس‌پذیر است (robots: index,follow)
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "fa_IR",
      siteName: storefront.title,
      url: canonical,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function StorefrontShopPage({ params }: PageProps) {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug);
  if (!storefront || !storefront.isActive) {
    notFound();
  }

  // شمارش بازدید — fire-and-forget (بدون بلاک رندر)
  void db.storefront
    .update({ where: { id: storefront.id }, data: { viewCount: { increment: 1 } } })
    .catch(() => {
      /* آمار بازدید بهترین تلاش است */
    });

  const products = await getStorefrontProducts(storefront.tenantId);
  const tenantName = await getTenantName(storefront.tenantId);
  const base = await resolveBaseUrl();
  const canonical = `${base}/shop/${storefront.slug}`;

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
    cardNumber: formatCardNumberForDisplay(decryptCardNumber(storefront.cardNumberEnc)),
    cardHolderName: storefront.cardHolderName,
    cardImage: storefront.cardImage,
    // v61: شبا برای واریز/ساتنا — به مشتری نمایش داده می‌شود
    sheba: formatShebaForDisplay(decryptCardNumber(storefront.shebaEnc)),
    tenantName,
  };

  // JSON-LD — LocalBusiness + Store (زیرنوع LocalBusiness) با geo و آدرس
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "Store"],
    name: storefront.title,
    url: canonical,
    description:
      storefront.seoDescription?.trim() ||
      storefront.description?.trim() ||
      `ویترین رنتال ${storefront.title}`,
  };
  if (storefront.phone) jsonLd.telephone = storefront.phone;
  if (storefront.address || storefront.city) {
    jsonLd.address = {
      "@type": "PostalAddress",
      ...(storefront.address ? { streetAddress: storefront.address } : {}),
      ...(storefront.city ? { addressLocality: storefront.city } : {}),
      addressCountry: "IR",
    };
  }
  if (typeof storefront.lat === "number" && typeof storefront.lng === "number") {
    jsonLd.geo = {
      "@type": "GeoCoordinates",
      latitude: storefront.lat,
      longitude: storefront.lng,
    };
  }
  if (products.length > 0) {
    jsonLd.itemListElement = products.slice(0, 20).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.name,
        ...(p.description ? { description: p.description } : {}),
        ...(p.imageUrl ? { image: p.imageUrl } : {}),
        offers: {
          "@type": "Offer",
          price: (Number(p.priceRial) / 10).toFixed(0), // تومان (schema price بدون واحد)
          priceCurrency: "IRR",
          availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
    }));
  }

  const serializedProducts: StorefrontProductDTO[] = products;

  // R15-G (T2/ایندکس): BreadcrumbList — مسیر ناوبری برای گوگل (rich result)
  // و پیوند ساخت‌یافته با صفحهٔ اصلی برند.
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: base || "/" },
      { "@type": "ListItem", position: 2, name: storefront.title, item: canonical },
    ],
  };

  return (
    <main className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <ShopPage slug={slug} initialShop={shop} initialProducts={serializedProducts} />
    </main>
  );
}
