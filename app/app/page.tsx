import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShellLoader } from "@/components/app-shell-loader";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";

/**
 * مسیر /app — صفحهٔ مستقل اپلیکیشن (v8)
 * ==========================================================================
 * FIX(v8-critical — ریشهٔ «در حال آماده‌سازی رنتال / تلاش مجدد فوری»):
 * گراف کامپایل این مسیر (AppShell + ~۹۰ ماژول) در Turbopack dev تا ~۲.۵GB
 * RAM می‌خواهد. قبلاً «هر» بازدید — حتی ناشناس‌ها برای دیدن فرم دمو — این
 * کامپایل را راه می‌انداخت؛ روی سرور ۴GB حین ترافیک → OOM-kill → ری‌استارت
 * → کاربر روی صفحهٔ «در حال آماده‌سازی» گیر می‌کرد.
 *
 * حالا سه لایهٔ محافظ:
 *  ۱) سرور (این فایل): بدون کوکیِ auth و با ?start= → ریدایرکت به /auth
 *     (مسیر سبک) قبل از هر کامپایل سنگین؛ بدون کوکی و بدون start → لندینگ.
 *  ۲) کلاینت (AppShellLoader): اگر کوکی جعلی/گم شده باشد، همان تصمیم
 *     سمت کلاینت تکرار می‌شود (token از localStorage).
 *  ۳) لودر خود AppShell: ری‌تای خودکار ۴ ثانیه‌ای روی خطای chunk.
 */

export const metadata: Metadata = {
  title: "اپلیکیشن مدیریت اجاره",
  description: "پنل مدیریت تجهیزات، رزروها، قراردادها و مالی اجاره",
  // اپ پشت احراز هویت است — ایندکس شدن معنا ندارد و فقط نسخهٔ عمومی
  // لندینگ باید در نتایج جست‌وجو باشد.
  robots: { index: false, follow: false },
};

export default async function AppPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const params = (await searchParams) as { start?: string };
  const start = params?.start;
  const initialAction =
    start === "trial" || start === "demo" || start === "login" ? start : undefined;

  // لایهٔ ۱ — تصمیم سرور با کوکیِ آینه‌شده از localStorage:
  // ناشناس با قصد دمو/ثبت‌نام/ورود → مسیر سبک /auth (بدون کامپایل AppShell)
  let authed = false;
  try {
    const cookieStore = await cookies();
    authed = cookieStore.get(AUTH_COOKIE_NAME)?.value === "1";
  } catch {
    /* cookies unavailable — تصمیم را لایهٔ کلاینت می‌گیرد */
  }
  if (!authed && initialAction) {
    redirect(`/auth?start=${initialAction}`);
  }
  if (!authed && !initialAction) {
    // ناشناس بدون قصد مشخص → لندینگ سرور-رندر (سریع و سئو-پسند)
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-background" aria-label="اپلیکیشن رنتال">
      <AppShellLoader initialAction={initialAction} />
    </main>
  );
}
