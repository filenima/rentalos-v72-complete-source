const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
(async () => {
  const admins = await p.superAdmin.findMany({ select: { id: true, username: true, isActive: true } });
  console.log("admins:", JSON.stringify(admins));
  const g = await p.blogPost.groupBy({ by: ["status"], _count: { _all: true } });
  console.log("status:", JSON.stringify(g));
  const cats = await p.blogPost.groupBy({ by: ["category"], where: { status: "PUBLISHED" }, _count: { _all: true } });
  console.log("publishedCats:", JSON.stringify(cats));
  const drafts = await p.blogPost.groupBy({ by: ["category"], where: { status: "DRAFT" }, _count: { _all: true } });
  console.log("draftCats:", JSON.stringify(drafts));
  await p.$disconnect();
})().catch(e => { console.error("ERR:", e.message); process.exit(1); });
