import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/* ============================================================
 * /api/reviews — نظرات عمومی سایت (v53)
 * ============================================================
 *  GET  → نظرات تأییدشده (status=APPROVED) مرتب‌شده؛ برای سئو، لندینگ
 *         نظرات را server-side از db می‌خواند — این مسیر برای کلاینت است.
 *  POST → ثبت نظر جدید توسط بازدیدکننده → status=PENDING → بعد از تأیید
 *         ادمین در پنل مدیریت، در سایت نمایش داده می‌شود.
 *
 * امنیت:
 *  • اعتبارسنجی دستی (نام ۲..۶۰، متن ۱۰..۶۰۰، امتیاز ۱..۵)
 *  • rate-limit سبک در حافظه: ۳ ارسال / ۱۰ دقیقه / IP
 *  • sanitize: فقط متن ساده ذخیره می‌شود (React هنگام رندر escape می‌کند)
 * ============================================================ */

const MEM = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = MEM.get(ip);
  if (!entry || entry.resetAt < now) {
    MEM.set(ip, { count: 1, resetAt: now + 10 * 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 3;
}

// پاک‌سازی دوره‌ای حافظه (جلوگیری از نشت)
if (typeof globalThis !== "undefined") {
  const g = globalThis as { __reviewsRateCleanup?: NodeJS.Timeout };
  if (!g.__reviewsRateCleanup) {
    g.__reviewsRateCleanup = setInterval(() => {
      const now = Date.now();
      for (const [k, v] of MEM) {
        if (v.resetAt < now) MEM.delete(k);
      }
    }, 15 * 60_000);
    g.__reviewsRateCleanup.unref?.();
  }
}

export async function GET(req: NextRequest) {
  try {
    const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 30) || 30, 50);
    const reviews = await db.siteReview.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: limit,
      select: {
        id: true,
        name: true,
        role: true,
        org: true,
        content: true,
        rating: true,
        featured: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ success: true, reviews });
  } catch (e) {
    console.error("reviews GET error:", e);
    return NextResponse.json({ success: false, error: "خطا در دریافت نظرات" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      name?: unknown;
      role?: unknown;
      org?: unknown;
      content?: unknown;
      rating?: unknown;
    };

    const name = String(body.name ?? "").trim().slice(0, 60);
    const role = String(body.role ?? "").trim().slice(0, 80) || null;
    const org = String(body.org ?? "").trim().slice(0, 80) || null;
    const content = String(body.content ?? "").trim().slice(0, 600);
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));

    if (name.length < 2) {
      return NextResponse.json({ success: false, error: "نام را وارد کنید (حداقل ۲ حرف)." }, { status: 400 });
    }
    if (content.length < 10) {
      return NextResponse.json({ success: false, error: "متن نظر کوتاه است (حداقل ۱۰ حرف)." }, { status: 400 });
    }

    // HUNT-1/P3-fix: rate-limit بعد از اعتبارسنجی — قبلاً ارسال‌های نامعتبر هم
    // شمرده می‌شدند و ۳ خطای ساده کاربر را ۱۰ دقیقه قفل می‌کرد.
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    if (rateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: "برای ثبت نظر بعدی، چند دقیقه صبر کنید." },
        { status: 429 }
      );
    }

    await db.siteReview.create({
      data: {
        name,
        role,
        org,
        content,
        rating,
        status: "PENDING",
        source: "landing",
        userAgent: req.headers.get("user-agent")?.slice(0, 250) ?? null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "نظر شما ثبت شد و بعد از بررسی تیم ما در سایت نمایش داده می‌شود. ممنون!",
    });
  } catch (e) {
    console.error("reviews POST error:", e);
    return NextResponse.json({ success: false, error: "خطا در ثبت نظر — دوباره تلاش کنید." }, { status: 500 });
  }
}
