"use client";

import * as React from "react";
import { MessageCircle, Phone, X, Headset, Send } from "lucide-react";

/* ============================================================
 * FloatingContact — نوار تماس شناور (جذب لید — رنتال v8)
 * ============================================================
 * دکمه‌های تماس سریع برای بازدیدکننده‌ای که آمادهٔ صحبت است:
 *  • تماس مستقیم (tel:)
 *  • واتس‌اپ (wa.me)
 *  • تلگرام (t.me)
 * روی موبایل بالای نوار پایین‌صفحه و روی دسکتاپ گوشهٔ پایین-راست.
 * سبک: بدون کتابخانهٔ انیمیشن — فقط CSS transition (روان روی موبایل).
 * مخفی‌شدن خودکار هنگام اسکرول به پایین برای پاک‌ماندن viewport موبایل.
 *
 * FIX(4-positions): پنل با position:absolute بالای دکمه شناور است و در
 * حالت بسته عرضش هم به w-0 جمع می‌شود — بنابراین هرگز جایگاه FAB را
 * جابه‌جا نمی‌کند. دکمه با right-4 به گوشهٔ پایین-راست می‌چسبد (قرارداد
 * RTL) و رنگ آن تک‌رنگِ teal برند است (بدون گرادیان). z-[65]: بالاتر از
 * نوار اقدام چسبان (z-[60]) و پایین‌تر از مودال‌ها (z-[70] و z-[200]).
 * ============================================================ */

// SPEED(v54): دادهٔ تماس به ماژول سادهٔ بدون-کلاینت منتقل شد (منبع واحد) —
// صفحات سروری که فقط «داده» لازم دارند دیگر ماژول کلاینت را وارد گراف نمی‌کنند.
// re-export برای سازگاری با مصرف‌کننده‌های فعلی (مثل /ofogh-plus) حفظ شد.
export { CONTACT } from "./contact-info";
import { CONTACT } from "./contact-info";

export function FloatingContact() {
  const [open, setOpen] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const lastScroll = React.useRef(0);

  // اسکرول به پایین → مخفی (فضای موبایل آزاد شود)؛ بالا → نمایش
  React.useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const goingDown = y > lastScroll.current && y > 400;
        setHidden(goingDown);
        lastScroll.current = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // بستن با Escape
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const waText = encodeURIComponent(
    "سلام! از سایت رنتال می‌آیم؛ دربارهٔ نرم‌افزار اجاره تجهیزات سؤال دارم."
  );

  return (
    <div
      className={`fixed bottom-20 right-4 z-[65] transition-all duration-300 lg:bottom-6 ${
        hidden ? "pointer-events-none translate-y-16 opacity-0" : "translate-y-0 opacity-100"
      }`}
      dir="rtl"
    >
      {/* پنل بازشونده — absolute بالای دکمه؛ در حالت بسته w-0 تا FAB جابه‌جا نشود */}
      <div
        id="floating-contact-panel"
        className={`absolute bottom-full right-0 mb-2.5 overflow-hidden transition-all duration-300 ${
          open ? "max-h-96 w-56 opacity-100" : "max-h-0 w-0 opacity-0"
        }`}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="w-56 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-[0_16px_48px_-16px_rgba(15,23,42,.35)] backdrop-blur">
          <p className="px-1 pb-2 pt-1 text-[11.5px] font-bold text-stone-400">
            پاسخگویی ۹ صبح تا ۹ شب — ۷ روز هفته
          </p>
          <a
            href={`tel:${CONTACT.phoneRaw}`}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-teal-50"
            onClick={() => setOpen(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-stone-800">تماس مستقیم</span>
              <span className="block text-[11px] font-semibold text-stone-400" dir="ltr">
                {CONTACT.phoneDisplay}
              </span>
            </span>
          </a>
          <a
            href={`https://wa.me/${CONTACT.whatsapp}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-emerald-50"
            onClick={() => setOpen(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-stone-800">واتس‌اپ</span>
              <span className="block text-[11px] font-semibold text-stone-400">پاسخ در چند دقیقه</span>
            </span>
          </a>
          {/* m-brand: آبی (sky) حذف شد — پالت برند فقط تیل/زمرد/کهربا */}
          <a
            href={`https://t.me/${CONTACT.telegram}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-teal-50"
            onClick={() => setOpen(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Send className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-stone-800">تلگرام</span>
              <span className="block text-[11px] font-semibold text-stone-400">@rentalos</span>
            </span>
          </a>
        </div>
      </div>

      {/* دکمهٔ اصلی — گرادیان یشمی برند (v53: رنگ تک‌رنگ قبلی جذاب نبود)، چسبیده به گوشهٔ راست */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="floating-contact-panel"
        aria-label={open ? "بستن راه‌های تماس" : "باز کردن راه‌های تماس با ما"}
        className="group relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-teal-700 text-white shadow-[0_10px_28px_-8px_rgba(5,150,105,.6)] ring-1 ring-white/25 transition-all duration-300 hover:scale-105 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
      >
        {/* حلقهٔ نبض */}
        {!open && (
          <span
            className="absolute inset-0 rounded-2xl bg-emerald-400/50"
            style={{ animation: "fc-ping 2.2s cubic-bezier(.4,0,.6,1) infinite" }}
            aria-hidden="true"
          />
        )}
        {open ? (
          <X className="relative h-6 w-6" aria-hidden="true" />
        ) : (
          <Headset className="relative h-6 w-6" aria-hidden="true" />
        )}
      </button>
      <style>{`@keyframes fc-ping { 0% { transform: scale(1); opacity: .55 } 75%,100% { transform: scale(1.5); opacity: 0 } } @media (prefers-reduced-motion: reduce) { [style*="fc-ping"] { animation: none !important } } /* FIX(v8): در حالت سبک (html.lite-mode) حلقهٔ نبض هم خاموش می‌شود — بدون تغییر ظاهر عادی */ html.lite-mode [style*="fc-ping"] { animation: none !important }`}</style>
    </div>
  );
}
