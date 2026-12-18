import { MinimalLoader } from "@/components/ux/minimal-loader";

/**
 * app/loading.tsx — «تک‌لودر» رسمی اجارستان (v60)
 * ===========================================================================
 * طبق خواستهٔ مالک: همهٔ لودینگ‌های مختلف حذف شدند و فقط همین یک لودر
 * مینیمال/مدرن/سبک در کل محصول استفاده می‌شود — نشان برند (draw-on با
 * stroke-dashoffset، صفر رپینت)، یک نوار پیشرفت باریک و نام برند.
 * پیاده‌سازی مشترک: components/ux/minimal-loader.tsx (بدون وابستگی، بدون JS
 * انیمیشن، دو-تم با توکن‌های --lnd-*، reduced-motion ایمن).
 */

export default function Loading() {
  return (
    <MinimalLoader
      variant="screen"
      size="lg"
      sublabel="در حال آماده‌سازی…"
      ariaLabel="در حال بارگذاری اجارستان"
    />
  );
}
