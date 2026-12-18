import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  // get all PUBLISHED slugs (for safe sibling links)
  const pub = await db.blogPost.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, category: true, title: true } });
  const rentalish = pub.filter(p => !["ACCOUNTING","TAX","PAYROLL","TUTORIAL","NEWS","MODIAN"].includes(p.category));
  console.log("PUBLISHED total:", pub.length);
  const cats = new Map<string, number>();
  for (const p of pub) cats.set(p.category, (cats.get(p.category) || 0) + 1);
  console.log("categories:", JSON.stringify([...cats.entries()]));
  console.log("non-standard-category published:", rentalish.length);
  console.log(JSON.stringify(rentalish.slice(0, 8).map(r => r.slug)));
  // drafts with scheduleOrder
  const maxOrder = await db.blogPost.aggregate({ _max: { scheduleOrder: true } });
  const sched = await db.blogPost.findFirst({ where: { scheduledPublishAt: { not: null } }, orderBy: { scheduledPublishAt: "desc" }, select: { scheduledPublishAt: true, scheduleOrder: true } });
  console.log("max scheduleOrder (all):", maxOrder._max.scheduleOrder, "| latest scheduledPublishAt:", sched?.scheduledPublishAt);
  const authors = await db.blogPost.findMany({ where: { status: "PUBLISHED" }, select: { authorId: true }, distinct: [ "authorId" ] });
  console.log("distinct authorIds:", JSON.stringify(authors));
}
main().catch(e => console.error("ERR:", e.message)).finally(() => db.$disconnect());
