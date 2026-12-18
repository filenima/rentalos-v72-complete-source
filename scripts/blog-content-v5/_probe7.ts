import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const now = new Date();
  const d120 = new Date(now.getTime() - 120 * 24 * 3600 * 1000);
  const recent = await db.blogPost.count({ where: { status: "PUBLISHED", publishedAt: { gte: d120 } } });
  const d90 = new Date(now.getTime() - 90 * 24 * 3600 * 1000);
  const recent90 = await db.blogPost.count({ where: { status: "PUBLISHED", publishedAt: { gte: d90 } } });
  console.log("published in last 120d:", recent, "| last 90d:", recent90);
  // check the blog scheduler behavior: how drafts get published
  const drafts = await db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } });
  console.log("drafts with schedule:", drafts);
  // check cover images available
  const fs = require("node:fs");
  const imgs = fs.readdirSync("public/images").filter((f: string) => f.startsWith("rental-"));
  console.log("rental images on disk:", imgs.length);
}
main().catch(e => console.error("ERR:", e.message)).finally(() => db.$disconnect());
