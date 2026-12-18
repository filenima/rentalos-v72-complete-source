// ============ RentalLongformSpec — قرارداد محتوای ۲۷ مقالهٔ بلند Rental OS (v2) ============
// هر مقاله باید ≥۳۰۰۰ کلمه فارسی باشد و قواعد سختِ اعتبارسنجی اسکریپت درج را پاس کند.
// ----------------------------------------------------------------------------

export interface RentalLongformSpec {
  /** اسلاگ لاتین یکتا (kebab-case) */
  slug: string;
  /** عنوان کامل فارسی — حداکثر ۶۵ کاراکتر */
  title: string;
  /** چکیده — ۱۴۰ تا ۱۷۵ کاراکتر */
  excerpt: string;
  /** عنوان متا — حداکثر ۶۵ کاراکتر */
  metaTitle: string;
  /** توضیحات متا — ۱۴۰ تا ۱۷۵ کاراکتر */
  metaDescription: string;
  /** کلمهٔ کلیدی کانونی فارسی */
  focusKeyword: string;
  /** ۸ تا ۱۲ کلیدواژهٔ فارسی مرتبط (لانگ‌تیل شامل شود) */
  keywords: string[];
  /** تصویر کاور — فقط از تصاویر موجود /images/*.avif */
  coverImage: string;
  /** ۶+ تگ فارسی */
  tags: string[];
  /**
   * HTML کامل مقاله — بدون <h1> (صفحه خودش h1 رندر می‌کند).
   * الزامات: ≥۸ <h2>، ≥۴ <table>، بخش «سوالات متداول» با ۵-۷ <h3> سؤال،
   * ≥۶ لینک داخلی به /blog/...، ≥۲ لینک /pricing، ≥۱ لینک /features،
   * ≥۱ لینک /industries/...، ۱-۲ <img> با loading="lazy" width="1200" height="630"؛
   * فقط ارقام فارسی در متن (حداکثر ۵ رقم لاتین)، صفر CJK، صفر ایموجی.
   */
  html: string;
  /** ۳ اسلاگ از مقالات منتشرشدهٔ موجود برای «مطالب مرتبط» */
  relatedSlugs: string[];
  /** فقط ۳ مقالهٔ کل مجموعه true می‌شوند (در اسکریپت درج تنظیم می‌شود) */
  featured?: boolean;
}

/** اسلاگهای ۸ پیلار منتشرشده — برای لینک‌سازی داخلی و relatedSlugs */
export const PUBLISHED_PILLAR_SLUGS = [
  "multi-branch-rental-management",
  "rental-business-iran-market",
  "rental-equipment-maintenance-schedule",
  "rental-deposit-damage-management",
  "equipment-roi-capital-efficiency",
  "rental-contract-digital-signature",
  "equipment-rental-calendar-reservations",
  "rental-equipment-management-guide",
] as const;

/** تصاویر اجاره‌ای مجاز برای کاور و داخل متن */
export const ALLOWED_RENTAL_IMAGES = [
  "/images/rental-asset-roi.avif",
  "/images/rental-camera-gear.avif",
  "/images/rental-construction.avif",
  "/images/rental-contract-sign.avif",
  "/images/rental-delivery.avif",
  "/images/rental-equipment-yard.avif",
  "/images/rental-event.avif",
  "/images/rental-generator.avif",
  "/images/rental-hero-fleet.avif",
  "/images/rental-maintenance.avif",
  "/images/rental-medical.avif",
  "/images/rental-qr-scan.avif",
  "/images/crm-customers.avif",
  "/images/inventory-warehouse.avif",
  "/images/invoice-management.avif",
] as const;
