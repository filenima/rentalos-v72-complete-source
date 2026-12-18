import { db } from "../lib/db";
async function main() {
  const sa = await db.superAdmin.findMany({ select: { id: true, username: true, isActive: true, role: true } });
  console.log("SUPERADMINS:", JSON.stringify(sa, null, 1));
  const groups = await db.blogPost.groupBy({ by: ["status"], _count: { _all: true } });
  console.log("STATUS GROUPS:", JSON.stringify(groups));
  const withOrder = await db.blogPost.count({ where: { scheduleOrder: { not: null } } });
  console.log("WITH scheduleOrder:", withOrder);
  const withSchedAt = await db.blogPost.count({ where: { scheduledPublishAt: { not: null } } });
  console.log("WITH scheduledPublishAt:", withSchedAt);
  const sample = await db.blogPost.findMany({ take: 3, select: { id: true, title: true, status: true, scheduleOrder: true, scheduledPublishAt: true, tags: true }, orderBy: { updatedAt: "desc" } });
  console.log("SAMPLE:", JSON.stringify(sample, null, 1));
  await db.$disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
