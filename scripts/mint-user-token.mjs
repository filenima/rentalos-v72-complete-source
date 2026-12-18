import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
const db = new PrismaClient();
const user = await db.user.findFirst({
  where: { isActive: true, deletedAt: null },
  select: { id: true, tenantId: true, role: true },
});
if (!user) {
  console.log("NO_ACTIVE_USER");
} else {
  const secret = process.env.JWT_SECRET || "dev-only-ephemeral-secret-change-me";
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ id: user.id, tenantId: user.tenantId, type: "user", iat: Date.now() })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  const token = `${header}.${body}.${sig}`;
  // نشست تست موقت — بعد از تست حذف می‌شود (scripts/delete-test-session.mjs)
  await db.userSession.create({
    data: {
      userId: user.id,
      token,
      deviceFingerprint: "qa-test",
      deviceName: "QA Live Test",
      ipAddress: "127.0.0.1",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      isActive: true,
    },
  });
  console.log(token);
}
await db.$disconnect();
