import { PrismaClient } from "@prisma/client";
import { signToken } from "../lib/platform-auth";
const db = new PrismaClient();
async function main() {
  const admin = await db.superAdmin.findFirst({ where: { isActive: true } });
  if (!admin) { console.log("NO ADMIN"); return; }
  const token = signToken({ id: admin.id, type: "superadmin" });
  console.log(token);
}
main().finally(() => db.$disconnect());
