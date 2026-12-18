// ============================================================================
// scripts/add-v55-blogs.ts — درج ۴۵ مقالهٔ جدید v55 (موج دیاسپورا + رشد + صنایع)
// ----------------------------------------------------------------------------
// مونتاژ ۹ بچ v55-batch-1..9 → اعتبارسنجی سخت (۳۰۰۰+ کلمه، عنوان ≤۶۵) →
// درج DRAFT با «صف انتشار ۲ مقاله در هفته» (طبق تصمیم مالک — سیگنال تازگی
// پایدار به‌جای انتشار انبوه):
//   • ۴۵ مقالهٔ جدید: دوشنبه‌ها و پنجشنبه‌ها ساعت ۰۹:۰۰ تهران از
//     دوشنبه ۱۶ آذر ۱۴۰۵ (۷ دسامبر ۲۰۲۶) — ۲/هفته، پایان ~اواسط اردیبهشت.
//   • صف قدیمی (۳۵۴ پیش‌نویس با نوبت‌های خودشان) دست‌نخورده می‌ماند؛
//     زمان‌بند سررسیده‌ها را در موعدشان منتشر می‌کند.
//
// اجرا: bun scripts/add-v55-blogs.ts
// ============================================================================

import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import type { NewBlogSpec } from "./new-blogs-content/types";

// ─── تعیین مسیر مطلق دیتابیس پروژه (ضد-hijack متغیر محیطی سندباکس) ───
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.env.DATABASE_URL = `file:${join(PROJECT_ROOT, "db", "custom.db")}`;
const db = new PrismaClient({ log: ["error", "warn"] });

// ═══════════════ مونتاژ محتوا ═══════════════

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

// ═══════════════ زمان‌بندی ۲ مقاله در هفته ═══════════════
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000; // UTC+3:30 بدون DST
const DAY_MS = 86_400_000;

/** اولین دوشنبهٔ ۰۹:۰۰ تهران که بعد از +minDays روز از مرجع باشد */
function firstMonday9amTehran(referenceMs: number, minDaysAfter: number): Date {
  // از فردای minDaysAfter جلو می‌رویم تا اولین دوشنبه (weekday=1) پیدا شود
  for (let d = Math.max(1, minDaysAfter); d < minDaysAfter + 14; d++) {
    const candidate = new Date(referenceMs + d * DAY_MS);
    const tehran = new Date(candidate.getTime() + TEHRAN_OFFSET_MS);
    const dayOfWeek = tehran.getUTCDay(); // 0=Sunday … 1=Monday
    if (dayOfWeek === 1) {
      const dayStartUtc = new Date(
        Date.UTC(tehran.getUTCFullYear(), tehran.getUTCMonth(), tehran.getUTCDate())
      );
      return new Date(
        dayStartUtc.getTime() + 9 * 3_600_000 - TEHRAN_OFFSET_MS
      );
    }
  }
  throw new Error("firstMonday9amTehran: unreachable");
}

/** نوبت iام (۰-مبنا): دوشنبه/پنجشنبه هر هفته — ۲ مقاله در هفته */
function slotForMonday(baseMonday: Date, i: number): Date {
  const week = Math.floor(i / 2);
  const halfWeek = i % 2 === 0 ? 0 : 3 * DAY_MS; // دوشنبه → پنجشنبه (۳ روز بعد)
  return new Date(baseMonday.getTime() + week * 7 * DAY_MS + halfWeek);
}

// ═══════════════ اجرای اصلی ═══════════════
async function main() {
  console.log("== add-v55-blogs: درج ۴۵ مقالهٔ v55 (۲ مقاله در هفته) ==");

  const batchModules = await Promise.all(
    (
      [
        ["./new-blogs-content/v55-batch-1", "V55_1"],
        ["./new-blogs-content/v55-batch-2", "V55_2"],
        ["./new-blogs-content/v55-batch-3", "V55_3"],
        ["./new-blogs-content/v55-batch-4", "V55_4"],
        ["./new-blogs-content/v55-batch-5", "V55_5"],
        ["./new-blogs-content/v55-batch-6", "V55_6"],
        ["./new-blogs-content/v55-batch-7", "V55_7"],
        ["./new-blogs-content/v55-batch-8", "V55_8"],
        ["./new-blogs-content/v55-batch-9", "V55_9"],
      ] as const
    ).map(([path, exp]) => import(path).then((m) => m[exp] as NewBlogSpec[]))
  );
  const allSpecs: NewBlogSpec[] = batchModules.flat();
  console.log(`مونتاژ: ${allSpecs.length} مقاله از ${batchModules.length} بچ`);

  // عناوین مقالات منتشرشده برای بلوک «مطالب مرتبط»
  const published = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, title: true },
  });
  const publishedTitles = new Map(published.map((p) => [p.slug, p.title]));
  const publishedSlugs = new Set(publishedTitles.keys());

  // اسلاگ‌های موجود (جلوگیری از تصادم)
  const existingSlugs = new Set(
    (await db.blogPost.findMany({ select: { slug: true } })).map((r) => r.slug)
  );

  const lastOrder =
    (await db.blogPost.aggregate({ _max: { scheduleOrder: true } }))._max
      .scheduleOrder ?? 0;

  // صف انتشار: از دوشنبهٔ این هفته (اگر گذشته، دوشنبهٔ بعد) — ۰۹:۰۰ تهران
  const queueStart = firstMonday9amTehran(Date.now(), 1);
  console.log(
    "شروع صف v55:",
    queueStart.toISOString(),
    "(۲ مقاله در هفته — دوشنبه و پنجشنبه ۰۹:۰۰ تهران)"
  );

  let orderCursor = lastOrder;
  let inserted = 0;
  let renamed = 0;
  let rejected = 0;
  let fallbackRelated = 0;
  const failures: string[] = [];
  const insertedSlugs: string[] = [];

  for (let i = 0; i < allSpecs.length; i++) {
    const spec = allSpecs[i];

    // اعتبارسنجی عنوان
    if (spec.title.length > 65) {
      rejected++;
      failures.push(`${spec.slug}: عنوان ${spec.title.length} کاراکتر (> ۶۵) — رد شد`);
      continue;
    }

    // relatedSlugs باید منتشرشده باشد؛ در غیر این صورت با جایگزین امن عوض می‌شود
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
        tags: spec.keywords.join(", "),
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
    insertedSlugs.push(slug);
    inserted++;
    if (inserted % 8 === 0) console.log(`  … ${inserted} درج شد`);
  }

  console.log(
    `\nدرج‌شده: ${inserted} | تغییرنام: ${renamed} | رد‌شده: ${rejected} | relatedSlugs جایگزین‌شده: ${fallbackRelated}`
  );
  if (failures.length > 0) for (const f of failures) console.log("  -", f);

  const lastSlot = slotForMonday(queueStart, Math.max(0, inserted - 1));
  console.log(
    `پایان صف v55: ${lastSlot.toISOString()} (${Math.ceil(inserted / 2)} هفته با آهنگ ۲/هفته)`
  );

  // خروجی برای گزارش
  const byCategory: Record<string, number> = {};
  for (const spec of allSpecs) {
    byCategory[spec.category] = (byCategory[spec.category] || 0) + 1;
  }
  console.log("دسته‌بندی:", JSON.stringify(byCategory));

  await db.$disconnect();
  if (inserted === 0) process.exit(1);
}

main().catch(async (e) => {
  console.error("خطای اصلی:", e);
  await db.$disconnect();
  process.exit(1);
});
