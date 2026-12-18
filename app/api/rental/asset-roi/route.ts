import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

const DAY_MS = 86_400_000;
const UTILIZATION_WINDOW_DAYS = 90;

interface RoiItem {
  equipmentId: string;
  code: string;
  name: string;
  category: string;
  status: string;
  purchasePrice: number;
  dailyRate: number;
  totalRevenue: number;
  rentalCount: number;
  daysRented90: number;
  utilization: number; // 0..1
  monthlyRevenueEstimate: number;
  roi: number | null; // درصد — null یعنی قیمت خرید ثبت نشده
  paybackRatio: number; // 0..100
  perf: "PROFITABLE" | "AVERAGE" | "LOW" | "UNKNOWN";
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** روزهای هم‌پوشانی بازهٔ [aStart,aEnd] با [bStart,bEnd] — شامل */
function overlapDays(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): number {
  const s = Math.max(aStart.getTime(), bStart.getTime());
  const e = Math.min(aEnd.getTime(), bEnd.getTime());
  if (e < s) return 0;
  return Math.round((e - s) / DAY_MS) + 1;
}

// GET /api/rental/asset-roi — تجمیع بهره‌وری سرمایه per تجهیز
export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx) {
      return NextResponse.json(
        { success: false, error: "احراز هویت الزامی است" },
        { status: 401 }
      );
    }
    const tenantId = ctx.tenantId;

    const now = new Date();
    const windowStart = startOfDay(new Date(now.getTime() - UTILIZATION_WINDOW_DAYS * DAY_MS));
    const windowEnd = startOfDay(now);

    const [equipmentList, reservations] = await Promise.all([
      db.equipment.findMany({
        where: { tenantId, deletedAt: null },
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          status: true,
          purchasePrice: true,
          dailyRate: true,
          totalRentals: true,
          totalRevenue: true,
        },
        orderBy: { createdAt: "asc" },
        // FIX(HUNTER-9): سقف ۵۰۰ با سقف پلن سازمانی (۱۰۰۰ تجهیز) ناسازگار بود —
        // تجهیزهای ۵۰۱ به بعد (جدیدترین‌ها) بی‌صدا از تحلیل ROI حذف می‌شدند.
        // هماهنگ با اصلاح HUNTER-4 در equipment/route.ts.
        take: 1000,
      }),
      db.reservation.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: { notIn: ["CANCELLED", "DRAFT"] },
        },
        select: {
          equipmentId: true,
          status: true,
          startDate: true,
          endDate: true,
          actualReturnDate: true,
          totalAmount: true,
        },
        // FIX(HUNTER-9): بدون orderBy، Prisma/SQLite قدیمی‌ترین ردیف‌ها را برمی‌گرداند؛
        // با بیش از ۵۰۰۰ رزرو، جدیدترین‌ها (دقیقاً همان‌هایی که پنجرهٔ ۹۰ روزهٔ
        // بهره‌وری به آن‌ها نیاز دارد) بی‌صدا حذف می‌شدند و utilization صفر می‌شد.
        orderBy: { createdAt: "desc" },
        take: 5000,
      }),
    ]);

    // تجمیع per تجهیز
    interface Agg {
      revenue: number;
      rentalCount: number;
      daysRented90: number;
    }
    const aggMap = new Map<string, Agg>();
    for (const r of reservations) {
      const agg = aggMap.get(r.equipmentId) ?? {
        revenue: 0,
        rentalCount: 0,
        daysRented90: 0,
      };
      agg.rentalCount += 1;
      // درآمد واقعی: رزروهای بازگشت‌شده (تسویه‌شده)
      if (r.status === "RETURNED") {
        agg.revenue += r.totalAmount;
      }
      // بهره‌وری: روزهای اجاره در پنجره ۹۰ روزه — فقط اجاره‌های واقعی
      if (["ACTIVE", "OVERDUE", "RETURNED"].includes(r.status)) {
        const rentEnd = r.actualReturnDate ?? r.endDate;
        agg.daysRented90 += overlapDays(
          startOfDay(r.startDate),
          startOfDay(rentEnd),
          windowStart,
          windowEnd
        );
      }
      aggMap.set(r.equipmentId, agg);
    }

    const items: RoiItem[] = equipmentList.map((eq) => {
      const agg = aggMap.get(eq.id) ?? {
        revenue: 0,
        rentalCount: 0,
        daysRented90: 0,
      };
      const utilization = Math.min(
        1,
        agg.daysRented90 / UTILIZATION_WINDOW_DAYS
      );
      const monthlyRevenueEstimate = Math.round(eq.dailyRate * 30 * utilization);
      const roi =
        eq.purchasePrice > 0 ? (agg.revenue / eq.purchasePrice) * 100 : null;
      const paybackRatio =
        eq.purchasePrice > 0
          ? Math.min(100, (agg.revenue / eq.purchasePrice) * 100)
          : 0;
      let perf: RoiItem["perf"] = "UNKNOWN";
      if (roi !== null) {
        if (roi >= 50) perf = "PROFITABLE";
        else if (roi < 15) perf = "LOW";
        else perf = "AVERAGE";
      }
      return {
        equipmentId: eq.id,
        code: eq.code,
        name: eq.name,
        category: eq.category,
        status: eq.status,
        purchasePrice: eq.purchasePrice,
        dailyRate: eq.dailyRate,
        totalRevenue: agg.revenue,
        rentalCount: agg.rentalCount,
        daysRented90: agg.daysRented90,
        utilization,
        monthlyRevenueEstimate,
        roi,
        paybackRatio,
        perf,
      };
    });

    const totalCapital = items.reduce((s, it) => s + it.purchasePrice, 0);
    const totalRevenue = items.reduce((s, it) => s + it.totalRevenue, 0);
    const avgUtilization =
      items.length > 0
        ? items.reduce((s, it) => s + it.utilization, 0) / items.length
        : 0;
    const lowPerformers = items.filter((it) => it.perf === "LOW").length;

    return NextResponse.json({
      success: true,
      data: {
        items,
        summary: {
          totalCapital,
          totalRevenue,
          avgUtilization,
          lowPerformers,
          equipmentCount: items.length,
          windowDays: UTILIZATION_WINDOW_DAYS,
        },
      },
    });
  } catch (error) {
    console.error("Rental asset-roi GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در محاسبه بهره‌وری سرمایه" },
      { status: 500 }
    );
  }
}
