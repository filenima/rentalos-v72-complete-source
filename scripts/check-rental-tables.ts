import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const eq = await db.equipment.count();
  const res = await db.reservation.count();
  const br = await db.rentalBranch.count();
  const ct = await db.rentalContract.count();
  const dl = await db.deliveryRecord.count();
  const mn = await db.maintenanceRecord.count();
  console.log("equipment:", eq, "| reservations:", res, "| branches:", br, "| contracts:", ct, "| deliveries:", dl, "| maintenance:", mn);
}
main().catch(e => console.error("ERR:", e.message)).finally(() => db.$disconnect());
