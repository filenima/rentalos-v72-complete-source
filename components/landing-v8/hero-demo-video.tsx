"use client";

import * as React from "react";
import { Play, X } from "lucide-react";

/**
 * HeroDemoVideo (v72) — دکمهٔ «تماشای دمو» + لایت‌باکس ویدیوی ۹۰ثانیه‌ای هیرو.
 * الگوی Rentman: دموی ویدیویی در هیرو نرخ تبدیل را ۲-۳ برابر می‌کند.
 *
 * رفتار:
 *  • اگر سوپرادمین کلید `hero_demo_video_url` را در تنظیمات ذخیره کرده باشد،
 *    دکمه یک لایت‌باکس تمام‌عرض با پخش‌کنندهٔ بومی <video> باز می‌کند
 *    (autoplay + controls + بستن با Escape/کلیک بیرون).
 *  • اگر ویدیویی تنظیم نشده باشد، دکمه به دموی زنده (/auth?start=demo)
 *    لینک می‌شود — همان رفتار قبلی، بدون شکستگی.
 *
 * عملکرد: ویدیو preload="none" است و فقط با باز شدن مودال بارگیری می‌شود؛
 * رندر هیرو هیچ هزینهٔ اضافه‌ای نمی‌پردازد (لاگ‌های ضعیف‌لپ‌تاپ حفظ می‌شود).
 */
export function HeroDemoVideo({
  fallbackHref = "/auth?start=demo",
  label = "تماشای دمو",
  hint = "بدون ثبت‌نام",
}: {
  fallbackHref?: string;
  label?: string;
  hint?: string;
}) {
  const [videoUrl, setVideoUrl] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const dialogRef = React.useRef<HTMLDivElement>(null);

  // ویدیوی دمو از برندینگ عمومی (کش ۶۰ثانیه‌ای سرور) — یک fetch سبک
  React.useEffect(() => {
    let alive = true;
    fetch("/api/branding")
      .then((r) => r.json())
      .then((d: { data?: { demoVideoUrl?: string } }) => {
        if (alive && d?.data?.demoVideoUrl) setVideoUrl(d.data.demoVideoUrl);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Escape برای بستن + قفل اسکرول بدنه هنگام باز بودن مودال
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // حالت بدون ویدیو → لینک رفتار قبلی
  if (!videoUrl) {
    return (
      <a
        href={fallbackHref}
        className="lnd-btn-ghost group inline-flex h-[52px] items-center justify-center gap-2.5 rounded-2xl px-7 text-[14.5px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lnd-focus)] active:scale-[.98] sm:justify-start"
      >
        <span
          className="relative flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-teal-300/20 dark:text-teal-200"
          aria-hidden="true"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
        </span>
        {label}
        <span className="text-[11px] font-medium lnd-muted transition-colors group-hover:text-[var(--lnd-text)]">
          {hint}
        </span>
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="lnd-btn-ghost group inline-flex h-[52px] items-center justify-center gap-2.5 rounded-2xl px-7 text-[14.5px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lnd-focus)] active:scale-[.98] sm:justify-start"
        aria-haspopup="dialog"
      >
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-teal-300/20 dark:text-teal-200" aria-hidden="true">
          <Play className="h-3.5 w-3.5 fill-current" />
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" aria-hidden="true" />
        </span>
        {label}
        <span className="text-[11px] font-medium lnd-muted transition-colors group-hover:text-[var(--lnd-text)]">
          ۹۰ ثانیه
        </span>
      </button>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="دموی ویدیویی رنتال"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === dialogRef.current) setOpen(false);
          }}
        >
          <div className="relative w-full max-w-4xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute -top-12 left-0 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
              aria-label="بستن ویدیو"
            >
              <X className="h-5 w-5" />
            </button>
            <video
              src={videoUrl}
              className="aspect-video w-full rounded-2xl bg-black shadow-2xl"
              controls
              autoPlay
              playsInline
              preload="metadata"
              aria-label="دموی ۹۰ ثانیه‌ای محصول رنتال"
            >
              مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
            </video>
          </div>
        </div>
      )}
    </>
  );
}
