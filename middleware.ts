import { NextRequest, NextResponse } from "next/server";

/* ============================================================
 * middleware.ts — گیت ۳۰۷ واقعی برای /app (FIX PERF-6/F1)
 * ============================================================
 * ریشهٔ کرش لپ‌تاپ‌های ضعیف: گیت قبلاً داخل app/app/page.tsx بود که
 * async است و به‌خاطر استریم (loading.tsx ریشه) فقط meta-refresh تزریق
 * می‌کرد، نه ۳۰۷ واقعی؛ یعنی ناشناس با ?start=demo همچنان کل گراف
 * کامپایل AppShell (~۲.۵GB RAM / ~۱۸ ثانیه) را راه می‌انداخت — روی
 * سرور ۴GB یعنی OOM-kill و روی مرورگر ضعیف یعنی فریز.
 *
 * اینجا «قبل از رندر» تصمیم گرفته می‌شود:
 *  • بدون کوکیِ علامت + ?start=trial|demo|login → 307 به /auth?start=…
 *  • بدون کوکی + بدون start → 307 به / (لندینگ سبک)
 *  • با کوکی → عبور (اعتبارسنجی واقعی توکن سمت کلاینت/مانع بعدی است؛
 *    این کوکی فقط علامت است و جعلش دسترسی‌ای نمی‌دهد)
 * ============================================================ */

const AUTH_COOKIE_NAME = "rentalos_has_token";

export function middleware(req: NextRequest) {
  const { pathname, searchParams, origin } = req.nextUrl;

  // فقط مسیر اپ — بقیه صفحات عمومی‌اند
  if (pathname !== "/app") return NextResponse.next();

  const authed = req.cookies.get(AUTH_COOKIE_NAME)?.value === "1";
  if (authed) return NextResponse.next();

  const start = searchParams.get("start");
  if (start === "trial" || start === "demo" || start === "login") {
    return NextResponse.redirect(`${origin}/auth?start=${start}`, 307);
  }
  return NextResponse.redirect(`${origin}/`, 307);
}

export const config = {
  matcher: ["/app"],
};
