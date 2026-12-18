// Mint a superadmin token for local API testing (dev only)
import { signToken } from "../lib/platform-auth";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const sa = await db.superAdmin.findFirst({ where: { isActive: true } });
  if (!sa) throw new Error("no superadmin");
  console.log(signToken({ type: "superadmin", id: sa.id, iat: Date.now() }));
  await db.$disconnect();
}
main();
