// ============================================================
// scripts/blog-content-v5/topics.ts — قرارداد و تجمیع ۴۷ تاپیک اجاره‌ای v5
// ============================================================
// ۴۷ تاپیک هستهٔ مأموریت 6-b، دقیقاً با اسلاگ‌های مصوب:
//   ۳۲ مقالهٔ منتشرشده (PUBLISHED) + ۱۵ پیش‌نویس زمان‌بندی‌شده (DRAFT).
// seed.ts اسلاگ‌های موجود در DB را طبق قانون idempotency رد می‌کند.
// بقیهٔ فایل‌ها فقط از این ماژول import می‌کنند.
// ------------------------------------------------------------

export type PersianCategory =
  | "اجاره تجهیزات"
  | "مدیریت اجاره"
  | "قرارداد و حقوق"
  | "مالی و مالیات"
  | "بازاریابی و رشد"
  | "آموزش";

export interface TopicSection {
  h2: string;
  keyPoints: string[];
}

export interface TopicFaq {
  q: string;
  a: string;
}

export interface TopicTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface Topic {
  slug: string;
  title: string;            // عنوان فارسی جذاب (≤ ۷۲ کاراکتر)
  focusKeyword: string;     // کلمهٔ کلیدی کانونی
  category: PersianCategory;
  tags: string[];           // ۶+ تگ فارسی
  angle: string;            // تز یکتای مقاله (۱۴۰..۲۱۰ کاراکتر)
  audience: string;         // مخاطب هدف
  dataPoints: string[];     // ۲۲+ داده/نکته/عدد یکتا
  sections: TopicSection[]; // ۱۰+ اسکلت H2 با نکات کلیدی
  faqs: TopicFaq[];         // ۶+ پرسش و پاسخ
  tables: TopicTable[];     // ۲-۳ جدول (نرخ / ROI / مقایسه)
}

// ---------------- نقشهٔ تصویر کاور (فقط تصاویر موجود روی دیسک) ----------------

const COVER_KEYWORDS: [RegExp, string][] = [
  [/generator/, "/images/rental-generator.avif"],
  [/forklift|lift-truck/, "/images/rental-logistics.avif"],
  [/aerial|manlift|platform/, "/images/rental-safety.avif"],
  [/camera/, "/images/rental-camera-gear.avif"],
  [/sound|light|stage/, "/images/rental-stage-lighting.avif"],
  [/tent|canex/, "/images/rental-event.avif"],
  [/event-tent/, "/images/rental-event-hall.avif"],
  [/medical|patient|home-medical/, "/images/rental-medical.avif"],
  [/home-medical/, "/images/rental-medical-home.avif"],
  [/construction|scaffold|concrete|crane/, "/images/rental-construction.avif"],
  [/crane/, "/images/rental-crane-truck.avif"],
  [/tools|welding|industrial/, "/images/rental-tools.avif"],
  [/compressor/, "/images/rental-equipment-yard.avif"],
  [/drone/, "/images/rental-drone.avif"],
  [/av-|conference|interpretation|streaming/, "/images/rental-conference.avif"],
  [/office|laptop/, "/images/rental-laptops.avif"],
  [/chairs|tables/, "/images/rental-event-hall.avif"],
  [/deposit|contract|law|legal|dispute|permit/, "/images/rental-contract-sign.avif"],
  [/insurance|liability/, "/images/rental-safety.avif"],
  [/pricing|roi|utilization|fleet|idle|expansion|monetization|replacement|e-invoice|taxes|yield/, "/images/rental-asset-roi.avif"],
  [/calendar|reservation|qr|tracking|maintenance|lifecycle|multi-branch|branch/, "/images/rental-hero-fleet.avif"],
  [/tehran/, "/images/rental-tehran.avif"],
  [/mashhad|isfahan|shiraz|tabriz|ahvaz|karaj|qom/, "/images/rental-equipment-yard.avif"],
  [/software|spreadsheet|crm|implementation/, "/images/rental-laptops.avif"],
  [/marketing|website|booking|competitor|loyalty|digital/, "/images/rental-delivery.avif"],
];

const COVER_FALLBACK = [
  "/images/rental-equipment-yard.avif",
  "/images/rental-hero-fleet.avif",
  "/images/rental-tools.avif",
  "/images/rental-event.avif",
  "/images/rental-maintenance.avif",
  "/images/rental-delivery.avif",
  "/images/rental-asset-roi.avif",
  "/images/rental-logistics.avif",
];

export function hashSlug(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** تصویر کاور قطعی برای هر اسلاگ — فقط از تصاویر مجازِ موجود */
export function coverImageFor(slug: string): string {
  for (const [re, img] of COVER_KEYWORDS) if (re.test(slug)) return img;
  return COVER_FALLBACK[hashSlug(slug) % COVER_FALLBACK.length];
}

// ---------------- plan انتشار ----------------

/** ۴۷ اسلاگ هستهٔ مأموریت (به همین ترتیب) */
export const CORE_SLUGS: string[] = [
  "generator-rental-complete-guide-1404",
  "lift-truck-forklift-rental-guide",
  "aerial-work-platform-rental-guide",
  "professional-camera-rental-guide",
  "sound-light-rental-events",
  "event-tent-rental-guide",
  "medical-equipment-rental-guide",
  "construction-equipment-rental-guide",
  "industrial-tools-rental-guide",
  "welding-equipment-rental-guide",
  "scaffolding-rental-cost-guide",
  "concrete-pump-rental-guide",
  "crane-rental-guide-iran",
  "compressor-rental-guide",
  "rental-deposit-damage-management",
  "professional-rental-contract-guide",
  "rental-pricing-strategy-guide",
  "equipment-utilization-roi-guide",
  "reservation-calendar-double-booking",
  "rental-qr-tracking-guide",
  "rental-maintenance-schedule-guide",
  "multi-branch-rental-management",
  "rental-insurance-guide",
  "equipment-lifecycle-management",
  "rental-fleet-expansion-guide",
  "idle-equipment-monetization",
  "iran-rental-law-guide",
  "rental-e-invoice-guide",
  "rental-company-taxes-guide",
  "rental-business-permits-iran",
  "tehran-rental-market-guide",
  "mashhad-rental-market-guide",
  "isfahan-rental-market-guide",
  "shiraz-rental-market-guide",
  "tabriz-rental-market-guide",
  "ahvaz-rental-market-guide",
  "karaj-rental-market-guide",
  "qom-rental-market-guide",
  "rental-software-selection-guide",
  "spreadsheets-vs-rental-software",
  "rental-crm-guide",
  "rental-digital-marketing-guide",
  "rental-website-online-booking",
  "rental-competitor-analysis-guide",
  "drone-rental-guide-1404",
  "av-equipment-rental-corporate",
  "office-equipment-rental-guide",
];

/**
 * ۱۵ پیش‌نویسِ زمان‌بندی‌شده (۷۵ روز آینده)؛ ۳۲ تاپیک دیگر منتشر می‌شوند.
 * انتخاب: ۸ راهنمای شهری + ۷ تاپیک رشد/آموزش/تجهیزات رویدادی — هیچ‌کدام
 * در DB موجود نیستند، بنابراین هر ۱۵ پیش‌نویس واقعاً درج می‌شوند.
 */
export const DRAFT_SLUGS: string[] = [
  "tehran-rental-market-guide",
  "mashhad-rental-market-guide",
  "isfahan-rental-market-guide",
  "shiraz-rental-market-guide",
  "tabriz-rental-market-guide",
  "ahvaz-rental-market-guide",
  "karaj-rental-market-guide",
  "qom-rental-market-guide",
  "spreadsheets-vs-rental-software",
  "rental-digital-marketing-guide",
  "rental-website-online-booking",
  "rental-competitor-analysis-guide",
  "drone-rental-guide-1404",
  "av-equipment-rental-corporate",
  "office-equipment-rental-guide",
];

// ---------------- تجمیع بخش‌ها ----------------

import { PART_01 } from "./topics/part-01-equipment";
import { PART_02 } from "./topics/part-02-events-media";
import { PART_03 } from "./topics/part-03-medical-office";
import { PART_04 } from "./topics/part-04-construction";
import { PART_05 } from "./topics/part-05-operations";
import { PART_06 } from "./topics/part-06-management";
import { PART_07 } from "./topics/part-07-legal-finance";
import { PART_08 } from "./topics/part-08-cities-a";
import { PART_09 } from "./topics/part-09-cities-b";
import { PART_10 } from "./topics/part-10-growth";
import { PART_11 } from "./topics/part-11-education";

/** همهٔ ۴۷ تاپیک خام (به‌ترتیب تألیف بخش‌ها) */
const RAW_TOPICS: Topic[] = [
  ...PART_01,
  ...PART_02,
  ...PART_03,
  ...PART_04,
  ...PART_05,
  ...PART_06,
  ...PART_07,
  ...PART_08,
  ...PART_09,
  ...PART_10,
  ...PART_11,
];

/** ۴۷ تاپیک مأموریت — دقیقاً به‌ترتیب CORE_SLUGS */
export const TOPICS: Topic[] = CORE_SLUGS.map(
  (slug) => RAW_TOPICS.find((t) => t.slug === slug)
).filter((t): t is Topic => Boolean(t));

/** نام‌های مستعار سازگاری با نسخه‌های قبلی اسکریپت‌ها */
export const ALL_TOPICS: Topic[] = TOPICS;

// ---------------- اعتبارسنجی ساختاری تاپیک‌ها ----------------

export function validateTopics(): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const t of TOPICS) {
    if (seen.has(t.slug)) problems.push(`اسلاگ تکراری: ${t.slug}`);
    seen.add(t.slug);
    if (t.dataPoints.length < 22)
      problems.push(`${t.slug}: dataPoints=${t.dataPoints.length} < ۲۲`);
    if (t.sections.length < 10)
      problems.push(`${t.slug}: sections=${t.sections.length} < ۱۰`);
    if (t.faqs.length < 6) problems.push(`${t.slug}: faqs=${t.faqs.length} < ۶`);
    if (t.tables.length < 2) problems.push(`${t.slug}: tables=${t.tables.length} < ۲`);
    if (t.tags.length < 6) problems.push(`${t.slug}: tags=${t.tags.length} < ۶`);
    if (t.angle.length < 120 || t.angle.length > 230)
      problems.push(`${t.slug}: angle=${t.angle.length} (۱۲۰-۲۳۰)`);
    for (const s of t.sections)
      if (!s.keyPoints || s.keyPoints.length < 3)
        problems.push(`${t.slug}: بخش «${s.h2.slice(0, 24)}» keyPoints ناکافی`);
  }
  if (TOPICS.length !== 47)
    problems.push(`تعداد تاپیک=${TOPICS.length} (باید ۴۷ باشد)`);
  for (const s of CORE_SLUGS)
    if (!seen.has(s)) problems.push(`اسلاگ هسته غایب: ${s}`);
  for (const s of DRAFT_SLUGS)
    if (!seen.has(s)) problems.push(`اسلاگ پیش‌نویس غایب: ${s}`);
  return problems;
}
