import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
function wc(html: string) { return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length; }
async function main() {
  const slugs = ["equipment-lifecycle-management","medical-equipment-rental-guide","multi-branch-rental-management","rental-crm-guide","rental-deposit-damage-management","rental-insurance-guide","rental-pricing-strategy-guide","rental-software-selection-guide","scaffolding-rental-guide"];
  const posts = await db.blogPost.findMany({ where: { slug: { in: slugs } }, select: { slug: true, status: true, title: true, content: true, publishedAt: true } });
  console.log("=== 9 COLLIDING CORE SLUGS ===");
  for (const p of posts) console.log(`${p.slug} | ${p.status} | ${wc(p.content)}w | ${p.publishedAt?.toISOString().slice(0, 10)} | ${p.title.slice(0, 60)}`);
  const broken = ["home-medical-care-equipment","event-chairs-tables-rental","simultaneous-interpretation-rental","streaming-equipment-rental","conference-equipment-rental"];
  const bposts = await db.blogPost.findMany({ where: { slug: { in: broken } }, select: { slug: true, status: true, title: true, content: true } });
  console.log("\n=== 5 BROKEN-LINK SLUGS ===");
  for (const p of bposts) console.log(`${p.slug} | ${p.status} | ${wc(p.content)}w | ${p.title.slice(0, 60)}`);
  const total = await db.blogPost.count();
  const pub = await db.blogPost.count({ where: { status: "PUBLISHED" } });
  console.log(`\nTOTAL: ${total}, PUBLISHED: ${pub}`);
}
main().catch(e => console.error("ERR:", e.message)).finally(() => db.$disconnect());
