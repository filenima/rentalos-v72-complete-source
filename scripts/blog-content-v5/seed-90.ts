/**
 * seed-90.ts — درج ۹۰ مقالهٔ بلند جدید (تمام به‌صورت DRAFT در صف انتشار ۲-روزه)
 * اجرا: bun scripts/blog-content-v5/seed-90.ts
 * idempotent: skip روی slug موجود
 */
import { PrismaClient } from "@prisma/client";
import { TOPICS_90_1, type Topic90 } from "./topics-90-1";
import { TOPICS_90_2 } from "./topics-90-2";
import { TOPICS_90_3 } from "./topics-90-3";
import { TOPICS_90_4 } from "./topics-90-4";
import { TOPICS_90_5 } from "./topics-90-5";
import { TOPICS_90_6 } from "./topics-90-6";
import { composeArticle, countWords } from "./sections";

const AUTHOR_ID = "cmubpjipj0000o9w3kbqdf565";

function metaTitle(title: string): string {
  return title.length <= 60 ? title : title.slice(0, 57) + "…";
}
function excerptOf(t: Topic90): string {
  return `${t.angle}. ${t.dataPoints[0]} — راهنمای کامل عملی با اعداد واقعی بازار ۱۴۰۴، چک‌لیست و تحلیل بازگشت سرمایه.`;
}

async function main() {
  const db = new PrismaClient();
  const all: Topic90[] = [
    ...TOPICS_90_1, ...TOPICS_90_2, ...TOPICS_90_3,
    ...TOPICS_90_4, ...TOPICS_90_5, ...TOPICS_90_6,
  ];
  console.log(`topics loaded: ${all.length}`);

  const existing = await db.blogPost.findMany({ select: { slug: true } });
  const existingSlugs = new Set(existing.map((p) => p.slug));

  // آخرین نوبت صف انتشار → نوبت‌های جدید بعد از آن
  const lastScheduled = await db.blogPost.findFirst({
    where: { status: "DRAFT", scheduleOrder: { not: null } },
    orderBy: { scheduleOrder: "desc" },
    select: { scheduleOrder: true, scheduledPublishAt: true },
  });
  let nextOrder = (lastScheduled?.scheduleOrder ?? 0) + 1;
  let nextDate = lastScheduled?.scheduledPublishAt
    ? new Date(Math.max(lastScheduled.scheduledPublishAt.getTime(), Date.now() + 86_400_000))
    : new Date(Date.now() + 86_400_000);

  const DAY = 86_400_000;
  let inserted = 0;
  let skipped = 0;
  let belowThreshold = 0;
  const stats: { slug: string; words: number }[] = [];

  for (let i = 0; i < all.length; i++) {
    const t = all[i];
    if (existingSlugs.has(t.slug)) {
      skipped++;
      continue;
    }
    const content = composeArticle(t as any, i);
    const words = countWords(content);
    if (words < 3000) belowThreshold++;

    const readingTime = Math.max(6, Math.round(words / 180));
    // زمان‌بندی: از فردا، هر ۲ روز یک نوبت (به ترتیب فایل)
    const scheduled = new Date(nextDate.getTime() + (inserted * 2 * DAY));

    await db.blogPost.create({
      data: {
        slug: t.slug,
        title: t.title,
        excerpt: excerptOf(t),
        content,
        category: t.category,
        tags: JSON.stringify(t.tags),
        status: "DRAFT",
        publishedAt: null,
        readingTime,
        scheduledPublishAt: scheduled,
        scheduleOrder: nextOrder++,
        metaTitle: metaTitle(t.title),
        metaDescription: excerptOf(t).slice(0, 152) + "…",
        focusKeyword: t.focusKeyword,
        ogImage: null,
        canonicalUrl: null,
        authorId: AUTHOR_ID,
      },
    });
    inserted++;
    if (inserted <= 12 || words < 3000) stats.push({ slug: t.slug, words });
  }

  const total = await db.blogPost.count();
  const drafts = await db.blogPost.count({ where: { status: "DRAFT" } });
  console.log(`\ninserted: ${inserted} | skipped: ${skipped} | below-3000: ${belowThreshold}`);
  console.log(`TOTAL posts: ${total} | DRAFT: ${drafts}`);
  console.log(`next queue date starts: ${nextDate.toISOString()} | last scheduleOrder: ${nextOrder - 1}`);
  console.log("\nsample word counts:");
  for (const s of stats) console.log(`  ${s.slug}: ${s.words} words`);
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
