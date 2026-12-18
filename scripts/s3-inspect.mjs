// S3 — inspect the 2 money pillars + candidate slugs for internal links
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

const SLUGS = ["ofogh-plus-rental-os", "best-rental-equipment-software-iran-1405"];

function stripHtml(html) {
  return (html || "")
    .replace(/<img[^>]*>/g, " ")
    .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
    .replace(/&nbsp;/g, " ");
}
function countWords(html) {
  const matches = stripHtml(html).match(/[\p{L}\p{N}]+(?:[-'\u200c][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

async function main() {
  for (const slug of SLUGS) {
    const p = await db.blogPost.findUnique({
      where: { slug },
      select: {
        slug: true, title: true, status: true, category: true, authorId: true,
        metaTitle: true, metaDescription: true, focusKeyword: true, tags: true,
        excerpt: true, readingTime: true, publishedAt: true, updatedAt: true,
        content: true,
      },
    });
    if (!p) { console.log(`${slug}: NOT FOUND`); continue; }
    console.log("=".repeat(70));
    console.log(`slug: ${p.slug}`);
    console.log(`title: ${p.title}`);
    console.log(`status: ${p.status} | category: ${p.category} | authorId: ${p.authorId}`);
    console.log(`metaTitle (${(p.metaTitle || "").length} chars): ${p.metaTitle}`);
    console.log(`metaDesc (${(p.metaDescription || "").length} chars): ${p.metaDescription}`);
    console.log(`focusKeyword: ${p.focusKeyword} | tags: ${p.tags}`);
    console.log(`publishedAt: ${p.publishedAt?.toISOString()} | updatedAt: ${p.updatedAt?.toISOString()}`);
    console.log(`WORD COUNT: ${countWords(p.content)} | readingTime: ${p.readingTime}`);
    console.log(`excerpt: ${(p.excerpt || "").slice(0, 200)}`);
    console.log(`content preview (first 500): ${p.content.slice(0, 500)}`);
    // internal links currently in content
    const links = [...p.content.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    console.log(`links in content: ${links.length ? [...new Set(links)].join(", ") : "(none)"}`);
    const h2s = [...p.content.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    console.log(`H2s: ${h2s.slice(0, 15).join(" | ")}`);
  }

  console.log("\n" + "=".repeat(70));
  console.log("CANDIDATE PUBLISHED SLUGS (recent, for internal links):");
  const posts = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ updatedAt: "desc" }],
    take: 30,
    select: { slug: true, title: true, updatedAt: true },
  });
  for (const p of posts) console.log(`- ${p.slug} :: ${p.title.slice(0, 70)}`);

  const counts = await db.$queryRaw`SELECT status, COUNT(*) as c FROM BlogPost GROUP BY status`;
  console.log("\nstatus counts:", JSON.stringify(counts));
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
