import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/platform/rental-ops (F4 — عملیات اجاره)
 *
 * آمار واقعی بین‌مستأجری ماژول اجاره (Rental) برای داشبورد سوپرادمین:
 *  - شمارش کل تجهیزات + تفکیک وضعیت (AVAILABLE/RENTED/.../RETIRED)
 *  - بهره‌وری ناوگان = تجهیزات در حال اجاره ÷ ناوگان فعال (بدون RETIRED)
 *  - رزروهای فعال امروز (بازهٔ اجاره با امروز هم‌پوشانی دارد)
 *  - قراردادهای فعال (PENDING | SIGNED) + رزروهای دیرکرد
 *  - درآمد ماه جاری (مبلغ فاکتورشده و وصول‌شدهٔ رزروها)
 *  - تعمیرات باز، شعب فعال، دسته‌بندی پرتعداد تجهیزات، آخرین رزروها
 *
 * فقط Prisma count/aggregate/groupBy سبک — هیچ دادهٔ نمایشی وجود ندارد.
 * گارد: requireSuperAdmin (همان الگوی sibling routeها).
 */
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      equipmentStatusRows,
      reservationsActiveToday,
      reservationsCreatedToday,
      activeContracts,
      signedContracts,
      overdueReservations,
      revenueThisMonth,
      maintenanceOpen,
      activeBranches,
      categoryRows,
      equipmentTenantRows,
      reservationTenantRows,
      recentReservations,
    ] = await Promise.all([
      // تفکیک وضعیت ناوگان (soft-delete شده‌ها شمرده نمی‌شوند)
      db.equipment.groupBy({
        by: ["status"],
        where: { deletedAt: null },
        _count: true,
      }),
      // رزروهای فعال امروز — بازهٔ اجاره با امروز هم‌پوشانی دارد
      db.reservation.count({
        where: {
          deletedAt: null,
          status: { in: ["ACTIVE", "CONFIRMED", "OVERDUE"] },
          startDate: { lte: endOfToday },
          endDate: { gte: startOfToday },
        },
      }),
      // رزروهای ثبت‌شدهٔ امروز
      db.reservation.count({
        where: { deletedAt: null, createdAt: { gte: startOfToday, lt: endOfToday } },
      }),
      // قراردادهای فعال — امضاشده یا در انتظار امضا
      db.rentalContract.count({ where: { status: { in: ["PENDING", "SIGNED"] } } }),
      db.rentalContract.count({ where: { status: "SIGNED" } }),
      // دیرکردها — وضعیت OVERDUE یا بازگشت‌نشده با پایان گذشته
      db.reservation.count({
        where: {
          deletedAt: null,
          status: { in: ["ACTIVE", "OVERDUE"] },
          endDate: { lt: startOfToday },
          actualReturnDate: null,
        },
      }),
      // درآمد ماه جاری — رزروهای لغوشده و پیش‌نویس کنار گذاشته می‌شوند
      db.reservation.aggregate({
        _sum: { totalAmount: true, paidAmount: true, lateFee: true, damageFee: true },
        where: {
          deletedAt: null,
          status: { notIn: ["CANCELLED", "DRAFT"] },
          startDate: { gte: monthStart },
        },
      }),
      db.maintenanceRecord.count({
        where: { status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
      }),
      db.rentalBranch.count({ where: { isActive: true } }),
      db.equipment.groupBy({
        by: ["category"],
        where: { deletedAt: null },
        _count: true,
        orderBy: { _count: { category: "desc" } },
        take: 8,
      }),
      // سازمان‌های دارای تجهیز / دارای رزرو (تعداد tenantId متمایز)
      db.equipment.groupBy({ by: ["tenantId"], where: { deletedAt: null }, _count: true }),
      db.reservation.groupBy({ by: ["tenantId"], where: { deletedAt: null }, _count: true }),
      // آخرین رزروها — برای جدول «فعالیت اخیر»
      db.reservation.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          code: true,
          customerName: true,
          status: true,
          startDate: true,
          endDate: true,
          totalAmount: true,
          paidAmount: true,
          equipment: { select: { name: true, category: true } },
          tenant: { select: { name: true } },
        },
      }),
    ]);

    // جمع وضعیت‌ها از گروه‌بندی
    const byStatus: Record<string, number> = {};
    let equipmentTotal = 0;
    for (const row of equipmentStatusRows) {
      byStatus[row.status] = row._count;
      equipmentTotal += row._count;
    }
    const rented = byStatus["RENTED"] ?? 0;
    const retired = byStatus["RETIRED"] ?? 0;
    const activeFleet = Math.max(equipmentTotal - retired, 0);
    const utilizationPct = activeFleet > 0 ? Math.round((rented / activeFleet) * 100) : 0;

    const revenue = revenueThisMonth._sum ?? {};

    return NextResponse.json({
      success: true,
      data: {
        equipment: {
          total: equipmentTotal,
          rented,
          available: byStatus["AVAILABLE"] ?? 0,
          reserved: byStatus["RESERVED"] ?? 0,
          maintenance: byStatus["MAINTENANCE"] ?? 0,
          damaged: byStatus["DAMAGED"] ?? 0,
          retired,
          activeFleet,
          utilizationPct,
        },
        reservations: {
          activeToday: reservationsActiveToday,
          createdToday: reservationsCreatedToday,
          overdue: overdueReservations,
        },
        contracts: {
          active: activeContracts,
          signed: signedContracts,
        },
        revenueThisMonth: {
          billed: revenue.totalAmount ?? 0,
          collected: revenue.paidAmount ?? 0,
          lateFee: revenue.lateFee ?? 0,
          damageFee: revenue.damageFee ?? 0,
        },
        maintenanceOpen,
        branches: activeBranches,
        tenants: {
          withEquipment: equipmentTenantRows.length,
          withReservations: reservationTenantRows.length,
        },
        categories: categoryRows.map((c) => ({ category: c.category, count: c._count })),
        recentReservations: recentReservations.map((r) => ({
          code: r.code,
          customerName: r.customerName,
          status: r.status,
          startDate: r.startDate.toISOString(),
          endDate: r.endDate.toISOString(),
          totalAmount: r.totalAmount,
          paidAmount: r.paidAmount,
          equipmentName: r.equipment.name,
          equipmentCategory: r.equipment.category,
          tenantName: r.tenant.name,
        })),
        generatedAt: now.toISOString(),
      },
    });
  } catch (error) {
    console.error("platform/rental-ops error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت آمار عملیات اجاره" },
      { status: 500 }
    );
  }
}
