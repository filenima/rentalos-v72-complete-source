import { NextRequest, NextResponse } from "next/server";
import { writeFile, unlink } from "fs/promises";
import path from "path";
import { verifyToken } from "@/lib/platform-auth";

/* ============================================================
 * POST /api/download-source/expire — انقضای دانلود سورس
 * ============================================================
 * خواستهٔ مالک: «بعد از دانلود، بتوانم منقضی‌اش کنم تا وقتی روی سرور
 * است هیچ‌کس نتواند سورس را دانلود کند — بدون نیاز به ورود به پنل ادمین.»
 *
 * احراز: توکن سوپرادمین (از پنل) **یا** کلید ?key=SOURCE_EXPIRE_KEY
 * (قابل اجرا از هر جا — حتی بدون لاگین، با بوکمارک).
 *
 *  - POST /api/download-source/expire           → انقضا (ساخت مارکر)
 *  - POST /api/download-source/expire?undo=1    → ابطال انقضا (احیاء)
 *  - انقضای دائمی‌تر: env SOURCE_DOWNLOAD_EXPIRED=1 در .env سرور
 * ============================================================ */

const DL_DIR = () => path.join(process.cwd(), "download");
const EXPIRED_MARKER = () => path.join(DL_DIR(), ".source-expired");

// HUNT-1/P1-fix + FIX(HUNT-4/P1) + FIX(v53-reconcile): کلید از منبع واحد
// lib/source-download.ts — env مقدم؛ در dev/پیش‌نمایش، کلید تصادفی همین
// نصب (.source-dev-key) تا دکمهٔ «منقضی کنید» مالک بدون env هم کار کند.
// مقدار هاردکد قبلی (Ofogh-Owner-1404) حذف شد چون داخل سورسِ دانلودی بود.
async function effectiveKey(): Promise<string | null> {
  const { effectiveOwnerKey } = await import("@/lib/source-download");
  return effectiveOwnerKey();
}

async function isAuthorized(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const payload = verifyToken(authHeader.substring(7));
    if (payload?.type === "superadmin") return true;
  }
  const key = req.nextUrl.searchParams.get("key");
  const expected = await effectiveKey();
  return Boolean(expected && key && key === expected);
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    if (!(await isAuthorized(req))) {
      return NextResponse.json(
        { success: false, error: "کلید یا دسترسی معتبر لازم است" },
        { status: 403 }
      );
    }

    const undo = req.nextUrl.searchParams.get("undo") === "1";

    if (undo) {
      await unlink(EXPIRED_MARKER()).catch(() => {});
      // HUNT-1/P3-fix: پیام صادقانه — اگر env هنوز فعال باشد، دانلود برنمی‌گردد
      const envBlocked = process.env.SOURCE_DOWNLOAD_EXPIRED === "1";
      return NextResponse.json({
        success: true,
        undone: !envBlocked,
        message: envBlocked
          ? "مارکر انقضا حذف شد اما SOURCE_DOWNLOAD_EXPIRED=1 هنوز در env فعال است — آن را هم حذف کنید"
          : "انقضا لغو شد — دانلود سورس دوباره فعال است",
      });
    }

    await writeFile(EXPIRED_MARKER(), new Date().toISOString(), "utf8");
    return NextResponse.json({
      success: true,
      expired: true,
      message:
        "دانلود سورس منقضی شد — از این پس هیچ درخواستی به فایل سورس پاسخ داده نمی‌شود. (برای ابطال: ?undo=1)",
    });
  } catch (error) {
    console.error("Expire error:", error);
    return NextResponse.json({ success: false, error: "خطا در ثبت انقضا" }, { status: 500 });
  }
}
