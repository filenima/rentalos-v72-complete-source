/**
 * sanitizeImageUrl — اعتبارسنجی مرکزی آدرس تصویر (رنتال v49)
 * ================================================================
 * FIX(P0-v49): قبلاً ماژول تجهیزات هر URL دلخواهی را ذخیره می‌کرد و
 * ماژول کالاها URLهای بیرونی را بی‌صدا حذف می‌کرد — هر دو ناسازگار و
 * ناامن. حالا همه‌جا یک قاعده:
 *  ۱) مسیر داخلی: فقط با پیشوند /uploads/ و بدون مسیرپیمایی (.. یا \)
 *  ۲) آدرس بیرونی: فقط http(s) کامل با hostname معتبر
 *  ۳) هر چیز دیگر → null (تصویر ندارد؛ هرگز به <img> تزریق نمی‌شود)
 */

const SAFE_UPLOAD_PATH = /^\/uploads\/[a-zA-Z0-9._/-]+$/;

export function sanitizeImageUrl(input: unknown): string | null {
  const raw = typeof input === "string" ? input.trim() : "";
  if (!raw) return null;
  if (raw.length > 2048) return null;

  // مسیر داخلی — همان چیزی که /api/files/upload و مدیریت فایل‌ها می‌سازند
  if (raw.startsWith("/uploads/")) {
    if (!SAFE_UPLOAD_PATH.test(raw)) return null;
    if (raw.includes("..") || raw.includes("\\") || raw.includes("\0")) return null;
    return raw;
  }

  // آدرس بیرونی — فقط http(s)
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      if (!u.hostname || u.hostname.includes("..")) return null;
      return raw;
    } catch {
      return null;
    }
  }

  // data: و javascript: و هر چیز دیگری — ممنوع
  return null;
}
