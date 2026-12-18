// ============================================================
// scripts/blog-content-v5/types.ts — قرارداد محتوای ۴۸ مقالهٔ بلند Rental OS (v5)
// ============================================================
// دسته‌بندی‌های جدید فارسی + داده‌های مشترک برای تولید مقاله‌های ۳۰۰۰+ کلمه‌ای.
// همهٔ مقالات با نشان «gen:rentalos-v5» در tags درج می‌شوند (idempotency + audit).
// ------------------------------------------------------------

export type PersianCategory =
  | "اجاره تجهیزات"
  | "مدیریت اجاره"
  | "قرارداد و حقوق"
  | "مالی و مالیات"
  | "بازاریابی و رشد"
  | "آموزش";

export const PERSIAN_CATEGORIES: PersianCategory[] = [
  "اجاره تجهیزات",
  "مدیریت اجاره",
  "قرارداد و حقوق",
  "مالی و مالیات",
  "بازاریابی و رشد",
  "آموزش",
];

/** نشان idempotency — داخل tags JSON ذخیره می‌شود */
export const MARKER = "gen:rentalos-v5";

/** تصاویر موجود روی دیسک (public/images/*.avif) — فقط همین‌ها مجازند */
export const ALLOWED_IMAGES = [
  "/images/rental-agriculture.avif",
  "/images/rental-asset-roi.avif",
  "/images/rental-camera-gear.avif",
  "/images/rental-camera-stabilizer.avif",
  "/images/rental-cleaning.avif",
  "/images/rental-coffee.avif",
  "/images/rental-coldstorage.avif",
  "/images/rental-conference.avif",
  "/images/rental-construction.avif",
  "/images/rental-contract-sign.avif",
  "/images/rental-crane-truck.avif",
  "/images/rental-delivery.avif",
  "/images/rental-drone.avif",
  "/images/rental-equipment-yard.avif",
  "/images/rental-event-hall.avif",
  "/images/rental-event.avif",
  "/images/rental-excavator.avif",
  "/images/rental-generator.avif",
  "/images/rental-hero-fleet.avif",
  "/images/rental-laptops.avif",
  "/images/rental-led-screen.avif",
  "/images/rental-logistics.avif",
  "/images/rental-maintenance.avif",
  "/images/rental-medical-home.avif",
  "/images/rental-medical.avif",
  "/images/rental-photobooth.avif",
  "/images/rental-podcast.avif",
  "/images/rental-qr-scan.avif",
  "/images/rental-safety.avif",
  "/images/rental-stage-lighting.avif",
  "/images/rental-tehran.avif",
  "/images/rental-toilet-trailer.avif",
  "/images/rental-tools.avif",
  "/images/rental-vr.avif",
] as const;

/** شهرهای معتبر برای لینک داخلی /cities/[city] */
export const VALID_CITY_SLUGS = [
  "tehran", "mashhad", "isfahan", "shiraz", "tabriz", "ahvaz", "karaj", "qom",
  "kerman", "yazd", "rasht", "sari", "bandar-abbas", "kermanshah", "hamedan",
  "arak", "ardabil", "urmia", "zanjan", "zahedan",
] as const;

/** صنایع معتبر برای لینک /industries/[slug] */
export const VALID_INDUSTRY_SLUGS = [
  "construction", "events", "film", "medical", "industrial", "power",
  "security", "tools", "decoration", "tents",
] as const;

/**
 * ۱۱۲ مقالهٔ منتشرشدهٔ اجاره‌ای موجود (v1-v4) — فقط همین‌ها + اسلاگ‌های همین
 * نسخه برای لینک‌سازی داخلی مجازند (لینک شکسته ممنوع).
 */
export const EXISTING_RENTAL_SLUGS = [
  "multi-branch-rental-management", "rental-business-iran-market",
  "rental-equipment-maintenance-schedule", "rental-deposit-damage-management",
  "equipment-roi-capital-efficiency", "rental-contract-digital-signature",
  "equipment-rental-calendar-reservations", "rental-equipment-management-guide",
  "generator-rental-guide-iran", "scaffolding-rental-guide",
  "manlift-forklift-rental-guide", "air-compressor-rental-guide",
  "camera-lens-rental-guide", "wedding-event-equipment-rental",
  "film-lighting-rental-guide", "tent-canex-rental-guide",
  "exhibition-decor-rental-guide", "stage-sound-rental-guide",
  "rental-pricing-strategy-guide", "rental-contract-clauses-guide",
  "deposit-guarantee-management", "late-return-penalty-guide",
  "rental-crm-guide", "equipment-warehouse-management",
  "qr-code-equipment-tracking", "rental-calendar-overbooking",
  "preventive-maintenance-rental", "rental-accounting-guide",
  "buy-vs-rent-equipment", "start-rental-business-iran",
  "seasonal-demand-rental", "rental-management-reports",
  "rental-management-mistakes", "construction-machinery-rental-iran",
  "medical-equipment-rental-guide", "crane-truck-rental-guide",
  "excavator-rental-guide-iran", "concrete-pump-mixer-rental",
  "welding-plasma-rental-guide", "surveying-equipment-rental",
  "cctv-camera-rental-guide", "led-screen-rental-guide",
  "conference-equipment-rental", "simultaneous-interpretation-rental",
  "streaming-equipment-rental", "walkie-talkie-rental-guide",
  "drone-rental-professional-guide", "corporate-laptop-rental",
  "server-network-rental-guide", "printer-copier-rental-guide",
  "office-furniture-rental-guide", "event-chairs-tables-rental",
  "espresso-machine-rental", "catering-equipment-rental",
  "home-medical-care-equipment", "ac-heater-rental-guide",
  "portable-toilet-shower-rental", "agricultural-machinery-rental",
  "laboratory-equipment-rental", "rental-software-selection-guide",
  "rental-kpi-guide", "vehicle-rental-management",
  "hospital-clinic-equipment-rental", "school-university-equipment-rental",
  "corporate-retreat-equipment-rental", "car-rental-fleet-management",
  "festival-stage-production-rental", "sports-event-equipment-rental",
  "rental-kpi-metrics-guide", "political-campaign-equipment-rental",
  "film-production-complete-rental", "summer-cooling-solutions-rental",
  "winter-heating-solutions-rental", "kerman-mining-rental-guide",
  "yazd-mining-rental-guide", "qom-ceremony-rental-guide",
  "mobile-toilet-shower-rental", "ahvaz-industrial-rental-guide",
  "karaj-construction-rental-guide", "cooling-heating-equipment-rental",
  "tabriz-conference-rental-guide", "shiraz-wedding-rental-guide",
  "isfahan-industrial-rental-guide", "mashhad-event-rental-guide",
  "tehran-construction-rental-guide", "warehouse-staff-training-rental",
  "coffee-machine-espresso-rental", "customer-portal-rental-business",
  "rental-business-scaling-guide", "event-furniture-rental-guide",
  "last-minute-booking-management", "equipment-photography-listings",
  "delivery-logistics-rental-guide", "photocopier-printer-rental",
  "rental-tax-deductions-guide", "moadian-invoicing-rental",
  "server-network-equipment-rental", "quotation-automation-rental",
  "damage-settlement-workflow", "laptop-computer-rental-guide",
  "fleet-utilization-optimization", "equipment-lifecycle-management",
  "drone-rental-guide-iran", "customer-credit-check-rental",
  "rental-insurance-guide", "live-streaming-equipment-rental",
  "photobooth-rental-guide", "vr-event-technology-rental",
  "simultaneous-translation-rental", "podcast-studio-rental-guide",
  "conference-av-equipment-rental", "safety-fire-equipment-rental",
  "portable-office-canex-rental", "led-screen-rental-guide",
  "cold-storage-container-rental", "industrial-cleaning-equipment-rental",
  "security-camera-rental-guide", "power-tools-rental-guide",
  "hvac-chiller-rental-guide", "surveying-equipment-rental-guide",
  "power-distribution-rental-guide", "air-compressor-rental-guide",
  "truss-system-rental-guide", "welding-machine-rental-guide",
  "stage-lighting-rental-guide", "gimbal-stabilizer-rental-guide",
  "rental-marketing-strategies", "rental-fraud-prevention-guide",
] as const;

// ---------------- ساختار دادهٔ هر تاپیک ----------------

export interface StatItem { figure: string; detail: string }
export interface Persona { name: string; role: string; city: string; story: string; result: string }
export interface CostItem { name: string; price: string; note: string }
export interface PainPoint { title: string; detail: string; cost: string }
export interface StepItem { title: string; detail: string; tip: string }
export interface MistakeItem { title: string; detail: string; fix: string }
export interface KpiItem { name: string; formula: string; target: string; why: string }
export interface FaqItem { q: string; a: string }
export interface RiskItem { risk: string; impact: string; mitigation: string }
export interface GlossaryItem { term: string; def: string }
export interface PhaseItem { phase: string; duration: string; action: string }
export interface SoftwareAngle { problem: string; feature: string; outcome: string }
export interface SeasonItem { season: string; demand: string; action: string }
export interface TableSpec { title: string; headers: string[]; rows: string[][] }
export interface SectionRef { tmpl: string; h2: string; lead?: string }

/** دادهٔ یکتای هر تاپیک — حداقل ۲۵+ داده‌نقطهٔ یکتا در هر تاپیک */
export interface TopicSpec {
  slug: string;
  title: string;
  metaTitle: string;      // ≤ 60 chars
  metaDescription: string; // ≤ 155 chars
  excerpt: string;        // 140..175 chars
  focusKeyword: string;
  category: PersianCategory;
  tags: string[];         // 6+ فارسی
  coverImage: string;     // از ALLOWED_IMAGES
  hero: { scene: string; hook: string; promise: string };
  stats: StatItem[];             // 6+
  personas: Persona[];           // 3
  items: CostItem[];             // 8+
  painPoints: PainPoint[];       // 6+
  steps: StepItem[];             // 8+
  mistakes: MistakeItem[];       // 6+
  kpis: KpiItem[];               // 6+
  faqs: FaqItem[];               // 6+
  risks: RiskItem[];             // 5+
  glossary: GlossaryItem[];      // 6+
  timeline: PhaseItem[];         // 5+
  softwareAngles: SoftwareAngle[]; // 5+
  seasonal: SeasonItem[];        // 4
  checklist: string[];           // 10+
  tables: { a: TableSpec; b: TableSpec; c: TableSpec };
  sectionPlan: SectionRef[];     // 9 بخش H2 یکتا
  cityLinks: string[];           // 2..4 از VALID_CITY_SLUGS
  relatedSlugs: string[];        // 3 از EXISTING_RENTAL_SLUGS
  industryLink: string;          // از VALID_INDUSTRY_SLUGS
  draft?: boolean;               // true → پیش‌نویس + صف انتشار
}

/** مقالهٔ ساخته‌شده (flagship دست‌نویس یا composed از build) */
export interface BuiltArticle {
  slug: string;
  title: string;
  excerpt: string;
  html: string;
  category: PersianCategory;
  tags: string[];
  coverImage: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  readingTime: number;
  draft: boolean;
  words: number; // پرشده در build/verify
}

/** spec مقالهٔ دست‌نویس (flagship) */
export interface FlagshipSpec {
  slug: string;
  title: string;
  excerpt: string;      // 140..175
  metaTitle: string;    // ≤ 60
  metaDescription: string; // ≤ 155
  focusKeyword: string;
  category: PersianCategory;
  tags: string[];       // 6+
  coverImage: string;
  html: string;         // بدون h1
  draft?: boolean;
}
