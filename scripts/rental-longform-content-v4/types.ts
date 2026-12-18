// ============ RentalLongformSpecV4 — قرارداد محتوای ۴۹ مقالهٔ بلند Rental OS (v4) ============
// هر مقاله باید ≥۳۰۰۰ کلمه فارسی باشد و قواعد سختِ اعتبارسنجی اسکریپت درج را پاس کند.
// ----------------------------------------------------------------------------

export interface RentalLongformSpecV4 {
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
  /** تصویر کاور — فقط از تصاویر موجود /images/*.avif (لیست ALLOWED_V4_IMAGES) */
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
  /** فقط ۴ مقالهٔ کل مجموعه true می‌شوند (در اسکریپت درج تنظیم می‌شود) */
  featured?: boolean;
}

/** پیلارها + v2 + v3 — مقالات منتشرشدهٔ موجود (برای لینک‌سازی داخلی و relatedSlugs) */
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
  // بلند v3
  "crane-truck-rental-guide",
  "excavator-rental-guide-iran",
  "concrete-pump-mixer-rental",
  "welding-plasma-rental-guide",
  "surveying-equipment-rental",
  "cctv-camera-rental-guide",
  "led-screen-rental-guide",
  "conference-equipment-rental",
  "simultaneous-interpretation-rental",
  "streaming-equipment-rental",
  "walkie-talkie-rental-guide",
  "drone-rental-professional-guide",
  "corporate-laptop-rental",
  "server-network-rental-guide",
  "printer-copier-rental-guide",
  "office-furniture-rental-guide",
  "event-chairs-tables-rental",
  "espresso-machine-rental",
  "catering-equipment-rental",
  "home-medical-care-equipment",
  "ac-heater-rental-guide",
  "portable-toilet-shower-rental",
  "agricultural-machinery-rental",
  "laboratory-equipment-rental",
  "rental-software-selection-guide",
  "rental-kpi-guide",
  "vehicle-rental-management",
] as const;

/** تصاویر مجاز برای کاور و داخل متن — v4 (۲۵ قدیمی + ۱۲ جدید) */
export const ALLOWED_V4_IMAGES = [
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
  // — جدید v4 —
  "/images/rental-stage-lighting.avif",
  "/images/rental-tools.avif",
  "/images/rental-cleaning.avif",
  "/images/rental-coldstorage.avif",
  "/images/rental-safety.avif",
  "/images/rental-podcast.avif",
  "/images/rental-photobooth.avif",
  "/images/rental-vr.avif",
  "/images/rental-logistics.avif",
  "/images/rental-tehran.avif",
  "/images/rental-event-hall.avif",
  "/images/rental-camera-stabilizer.avif",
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

/** ۴۹ اسلاگ این نسخه — برای جلوگیری از تداخل */
export const V4_SLUGS = [
  // ---- تجهیزات: نورپردازی و سازه صحنه ----
  "stage-lighting-rental-guide",
  "truss-system-rental-guide",
  // ---- تجهیزات: صنعتی و ساختمانی مکمل ----
  "power-distribution-rental-guide",
  "hvac-chiller-rental-guide",
  "power-tools-rental-guide",
  "industrial-cleaning-equipment-rental",
  "cold-storage-container-rental",
  "portable-office-canex-rental",
  "safety-fire-equipment-rental",
  // ---- تجهیزات: رسانه و رویداد ----
  "gimbal-stabilizer-rental-guide",
  "podcast-studio-rental-guide",
  "vr-event-technology-rental",
  "photobooth-rental-guide",
  // ---- کسب‌وکار و مدیریت ----
  "rental-insurance-guide",
  "customer-credit-check-rental",
  "rental-fraud-prevention-guide",
  "damage-settlement-workflow",
  "equipment-lifecycle-management",
  "fleet-utilization-optimization",
  "excel-vs-rental-software",
  "quotation-automation-rental",
  "moadian-invoicing-rental",
  "rental-tax-deductions-guide",
  "delivery-logistics-rental-guide",
  "equipment-photography-listings",
  "rental-marketing-strategies",
  "last-minute-booking-management",
  "rental-business-scaling-guide",
  "customer-portal-rental-business",
  "warehouse-staff-training-rental",
  // ---- راهنماهای شهری (سئوی محلی) ----
  "tehran-construction-rental-guide",
  "mashhad-event-rental-guide",
  "isfahan-industrial-rental-guide",
  "shiraz-wedding-rental-guide",
  "tabriz-conference-rental-guide",
  "karaj-construction-rental-guide",
  "ahvaz-industrial-rental-guide",
  "qom-ceremony-rental-guide",
  "yazd-mining-rental-guide",
  "kerman-mining-rental-guide",
  // ---- راهنماهای سناریو/موضوعی تکمیلی ----
  "new-year-event-equipment-guide",
  "winter-heating-solutions-rental",
  "summer-cooling-solutions-rental",
  "film-production-complete-rental",
  "political-campaign-equipment-rental",
  "sports-event-equipment-rental",
  "festival-stage-production-rental",
  "corporate-retreat-equipment-rental",
  "school-university-equipment-rental",
  "hospital-clinic-equipment-rental",
] as const;
