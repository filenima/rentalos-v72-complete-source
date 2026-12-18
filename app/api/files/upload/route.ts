import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireUser } from "@/lib/user-auth";
import { verifyToken } from "@/lib/platform-auth";
import { convertToAvif } from "@/lib/avif-convert";
import { rateLimitCheck } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * POST /api/files/upload — آپلود تصویر عمومی (مدیریت فایل‌ها)
 * ==========================================================================
 * FIX(باگ آپلود تصاویر): کامپوننت‌های FileManagerDialog و ImageUpload به
 * این مسیر POST می‌زنند اما مسیر هرگز وجود نداشت → همهٔ آپلود‌های تصویر
 * کالا/محصول 404 می‌شدند و تصاویر «شکسته» دیده می‌شدند.
 *
 * AVIF خودکار (رنتال v7): هر jpg/jpeg/png/webp در لحظهٔ آپلود به AVIF
 * تبدیل می‌شود (~۵۰٪ کوچکتر از JPEG با کیفیت یکسان). gif (انیمیشن) و svg
 * بدون تغییر ذخیره می‌شوند. اگر sharp شکست خورد، فایل اصلی ذخیره می‌شود
 * (آپلود هرگز به‌خاطر تبدیل شکست نمی‌خورد).
 *
 * سازوکار (هم‌سبک files/list):
 *  - احراز هویت Bearer (requireUser)
 *  - فقط تصویر: jpg/jpeg/png/webp/gif/svg (+ bmp/tiff برای درون‌ریزی)
 *  - سقف حجم: ۱۰MB (قبل از تبدیل)
 *  - نام فایل: u-<userId>-<ts>-<rand>.<ext> — files/list فقط فایل‌های
 *    متعلق به همان tenant/user را لیست می‌کند؛ این الگو سازگار است.
 *  - پاسخ دقیقاً همان شکل مورد انتظار FileManagerDialog/ImageUpload:
 *      { success: true, data: { name, url, size, type, uploadedAt } }
 */

// FIX(BH-5/F1): SVG حذف شد — فیلتر regex قابل‌بypass است (<svg/onload=…>) و فایل
// same-origin سرو می‌شود = XSS ذخیره‌شده. رسترها به AVIF تبدیل می‌شوند؛ SVG لازم نیست.
// FIX(BH-7/F6): avif اضافه شد — بازآپلود فایل‌های AVIF سیستم نباید 415 بدهد.
const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif", "bmp", "tiff"]);
const MAX_SIZE = 10 * 1024 * 1024; // ۱۰ مگابایت (قبل از تبدیل AVIF)

/** پسوندهایی که به AVIF تبدیل می‌شوند */
const CONVERTIBLE_EXT = new Set(["jpg", "jpeg", "png", "webp", "bmp", "tiff"]);

const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  tiff: "image/tiff",
  avif: "image/avif",
};

export async function POST(req: NextRequest) {
  try {
    // HUNT-2/P1-fix: آپلود تصویر پنل ادمین (بنر تبلیغ/CMS/کاور بلاگ) همیشه ۴۰۱
    // می‌خورد چون این مسیر فقط token «user» را می‌پذیرفت. حالا سوپرادمین هم
    // مجاز است (userId از payload.id، برچسب superadmin). کاربر عادی مثل قبل.
    // FIX(T13): `let userId: string` + انتساب شرطی = TS2454 «استفاده پیش از
    // انتساب» — در عمل undefined می‌ماند و requireUser مسیر را پر می‌کند؛
    // فقط تایپ را صریح |undefined می‌کنیم (رفتار تغییر نمی‌کند).
    let userId: string | undefined;
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const payload = verifyToken(authHeader.substring(7));
      if (payload?.type === "superadmin" && (payload.id || payload.sub)) {
        userId = String(payload.id || payload.sub);
      }
    }
    if (!userId) {
      const auth = await requireUser(req);
      if ("error" in auth) return auth.error;
      userId = auth.user.userId;
    }

    // FIX(BH-5/F7): بدون این، هر کاربر می‌توانست بی‌نهایت ۱۰MB بنویسد (disk-fill DoS)
    const rl = rateLimitCheck(`files-upload:${userId}`, 30, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { success: false, error: "آپلودهای بیش از حد — کمی صبر کنید" },
        { status: 429 }
      );
    }

    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "فایلی ارسال نشده است" },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: "حداکثر حجم مجاز ۱۰ مگابایت است" },
        { status: 413 }
      );
    }

    const ext = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (ext === "heic" || ext === "heif" || ext === "hevc") {
      // FIX(v62 — «عکس اپل میکنی خطا میده»): مرورگرهای قدیمی/قدرتمند ممکن است
      // تبدیل سمت کلاینت را انجام ندهند — پیام روشن و راهنما به‌جای 415 خام
      return NextResponse.json(
        {
          success: false,
          error:
            "عکس آیفون (HEIC) پشتیبانی نمی‌شود — صفحه را با کروم/سافاری به‌روز باز کنید یا عکس را قبل از ارسال به JPG تبدیل کنید (در آیفون: تنظیمات ← دوربین ← فرمت ← «متناسب‌تر»)",
        },
        { status: 415 }
      );
    }
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { success: false, error: "فقط فایل‌های تصویری (jpg, png, webp, gif, avif, bmp, tiff) مجاز هستند" },
        { status: 415 }
      );
    }

    // FIX(P0-v49): «buf» هرگز تعریف نشده بود و هر آپلود 500 می‌شد —
    // محتوای فایل قبل از تبدیل AVIF خوانده می‌شود.
    const buf = Buffer.from(await file.arrayBuffer());

    // تبدیل خودکار به AVIF (به‌جز gif/svg) — fallback امن به فایل اصلی
    const { buf: outBuf, ext: outExt, converted } = await convertToAvif(buf, ext);

    // FIX(BH-7/F4): slice(0,24) شناسهٔ ۲۵-حرفی cuid را می‌برید و files/list
  // (که با includes(userId) تطبیق می‌دهد) هیچ‌وقت مالک را پیدا نمی‌کرد.
  const safeUser = String(userId).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 32) || "u";
    const rand = crypto.randomBytes(5).toString("hex");
    const fileName = `u-${safeUser}-${Date.now()}-${rand}.${outExt}`;

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const resolved = path.resolve(uploadDir, fileName);
    if (!resolved.startsWith(path.resolve(uploadDir) + path.sep)) {
      return NextResponse.json({ success: false, error: "مسیر نامعتبر" }, { status: 400 });
    }
    await writeFile(resolved, outBuf);

    return NextResponse.json({
      success: true,
      data: {
        name: fileName,
        url: `/uploads/${fileName}`,
        size: outBuf.length,
        type: EXT_MIME[outExt] || file.type || "application/octet-stream",
        uploadedAt: new Date().toISOString(),
        ...(converted ? { convertedTo: "avif", originalSize: buf.length } : {}),
      },
    });
  } catch (error) {
    console.error("Upload file error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در آپلود فایل" },
      { status: 500 }
    );
  }
}
