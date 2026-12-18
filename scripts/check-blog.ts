import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const total = await db.blogPost.count();
  const published = await db.blogPost.count({ where: { status: "PUBLISHED" } });
  const drafts = await db.blogPost.count({ where: { status: "DRAFT" } });
  console.log(`total=${total} published=${published} drafts=${drafts}`);
  const sample = await db.blogPost.findMany({ take: 5, select: { title: true, status: true }, orderBy: { createdAt: "asc" } });
  sample.forEach(p => console.log(`- [${p.status}] ${p.title}`));
}
main().catch(e => console.error(e.message)).finally(() => db.$disconnect());
