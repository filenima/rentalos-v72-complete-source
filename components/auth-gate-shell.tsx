"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { AuthGate } from "@/components/auth-gate";
import { MinimalLoader } from "@/components/ux/minimal-loader";

/**
 * AuthGateShell — پوستهٔ کلاینتِ مسیر /auth (v8)
 * ===========================================================================
 * گیت سبک را رندر می‌کند و پس از موفقیت احراز هویت، به /app می‌رود — اما
 * نه با یک ریدایرکت خام: کامپایل سنگین AppShell روی سرورِ ۴GB گاهی با
 * ری‌استارت همراه است؛ اگر ریدایرکت دقیقاً همان لحظه انجام شود کاربر
 * صفحهٔ مردهٔ مرورگر (ERR_CONNECTION_REFUSED) می‌بیند و باید دستی رفرش کند.
 *
 * FIX(v8-selfheal): قبل از ناوبری، خودِ این صفحه HTML مسیر /app را fetch
 * می‌کند (همین fetch کامپایل سمت سرور را راه می‌اندازد). اگر سرور موقتاً
 * ری‌استارت شد، هر ۳ ثانیه دوباره تلاش می‌شود و وضعیت زنده به کاربر نشان
 * داده می‌شود — سپس ناوبری «آنی» و بدون خطا انجام می‌شود.
 *
 * FIX(v10-bughunt — بحرانی «کلیک دمو شروع می‌شود و بعد خطا»):
 * در حین همین prewarm (کامپایل سنگین + ری‌استارت‌های OOM سرور dev)، چانک‌های
 * lazy همین صفحه هم قطع می‌شدند و ChunkLoadError تا SentryErrorBoundary بالا
 * می‌آمد → کاربر پیام «خطایی رخ داد» می‌دید. ریشهٔ آن باگ در app-providers
 * (ServiceWorkerRegister بدون .catch) و auth-gate (fallbackهای null) اصلاح
 * شد؛ این صفحه حالا زنده می‌ماند و حلقهٔ retry خودش کار را تمام می‌کند.
 */
export function AuthGateShell({ action }: { action: "trial" | "demo" | "login" }) {
  const [phase, setPhase] = React.useState<"gate" | "preparing">("gate");
  const [attempt, setAttempt] = React.useState(0);
  const [seconds, setSeconds] = React.useState(0);

  // FIX(v56-critical — «وارد پنل اصلا نمی‌شوم»): قبلاً یک نگهبان ۶ ثانیه‌ای
  // وجود داشت که «به‌هرحال» به /app می‌پرید؛ وقتی سرور dev وسط کامپایل سنگین
  // /app با OOM ری‌استارت می‌شد، ناوبری به سرورِ مرده می‌رسید و کاربر صفحهٔ
  // «This site can’t be reached» می‌دید (ریشهٔ باگ ورود به پنل).
  //
  // راه‌حل: ناوبری «فقط» بعد از تأیید fetch('/app') موفق انجام می‌شود؛
  // تا آن لحظه همین صفحهٔ زنده می‌ماند و هر ۳ ثانیه دوباره تلاش می‌کند —
  // هر تعداد ری‌استارت سرور هم بیاید، کاربر بالاخره وارد می‌شود (تا ~۶ دقیقه
  // تلاش خودکار؛ بعدش دکمهٔ تلاش مجدد). fetch به /app همان کامپایل سمت
  // سرور را گرم می‌کند؛ هر تلاش ناموفق، کش دیسکِ Turbopack را پُرتر می‌کند
  // تا تلاش بعدی ارزان‌تر تمام شود.
  const handleAuthed = React.useCallback(() => {
    setPhase("preparing");

    const go = () => window.location.assign("/app");
    const MAX_ATTEMPTS = 120; // ~۶ دقیقه با فاصلهٔ ۳ ثانیه‌ای
    const RETRY_MS = 3000;

    const tryOpen = (n: number) => {
      setAttempt(n + 1);
      if (n >= MAX_ATTEMPTS) {
        // سقف تلاش — کاربر با یک کلیک چرخه را از نو شروع می‌کند
        return;
      }
      let settled = false;
      const proceed = () => {
        if (settled) return;
        settled = true;
        go();
      };
      // ناوبری فقط بعد از پاسخ موفق — هرگز «به‌هرحال» (باگ قبلی)
      fetch("/app", { priority: "high" })
        .then((res) => {
          if (settled) return;
          if (res.ok || res.redirected) {
            // سرور /app را سرو می‌کند → ناوبری امن و بی‌درنگ
            proceed();
          } else {
            throw new Error(`HTTP ${res.status}`);
          }
        })
        .catch(() => {
          if (settled) return;
          // سرور در حال ری‌استارت/کامپایل است — ۳ ثانیه بعد دوباره
          window.setTimeout(() => tryOpen(n + 1), RETRY_MS);
        });
    };

    tryOpen(0);
  }, []);

  // شمارندهٔ ثانیه برای نمایش پیشرفت انتظار
  React.useEffect(() => {
    if (phase !== "preparing") return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  // FIX(v62-loading — طبق خواستهٔ مالک): فاز انتظار کاملاً بی‌متن — فقط
  // نشان + نوار پیشرفت؛ نه نام برند، نه پیام، نه شمارنده. منطق retry
  // دست‌نخورده ماند.
  if (phase === "preparing") {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center bg-[var(--lnd-gate-bg)] px-4 text-[var(--lnd-text)]"
        role="status"
        aria-label="در حال آماده‌سازی پنل"
      >
        <MinimalLoader variant="card" size="lg" ariaLabel="در حال آماده‌سازی پنل" />
        {attempt >= 120 ? (
          <div className="mt-5 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAttempt(0);
                setSeconds(0);
                handleAuthed();
              }}
              className="lnd-btn-accent inline-flex h-10 items-center gap-2 rounded-xl px-5 text-[13px] font-bold active:scale-[.98]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              تلاش مجدد برای ورود به پنل
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return <AuthGate action={action} onAuthed={handleAuthed} />;
}
