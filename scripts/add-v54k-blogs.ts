// ============================================================================
// scripts/add-v54k-blogs.ts — درج ۶ مقالهٔ بچ K (پوشش ۶ شکاف کلیدواژه)
// ----------------------------------------------------------------------------
// K در «صف اول» v54 می‌نشیند: از فردا ۰۹:۰۰ تهران هر ۸ ساعت؛ سپس ۴۷ مقالهٔ
// v54 قبلی به همان میزان جلو کشیده می‌شوند تا ترتیب باقی بماند.
// اجرا: bun scripts/add-v54k-blogs.ts
// ============================================================================

import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import type { NewBlogSpec } from "./new-blogs-content/types";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.env.DATABASE_URL = `file:${join(PROJECT_ROOT, "db", "custom.db")}`;
const db = new PrismaClient({ log: ["error", "warn"] });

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

function countWords(html: string): number {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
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

  const html = [
    spec.intro.join("\n"),
    sec.join("\n"),
    ctaBlock(spec),
    faqHtml,
    conclusionHtml,
    `<p><strong>مطالب مرتبط:</strong> ${related}</p>`,
  ].join("\n");
  return { html, words: countWords(html) };
}

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

function nextTehran9AM(referenceMs: number, daysAfter: number): Date {
  const refTehranMs = referenceMs + TEHRAN_OFFSET_MS;
  const refDay = Math.floor(refTehranMs / 86_400_000) * 86_400_000;
  return new Date(
    refDay + (daysAfter + 1) * 86_400_000 + 9 * 3_600_000 - TEHRAN_OFFSET_MS
  );
}

function plusHours(base: Date, h: number): Date {
  return new Date(base.getTime() + h * 3_600_000);
}

async function main() {
  console.log("== add-v54k-blogs: درج ۶ مقالهٔ بچ K در ابتدای صف v54 ==");

  const kModule = await import("./new-blogs-content/v54-batch-K");
  const specs = kModule.V54_K as NewBlogSpec[];
  console.log(`بچ K: ${specs.length} مقاله`);

  const published = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, title: true },
  });
  const publishedTitles = new Map(published.map((p) => [p.slug, p.title]));
  const existingSlugs = new Set(
    (await db.blogPost.findMany({ select: { slug: true } })).map((r) => r.slug)
  );

  const kStart = nextTehran9AM(Date.now(), 0);

  // ۱) درج K در ابتدای صف (scheduleOrder ۹۰۰هزار = بالای همه)
  let inserted = 0;
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const { html, words } = buildContent(spec, publishedTitles);
    if (words < 3000) {
      console.log(`  رد شد: ${spec.slug} (${words} کلمه)`);
      continue;
    }
    let slug = spec.slug;
    if (existingSlugs.has(slug)) slug = `${slug}-1406`;
    existingSlugs.add(slug);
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
        scheduledPublishAt: plusHours(kStart, i * 8),
        scheduleOrder: 900_000 + i,
        metaTitle: spec.title,
        metaDescription: spec.metaDescription,
        focusKeyword: spec.focusKeyword,
        ogImage: spec.coverImage,
      },
    });
    inserted++;
  }
  console.log(`درج‌شده: ${inserted}`);

  // ۲) جلو کشیدن ۴۷ مقالهٔ v54 قبلی (به تعداد اسلات‌های K × ۸ ساعت)
  const v54BatchFiles = [
    "v54-batch-A",
    "v54-batch-B",
    "v54-batch-C",
    "v54-batch-D",
    "v54-batch-E",
    "v54-batch-F",
    "v54-batch-G",
    "v54-batch-H",
    "v54-batch-I",
    "v54-batch-J",
    "v54-batch-HI-extra",
  ] as const;
  const v54Slugs = new Set<string>();
  for (const f of v54BatchFiles) {
    const m = await import(`./new-blogs-content/${f}`);
    for (const value of Object.values(m)) {
      if (Array.isArray(value)) {
        for (const s of value as NewBlogSpec[]) v54Slugs.add(s.slug);
      }
    }
  }
  const v54Posts = await db.blogPost.findMany({
    where: { status: "DRAFT", slug: { in: [...v54Slugs] } },
    select: { id: true, scheduledPublishAt: true },
  });
  const shiftMs = inserted * 8 * 3_600_000;
  for (const p of v54Posts) {
    if (p.scheduledPublishAt) {
      await db.blogPost.update({
        where: { id: p.id },
        data: {
          scheduledPublishAt: new Date(p.scheduledPublishAt.getTime() + shiftMs),
        },
      });
    }
  }
  console.log(
    `${v54Posts.length} مقالهٔ v54 جلو کشیده شد (+${shiftMs / 3_600_000} ساعت)`
  );

  const total = await db.blogPost.count();
  console.log(`بانک مقالات: ${total} کل`);
  await db.$disconnect();
}

main()
  .catch((e) => {
    console.error("خطای اجرا:", e);
    process.exit(1);
  })
  .then(() => process.exit(0));
