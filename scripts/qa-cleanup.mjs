import { PrismaClient } from "@prisma/client";
import { unlink } from "fs/promises";
const db = new PrismaClient();
await db.userSession.deleteMany({ where: { deviceFingerprint: "qa-test" } });
const targets = [
  "public/uploads/u-cmuwhrmqp0008lt54cjdeqnzy-1795461718213-c6c1a91b4c.png",
  "public/uploads/u-cmuwhrmqp0008lt54cjdeqnzy-1795461731480-ade1c6fc8d.avif",
];
for (const t of targets) await unlink(t).catch(() => {});
console.log("CLEANED");
await db.$disconnect();
