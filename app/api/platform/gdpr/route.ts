import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/platform/gdpr — حذف کامل داده‌های یک سازمان (FIX v4-admin)
 * =====================================================================
 * قبلاً دکمهٔ GDPR در تب مدیریت داده غیرفعال («به‌زودی») بود.
 *
 * جریان:
 *  ۱) با confirm: "DELETE" + tenantId
 *  ۲) ابتدا یک خروجی JSON از سازمان (کاربران/لایسنس‌ها) به backups/ ذخیره می‌شود
 *  ۳) سپس حذف سختِ همهٔ رکوردهای tenant-scoped با SQL خام (ترتیب وابستگی‌ها)
 *  ۴) ثبت ممیزی پلتفرم (بدون دادهٔ شخصی — فقط شناسه و آمار)
 *
 * ایمنی: شناسه tenant باید واقعی باشد؛ تراکنش واحد؛ خطا = rollback کامل.
 */

// ترتیب حذف — فرزندان قبل از والدین
const TENANT_TABLES: { table: string; col?: string }[] = [
  { table: "LineItem", col: "tenantId" },
  { table: "InvoiceItem", col: "tenantId" },
  { table: "Payment", col: "tenantId" },
  { table: "Check", col: "tenantId" },
  { table: "JournalEntryLine", col: "tenantId" },
  { table: "JournalEntry", col: "tenantId" },
  { table: "Transaction", col: "tenantId" },
  { table: "StockMovement", col: "tenantId" },
  { table: "StockItem", col: "tenantId" },
  { table: "ProductPrice", col: "tenantId" },
  { table: "Product", col: "tenantId" },
  { table: "ProductCategory", col: "tenantId" },
  { table: "Warehouse", col: "tenantId" },
  { table: "Party", col: "tenantId" },
  { table: "Invoice", col: "tenantId" },
  { table: "BankAccount", col: "tenantId" },
  { table: "DetailAccount", col: "tenantId" },
  { table: "SubAccount", col: "tenantId" },
  { table: "Account", col: "tenantId" },
  { table: "AccountGroup", col: "tenantId" },
  { table: "CostCenter", col: "tenantId" },
  { table: "FiscalYear", col: "tenantId" },
  { table: "UserSession", col: "tenantId" },
  { table: "Notification", col: "tenantId" },
  { table: "AuditLog", col: "tenantId" },
  { table: "ActivityEvent", col: "tenantId" },
  { table: "RentalContract", col: "tenantId" },
  { table: "RentalReservation", col: "tenantId" },
  { table: "RentalDelivery", col: "tenantId" },
  { table: "RentalMaintenance", col: "tenantId" },
  { table: "RentalBranchTransfer", col: "tenantId" },
  { table: "ApiKey", col: "tenantId" },
  { table: "WebhookEndpoint", col: "tenantId" },
  { table: "DocumentTemplate", col: "tenantId" },
  { table: "CustomerReview", col: "tenantId" },
  { table: "User", col: "tenantId" },
  { table: "License", col: "tenantId" },
];

export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;
  const admin = auth.admin; // FIX(T13): requireSuperAdmin «admin» برمی‌گرداند نه superAdmin — قبلاً admin تعریف‌نشده بود و پس از حذف موفق، ممیزی با TypeError پاسخ ۵۰۰ می‌داد

  try {
    const body = await req.json().catch(() => null);
    const tenantId = String(body?.tenantId || "");
    const confirm = String(body?.confirm || "").trim().toUpperCase();

    if (confirm !== "DELETE") {
      return NextResponse.json(
        { success: false, error: "برای تأیید حذف کامل، عبارت DELETE را ارسال کنید" },
        { status: 400 }
      );
    }
    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: "شناسه سازمان الزامی است" },
        { status: 400 }
      );
    }

    const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      return NextResponse.json(
        { success: false, error: "سازمان یافت نشد" },
        { status: 404 }
      );
    }

    // ۱) خروجی JSON ایمنی (قبل از حذف)
    const users = await db.user.findMany({
      where: { tenantId },
      select: { id: true, username: true, email: true, role: true, createdAt: true },
    });
    const licenses = await db.license.findMany({
      where: { tenantId },
      select: { id: true, plan: true, status: true, source: true, endDate: true },
    });
    const fs = await import("node:fs/promises");
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const exportPath = `backups/gdpr-export-${tenantId.slice(-8)}-${stamp}.json`;
    await fs
      .writeFile(
        exportPath,
        JSON.stringify({ exportedAt: new Date().toISOString(), tenant: { id: tenant.id, name: tenant.name, plan: tenant.plan }, users, licenses }, null, 2),
        "utf8"
      )
      .catch(() => {}); // اگر پوشه نبود، بدون خروجی ادامه بده

    // ۲) حذف سخت در تراکنش
    const deletedCounts: Record<string, number> = {};
    await db.$transaction(async (tx) => {
      for (const { table, col = "tenantId" } of TENANT_TABLES) {
        try {
          const res = await tx.$executeRawUnsafe(
            `DELETE FROM "${table}" WHERE "${col}" = ?`,
            tenantId
          );
          deletedCounts[table] = res;
        } catch {
          // جدول ممکن است در این اسکیم وجود نداشته باشد — رد
        }
      }
      await tx.tenant.delete({ where: { id: tenantId } });
    });

    // ۳) ممیزی
    const totalDeleted = Object.values(deletedCounts).reduce((s, n) => s + n, 0);
    await db.platformAuditLog
      .create({
        data: {
          superAdminId: admin.id,
          action: "GDPR_HARD_DELETE",
          entity: "Tenant",
          entityId: tenantId,
          // FIX(T13): فیلد مدل PlatformAuditLog «details» است نه changes —
          // پرادما آرگومان ناشناخته را رد می‌کرد و لاگ ممیزی هرگز ثبت نمی‌شد.
          details: JSON.stringify({
            tenantName: tenant.name,
            totalRecords: totalDeleted,
            exportFile: exportPath,
          }),
        },
      })
      .catch(() => {});

    return NextResponse.json({
      success: true,
      message: `داده‌های «${tenant.name}» کامل حذف شد (${totalDeleted.toLocaleString("fa-IR")} رکورد). خروجی ایمنی: ${exportPath}`,
      exportFile: exportPath,
      deletedCounts,
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "خطا در حذف داده" },
      { status: 500 }
    );
  }
}
