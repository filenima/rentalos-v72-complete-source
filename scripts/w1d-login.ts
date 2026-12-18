// Sign a superadmin token for curl testing (dev sandbox)
import { signToken } from "../lib/platform-auth";
import { db } from "../lib/db";
async function main() {
  const admin = await db.superAdmin.findFirst({ where: { isActive: true } });
  if (!admin) throw new Error("no superadmin");
  const token = signToken({ type: "superadmin", id: admin.id, username: admin.username, role: admin.role });
  console.log(token);
  await db.$disconnect();
}
main();
