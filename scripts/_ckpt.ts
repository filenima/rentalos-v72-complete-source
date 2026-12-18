import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const r = await db.$queryRawUnsafe("PRAGMA wal_checkpoint(TRUNCATE);");
  console.log("checkpoint:", JSON.stringify(r));
  const c = await db.blogPost.count();
  console.log("count after checkpoint:", c);
}
main().catch(e => console.error(e.message)).finally(() => db.$disconnect());
