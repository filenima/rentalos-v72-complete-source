import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowRight, Package, ServerCog } from "lucide-react";
import { SourceDownloader } from "@/components/download/source-downloader";

/* ============================================================
 * /download — صفحهٔ دانلود سورس رنتال (v47)
 * ============================================================
 * مسیر مالک: پیشنمایش → صفحهٔ فروشگاه (/shop) → /download
 *  • دانلود تکه‌تکهٔ ۲MB + ادامهٔ خودکار + IndexedDB + SHA-256
 *  • انقضای دانلود بعد از دریافت (بدون نیاز به پنل ادمین)
 * robots: noindex — این صفحه برای عموم نیست.
 * ============================================================ */

export const metadata: Metadata = {
  title: "دانلود بستهٔ سورس",
  description: "دانلود امن بستهٔ کامل سورس رنتال — تکه‌تکه، قابل ادامه پس از قطعی، با صحت‌سنجی SHA-256.",
  robots: { index: false, follow: false },
};

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-100 via-white to-stone-100 dark:from-background dark:via-background dark:to-background">
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        {/* سربرگ */}
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-[12px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Package className="h-3.5 w-3.5" aria-hidden />
            بستهٔ رسمی سورس رنتال
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-foreground sm:text-3xl">
            دانلود سورس کامل
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-[13.5px] leading-7 text-muted-foreground">
            دانلود در تکه‌های ۲ مگابایتی انجام می‌شود؛ اگر اینترنت قطع شود خودکار ادامه می‌یابد، با
            رفرش مرورگر هم از بین نمی‌رود و در پایان صحت فایل با SHA-256 تأیید می‌شود.
          </p>
        </div>

        <SourceDownloader />

        {/* راهنمای نصب روی سرور */}
        <section className="mt-10 rounded-3xl border border-border bg-card p-6" aria-label="راهنمای نصب روی سرور">
          <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-foreground">
            <ServerCog className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
            بعد از دانلود — راهنمای سریع سرور
          </h2>
          <ol className="mt-4 space-y-3 text-[13px] leading-7 text-muted-foreground">
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-[11px] font-black text-emerald-700 dark:text-emerald-300">۱</span>
              <span>
                زیپ را روی سرور باز کنید و <code className="rounded bg-muted px-1.5 py-0.5 text-[11.5px]">bun install</code> را اجرا کنید.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-[11px] font-black text-emerald-700 dark:text-emerald-300">۲</span>
              <span>
                در فایل <code className="rounded bg-muted px-1.5 py-0.5 text-[11.5px]">.env</code> این دو خط را اضافه کنید تا دانلود سورس روی سرور شما برای همیشه بسته باشد:
                <br />
                <code className="mt-1.5 block rounded-lg bg-muted p-2.5 text-[11.5px] leading-6" dir="ltr">
                  NODE_ENV=production
                  <br />
                  SOURCE_DOWNLOAD_EXPIRED=1
                </code>
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-[11px] font-black text-emerald-700 dark:text-emerald-300">۳</span>
              <span>
                کلید انقضای اختصاصی خودتان را هم تعریف کنید:{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 text-[11.5px]" dir="ltr">SOURCE_EXPIRE_KEY=&lt;یک عبارت رمزی&gt;</code>{" "}
                — با آن می‌توانید هر زمان از راه دور وضعیت را عوض کنید.
              </span>
            </li>
          </ol>
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-emerald-500/[.07] p-3.5 text-[12px] leading-6 text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            حتی بدون انقضا، در حالت production دانلود سورس به‌صورت پیش‌فرض غیرفعال است؛ انقضا یک قفل
            دوم است که خودتان کنترلش را دارید.
          </p>
        </section>

        <p className="mt-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald-700 transition-colors hover:text-emerald-600 dark:text-emerald-400"
          >
            <ArrowRight className="h-4 w-4" aria-hidden />
            بازگشت به صفحهٔ اصلی
          </Link>
        </p>
      </main>
    </div>
  );
}
