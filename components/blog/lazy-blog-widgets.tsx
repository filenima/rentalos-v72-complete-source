"use client";

import * as React from "react";
import dynamic from "next/dynamic";

/**
 * ============ LazyBlogWidgets — ویجت‌های کلاینت بلاگ با بارگذاری تنبل ============
 * =============================================================================
 * SPEED(3-b — موبایل/لپ‌تاپ ضعیف):
 * SavedArticlesFab و ArticleReadingTools هر دو framer-motion را import استاتیک
 * دارند (motion / AnimatePresence / useReducedMotion ≈ ۳۵-۵۰KB gz). قبلاً هر دو
 * مستقیم داخل صفحات سروریِ /blog و /blog/[slug] import می‌شدند → فریم‌ورک
 * انیمیشن در «مسیر بحرانی» اولین لود همهٔ صفحات عمومی بلاگ (JS eager) می‌آمد و
 * با هیدریشن/فونت/تصاویر رقابت می‌کرد.
 *
 * الان:
 *  ۱) next/dynamic با ssr:false → framer-motion و هر دو ویجت در چانک جدا
 *     بارگذاری می‌شوند (خارج از باندل اولیهٔ صفحه).
 *  ۲) مونت فقط «بعد از بیکاری مرورگر» (requestIdleCallback با timeout ۱۵۰۰ms،
 *     fallback: ۹۰۰ms بعد از load) → صفر رقابت با هیدریشن/LCP.
 *  ۳) رفتار کاملاً یکسان: هر دو ویجت صفر-SEO هستند (ابزار شناور؛ دادهٔ خودشان
 *     را در useEffect از localStorage می‌خوانند) پس SSR از ابتدا هم بی‌اثر بود.
 *     هیچ انیمیشن/قابلیتی حذف نشده — فقط لحظهٔ دانلود عقب افتاد.
 *  ۴) شبکهٔ ایمنی: اگر به هر دلیلی چانک لود نشد، fallback کامپوننت خالی است
 *     (مقاله/فهرست بدون مشکل کار می‌کند).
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

const SavedArticlesFabImpl = dynamic(
  () =>
    import("@/components/blog/saved-articles-fab")
      .then((m) => ({ default: m.SavedArticlesFab }))
      .catch(() => ({ default: () => null })),
  { ssr: false }
);

const ArticleReadingToolsImpl = dynamic(
  () =>
    import("@/components/blog/article-reading-tools")
      .then((m) => ({ default: m.ArticleReadingTools }))
      .catch(() => ({ default: () => null })),
  { ssr: false }
);

/** فهرست مقالات ذخیره‌شده — دکمهٔ شناور؛ بعد از idle مونت می‌شود */
export function LazySavedArticlesFab() {
  const idle = useIdleMounted();
  if (!idle) return null;
  return <SavedArticlesFabImpl />;
}

/** ابزار مطالعهٔ مقاله (نوار پیشرفت + ذخیره) — بعد از idle مونت می‌شود */
export function LazyArticleReadingTools(props: {
  slug: string;
  title: string;
  readingMinutes: number;
}) {
  const idle = useIdleMounted();
  if (!idle) return null;
  return <ArticleReadingToolsImpl {...props} />;
}
