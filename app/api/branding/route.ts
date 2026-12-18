import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBrandingSettings } from "@/lib/system-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * پیش‌فرض‌های نهایی برند (REBRAND رنتال) — فقط وقتی هیچ مقدار DB وجود نداشته
 * باشد استفاده می‌شوند. رفتار override دیتابیس دست‌نخورده باقی می‌ماند: هر کلیدی
 * که سوپرادمین در تنظیمات برندینگ ذخیره کرده باشد، بر این مقادیر اولویت دارد.
 * (FIX F4-1: پیش‌فرض قدیمی «افق پلاس / ofoghplus.ir» به رنتال / rentalos.ir
 * تغییر کرد و ایمیل پشتیبانی پیش‌فرض support@rentalos.ir شد.)
 */
const RENTAL_OS_FALLBACK = {
  appName: "رنتال",
  siteName: "رنتال | سیستم‌عامل مدیریت اجاره تجهیزات",
  domain: "rentalos.ir",
  supportEmail: "support@rentalos.ir",
};

/** کلید اختیاری override ایمیل پشتیبانی در SystemSettings — v5-b: به SETTING_KEYS منتقل شد */
const SUPPORT_EMAIL_KEY = "branding_support_email";

/** HERO-VIDEO (v72): ویدیوی دموی ۹۰ثانیه‌ای هیرو — از پنل سوپرادمین قابل تنظیم است.
 *  کلید: hero_demo_video_url → آدرس mp4/webm آپلودشده (مثلاً /uploads/hero-demo.mp4)
 *  یا لینک بیرونی. اگر تنظیم نشده باشد دکمهٔ «تماشای دمو» به دموی زنده می‌رود. */
const HERO_DEMO_VIDEO_KEY = "hero_demo_video_url";

/**
 * GET /api/branding — برندینگ عمومی اپ (بدون احراز هویت)
 *
 * برای نمایش نام/لوگو/دامنه‌ی برند در کلاینت (هدر، فوتر، PWA).
 * مقادیر از SystemSettings خوانده می‌شوند (کش درون‌حافظه‌ای ۵ دقیقه‌ای
 * که پس از ذخیره‌ی سوپرادمین باطل می‌شود) و در نبودِ کلیدها، پیش‌فرض
 * رنتال / rentalos.ir / support@rentalos.ir برمی‌گردد. (REBRAND R14-A → F4)
 */
export async function GET() {
  try {
    const data = await getBrandingSettings();
    // لایهٔ fallback مسیری — اگر DB خالی/ناقص بود برند درست برگردد
    // (DB override همچنان اولویت دارد)
    const merged = {
      ...data,
      appName: data.appName?.trim() || RENTAL_OS_FALLBACK.appName,
      siteName: data.siteName?.trim() || RENTAL_OS_FALLBACK.siteName,
      domain: data.domain?.trim() || RENTAL_OS_FALLBACK.domain,
      supportEmail: RENTAL_OS_FALLBACK.supportEmail,
    };
    // override اختیاری ایمیل پشتیبانی از SystemSettings (کلید اختیاری — نبود = پیش‌فرض)
    try {
      const row = await db.systemSettings.findUnique({
        where: { key: SUPPORT_EMAIL_KEY },
        select: { value: true },
      });
      const v = row?.value?.trim();
      if (v) merged.supportEmail = v;
    } catch {
      // کلید اختیاری است — نبود جدول/رکورد مشکلی ایجاد نمی‌کند
    }
    // HERO-VIDEO (v72): ویدیوی دموی هیرو — عمومی و کش ۶۰ثانیه‌ای؛ کلاینت در نبودش
    // به رفتار قبلی (لینک دموی زنده) برمی‌گردد.
    try {
      const videoRow = await db.systemSettings.findUnique({
        where: { key: HERO_DEMO_VIDEO_KEY },
        select: { value: true },
      });
      const videoUrl = videoRow?.value?.trim();
      if (videoUrl) {
        (merged as Record<string, unknown>).demoVideoUrl = videoUrl;
      }
    } catch {
      /* کلید اختیاری — نبود آن یعنی دکمهٔ دمو همان لینک قبلی است */
    }
    return NextResponse.json(
      { success: true, data: merged },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("Public branding GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت برندینگ" },
      { status: 500 }
    );
  }
}
