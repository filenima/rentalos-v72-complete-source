/**
 * verify.ts — شمارش کلمات مقالات v5 + وضعیت بانک
 */
import { PrismaClient } from "@prisma/client";
import { TOPICS_1 } from "./topics-1";
import { countWords, composeArticle } from "./sections";

async function main() {
  const db = new PrismaClient();
  const extra: any[] = [];
  for (const mod of ["./topics-2", "./topics-3", "./topics-4"]) {
    try {
      const m = await import(mod);
      if (Array.isArray(m.TOPICS_2)) extra.push(...m.TOPICS_2);
      if (Array.isArray(m.TOPICS_3)) extra.push(...m.TOPICS_3);
      if (Array.isArray(m.TOPICS_4)) extra.push(...m.TOPICS_4);
    } catch {}
  }
  const topics: any[] = [...TOPICS_1, ...extra];

  const rows: { slug: string; words: number }[] = [];
  topics.forEach((t, i) => {
    const html = composeArticle(t, i);
    rows.push({ slug: t.slug, words: countWords(html) });
  });
  rows.sort((a, b) => a.words - b.words);
  console.table(rows.slice(0, 10).map((r) => ({ ...r, note: "کمترین" })));
  const min = Math.min(...rows.map((r) => r.words));
  const avg = Math.round(rows.reduce((a, b) => a + b.words, 0) / rows.length);
  const max = Math.max(...rows.map((r) => r.words));
  const under = rows.filter((r) => r.words < 3000);
  console.log(`\nTopics=${rows.length}  min=${min}  avg=${avg}  max=${max}  زیر ۳۰۰۰: ${under.length}`);
  if (under.length > 0) {
    console.log("❌ نیازمند تقویت:", under.map((u) => u.slug).join(", "));
  }

  const byStatus = await db.blogPost.groupBy({ by: ["status"], _count: true });
  const scheduled = await db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } });
  console.log("DB byStatus:", JSON.stringify(byStatus), " scheduledQueue:", scheduled);
  await db.$disconnect();
  if (under.length > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
