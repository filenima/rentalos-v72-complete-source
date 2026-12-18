import { NextResponse } from "next/server";
import { getPlatformTheme, type PlatformThemeSetting } from "@/lib/system-settings";
import { DEFAULT_THEME_ID, THEME_IDS } from "@/lib/theme-registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/theme-default — تم پیش‌فرض پلتفرم (عمومی، بدون احراز هویت)
 *
 * v16 — کنترل سوپرادمین: سوپرادمین می‌تواند تم پیش‌فرضِ سایت و پنل کاربران را
 * از ۱۰ تم «برترین‌های سال» انتخاب کند یا رنگ‌های دلخواه (custom) تعیین کند.
 * کلاینت‌ها این endpoint را می‌خوانند؛ اگر کاربر «خودش» تم انتخاب نکرده باشد،
 * این مقدار به‌عنوان پیش‌فرض اعمال می‌شود (انتخاب شخصی کاربر همیشه مقدم است).
 *
 * v16 — پایداری: preset ذخیره‌شدهٔ قدیمی (شناسهٔ تم حذف‌شده از رجیستری)
 * اینجا به تم پیش‌فرض mocha بهینه می‌شود تا کلاینت‌ها همیشه شناسهٔ معتبر
 * دریافت کنند — پیش‌فرض واقعی سایت «مُخمل موکا» (رنگ سال ۲۰۲۵) است.
 */
export async function GET() {
  try {
    const setting = await getPlatformTheme();
    // بهینه‌سازی: preset با شناسهٔ نامعتبر/قدیمی → پیش‌فرض (mocha)
    let safe: PlatformThemeSetting | null = setting;
    if (safe && safe.mode === "preset" && !THEME_IDS.includes(safe.themeId ?? "")) {
      safe = { mode: "preset", themeId: DEFAULT_THEME_ID };
    }
    return NextResponse.json(
      { success: true, data: safe ?? { mode: "preset", themeId: DEFAULT_THEME_ID } },
      { headers: { "Cache-Control": "public, max-age=45, stale-while-revalidate=120" } }
    );
  } catch (error) {
    console.error("Public theme-default GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت تم پیش‌فرض" },
      { status: 500 }
    );
  }
}
