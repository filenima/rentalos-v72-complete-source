import type { Metadata } from "next";
import { AuthGateShell } from "@/components/auth-gate-shell";

/**
 * مسیر /auth — گیت سبک احراز هویت (v8 — معماری جدا-مسیر)
 * ==========================================================================
 * FIX(v8-critical — ریشهٔ نهایی «در حال آماده‌سازی رنتال»):
 * گراف کامپایل مسیر /app (AppShell + ~۹۰ ماژول) در Turbopack dev تا ~۲.۵GB
 * RAM می‌خواهد. اگر بازدیدکنندهٔ ناشناس (کلیک «دمو»/«ثبت‌نام» از لندینگ) مستقیم
 * به /app برود، همین کامپایل سنگین روی سرورِ ۴GB اجرا می‌شود و در کنار
 * ترافیک دیگر → OOM-kill → ری‌استارت → «تلاش مجدد فوری» بی‌پایان.
 *
 * راه‌حل معماری: جریان‌های ناشناس (دمو/تریال/ورود) به این مسیرِ فوق‌سبک
 * می‌آیند — گراف کامپایل فقط گیت + فرم ورود است (~۲۰۰MB). کامپایل سنگین /app
 * فقط وقتی رخ می‌دهد که کاربرِ وارد‌شده واقعاً پنل را بخواهد (و سرور در آن
 * لحظه سبک است) → بدون OOM.
 *
 * پس از موفقیت احراز هویت، این صفحه به /app ریدایرکت می‌شود (توکن از
 * localStorage خوانده می‌شود و پنل مستقیم باز می‌شود).
 */

export const metadata: Metadata = {
  title: "ورود / ساخت حساب",
  description: "ورود به رنتال، ساخت حساب ۷ روز رایگان یا مشاهده دمو",
  robots: { index: false, follow: false },
};

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const params = (await searchParams) as { start?: string };
  const start = params?.start;
  const action = start === "trial" || start === "demo" || start === "login" ? start : "login";

  return (
    <main className="min-h-screen bg-[var(--lnd-gate-bg)]" aria-label="احراز هویت رنتال">
      <AuthGateShell action={action} />
    </main>
  );
}
