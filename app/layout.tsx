import type { Metadata, Viewport } from "next";
import { Vazirmatn, JetBrainsMono } from "@/lib/fonts";
import "./globals.css";
import { AppProviders } from "@/components/app-providers";
// v16 — لانچر شناور «برترین تم‌های سال» (فقط مسیرهای عمومی/لندینگ؛ در /app مخفی)
import { StructuredData } from "@/components/seo/structured-data";
import { DEFAULT_BRANDING, getBrandingSettings } from "@/lib/system-settings";

// ============ Metadata ============
// متادیتای داینامیک — نام برند و دامنه از تنظیمات برندینگ (پنل سوپرادمین)
// خوانده می‌شود؛ در نبود تنظیمات، پیش‌فرض «رنتال» / rentalos.ir برمی‌گردد.
const SITE_DESCRIPTION =
 "سیستم‌عامل مدیریت اجاره تجهیزات — تقویم موجودی، رزرو، قرارداد دیجیتال، ودیعه و خسارت، تعمیرات و محاسبه بهره‌وری سرمایه هر دستگاه. ۷ روز رایگان تست کنید، بدون نیاز به کارت بانکی.";
// تصویر OG ایستا (PNG 1200×630) — شبکه‌های اجتماعی SVG را پشتیبانی نمی‌کنند.
// نسخه داینامیک با متن اختصاصی هر صفحه: /api/og (خروجی PNG)
const OG_IMAGE = "/og-image.png";

export async function generateMetadata(): Promise<Metadata> {
 let appName = DEFAULT_BRANDING.appName;
 let domain = DEFAULT_BRANDING.domain;
 try {
 const branding = await getBrandingSettings();
 appName = branding.appName;
 domain = branding.domain;
 } catch {
 // fallback به پیش‌فرض «رنتال» (rentalos.ir)
 }
 const siteUrl = `https://${domain}`;
 const siteTitle = `${appName} | سیستم‌عامل مدیریت اجاره تجهیزات`;
 return {
 metadataBase: new URL(siteUrl),
 title: { default: siteTitle, template: `%s | ${appName}` },
 description: SITE_DESCRIPTION,
 applicationName: appName,
 keywords: [
 "اجاره تجهیزات",
 "نرم افزار اجاره",
 "مدیریت اجاره تجهیزات",
 "رزرو تجهیزات",
 "قرارداد اجاره",
 "اجاره ماشین‌آلات",
 "اجاره ژنراتور",
 "اجاره بالابر",
 "اجاره دوربین",
 "مدیریت انبار اجاره",
 "ودیعه و خسارت",
 "تعمیرات تجهیزات",
 "رنتال",
 "اجاره صنعتی",
 appName,
 ],
 authors: [{ name: appName, url: siteUrl }],
 creator: appName,
 publisher: appName,
 manifest: "/manifest.webmanifest",
 appleWebApp: { capable: true, title: appName, statusBarStyle: "default" },
 icons: {
 // FIX(T5-SEO/لوگو→گوگل): آیکون‌ها به مسیرهای «داینامیک» لوگوی برند اشاره می‌کنند —
 // app/icon.tsx (فاوآیکون /icon) و app/apple-icon.tsx (apple-touch-icon /apple-icon)
 // لوگوی آپلودشدهٔ سوپرادمین (branding_logo_url) را سرو می‌کنند و در نبودش به
 // نشان پیش‌فرض رنتال برمی‌گردند. قبلاً SVG های ایستا معرفی می‌شدند و
 // لوگوی آپلودشده هرگز به مرورگر/نتایج گوگل نمی‌رسید (شکایت مکرر مالک).
 // type عمداً اعلام نمی‌شود تا Content-Type واقعی پاسخ (PNG/JPEG/WebP لوگو)
 // ملاک مرورگر باشد؛ فقط یک فاوآیکون مرجع = سیگنال یکدست برای گوگل.
 icon: [{ url: "/icon", sizes: "512x512" }],
 apple: [{ url: "/apple-icon", sizes: "180x180" }],
 shortcut: [{ url: "/icon" }],
 },
 alternates: {
 canonical: "/",
 types: { "application/rss+xml": [{ url: "/rss.xml", title: `بلاگ ${appName}` }] },
 // نکته سئو: سایت تک‌زبانه است — hreflang (alternates.languages) لازم نیست
 // و باعث تولید لینک‌های تکراری در همه صفحات می‌شد؛ حذف شد.
 },
 openGraph: {
 type: "website",
 locale: "fa_IR",
 alternateLocale: ["en_US"],
 url: siteUrl,
 siteName: appName,
 title: siteTitle,
 description: SITE_DESCRIPTION,
 images: [
 {
 url: OG_IMAGE,
 width: 1200,
 height: 630,
 alt: `${appName} — سیستم‌عامل مدیریت اجاره تجهیزات در ایران`,
 type: "image/png",
 },
 ],
 },
 twitter: {
 card: "summary_large_image",
 title: siteTitle,
 description: SITE_DESCRIPTION,
 images: [OG_IMAGE],
 creator: "@rentalos",
 },
 robots: {
 index: true,
 follow: true,
 nocache: false,
 googleBot: {
 index: true,
 follow: true,
 "max-image-preview": "large",
 "max-snippet": -1,
 "max-video-preview": -1,
 },
 },
 category: "business",
 formatDetection: {
 telephone: false,
 address: false,
 email: false,
 },
 };
}

export const viewport: Viewport = {
 themeColor: [
 { media: "(prefers-color-scheme: light)", color: "#ffffff" },
 { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
 ],
 width: "device-width",
 initialScale: 1,
 maximumScale: 5,
 colorScheme: "light dark",
};

// ============ Root Layout ============
// نکته سئو: لینک‌های hreflang دستی حذف شدند — سایت تک‌زبانه (fa) است و
// تکرار hreflang در تمام صفحات سیگنال منفی داشت.

export default async function RootLayout({ children }: { children: React.ReactNode }) {
 // v60: CSS تم‌های سفارشی مدیر — [data-theme="custom-*"] (کش ۶۰ ثانیه)
 let customThemesCss = "";
 try {
  const { getCustomThemesCssForLayout } = await import("@/lib/custom-themes-server");
  customThemesCss = await getCustomThemesCssForLayout();
 } catch { /* بدون تم سفارشی */ }
 return (
 <html lang="fa" dir="rtl" suppressHydrationWarning className="scroll-smooth">
 <head>
 {/* CWV(v38): prefetch مسیرهای داغ — لندینگ بیشترین کلیک را به /pricing و
  * /blog می‌فرستد؛ prefetch مرورگر، ناوبری پرترافیک را تا حد زیادی آنی
  * می‌کند (LCP/INP سفر خرید بهتر). فقط روی مسیرهای پُرکلیک — نه همه‌جا.
  */}


 {/*
  * FIX(v36-offline): preconnect/dns-prefetch به fonts.googleapis.com حذف شد —
  * فونت‌ها (Vazirmatn) کاملاً self-host با next/font هستند و هیچ درخواستی به
  * گوگل نمی‌رود؛ این دو خط فقط یک وابستگی آنلاین نمایشی بودند.
  * FIX(v36-PWA): ثبت SW یکسان‌سازی شد — فقط ServiceWorkerRegister (داخل
  * AppProviders با purge در dev + toast به‌روزرسانی) فعال است؛ PwaRegister
  * دوم (ثبت دوبله/رقابتی) از layout حذف شد.
  */}
 {/*
  * Anti-Flash برای محتوای SEO سرور-رندرشده (SeoHero):
  * این اسکریپت قبل از رندر body اجرا می‌شود و کلاس js-enabled را به <html>
  * اضافه می‌کند؛ CSS مربوطه (#seo-hero gate) بلافاصله محتوای متنی سئو را
  * برای کاربران JS-دار می‌پوشاند تا «متن خام» قبل از mount شدن اپ دیده نشود.
  * اگر ظرف ۱۵ ثانیه محتوای کلاینت mount نشود (خطای JS)، کلاس حذف می‌شود
  * و محتوای سروری به‌عنوان fallback نمایش داده می‌شود.
  */}
 <script
 dangerouslySetInnerHTML={{
 __html: `(function(){try{var d=document.documentElement;d.classList.add('js-enabled');setTimeout(function(){if(!document.querySelector("section#hero, aside[data-tour='sidebar']")){d.classList.remove('js-enabled');}},15000);}catch(e){}})();`,
 }}
 />
 {/* FIX(v63-returning-admin — کاربرِ برگشتی از پنل حذف می‌شد):
  * میدل‌ورِ /app فقط با کوکیِ علامتِ rentalos_has_token عبور می‌دهد؛
  * اگر توکنِ واقعی در localStorage هست ولی کوکی پاک/منقضی شده (پاک‌شدن
  * موقت، ری‌استارت مرورگر بعد از پاک‌شدن کوکی، یا clearAuthCookie بعد
  * از یک خطای گذرا)، کاربرِ «لاگین‌شده» برای همیشه به لندینگ پرتاب
  * می‌شد و مسیر بازگشت به پنل نداشت. این اسکریپت در هر صفحه، اگر
  * توکن معتبر موجود بود، کوکیِ علامت را دوباره می‌نشیند — امنیت هم
  * حفظ می‌شود چون کوکی فقط «علامت» است و خودِ توکن در localStorage
  * توسط AppShell اعتبارسنجی می‌شود. */}
 <script
 dangerouslySetInnerHTML={{
 __html: `(function(){try{if(localStorage.getItem('hoshhesab_user_token')||localStorage.getItem('hoshhesab_admin_token')){document.cookie='rentalos_has_token=1; path=/; max-age=2592000; SameSite=Lax';}}catch(e){}})();`,
 }}
 />
 {/*
  * v32-E: تشخیص مرورگر قدیمی / سخت‌افزار ضعیف — ES5 خالص (بدون const/arrow)
  * تا روی قدیمی‌ترین مرورگرها هم اجرا شود. اگر مرورگر @layer یا color-mix
  * ندارد → legacy-mode (متن‌های درشت‌تر، بدون بلور) + بنر راهنمای به‌روزرسانی.
  * SPEED-SWEEP(F3) + PERF(3-FIX/fix2): lite-mode = deviceMemory≤6 OR
  * cores≤4 (فقط اگر API گزارش داده باشد) OR mobile UA OR pointer:coarse on
  * Android≤8 OR connection.saveData — only heavy effects disabled, never
  * content. ES5, sync, no timers. دستگاه‌های قوی (RAM≥8 / cores≥8) دقیقاً
  * مثل قبل بدون lite-mode می‌مانند.
  */}
 <script
 dangerouslySetInnerHTML={{
 __html: `(function(){
try{
var d=document.documentElement,modern=false,layerOk=false;
try{modern=!!(window.CSS&&CSS.supports&&CSS.supports('color','color-mix(in srgb, red 50%, transparent)'));}catch(e){modern=false;}
try{var s=document.createElement('style');s.textContent='@layer hooshcheck {}';document.head.appendChild(s);layerOk=!!(s.sheet&&s.sheet.cssRules&&s.sheet.cssRules.length>0);document.head.removeChild(s);}catch(e){layerOk=false;}
if(!modern||!layerOk){d.classList.add('legacy-mode');}
var mem=navigator.deviceMemory||0,cores=navigator.hardwareConcurrency||4,hc=navigator.hardwareConcurrency||0,ua=navigator.userAgent||'',coarse=false;
try{coarse=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);}catch(e){coarse=false;}
var av=0,ai=ua.indexOf('Android');if(ai>=0){av=parseInt(ua.slice(ai+8),10)||0;}
var saveData=false;try{var conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection||null;if(conn&&conn.saveData===true){saveData=true;}}catch(e){saveData=false;}
if((mem>0&&mem<=6)||(hc>0&&hc<=4)||cores<=2||/Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua)||(coarse&&av>0&&av<=8)||saveData){d.classList.add('lite-mode');}
}catch(e){}
})();
(function(){
function showBanner(){
try{
if(!document.documentElement.classList.contains('legacy-mode'))return;
var dismissed=false;
try{dismissed=localStorage.getItem('hoosh_legacy_dismissed')==='1';}catch(e){}
if(dismissed)return;
var b=document.createElement('div');
b.id='hoosh-legacy-banner';
b.setAttribute('dir','rtl');
b.setAttribute('role','alert');
b.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#7A4E00;color:#fff;font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:1.7;padding:10px 16px;text-align:center;box-shadow:0 -2px 10px rgba(0,0,0,.3)';
b.innerHTML='مرورگر شما قدیمی است و سامانه را ناقص نمایش می‌دهد. برای کارکرد کامل و سریع‌تر، مرورگر جدید نصب کنید: ';
var a=document.createElement('a');
a.href='https://www.google.com/chrome/';
a.target='_blank';
a.rel='noopener noreferrer';
a.style.cssText='color:#fff;font-weight:bold;text-decoration:underline;margin:0 6px';
a.innerHTML='دانلود Chrome جدید';
b.appendChild(a);
var x=document.createElement('button');
x.innerHTML='✕ بستن';
x.style.cssText='background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:6px;padding:3px 10px;margin-inline-start:12px;cursor:pointer;font-family:inherit;font-size:12px';
x.onclick=function(){try{localStorage.setItem('hoosh_legacy_dismissed','1');}catch(e){}if(b.parentNode){b.parentNode.removeChild(b);}};
b.appendChild(x);
document.body.appendChild(b);
}catch(e){}
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',showBanner);}else{showBanner();}
})();`,
 }}
 />
 {/* v60: تم‌های سفارشی مدیر — پیش از هر محتوایی تزریق می‌شود تا فلش رنگ نباشد */}
 {customThemesCss ? (
  <style id="custom-themes-css" dangerouslySetInnerHTML={{ __html: customThemesCss }} />
 ) : null}
 </head>
 <body className={`${Vazirmatn.variable} ${JetBrainsMono.variable} font-sans antialiased`}>
 {/* HUNT-1/P3-fix: بدون JS، بخش‌های Reveal (data-rv=out → opacity:0) همیشه
     مخفی می‌ماندند و کرالر/کاربر بدون‌جاوااسکریپت صفحهٔ خالی می‌دید. */}
 <noscript>
  <style>{`[data-rv="out"]{opacity:1 !important;transform:none !important}`}</style>
 </noscript>
 <AppProviders>
 {children}
 </AppProviders>
 {/* JSON-LD Structured Data — سراسری */}
 <StructuredData />
 {/* Global ChunkLoadError auto-recovery — SPEED-SWEEP(F3): per-chunk
     sessionStorage guard (هر chunk فقط یک reload در هر session) + debounce
     خطاهای همزمان + سقف کل ۳ بار → حلقهٔ reload ناممکن است. */}
 <script
 dangerouslySetInnerHTML={{
 __html: `(function(){
 try {
 var PREFIX = 'hoshhesab_chunk_reloaded__';
 var MAX_TOTAL = 3;
 var scheduled = false;
 function cid(m){
 m = String(m || '');
 var k = m.toLowerCase().lastIndexOf('chunk');
 var s = (k >= 0 ? m.slice(k + 5) : m).replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 48);
 return s || 'unknown';
 }
 function isChunkErr(msg){
 if(!msg) return false;
 var m = String(msg);
 return m.indexOf('ChunkLoadError') >= 0 || m.indexOf('Failed to load chunk') >= 0 || m.indexOf('Loading chunk') >= 0 || m.indexOf('Loading CSS chunk') >= 0;
 }
 function total(){
 try { var n = 0, key; for (key in sessionStorage) { if (String(key).indexOf(PREFIX) === 0) n++; } return n; } catch(e){ return 0; }
 }
 function tryReload(msg){
 if (scheduled) return;
 var id = cid(msg);
 try { if (sessionStorage.getItem(PREFIX + id)) return; } catch(e){}
 if (total() >= MAX_TOTAL) return;
 scheduled = true;
 try { sessionStorage.setItem(PREFIX + id, '1'); } catch(e){}
 setTimeout(function(){ try { window.location.reload(); } catch(e){} }, 300);
 }
 window.addEventListener('error', function(e){
 try {
 var em = (e && e.error && e.error.message) || '';
 var m0 = (e && e.message) || '';
 if (isChunkErr(m0) || isChunkErr(em)) tryReload(em || m0);
 } catch(_) {}
 });
 window.addEventListener('unhandledrejection', function(e){
 try {
 var r = e && e.reason;
 var msg = (r && (r.message || (r.toString && r.toString()))) || '';
 if (isChunkErr(msg)) tryReload(msg);
 } catch(_) {}
 });
 } catch(_) {}
 })();`,
 }}
 />
 </body>
 </html>
 );
}
