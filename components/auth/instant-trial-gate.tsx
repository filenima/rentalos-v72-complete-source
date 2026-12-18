"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { toPersianDigits } from "@/lib/persian";
import { markAuthCookie } from "@/lib/auth-cookie";

/* ============================================================
 * InstantTrialGate — ساخت حساب آنی، دقیقاً مثل سورس حسابداری (v53)
 * ============================================================
 * چرا این کامپوننت وجود دارد:
 *  قبلاً مسیر /auth?start=trial اول فرم سنگین AuthView (چانک چند‌صده‌کیلوبایتی
 *  با framer-motion و radix) را لود می‌کرد و کاربر باید دوباره دکمه «ورود
 *  فوری» را پیدا و کلیک می‌کرد. روی موبایل/لپ‌تاپ ضعیف، همین چانک یا خیلی
 *  دیر می‌آمد یا اصلاً مونت نمی‌شد → اسکرین‌شات کاربر: صفحهٔ گیرکرده با
 *  اسکلتون که هیچ‌وقت فرم نمی‌شد و یوزرنیم/پسورد هرگز دیده نمی‌شد.
 *
 * راه‌حل — مثل سورس حسابداری:
 *  ۱) ورود به /auth?start=trial → بلافاصله (بدون هیچ فرمی) POST /api/trial/create
 *  ۲) نمایش پیشرفت مینیمال (~۱–۲ ثانیه)
 *  ۳) کارت اطلاعات ورود INLINE (نه Dialog!) — تمام‌واکنش‌گرا:
 *     یوزرنیم/رمز درشتِ monospace با کپی جداگانه + کپی همه + دانلود .txt
 *  ۴) دکمهٔ «ورود به پنل» + شمارش معکوس ورود خودکار (با اولین تعامل متوقف)
 *  ۵) در پس‌زمینه /app پیش‌گرم می‌شود تا ورود به پنل آنی باشد
 *
 * وابستگی‌ها: صفر کتابخانهٔ سنگین — فقط React + Tailwind + آیکون‌های lucide
 * (چانک ~۲۵KB) → حتی روی ضعیف‌ترین گوشی/مرورگر، فوری رندر می‌شود.
 * ============================================================ */

const USER_TOKEN_KEY = "hoshhesab_user_token";
const DEMO_STORAGE_KEY = "hoshhesab_demo_mode";
const COUNTDOWN_SECONDS = 12;

/** مراحل بصری ساخت حساب — چرخشی برای حس پیشرفت */
const STAGES = [
  "در حال ساخت حساب اختصاصی شما…",
  "آماده‌سازی سازمان و سال مالی…",
  "فعال‌سازی لایسنس ۷ روزهٔ حرفه‌ای…",
  "تقریباً آماده است؛ یک لحظه دیگر…",
] as const;

export interface InstantTrialCredentials {
  username: string;
  password: string;
  trialEndsAt: string;
  companyName?: string;
}

interface InstantTrialGateProps {
  /** بعد از ذخیرهٔ توکن و آماده‌شدن ورود، صدا زده می‌شود */
  onEnterPanel: () => void;
  /** نمایش فرم ورود کلاسیک (درخواست صریح کاربر) */
  onRequestLoginForm: () => void;
}

export function InstantTrialGate({ onEnterPanel, onRequestLoginForm }: InstantTrialGateProps) {
  const [phase, setPhase] = React.useState<"creating" | "done" | "error" | "existing">("creating");
  const [stage, setStage] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [creds, setCreds] = React.useState<InstantTrialCredentials | null>(null);
  const [existing, setHasExistingAccount] = React.useState<{ username: string; trialEndsAt: string } | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [copiedField, setCopiedField] = React.useState<"username" | "password" | "all" | null>(null);
  const [countdown, setCountdown] = React.useState(COUNTDOWN_SECONDS);
  const [countdownPaused, setCountdownPaused] = React.useState(false);
  const [enteringPanel, setEnteringPanel] = React.useState(false);
  const startedRef = React.useRef(false);
  const autoEnterFiredRef = React.useRef(false);

  // ─── ساخت حساب: POST فوری با حداکثر ۳ تلاش (فقط برای 5xx/404/شبکه) ───
  // HUNT-1/P3-fix: اگر از قبل توکن معتبر داریم (رفرش صفحه)، حساب جدید نساز —
  // قبلاً هر رفرش یک تنانت جدید می‌ساخت تا جایی که ضدتقلب خطا می‌داد و کاربرِ
  // صاحبِ حسابِ سالم، صفحهٔ خطا می‌دید.
  const createAccount = React.useCallback(async () => {
    setPhase("creating");
    setErrorMsg("");
    setStage(0);

    const existingToken = (() => {
      try {
        return localStorage.getItem(USER_TOKEN_KEY);
      } catch {
        return null;
      }
    })();
    if (existingToken) {
      try {
        const meRes = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${existingToken}` },
        });
        if (meRes.ok) {
          const meData = (await meRes.json().catch(() => ({}))) as {
            success?: boolean;
            data?: { username?: string; name?: string; trialEndsAt?: string };
            user?: { username?: string; name?: string; trialEndsAt?: string };
            tenant?: { name?: string };
          };
          // توجه: /api/auth/me کاربر را در «data» برمی‌گرداند (نه user)
          const meUser = meData.data ?? meData.user;
          if (meData.success && meUser?.username) {
            // حساب سالم وجود دارد — مستقیم به حالت «ورود با حساب موجود» برو
            setHasExistingAccount({
              username: meUser.username,
              trialEndsAt: meUser.trialEndsAt ?? "",
            });
            setPhase("existing");
            return;
          }
        }
      } catch {
        /* توکن نامعتبر است — حساب جدید ساخته می‌شود */
      }
    }

    let referralCode: string | null = null;
    try {
      referralCode = localStorage.getItem("hoshhesab_referral_code");
    } catch { /* private mode */ }
    let deviceFingerprint: string | undefined;
    try {
      const { getDeviceFingerprint } = await import("@/lib/device-fingerprint");
      deviceFingerprint = await getDeviceFingerprint();
    } catch { /* سرور از IP+UA می‌سازد */ }

    const body = JSON.stringify({
      referralCode: referralCode || undefined,
      deviceFingerprint: deviceFingerprint || undefined,
    });

    const MAX_ATTEMPTS = 3;
    const BACKOFF_MS = [1600, 4200];
    let res: Response | null = null;
    let lastErr: unknown = null;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        res = await fetch("/api/trial/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
        // 404/5xx گذرا بعد از ری‌استارت dev — 4xx واقعی (مثل rate-limit) نه
        if (res.status >= 500 || res.status === 404) {
          lastErr = new Error(`سرور موقتاً در دسترس نیست (${res.status})`);
          res = null;
        } else {
          break;
        }
      } catch (netErr) {
        lastErr = netErr;
        res = null;
      }
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, BACKOFF_MS[attempt] ?? 4200));
      }
    }

    if (!res) {
      setPhase("error");
      setErrorMsg(
        lastErr instanceof Error
          ? lastErr.message
          : "ارتباط با سرور برقرار نشد — اینترنت خود را بررسی کنید."
      );
      return;
    }

    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      token?: string;
      error?: string;
      user?: { username?: string; password?: string };
      trialEndsAt?: string;
      tenant?: { name?: string };
    };

    if (!data.success || !data.token || !data.user?.username || !data.user.password) {
      setPhase("error");
      setErrorMsg(data.error || "خطا در ساخت حساب — لطفاً دوباره تلاش کنید.");
      return;
    }

    // ذخیرهٔ توکن — کاربر از این لحظه واقعاً لاگین است
    try {
      localStorage.setItem(USER_TOKEN_KEY, data.token);
      localStorage.removeItem(DEMO_STORAGE_KEY);
      markAuthCookie();
    } catch { /* private mode */ }

    setCreds({
      username: data.user.username,
      password: data.user.password,
      trialEndsAt: data.trialEndsAt ?? "",
      companyName: data.tenant?.name,
    });
    setCountdown(COUNTDOWN_SECONDS);
    setCountdownPaused(false);
    autoEnterFiredRef.current = false;
    setPhase("done");

    // پیش‌گرم /app در پس‌زمینه — کامپایل/کش آماده شود تا ورود به پنل آنی باشد
    try {
      fetch("/app", { priority: "low" }).catch(() => {});
    } catch { /* ignore */ }
  }, []);

  // اجرای خودکار فقط یک‌بار
  React.useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void createAccount();
  }, [createAccount]);

  // چرخش مراحل بصری
  React.useEffect(() => {
    if (phase !== "creating") return;
    const t = setInterval(() => setStage((i) => (i + 1) % STAGES.length), 2600);
    return () => clearInterval(t);
  }, [phase]);

  const handleEnterPanel = React.useCallback(() => {
    setEnteringPanel(true);
    setCountdownPaused(true);
    onEnterPanel();
  }, [onEnterPanel]);

  // شمارش معکوس ورود خودکار — با اولین تعامل متوقف
  React.useEffect(() => {
    if (phase !== "done" || countdownPaused) return;
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          if (!autoEnterFiredRef.current) {
            autoEnterFiredRef.current = true;
            handleEnterPanel();
          }
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, countdownPaused, handleEnterPanel]);

  /** کپی با fallback موبایل (WebView بدون clipboard API) */
  const copyText = async (text: string, field: "username" | "password" | "all") => {
    setCountdownPaused(true); // تعامل کاربر — شمارش معکوس متوقف
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        ok = true;
      } catch { ok = false; }
    }
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  /** دانلود اطلاعات ورود به‌صورت .txt */
  const handleDownload = () => {
    if (!creds) return;
    setCountdownPaused(true);
    try {
      const loginUrl = typeof window !== "undefined" ? window.location.origin : "";
      const lines = [
        "اطلاعات ورود رنتال — لطفاً نگه دارید",
        "===========================================",
        "",
        ...(creds.companyName ? [`نام سازمان: ${creds.companyName}`] : []),
        ...(loginUrl ? [`آدرس ورود: ${loginUrl}`] : []),
        `نام کاربری: ${creds.username}`,
        `رمز عبور: ${creds.password}`,
        ...(creds.trialEndsAt
          ? [`تاریخ پایان تریال: ${new Date(creds.trialEndsAt).toLocaleDateString("fa-IR")}`]
          : []),
        "",
        "تاریخ تولید: " + new Date().toLocaleString("fa-IR"),
        "",
        "هشدار: این اطلاعات را در جای امنی ذخیره کنید.",
      ];
      const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rentalos-login-${creds.username}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { /* ignore */ }
  };

  // ─── فاز ساخت/خطا/حساب‌موجود: پیشرفت مینیمال ───
  // FIX(v53): قبلاً phase=existing از این بلوک بیرون می‌آمد و به کارت موفقیتِ
  // بدون داده می‌افتاد (یوزرنیم خالی!). حالا هر سه فاز داخل همین بلوک رندر می‌شوند.
  if (phase === "creating" || phase === "error" || phase === "existing") {
    const showExisting = phase === "existing" && existing;
    return (
      <div dir="rtl" className="relative z-10 w-full max-w-md px-4 text-center">
        {/* نشان برند */}
        <div className="lnd-glass mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl itg-breathe">
          <svg viewBox="0 0 96 96" className="h-9 w-9" fill="none" role="img" aria-label="رنتال">
            <rect x="18" y="22" width="60" height="56" rx="13" stroke="var(--lnd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M34 12 v10" stroke="var(--lnd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M62 12 v10" stroke="var(--lnd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M34 52 l10 10 l20 -21" stroke="var(--lnd-glow-text)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-lg font-extrabold tracking-tight lnd-text">رنتال</h1>
        <p className="mt-1 text-[13px] lnd-muted">
          {phase === "creating" ? "ساخت حساب آنی • ۷ روز رایگان" : showExisting ? "حساب فعال موجود است" : "ساخت حساب کامل نشد"}
        </p>

        {phase === "creating" ? (
          <>
            {/* نوار پیشرفت — RTL صحیح (از راست شروع می‌شود) */}
            <div className="mx-auto mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--lnd-divider)]" dir="rtl">
              <div className="itg-bar h-full w-[45%] rounded-full bg-gradient-to-l from-emerald-300 via-teal-400 to-teal-500" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[12.5px] text-[var(--lnd-accent-ink)]" aria-live="polite">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {STAGES[stage]}
            </div>
            <p className="mt-5 text-[11.5px] leading-6 lnd-muted">
              نیازی به پر کردن فرم نیست — یوزرنیم و رمز چند لحظهٔ دیگر نمایش داده می‌شود.
            </p>
          </>
        ) : showExisting ? (
          <>
            {/* حساب سالم از قبل موجود است (رفرش صفحه) — بدون ساخت حساب جدید */}
            <div className="lnd-glass mx-auto mt-6 max-w-sm rounded-2xl p-5">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15">
                <Check className="h-6 w-6 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
              </div>
              <p className="text-[13.5px] font-bold lnd-text">حساب فعال شما پیدا شد</p>
              <p className="mt-1.5 text-[12px] leading-6 lnd-muted">
                قبلاً با این مرورگر حساب ساخته‌اید: <span dir="ltr" className="font-mono text-emerald-700 dark:text-emerald-200">{existing.username}</span>
                — لازم نیست حساب جدید بسازید.
              </p>
              <button
                type="button"
                onClick={handleEnterPanel}
                className="lnd-btn-accent mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold active:scale-[.98]"
              >
                <Zap className="h-4 w-4" aria-hidden="true" />
                ورود مستقیم به پنل
              </button>
              <button
                type="button"
                onClick={() => void createAccount()}
                className="lnd-btn-ghost mt-2.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-5 text-[13px] font-semibold"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                ساخت یک حساب جدید
              </button>
            </div>
          </>
        ) : (
          <div className="lnd-glass mx-auto mt-6 max-w-sm rounded-2xl p-5">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15">
              <AlertTriangle className="h-6 w-6 lnd-glow-text" aria-hidden="true" />
            </div>
            <p className="text-[13px] leading-6 lnd-muted">{errorMsg}</p>
            <button
              type="button"
              onClick={() => void createAccount()}
              className="lnd-btn-accent mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold active:scale-[.98]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              تلاش مجدد
            </button>
            <button
              type="button"
              onClick={onRequestLoginForm}
              className="lnd-btn-ghost mt-2.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-5 text-[13px] font-semibold"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              ورود با حساب موجود
            </button>
          </div>
        )}

        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] lnd-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--lnd-accent)]" aria-hidden="true" />
          اتصال امن • بدون نیاز به کارت بانکی
        </div>
        <Link href="/" className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--lnd-accent-ink)] transition hover:text-[var(--lnd-accent)]">
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          بازگشت به صفحهٔ اصلی
        </Link>
        <style>{`
          .itg-bar { animation: itgBar 1.1s cubic-bezier(.4,0,.2,1) infinite; }
          .itg-breathe { animation: itgBreathe 4s ease-in-out infinite; }
          @keyframes itgBar { 0% { margin-inline-start: 100%; } 100% { margin-inline-start: -45%; } }
          @keyframes itgBreathe { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-6px);} }
          @media (prefers-reduced-motion: reduce) { .itg-bar, .itg-breathe { animation: none !important } }
        `}</style>
      </div>
    );
  }

  // ─── فاز موفق: کارت اطلاعات ورود — INLINE و تمام‌واکنش‌گرا ───
  const trialEndJalali = creds?.trialEndsAt
    ? new Date(creds.trialEndsAt).toLocaleDateString("fa-IR")
    : "";
  const daysLeft = creds?.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(creds.trialEndsAt).getTime() - Date.now()) / 86_400_000))
    : 0;
  const loginUrl = typeof window !== "undefined" ? window.location.origin : "";
  const credentialsText = [
    ...(creds?.companyName ? [`نام سازمان: ${creds.companyName}`] : []),
    ...(loginUrl ? [`آدرس ورود: ${loginUrl}`] : []),
    `نام کاربری: ${creds?.username ?? ""}`,
    `رمز عبور: ${creds?.password ?? ""}`,
    ...(trialEndJalali ? [`تاریخ پایان تریال: ${trialEndJalali}`] : []),
  ].join("\n");

  return (
    <div dir="rtl" className="relative z-10 w-full max-w-md px-3 sm:px-4">
      {/* کارت با قاب گرادیانی — بدون Dialog (واکنش‌گرای گارانتی‌شده)؛ TASK-3:
          تاریک = پنل تیرهٔ قبلی؛ روشن = کارت سفید روی کاغذ عاجی */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-400/60 p-[1.5px] shadow-2xl shadow-emerald-500/25">
        <div className="relative overflow-hidden rounded-[calc(1rem-1.5px)] bg-[var(--lnd-surface)]">
          {/* هدر */}
          <div className="relative px-4 pt-6 pb-4 text-center sm:px-6">
            <div className="absolute inset-0" aria-hidden="true">
              <div className="absolute -top-20 -right-10 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
              <div className="absolute -bottom-14 -left-8 h-32 w-32 rounded-full bg-teal-400/15 blur-3xl" />
            </div>
            <div className="relative">
              <div className="itg-pop mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 backdrop-blur-md dark:border-emerald-400/30 dark:bg-emerald-400/15">
                <Sparkles className="h-7 w-7 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
              </div>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                <Check className="h-3 w-3" aria-hidden="true" />
                حساب شما ساخته شد — ۷ روز رایگان فعال است
              </span>
              <h1 className="mt-3 text-xl font-extrabold tracking-tight lnd-text">
                اطلاعات ورود شما
              </h1>
              <p className="mt-1 text-[12px] lnd-muted">
                این اطلاعات را کپی یا دانلود کنید — برای ورود مجدد لازم است
              </p>
            </div>
          </div>

          {/* بدنه — اطلاعات ورود */}
          <div className="space-y-3.5 px-4 pb-5 sm:px-6 sm:pb-6">
            {/* نام کاربری */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium lnd-muted">
                <User className="h-3.5 w-3.5 text-emerald-600/80 dark:text-emerald-400/80" aria-hidden="true" />
                نام کاربری
              </label>
              <div className="flex items-stretch gap-1.5 sm:gap-2">
                <div
                  dir="ltr"
                  className="lnd-input min-w-0 flex-1 break-all rounded-xl border-primary/25 px-3 py-3.5 font-mono text-[15px] leading-relaxed shadow-inner select-all text-[var(--lnd-accent-ink)] sm:text-base"
                >
                  {creds?.username}
                </div>
                <button
                  type="button"
                  onClick={() => copyText(creds?.username ?? "", "username")}
                  aria-label="کپی نام کاربری"
                  className="lnd-btn-ghost flex h-12 w-12 shrink-0 items-center justify-center rounded-xl active:scale-95 sm:h-11 sm:w-11"
                >
                  {copiedField === "username" ? (
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* رمز عبور */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium lnd-muted">
                <Lock className="h-3.5 w-3.5 text-emerald-600/80 dark:text-emerald-400/80" aria-hidden="true" />
                رمز عبور
              </label>
              <div className="flex items-stretch gap-1.5 sm:gap-2">
                <div
                  dir="ltr"
                  className="lnd-input min-w-0 flex-1 break-all rounded-xl border-primary/25 px-3 py-3.5 font-mono text-[15px] leading-relaxed shadow-inner select-all text-[var(--lnd-accent-ink)] sm:text-base"
                >
                  {showPassword ? creds?.password : "•".repeat(Math.min(creds?.password.length ?? 8, 14))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPassword((s) => !s);
                    setCountdownPaused(true);
                  }}
                  aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
                  className="lnd-btn-ghost flex h-12 w-12 shrink-0 items-center justify-center rounded-xl active:scale-95 sm:h-11 sm:w-11"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(creds?.password ?? "", "password")}
                  aria-label="کپی رمز عبور"
                  className="lnd-btn-ghost flex h-12 w-12 shrink-0 items-center justify-center rounded-xl active:scale-95 sm:h-11 sm:w-11"
                >
                  {copiedField === "password" ? (
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* تاریخ پایان + یادآوری */}
            <div className="lnd-card-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl px-3.5 py-2.5">
              <span className="text-[13px] lnd-text-2">پایان تریال: {trialEndJalali}</span>
              <span className="text-[11px] lnd-muted">({toPersianDigits(daysLeft)} روز باقی‌مانده)</span>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[11.5px] leading-5 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-100/90">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 lnd-glow-text" aria-hidden="true" />
              <p>
                <span className="font-semibold text-amber-900 dark:text-amber-200">حتماً ذخیره کنید</span> — برای ورود مجدد به همین اطلاعات نیاز دارید.
              </p>
            </div>

            {/* کپی همه + دانلود */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => copyText(credentialsText, "all")}
                className="lnd-btn-ghost inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-[var(--lnd-accent-ink)] active:scale-[.98]"
              >
                {copiedField === "all" ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                کپی همهٔ اطلاعات
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="lnd-btn-ghost inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-[var(--lnd-accent-ink)] active:scale-[.98]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                دانلود فایل ورود (.txt)
              </button>
            </div>

            {/* نوار شمارش معکوس */}
            <div className="relative h-1 w-full overflow-hidden rounded-full bg-[var(--lnd-divider)]" aria-hidden="true">
              <div
                className="absolute inset-y-0 right-0 bg-gradient-to-l from-emerald-400 to-teal-400 transition-all duration-1000 ease-linear"
                style={{ width: `${(countdown / COUNTDOWN_SECONDS) * 100}%` }}
              />
            </div>

            {/* ورود به پنل */}
            <button
              type="button"
              onClick={handleEnterPanel}
              disabled={enteringPanel}
              className="lnd-btn-accent inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold active:scale-[.98] disabled:opacity-70"
            >
              {enteringPanel ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  در حال ورود به پنل…
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  ورود به پنل
                  {countdown > 0 && !countdownPaused && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/15 text-[10px]">
                      {toPersianDigits(countdown)}
                    </span>
                  )}
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-center text-[10.5px] leading-5 lnd-muted">
              {countdownPaused
                ? "ورود خودکار متوقف شد — هر وقت آماده بودید دکمهٔ ورود را بزنید"
                : countdown > 0
                  ? `ورود خودکار تا ${toPersianDigits(countdown)} ثانیهٔ دیگر`
                  : "در حال ورود به پنل…"}
            </p>
          </div>
        </div>
      </div>

      {/* لینک‌های پایین کارت */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={onRequestLoginForm}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--lnd-accent-ink)] transition hover:text-[var(--lnd-accent)]"
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          ورود با حساب موجود
        </button>
        <Link href="/" className="inline-flex items-center gap-1.5 text-[12px] font-semibold lnd-muted transition hover:text-[var(--lnd-text)]">
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          صفحهٔ اصلی
        </Link>
      </div>
      <style>{`
        .itg-pop { animation: itgPop .6s cubic-bezier(.34,1.56,.64,1) both; }
        @keyframes itgPop { from { transform: scale(.4); opacity: 0 } to { transform: scale(1); opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .itg-pop { animation: none !important } }
      `}</style>
    </div>
  );
}
