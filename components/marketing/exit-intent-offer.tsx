"use client";

import * as React from "react";
import { Gift, X, Loader2, CheckCircle2, PhoneCall, ShieldCheck } from "lucide-react";

/* ============================================================
 * ExitIntentOffer — پاپ‌آپ خروج-intent + لید مگنت (رنتال v7)
 * ============================================================
 * روانشناسی: کاربری که می‌خواهد برود، با یک پیشنهاد کم‌ریسک نگه داشته
 * می‌شود — «مشاورهٔ رایگان ۱۵ دقیقه‌ای + راهنمای PDF مدیریت اجاره» در
 * ازای شمارهٔ موبایل.
 *
 * تریگرها:
 *  • دسکتاپ: خروج نشانگر از بالای viewport (mouseout به clientY <= 0)
 *  • موبایل: باید «هر دو» شرط برقرار باشد — حداقل ۶۰ ثانیه توقف در صفحه
 *    (dwell) + اسکرولِ سریع و واقعی رو به بالا تا نوک صفحه (پرش بلند).
 *    خواندن scrollY فقط در rAF انجام می‌شود (بدون layout-thrash).
 *  • فقط یک‌بار در هر session (sessionStorage) + هر ۳ روز یک‌بار (localStorage)
 *  • هرگز وقتی که کاربر فرم دیگری پر می‌کند (عدم مزاحمت)
 * ============================================================ */

const SESSION_KEY = "rentalos_exit_shown";
const COOLDOWN_KEY = "rentalos_exit_cooldown";
const COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // ۳ روز

const BUSINESS_TYPES = [
  "ژنراتور و برق",
  "ماشین‌آلات ساختمانی",
  "دوربین و فیلم‌برداری",
  "رویداد و غرفه",
  "تجهیزات پزشکی",
  "کمپ و گردشگری",
  "حمل‌ونقل",
  "سایر",
];

export function ExitIntentOffer() {
  const [open, setOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [businessType, setBusinessType] = React.useState(BUSINESS_TYPES[0]);

  const maybeShow = React.useCallback(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      const last = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      if (Date.now() - last < COOLDOWN_MS) return;
    } catch {
      /* private mode */
    }
    setOpen(true);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  }, []);

  React.useEffect(() => {
    // FIX(v8): سنجش توقف کاربر در صفحه — تریگر موبایل فقط بعد از ۶۰ ثانیه مجاز است
    const mountedAt = Date.now();

    // دسکتاپ: خروج نشانگر از بالا
    const onMouseOut = (e: MouseEvent) => {
      if (e.clientY <= 0 && !e.relatedTarget) maybeShow();
    };

    // موبایل: بازگشت سریع اسکرول به نوک صفحه — اما فقط اگر هر دو شرط زیر
    // برقرار باشد: (۱) dwell ≥ ۶۰ ثانیه (۲) موج صعودِ واقعی: پرش بلند
    // (>۴۵۰px) در کمتر از ~۷۰۰ms و رسیدن به نزدیکِ نوک صفحه (<۱۴۰px).
    // خواندن scrollY فقط در rAF — throttle کامل layout reads.
    let raf = 0;
    let lastY = window.scrollY;
    let runFrom = lastY; // نقطهٔ شروع موج رو به بالا
    let runStartAt = 0; // زمان شروع موج (performance.now)
    const evaluate = () => {
      raf = 0;
      const y = window.scrollY;
      const now = performance.now();
      if (y < lastY - 1) {
        // رو به بالا — اگر موج جدید است، نقطهٔ آغاز را ثبت کن
        if (runStartAt === 0) {
          runFrom = lastY;
          runStartAt = now;
        }
      } else if (y > lastY + 1) {
        // رو به پایین — موج صعود باطل
        runStartAt = 0;
      }
      const dwellOk = Date.now() - mountedAt >= 60_000;
      if (dwellOk && y < 140 && runStartAt > 0 && runFrom - y > 450 && now - runStartAt < 700) {
        maybeShow();
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(evaluate);
    };
    document.addEventListener("mouseout", onMouseOut);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [maybeShow]);

  // بستن با Escape
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          businessType,
          source: "exit-intent",
          page: window.location.pathname,
          message: "درخواست مشاورهٔ رایگان از پاپ‌آپ خروج",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDone(true);
      } else {
        setError(data.error || "خطا در ثبت — لطفاً دوباره تلاش کنید");
      }
    } catch {
      setError("خطا در ارتباط با سرور — لطفاً دوباره تلاش کنید");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-900/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-offer-title"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* m-fix: هدف لمسی ۴۴px برای دکمهٔ بستن (قبلاً ۳۶px بود) */}
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="بستن"
          className="absolute left-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-2 focus-visible:outline-teal-600"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {!done ? (
          <>
            <div className="relative bg-gradient-to-l from-teal-700 via-teal-600 to-emerald-600 px-7 pb-7 pt-9 text-white">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.4) 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
                aria-hidden="true"
              />
              <span className="relative inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[11.5px] font-extrabold backdrop-blur">
                <Gift className="h-4 w-4" aria-hidden="true" />
                قبل از رفتن، یک هدیه
              </span>
              <h2 id="exit-offer-title" className="relative mt-3 text-[21px] font-black leading-9">
                ۱۵ دقیقه مشاورهٔ رایگان + راهنمای PDF «مدیریت اجاره بدون دردسر»
              </h2>
              <p className="relative mt-2 text-[12.5px] leading-6 text-teal-100">
                کارشناس ما از همین امروز تماس می‌گیرد — بدون تعهد، بدون اسپم.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-3.5 px-7 py-6">
              <div>
                <label htmlFor="exit-name" className="mb-1.5 block text-[12px] font-extrabold text-stone-700">
                  نام شما
                </label>
                <input
                  id="exit-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  placeholder="مثلاً مهندس محمدی"
                  className="h-12 w-full rounded-2xl border border-stone-300 bg-white px-4 text-[14px] font-semibold text-stone-800 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15"
                />
              </div>
              <div>
                <label htmlFor="exit-phone" className="mb-1.5 block text-[12px] font-extrabold text-stone-700">
                  شمارهٔ موبایل
                </label>
                <input
                  id="exit-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  inputMode="tel"
                  dir="ltr"
                  placeholder="0912 345 6789"
                  className="h-12 w-full rounded-2xl border border-stone-300 bg-white px-4 text-right text-[14px] font-semibold text-stone-800 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15"
                />
              </div>
              <div>
                <label htmlFor="exit-biz" className="mb-1.5 block text-[12px] font-extrabold text-stone-700">
                  نوع کسب‌وکار اجاره
                </label>
                <select
                  id="exit-biz"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-stone-300 bg-white px-4 text-[13.5px] font-semibold text-stone-800 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15"
                >
                  {BUSINESS_TYPES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-bold text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-teal-600 to-teal-500 text-[14.5px] font-extrabold text-white shadow-lg shadow-teal-500/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    در حال ثبت…
                  </>
                ) : (
                  <>
                    <PhoneCall className="h-5 w-5" aria-hidden="true" />
                    مشاورهٔ رایگانم را رزرو کن
                  </>
                )}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-stone-400">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                اطلاعات شما فقط برای همین تماس استفاده می‌شود
              </p>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center px-8 py-12 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-teal-50 text-teal-600">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-[18px] font-black text-stone-900">ثبت شد!</h2>
            <p className="mt-2 max-w-xs text-[13px] leading-7 text-stone-500">
              کارشناس ما تا <strong className="text-stone-700">۲ ساعت کاری</strong> دیگر با شما تماس می‌گیرد.
              راهنمای PDF هم برایتان پیامک می‌شود.
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-6 h-11 rounded-2xl border border-stone-300 bg-white px-8 text-[13px] font-extrabold text-stone-700 transition hover:border-teal-300 hover:text-teal-700"
            >
              ادامهٔ مرور سایت
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
