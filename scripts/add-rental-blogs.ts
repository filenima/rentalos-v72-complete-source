// ============================================================
// scripts/add-rental-blogs.ts — درج ۸ پیلار وبلاگ Rental OS (Task 3-A)
// ============================================================
// - ۸ مقالهٔ پیلار «مدیریت اجاره» (۱۲۰۰-۲۰۰۰ کلمه) در scripts/rental-blogs-content/
// - INSERT خالص؛ هیچ UPDATE/DELETE روی رکوردهای موجود
// - idempotent: اجرای دوم بدون رکورد تکراری (skip روی slug موجود)
//   --force = حذف ۸ رکورد خودِ این بچ (marker gen:rentalos-pillar1) و درج مجدد
// - پیش از درج: بکاپ VACUUM INTO backups/custom-before-rental-blogs.db
// - اعتبارسنجی: کلمات ۱۲۰۰-۲۰۰۰، metaTitle ≤۶۰، metaDescription ≤۱۵۵،
//   h2 ≥۵، جدول ≥۱، اشارهٔ Rental OS ≤۲، لینک /pricing ≤۲، لینک داخلی ≥۲،
//   صفر CJK/ایموجی، ارقام لاتین در متن ≤۵
// - نکتهٔ اسکیما: ستون views/featured در BlogPost وجود ندارد (برخلاف شرح وظیفه)؛
//   «featured» به‌صورت تگ روی پست‌های ۱ و ۴ نشانه‌گذاری می‌شود.
// اجرا:  bun scripts/add-rental-blogs.ts [--force]
// ============================================================

import { Database } from "bun:sqlite";
import fs from "node:fs";
import type { RentalPostSpec } from "./rental-blogs-content/types";
import { P1 } from "./rental-blogs-content/p1-rental-management-guide";
import { P2 } from "./rental-blogs-content/p2-calendar-reservations";
import { P3 } from "./rental-blogs-content/p3-contract-digital-signature";
import { P4 } from "./rental-blogs-content/p4-roi-capital-efficiency";
import { P5 } from "./rental-blogs-content/p5-deposit-damage";
import { P6 } from "./rental-blogs-content/p6-maintenance-schedule";
import { P7 } from "./rental-blogs-content/p7-iran-market";
import { P8 } from "./rental-blogs-content/p8-multi-branch";

const POSTS: RentalPostSpec[] = [P1, P2, P3, P4, P5, P6, P7, P8];

// ---------------- constants ----------------
const DB_PATH = "db/custom.db";
const BACKUP_PATH = "backups/custom-before-rental-blogs.db";
const MARKER = "gen:rentalos-pillar1";
const FORCE = process.argv.includes("--force");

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
const EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;
function countEmoji(s: string): number {
  return (s.match(EMOJI_RE) || []).length;
}
/** id قطعی از روی slug — الگوی cuid: cm + ۲۴ کاراکتر [a-z0-9] */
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
/** زمان مطالعهٔ واقع‌بینانه: ~۱۹۰ کلمه بر دقیقه، محدود به بازهٔ ۶-۱۲ */
function readingTime(words: number): number {
  return Math.max(6, Math.min(12, Math.round(words / 190)));
}

// ---------------- اعتبارسنجی محتوا ----------------
function validate(p: RentalPostSpec): string[] {
  const problems: string[] = [];
  const words = countWords(p.html);
  if (words < 1200) problems.push(`کلمات ${words} < ۱۲۰۰`);
  if (words > 2000) problems.push(`کلمات ${words} > ۲۰۰۰`);
  if (p.metaTitle.length > 60) problems.push(`metaTitle ${p.metaTitle.length} > ۶۰`);
  if (p.metaDescription.length > 155)
    problems.push(`metaDescription ${p.metaDescription.length} > ۱۵۵`);
  if (p.excerpt.length < 120 || p.excerpt.length > 180)
    problems.push(`excerpt=${p.excerpt.length} (۱۲۰-۱۸۰)`);
  const h2 = (p.html.match(/<h2>/g) || []).length;
  if (h2 < 5) problems.push(`h2=${h2} < ۵`);
  const tables = (p.html.match(/<table[\s>]/g) || []).length;
  if (tables < 1) problems.push(`جدول ${tables} < ۱`);
  const brandMentions = (p.html.match(/Rental OS/g) || []).length;
  if (brandMentions < 1 || brandMentions > 2)
    problems.push(`اشارهٔ Rental OS=${brandMentions} (۱-۲)`);
  const pricingLinks = (p.html.match(/href="\/pricing"/g) || []).length;
  if (pricingLinks < 1 || pricingLinks > 2)
    problems.push(`لینک /pricing=${pricingLinks} (۱-۲)`);
  const internalLinks = (p.html.match(/href="\/blog\//g) || []).length;
  if (internalLinks < 2) problems.push(`لینک داخلی ${internalLinks} < ۲`);
  const cjk = countCJK(p.html);
  if (cjk > 0) problems.push(`CJK=${cjk}`);
  const emo = countEmoji(p.html);
  if (emo > 0) problems.push(`ایموجی=${emo}`);
  const lat = latinDigitsInText(p.html);
  if (lat > 5) problems.push(`ارقام لاتین در متن: ${lat}`);
  const pub = new Date(p.publishedAt);
  if (Number.isNaN(pub.getTime())) problems.push("publishedAt نامعتبر");
  if (pub.getTime() > Date.now()) problems.push("publishedAt در آینده است");
  if (p.tags.length < 6) problems.push(`tags=${p.tags.length} < ۶`);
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

// یکتایی اسلاگ در بچ
const seen = new Set<string>();
for (const p of POSTS) {
  if (seen.has(p.slug)) {
    console.error(`اسلاگ تکراری در بچ: ${p.slug}`);
    process.exit(1);
  }
  seen.add(p.slug);
}
if (POSTS.length !== 8) {
  console.error(`تعداد پست = ${POSTS.length} (باید ۸ باشد)`);
  process.exit(1);
}
if (!POSTS.every((p) => p.category === "مدیریت اجاره")) {
  console.error("دستهٔ همهٔ پست‌ها «مدیریت اجاره» نیست.");
  process.exit(1);
}

// اعتبارسنجی پیش از هر تغییری در DB
const built: { spec: RentalPostSpec; words: number; problems: string[] }[] = [];
for (const p of POSTS) {
  const problems = validate(p);
  built.push({ spec: p, words: countWords(p.html), problems });
  const mark = problems.length === 0 ? "OK  " : "FAIL";
  console.log(
    `${mark} ${p.slug} — ${countWords(p.html)} کلمه، ${p.html.length} کاراکتر` +
      (problems.length ? ` | ${problems.join("؛ ")}` : "")
  );
}
const failures = built.filter((b) => b.problems.length > 0);
if (failures.length > 0) {
  console.error(`\n${failures.length} مقاله فاقد شرایط است — چیزی درج نشد.`);
  process.exit(1);
}

// idempotency
const existingSlugs = new Set(
  (db.query("SELECT slug FROM BlogPost").all() as any[]).map((r) => r.slug)
);
const oursSlugs = new Set(
  (
    db
      .query(`SELECT slug FROM BlogPost WHERE tags LIKE '%${MARKER}%'`)
      .all() as any[]
  ).map((r) => r.slug)
);
if (FORCE && oursSlugs.size > 0) {
  db.run(`DELETE FROM BlogPost WHERE tags LIKE '%${MARKER}%'`);
  console.log(`--force: ${oursSlugs.size} رکورد بچ قبلی حذف شد.`);
  for (const s of oursSlugs) existingSlugs.delete(s);
}
const toInsert = built.filter((b) => !existingSlugs.has(b.spec.slug));
const skipped = built.length - toInsert.length;
if (skipped > 0)
  console.log(`${skipped} مقاله از قبل موجود بود — رد شد (idempotent).`);

// snapshot برای اثبات دست‌نخوردگی رکوردهای دیگر
const snap = db
  .query(
    `SELECT COUNT(*) AS c, COALESCE(SUM(length(content)),0) AS len FROM BlogPost WHERE tags NOT LIKE '%${MARKER}%'`
  )
  .get() as any;

// بکاپ — پیش از اولین INSERT
if (toInsert.length > 0) {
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

const now = Date.now();
let inserted = 0;
const reportRows: {
  slug: string;
  title: string;
  words: number;
  rt: number;
  pub: string;
}[] = [];

db.transaction(() => {
  for (const b of toInsert) {
    const pubMs = new Date(b.spec.publishedAt).getTime();
    const tags = JSON.stringify([
      "cluster:rental-os",
      MARKER,
      ...(b.spec.featured ? ["featured"] : []),
      ...b.spec.tags,
    ]);
    db.run(insertSql, [
      detId(b.spec.slug),
      b.spec.slug,
      b.spec.title,
      b.spec.excerpt,
      b.spec.html.trim(),
      b.spec.coverImage,
      b.spec.category,
      tags,
      "PUBLISHED",
      pubMs,
      readingTime(b.words),
      b.spec.metaTitle,
      b.spec.metaDescription,
      b.spec.focusKeyword,
      b.spec.coverImage,
      `https://rentalos.ir/blog/${b.spec.slug}`,
      null,
      pubMs, // createdAt = publishedAt
      pubMs, // updatedAt
      null,
      null,
    ]);
    inserted++;
    reportRows.push({
      slug: b.spec.slug,
      title: b.spec.title,
      words: b.words,
      rt: readingTime(b.words),
      pub: new Date(pubMs).toISOString().slice(0, 10),
    });
  }
})();

// ---------------- راستی‌آزمایی نهایی ----------------
console.log("\n========== راستی‌آزمایی ==========");
const after = db.query("SELECT COUNT(*) AS c FROM BlogPost").get() as any;
console.log(`کل رکوردها: ${after.c} (قبل: ${before.c}، درج: ${inserted})`);
const rentalRows = db
  .query(
    `SELECT slug, title, readingTime, publishedAt, length(content) AS len FROM BlogPost WHERE category = 'مدیریت اجاره' ORDER BY publishedAt DESC`
  )
  .all() as any[];
console.log(`دستهٔ «مدیریت اجاره»: ${rentalRows.length} رکورد`);
const allPublished = rentalRows.every((r) => {
  // publishedAt از SQLite به‌صورت رشتهٔ ISO یا عدد برمی‌گردد
  const t = typeof r.publishedAt === "number" ? r.publishedAt : Date.parse(r.publishedAt);
  return t <= now + 1000;
});
console.log(`همهٔ PUBLISHED و publishedAt در گذشته: ${allPublished ? "بله" : "خیر!"}`);
const snapAfter = db
  .query(
    `SELECT COUNT(*) AS c, COALESCE(SUM(length(content)),0) AS len FROM BlogPost WHERE tags NOT LIKE '%${MARKER}%'`
  )
  .get() as any;
const untouched = snap.c === snapAfter.c && snap.len === snapAfter.len;
console.log(
  `رکوردهای غیرِ این بچ دست‌نخورده: ${untouched ? "بله" : "خیر!"} (${snap.c}=${snapAfter.c}، ${snap.len}=${snapAfter.len})`
);
console.log("\nslug | words | readingTime | publishedAt");
for (const r of reportRows)
  console.log(`${r.slug} | ${r.words} | ${r.rt} | ${r.pub}`);
if (
  rentalRows.length !== 8 ||
  !allPublished ||
  !untouched
) {
  console.error("\nراستی‌آزمایی نهایی ناکام!");
  process.exit(1);
}
console.log("\nهمهٔ شرط‌ها برقرار است: ۸ پیلار Rental OS درج شد.");
db.close();
