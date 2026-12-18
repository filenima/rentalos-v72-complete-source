import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const SLUGS = ["equipment-lifecycle-management","medical-equipment-rental-guide","multi-branch-rental-management","rental-crm-guide","rental-deposit-damage-management","rental-insurance-guide","rental-pricing-strategy-guide","rental-software-selection-guide"];
async function main() {
  const rows = await db.blogPost.findMany({ where: { slug: { in: SLUGS } }, select: { slug: true, title: true, category: true, status: true, content: true, tags: true } });
  for (const r of rows) {
    const w = r.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${w}\t${r.slug}\t${r.category}`);
  }
  await db.$disconnect();
}
main();
