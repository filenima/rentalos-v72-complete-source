// ============ RentalLongformSpecV3 — قرارداد محتوای ۲۷ مقالهٔ بلند Rental OS (v3) ============
// هر مقاله باید ≥۳۰۰۰ کلمه فارسی باشد و قواعد سختِ اعتبارسنجی اسکریپت درج را پاس کند.
// ----------------------------------------------------------------------------

export interface RentalLongformSpecV3 {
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
  /** تصویر کاور — فقط از تصاویر موجود /images/*.avif (لیست ALLOWED_V3_IMAGES) */
  coverImage: string;
  /** ۶+ تگ فارسی */
  tags: string[];
  /**
   * HTML کامل مقاله — بدون <h1> (صفحه خودش h1 رندر می‌کند).
   * الزامات: ≥۸ <h2>، ≥۴ <table>، بخش «سوالات متداول» با ۵-۷ <h3> سؤال،
   * ≥۶ لینک داخلی یکتا به /blog/...، ۲-۴ لینک /pricing، ≥۱ لینک /features،
   * ≥۱ لینک /industries/...، ۱-۲ <img> با loading="lazy" width="1200" height="630"؛
   * فقط ارقام فارسی در متن (حداکثر ۵ رقم لاتین)، صفر CJK، صفر ایموجی، صفر بک‌تیک.
   */
  html: string;
  /** ۳ اسلاگ از مقالات منتشرشدهٔ موجود برای «مطالب مرتبط» */
  relatedSlugs: string[];
  /** فقط ۳ مقالهٔ کل مجموعه true می‌شوند (در اسکریپت درج تنظیم می‌شود) */
  featured?: boolean;
}

/** اسلاگهای ۸ پیلار + ۲۷ مقالهٔ بلند v2 — لینک‌سازی داخلی و relatedSlugs فقط از این مجموعه */
export const PUBLISHED_RENTAL_SLUGS = [
  // پیلارها (v1)
  "multi-branch-rental-management",
  "rental-business-iran-market",
  "rental-equipment-maintenance-schedule",
  "rental-deposit-damage-management",
  "equipment-roi-capital-efficiency",
  "rental-contract-digital-signature",
  "equipment-rental-calendar-reservations",
  "rental-equipment-management-guide",
  // بلند v2
  "generator-rental-guide-iran",
  "scaffolding-rental-guide",
  "manlift-forklift-rental-guide",
  "air-compressor-rental-guide",
  "camera-lens-rental-guide",
  "wedding-event-equipment-rental",
  "film-lighting-rental-guide",
  "tent-canex-rental-guide",
  "exhibition-decor-rental-guide",
  "stage-sound-rental-guide",
  "rental-pricing-strategy-guide",
  "rental-contract-clauses-guide",
  "deposit-guarantee-management",
  "late-return-penalty-guide",
  "rental-crm-guide",
  "equipment-warehouse-management",
  "qr-code-equipment-tracking",
  "rental-calendar-overbooking",
  "preventive-maintenance-rental",
  "rental-accounting-guide",
  "buy-vs-rent-equipment",
  "start-rental-business-iran",
  "seasonal-demand-rental",
  "rental-management-reports",
  "rental-management-mistakes",
  "construction-machinery-rental-iran",
  "medical-equipment-rental-guide",
] as const;

/** تصاویر مجاز برای کاور و داخل متن — v3 (۱۵ قدیمی + ۱۰ جدید) */
export const ALLOWED_V3_IMAGES = [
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
  // — جدید v3 —
  "/images/rental-crane-truck.avif",
  "/images/rental-excavator.avif",
  "/images/rental-led-screen.avif",
  "/images/rental-conference.avif",
  "/images/rental-laptops.avif",
  "/images/rental-coffee.avif",
  "/images/rental-medical-home.avif",
  "/images/rental-toilet-trailer.avif",
  "/images/rental-drone.avif",
  "/images/rental-agriculture.avif",
] as const;

/** صنایع معتبر برای لینک /industries/... */
export const VALID_INDUSTRY_SLUGS = [
  "construction",
  "events",
  "film",
  "medical",
  "industrial",
  "power",
  "security",
  "tools",
  "decoration",
  "tents",
] as const;

/** شهرهای معتبر برای لینک اختیاری /cities/... */
export const VALID_CITY_SLUGS = [
  "tehran",
  "isfahan",
  "shiraz",
  "mashhad",
  "tabriz",
  "ahvaz",
  "qom",
  "karaj",
  "rasht",
  "kermanshah",
  "urmia",
  "zahedan",
  "hamedan",
  "kerman",
  "yazd",
  "ardabil",
  "bandar-abbas",
  "arak",
  "zanjan",
  "sari",
] as const;
