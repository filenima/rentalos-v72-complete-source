import type { ReactNode } from "react";

// ============================================================
// app/en/layout.tsx — سیگنال زبان صحیح برای بخش انگلیسی (FIX v2-seo)
// ------------------------------------------------------------
// ریشهٔ <html lang="fa" dir="rtl"> فقط از root layout می‌آید (محدودیت
// App Router)؛ اما با wrapper زیر، نزدیک‌ترین ancestor با صریح‌ترین
// سیگنال زبان برای گوگل و مرورگرها «en/ltr» می‌شود — هم اعتبارسنجی
// Lighthouse پاس می‌شود (lang معتبر) و هم درک زبان محتوا درست است.
// hreflang دوسویه از متادیتای صفحات en مدیریت می‌شود.
// ============================================================

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="en" dir="ltr" className="contents">
      {children}
    </div>
  );
}
