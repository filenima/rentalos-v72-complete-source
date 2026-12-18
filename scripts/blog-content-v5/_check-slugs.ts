import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const slugs = ["generator-rental-complete-guide-1404","lift-truck-forklift-rental-guide","aerial-work-platform-rental-guide","professional-camera-rental-guide","sound-light-rental-events","event-tent-rental-guide","medical-equipment-rental-guide","construction-equipment-rental-guide","industrial-tools-rental-guide","welding-equipment-rental","scaffolding-rental-guide","scaffolding-rental-guide-1404","concrete-pump-rental-guide","crane-rental-guide","compressor-rental-guide","rental-deposit-damage-management","professional-rental-contract-guide","rental-pricing-strategy-guide","equipment-utilization-roi","reservation-calendar-double-booking","rental-qr-tracking-guide","rental-maintenance-schedule-guide","multi-branch-rental-management","rental-insurance-guide","equipment-lifecycle-management","rental-fleet-expansion-guide","idle-equipment-monetization","iran-rental-law-guide","rental-invoice-e-invoice-guide","rental-company-taxes-guide","rental-business-permits-iran","tehran-rental-market-guide","mashhad-rental-market-guide","isfahan-rental-market-guide","shiraz-rental-market-guide","tabriz-rental-market-guide","ahvaz-rental-market-guide","karaj-rental-market-guide","qom-rental-market-guide","rental-software-selection-guide","spreadsheets-vs-rental-software","rental-crm-guide","rental-company-digital-marketing","rental-website-online-booking","rental-competitor-analysis-guide","drone-rental-guide-1404","av-equipment-rental-corporate","office-equipment-rental-guide"];
async function main() {
  const found = await db.blogPost.findMany({ where: { slug: { in: slugs } }, select: { slug: true, status: true } });
  console.log("CONFLICTS:", JSON.stringify(found, null, 1));
  const maxOrder = await db.blogPost.aggregate({ _max: { scheduleOrder: true }, where: { status: "DRAFT" } });
  console.log("maxDraftScheduleOrder:", maxOrder._max.scheduleOrder);
  const pubDist = await db.blogPost.groupBy({ by: ["status"], _count: true });
  console.log("statusCounts:", JSON.stringify(pubDist));
}
main().catch(e => console.error(e.message)).finally(() => db.$disconnect());
