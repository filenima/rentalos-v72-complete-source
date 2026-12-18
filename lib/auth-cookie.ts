/**
 * lib/auth-cookie.ts — آینهٔ کوکیِ وجود توکن (v8)
 * ==========================================================================
 * چرا: توکن در localStorage است که سرور نمی‌بیند. برای اینکه مسیر /app
 * بتواند «قبل از کامپایل گراف سنگین AppShell» بفهمد کاربر ناشناس است و
 * او را به /auth ریدایرکت کند، یک کوکی سبکِ فقط-علامت (بدون مقدار حساس)
 * هم‌زمان با ورود/خروج ست/پاک می‌شود.
 *
 * امنیت: این کوکی «خودِ توکن» نیست — فقط پرچم بله/خیر است و حتی اگر
 * کسی آن را جعل کند، فقط به صفحهٔ /app می‌رسد که بدون توکن واقعی،
 * سمت کلاینت به لندینگ برمی‌گردد. هیچ دسترسی‌ای به‌تنهایی نمی‌دهد.
 */

export const AUTH_COOKIE_NAME = "rentalos_has_token";

export function markAuthCookie(): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${AUTH_COOKIE_NAME}=1; path=/; max-age=2592000; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

export function clearAuthCookie(): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

/** خواندن سمت سرور (cookies() از next/headers) */
export function hasAuthCookie(cookieHeader: string | undefined | null): boolean {
  if (!cookieHeader) return false;
  return cookieHeader
    .split(";")
    .some((part) => part.trim().startsWith(`${AUTH_COOKIE_NAME}=`));
}
