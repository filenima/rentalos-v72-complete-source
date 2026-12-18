import { NextRequest, NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import * as React from "react";
import { readFile } from "fs/promises";
import path from "path";
// HUNTER-1 (SEO/REBRAND): برند OG داینامیک از تنظیمات برندینگ (وایت‌لیبل)
import { DEFAULT_BRANDING, getBrandingSettings } from "@/lib/system-settings";

export const runtime = "nodejs";

/**
 * GET /api/og — تولید داینامیک OG image به‌صورت PNG (satori/next-og)
 * =====================================================================
 * نکات سئو:
 * - خروجی PNG است (image/png) — SVG در شبکه‌های اجتماعی (توییتر، تلگرام،
 * لینکدین و...) پشتیبانی نمی‌شود و قبلاً تصویر پیش‌نمایشی نمایش داده نمی‌شد.
 * - فونت Vazirmatn (نسخه TTF کامل — عربی + لاتین) از assets/og-fonts
 * خوانده می‌شود؛ satori فقط TTF/OTF می‌پذیرد (WOFF2 پشتیبانی نمی‌شود)
 * تا متن فارسی با شکل‌دهی صحیح (حروف چسبیده) رندر شود.
 *
 * پارامترها:
 * - title (الزامی — پیش‌فرض «رنتال»)
 * - description (اختیاری)
 * - type: blog | landing | default — هر مقدار دیگری که صفحات می‌فرستند
 *   (city، listing، industry، tax، tutorial، local، case-study، article،
 *   compare، seo، bank، report و...) به قالب default سقوط می‌کند
 *   (عنوان + توضیح)؛ یعنی بدون شاخهٔ اختصاصی هم تصویر معتبر تولید می‌شود.
 * - category (اختیاری — فقط blog)
 * - date (اختیاری — فقط blog)
 */

type SatoriFont = {
 name: string;
 data: Buffer;
 weight: 400 | 700;
 style: "normal";
};

let fontsCache: SatoriFont[] | null = null;

async function loadFonts(): Promise<SatoriFont[]> {
 if (fontsCache) return fontsCache;
 const dir = path.join(process.cwd(), "assets", "og-fonts");
 const [regular, bold] = await Promise.all([
 readFile(path.join(dir, "Vazirmatn-Regular.ttf")),
 readFile(path.join(dir, "Vazirmatn-Bold.ttf")),
 ]);
 fontsCache = [
 { name: "Vazirmatn", data: regular, weight: 400, style: "normal" },
 { name: "Vazirmatn", data: bold, weight: 700, style: "normal" },
 ];
 return fontsCache;
}

// رنگ‌های برند
const C = {
 ink: "#0f172a",
 gray: "#475569",
 subtle: "#6b7280",
 brand: "#0d9488",
 brandLight: "#6366f1",
 bgA: "#ffffff",
 bgB: "#eef2ff",
 badgeBg: "#eef2ff",
 badgeBorder: "#c7d2fe",
};

export async function GET(req: NextRequest) {
 try {
 const { searchParams } = new URL(req.url);
 const title = searchParams.get("title") || "رنتال"; // FIX(v2-seo): برند قدیمی
 const description = searchParams.get("description") || "";
 const type = searchParams.get("type") || "default";
 const category = searchParams.get("category");
 const date = searchParams.get("date");
 // FIX(SEO-v66 — OG اختصاصی هر شهر): نام شهر/استان برای قالب city
 const cityName = searchParams.get("city") || "";
 const provinceName = searchParams.get("province") || "";

 // HUNTER-1 (SEO/REBRAND): برند OG از تنظیمات برندینگ — قبلاً «هوش» (برند
 // قدیمی حسابداری) هاردکد بود و همهٔ تصاویر اشتراکی برند اشتباه نشان می‌دادند.
 let appName = DEFAULT_BRANDING.appName;
 try {
 appName = (await getBrandingSettings()).appName || DEFAULT_BRANDING.appName;
 } catch {
 // fallback به برند پیش‌فرض «رنتال»
 }
 const brandTagline = "سیستم‌عامل مدیریت اجاره تجهیزات";

 const fonts = await loadFonts();
 const el = React.createElement;

 // ---------- برند (هدر) ----------
 const brand = el(
 "div",
 {
 style: {
 display: "flex",
 flexDirection: "row-reverse", // RTL
 alignItems: "center",
 gap: "18px",
 marginBottom: "48px",
 },
 },
 el(
 "div",
 {
 style: {
 width: 68,
 height: 68,
 borderRadius: 18,
 backgroundImage: `linear-gradient(135deg, ${C.brand} 0%, ${C.brandLight} 100%)`,
 display: "flex",
 alignItems: "center",
 justifyContent: "center",
 color: "#ffffff",
 fontSize: 36,
 fontWeight: 700,
 },
 },
 (appName.trim().charAt(0) || "R")
 ),
 el(
 "div",
 { style: { display: "flex", flexDirection: "column" } },
 el(
 "div",
 { style: { fontSize: 30, fontWeight: 700, color: "#1e1b4b", textAlign: "right" } },
 appName
 ),
 el(
 "div",
 { style: { fontSize: 16, color: C.subtle, textAlign: "right", marginTop: 2 } },
 brandTagline
 )
 )
 );

 // ---------- بدنه بر اساس نوع ----------
 let body: React.ReactNode;
 let bgOverride: string | null = null;
 let accentOverride: string | null = null;

 if (type === "blog") {
 const catLabel = category || "مقاله";
 body = el(
 "div",
 { style: { display: "flex", flexDirection: "column", flex: 1 } },
 el(
 "div",
 {
 style: {
 display: "flex",
 alignSelf: "flex-start",
 padding: "8px 22px",
 borderRadius: 999,
 backgroundColor: C.badgeBg,
 border: `1px solid ${C.badgeBorder}`,
 color: C.brand,
 fontSize: 16,
 fontWeight: 700,
 marginBottom: 26,
 },
 },
 catLabel
 ),
 el(
 "div",
 {
 style: {
 fontSize: 52,
 fontWeight: 700,
 color: C.ink,
 textAlign: "right",
 lineHeight: 1.35,
 maxWidth: 1040,
 },
 },
 title
 ),
 description
? el(
 "div",
 {
 style: {
 fontSize: 24,
 color: C.gray,
 textAlign: "right",
 lineHeight: 1.6,
 marginTop: 22,
 maxWidth: 1000,
 },
 },
 description
 )
: null,
 date
? el(
 "div",
 { style: { fontSize: 18, color: C.subtle, marginTop: "auto", textAlign: "right" } },
 date
 )
: null
 );
 } else if (type === "landing") {
 body = el(
 "div",
 { style: { display: "flex", flexDirection: "column", flex: 1 } },
 el(
 "div",
 {
 style: {
 fontSize: 62,
 fontWeight: 700,
 color: C.ink,
 textAlign: "right",
 lineHeight: 1.3,
 maxWidth: 1040,
 },
 },
 title
 ),
 description
? el(
 "div",
 {
 style: {
 fontSize: 28,
 color: C.gray,
 textAlign: "right",
 lineHeight: 1.6,
 marginTop: 24,
 maxWidth: 1000,
 },
 },
 description
 )
: null,
 el(
 "div",
 {
 style: {
 display: "flex",
 alignSelf: "flex-start",
 marginTop: "auto",
 padding: "14px 34px",
 borderRadius: 14,
 backgroundImage: `linear-gradient(90deg, ${C.brand} 0%, ${C.brandLight} 100%)`,
 color: "#ffffff",
 fontSize: 22,
 fontWeight: 700,
 },
 },
 "شروع رایگان ۷ روزه"
 )
 );
 } else if (type === "city" && cityName) {
 // ---------- قالب اختصاصی شهر (SEO-v66) ----------
 // هر شهر تصویر OG متمایز می‌گیرد: ۶ پالت رنگی + ۲ چیدمان، انتخاب‌شدهٔ
 // قطعی با hash نام شهر (همیشه یکسان برای همان شهر، متفاوت بین شهرها).
 // هدف: CTR بالاتر در نتایج گوگل/شبکه‌های اجتماعی (+~۲۰٪ با تصویر یونیک).
 let h = 0;
 for (let i = 0; i < cityName.length; i++) h = (h * 31 + cityName.charCodeAt(i)) >>> 0;
 const palettes = [
 { a: "#0d9488", b: "#0f766e", bgA: "#ffffff", bgB: "#ccfbf1", chipBg: "#f0fdfa" }, // فیروزه‌ای
 { a: "#b45309", b: "#92400e", bgA: "#ffffff", bgB: "#fef3c7", chipBg: "#fffbeb" }, // کهربایی
 { a: "#7c3aed", b: "#6d28d9", bgA: "#ffffff", bgB: "#ede9fe", chipBg: "#f5f3ff" }, // بنفش
 { a: "#db2777", b: "#be185d", bgA: "#ffffff", bgB: "#fce7f3", chipBg: "#fdf2f8" }, // سرخابی
 { a: "#059669", b: "#047857", bgA: "#ffffff", bgB: "#d1fae5", chipBg: "#ecfdf5" }, // زمردی
 { a: "#ea580c", b: "#c2410c", bgA: "#ffffff", bgB: "#ffedd5", chipBg: "#fff7ed" }, // نارنجی
 ];
 const pal = palettes[h % palettes.length];
 const layoutAlt = Math.floor(h / 6) % 2 === 1;
 const cityChips = ["تقویم اجاره بدون تکراری", "قرارداد + ودیعه", "تحویل و تعمیرات"];
 body = el(
 "div",
 { style: { display: "flex", flexDirection: "column", flex: 1 } },
 el(
 "div",
 {
 style: {
 display: "flex",
 alignSelf: "flex-start",
 alignItems: "center",
 gap: "10px",
 padding: "8px 22px",
 borderRadius: 999,
 backgroundColor: pal.chipBg,
 border: `1px solid ${pal.a}33`,
 color: pal.a,
 fontSize: 17,
 fontWeight: 700,
 marginBottom: 22,
 },
 },
 `📍 ${provinceName || "ایران"}`
 ),
 el(
 "div",
 {
 style: {
 fontSize: 56,
 fontWeight: 700,
 color: C.ink,
 textAlign: "right",
 lineHeight: 1.3,
 maxWidth: 1040,
 },
 },
 title
 ),
 description
 ? el(
 "div",
 {
 style: {
 fontSize: 25,
 color: C.gray,
 textAlign: "right",
 lineHeight: 1.6,
 marginTop: 20,
 maxWidth: 1000,
 },
 },
 description
 )
 : null,
 el(
 "div",
 {
 style: {
 display: "flex",
 flexDirection: "row-reverse",
 gap: "12px",
 marginTop: "auto",
 },
 },
 ...cityChips.map((c) =>
 el(
 "div",
 {
 style: {
 padding: "10px 20px",
 borderRadius: 12,
 backgroundColor: layoutAlt ? `${pal.a}11` : pal.bgB,
 border: `1px solid ${pal.a}30`,
 color: pal.b,
 fontSize: 17,
 fontWeight: 700,
 },
 },
 c
 )
 )
 )
 );
 // پالت شهر باید به پس‌زمینهٔ کلی هم برسد — متغیر bgOverride
 bgOverride = `linear-gradient(135deg, ${pal.bgA} 0%, ${pal.bgB} 100%)`;
 accentOverride = pal.a;
 } else {
 body = el(
 "div",
 { style: { display: "flex", flexDirection: "column", flex: 1 } },
 el(
 "div",
 {
 style: {
 fontSize: 54,
 fontWeight: 700,
 color: C.ink,
 textAlign: "right",
 lineHeight: 1.35,
 maxWidth: 1040,
 },
 },
 title
 ),
 description
? el(
 "div",
 {
 style: {
 fontSize: 26,
 color: C.gray,
 textAlign: "right",
 lineHeight: 1.6,
 marginTop: 22,
 maxWidth: 1000,
 },
 },
 description
 )
: null
 );
 }

 // ---------- فوتر ----------
 const footer = el(
 "div",
 {
 style: {
 display: "flex",
 flexDirection: "row-reverse",
 justifyContent: "space-between",
 alignItems: "center",
 marginTop: 40,
 borderTop: "1px solid #e2e8f0",
 paddingTop: 24,
 },
 },
 el(
 "div",
 { style: { fontSize: 20, color: C.subtle, fontWeight: 700 } },
 "rentalos.ir" // REBRAND(رنتال): دامنهٔ canonical برند
 ),
 el(
 "div",
 { style: { fontSize: 16, color: C.subtle, textAlign: "right" } },
 "رزرو و قرارداد اجاره | صورتحساب مودیان | اپ موبایل و PWA" // REBRAND(رنتال)
 )
 );

 const markup = el(
 "div",
 {
 style: {
 width: "100%",
 height: "100%",
 display: "flex",
 flexDirection: "column",
 padding: "64px 80px 48px 80px",
 backgroundImage: bgOverride ?? `linear-gradient(135deg, ${C.bgA} 0%, ${C.bgB} 100%)`,
 fontFamily: "Vazirmatn",
 color: C.ink,
 },
 },
 brand,
 body,
 footer
 );

 return new ImageResponse(markup, {
 width: 1200,
 height: 630,
 fonts,
 debug: false,
 });
 } catch (error) {
 console.error("OG image error:", error);
 return new NextResponse("Error generating OG image", { status: 500 });
 }
}
