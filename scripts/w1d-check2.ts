import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const sched = await db.blogPost.findMany({ where: { status: "SCHEDULED" }, select: { id: true, title: true, slug: true, scheduledPublishAt: true, scheduleOrder: true, updatedAt: true }, orderBy: { scheduledPublishAt: "asc" }, take: 30 });
  console.log("SCHEDULED COUNT:", sched.length);
  sched.forEach(s => console.log(`- order=${s.scheduleOrder} at=${s.scheduledPublishAt?.toISOString()} | ${s.title}`));
  const past = await db.blogPost.count({ where: { status: "SCHEDULED", scheduledPublishAt: { lte: new Date() } } });
  console.log("SCHEDULED already due:", past);
}
main().finally(() => db.$disconnect());
