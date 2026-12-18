const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
(async () => {
  const s = await p.blogPost.findUnique({ where: { slug: "excel-vs-rental-software" }, select: { slug: true, status: true } });
  console.log("excel-vs-rental-software:", JSON.stringify(s));
  const q = await p.blogPost.findMany({ where: { slug: { in: ["rental-calendar-overbooking", "multi-branch-rental-management", "rental-crm-guide", "qr-code-equipment-tracking", "rental-pricing-strategy-guide", "equipment-roi-capital-efficiency", "rental-deposit-damage-management", "damage-settlement-workflow", "rental-insurance-guide", "moadian-invoicing-rental", "rental-tax-deductions-guide", "rental-marketing-strategies", "fleet-utilization-optimization", "rental-fraud-prevention-guide", "equipment-warehouse-management", "preventive-maintenance-rental", "rental-accounting-guide", "rental-contract-clauses-guide", "start-rental-business-iran", "rental-management-mistakes", "rental-software-selection-guide"] } }, select: { slug: true, status: true } });
  console.log("linked slugs present:", q.length, "of 21");
  // max publishedAt & existing drafts scheduled
  const lastPub = await p.blogPost.findFirst({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { publishedAt: true, slug: true } });
  console.log("last published:", JSON.stringify(lastPub));
  const sd = await p.blogPost.findMany({ where: { status: "DRAFT", scheduledPublishAt: { not: null } }, orderBy: { scheduledPublishAt: "desc" }, take: 3, select: { slug: true, scheduledPublishAt: true, scheduleOrder: true } });
  console.log("top scheduled drafts:", JSON.stringify(sd));
  const maxOrder = await p.blogPost.findFirst({ where: { scheduleOrder: { not: null } }, orderBy: { scheduleOrder: "desc" }, select: { scheduleOrder: true, slug: true, status: true } });
  console.log("max scheduleOrder:", JSON.stringify(maxOrder));
  await p.$disconnect();
})().catch(e => { console.error("ERR:", e.message); process.exit(1); });
