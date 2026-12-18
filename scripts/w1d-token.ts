import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
function signToken(payload: Record<string, unknown>): string {
  const secret = process.env.JWT_SECRET || "dev-only-ephemeral-secret-change-me";
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}
async function main() {
  const admin = await db.superAdmin.findFirst({ where: { isActive: true } });
  if (!admin) { console.error("NO ADMIN"); process.exit(1); }
  const token = signToken({ id: admin.id, type: "superadmin", username: admin.username });
  console.log(token);
}
main().finally(() => db.$disconnect());
