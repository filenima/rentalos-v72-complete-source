/**
 * seed.ts — درج ۴۷+ مقالهٔ جدید صنعت اجاره (v5)
 * idempotent: مقالات موجود (بر اساس slug) رد می‌شوند.
 * ۳۲ مقاله PUBLISHED (پخش‌شده در ۱۲۰ روز گذشته) + ۱۵ DRAFT زمان‌بندی‌شده (۷۵ روز آینده).
 */
import { PrismaClient } from "@prisma/client";
import { TOPICS_1, type Topic } from "./topics-1";
import { composeArticle, countWords } from "./sections";

// topics-2/topics-3 در صورت وجود
async function loadMore(): Promise<Topic[]> {
  const all: Topic[] = [];
  for (const mod of ["./topics-2", "./topics-3", "./topics-4"]) {
    try {
      const m = await import(mod);
      if (Array.isArray(m.TOPICS_2)) all.push(...m.TOPICS_2);
      if (Array.isArray(m.TOPICS_3)) all.push(...m.TOPICS_3);
      if (Array.isArray(m.TOPICS_4)) all.push(...m.TOPICS_4);
    } catch {
      /* ماژول هنوز ساخته نشده — سبک نگه دار */
    }
  }
  return all;
}

function metaTitle(title: string): string {
  return title.length <= 60 ? title : title.slice(0, 57) + "…";
}
function metaDesc(excerpt: string): string {
  return excerpt.length <= 155 ? excerpt : excerpt.slice(0, 152) + "…";
}
function excerptOf(t: Topic): string {
  return `${t.angle}. ${t.dataPoints[0]} — راهنمای کامل و عملی با اعداد واقعی بازار ${"۱۴۰۴"}، چک‌لیست و تحلیل بازگشت سرمایه.`;
}

async function main() {
  const db = new PrismaClient();
  const extra = await loadMore();
  const topics: Topic[] = [...TOPICS_1, ...extra];
  console.log(` topics loaded: ${topics.length}`);

  const existing = await db.blogPost.findMany({ select: { slug: true } });
  const existingSlugs = new Set(existing.map((p) => p.slug));

  // max scheduleOrder فعلی صف انتشار
  const lastScheduled = await db.blogPost.findFirst({
    where: { status: "DRAFT", scheduleOrder: { not: null } },
    orderBy: { scheduleOrder: "desc" },
    select: { scheduleOrder: true },
  });
  let nextOrder = (lastScheduled?.scheduleOrder ?? 0) + 1;

  const now = Date.now();
  const DAY = 86_400_000;
  let published = 0;
  let queued = 0;
  let skipped = 0;
  const stats: { slug: string; words: number; status: string }[] = [];

  // ۳۲ اول: منتشر (جدیدترین امروز، بقیه پخش در ۱۲۰ روز گذشته)
  // باقی: پیش‌نویس زمان‌بندی‌شده در ۷۵ روز آینده
  const PUBLISH_COUNT = Math.min(32, topics.length);

  for (let i = 0; i < topics.length; i++) {
    const t = topics[i];
    if (existingSlugs.has(t.slug)) {
      skipped++;
      continue;
    }
    const content = composeArticle(t, i);
    const words = countWords(content);
    const readingTime = Math.max(6, Math.round(words / 180));
    const isPublished = i < PUBLISH_COUNT;

    const data: any = {
      slug: t.slug,
      title: t.title,
      excerpt: excerptOf(t),
      content,
      coverImage: "/og-image.png",
      category: t.category,
      tags: JSON.stringify(t.tags),
      status: isPublished ? "PUBLISHED" : "DRAFT",
      publishedAt: isPublished ? new Date(now - Math.round((i / PUBLISH_COUNT) * 120) * DAY) : null,
      readingTime,
      metaTitle: metaTitle(t.title),
      metaDescription: metaDesc(excerptOf(t)),
      focusKeyword: t.focusKeyword,
    };
    if (!isPublished) {
      data.scheduledPublishAt = new Date(now + (queued + 1) * 5 * DAY);
      data.scheduleOrder = nextOrder++;
    }

    await db.blogPost.create({ data });
    if (isPublished) published++;
    else queued++;
    stats.push({ slug: t.slug, words, status: data.status });
  }

  console.table(stats);
  console.log(`\n✅ published=${published}  queued=${queued}  skipped(existing)=${skipped}`);
  const min = stats.length ? Math.min(...stats.map((s) => s.words)) : 0;
  const avg = stats.length ? Math.round(stats.reduce((a, b) => a + b.words, 0) / stats.length) : 0;
  console.log(`words → min=${min} avg=${avg} max=${stats.length ? Math.max(...stats.map((s) => s.words)) : 0}`);
  await db.$disconnect();
}

main().catch((e) => {
  console.error("SEED FAILED:", e);
  process.exit(1);
});
