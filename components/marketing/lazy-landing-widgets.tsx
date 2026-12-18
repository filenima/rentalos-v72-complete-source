"use client";

import * as React from "react";
import dynamic from "next/dynamic";

/**
 * ============ LazyLandingWidgets — ویجت‌های شناور لندینگ با بارگذاری تنبل ============
 * =============================================================================
 * SPEED(v54): همان الگوی اثبات‌شدهٔ components/blog/lazy-blog-widgets.tsx.
 *
 * سه ویجت شناورِ انتهای صفحهٔ اصلی تا حالا در «باندل اولیهٔ» لندینگ eager
 * می‌آمدند و با هیدریشن/LCP رقابت می‌کردند، در حالی که هیچ‌کدام در لحظهٔ لود
 * دیده نمی‌شوند:
 *  • MobileStickyCta — فقط بعد از ۶۰۰px اسکرول ظاهر می‌شود.
 *  • ExitIntentOffer — فقط هنگام قصد خروج (exit-intent / dwell ۶۰s) باز می‌شود.
 *  • FloatingContact — دکمهٔ شناور گوشه؛ بعد از idle مونت می‌شود.
 *
 * الان:
 *  ۱) next/dynamic با ssr:false → هر سه در چانک جدا، خارج از باندل اولیه.
 *  ۲) مونت فقط «بعد از بیکاری مرورگر» (requestIdleCallback با timeout ۱۵۰۰ms،
 *     fallback: ۹۰۰ms بعد از load) → صفر رقابت با هیدریشن/LCP.
 *  ۳) هیچ انیمیشن/قابلیتی حذف نمی‌شود — فقط لحظهٔ «دانلود/اجرا» عقب می‌افتد؛
 *     بعد از idle رفتار و ظاهر دقیقاً مثل قبل است.
 *  ۴) شبکهٔ ایمنی: اگر چانک لود نشد، fallback کامپوننت خالی است (لندینگ سالم می‌ماند).
 * =============================================================================
 */

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/** true فقط وقتی مرورگر بیکار شد (یا سقف ۱٫۵ ثانیه گذشت) */
function useIdleMounted(): boolean {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const w = window as IdleWindow;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      setMounted(true);
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(go, { timeout: 1500 });
      return () => {
        try {
          w.cancelIdleCallback?.(id);
        } catch {
          /* ignore */
        }
      };
    }
    const t = window.setTimeout(go, 900);
    return () => window.clearTimeout(t);
  }, []);

  return mounted;
}

const MobileStickyCtaImpl = dynamic(
  () =>
    import("@/components/landing-v5/mobile-sticky-cta")
      .then((m) => ({ default: m.MobileStickyCta }))
      .catch(() => ({ default: () => null })),
  { ssr: false }
);

const FloatingContactImpl = dynamic(
  () =>
    import("@/components/marketing/floating-contact")
      .then((m) => ({ default: m.FloatingContact }))
      .catch(() => ({ default: () => null })),
  { ssr: false }
);

const ExitIntentOfferImpl = dynamic(
  () =>
    import("@/components/marketing/exit-intent-offer")
      .then((m) => ({ default: m.ExitIntentOffer }))
      .catch(() => ({ default: () => null })),
  { ssr: false }
);

/** نوار اقدام چسبان موبایل — بعد از idle مونت می‌شود (قبل از آن اصلاً مرئی نیست) */
export function LazyMobileStickyCta() {
  const idle = useIdleMounted();
  if (!idle) return null;
  return <MobileStickyCtaImpl />;
}

/** تماس شناور — بعد از idle مونت می‌شود */
export function LazyFloatingContact() {
  const idle = useIdleMounted();
  if (!idle) return null;
  return <FloatingContactImpl />;
}

/** پاپ‌آپ خروج-intent — بعد از idle مونت می‌شود (تریگرِ آن به‌هرحال دیر است) */
export function LazyExitIntentOffer() {
  const idle = useIdleMounted();
  if (!idle) return null;
  return <ExitIntentOfferImpl />;
}
