// ============================================================================
// scripts/add-v54-blogs.ts — درج ۴۷ مقالهٔ جدید v54 (موج SEO Rental OS)
// ----------------------------------------------------------------------------
// مونتاژ ۱۱ بچ v54-batch-A..J + HI-extra → اعتبارسنجی سخت (۳۰۰۰+ کلمه) →
// درج DRAFT با «صف انتشار تسریع‌یافته»:
//   • ۴۷ مقالهٔ جدید: هر ۸ ساعت (۳ مقاله در روز) از فردا ۰۹:۰۰ تهران —
//     کلایم سئو (همهٔ وبلاگ‌ها باید سریع ایندکس شوند).
//   • ۳۰۶ پیش‌نویس قدیمی (در صف تا ۲۰۲۷-۰۹ با آهنگ ۱/روز): بعد از مقالات
//     جدید، هر ۱۲ ساعت (۲/روز) باززمان‌بندی می‌شوند تا کل صف در ~۵ ماه
//     تمام شود به‌جای ~۱۰ ماه.
//
// اجرا: bun scripts/add-v54-blogs.ts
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

/** CTA Rental OS — بدون اشارهٔ برند قدیمی */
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

// ═══════════════ زمان‌بندی تسریع‌یافته ═══════════════
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000; // UTC+3:30 بدون DST

/** تاریخ بعدیِ ساعت ۰۹:۰۰ تهران، n روز بعد از مرجع */
function nextTehran9AM(referenceMs: number, daysAfter: number): Date {
  const refTehranMs = referenceMs + TEHRAN_OFFSET_MS;
  const refTehranDayStart = Math.floor(refTehranMs / 86_400_000) * 86_400_000;
  const targetTehranMs =
    refTehranDayStart + (daysAfter + 1) * 86_400_000 + 9 * 3_600_000;
  return new Date(targetTehranMs - TEHRAN_OFFSET_MS);
}

/** مرجع + ساعت‌شمار (۸ ساعت = ۳/روز) */
function plusHours(base: Date, h: number): Date {
  return new Date(base.getTime() + h * 3_600_000);
}

// ═══════════════ اجرای اصلی ═══════════════
async function main() {
  console.log("== add-v54-blogs: درج ۴۷ مقالهٔ v54 (صف تسریع‌یافته) ==");

  // ۱) مونتاژ همهٔ بچ‌های v54
  const batchModules = await Promise.all(
    (
      [
        ["./new-blogs-content/v54-batch-A", "V54_A"],
        ["./new-blogs-content/v54-batch-B", "V54_B"],
        ["./new-blogs-content/v54-batch-C", "V54_C"],
        ["./new-blogs-content/v54-batch-D", "V54_D"],
        ["./new-blogs-content/v54-batch-E", "V54_E"],
        ["./new-blogs-content/v54-batch-F", "V54_F"],
        ["./new-blogs-content/v54-batch-G", "V54_G"],
        ["./new-blogs-content/v54-batch-H", "V54_H"],
        ["./new-blogs-content/v54-batch-I", "V54_I"],
        ["./new-blogs-content/v54-batch-J", "V54_J"],
        ["./new-blogs-content/v54-batch-HI-extra", "V54_HI_EXTRA"],
      ] as const
    ).map(([path, exp]) => import(path).then((m) => m[exp] as NewBlogSpec[]))
  );
  const allSpecs: NewBlogSpec[] = batchModules.flat();
  console.log(`مونتاژ: ${allSpecs.length} مقاله از ${batchModules.length} بچ`);

  // ۲) عناوین مقالات منتشرشده برای بلوک «مطالب مرتبط»
  const published = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, title: true },
  });
  const publishedTitles = new Map(published.map((p) => [p.slug, p.title]));

  // ۳) اسلاگ‌های موجود (رفع تصادم: اسلاگ تکراری → -1406)
  const existingSlugs = new Set(
    (await db.blogPost.findMany({ select: { slug: true } })).map((r) => r.slug)
  );

  const lastOrder =
    (await db.blogPost.aggregate({ _max: { scheduleOrder: true } }))._max
      .scheduleOrder ?? 0;

  // ۴) صف انتشار جدید: ۴۷ مقالهٔ v54 هر ۸ ساعت از فردا ۰۹:۰۰ تهران
  const newQueueStart = nextTehran9AM(Date.now(), 0); // فردای امروز ۰۹:۰۰
  let orderCursor = lastOrder;
  let inserted = 0;
  let renamed = 0;
  let rejected = 0;
  const failures: string[] = [];
  const insertedIds: string[] = []; // id رکوردهای v54 که همین‌جا درج شدند

  for (let i = 0; i < allSpecs.length; i++) {
    const spec = allSpecs[i];

    const { html, words } = buildContent(spec, publishedTitles);
    if (words < 3000) {
      rejected++;
      failures.push(`${spec.slug}: ${words} کلمه (< 3000) — رد شد`);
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

    const scheduledPublishAt = plusHours(newQueueStart, i * 8);
    orderCursor += 1;

    const created = await db.blogPost.create({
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
    insertedIds.push(created.id);
    inserted++;
    if (inserted % 8 === 0) console.log(`  … ${inserted} درج شد`);
  }

  console.log(
    `\nدرج‌شده: ${inserted} | تغییرنام: ${renamed} | رد‌شده: ${rejected}`
  );
  if (failures.length > 0) for (const f of failures) console.log("  -", f);

  // ۵) باززمان‌بندی پیش‌نویس‌های قدیمی (نه v54) — بعد از آخرین مقالهٔ جدید،
  //    هر ۱۲ ساعت (۲/روز). کل صف: ~۱۶ روز v54 + ~۵ ماه قدیمی‌ها.
  if (inserted > 0) {
    const lastNewAt = plusHours(newQueueStart, (inserted - 1) * 8);
    const v54Ids = new Set(insertedIds);
    const allDrafts = await db.blogPost.findMany({
      where: { status: "DRAFT", scheduledPublishAt: { not: null } },
      orderBy: { scheduledPublishAt: "asc" },
      select: { id: true },
    });
    const oldOnes = allDrafts.filter((d) => !v54Ids.has(d.id));
    console.log(
      `باززمان‌بندی ${oldOnes.length} پیش‌نویس قدیمی به آهنگ ۲/روز پس از v54…`
    );
    let k = 0;
    for (const d of oldOnes) {
      await db.blogPost.update({
        where: { id: d.id },
        data: {
          scheduledPublishAt: plusHours(lastNewAt, 12 + k * 12),
        },
      });
      k++;
    }
  }

  // ۶) خلاصهٔ وضعیت نهایی بانک
  const total = await db.blogPost.count();
  const drafts = await db.blogPost.count({ where: { status: "DRAFT" } });
  const lastNew = await db.blogPost.findFirst({
    where: { scheduledPublishAt: { not: null } },
    orderBy: { scheduledPublishAt: "desc" },
    select: { scheduledPublishAt: true },
  });
  console.log(
    `بانک مقالات: ${total} کل | ${drafts} پیش‌نویس | آخرین نوبت انتشار: ${lastNew?.scheduledPublishAt?.toISOString()}`
  );

  await db.$disconnect();
}

main()
  .catch((e) => {
    console.error("خطای اجرا:", e);
    process.exit(1);
  })
  .then(() => process.exit(0));
