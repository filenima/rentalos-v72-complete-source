"use client";

/* ============================================================
 * lib/heic-convert.ts — پشتیبانی از عکس‌های آیفون (HEIC/HEIF)
 * ============================================================
 * FIX(v62 — شکایت مالک: «عکس اپل میکنی خطا میده»):
 * عکس‌های iPhone با فرمت HEIC/HEIF هستند و هم سرور (sharp پیش‌ساخته
 * HEIC دیکد نمی‌کند) و هم مرورگرهای غیرسافاری آن را نمی‌شناسند.
 *
 * راه‌حل: تبدیل سمت کلاینت به JPEG «فقط وقتی لازم است» —
 *  • کتابخانهٔ heic2any (libheif/wasm ~۱٫۴MB) با dynamic import
 *    بارگذاری می‌شود؛ یعنی کاربری که هرگز عکس HEIC نمی‌فرستد،
 *    هیچ بایت اضافه‌ای دانلود نمی‌کند.
 *  • در سافاری/iOS که خودش HEIC را می‌فهمد هم تبدیل انجام می‌شود تا
 *    خروجی همیشه JPEG استاندارد باشد و سرور AVIF خودکار کار کند.
 *  • اگر تبدیل شکست خورد، فایل اصلی برگردانده می‌شود تا پیام خطای
 *    سرور (روشن و راهنما) نمایش داده شود — نه خطای بی‌صدا.
 * ============================================================ */

type Heic2AnyFn = (
  blob: Blob,
  opts: { to: "image/jpeg"; quality: number }
) => Promise<Blob | Blob[]>;

let heic2anyFn: Heic2AnyFn | null = null;

export function isHeicFile(file: File): boolean {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  return (
    name.endsWith(".heic") ||
    name.endsWith(".heif") ||
    name.endsWith(".hevc") ||
    type === "image/heic" ||
    type === "image/heif"
  );
}

/**
 * اگر فایل HEIC باشد به JPEG تبدیل می‌کند؛ در غیر این صورت همان فایل
 * بدون تغییر برمی‌گردد (هیچ هزینه‌ای برای عکس‌های معمولی).
 */
export async function convertHeicIfNeeded(file: File): Promise<File> {
  if (!isHeicFile(file)) return file;
  try {
    if (!heic2anyFn) {
      // بارگذاری تنبل — فقط برای کاربرانی که واقعاً عکس آیفون می‌فرستند
      const mod = (await import("heic2any")) as unknown as {
        default?: Heic2AnyFn;
      } & Heic2AnyFn;
      heic2anyFn = (typeof mod === "function" ? mod : mod.default) ?? null;
    }
    if (!heic2anyFn) return file;
    const out = await heic2anyFn(file, { to: "image/jpeg", quality: 0.9 });
    const jpegBlob = Array.isArray(out) ? out[0] : out;
    if (!jpegBlob || jpegBlob.size === 0) return file;
    const baseName = (file.name || "photo").replace(/\.(heic|heif|hevc)$/i, "");
    return new File([jpegBlob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    // تبدیل ناموفق (مثلاً wasm لود نشد) — فایل اصلی بگذار برود تا سرور
    // پیام روشن بدهد؛ خطای بی‌صدا نکنیم.
    return file;
  }
}
