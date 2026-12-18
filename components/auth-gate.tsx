"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Home, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { toPersianDigits } from "@/lib/persian";
import { useToast } from "@/hooks/use-toast";
import { SafeBoundary } from "@/components/safe-boundary";
import { markAuthCookie } from "@/lib/auth-cookie";
import type { TrialCredentials } from "@/components/views/trial-success-modal";
// PERF(3-FIX/fix5): اسکلتون فرم‌شکل (کارت مرکزی + دو نوار ورودی + دکمه) —
// قبلاً ModuleSkeleton داشبوردی (KPI + نمودار) روی گیت ورود شکسته دیده می‌شد.
import { AuthSkeleton } from "@/components/ux/auth-skeleton";
// FIX(v10-bughunt): fallback «null» یعنی فرم خالی بی‌توضیح اگر چانک فرم ورود
// وسط ری‌استارت سرور fail شود — حالا بازیابی خودکار + دکمهٔ تلاش مجدد داریم.
import { ModuleLoadError } from "@/components/ux/module-load-error";
// v53 — ساخت حساب آنی مثل سورس حسابداری: import استاتیک (چانک ~۲۵KB، بدون
// framer-motion/radix) → مسیر /auth?start=trial بدون لود فرم سنگین، بلافاصله
// حساب می‌سازد و اطلاعات ورود را inline و تمام‌واکنش‌گرا نشان می‌دهد.
import { InstantTrialGate } from "@/components/auth/instant-trial-gate";

/**
 * AuthGate — گیت سبک ورود/دمو/ثبت‌نام (FIX بحرانی «در حال آماده‌سازی رنتال»)
 * =================================================================================
 * مشکل ریشه‌ای: قبلاً برای «ورود به دمو» یا «ساخت حساب»، کل AppShell
 * (گراف چند‌مگابایتی با ~۱۰۰ import) باید کامپایل/دانلود می‌شد. روی سرورِ
 * dev با RAM محدود، این کامپایل ۳۰–۹۰ ثانیه طول می‌کشید یا اصطلاً OOM
 * می‌شد → کاربر روی صفحهٔ «در حال آماده‌سازی رنتال / تلاش مجدد فوری»
 * گیر می‌کرد و هرگز وارد نمی‌شد.
 *
 * راه‌حل: قبل از مونت AppShell، این گیتِ فوق‌سبک (چانک مستقل کوچک)
 * رندر می‌شود:
 *  • demo  → فوراً POST /api/demo/access (با ۵ تلاش backoff) — بدون لود اپ
 *  • trial → فرم AuthView (چانک کوچک) → POST /api/trial/create
 *  • login → فرم AuthView → POST /api/auth/login
 * فقط «بعد از» موفقیت، AppShell کامل مونت می‌شود (که توکن را خودش از
 * localStorage بازیابی می‌کند و مستقیم وارد پنل می‌شود).
 *
 * نتیجه: ورود دمو/ثبت‌نام از «۶۰+ ثانیه یا خطای همیشگی» به «~۲ ثانیه» می‌رسد.
 */

const AuthView = dynamic(
  () => import("@/components/views/auth-view").then((m) => ({ default: m.AuthView })).catch(() => ({ default: () => <ModuleLoadError /> })),
  { ssr: false, loading: () => <AuthSkeleton /> }
);
const TrialSuccessModal = dynamic(
  () => import("@/components/views/trial-success-modal").then((m) => ({ default: m.TrialSuccessModal })).catch(() => ({ default: () => null })),
  { ssr: false }
);

const USER_TOKEN_KEY = "hoshhesab_user_token";
const DEMO_STORAGE_KEY = "hoshhesab_demo_mode";

export type GateAction = "trial" | "demo" | "login";

/** مراحل ورود دمو — چرخشی برای حس پیشرفت (روان‌شناسی انتظار) */
const DEMO_STAGES = [
  "ساخت محیط نمایشی اختصاصی شما…",
  "بارگذاری داده‌های نمونهٔ اجاره تجهیزات…",
  "آماده‌سازی تقویم رزرو و قراردادها…",
  "تقریباً آماده‌است؛ لحظه‌ای دیگر…",
] as const;

const DEMO_FACTS = [
  "محیط دمو با داده‌های نمونهٔ واقعی — همهٔ گزارش‌ها را می‌بینید.",
  "تقویم رزرو جلالی، تداخل دو رزرو روی یک دستگاه را غیرممکن می‌کند.",
  "بازگشت سرمایهٔ هر دستگاه اجاره‌ای را جداگانه می‌بینید.",
  "قرارداد اجاره با امضای دیجیتال، در چند ثانیه آماده می‌شود.",
] as const;

/** بک‌دراپ برند — هم‌زبان با لودر سینمایی (سبک، فقط CSS)؛ TASK-3: دو-تم —
 *  تاریک = همان conic برند قبلی؛ روشن = هاله‌های بسیار ظریف روی کاغذ عاجی */
function GateBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_70%_-10%,var(--lnd-gate-aur-1),transparent_60%),radial-gradient(ellipse_70%_60%_at_15%_105%,var(--lnd-gate-aur-2),transparent_55%)]" />
      <div className="lnd-orb-a absolute -right-32 -top-32 h-[26rem] w-[26rem] rounded-full opacity-50 blur-[90px] [animation:gateFloat_14s_ease-in-out_infinite]" />
      <div className="lnd-orb-b absolute -bottom-36 -left-28 h-[22rem] w-[22rem] rounded-full opacity-30 blur-[90px] [animation:gateFloat_18s_ease-in-out_infinite_reverse]" />
      <div className="lnd-fine-grid absolute inset-0 opacity-[.05]" />
      <style>{`@keyframes gateFloat { 0%,100% { transform: translate3d(0,0,0) scale(1) } 50% { transform: translate3d(-30px,26px,0) scale(1.08) } }`}</style>
    </div>
  );
}

/** نشان برند کوچک — استروک‌ها از --lnd-* (در هر دو مُد کنتراست درست) */
function GateMark() {
  return (
    <svg viewBox="0 0 96 96" className="h-12 w-12" fill="none" role="img" aria-label="نشان رنتال">
      <defs>
        <linearGradient id="gateMarkGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: "var(--lnd-accent-ink)" }} />
          <stop offset="55%" style={{ stopColor: "var(--lnd-accent-ink)" }} />
          <stop offset="100%" style={{ stopColor: "var(--lnd-glow-text)" }} />
        </linearGradient>
      </defs>
      <rect x="18" y="22" width="60" height="56" rx="13" stroke="url(#gateMarkGrad)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M34 12 v10" stroke="var(--lnd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M62 12 v10" stroke="var(--lnd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M34 52 l10 10 l20 -21" stroke="var(--lnd-glow-text)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface AuthGateProps {
  action: GateAction;
  /** بعد از موفقیت احراز هویت (توکن در localStorage ذخیره شده) صدا زده می‌شود */
  onAuthed: (opts?: { view?: "app" | "superadmin" }) => void;
}

export function AuthGate({ action, onAuthed }: AuthGateProps) {
  const { toast } = useToast();
  const [demoPhase, setDemoPhase] = React.useState<"running" | "error">("running");
  const [demoStage, setDemoStage] = React.useState(0);
  const [demoFact, setDemoFact] = React.useState(0);
  const [demoAttempts, setDemoAttempts] = React.useState(0);
  const [trialCreds, setTrialCreds] = React.useState<TrialCredentials | null>(null);
  const [authOpen, setAuthOpen] = React.useState(true);
  // v53: کاربر تریال ممکن است «ورود با حساب موجود» را بخواهد → فرم کلاسیک
  // فقط در این حالت (و با لود تنبل) لود می‌شود.
  const [trialForceLogin, setTrialForceLogin] = React.useState(false);
  const startedRef = React.useRef(false);
  // FIX(v10-bughunt — بحرانی): onOpenChange(false) در مسیرهای موفقیت (ورود/
  // ۲FA/تریال/دمو) هم صدا زده می‌شود و قبلاً بلافاصله location.assign("/")
  // اجرا می‌شد — با ناوبری به /app (پس از fetch آماده‌سازی) مسابقه می‌داد و
  // معمولاً لندینگ می‌برد: کاربر بعد از ورود موفق به صفحهٔ اصلی پرت می‌شد و
  // مودال اطلاعات حساب تریال را هرگز نمی‌دید. حالا خروج فقط با تأخیر و در
  // صورتی که هیچ موفقیتی رخ نداده باشد انجام می‌شود.
  const authedRef = React.useRef(false);
  const closeNavTimer = React.useRef<number | null>(null);
  // RENTALOS-B(FIX — مسابقهٔ ناوبری): وقتی «ورود به پنل» از مودال تریال کلیک
  // می‌شود، onEnterPanel و onOpenChange(false) هر دو صدا زده می‌شوند؛ قبلاً
  // بسته‌شدن مودال بی‌قید و شرط به location.assign("/") می‌رفت و با ناوبری
  // به /app مسابقه می‌داد (روی dev با کامپایل کند /app تقریباً همیشه لندینگ
  // برنده می‌شد). این پرچم ست شدن onEnterPanel را ثبت می‌کند تا ریدایرکت به
  // لندینگ فقط برای «بستن بدون ورود» (X/اسکیپ/کلیک بیرون) اجرا شود.
  const trialEnterPanelRef = React.useRef(false);

  const scheduleLandingReturn = React.useCallback(() => {
    if (closeNavTimer.current !== null) return;
    closeNavTimer.current = window.setTimeout(() => {
      closeNavTimer.current = null;
      if (!authedRef.current) window.location.assign("/");
    }, 800);
  }, []);

  // پاک‌سازی تایمر هنگام unmount (مثلاً رفتن به فاز preparing)
  React.useEffect(() => {
    return () => {
      if (closeNavTimer.current !== null) {
        window.clearTimeout(closeNavTimer.current);
        closeNavTimer.current = null;
      }
    };
  }, []);

  // چرخش مراحل/نکات دمو (فقط در فاز running)
  React.useEffect(() => {
    if (action !== "demo" || demoPhase !== "running") return;
    const t1 = setInterval(() => setDemoStage((i) => (i + 1) % DEMO_STAGES.length), 3200);
    const t2 = setInterval(() => setDemoFact((i) => (i + 1) % DEMO_FACTS.length), 6500);
    return () => { clearInterval(t1); clearInterval(t2); };
  }, [action, demoPhase]);

  /** ورود به دمو — همان الگوی ۵ تلاش backoff از AppShell (تضمین پایداری) */
  const runDemoAccess = React.useCallback(async () => {
    setDemoPhase("running");
    setDemoAttempts((a) => a + 1);
    try {
      const MAX_ATTEMPTS = 5;
      const BACKOFF_MS = [1200, 3000, 7000, 15000];
      let res: Response | null = null;
      let lastNetErr: unknown = null;
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        try {
          res = await fetch("/api/demo/access", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
          });
          // FIX(v10-bughunt — ۴۰۴ گذرا): بعد از ری‌استارت/کش شدن Turbopack،
          // درخت مسیرها گاهی ناقص بالا می‌آید و /api/* موقتاً 404 می‌دهد؛
          // 404 برای این endpoint هرگز منطقی نیست → مثل ۵xx گذرا retry شود.
          if (res.status >= 500 || res.status === 404) {
            lastNetErr = new Error(`سرور موقتاً در دسترس نیست (${res.status})`);
            res = null;
          } else {
            break;
          }
        } catch (netErr) {
          lastNetErr = netErr;
          res = null;
        }
        if (attempt < MAX_ATTEMPTS - 1) {
          await new Promise((r) => setTimeout(r, BACKOFF_MS[attempt] ?? 15000));
        }
      }
      if (!res) {
        throw lastNetErr instanceof Error
          ? lastNetErr
          : new Error("سرور موقتاً در دسترس نیست — لطفاً چند لحظه بعد دوباره تلاش کنید.");
      }
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        token?: string;
        error?: string;
      };
      if (!data.success || !data.token) {
        throw new Error(data.error || "خطا در ورود دمو");
      }
      authedRef.current = true;
      try {
        localStorage.setItem(USER_TOKEN_KEY, data.token);
        localStorage.setItem(DEMO_STORAGE_KEY, "true");
        markAuthCookie(); // آینهٔ کوکی برای تصمیم سریع سرور در /app
      } catch { /* private mode */ }
      toast({
        title: "ورود به حالت دمو",
        description: "محیط دمو با داده‌های نمونه آماده است — پنل در حال باز شدن…",
      });
      onAuthed({ view: "app" });
    } catch (err) {
      setDemoPhase("error");
      toast({
        title: "خطا در ورود دمو",
        description: err instanceof Error ? err.message : "لطفاً دوباره تلاش کنید.",
        variant: "destructive",
        duration: 8000,
      });
    }
  }, [toast, onAuthed]);

  // اجرای خودکار دمو فقط یک‌بار در عمر کامپوننت
  React.useEffect(() => {
    if (action !== "demo" || startedRef.current) return;
    startedRef.current = true;
    void runDemoAccess();
  }, [action, runDemoAccess]);

  /** ساخت حساب تریال — همان الگوی AppShell با ۵ تلاش backoff */
  const handleTrialCreate = React.useCallback(async (): Promise<void> => {
    let referralCode: string | null = null;
    try {
      referralCode = localStorage.getItem("hoshhesab_referral_code");
    } catch { /* ignore */ }
    let deviceFingerprint: string | undefined;
    try {
      const { getDeviceFingerprint } = await import("@/lib/device-fingerprint");
      deviceFingerprint = await getDeviceFingerprint();
    } catch { /* بدون fp — سرور از IP+UA می‌سازد */ }
    const body = JSON.stringify({
      companyName: undefined,
      referralCode: referralCode || undefined,
      deviceFingerprint: deviceFingerprint || undefined,
    });

    const MAX_ATTEMPTS = 5;
    const BACKOFF_MS = [1500, 4000, 10000, 20000];
    let res: Response | null = null;
    let lastNetErr: unknown = null;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        res = await fetch("/api/trial/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
        // FIX(v10-bughunt — ۴۰۴ گذرا): 404 برای /api/trial/create هرگز منطقی
        // نیست؛ بعد از ری‌استارت dev گاهی درخت مسیرها ناقص است → retry شود.
        if (res.status >= 500 || res.status === 404) {
          lastNetErr = new Error(`سرور موقتاً در دسترس نیست (${res.status})`);
          res = null;
        } else {
          break;
        }
      } catch (netErr) {
        lastNetErr = netErr;
        res = null;
      }
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, BACKOFF_MS[attempt] ?? 20000));
      }
    }
    if (!res) {
      throw lastNetErr instanceof Error
        ? lastNetErr
        : new Error("سرور موقتاً در دسترس نیست — لطفاً چند لحظه بعد دوباره تلاش کنید.");
    }
    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      token?: string;
      error?: string;
      user?: { username?: string; password?: string };
      trialEndsAt?: string;
      tenant?: { name?: string };
    };
    if (!data.success || !data.token) {
      throw new Error(data.error || "خطا در ساخت حساب تریال");
    }
    if (!data.user?.username || !data.user?.password) {
      // FIX(v10-bughunt): پاسخ ناقص سرور قبلاً TypeError خام می‌داد
      throw new Error("پاسخ سرور کامل نیست — لطفاً دوباره تلاش کنید.");
    }
    authedRef.current = true;
    try {
      localStorage.setItem(USER_TOKEN_KEY, data.token);
      localStorage.removeItem(DEMO_STORAGE_KEY);
      markAuthCookie();
    } catch { /* ignore */ }
    // نمایش اطلاعات ورود (باید ذخیره شود!) سپس ورود به پنل
    setTrialCreds({
      username: data.user.username,
      password: data.user.password,
      trialEndsAt: data.trialEndsAt ?? "",
      companyName: data.tenant?.name ?? undefined,
    });
    toast({
      title: "حساب تریال ساخته شد",
      description: "۷ روز رایگان فعال است — اطلاعات ورود را ذخیره کنید.",
    });
  }, [toast]);

  /** ورود موفق کاربر از فرم AuthView */
  const handleUserLoginSuccess = React.useCallback(
    (token: string) => {
      authedRef.current = true;
      try {
        localStorage.setItem(USER_TOKEN_KEY, token);
        localStorage.removeItem(DEMO_STORAGE_KEY);
        markAuthCookie();
      } catch { /* ignore */ }
      toast({
        title: "ورود موفق",
        description: "به پنل رنتال خوش آمدید.",
      });
      onAuthed({ view: "app" });
    },
    [toast, onAuthed]
  );

  /** ورود موفق سوپرادمین — AppShell با last_view=superadmin مونت می‌شود */
  const handleSuperAdminLoginSuccess = React.useCallback(
    (
      _token: string,
      _admin: { id: string; username: string; role: string }
    ) => {
      authedRef.current = true;
      try {
        sessionStorage.setItem("hoshhesab_last_view", "superadmin");
      } catch { /* ignore */ }
      toast({
        title: "ورود موفق",
        description: "به پنل مدیریت رنتال خوش آمدید.",
      });
      onAuthed({ view: "superadmin" });
    },
    [toast, onAuthed]
  );

  // ─── حالت دمو: صفحهٔ پیشرفت خودکار ───
  if (action === "demo" && demoPhase === "running") {
    return (
      <div dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--lnd-gate-bg)] px-4 text-[var(--lnd-text)]">
        <GateBackdrop />
        <div className="relative z-10 w-full max-w-md text-center">
          <div className="lnd-glass mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl [animation:gateBreathe_4.5s_ease-in-out_infinite]">
            <GateMark />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight">رنتال</h1>
          <p className="mt-1 text-[13px] lnd-muted">ورود به محیط دمو</p>

          <div className="mt-6 overflow-hidden rounded-full bg-[var(--lnd-divider)]">
            <div className="h-1.5 rounded-full bg-gradient-to-l from-teal-300 via-teal-400 to-amber-400 [animation:gateBar_1.15s_cubic-bezier(.4,.0,.2,1)_infinite]" style={{ width: "55%" }} />
          </div>
          <div className="mt-3 flex items-center justify-center gap-2 text-[12.5px] text-[var(--lnd-accent-ink)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            {DEMO_STAGES[demoStage]}
          </div>

          <div className="lnd-glass mt-6 min-h-[3.5rem] rounded-2xl p-4">
            <p key={demoFact} className="text-[12.5px] leading-6 lnd-muted [animation:gateFadeIn_.55s_ease_both]">
              {DEMO_FACTS[demoFact]}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden="true">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--lnd-accent)]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--lnd-accent)] [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-400 [animation-delay:300ms]" />
          </div>
          <style>{`
            @keyframes gateBar { 0% { transform: translateX(115%);} 100% { transform: translateX(-135%);} }
            @keyframes gateBreathe { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-8px);} }
            @keyframes gateFadeIn { from { opacity: 0; transform: translateY(6px);} to { opacity: 1; transform: none;} }
          `}</style>
        </div>
      </div>
    );
  }

  // ─── حالت دمو: خطا پس از تلاش‌ها ───
  if (action === "demo" && demoPhase === "error") {
    return (
      <div dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--lnd-gate-bg)] px-4 text-[var(--lnd-text)]">
        <GateBackdrop />
        <div className="lnd-glass relative z-10 w-full max-w-md rounded-3xl p-7 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15">
            <RefreshCw className="h-7 w-7 lnd-glow-text" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold">ورود به دمو کامل نشد</h2>
          <p className="mt-2 text-[13px] leading-6 lnd-muted">
            سرور در حال آماده‌سازی است. معمولاً چند ثانیه بعد درست می‌شود.
            {demoAttempts > 1 ? <> (تلاش {toPersianDigits(demoAttempts)})</> : null}
          </p>
          <button
            type="button"
            onClick={() => void runDemoAccess()}
            className="lnd-btn-accent mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold active:scale-[.98]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            تلاش مجدد فوری
          </button>
          <Link
            href="/"
            className="lnd-btn-ghost mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-5 text-[13px] font-semibold"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            بازگشت به صفحهٔ اصلی
          </Link>
        </div>
      </div>
    );
  }

  // ─── حالت trial: ساخت حساب آنی مثل سورس حسابداری (v53) ───
  // فرم کلاسیک AuthView فقط وقتی لود می‌شود که کاربر صریحاً «ورود با حساب
  // موجود» را بخواهد — مسیر پیش‌فرض تریال: صفر فرم، صفر چانک سنگین.
  if (action === "trial" && !trialForceLogin) {
    return (
      <div dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--lnd-gate-bg)] py-8 text-[var(--lnd-text)]">
        <GateBackdrop />
        <InstantTrialGate
          onEnterPanel={() => {
            authedRef.current = true;
            onAuthed({ view: "app" });
          }}
          onRequestLoginForm={() => setTrialForceLogin(true)}
        />
      </div>
    );
  }

  // ─── حالت trial/login: فرم احراز هویت تمام‌صفحه ───
  return (
    <div dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--lnd-gate-bg)] px-4 py-10 text-[var(--lnd-text)]">
      <GateBackdrop />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <div className="mb-6 flex flex-col items-center">
          <GateMark />
          <h1 className="mt-3 text-lg font-extrabold tracking-tight">رنتال</h1>
          <p className="mt-1 text-[12.5px] lnd-muted">
            {action === "trial" ? "ساخت حساب ۷ روز رایگان" : "ورود به حساب کاربری"}
          </p>
        </div>

        {/* FIX(v60 — ریشهٔ باگ ریسپانسیو دسکتاپ): این پوشش قبلاً lnd-glass بود؛
         * backdrop-filter آن باکسِ شمول (containing block) می‌سازد و مودال
         * تمام‌صفحهٔ fixed در AuthView را داخل کارتِ ۴۴۶px زندانی می‌کرد —
         * پنل برند دسکتاپ هرگز نمایش داده نمی‌شد. AuthView خودش کارت دارد؛
         * اینجا فقط یک پوشش بی‌فیلتر کافی است. */}
        <div className="relative z-10 w-full">
          <SafeBoundary>
            <AuthView
              open={authOpen}
              onOpenChange={(o) => {
                setAuthOpen(o);
                // بستن مودال «بدون ورود» → بازگشت به لندینگ (نه صفحهٔ خالی).
                // FIX(v10-bughunt): با تأخیر ۸۰۰ms و لغو در صورت ورود موفق —
                // قبلاً مسیرهای موفقیت هم به لندینگ پرتاب می‌شدند.
                if (!o) {
                  scheduleLandingReturn();
                }
              }}
              onTrialCreate={handleTrialCreate}
              onUserLoginSuccess={handleUserLoginSuccess}
              onSuperAdminLoginSuccess={handleSuperAdminLoginSuccess}
              onDemoAccess={() => {
                authedRef.current = true; // ناوبری به گیت دمو در جریان است — خروج به لندینگ لغو شود
                window.location.assign("/auth?start=demo");
              }}
            />
          </SafeBoundary>
        </div>

        <div className="mt-5 flex items-center gap-2 text-[11.5px] lnd-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--lnd-accent)]" aria-hidden="true" />
          اتصال امن • داده‌ها روی سرور شما • بدون نیاز به کارت بانکی
        </div>
        <Link href="/" className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--lnd-accent-ink)] transition hover:text-[var(--lnd-accent)]">
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          بازگشت به صفحهٔ اصلی
        </Link>
      </div>

      {/* مودال موفقیت تریال — نمایش اطلاعات ورود قبل از ورود به پنل */}
      <TrialSuccessModal
        open={!!trialCreds}
        onOpenChange={(o) => {
          if (!o) {
            // FIX(v10-bughunt): بستن مودال بدون ورود به پنل → برگشت به لندینگ
            // (قبلاً کاربر روی گیت خالی گیر می‌کرد)
            // RENTALOS-B: اگر ورود به پنل شروع شده، ریدایرکت لندینگ لغو می‌شود
            setTrialCreds(null);
            if (!trialEnterPanelRef.current) window.location.assign("/");
          }
        }}
        credentials={trialCreds}
        onEnterPanel={() => {
          trialEnterPanelRef.current = true;
          onAuthed({ view: "app" });
        }}
      />
    </div>
  );
}
