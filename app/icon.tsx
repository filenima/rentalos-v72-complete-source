import { ImageResponse } from "next/og";
import { brandLogoImageResponse } from "@/lib/brand-logo";

// FIX(T5-SEO): فاوآیکون داینامیک — باید «لوگوی آپلودشدهٔ برند» را سرو کند.
// قبلاً این مسیر فقط نشان هندسی پیش‌فرض را می‌ساخت و از سوی layout.tsx هم
// ارجاعی به آن نبود (آیکون‌های ایستای SVG در metadata.icons جایگزینش شده
// بودند) → لوگوی آپلودشدهٔ سوپرادمین هرگز به مرورگر/گوگل نمی‌رسید.
//
// اکنون /icon منبع واحد فاوآیکون است (link rel="icon" در layout.tsx):
//  ۱) اگر سوپرادمین لوگو آپلود کرده باشد → بایت‌های خام همان فایل
//     (PNG/JPG/WebP/GIF) با کش ۵ دقیقه‌ای پاس می‌شود؛
//  ۲) در غیر این‌صورت → نشان پیش‌فرض رنتال (PNG 512×512).
//
// نکته گوگل: فاوآیکون کنار نتایج جستجو از <link rel="icon"> خوانده می‌شود؛
// مسیر نباید در robots.txt بلاک باشد (این مسیر ریشه‌ای است و بلاک نیست).

// nodejs (نه edge) — خواندن تنظیمات برندینگ از DB (Prisma) لازم است
export const runtime = "nodejs";
// هرگز ایستا/کش‌شده در زمان build نباشد — لوگو با تنظیمات سوپرادمین عوض می‌شود
export const dynamic = "force-dynamic";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** نشان جدید رنتال — «تقویم + تیک کهربایی» هم‌هویت با BrandMark و
 *  public/favicon.ico (تولیدشده با scripts/gen-icons.mjs). بدون گلیف قدیمی «ه». */
const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="0.5" stop-color="#10b981"/><stop offset="1" stop-color="#115e59"/></linearGradient></defs><rect x="0.5" y="0.5" width="29" height="29" rx="8.5" fill="url(#rg)"/><rect x="0.5" y="0.5" width="29" height="29" rx="8.5" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="0.7"/><g fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"><rect x="8.2" y="9" width="13.6" height="13.2" rx="2.9"/><path d="M11.8 6.9 v2.6"/><path d="M18.2 6.9 v2.6"/><path d="M8.2 13.3 h13.6" stroke-opacity="0.85" stroke-width="1.1"/></g><path d="M12.2 17.6 l2.6 2.6 l5 -5.4" fill="none" stroke="#fbbf24" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M25.8,3.5 c0.3,0.75 0.75,1.2 1.4,1.4 c-0.65,0.2 -1.1,0.65 -1.4,1.4 c-0.3,-0.75 -0.75,-1.2 -1.4,-1.4 c0.65,-0.2 1.1,-0.65 1.4,-1.4 Z" fill="#fbbf24" fill-opacity="0.95"/></svg>`;

export default async function Icon() {
  // ۱) لوگوی آپلودشدهٔ برند (پنل سوپرادمین → branding_logo_url) — پاس خام
  const logoResponse = await brandLogoImageResponse();
  if (logoResponse) return logoResponse;

  // ۲) fallback — نشان پیش‌فرض رنتال
  const dataUri = `data:image/svg+xml;base64,${btoa(MARK_SVG)}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img src={dataUri} width={512} height={512} alt="" />
      </div>
    ),
    { width: 512, height: 512 }
  );
}
