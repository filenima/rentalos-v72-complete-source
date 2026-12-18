"use client";

import { usePathname } from "next/navigation";

/**
 * GatedProductJsonLd — گیت مسیر برای اسکیمای Product (S1-SEO)
 *
 * مشکل: اسکیمای Product+AggregateOffer قبلاً از StructuredData ریشه (layout)
 * روی «همهٔ» صفحات منتشر می‌شد — از جمله مقالات بلاگ. انتشار Product در
 * صفحات محتوایی/مقالاتی، سیگنال «کالا»ی تکراری برای گوگل است (entity dilution
 * + rich result بی‌ربط در نتایج مقاله).
 *
 * راه‌حل: چون StructuredData یک Server Component غیرهمگام است و pathname
 * سمت سرور در layout در دسترس نیست، این مرز کلاینت با usePathname فقط اجازهٔ
 * انتشار Product را روی مسیرهای تجاری می‌دهد:
 *   / (لندینگ) · /pricing · /compare-plans
 *
 * نکته SSR: usePathname در رندر سمت سرور کلاینت‌کامپوننت‌ها مقدار واقعی مسیر
 * را دارد → JSON-LD از همان HTML اولیه حذف/افزوده می‌شود (بدون فلش سمت کلاینت).
 */

/** مسیرهای مجاز برای انتشار اسکیمای Product — فقط صفحات تجاری */
const PRODUCT_ALLOWED_PATHS: ReadonlySet<string> = new Set([
 "/",
 "/pricing",
 "/compare-plans",
]);

export function GatedProductJsonLd({ data }: { data: object }) {
 const pathname = usePathname() ?? "/";
 if (!PRODUCT_ALLOWED_PATHS.has(pathname)) return null;
 return (
 <script
 type="application/ld+json"
 dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
 />
 );
}
