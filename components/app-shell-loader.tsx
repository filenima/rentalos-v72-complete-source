"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { toPersianDigits } from "@/lib/persian";
import { SafeBoundary } from "@/components/safe-boundary";
import { MinimalLoader } from "@/components/ux/minimal-loader";

/**
 * AppShellLoader — بارگذاری پوستهٔ اپ با گیت سبک احراز هویت (v62)
 * =================================================================================
 * FIX(v62-loading — طبق خواستهٔ مالک):
 *  • در کل محصول فقط همین یک لودینگ وجود دارد و فقط هنگام باز شدن پنل
 *    کاربر نمایش داده می‌شود؛ هیچ مسیر عمومی/لندینگ لودینگ ندارد.
 *  • داخل لودینگ «هیچ متنی» نیست — نه نام برند، نه مرحله، نه نکته، نه
 *    وضعیت سرور. فقط نشان برند (draw-on) + نوار پیشرفت باریک.
 *  • منطق سلامت سرور/ری‌تای خودکار روی خطای chunk دست‌نخورده ماند؛
 *    صفحهٔ خطا/تلاش مجدد فقط پس از شکست واقعی ظاهر می‌شود.
 *  • FIX(v7-critical): کاربر بدون توکن با ?start={demo|trial|login} اول
 *    فرم سبک احراز هویت را می‌بیند؛ فقط پس از موفقیت AppShell مونت می‌شود.
 *  • FIX(v7-retry): وقفهٔ ری‌تای ۴s؛ سقف تلاش ۲۰.
 */

const RETRY_DELAY_MS = 4_000;
const MAX_AUTO_RETRIES = 20;

/** صفحهٔ انتظار پنل — بی‌متن: فقط نشان + نوار پیشرفت (v62) */
function ShellProgress() {
  const [progress, setProgress] = React.useState(6);

  // پیشرفت مجانبی — صفر متن، صفر تایمر اضافه
  React.useEffect(() => {
    const t = setInterval(() => setProgress((p) => (p >= 94 ? 94 : p + Math.max(0.15, (94 - p) * 0.045))), 420);
    return () => clearInterval(t);
  }, []);

  return (
    <div dir="rtl" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#031d1a] px-4 py-10 text-white">
      {/* نوار پیشرفت باریک بالای صفحه */}
      <div className="absolute inset-x-0 top-0 z-20 h-[3px] overflow-hidden bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-l from-teal-300 via-teal-400 to-amber-400"
          style={{ width: `${Math.max(6, progress)}%`, transition: "width .6s ease" }}
        />
      </div>

      {/* هالهٔ ظریف پس‌زمینه (سبک — بدون blur متحرک) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_75%_-10%,rgba(45,212,191,.14),transparent_65%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_42%_at_12%_108%,rgba(245,158,11,.08),transparent_60%)]" />
      </div>

      {/* محتوای اصلی: نشان بی‌متن + نوار پیشرفت */}
      <div className="relative z-10" role="status" aria-label="در حال آماده‌سازی پنل">
        <MinimalLoader variant="card" size="lg" dark ariaLabel="در حال آماده‌سازی پنل" />
      </div>
    </div>
  );
}

/** حالت خطا/انتظار ری‌تای — شمارش معکوس + دکمهٔ تلاش فوری + آخرین خطا
 *  (این یک «صفحهٔ خطا» است نه لودینگ؛ متن فقط همین‌جا و فقط پس از شکست واقعی) */
function ShellRetry({ countdown, attempts, lastError, onRetryNow }: { countdown: number; attempts: number; lastError: string | null; onRetryNow: () => void }) {
  return (
    <div dir="rtl" className="relative flex min-h-screen items-center justify-center bg-[#031d1a] p-4 text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="loader-orb loader-orb-a" style={{ position: "absolute", borderRadius: "9999px", filter: "blur(70px)" }} />
      </div>
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-7 text-center shadow-2xl backdrop-blur-md">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15">
          <svg className="h-7 w-7 text-amber-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0.01-15.357-2m15.357 2H15" />
          </svg>
        </div>
        <h2 className="text-base font-bold">در حال آماده‌سازی رنتال</h2>
        <p className="mt-2 text-[13px] leading-6 text-white/70">
          اولین بارگذاری کمی طول می‌کشد؛ سیستم به‌طور خودکار دوباره تلاش می‌کند
          {countdown > 0 ? <> — <span className="font-bold text-teal-200 tabular-nums">{toPersianDigits(countdown)}</span> ثانیه تا تلاش بعدی</> : null}.
        </p>
        {attempts > 1 ? (
          <p className="mt-1 text-[11px] text-white/45">تلاش {toPersianDigits(attempts)} از {toPersianDigits(MAX_AUTO_RETRIES)}</p>
        ) : null}
        {attempts >= MAX_AUTO_RETRIES ? (
          <p className="mt-2 rounded-xl bg-rose-400/10 p-2 text-[11.5px] text-rose-200">
            تلاش خودکار به پایان رسید؛ لطفاً دکمهٔ زیر را بزنید یا صفحه را نوسازی کنید.
          </p>
        ) : null}
        {lastError ? (
          <p className="mt-3 truncate rounded-lg bg-black/20 px-3 py-1.5 text-[10.5px] text-white/40" dir="ltr">{lastError}</p>
        ) : null}
        <button
          type="button"
          onClick={onRetryNow}
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-teal-400 to-teal-500 text-sm font-bold text-[#032723] shadow-lg shadow-teal-500/25 transition hover:brightness-110 active:scale-[.98]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0.01-15.357-2m15.357 2H15" /></svg>
          تلاش مجدد فوری
        </button>
      </div>
      <style>{`
        .loader-orb { position: absolute; border-radius: 9999px; filter: blur(80px); }
        .loader-orb-a { width: 440px; height: 440px; top: -150px; right: -90px; background: conic-gradient(from 120deg at 50% 50%, #0d9488, #031d1a, #14b8a6, #031d1a, #0d9488); opacity: .55; animation: loaderFloat2 12s ease-in-out infinite; }
        @keyframes loaderFloat2 { 0%,100% { transform: translate(0,0) scale(1) } 50% { transform: translate(-26px,30px) scale(1.08) } }
      `}</style>
    </div>
  );
}

/**
 * AppShell — dynamic با ssr:false (الگوی v13):
 * کامپایل «/» سبک می‌ماند؛ chunk اپ پس از هیدریشن تدریجی ساخته می‌شود.
 * loading = همان تجربهٔ خیره‌کننده.
 * FIX(v4-landing): initialAction از لندینگ سرور-رندرشده (CtaLauncher)
 * پاس می‌شود تا قصد کاربر (تریال/دمو/ورود) بلافاصله اجرا شود.
 */
const AppShell = dynamic(
  () => import("@/components/app-shell").then((m) => ({ default: m.AppShell })),
  { ssr: false, loading: () => <ShellProgress /> }
);

const USER_TOKEN_KEY = "hoshhesab_user_token";
const ADMIN_TOKEN_KEY = "hoshhesab_admin_token";

/** گیت سبک احراز هویت — چانک مستقل کوچک (FIX بحرانی ورود دمو/تریال) */
const AuthGate = dynamic(
  () => import("@/components/auth-gate").then((m) => ({ default: m.AuthGate })),
  { ssr: false, loading: () => <ShellProgress /> }
);

type AppShellLoaderProps = { initialAction?: "trial" | "demo" | "login" };

export function AppShellLoader({ initialAction }: AppShellLoaderProps = {}) {
  const [retryKey, setRetryKey] = React.useState(0);
  const [countdown, setCountdown] = React.useState(0);
  const [attempts, setAttempts] = React.useState(0);
  const [lastError, setLastError] = React.useState<string | null>(null);
  const retryTimer = React.useRef<ReturnType<typeof setInterval> | null>(null);

  // ===== v7: فاز گیت — "checking" → "gate" | "app" =====
  // تصمیم یک‌باره پس از اولین رندر کلاینت (localStorage فقط سمت کلاینت است)
  const [phase, setPhase] = React.useState<"checking" | "gate" | "app">("checking");
  // آیا گیتِ سبک قصد کاربر را قبلاً اجرا کرده؟ (بعد از آن، AppShell نباید
  // دوباره demo/trial بسازد — وگرنه حساب تریال دوباره ساخته می‌شد)
  const [gateHandled, setGateHandled] = React.useState(false);

  React.useEffect(() => {
    let hasToken = false;
    let hasAdmin = false;
    try {
      hasToken = Boolean(localStorage.getItem(USER_TOKEN_KEY));
      hasAdmin = Boolean(localStorage.getItem(ADMIN_TOKEN_KEY));
    } catch { /* private mode — مثل مهمام رفتار کن */ }
    if (hasToken || hasAdmin) {
      setPhase("app");
      return;
    }
    if (initialAction) {
      setPhase("gate");
      return;
    }
    // بدون توکن و بدون قصد مشخص → لندینگ سرور-رندر (سریع و سئو-پسند)
    window.location.replace("/");
  }, [initialAction]);

  const clearTimer = React.useCallback(() => {
    if (retryTimer.current) {
      clearInterval(retryTimer.current);
      retryTimer.current = null;
    }
  }, []);

  const scheduleRetry = React.useCallback((delayMs: number) => {
    clearTimer();
    let remaining = Math.ceil(delayMs / 1000);
    setCountdown(remaining);
    retryTimer.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearTimer();
        setCountdown(0);
        setRetryKey((k) => k + 1); // remount → dynamic import دوباره تلاش می‌کند
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  }, [clearTimer]);

  const retryNow = React.useCallback(() => {
    clearTimer();
    setCountdown(0);
    setRetryKey((k) => k + 1);
  }, [clearTimer]);

  React.useEffect(() => clearTimer, [clearTimer]);

  // FIX(v3-audit#1): خطای chunk را از هر دو کانال می‌گیریم — dynamic import ها
  // به‌صورت unhandledrejection رد می‌شوند (نه window error)؛ نسخهٔ قبلی فقط
  // به error گوش می‌داد و ری‌تای خودکار عملاً مرده بود.
  React.useEffect(() => {
    const CHUNK_ERR =
      /ChunkLoadError|Failed to fetch|Loading chunk|Loading CSS chunk|dynamically imported module|Importing a module script failed/i;
    const onError = (e: ErrorEvent) => {
      const msg = e.message || "";
      if (CHUNK_ERR.test(msg)) {
        setLastError(msg);
        setAttempts((a) => a + 1);
        scheduleRetry(RETRY_DELAY_MS);
      }
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const reason = e.reason;
      const msg = (reason && typeof reason === "object" && "message" in reason ? String((reason as Error).message) : String(reason ?? "")) || "";
      if (CHUNK_ERR.test(msg)) {
        e.preventDefault?.();
        setLastError(msg);
        setAttempts((a) => a + 1);
        scheduleRetry(RETRY_DELAY_MS);
      }
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [scheduleRetry]);

  // شمارش تلاش‌ها برای نمایش (اولین تلاش = رندر عادی)
  const attemptNo = attempts + 1;

  // ===== فاز گیت: فرم/جریان سبک احراز هویت =====
  if (phase === "gate" && initialAction) {
    return (
      <AuthGate
        action={initialAction}
        onAuthed={() => {
          setGateHandled(true);
          setPhase("app");
        }}
      />
    );
  }

  // FIX(v10-bughunt): در فاز checking نباید AppShell رندر شود — رندر زودهنگام
  // یعنی شروع دانلود چانک سنگین اپ (و کامپایل آن روی سرور ۴GB) «قبل» از اینکه
  // معلوم شود کاربر توکن دارد یا نه. برای ناشناس‌ها این همان فشار OOM است که
  // جریان دمو/ثبت‌نام را با خطا می‌شکند. تا تصمیم effect، لودر سبک نمایش داده
  // می‌شود (چند ده میلی‌ثانیه).
  if (phase === "checking") {
    return <ShellProgress />;
  }

  // ===== فاز app: جریان قبلی AppShell =====
  return (
    <SafeBoundary
      key={retryKey}
      resetKey={retryKey}
      fallback={
        <ShellRetry
          countdown={0}
          attempts={attemptNo}
          lastError={lastError}
          onRetryNow={retryNow}
        />
      }
    >
      {countdown > 0 ? (
        <ShellRetry
          countdown={countdown}
          attempts={attemptNo}
          lastError={lastError}
          onRetryNow={retryNow}
        />
      ) : (
        <AppShell initialAction={gateHandled ? undefined : initialAction} />
      )}
    </SafeBoundary>
  );
}
