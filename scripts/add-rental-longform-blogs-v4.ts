// ============================================================
// scripts/add-rental-longform-blogs-v4.ts — درج ۵۰ مقالهٔ بلند Rental OS v4
// ============================================================
// - ۵۰ مقالهٔ ۳۰۰۰+ کلمه‌ای از scripts/rental-longform-content-v4/ (۱۳ بچ)
// - INSERT خالص؛ هیچ UPDATE/DELETE روی رکوردهای موجود
// - idempotent: skip روی slug موجود؛ --force فقط رکوردهای خودِ این بچ (marker)
// - publishedAt: پخش‌شده در ۴۹ روز اخیر (روزهای فرد) ساعت ۰۹:۰۰ تهران
//   (تداخل با v3 که روزهای زوج را داشت — تقویم انتشار متراکم و طبیعی)
// - FIX(v4-seo#10): canonicalUrl = NULL (صفحه خودش self-canonical می‌سازد؛
//   مقدار هاردکد دامنه در دیتابیس ضدِ وایت‌لیبل بود)
// - ۴ مقالهٔ کلیدی تگ featured می‌گیرند
// - اعتبارسنجی سخت پیش از درج + بررسی وجود فایل کاور روی دیسک
// اجرا:  bun scripts/add-rental-longform-blogs-v4.ts [--force]
// ============================================================

import { Database } from "bun:sqlite";
import fs from "node:fs";
import type { RentalLongformSpecV4 } from "./rental-longform-content-v4/types";
import { PUBLISHED_RENTAL_SLUGS, ALLOWED_V4_IMAGES, V4_SLUGS } from "./rental-longform-content-v4/types";
import { LONGFORM_V4_BATCH_1 } from "./rental-longform-content-v4/batch-1";
import { LONGFORM_V4_BATCH_2 } from "./rental-longform-content-v4/batch-2";
import { LONGFORM_V4_BATCH_3 } from "./rental-longform-content-v4/batch-3";
import { LONGFORM_V4_BATCH_4 } from "./rental-longform-content-v4/batch-4";
import { LONGFORM_V4_BATCH_5 } from "./rental-longform-content-v4/batch-5";
import { LONGFORM_V4_BATCH_6 } from "./rental-longform-content-v4/batch-6";
import { LONGFORM_V4_BATCH_7 } from "./rental-longform-content-v4/batch-7";
import { LONGFORM_V4_BATCH_8 } from "./rental-longform-content-v4/batch-8";
import { LONGFORM_V4_BATCH_9 } from "./rental-longform-content-v4/batch-9";
import { LONGFORM_V4_BATCH_10 } from "./rental-longform-content-v4/batch-10";
import { LONGFORM_V4_BATCH_11 } from "./rental-longform-content-v4/batch-11";
import { LONGFORM_V4_BATCH_12 } from "./rental-longform-content-v4/batch-12";
import { LONGFORM_V4_BATCH_13 } from "./rental-longform-content-v4/batch-13";

const POSTS: RentalLongformSpecV4[] = [
  ...LONGFORM_V4_BATCH_1,
  ...LONGFORM_V4_BATCH_2,
  ...LONGFORM_V4_BATCH_3,
  ...LONGFORM_V4_BATCH_4,
  ...LONGFORM_V4_BATCH_5,
  ...LONGFORM_V4_BATCH_6,
  ...LONGFORM_V4_BATCH_7,
  ...LONGFORM_V4_BATCH_8,
  ...LONGFORM_V4_BATCH_9,
  ...LONGFORM_V4_BATCH_10,
  ...LONGFORM_V4_BATCH_11,
  ...LONGFORM_V4_BATCH_12,
  ...LONGFORM_V4_BATCH_13,
];

// ---------------- constants ----------------
const DB_PATH = "db/custom.db";
const BACKUP_PATH = "backups/custom-before-longform-v4.db";
const MARKER = "gen:rentalos-longform4";
const FORCE = process.argv.includes("--force");
const TOTAL = 50;
const FEATURED_SLUGS = new Set([
  "tehran-construction-rental-guide",
  "rental-fraud-prevention-guide",
  "fleet-utilization-optimization",
  "film-production-complete-rental",
]);
const NOW = Date.now();
const TEHRAN_9 = 5.5 * 3600 * 1000;

// ---------------- helpers ----------------
function countWords(html: string): number {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
}
const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf\u2e80-\u2eff\u3000-\u303f\uff01-\uff5e]/g;
function countCJK(s: string): number {
  return (s.match(CJK_RE) || []).length;
}
function latinDigitsInText(html: string): number {
  const textOnly = html
    .replace(/<[^>]+>/g, " ")
    .replace(/href="[^"]*"/g, " ")
    .replace(/src="[^"]*"/g, " ");
  return (textOnly.match(/[0-9]/g) || []).length;
}
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;
function countEmoji(s: string): number {
  return (s.match(EMOJI_RE) || []).length;
}
function detId(slug: string): string {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  let a = h >>> 0;
  for (let i = 0; i < 24; i++) {
    a = (Math.imul(a, 48271) + 11) >>> 0;
    out += chars[a % 36];
  }
  return "cm" + out;
}
function readingTime(words: number): number {
  return Math.max(10, Math.min(25, Math.round(words / 190)));
}
/** تاریخ انتشار پخش‌شده: index 0 = قدیمی‌ترین (۴۹ روز پیش، روزهای فرد)؛ آخرین = ۱ روز پیش */
function publishedAtFor(index: number): number {
  const daysAgo = (TOTAL - 1 - index) * 1 + 1; // 49 → 1 (روزهای پیوسته، جدیدترین دیروز)
  const dayStart = NOW - daysAgo * 24 * 3600 * 1000;
  const d = new Date(dayStart);
  const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return base + TEHRAN_9;
}

// ---------------- اعتبارسنجی محتوا ----------------
function validate(p: RentalLongformSpecV4): string[] {
  const problems: string[] = [];
  const words = countWords(p.html);
  if (words < 3000) problems.push(`کلمات ${words} < ۳۰۰۰`);
  if (words > 9000) problems.push(`کلمات ${words} > ۹۰۰۰`);
  if (p.metaTitle.length > 65) problems.push(`metaTitle ${p.metaTitle.length} > ۶۵`);
  if (p.metaDescription.length < 140 || p.metaDescription.length > 175)
    problems.push(`metaDescription=${p.metaDescription.length} (۱۴۰-۱۷۵)`);
  if (p.excerpt.length < 140 || p.excerpt.length > 175)
    problems.push(`excerpt=${p.excerpt.length} (۱۴۰-۱۷۵)`);
  if (p.title.length > 65) problems.push(`title ${p.title.length} > ۶۵`);
  const h2 = (p.html.match(/<h2[\s>]/g) || []).length;
  if (h2 < 8) problems.push(`h2=${h2} < ۸`);
  const tables = (p.html.match(/<table[\s>]/g) || []).length;
  if (tables < 4) problems.push(`جدول ${tables} < ۴`);
  if (/<h1[\s>]/.test(p.html)) problems.push("دارای h1 (ممنوع)");
  const faqIdx = p.html.indexOf("سوالات متداول");
  if (faqIdx < 0) problems.push("بخش سوالات متداول ندارد");
  else {
    const faqH3 = (p.html.slice(faqIdx).match(/<h3[\s>]/g) || []).length;
    if (faqH3 < 5 || faqH3 > 7) problems.push(`FAQ=${faqH3} (۵-۷)`);
  }
  const blogLinks = new Set(p.html.match(/href="\/blog\/([^"]+)"/g) || []).size;
  if (blogLinks < 6) problems.push(`لینک /blog یکتا=${blogLinks} < ۶`);
  const allowedTargets = new Set<string>(PUBLISHED_RENTAL_SLUGS);
  const badLinks = (p.html.match(/href="\/blog\/([^"]+)"/g) || [])
    .map((s) => s.replace('href="/blog/', "").replace('"', ""))
    .filter((t) => !allowedTargets.has(t) && !POSTS.some((x) => x.slug === t));
  if (badLinks.length) problems.push(`لینک نامعتبر: ${[...new Set(badLinks)].join(",")}`);
  const pricingLinks = (p.html.match(/href="\/pricing"/g) || []).length;
  if (pricingLinks < 2 || pricingLinks > 5) problems.push(`لینک /pricing=${pricingLinks} (۲-۵)`);
  if ((p.html.match(/href="\/features"/g) || []).length < 1) problems.push("لینک /features ندارد");
  if ((p.html.match(/href="\/industries\//g) || []).length < 1) problems.push("لینک /industries ندارد");
  const cjk = countCJK(p.html);
  if (cjk > 0) problems.push(`CJK=${cjk}`);
  const emo = countEmoji(p.html);
  if (emo > 0) problems.push(`ایموجی=${emo}`);
  if (p.html.includes("`")) problems.push("بک‌تیک در html");
  if (p.html.includes("${")) problems.push("template-inject در html");
  const lat = latinDigitsInText(p.html);
  if (lat > 5) problems.push(`ارقام لاتین در متن: ${lat}`);
  if (p.keywords.length < 8 || p.keywords.length > 12) problems.push(`keywords=${p.keywords.length} (۸-۱۲)`);
  if (p.tags.length < 6) problems.push(`tags=${p.tags.length} < ۶`);
  if (p.relatedSlugs.length !== 3) problems.push(`relatedSlugs=${p.relatedSlugs.length} (۳)`);
  else {
    const okSet = new Set<string>(PUBLISHED_RENTAL_SLUGS);
    for (const s of p.relatedSlugs)
      if (!okSet.has(s)) problems.push(`relatedSlug نامعتبر: ${s}`);
  }
  if (!(V4_SLUGS as readonly string[]).includes(p.slug)) problems.push(`slug خارج از لیست v4: ${p.slug}`);
  const allowedImgs = new Set<string>(ALLOWED_V4_IMAGES);
  if (!allowedImgs.has(p.coverImage)) problems.push(`coverImage نامعتبر: ${p.coverImage}`);
  else if (!fs.existsSync(`public${p.coverImage}`)) problems.push(`فایل کاور موجود نیست: ${p.coverImage}`);
  const srcs = p.html.match(/src="([^"]+)"/g) || [];
  for (const s of srcs) {
    const src = s.replace('src="', "").replace('"', "");
    if (!allowedImgs.has(src)) problems.push(`img نامعتبر: ${src}`);
    else if (!fs.existsSync(`public${src}`)) problems.push(`فایل img موجود نیست: ${src}`);
  }
  const brandMentions = (p.html.match(/Rental OS/g) || []).length;
  if (brandMentions < 1) problems.push("اشاره به Rental OS ندارد");
  return problems;
}

// ---------------- main ----------------
if (!fs.existsSync(DB_PATH)) {
  console.error(`خطا: ${DB_PATH} پیدا نشد — اجرا متوقف شد.`);
  process.exit(1);
}
const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode=WAL;");

const before = db.query("SELECT COUNT(*) AS c FROM BlogPost").get() as any;
console.log(`رکوردهای موجود: ${before.c}`);

const seen = new Set<string>();
for (const p of POSTS) {
  if (seen.has(p.slug)) {
    console.error(`اسلاگ تکراری در بچ: ${p.slug}`);
    process.exit(1);
  }
  seen.add(p.slug);
}
if (POSTS.length !== TOTAL) {
  console.error(`تعداد پست = ${POSTS.length} (باید ${TOTAL} باشد)`);
  process.exit(1);
}

const built: { spec: RentalLongformSpecV4; words: number; problems: string[]; pub: number }[] = [];
POSTS.forEach((p, i) => {
  const problems = validate(p);
  const words = countWords(p.html);
  built.push({ spec: p, words, problems, pub: publishedAtFor(i) });
  const mark = problems.length === 0 ? "OK  " : "FAIL";
  console.log(`${mark} ${p.slug} — ${words} کلمه` + (problems.length ? ` | ${problems.join("؛ ")}` : ""));
});
const failures = built.filter((b) => b.problems.length > 0);
if (failures.length > 0) {
  console.error(`\n${failures.length} مقاله فاقد شرایط است — چیزی درج نشد.`);
  process.exit(1);
}

// idempotency
const existingSlugs = new Set((db.query("SELECT slug FROM BlogPost").all() as any[]).map((r) => r.slug));
const oursSlugs = new Set(
  (db.query(`SELECT slug FROM BlogPost WHERE tags LIKE '%${MARKER}%'`).all() as any[]).map((r) => r.slug)
);
if (FORCE && oursSlugs.size > 0) {
  db.run(`DELETE FROM BlogPost WHERE tags LIKE '%${MARKER}%'`);
  console.log(`--force: ${oursSlugs.size} رکورد بچ قبلی حذف شد.`);
  for (const s of oursSlugs) existingSlugs.delete(s);
}
const toInsert = built.filter((b) => !existingSlugs.has(b.spec.slug));
const skipped = built.length - toInsert.length;
if (skipped > 0) console.log(`${skipped} مقاله از قبل موجود بود — رد شد (idempotent).`);

const snap = db
  .query(`SELECT COUNT(*) AS c, COALESCE(SUM(length(content)),0) AS len FROM BlogPost WHERE tags NOT LIKE '%${MARKER}%'`)
  .get() as any;

if (toInsert.length > 0) {
  if (!fs.existsSync("backups")) fs.mkdirSync("backups");
  if (fs.existsSync(BACKUP_PATH)) fs.unlinkSync(BACKUP_PATH);
  db.exec(`VACUUM INTO '${BACKUP_PATH}'`);
  const sz = fs.statSync(BACKUP_PATH).size;
  console.log(`بکاپ گرفته شد: ${BACKUP_PATH} (${(sz / 1048576).toFixed(1)} MB)`);
}

const insertSql = `INSERT INTO BlogPost
 (id, slug, title, excerpt, content, coverImage, category, tags, status, publishedAt,
  readingTime, metaTitle, metaDescription, focusKeyword, ogImage, canonicalUrl,
  authorId, createdAt, updatedAt, scheduleOrder, scheduledPublishAt)
 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

let inserted = 0;
db.transaction(() => {
  for (const b of toInsert) {
    const featured = FEATURED_SLUGS.has(b.spec.slug);
    const tags = JSON.stringify([
      "cluster:rental-os",
      MARKER,
      ...(featured ? ["featured"] : []),
      ...b.spec.tags,
    ]);
    db.run(insertSql, [
      detId(b.spec.slug),
      b.spec.slug,
      b.spec.title,
      b.spec.excerpt,
      b.spec.html.trim(),
      b.spec.coverImage,
      "مدیریت اجاره",
      tags,
      "PUBLISHED",
      b.pub,
      readingTime(b.words),
      b.spec.metaTitle,
      b.spec.metaDescription,
      b.spec.focusKeyword,
      b.spec.coverImage,
      null, // FIX(v4-seo#10): self-canonical در صفحه ساخته می‌شود
      null,
      b.pub,
      b.pub,
      null,
      null,
    ]);
    inserted++;
  }
})();

// ---------------- راستی‌آزمایی نهایی ----------------
console.log("\n========== راستی‌آزمایی ==========");
const after = db.query("SELECT COUNT(*) AS c FROM BlogPost").get() as any;
console.log(`کل رکوردها: ${after.c} (قبل: ${before.c}، درج: ${inserted})`);
const rentalRows = db
  .query(`SELECT slug, publishedAt, status FROM BlogPost WHERE category = 'مدیریت اجاره' ORDER BY publishedAt ASC`)
  .all() as any[];
console.log(`دستهٔ «مدیریت اجاره»: ${rentalRows.length} رکورد`);
const pubCount = db
  .query(`SELECT COUNT(*) AS c FROM BlogPost WHERE status = 'PUBLISHED'`)
  .get() as any;
console.log(`مجموع منتشرشده‌ها: ${pubCount.c}`);
const snapAfter = db
  .query(`SELECT COUNT(*) AS c, COALESCE(SUM(length(content)),0) AS len FROM BlogPost WHERE tags NOT LIKE '%${MARKER}%'`)
  .get() as any;
const intact = snapAfter.c === snap.c && snapAfter.len === snap.len;
console.log(`رکوردهای غیرِ-این‌بچ دست‌نخورده: ${intact ? "بله" : "خیر!"} (${snap.c} رکورد، ${Math.round(snap.len / 1024)}KB)`);
const totalWords = toInsert.reduce((s, b) => s + b.words, 0);
if (toInsert.length > 0)
  console.log(`مجموع کلمات درج‌شده: ${totalWords.toLocaleString("fa-IR")} (میانگین ${Math.round(totalWords / toInsert.length)} کلمه/مقاله)`);
console.log(`پست‌های featured: ${[...FEATURED_SLUGS].join("، ")}`);
if (!intact) process.exit(1);
db.close();
