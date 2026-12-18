import { db } from "../lib/db";
import { verifyPassword } from "../lib/platform-auth";
async function main() {
  const admins = await db.superAdmin.findMany({ select: { id: true, username: true, password: true } });
  const candidates = ["superadmin", "admin", "123456", "password", "SuperAdmin123!", "hosh1234", "admin123", "12345678", "SuperAdmin@123", "hoshhesab", "Aa123456"];
  for (const a of admins) {
    for (const c of candidates) {
      const ok = await verifyPassword(c, a.password);
      if (ok) console.log("MATCH:", a.username, "→", c);
    }
  }
  console.log("done checking", admins.length, "admins");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
