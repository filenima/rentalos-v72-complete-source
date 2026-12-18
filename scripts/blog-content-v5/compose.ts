// ============================================================
// scripts/blog-content-v5/compose.ts — آهنگر مقاله‌های v5
// ============================================================
// از Topic (دادهٔ یکتا) + قالب‌های sections.ts یک مقالهٔ کامل می‌سازد:
//   مقدمهٔ ۲۰۰+ کلمه → ۱۴ بخش بدنه (۷ تألیفی + ۷ قالبی + ۱ چرخشی) →
//   سوالات متداول → مطالب مرتبط (لینک داخلی امن) → نتیجه‌گیری +
//   CTA «شروع ۷ روز تست رایگان».
// تضمین طول: تا رسیدن به ≥۳۰۵۰ کلمه، بخش‌های «عمق بیشتر» از
// dataPoints استفاده‌نشده الصاق می‌شود — بدون placeholder.
// ------------------------------------------------------------

import type { Topic } from "./topics";
import { TOPICS, DRAFT_SLUGS, hashSlug } from "./topics";
import * as S from "./sections";
import type { DataProvider } from "./sections";

// ---------------- شمارش کلمه (بدون HTML) ----------------

export function countWords(html: string): number {
  return html
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

// ---------------- ابزارهای متا ----------------

function clampText(s: string, max: number): string {
  const out = s.trim();
  if (out.length <= max) return out;
  let cut = out.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  if (sp > max * 0.6) cut = cut.slice(0, sp);
  return cut.replace(/[،؛,.\s]+$/, "") + "…";
}

function buildExcerpt(t: Topic): string {
  const frames = [
    `${t.angle} در این راهنما، اعداد واقعی بازار، فرایند گام‌به‌گام، نکات حقوقی و چک‌لیست عملی را کنار هم مرور می‌کنیم.`,
    `${t.angle} راهنمای عملی با جدول نرخ به تومان، چک‌لیست و پرسش‌های متداول برای فعالان بازار اجاره ایران.`,
    `${t.angle} هر آنچه ${t.audience} باید بدانند: از قیمت‌گذاری و قرارداد تا تحویل، تسویه و ابزار مدیریتی.`,
    `${t.angle} یک نقشهٔ کامل از هزینه‌ها، ریسک‌ها و فرایندهای درست، همراه با دادهٔ میدانی بازار ایران.`,
  ];
  return frames[hashSlug(t.slug + "::excerpt") % frames.length];
}

/** متای سئو + زمان مطالعه برای یک مقالهٔ.compose شده */
export function buildArticleMeta(t: Topic, html: string) {
  const words = countWords(html);
  const excerpt = buildExcerpt(t);
  return {
    words,
    excerpt,
    metaTitle: clampText(t.title, 60),
    metaDescription: clampText(excerpt, 155),
    readingTime: Math.max(1, Math.round(words / 200)),
  };
}

// ---------------- لینک‌های داخلی خواهری (امن) ----------------

/** ۳ مقالهٔ خواهر: ۲ هم‌دسته + ۱ از دستهٔ دیگر — فقط از مجموعهٔ «منتشرشونده» */
function siblingLinks(t: Topic): string[] {
  const publishable = TOPICS.filter(
    (x) => x.slug !== t.slug && !DRAFT_SLUGS.includes(x.slug)
  );
  const sameCat = publishable.filter((x) => x.category === t.category);
  const otherCat = publishable.filter((x) => x.category !== t.category);
  const picks: Topic[] = [];
  const h = hashSlug(t.slug + "::sib");
  for (let k = 0; k < 2 && sameCat.length > 0; k++) {
    const p = sameCat[(h + k * 3) % sameCat.length];
    if (p && !picks.includes(p)) picks.push(p);
  }
  if (otherCat.length > 0) {
    const p = otherCat[(h * 7 + 1) % otherCat.length];
    if (p && !picks.includes(p)) picks.push(p);
  }
  while (picks.length < 3 && publishable.length > picks.length) {
    const p = publishable[(h * 11 + picks.length * 5) % publishable.length];
    if (p && !picks.includes(p)) picks.push(p);
    else break;
  }
  return picks.map(
    (p) => `<a href="/blog/${p.slug}">${p.title}</a>`
  );
}

// ---------------- چرخش واریانت‌ها ----------------

const INTROS = [S.introA, S.introB, S.introC];

/** یک قالب چرخشی پس از بدنهٔ ثابت — بر اساس اسلاگ + i برمی‌خشد */
function rotatingPick(t: Topic, i: number, dp: DataProvider): string {
  const fns = [S.statsNarrative, S.seasonalDemand, S.cityGuide, S.techIntegration];
  const fn = fns[(hashSlug(t.slug + "::rot") + i) % fns.length];
  return fn(t, i, dp);
}

// ---------------- آهنگر اصلی ----------------

/**
 * composeArticle(t, i) → HTML کامل مقاله (≥۳۰۰۰ کلمهٔ فارسی).
 * ساختار: مقدمه + ۱۴ بخش بدنه + FAQ + مطالب مرتبط + نتیجه‌گیری/CTA؛
 * در صورت کوتاه‌ماندن، «عمق بیشتر» از dataPoints بلااستفاده الصاق می‌شود.
 */
export function composeArticle(t: Topic, i: number): string {
  // حوضچهٔ مشترک کل مقاله — اولویت با dataPoints استفاده‌نشده
  const dp = S.makePool(t, i, "article");
  const parts: string[] = [];

  // ۰) مقدمه — واریانت بر اساس اسلاگ (A/B/C)
  parts.push(INTROS[hashSlug(t.slug + "::intro") % 3](t, i, dp));

  // ۱) دردهای اصلی
  parts.push(S.painPoints(t, i, dp));

  // ۲) جدول هزینه (tables[0])
  parts.push(S.costTable(t, i, dp));

  // ۳) هفت بخش تألیفی از اسکلت خود تاپیک (sections[0..6])
  const nAuthored = 7;
  for (let s = 0; s < nAuthored; s++) {
    parts.push(S.authoredSection(t, i, dp, s));
  }

  // ۴) جدول مقایسه (tables[2] یا tables[0])
  parts.push(S.compareTable(t, i, dp));

  // ۵) جدول ROI (tables[1]) + لینک /roi-calculator
  parts.push(S.roiTable(t, i, dp));

  // ۶) فرایند گام‌به‌گام
  parts.push(S.stepGuide(t, i, dp));

  // ۷) چک‌لیست عملیاتی
  parts.push(S.checklist(t, i, dp));

  // ۸) اشتباهات رایج
  parts.push(S.mistakes(t, i, dp));

  // ۹) بخش چرخشی: روایت آماری | تقاضای فصلی | نکات شهری | ادغام فناوری
  parts.push(rotatingPick(t, i, dp));

  // ۱۰) سوالات متداول (۶+ پرسش با <h3>)
  parts.push(S.faqBlock(t, i, dp));

  // ۱۱) مطالب مرتبط — لینک داخلی به ۳ مقالهٔ خواهرِ منتشرشونده
  parts.push(S.relatedSection(t, i, dp, siblingLinks(t)));

  // ۱۲) نتیجه‌گیری + CTA «شروع ۷ روز تست رایگان»
  parts.push(S.conclusion(t, i, dp));

  let html = parts.join("\n\n");

  // ---- تضمین طول: الصاق «عمق بیشتر» از dataPoints بلااستفاده ----
  let nth = 0;
  while (countWords(html) < 3050 && nth < 10) {
    html += "\n\n" + S.dataDeepDive(t, i, dp, nth);
    nth++;
  }

  return html;
}
