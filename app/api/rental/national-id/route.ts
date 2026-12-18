import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
 * شبکهٔ اعتماد رنتال — استعلام کد ملی مشتری (v59)
 * ============================================================
 * POST /api/rental/national-id/screen  { nationalId, customerName? }
 *   → اعتبارسنجی الگوریتمی کد ملی (چک‌سام واقعی) + سابقهٔ خود فروشگاه
 *     + گزارش‌های تقلب از بقیهٔ فروشگاه‌های عضو شبکه (ناشناس‌ از نظر نام)
 * POST /api/rental/national-id/report  { nationalId, customerName, reason, ... }
 *   → ثبت گزارش تقلب در شبکه (قابل پس‌گرفتن)
 * GET  /api/rental/national-id/reports
 *   → گزارش‌های این فروشگاه + آخرین استعلام‌ها
 * PATCH ?id= — پس‌گرفتن گزارش (RETRACTED)
 * ============================================================ */

/** چک‌سام رسمی کد ملی ایران — کاملاً محلی و بدون هیچ سرویس خارجی */
function isValidIranNationalId(code: string): boolean {
  if (!/^\d{10}$/.test(code)) return false;
  const d = code.split("").map(Number);
  // کدهای تکراری مثل ۰۰۰۰۰۰۰۰۰۰ نامعتبر
  if (d.every((x) => x === d[0])) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += d[i] * (10 - i);
  const r = sum % 11;
  return (r < 2 && d[9] === r) || (r >= 2 && d[9] === 11 - r);
}

/* ---------------- POST /screen — استعلام ---------------- */
async function screen(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;
    const { tenantId } = auth.user;

    const body = (await req.json().catch(() => null)) as {
      nationalId?: string;
      customerName?: string;
    } | null;

    const nationalId = String(body?.nationalId || "").replace(/\D/g, "");
    const customerName = String(body?.customerName || "").trim().slice(0, 60) || null;
    if (!nationalId) {
      return NextResponse.json({ success: false, error: "کد ملی را وارد کنید" }, { status: 400 });
    }

    const valid = isValidIranNationalId(nationalId);

    // شبکهٔ اعتماد: گزارش‌های ACTIVE از فروشگاه‌های دیگر
    const networkReports = valid
      ? await db.networkFraudReport.findMany({
          where: { nationalId, status: "ACTIVE" },
          select: {
            id: true,
            reason: true,
            equipmentName: true,
            amountToman: true,
            reporterTenantId: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        })
      : [];

    const distinctStoreCount = new Set(networkReports.map((r) => r.reporterTenantId)).size;

    // سابقهٔ استعلام در فروشگاه خودم
    const ownHistory = valid
      ? await db.screeningLog.count({
          where: { tenantId, nationalId },
        })
      : 0;

    const result: "CLEAN" | "RISKY" | "INVALID" = !valid
      ? "INVALID"
      : distinctStoreCount > 0
        ? "RISKY"
        : "CLEAN";

    // لاگ استعلام (فقط برای کدهای معتبر)
    if (valid) {
      await db.screeningLog
        .create({
          data: {
            tenantId,
            nationalId,
            customerName: customerName ?? "",
            result,
            networkReports: distinctStoreCount,
          },
        })
        .catch(() => undefined);
    }

    return NextResponse.json({
      success: true,
      valid,
      result,
      customerName,
      maskedId: `${nationalId.slice(0, 3)}***${nationalId.slice(7)}`,
      network: {
        storeCount: distinctStoreCount,
        reports: networkReports.map((r) => ({
          reason: r.reason,
          equipmentName: r.equipmentName,
          amountToman: r.amountToman,
          daysAgo: Math.max(1, Math.round((Date.now() - r.createdAt.getTime()) / 86_400_000)),
        })),
      },
      ownHistory,
      advice: !valid
        ? "کد ملی نامعتبر است — احتمال خطای تایپی یا مدارک جعلی. قبل از قرارداد، کارت ملی را حضوری ببینید."
        : distinctStoreCount > 0
          ? `هشدار: این مشتری از ${distinctStoreCount} فروشگاه دیگر عضو شبکه گزارش تقلب دارد — با احتیاط و با ودیعهٔ سنگین قرارداد ببندید.`
          : "سابقهٔ تقلبی در شبکهٔ اعتماد ثبت نشده — می‌توانید با خیال راحت‌تر قرارداد ببندید.",
    });
  } catch (error) {
    console.error("national-id screen error:", error);
    return NextResponse.json({ success: false, error: "خطا در استعلام" }, { status: 500 });
  }
}

/* ---------------- POST /report — گزارش تقلب به شبکه ---------------- */
async function report(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;
    const { tenantId } = auth.user;

    const body = (await req.json().catch(() => null)) as {
      nationalId?: string;
      customerName?: string;
      reason?: string;
      equipmentName?: string;
      amountToman?: number;
    } | null;

    const nationalId = String(body?.nationalId || "").replace(/\D/g, "");
    const reason = String(body?.reason || "").trim().slice(0, 200);
    const customerName = String(body?.customerName || "").trim().slice(0, 60) || "بدون نام";
    if (!isValidIranNationalId(nationalId)) {
      return NextResponse.json(
        { success: false, error: "کد ملی معتبر نیست — گزارش فقط برای کدهای معتبر پذیرفته می‌شود" },
        { status: 400 }
      );
    }
    if (reason.length < 5) {
      return NextResponse.json(
        { success: false, error: "شرح تقلب را دقیق‌تر بنویسید (حداقل ۵ حرف)" },
        { status: 400 }
      );
    }

    // جلوگیری از گزارش تکراری از یک فروشگاه برای یک کد
    const existing = await db.networkFraudReport.findFirst({
      where: { nationalId, reporterTenantId: tenantId, status: "ACTIVE" },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "شما قبلاً برای این کد ملی گزارش فعال ثبت کرده‌اید" },
        { status: 409 }
      );
    }

    await db.networkFraudReport.create({
      data: {
        nationalId,
        customerName,
        reason,
        equipmentName: body?.equipmentName ? String(body.equipmentName).slice(0, 80) : null,
        amountToman: (() => {
          const amt = Number(body?.amountToman);
          return Number.isFinite(amt) && amt > 0 ? Math.max(0, Math.round(amt)) : null;
        })(),
        reporterTenantId: tenantId,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({
      success: true,
      message: "گزارش شما در شبکهٔ اعتماد ثبت شد — بقیهٔ فروشگاه‌های عضو هشدار را می‌بینند.",
    });
  } catch (error) {
    console.error("national-id report error:", error);
    return NextResponse.json({ success: false, error: "خطا در ثبت گزارش" }, { status: 500 });
  }
}

/* ---------------- GET — گزارش‌های من + استعلام‌های اخیر ---------------- */
async function list(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;
    const { tenantId } = auth.user;

    const url = new URL(req.url);
    const retractId = url.searchParams.get("retract");
    if (retractId) {
      const r = await db.networkFraudReport.updateMany({
        where: { id: retractId, reporterTenantId: tenantId },
        data: { status: "RETRACTED" },
      });
      return NextResponse.json({ success: true, retracted: r.count > 0 });
    }

    const [myReports, myScreenings] = await Promise.all([
      db.networkFraudReport.findMany({
        where: { reporterTenantId: tenantId },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          nationalId: true,
          customerName: true,
          reason: true,
          equipmentName: true,
          amountToman: true,
          status: true,
          createdAt: true,
        },
      }),
      db.screeningLog.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          id: true,
          nationalId: true,
          customerName: true,
          result: true,
          networkReports: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      myReports,
      myScreenings,
    });
  } catch (error) {
    console.error("national-id list error:", error);
    return NextResponse.json({ success: false, error: "خطا در دریافت داده‌ها" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const action = url.searchParams.get("action");
  if (action === "report") return report(req);
  return screen(req);
}

export async function GET(req: NextRequest) {
  return list(req);
}
