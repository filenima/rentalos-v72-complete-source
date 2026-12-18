import type { MetadataRoute } from "next";
import { getBrandingSettings } from "@/lib/system-settings";

/**
 * /manifest.webmanifest — PWA manifest داینامیک
 *
 * این فایل توسط Next.js App Router در مسیر `/manifest.webmanifest` سرو می‌شود.
 * FIX(v4): کامنت قبلی ادعای وجود `public/manifest.json` می‌کرد که واقعیت نداشت
 * (404) — layout.tsx فقط به `/manifest.webmanifest` ارجاع می‌دهد.
 *
 * این نسخه شامل فیلدهای کامل‌تر برای PWA مدرن است: shortcuts، categories،
 * screenshots، display_override و i18n.
 * نام برند (name/short_name) از تنظیمات برندینگ سوپرادمین خوانده می‌شود
 * (کش درون‌حافظه‌ای ۵ دقیقه‌ای — پس از ذخیره‌ی برندینگ باطل می‌شود).
 */
export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
 let appName = "رنتال"; // REBRAND(رنتال): برند فعلی — سیستم‌عامل اجاره تجهیزات
 try {
 const branding = await getBrandingSettings();
 appName = branding.appName;
 } catch {
 // fallback به نام پیش‌فرض
 }
 return {
 id: "/",
 name: `${appName} — سیستم‌عامل مدیریت اجاره تجهیزات`,
 short_name: appName,
 description:
 "نرم‌افزار مدیریت اجاره تجهیزات — رزرو، قرارداد، ودیعه، تحویل و بازگشت، تعمیرات و بهره‌وری سرمایه با پشتیبانی فارسی و ۷ روز تست رایگان",
 lang: "fa",
 dir: "rtl",
 start_url: "/?source=pwa",
 scope: "/",
 display: "standalone",
 display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
 background_color: "#fafafa",
 theme_color: "#0d9488", /* REBRAND(رنتال): تیل — رنگ اصلی برند */
 orientation: "any",
 prefer_related_applications: false,
 categories: ["business", "productivity", "rental"],
 // FIX(T5-SEO/لوگو→گوگل): آیکون‌های PWA به فاوآیکون داینامیک /icon اشاره می‌کنند
 // (app/icon.tsx) که «لوگوی آپلودشدهٔ سوپرادمین» را سرو می‌کند و در نبودش به
 // نشان پیش‌فرض رنتال برمی‌گردد — آیکون نصب PWA همیشه هم‌هویت با برند
 // و فاوآیکون نتایج گوگل است. type حذف شد تا MIME واقعی پاسخ ملاک باشد
 // (لوگو می‌تواند PNG/JPEG/WebP/GIF باشد؛ توصیه: PNG مربعی 512).
 icons: [
 { src: "/icon", sizes: "192x192", purpose: "any" },
 { src: "/icon", sizes: "512x512", purpose: "any" },
 { src: "/icon", sizes: "512x512", purpose: "maskable" },
 ],
 shortcuts: [
 {
 name: "داشبورد",
 short_name: "داشبورد",
 description: "نمای کلی ناوگان، رزروها و درآمد اجاره",
 url: "/?module=dashboard",
 icons: [{ src: "/icon", sizes: "192x192" }],
 },
 {
 name: "رزرو جدید",
 short_name: "رزرو",
 description: "ثبت رزرو و قرارداد اجارهٔ جدید",
 url: "/?module=reservations",
 icons: [{ src: "/icon", sizes: "192x192" }],
 },
 {
 name: "بلاگ",
 short_name: "بلاگ",
 description: "مقالات مدیریت اجاره تجهیزات",
 url: "/blog",
 icons: [{ src: "/icon", sizes: "192x192" }],
 },
 ],
 // FIX(v36-PWA): بخش screenshots حذف شد — قبلاً icon-512.png (مربع) با
 // form_factor="wide" معرفی می‌شد که نسبت نامعتبر است و نصب PWA را در
 // لینت manifest کم می‌کرد. تا اسکرین‌شات واقعی (نسبت‌دار) تهیه شود، این
 // فیلد اصلاً ارسال نمی‌شود.
 };
}
