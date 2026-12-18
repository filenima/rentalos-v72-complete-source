import { PrismaClient } from "@prisma/client";
import { signToken } from "../lib/platform-auth";
const db = new PrismaClient();
async function main() {
  const user = await db.user.findFirst({
    where: { isTrial: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, tenantId: true, role: true, username: true },
  });
  if (!user) { console.log("NO TRIAL USER"); return; }
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  const token = signToken({ type: "user", id: user.id, tenantId: user.tenantId, role: user.role });
  const session = await db.userSession.create({
    data: {
      userId: user.id,
      token,
      deviceFingerprint: "taskb-test-device",
      deviceName: "تست Task B",
      ipAddress: "127.0.0.1",
      expiresAt,
    },
  });
  console.log("user:", user.username);
  console.log("session expiresAt:", session.expiresAt.toISOString());
  console.log("TOKEN=" + token);
}
main().finally(() => db.$disconnect());
