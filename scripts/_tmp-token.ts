import { db } from "../lib/db";
import { signToken } from "../lib/platform-auth";
async function main() {
  const admin = await db.superAdmin.findFirst({ where: { isActive: true } });
  if (!admin) throw new Error("no active superadmin");
  const token = signToken({ type: "superadmin", id: admin.id });
  console.log(token);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
