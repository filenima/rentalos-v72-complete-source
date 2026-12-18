import { db } from "../lib/db";
async function main() {
  const p = await db.blogPost.findUnique({ where: { id: "cmw5j1gsg0000sys186bkjf4m" } });
  console.log("FOUND:", p ? `${p.title} | ${p.status} | ${p.slug}` : "NOT FOUND");
  const bySlug = await db.blogPost.findUnique({ where: { slug: "w1d-flow-test-article" } });
  console.log("BY SLUG:", bySlug ? `${bySlug.id} | ${bySlug.title}` : "NOT FOUND");
  const count = await db.blogPost.count();
  console.log("TOTAL:", count);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
