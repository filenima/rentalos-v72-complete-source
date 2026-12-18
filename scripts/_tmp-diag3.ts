import { db } from "../lib/db";
async function main() {
  const now = new Date();
  console.log("NOW:", now.toISOString());
  // draft scheduledPublishAt ranges
  const drafts = await db.blogPost.findMany({
    where: { status: "DRAFT", scheduledPublishAt: { not: null } },
    select: { scheduledPublishAt: true, scheduleOrder: true },
  });
  const past = drafts.filter((d) => d.scheduledPublishAt! <= now);
  const future = drafts.filter((d) => d.scheduledPublishAt! > now);
  console.log("DRAFT past-date:", past.length, "DRAFT future-date:", future.length);
  if (drafts.length) {
    const sorted = [...drafts].sort((a, b) => (a.scheduledPublishAt?.getTime()||0) - (b.scheduledPublishAt?.getTime()||0));
    console.log("DRAFT date range:", sorted[0].scheduledPublishAt?.toISOString(), "→", sorted[sorted.length-1].scheduledPublishAt?.toISOString());
  }
  // published range
  const pubs = await db.blogPost.findMany({ where: { status: "PUBLISHED" }, select: { publishedAt: true }, orderBy: { publishedAt: "asc" } });
  if (pubs.length) console.log("PUB range:", pubs[0].publishedAt?.toISOString(), "→", pubs[pubs.length-1].publishedAt?.toISOString());
  // recent updated
  const recent = await db.blogPost.findMany({ orderBy: { updatedAt: "desc" }, take: 3, select: { title: true, updatedAt: true, status: true } });
  recent.forEach((r) => console.log("RECENT:", r.status, r.updatedAt.toISOString(), r.title.slice(0, 50)));
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
