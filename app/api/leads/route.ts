import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimitCheck, getClientIp } from "@/lib/rate-limit";
import { verifyToken } from "@/lib/platform-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
 * /api/leads — ثبت لید از صفحات عمومی (بدون لاگین)
 * ============================================================
 * رنتال v7 (جذب لید):
 *  POST عمومی: { name, phone, businessType?, message?, source, page? }
 *   • rate-limit ۵ درخواست/ساعت به‌ازای IP (ضد اسپم)
 *   • اعتبارسنجی موبایل ایران: 09xxxxxxxxx یا +989xxxxxxxxx
 *  GET سوپرادمین: آخرین ۲۰۰ لید + آمار وضعیت (برای صندوق لید پنل ادمین)
 * ============================================================ */

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** موبایل ایران → فرمت یکسان 09xxxxxxxxx */
function normalizeIranMobile(raw: string): string | null {
  const d = normalizeDigits(raw).replace(/[\s()\-.]/g, "");
  let m = d.match(/^(?:\+?98|0)?(9\d{9})$/);
  return m ? `0${m[1]}` : null;
}

const BUSINESS_TYPES = [
  "ژنراتور و برق",
  "ماشین‌آلات ساختمانی",
  "دوربین و فیلم‌برداری",
  "رویداد و غرفه",
  "تجهیزات پزشکی",
  "کمپ و گردشگری",
  "حمل‌ونقل",
  "سایر",
];
const SOURCES = ["landing", "exit-intent", "floating", "blog", "pricing", "contact"];

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = rateLimitCheck(`leads:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.ok) {
      return NextResponse.json(
        { success: false, error: "درخواست‌های بیش از حد — کمی بعد دوباره تلاش کنید" },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const name = String(body.name ?? "").trim().slice(0, 80);
    const phone = normalizeIranMobile(String(body.phone ?? ""));
    const businessType = BUSINESS_TYPES.includes(body.businessType)
      ? String(body.businessType)
      : null;
    const message = String(body.message ?? "").trim().slice(0, 1000) || null;
    const source = SOURCES.includes(body.source) ? String(body.source) : "landing";
    const page = String(body.page ?? "").slice(0, 200) || null;

    if (name.length < 2) {
      return NextResponse.json(
        { success: false, error: "لطفاً نام خود را وارد کنید" },
        { status: 400 }
      );
    }
    if (!phone) {
      return NextResponse.json(
        { success: false, error: "شمارهٔ موبایل معتبر وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)" },
        { status: 400 }
      );
    }

    const lead = await db.siteLead.create({
      data: {
        name,
        phone,
        businessType,
        message,
        source,
        page,
        userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? null,
      },
    });

    return NextResponse.json({
      success: true,
      id: lead.id,
      message: "درخواست شما ثبت شد — کارشناس ما تا ۲ ساعت کاری دیگر تماس می‌گیرد",
    });
  } catch (error) {
    console.error("Leads POST error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت درخواست — لطفاً تماس بگیرید: ۰۷۱-۳۲۶۲۲۴۹۳" },
      { status: 500 }
    );
  }
}


/* ---------------- PATCH — به‌روزرسانی وضعیت لید (سوپرادمین) ---------------- */
const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"];

export async function PATCH(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    }
    // FIX(BH-5/F9): اعتبارسنجی کامل سوپرادمین در برابر DB (نه فقط امضای توکن)
    const payload = verifyToken(authHeader.substring(7));
    if (payload?.type !== "superadmin") {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    }
    // FIX(4a/H8): توکن سوپرادمین فیلد id دارد نه sub — قبلاً payload.sub همیشه
    // undefined بود و findFirst با id="" → 403 «حساب مدیریت غیرفعال است».
    const adminId = (payload.id as string) || (payload.sub as string) || "";
    const admin = await db.superAdmin.findFirst({
      where: { id: adminId, isActive: true },
      select: { id: true },
    });
    if (!admin) {
      return NextResponse.json({ success: false, error: "حساب مدیریت غیرفعال است" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const id = String(body.id ?? "");
    const status = String(body.status ?? "");
    if (!id || !LEAD_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, error: "شناسه یا وضعیت نامعتبر است" },
        { status: 400 }
      );
    }

    const updated = await db.siteLead.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Leads PATCH error:", error);
    return NextResponse.json({ success: false, error: "خطا در به‌روزرسانی لید" }, { status: 500 });
  }
}

/* ---------------- DELETE — حذف لید (سوپرادمین؛ پاک‌سازی اسپم/تست) ----------------
 * ADMIN-UPGRADE(4b): حذف لیدهای اسپم/تستی از صندوق. فقط سوپرادمین فعال. */
export async function DELETE(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    }
    const payload = verifyToken(authHeader.substring(7));
    if (payload?.type !== "superadmin") {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    }
    const adminId = (payload.id as string) || (payload.sub as string) || "";
    const admin = await db.superAdmin.findFirst({
      where: { id: adminId, isActive: true },
      select: { id: true },
    });
    if (!admin) {
      return NextResponse.json({ success: false, error: "حساب مدیریت غیرفعال است" }, { status: 403 });
    }

    const id = new URL(req.url).searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json(
        { success: false, error: "شناسه لید الزامی است" },
        { status: 400 }
      );
    }

    const existing = await db.siteLead.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "لید یافت نشد" },
        { status: 404 }
      );
    }

    await db.siteLead.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("Leads DELETE error:", error);
    return NextResponse.json({ success: false, error: "خطا در حذف لید" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    // فقط سوپرادمین
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    }
    const payload = verifyToken(authHeader.substring(7));
    if (payload?.type !== "superadmin") {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    }
    // FIX(4a/H8): همان باگ payload.sub — فیلد صحیح id است
    const adminId = (payload.id as string) || (payload.sub as string) || "";
    const admin = await db.superAdmin.findFirst({
      where: { id: adminId, isActive: true },
      select: { id: true },
    });
    if (!admin) {
      return NextResponse.json({ success: false, error: "حساب مدیریت غیرفعال است" }, { status: 403 });
    }

    const leads = await db.siteLead.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    const counts = await db.siteLead.groupBy({ by: ["status"], _count: true });
    const byStatus: Record<string, number> = Object.fromEntries(
      counts.map((c: any) => [c.status, c._count])
    );
    // FIX(4a/H8): total قبلاً فقط تعداد ۲۰۰ ردیفِ اخیر بود — کل لیدهای DB ملاک است
    const total = Object.values(byStatus).reduce((a: number, b: number) => a + b, 0);

    return NextResponse.json({
      success: true,
      leads,
      stats: {
        total,
        byStatus,
      },
    });
  } catch (error) {
    console.error("Leads GET error:", error);
    return NextResponse.json({ success: false, error: "خطا در دریافت لیدها" }, { status: 500 });
  }
}

// 9-FIX: nudge recompile after prisma client regen
