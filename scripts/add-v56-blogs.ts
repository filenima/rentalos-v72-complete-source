// ============================================================================
// scripts/add-v56-blogs.ts — درج ۵۲ مقالهٔ جدید v56 (پویا: اسکن پوشهٔ v56)
// ----------------------------------------------------------------------------
// مونتاژ خودکار همهٔ فایل‌های scripts/new-blogs-content/v56/*.ts (هر فایل یک
// مقاله با export const SPEC: NewBlogSpec) → اعتبارسنجی سخت (۳۰۰۰+ کلمه،
// عنوان ≤۶۵) → درج DRAFT با صف انتشار ۲ مقاله در هفته (دوشنبه/پنجشنبه).
//
// چرا اسکن پویا: چند عامل محتوانویس به‌موازات فایل می‌نویسند؛ import ایستا
// نباید در گره بخورد. اجرا: bun scripts/add-v56-blogs.ts [--force]
//   --force = حذف رکوردهای همین بچ (marker gen:v56) و درج مجدد
// ============================================================================

import { readdirSync } from "fs";
import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import type { NewBlogSpec } from "./new-blogs-content/types";

// ─── تعیین مسیر مطلق دیتابیس پروژه (ضد-hijack متغیر محیطی سندباکس) ───
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.env.DATABASE_URL = `file:${join(PROJECT_ROOT, "db", "custom.db")}`;
const db = new PrismaClient({ log: ["error", "warn"] });

const V56_DIR = join(PROJECT_ROOT, "scripts", "new-blogs-content", "v56");
const MARKER = "gen:v56";
const FORCE = process.argv.includes("--force");
const DAY_MS = 86_400_000;

/** CTA Rental OS — انتهای هر مقاله (خودکار) */
function ctaBlock(spec: NewBlogSpec): string {
  return (
    "\n<div class=\"cta-box\">\n<p><strong>" +
    spec.focusKeyword +
    " را همین امروز ساماندهی کنید.</strong> نرم‌افزار مدیریت اجارهٔ تجهیزات «Rental OS» را " +
    "<strong>۷ روز رایگان و بدون کارت بانکی</strong> امتحان کنید؛ " +
    '<a href="/features">امکانات کامل ماژول‌ها</a> را ببینید، ' +
    '<a href="/industries">پیکربندی مخصوص صنف‌های اجاره</a> را مرور کنید و برای شروع، ' +
    '<a href="/pricing">پلن‌ها و قیمت‌ها را باز کنید</a>. مهاجرت فهرست تجهیزات و مشتریان از اکسل هم رایگان انجام می‌شود.</p>\n</div>'
  );
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ");
}

function countWords(html: string): number {
  return stripHtml(html).split(/\s+/).filter(Boolean).length;
}

function buildContent(
  spec: NewBlogSpec,
  publishedTitles: Map<string, string>
): { html: string; words: number } {
  const imgTag = `<img src="${spec.coverImage}" alt="${spec.title}" loading="lazy" width="1200" height="630" />`;
  const sec = [...spec.sections];
  if (sec.length > 2) sec.splice(2, 0, imgTag);
  else sec.unshift(imgTag);

  const faqHtml =
    `<h2>پرسش‌های متداول</h2>\n` +
    spec.faq.map((f) => `<h3>${f.q}</h3>\n<p>${f.a}</p>`).join("\n");
  const conclusionHtml = `<h2>جمع‌بندی</h2>\n` + spec.conclusion.join("\n");
  const related = spec.relatedSlugs
    .map((s) => `<a href="/blog/${s}">${publishedTitles.get(s) || s}</a>`)
    .join(" • ");
  const relatedHtml = `<p><strong>مطالب مرتبط:</strong> ${related}</p>`;

  const html = [
    spec.intro.join("\n"),
    sec.join("\n"),
    ctaBlock(spec),
    faqHtml,
    conclusionHtml,
    relatedHtml,
  ].join("\n");
  return { html, words: countWords(html) };
}

/** دوشنبهٔ ساعت ۰۹:۰۰ تهران — n هفته بعد از حالا (tehran = UTC+3:30) */
function firstMonday9amTehran(afterMs: number, addWeeks = 0): Date {
  const d = new Date(afterMs + addWeeks * 7 * DAY_MS);
  // تهران = UTC+3:30 → دوشنبه ۰۹:۰۰ تهران = 05:30 UTC
  const utc = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    5,
    30,
    0,
    0
  );
  let mon = new Date(utc);
  const dow = mon.getUTCDay(); // 0=Sun … 1=Mon
  const diff = (dow + 6) % 7; // چند روز از دوشنبه گذشته
  mon = new Date(mon.getTime() - diff * DAY_MS);
  if (mon.getTime() < afterMs) mon = new Date(mon.getTime() + 7 * DAY_MS);
  return mon;
}

/** نوبت iام (۰-مبنا): دوشنبه/پنجشنبه هر هفته — ۲ مقاله در هفته */
function slotForMonday(baseMonday: Date, i: number): Date {
  const week = Math.floor(i / 2);
  const halfWeek = i % 2 === 0 ? 0 : 3 * DAY_MS; // دوشنبه → پنجشنبه (۳ روز بعد)
  return new Date(baseMonday.getTime() + week * 7 * DAY_MS + halfWeek);
}

/** اسکن پویای فایل‌های v56 — هر فایل export const SPEC دارد */
async function loadSpecs(): Promise<NewBlogSpec[]> {
  const files = readdirSync(V56_DIR)
    .filter((f) => f.endsWith(".ts") && !f.startsWith("_") && !f.startsWith("types"))
    .sort();
  const specs: NewBlogSpec[] = [];
  for (const f of files) {
    const mod = (await import(join(V56_DIR, f))) as {
      SPEC?: NewBlogSpec;
      default?: NewBlogSpec;
    };
    const spec = mod.SPEC ?? mod.default;
    if (!spec) {
      console.warn(`  ! ${f}: خروجی SPEC ندارد — نادیده گرفته شد`);
      continue;
    }
    specs.push(spec);
  }
  console.log(`اسکن v56: ${files.length} فایل → ${specs.length} مقاله`);
  return specs;
}

// ═══════════════ اجرای اصلی ═══════════════
async function main() {
  console.log("== add-v56-blogs: درج مقالات v56 (۲ مقاله در هفته) ==");

  const allSpecs = await loadSpecs();
  if (allSpecs.length === 0) {
    console.log("هیچ فایل محتوایی پیدا نشد — خروج.");
    await db.$disconnect();
    return;
  }

  // --force: رکوردهای همین بچ حذف و دوباره درج می‌شوند (شناسه: marker در tags)
  if (FORCE) {
    const del = await db.blogPost.deleteMany({
      where: { tags: { contains: MARKER } },
    });
    console.log(`--force: ${del.count} رکورد قبلی بچ حذف شد`);
  }

  const published = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, title: true },
  });
  const publishedTitles = new Map(published.map((p) => [p.slug, p.title]));
  const publishedSlugs = new Set(publishedTitles.keys());
  const existingSlugs = new Set(
    (await db.blogPost.findMany({ select: { slug: true } })).map((r) => r.slug)
  );
  const lastOrder =
    (await db.blogPost.aggregate({ _max: { scheduleOrder: true } }))._max
      .scheduleOrder ?? 0;

  const queueStart = firstMonday9amTehran(Date.now(), 1);
  console.log(
    "شروع صف v56:",
    queueStart.toISOString(),
    "(۲ مقاله در هفته — دوشنبه و پنجشنبه ۰۹:۰۰ تهران)"
  );

  let orderCursor = lastOrder;
  let inserted = 0;
  let renamed = 0;
  let rejected = 0;
  let fallbackRelated = 0;
  const failures: string[] = [];

  for (let i = 0; i < allSpecs.length; i++) {
    const spec = allSpecs[i];

    if (spec.title.length > 65) {
      rejected++;
      failures.push(`${spec.slug}: عنوان ${spec.title.length} کاراکتر (> ۶۵) — رد شد`);
      continue;
    }
    if (spec.faq.length < 5 || spec.faq.length > 7) {
      rejected++;
      failures.push(`${spec.slug}: FAQ ${spec.faq.length} (باید ۵-۷) — رد شد`);
      continue;
    }

    const SAFE_FALLBACK = [
      "rental-equipment-management-guide",
      "rental-software-selection-guide",
      "rental-management-mistakes",
    ];
    const relatedSlugs = spec.relatedSlugs.map((s) => {
      if (!publishedSlugs.has(s)) {
        fallbackRelated++;
        const repl = SAFE_FALLBACK.find((f) => publishedSlugs.has(f) && f !== s);
        return repl || s;
      }
      return s;
    });

    const { html, words } = buildContent(
      { ...spec, relatedSlugs },
      publishedTitles
    );
    if (words < 3000) {
      rejected++;
      failures.push(`${spec.slug}: ${words} کلمه (< ۳۰۰۰) — رد شد`);
      continue;
    }

    let slug = spec.slug;
    if (existingSlugs.has(slug)) {
      slug = `${slug}-1406`;
      if (existingSlugs.has(slug)) {
        rejected++;
        failures.push(`${spec.slug}: تصادم حتی با پسوند — رد شد`);
        continue;
      }
      renamed++;
    }
    existingSlugs.add(slug);

    const scheduledPublishAt = slotForMonday(queueStart, i);
    orderCursor += 1;

    await db.blogPost.create({
      data: {
        slug,
        title: spec.title,
        excerpt: spec.excerpt,
        content: html,
        coverImage: spec.coverImage,
        category: spec.category,
        tags: [...spec.keywords.slice(0, 11), MARKER].join(", "),
        status: "DRAFT",
        readingTime: Math.max(8, Math.min(18, Math.round(words / 220))),
        scheduledPublishAt,
        scheduleOrder: orderCursor,
        metaTitle: spec.title,
        metaDescription: spec.metaDescription,
        focusKeyword: spec.focusKeyword,
        ogImage: spec.coverImage,
      },
    });
    inserted++;
    if (inserted % 8 === 0) console.log(`  … ${inserted} درج شد`);
  }

  console.log(
    `\nدرج‌شده: ${inserted} | تغییرنام: ${renamed} | رد‌شده: ${rejected} | relatedSlugs جایگزین‌شده: ${fallbackRelated}`
  );
  if (failures.length > 0) for (const f of failures) console.log("  -", f);

  const lastSlot = slotForMonday(queueStart, Math.max(0, inserted - 1));
  console.log(
    `پایان صف v56: ${lastSlot.toISOString()} (${Math.ceil(inserted / 2)} هفته با آهنگ ۲/هفته)`
  );

  const byCategory: Record<string, number> = {};
  for (const spec of allSpecs) {
    byCategory[spec.category] = (byCategory[spec.category] || 0) + 1;
  }
  console.log("دسته‌بندی:", JSON.stringify(byCategory));

  await db.$disconnect();
}

main().catch(async (e) => {
  console.error("خطای اصلی:", e);
  await db.$disconnect();
  process.exit(1);
});
