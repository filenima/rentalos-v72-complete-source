import { db } from "../lib/db";
async function main() {
  const sched = await db.blogPost.findMany({
    where: { status: "SCHEDULED" },
    orderBy: { scheduledPublishAt: "asc" },
    select: { id: true, title: true, slug: true, scheduledPublishAt: true, scheduleOrder: true, updatedAt: true },
  });
  console.log("SCHEDULED:", sched.length);
  sched.slice(0, 30).forEach((p) => console.log(p.scheduledPublishAt?.toISOString(), "| order:", p.scheduleOrder, "|", p.title.slice(0, 60)));
  const now = new Date();
  const overdue = sched.filter((p) => p.scheduledPublishAt && p.scheduledPublishAt <= now);
  console.log("OVERDUE (should already be published):", overdue.length);
  // drafts with scheduleOrder
  const draftsWOrder = await db.blogPost.count({ where: { status: "DRAFT", scheduleOrder: { not: null } } });
  console.log("DRAFT with scheduleOrder:", draftsWOrder);
  const draftsPastDate = await db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } });
  console.log("DRAFT with scheduledPublishAt:", draftsPastDate);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
