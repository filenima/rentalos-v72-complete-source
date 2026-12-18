import { PrismaClient } from "@prisma/client";
process.env.DATABASE_URL = "file:/home/z/my-project/db/custom.db";
const db = new PrismaClient();
const p = await db.blogPost.findUnique({ where: { slug: "security-camera-rental-guide" }, select: { content: true } });
const c = p!.content;
const i = c.search(/سؤال|سوال|پرسش|FAQ/);
console.log("FAQ idx:", i);
console.log(c.slice(Math.max(0, i - 400), i + 700));
await db.$disconnect();
