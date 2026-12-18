import { db } from "../lib/db";
async function main() {
  const sched = await db.blogPost.findMany({ where: { status: "SCHEDULED" }, select: { id: true, title: true, scheduleOrder: true, scheduledPublishAt: true }, orderBy: { scheduledPublishAt: "asc" } });
  console.log("SCHEDULED COUNT:", sched.length);
  console.log("FIRST 3:", JSON.stringify(sched.slice(0, 3), null, 1));
  console.log("LAST 3:", JSON.stringify(sched.slice(-3), null, 1));
  const now = new Date();
  const past = sched.filter(s => s.scheduledPublishAt && s.scheduledPublishAt < now);
  console.log("PAST-DUE SCHEDULED:", past.length);
  await db.$disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
