import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const total = await db.blogPost.count();
  const byStatus = await db.blogPost.groupBy({ by: ["status"], _count: { _all: true } });
  const byCat = await db.blogPost.groupBy({ by: ["category"], _count: { _all: true } });
  const scheduled = await db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } });
  console.log("TOTAL:", total);
  console.log("BY STATUS:", JSON.stringify(byStatus));
  console.log("BY CAT:", JSON.stringify(byCat));
  console.log("SCHEDULED DRAFTS:", scheduled);
  const sample = await db.blogPost.findMany({ select: { slug: true, category: true, status: true }, take: 8, orderBy: { createdAt: "desc" } });
  console.log("SAMPLE RECENT:", JSON.stringify(sample, null, 1));
}
main().finally(() => db.$disconnect());
