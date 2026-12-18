import { NextRequest, NextResponse } from "next/server";

/**
 * FIX(H5-sweep): بعضی ابزارها/کاربران مسیر استانداردِ قدیمی `/manifest` را
 * درخواست می‌کنند و ۴۰۴ می‌گرفتند؛ درحالی‌که مانیفست واقعی PWA (تولیدشده از
 * app/manifest.ts) فقط در `/manifest.webmanifest` سرو می‌شود و layout.tsx هم
 * به همان اشاره می‌کند. این ریدایرکت دائمی ۳۰۸ مسیرِ سفارشی‌مانده را به
 * مانیفست واقعی می‌برد تا هیچ سطح ۴۰۴ برای PWA باقی نماند.
 */
export function GET(req: NextRequest) {
  return NextResponse.redirect(
    new URL("/manifest.webmanifest", req.url),
    308
  );
}
