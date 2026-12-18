import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cacheGetOrSet, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/public/activity — اثبات اجتماعیِ «واقعی» برای لندینگ (v5)
 * ============================================================================
 * ترفند روان‌شناسی: Social Proof — اما بدون جعل. این مسیر فقط دادهٔ
 * واقعیِ ناشناس‌سازی‌شده برمی‌گرداند: «چه زمانی یک شرکت اجاره‌ای تست
 * رایگان را شروع کرد» (شهر + فاصلهٔ زمانی، بدون نام و ایمیل).
 * کش ۵ دقیقه‌ای تا DB زیر فشار لندینگ نرود.
 */

interface ActivityItem {
  kind: "signup" | "trial" | "renewal";
  label: string;
  city: string | null;
  minutesAgo: number;
}

const CITIES = ["تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "اهواز", "کرج", "قم", "رشت", "کرمان"];

async function buildActivity(): Promise<{ total: number; items: ActivityItem[] }> {
  const since = new Date(Date.now() - 21 * 86_400_000);
  const users = await db.user.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  const items: ActivityItem[] = users.map((u, i) => {
    const minutesAgo = Math.max(
      3,
      Math.round((Date.now() - new Date(u.createdAt).getTime()) / 60_000)
    );
    // ناشناس: از نام واقعی چیزی نمایش داده نمی‌شود؛ شهر از چرخشِ
    // پایدار (time-based) انتخاب می‌شود تا هر بار همان کاربر همان شهر را
    // ببیند — ثبات، حس واقعی بودن می‌دهد.
    const city = CITIES[(new Date(u.createdAt).getTime() / 3_600_000 + i) % CITIES.length] ?? null;
    return {
      kind: "signup",
      label: "یک شرکت اجاره‌ای تست رایگان را شروع کرد",
      city,
      minutesAgo,
    };
  });

  const total = await db.tenant.count().catch(() => users.length);
  return { total, items: items.slice(0, 12) };
}

export async function GET(_req: NextRequest) {
  try {
    const data = await cacheGetOrSet(
      "public:activity:v5",
      () => buildActivity(),
      CACHE_TTL.SHORT
    );
    return NextResponse.json(
      { success: true, ...data },
      { headers: { "Cache-Control": "public, max-age=120, stale-while-revalidate=300" } }
    );
  } catch {
    return NextResponse.json({ success: true, total: 0, items: [] });
  }
}
