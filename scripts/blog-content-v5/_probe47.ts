import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const SLUGS = ["generator-rental-complete-guide-1404","lift-truck-forklift-rental-guide","aerial-work-platform-rental-guide","professional-camera-rental-guide","sound-light-rental-events","event-tent-rental-guide","medical-equipment-rental-guide","construction-equipment-rental-guide","industrial-tools-rental-guide","welding-equipment-rental-guide","scaffolding-rental-cost-guide","concrete-pump-rental-guide","crane-rental-guide-iran","compressor-rental-guide","rental-deposit-damage-management","professional-rental-contract-guide","rental-pricing-strategy-guide","equipment-utilization-roi-guide","reservation-calendar-double-booking","rental-qr-tracking-guide","rental-maintenance-schedule-guide","multi-branch-rental-management","rental-insurance-guide","equipment-lifecycle-management","rental-fleet-expansion-guide","idle-equipment-monetization","iran-rental-law-guide","rental-e-invoice-guide","rental-company-taxes-guide","rental-business-permits-iran","tehran-rental-market-guide","mashhad-rental-market-guide","isfahan-rental-market-guide","shiraz-rental-market-guide","tabriz-rental-market-guide","ahvaz-rental-market-guide","karaj-rental-market-guide","qom-rental-market-guide","rental-software-selection-guide","spreadsheets-vs-rental-software","rental-crm-guide","rental-digital-marketing-guide","rental-website-online-booking","rental-competitor-analysis-guide","drone-rental-guide-1404","av-equipment-rental-corporate","office-equipment-rental-guide"];
async function main() {
  const found = await db.blogPost.findMany({ where: { slug: { in: SLUGS } }, select: { slug: true, status: true } });
  console.log("EXISTING among 47:", found.length);
  found.forEach(f => console.log(" -", f.slug, f.status));
  const draftAgg = await db.blogPost.aggregate({ _max: { scheduleOrder: true }, _count: true, where: { status: "DRAFT" } });
  console.log("maxDraftOrder:", draftAgg._max.scheduleOrder, "draftCount:", draftAgg._count);
  const soonDrafts = await db.blogPost.findMany({ where: { status: "DRAFT", scheduledPublishAt: { gte: new Date() } }, orderBy: { scheduledPublishAt: "asc" }, take: 3, select: { scheduledPublishAt: true, scheduleOrder: true } });
  console.log("nearest future drafts:", JSON.stringify(soonDrafts));
  const pub = await db.blogPost.count({ where: { status: "PUBLISHED" } });
  console.log("total published:", pub);
  await db.$disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
