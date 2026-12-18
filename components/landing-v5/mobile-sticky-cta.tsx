"use client";

import * as React from "react";
import Link from "next/link";
import { Play, X, Zap } from "lucide-react";

/* ============================================================
 * MobileStickyCTA — نوار اقدام چسبان موبایل (v8)
 * ============================================================
 * • فقط موبایل (hidden در lg به بالا)
 * • فقط بعد از ۶۰۰px اسکرول نمایان می‌شود (خواندن scrollY با rAF)
 * • قابل بستن — انتخاب کاربر در sessionStorage نگه داشته می‌شود
 * • z-[60]: پایین‌تر از منوی موبایل (z-[70])
 * • احترام به safe-area-inset-bottom (گوشه‌های iPhone)
 */

const DISMISS_KEY = "rentalos_sticky_cta_dismissed";

export function MobileStickyCta() {
  // پیش‌فرض: بسته — تا رندر SSR و اولین paint بدون ناهماهنگی باشد
  const [dismissed, setDismissed] = React.useState(true);
  const [passed, setPassed] = React.useState(false);

  React.useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      /* private mode */
    }
    setDismissed(seen);

    let raf = 0;
    const evaluate = () => {
      raf = 0;
      setPassed(window.scrollY > 600);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(evaluate);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    evaluate();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  if (dismissed) return null;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-[60] border-t border-border bg-background/92 px-3 pt-2 backdrop-blur-xl transition-transform duration-300 lg:hidden ${
        passed ? "translate-y-0" : "translate-y-full"
      }`}
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 10px)" }}
      dir="rtl"
      aria-label="دعوت به شروع رایگان"
    >
      <div className="mx-auto flex max-w-md items-center gap-2">
        <button
          type="button"
          onClick={dismiss}
          aria-label="بستن نوار اقدام"
          className="flex h-11 w-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
        <Link
          href="/auth?start=trial"
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-teal-600 to-teal-500 text-[13.5px] font-black text-white shadow-[0_6px_18px_rgba(13,148,136,.35)]"
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          شروع رایگان
        </Link>
        <Link
          href="/auth?start=demo"
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-card text-[13.5px] font-black text-foreground"
        >
          <Play className="h-4 w-4 text-teal-600" aria-hidden="true" />
          مشاهدهٔ دمو
        </Link>
      </div>
    </div>
  );
}
