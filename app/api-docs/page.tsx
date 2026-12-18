/**
 * صفحه‌ی مستندات API (Swagger UI) برای رنتال
 * مسیر: /api-docs
 *
 * FIX(v36-offline): وابستگی به unpkg.com (CDN) حذف شد —
 *  ▸ CSS/JS سوئیگر از vendor محلی سرو می‌شود:
 *    public/api-docs/vendor/swagger-ui.css
 *    public/api-docs/vendor/swagger-ui-bundle.js
 *    (کپی‌شده از پکیج npm «swagger-ui-dist»)
 *  ▸ spec از فایل استاتیک /api-docs/openapi.json خوانده می‌شود
 * نتیجه: صفحه هم بدون اینترنت کامل باز می‌شود (فایل‌ها در precache سرویس‌ورکر
 * هستند) و هم دیگر CSP (script-src 'self') آن را بلاک نمی‌کند — قبلاً
 * swagger از CDN لود می‌شد که هم آنلاین-وابسته بود هم عملاً اجرا نمی‌شد.
 */
import type { Metadata } from 'next';
import { getBrandName, interpolateBrand } from '@/lib/brand-interpolate';

export async function generateMetadata(): Promise<Metadata> {
 const brand = await getBrandName();
 return {
  // نکته سئو: بدون برند — قالب layout یک‌بار «| رنتال» اضافه می‌کند
  title: 'مستندات API',
  description: interpolateBrand('Swagger UI برای API عمومی رنتال — OpenAPI 3 (رزرو، تجهیزات، قرارداد و مشتریان)', brand),
  // FIX(v2-seo): canonical ارثی از root layout («/») این صفحه را به هوم کانونیکال می‌کرد —
  // هر صفحهٔ ایندکس‌پذیر باید canonical خودش را داشته باشد.
  alternates: { canonical: '/api-docs' },
 };
}

export default async function ApiDocsPage() {
 const brand = await getBrandName();
 const swaggerHtml = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
 <meta charset="utf-8" />
 <meta name="viewport" content="width=device-width,initial-scale=1" />
 <title>مستندات API | رنتال</title>
 <link rel="stylesheet" href="/api-docs/vendor/swagger-ui.css" />
 <style>
 body { margin: 0; font-family: Vazirmatn, system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif; background: #f8fafc; }
.topbar { background: #0d9488; color: #fff; padding: 12px 20px; display: flex; align-items: center; gap: 12px; }
.topbar h1 { font-size: 18px; font-weight: 700; margin: 0; }
.topbar a { color: #ccfbf1; margin-inline-start: auto; text-decoration: none; font-size: 13px; }
.swagger-ui { max-width: 1200px; margin: 0 auto; background: #fff; min-height: calc(100vh - 56px); }
.swagger-ui.info { direction: rtl; }
 </style>
</head>
<body>
 <div class="topbar">
 <h1>مستندات API رنتال</h1>
 <a href="/">بازگشت به اپلیکیشن </a>
 </div>
 <div id="swagger-ui"></div>
 <script src="/api-docs/vendor/swagger-ui-bundle.js"></script>
 <script>
 window.onload = () => {
 window.ui = SwaggerUIBundle({
 url: '/api-docs/openapi.json',
 dom_id: '#swagger-ui',
 deepLinking: true,
 presets: [SwaggerUIBundle.presets.apis],
 layout: 'BaseLayout',
 docExpansion: 'list',
 defaultModelsExpandDepth: 1,
 persistAuthorization: true,
 requestSnippetsEnabled: true,
 });
 };
 </script>
</body>
</html>`;

 return (
 <div
 className="min-h-screen bg-slate-50"
 dangerouslySetInnerHTML={{ __html: interpolateBrand(swaggerHtml, brand) }}
 />
 );
}
