import type { MetadataRoute } from "next";
import { DEFAULT_BRANDING, getBrandingSettings } from "@/lib/system-settings";

/**
 * /robots.txt — دستورالعمل‌های خزش موتورهای جستجو + موتورهای هوش مصنوعی (GEO)
 *
 * نکته: این فایل در مسیر `app/robots.ts` قرار دارد و Next.js به‌صورت خودکار
 * مسیر `/robots.txt` را به آن نگاشت می‌کند. اگر فایل استاتیک `public/robots.txt`
 * هم وجود داشته باشد، فایل داینامیک اینجا اولویت دارد.
 *
 * v35 (GEO): ربات‌های هوش مصنوعی به‌صورت صریح و مجاز معرفی می‌شوند تا در
 * پاسخ‌های AI (ChatGPT/Claude/Perplexity/Gemini) نام برند دقیق نقل شود:
 *   GPTBot, OAI-SearchBot (OpenAI) · ClaudeBot, Claude-Web (Anthropic)
 *   PerplexityBot · Google-Extended (Gemini) · CCBot (Common Crawl)
 *   Amazonbot · Applebot-Extended · cohere-ai
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  // دامنه از تنظیمات برندینگ سوپرادمین (وایت‌لیبل) — پس از تغییر دامنه،
  // sitemap و host همین‌جا هم به‌روز می‌شوند.
  let domain = DEFAULT_BRANDING.domain;
  try {
    domain = (await getBrandingSettings()).domain || DEFAULT_BRANDING.domain;
  } catch {
    // fallback به دامنه‌ی پیش‌فرض
  }
  const siteUrl = `https://${domain}`;

  // مسیرهای خصوصی — برای همهٔ خزنده‌ها ممنوع
  // FIX(T5-SEO): /app و /auth اضافه شدند — داشبورد SaaS و ورود/ثبت‌نام نباید
  // ایندکس شوند (محتوای پشت لاگین؛ قبلاً فقط /api و /portal بلاک بودند و
  // /app می‌توانست ایندکس شود). /admin هم محافظتی برای مسیر مدیریتی آینده.
  // FIX(H10): /download — صفحهٔ دانلود سورس (noindex متا دارد) هرگز نباید
  // خزش شود؛ Disallow در robots تضمین می‌کند خزنده‌ها اصلاً سراغش نروند.
  const disallowPrivate = ["/api/", "/portal/", "/uploads/", "/embed/", "/reset-password", "/superadmin", "/app", "/auth", "/admin", "/download"];

  // FIX(T5-SEO/لوگو→گوگل): استثنای لوگوی برند — فایل‌های لوگوی آپلودشدهٔ سوپرادمین
  // (public/uploads/logo-platform-*) برای خزنده‌ها آزاد می‌شوند تا:
  //  ۱) <img> لوگوی هدر (BrandMark) برای Googlebot-Image قابل خزش باشد؛
  //  ۲) Organization.logo در JSON-LD به URL قابل‌خزش اشاره کند (شرط رسمی گوگل
  //     برای نمایش لوگو در نتایج/Knowledge Panel).
  // بقیهٔ /uploads/ (رسیدها، تیکت‌ها، فاکتورها — دادهٔ حساس کاربران) بلاک می‌ماند.
  // قاعدهٔ robots گوگل: طولانی‌ترین قاعدهٔ منطبق برنده است → این Allow بر
  // Disallow: /uploads/ مقدم است.
  //
  // FIX(SEO-1/og-images): استثنای تصویر OG داینامیک — /api/og مقصدِ og:image و
  // Article.image (JSON-LD) در ده‌ها صفحه است؛ با Disallow: /api/ کلی،
  // Googlebot-Image تصویر مقاله را برای ریچ‌ریزالت نمی‌توانست بخزد. این مسیر
  // عمومی است (تولید PNG با title/description) و مانند استثنای لوگو آزاد می‌شود.
  // FIX(T15-SEO/robots-collision): قواعد Disallow به‌صورت پیشوندی تطبیق می‌یابند؛
  // «Disallow: /auth» صفحۀ عمومی /authors و «Disallow: /download» صفحۀ عمومی
  // /downloads را هم بلاک می‌کرد (هر دو در sitemap هستند → خطای «Submitted URL
  // blocked by robots.txt» در GSC). استثناهای صریح با قاعدهٔ «طولانی‌ترین قاعدهٔ
  // منطبق برنده است» (RFC 9309 / گوگل) این برخورد پیشوندی را رفع می‌کنند.
  // /apple-icon هم به‌خاطر «Disallow: /app» بلاک شده بود (آیکون iOS؛ مشابه استثنای لوگو).
  const allowPublic = [
    "/",
    "/uploads/logo-platform-",
    "/api/og",
    "/authors",
    "/downloads",
    "/apple-icon",
  ];

  return {
    rules: [
      {
        // همهٔ خزنده‌ها — دسترسی کامل به محتوای عمومی (+ استثنای لوگوی برند)
        userAgent: "*",
        allow: allowPublic,
        disallow: disallowPrivate,
      },
      {
        // ─── ربات‌های هوش مصنوعی (GEO — Generative Engine Optimization) ───
        // به‌صورت صریح مجاز اعلام می‌شوند؛ محتوای بلاگ برای نقل‌قول آزاد است (llms.txt)
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "ClaudeBot",
          "Claude-Web",
          "Claude-SearchBot",
          "PerplexityBot",
          "Perplexity-User",
          "Google-Extended",
          "CCBot",
          "Amazonbot",
          "Applebot-Extended",
          "cohere-ai",
        ],
        // FIX(SEO-1/og-images): همان استثناهای گروه * (لوگوی برند + تصویر OG)
        // تا ربات‌های AI هم لوگو/تصویر پیش‌نمایش نقل‌قول‌شده را ببینند.
        allow: allowPublic,
        disallow: disallowPrivate,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
