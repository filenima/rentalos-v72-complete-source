// ============================================================
// scripts/rental-blogs-content/types.ts — قرارداد دادهٔ ۸ پیلار Rental OS (Task 3-A)
// ============================================================
// هر ماژول محتوا یک RentalPostSpec صادر می‌کند؛ اسکریپت اصلی
// (scripts/add-rental-blogs.ts) اعتبارسنجی و درج می‌کند.
// محتوای html کامل و دست‌نویس است (بدون h1 — صفحه h1 را رندر می‌کند).
// ============================================================

export interface RentalPostSpec {
  /** اسلاگ یکتای لاتین */
  slug: string;
  /** عنوان کامل فارسی */
  title: string;
  /** چکیدهٔ ۱۴۰-۱۷۵ کاراکتری */
  excerpt: string;
  /** از تصاویر موجود public/images/ */
  coverImage: string;
  /** دستهٔ فارسی «مدیریت اجاره» */
  category: string;
  /** کلیدواژه‌های تگ (بدون نشانگرهای سیستمی — اسکریپت اضافه می‌کند) */
  tags: string[];
  /** ≤ ۶۰ کاراکتر */
  metaTitle: string;
  /** ≤ ۱۵۵ کاراکتر */
  metaDescription: string;
  focusKeyword: string;
  /** ISO UTC — پخش در ۴۰ روز اخیر، جدیدترین ~امروز */
  publishedAt: string;
  /** پست پیلار شاخص (پست ۱ و ۴) — در tags با «featured» نشانه‌گذاری می‌شود */
  featured: boolean;
  /** محتوای کامل HTML — ۱۲۰۰ تا ۲۰۰۰ کلمه */
  html: string;
}
