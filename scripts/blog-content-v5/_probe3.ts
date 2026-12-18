import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const conflictSlugs = ["equipment-lifecycle-management","medical-equipment-rental-guide","multi-branch-rental-management","rental-crm-guide","rental-deposit-damage-management","rental-insurance-guide","rental-pricing-strategy-guide","rental-software-selection-guide","scaffolding-rental-guide"];
  const rows = await db.blogPost.findMany({ where: { slug: { in: conflictSlugs } }, select: { slug: true, title: true, category: true } });
  rows.forEach(r => console.log(`${r.slug} | ${r.category} | ${r.title}`));
  const cats = await db.blogPost.groupBy({ by: ["category"], _count: true, where: { status: "PUBLISHED" } });
  console.log("\nPUBLISHED CATS:", cats.map(c => `${c.category}=${c._count}`).join(", "));
  const lastPub = await db.blogPost.findFirst({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { publishedAt: true, slug: true } });
  console.log("lastPublishedAt:", lastPub?.publishedAt?.toISOString(), lastPub?.slug);
  const topDrafts = await db.blogPost.findMany({ where: { status: "DRAFT" }, orderBy: { scheduleOrder: "desc" }, take: 3, select: { scheduleOrder: true, scheduledPublishAt: true } });
  console.log("topDrafts:", JSON.stringify(topDrafts));
  const sample = await db.blogPost.findFirst({ where: { slug: "scaffolding-rental-guide" }, select: { content: true, tags: true, coverImage: true } });
  console.log("\ncoverImage:", sample?.coverImage, "\ntags:", sample?.tags?.slice(0, 200));
  console.log("\nSAMPLE CONTENT SNIPPIPET:\n", sample?.content?.slice(0, 700));
}
main().catch(e => console.error("ERR:", e.message)).finally(() => db.$disconnect());
