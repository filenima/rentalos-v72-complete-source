"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Play, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/persian";

/**
 * CtaLauncher — پل لندینگ به اپلیکیشن (v5)
 * ===========================================================================
 * FIX(v5-navigation): قبلاً این کامپوننت AppShell را به‌صورت اورلی
 * تمام‌صفحه داخل خود لندینگ مونت می‌کرد — صفحهٔ جدید باز نمی‌شد، URL
 * عوض نمی‌شد، دکمهٔ بازگشت مرورگر اپ را می‌بست و ریسپانسیو به هم
 * می‌ریخت (شکایت اصلی مالک: «توی همین صفحه لندینگ حساب رو میاره و
 * به هم میریزه»).
 *
 * حالا فقط ناوبری می‌کند: /app?start={trial|demo|login}
 * — مسیر مستقل با history و URL درست؛ لندینگ سبک می‌ماند و اپ
 *   در صفحهٔ خودش رندر می‌شود.
 */

type CtaAction = "trial" | "demo" | "login";

const USER_TOKEN_KEY = "hoshhesab_user_token";

/**
 * ترفند روان‌شناختی: Zeigarnik Effect / نشانهٔ پیشرفت —
 * در لحظهٔ ناوبری، یک پیش‌نمایش «گام X از ۳» نشان داده می‌شود تا حس
 * کار نیمه‌تمام (و پیشرفت مشخص) داشته باشد و انتظار کوتاه ذهنی‌تر شود.
 */
const NAV_STEPS = [
  "در حال باز کردن صفحهٔ ثبت‌نام…",
  "آماده‌سازی فرم ۱۰ ثانیه‌ای…",
  "تقریباً رسیدیم…",
] as const;

export function CtaLauncher({
  variant = "hero",
  className = "",
}: {
  variant?: "hero" | "final" | "nav" | "compact";
  className?: string;
}) {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [navigating, setNavigating] = React.useState(false);
  const [navStep, setNavStep] = React.useState(0);

  React.useEffect(() => {
    try {
      setIsLoggedIn(Boolean(localStorage.getItem(USER_TOKEN_KEY)));
    } catch {
      /* private mode */
    }
  }, []);

  const launch = React.useCallback(
    (a: CtaAction) => {
      setNavStep(0);
      setNavigating(true);
      // FIX(v8): ناشناس → مسیر سبک /auth (گراف کامپایل ~۲۰۰MB به‌جای ~۲.۵GB
      // که روی سرور ۴GB حین ترافیک → OOM → ری‌استارت → لودر بی‌پایان می‌شد)؛
      // کاربرِ وارد‌شده → مستقیم پنل /app
      const target = isLoggedIn && a === "login" ? "/app" : `/auth?start=${a}`;
      router.push(target);
      // اگر به هر دلیل ناوبری طول کشید، دکمه آزاد شود
      window.setTimeout(() => setNavigating(false), 4000);
    },
    [router, isLoggedIn]
  );

  // چرخش گام‌های پیشرفت حین ناوبری (Zeigarnik)
  React.useEffect(() => {
    if (!navigating) {
      setNavStep(0);
      return;
    }
    const t = window.setInterval(
      () => setNavStep((s) => Math.min(s + 1, NAV_STEPS.length - 1)),
      900
    );
    return () => window.clearInterval(t);
  }, [navigating]);

  const btn =
    variant === "hero"
      ? "h-12 rounded-xl bg-gradient-to-l from-teal-500 to-teal-600 px-7 text-base font-bold text-white shadow-xl shadow-teal-500/30 ring-1 ring-white/20 transition-all hover:-translate-y-0.5 hover:from-teal-400 hover:to-teal-500 hover:shadow-2xl hover:shadow-teal-400/40 sm:px-8"
      : variant === "final"
      ? "h-12 rounded-xl bg-white px-8 text-base font-bold text-teal-700 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-teal-50"
      : variant === "nav"
      ? "h-9 rounded-lg bg-teal-600 px-4 text-[13px] font-bold text-white shadow-sm transition-all hover:bg-teal-500"
      : "h-11 rounded-xl bg-teal-600 px-6 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition-all hover:-translate-y-0.5 hover:bg-teal-500";

  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap ${className}`}>
      {/* CTA اصلی — شروع رایگان / ورود به پنل */}
      <Button
        size="lg"
        className={btn}
        disabled={navigating}
        onClick={() => launch(isLoggedIn ? "login" : "trial")}
      >
        {isLoggedIn ? "ورود به پنل کاربری" : "شروع ۷ روز تست رایگان"}
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </Button>

      {/* دمو */}
      <Button
        size="lg"
        variant="ghost"
        disabled={navigating}
        onClick={() => launch("demo")}
        className={
          variant === "final"
            ? "h-12 rounded-xl border border-white/30 px-8 text-base font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-white/10"
            : variant === "nav"
            ? "h-9 rounded-lg border border-white/25 bg-white/10 px-3.5 text-[12.5px] font-bold text-white backdrop-blur-md transition hover:border-white/45 hover:bg-white/20"
            : "h-12 rounded-xl border border-white/25 bg-white/10 px-7 text-base font-bold text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/20 sm:px-8"
        }
      >
        <Play className="h-5 w-5" aria-hidden="true" />
        مشاهده دمو
      </Button>

      {/* دکمه ورود — مثل نرم‌افزار حسابداری، کنار دکمه‌های هیرو */}
      <Button
        size="lg"
        variant="ghost"
        disabled={navigating}
        onClick={() => launch("login")}
        className={
          variant === "final"
            ? "h-12 rounded-xl px-6 text-base font-bold text-teal-100 transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-white"
            : variant === "nav"
            ? "h-9 rounded-lg px-3 text-[12.5px] font-bold text-teal-100 transition hover:bg-teal-400/10 hover:text-white"
            : "h-12 rounded-xl px-6 text-base font-bold text-teal-200 transition-all hover:-translate-y-0.5 hover:bg-teal-400/10 hover:text-teal-100"
        }
      >
        <LogIn className="h-5 w-5" aria-hidden="true" />
        ورود به حساب
      </Button>

      {/* نشانهٔ پیشرفت ثبت‌نام (Zeigarnik) — فقط حین ناوبری */}
      {navigating ? (
        <div
          role="status"
          aria-live="polite"
          className="ros-cta-progress -mt-1 flex items-center gap-2.5 sm:col-span-1"
        >
          <span className="flex items-center gap-1" aria-hidden="true">
            {NAV_STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i <= navStep ? "w-6 bg-amber-400" : "w-2.5 bg-white/25"
                }`}
              />
            ))}
          </span>
          <span className="text-[11.5px] font-bold text-teal-100/90">
            {NAV_STEPS[navStep]}
            <span className="ms-1.5 font-extrabold text-amber-300" dir="rtl">
              {toPersianDigits(`${navStep + 1} از ${NAV_STEPS.length}`)}
            </span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
