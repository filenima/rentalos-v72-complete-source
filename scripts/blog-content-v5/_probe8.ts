import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const pub = await db.blogPost.findMany({
    where: { status: "PUBLISHED", category: "مدیریت اجاره" },
    select: { slug: true, title: true },
    orderBy: { publishedAt: "asc" },
  });
  console.log("COUNT:", pub.length);
  console.log(JSON.stringify(pub.map(p => p.slug)));
  const fs = require("node:fs");
  fs.writeFileSync("scripts/blog-content-v5/_published-rental-slugs.json", JSON.stringify(pub.map(p => ({ slug: p.slug, title: p.title })), null, 1));
  // flagship slugs free?
  const f = await db.blogPost.findMany({ where: { slug: { in: ["start-rental-business-playbook-2026", "rental-contract-clauses-analysis", "deposit-damage-settlement-playbook"] } }, select: { slug: true } });
  console.log("flagship slugs taken:", JSON.stringify(f));
  // check my alternate slugs are free
  const alts = ["patient-monitor-rental-guide","aluminum-scaffolding-rental-guide","multi-branch-rental-operations-playbook","equipment-replacement-timing-guide","dynamic-pricing-rental-yield","deposit-refund-dispute-guide","rental-liability-insurance-claims","rental-customer-loyalty-retention","rental-software-implementation-guide"];
  const taken = await db.blogPost.findMany({ where: { slug: { in: alts } }, select: { slug: true } });
  console.log("alternate slugs taken:", JSON.stringify(taken));
}
main().catch(e => console.error("ERR:", e.message)).finally(() => db.$disconnect());
