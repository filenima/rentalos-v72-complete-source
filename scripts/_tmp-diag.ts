import { db } from "../lib/db";
async function main() {
  const admins = await db.superAdmin.findMany({ select: { id: true, username: true, isActive: true } });
  console.log("ADMINS:", JSON.stringify(admins));
  const groups = await db.blogPost.groupBy({ by: ["status"], _count: { _all: true } });
  console.log("STATUS GROUPS:", JSON.stringify(groups));
  const total = await db.blogPost.count();
  console.log("TOTAL:", total);
  const withOrder = await db.blogPost.count({ where: { scheduleOrder: { not: null } } });
  console.log("WITH scheduleOrder:", withOrder);
  const sched = await db.blogPost.count({ where: { scheduledPublishAt: { not: null } } });
  console.log("WITH scheduledPublishAt:", sched);
  const cats = await db.blogPost.groupBy({ by: ["category"], _count: { _all: true } });
  console.log("CATS:", JSON.stringify(cats));
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
