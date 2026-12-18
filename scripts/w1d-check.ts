import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const admins = await db.superAdmin.findMany({ select: { id: true, username: true, isActive: true, role: true } });
  console.log("ADMINS:", JSON.stringify(admins));
  const g = await db.blogPost.groupBy({ by: ["status"], _count: { _all: true } });
  console.log("BLOG STATUS:", JSON.stringify(g));
  const draftOrd = await db.blogPost.count({ where: { status: "DRAFT", scheduleOrder: { not: null } } });
  const draftSched = await db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } });
  const genTags = await db.blogPost.count({ where: { status: "DRAFT", tags: { contains: "gen:" } } });
  console.log("DRAFT w/ scheduleOrder:", draftOrd, "| DRAFT w/ scheduledPublishAt:", draftSched, "| DRAFT gen: tags:", genTags);
  const sample = await db.blogPost.findMany({ where: { status: "DRAFT" }, select: { title: true, slug: true, tags: true, scheduleOrder: true, readingTime: true, content: true }, take: 3, orderBy: { updatedAt: "desc" } });
  console.log("DRAFT SAMPLE:", JSON.stringify(sample.map(s => ({ title: s.title, slug: s.slug, tags: s.tags?.slice(0,150), scheduleOrder: s.scheduleOrder, readingTime: s.readingTime, contentLen: s.content.length })), null, 1));
}
main().finally(() => db.$disconnect());
