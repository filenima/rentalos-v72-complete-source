import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // ۱) حذف تریال‌های تستی امروز (کاربران trial* بدون فعالیت واقعی)
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000); // ۳ ساعت اخیر
  const testUsers = await prisma.user.findMany({
    where: { username: { startsWith: "trial" }, isTrial: true, createdAt: { gte: cutoff } },
    select: { id: true, tenantId: true, username: true },
  });
  console.log(`test trial users (3h): ${testUsers.length}`);
  for (const u of testUsers) {
    try {
      // حذف آبشاری: نشست‌ها، لایسنس، سال مالی، لیدها... سپس tenant و user
      await prisma.userSession.deleteMany({ where: { userId: u.id } });
      await prisma.auditLog.deleteMany({ where: { userId: u.id } });
      await prisma.license.deleteMany({ where: { tenantId: u.tenantId } });
      await prisma.fiscalYear.deleteMany({ where: { tenantId: u.tenantId } });
      await prisma.user.deleteMany({ where: { id: u.id } });
      await prisma.tenant.deleteMany({ where: { id: u.tenantId } });
    } catch (e) {
      console.log(`skip ${u.username}:`, (e as Error).message.slice(0, 60));
    }
  }
  // ۲) ریست شمارنده‌های ضدتقلب (تست‌های امروز)
  const guards = await prisma.registrationGuard.deleteMany({
    where: { guardKey: { startsWith: "device:" } },
  });
  const ipGuards = await prisma.registrationGuard.deleteMany({
    where: { guardKey: { startsWith: "ip:" } },
  });
  console.log(`guards cleared: device=${guards.count} ip=${ipGuards.count}`);
  const remaining = await prisma.user.count({ where: { isTrial: true } });
  console.log(`remaining trial users total: ${remaining}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
