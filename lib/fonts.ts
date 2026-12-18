import { Vazirmatn as _Vazirmatn, JetBrains_Mono as _JetBrainsMono } from "next/font/google";

/**
 * SPEED-SWEEP(F3):
 * - Vazirmatn (فونت هویت سایت، arabic+latin): دست‌نخورده — display:swap فعال است
 *   و preload آن لازم است (فونت اصلی تمام متن‌ها؛ حذفش FCP را خراب می‌کند).
 * - JetBrains Mono: در کل کدبیس ۴۶۵ استفادهٔ font-mono در ۱۳۱ فایل وجود دارد
 *   (پنل، سوپرادمین، بلاک‌های کد) → طبق قانون مأموریت (>۲۰ استفاده) فونت «حذف
 *   نمی‌شود» ولی preload:false شد: فایل فونت دیگر در ابتدای هر صفحه pre-connect/
 *   preload نمی‌شود و فقط وقتی المانی با font-mono واقعاً رندر شود fetch می‌شود
 *   (بیشتر صفحات عمومی اصلاً font-mono ندارند → یک دانلود فونت کمتر در لود اول).
 * - adjustFontFallback عمداً false نشد: مقدار پیش‌فرض (true) fallback فونت را با
 *   metrics هم‌اندازه می‌سازد و خاموش‌کردنش CLS متن فارسی در سواپ می‌دهد.
 */

const vazirmatn = _Vazirmatn({
 subsets: ["arabic", "latin"],
 variable: "--font-vazirmatn",
 display: "swap",
});

const jetbrainsMono = _JetBrainsMono({
 subsets: ["latin"],
 variable: "--font-jetbrains",
 display: "swap",
 preload: false,
});

export const Vazirmatn = vazirmatn;
export const JetBrainsMono = jetbrainsMono;
