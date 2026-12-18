import { NextRequest, NextResponse } from "next/server";
import { readFile, readdir, stat, writeFile } from "fs/promises";
import { createReadStream } from "fs";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import crypto from "crypto";
import path from "path";
import { verifyToken } from "@/lib/platform-auth";

/* ============================================================
 * /api/download-source — سرو فایل سورس با:
 *  • Range requests (دانلود تکه‌تکه ۲MB — بدون بافر کل فایل در RAM)
 *  • ?meta=1 → { size, sha256, fileName, expired } برای صحت‌سنجی کلاینت
 *  • سیستم انقضا: مارکر download/.source-expired یا env SOURCE_DOWNLOAD_EXPIRED=1
 *  • انقضا/احیاء: POST /api/download-source/expire (سوپرادمین یا کلید)
 * FIX(v47): الگوی نام فایل به rentalos-v*-complete-source.zip به‌روز شد
 * (قبلاً hooshhesab-v* قدیمی بود → با فایل‌های rentalos-v46 موجوده 404
 * می‌داد؛ علت ارور «میزنم دانلود ارور میده»).
 * ============================================================ */

const DL_DIR = () => path.join(process.cwd(), "download");
const EXPIRED_MARKER = () => path.join(DL_DIR(), ".source-expired");
const SHA_CACHE = () => path.join(DL_DIR(), ".source-sha256");

/** کلید انقضا/دانلود بدون پنل — منبع واحد lib/source-download.ts (v53)
 * FIX(HUNT-4/P1): کلید هاردکد قبلی (Ofogh-Owner-1404) داخل zip توزیعی هم بود.
 * FIX(v53-reconcile): env مقدم است؛ در غیر-production (پیش‌نمایش خصوصی مالک)
 * کلید تصادفی مخصوص همین نصب از فایل .source-dev-key خوانده می‌شود تا
 * دانلود/انقضای مالک «یک‌کلیک» بماند و بدون env هم کار کند (پلتفرم گاهی
 * .env را ریست می‌کند). production بدون env = fail-closed. */
function expireKey(): string | null {
  return process.env.SOURCE_EXPIRE_KEY || process.env.SOURCE_DOWNLOAD_KEY || null;
}

async function expireKeyAsync(): Promise<string | null> {
  const { effectiveOwnerKey } = await import("@/lib/source-download");
  return effectiveOwnerKey();
}

async function fileExists(p: string): Promise<boolean> {
  try {
    const st = await stat(p);
    return st.isFile();
  } catch {
    return false;
  }
}

async function resolveSourceZip(): Promise<{ file: string; versionLabel: string } | null> {
  const dir = DL_DIR();
  let dirOk = false;
  try {
    const st = await stat(dir);
    dirOk = st.isDirectory();
  } catch {
    dirOk = false;
  }
  if (!dirOk) return null;

  // ۱) فایل نهایی صریح (برند جدید سپس قدیم)
  for (const finalName of ["rentalos-source-final.zip", "hoshhesab-source-final.zip"]) {
    const p = path.join(dir, finalName);
    if (await fileExists(p)) return { file: p, versionLabel: finalName };
  }

  // ۲) جدیدترین نسخهٔ شماره‌دار — الگوی جدید rentalos-v* سپس قدیمی hooshhesab-v*
  const names = await readdir(dir).catch(() => [] as string[]);
  const patterns: Array<{ re: RegExp; brand: "new" | "old" }> = [
    { re: /^rentalos-v(\d+)-complete-source\.zip$/, brand: "new" },
    { re: /^hooshhesab-v(\d+)-complete-source\.zip$/, brand: "old" },
  ];
  let best: { file: string; label: string; v: number; brandScore: number } | null = null;
  for (const n of names) {
    for (const p of patterns) {
      const m = n.match(p.re);
      if (m) {
        const v = Number(m[1] ?? 0);
        const brandScore = p.brand === "new" ? 1000 : 0;
        if (!best || brandScore + v > best.brandScore + best.v) {
          best = { file: path.join(dir, n), label: n, v, brandScore };
        }
      }
    }
  }
  return best ? { file: best.file, versionLabel: best.label } : null;
}

async function isExpired(): Promise<boolean> {
  if (process.env.SOURCE_DOWNLOAD_EXPIRED === "1") return true;
  try {
    await readFile(EXPIRED_MARKER());
    return true;
  } catch {
    return false;
  }
}

/** SHA-256 فایل — یک‌بار محاسبه و کش می‌شود (download/.source-sha256) */
async function sourceSha256(file: string): Promise<string> {
  try {
    // FIX(P0-v49): کش قبلی فقط رشتهٔ hash بود و به فایل وابسته نبود — بعد از
    // هر zip جدید، کلاینت SHA قدیمی می‌گرفت و «چک‌سام مطابقت نداشت» می‌دید
    // (همان ارور تکراری مالک). حالا کش با file+size+mtime اعتبارسنجی می‌شود.
    const st = await stat(file);
    const cached = JSON.parse((await readFile(SHA_CACHE(), "utf8")).trim()) as {
      file?: string;
      size?: number;
      mtimeMs?: number;
      sha256?: string;
    };
    if (
      cached?.file === path.basename(file) &&
      cached?.size === st.size &&
      Number(cached?.mtimeMs) === Math.floor(st.mtimeMs) &&
      /^[a-f0-9]{64}$/.test(cached?.sha256 || "")
    ) {
      return cached.sha256 as string;
    }
  } catch {
    /* کش نیست یا فرمت قدیمی — دوباره محاسبه می‌شود */
  }
  const hash = crypto.createHash("sha256");
  await pipeline(createReadStream(file), hash);
  const hex = hash.digest("hex");
  try {
    const st2 = await stat(file);
    await writeFile(
      SHA_CACHE(),
      JSON.stringify({
        file: path.basename(file),
        size: st2.size,
        mtimeMs: Math.floor(st2.mtimeMs),
        sha256: hex,
      }),
      "utf8"
    );
  } catch {
    /* کش اختیاری است */
  }
  return hex;
}

/** احراز دسترسی: فقط سوپرادمین یا کلید ?key= مالک
 * HUNT-1/P1-fix: قبلاً payload.type === "user" هم قبول می‌شد — یعنی هر کاربر
 * تریال آنی می‌توانست کل سورس ۲۶MB را دانلود کند. حالا فقط سوپرادمین/کلید. */
async function isAuthorized(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const payload = verifyToken(authHeader.substring(7));
    if (payload?.type === "superadmin") return true;
  }
  const key = req.nextUrl.searchParams.get("key");
  // FIX(v53): کلید مؤثر (env یا dev-key این نصب) — بدون هیچ‌کدام = fail-closed
  const expected = await expireKeyAsync();
  return Boolean(expected && key && key === expected);
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* ---------------- GET: متادیتا یا خود فایل (با Range) ---------------- */
export async function GET(req: NextRequest) {
  try {
    // HUNT-1/P3-fix: محافظت production قبل از متادیتا — قبلاً meta قبل از
    // kill-switch اجرا می‌شد و صفحه در production دکمهٔ دانلودِ هرگز-کار-نکرنده
    // نشان می‌داد (و بعد ۲۰ بار retry بی‌فایده).
    if (process.env.NODE_ENV === "production" && process.env.ENABLE_SOURCE_DOWNLOAD !== "1") {
      return NextResponse.json({ available: false, error: "این قابلیت در محیط production غیرفعال است" }, { status: 404 });
    }

    const resolved = await resolveSourceZip();

    // متادیتا — عمومی (برای نمایش وضعیت انقضا/حجم در صفحهٔ دانلود)
    if (req.nextUrl.searchParams.get("meta") === "1") {
      if (!resolved) {
        return NextResponse.json({ available: false, expired: false, error: "بستهٔ سورس یافت نشد" }, { status: 404 });
      }
      const st = await stat(resolved.file);
      const sha256 = await sourceSha256(resolved.file);
      // FIX(BUGHUNT-P1): devKey از پاسخ عمومی meta حذف شد — پیش‌نمایش عمومی
      // است و هر بازدیدکننده‌ای می‌توانست کلید را بخواند و سورس کامل را
      // دانلود کند (حفاظت auth/expiry دور زده می‌شد). کلید فقط از طریق
      // لینک مالک (?key=…) یا سوپرادمین توزیع می‌شود؛ در production هم
      // همیشه fail-closed به env + سوپرادمین است.
      return NextResponse.json({
        available: true,
        expired: await isExpired(),
        fileName: resolved.versionLabel,
        size: st.size,
        sha256,
        chunkSize: 2 * 1024 * 1024, // ۲MB
        ...(process.env.NODE_ENV !== "production" ? { devMode: true } : {}),
      });
    }

    if (await isExpired()) {
      return NextResponse.json(
        { success: false, error: "دانلود سورس منقضی شده است", expired: true },
        { status: 410 }
      );
    }

    if (!(await isAuthorized(req))) {
      return NextResponse.json({ success: false, error: "دسترسی مجاز نیست — با کلید یا حساب کاربری وارد شوید" }, { status: 403 });
    }

    if (!resolved) {
      return NextResponse.json({ error: "فایل ZIP یافت نشد. لطفاً دوباره تلاش کنید." }, { status: 404 });
    }

    const st = await stat(resolved.file);
    const total = st.size;

    // تکهٔ دستی partNN — برای دانلودرهای خارجی (IDM) و اسمبل دستی
    // ?part=3 → بایت‌های [3*2MB, 4*2MB) با نام فایل part04
    const partParam = req.nextUrl.searchParams.get("part");
    if (partParam !== null) {
      const part = Number(partParam);
      const chunk = 2 * 1024 * 1024;
      const partCount = Math.ceil(total / chunk);
      if (!Number.isInteger(part) || part < 0 || part >= partCount) {
        return NextResponse.json(
          { success: false, error: `شمارهٔ تکه باید بین ۰ تا ${partCount - 1} باشد` },
          { status: 400 }
        );
      }
      const start = part * chunk;
      const end = Math.min(start + chunk, total) - 1;
      const stream = createReadStream(resolved.file, { start, end });
      return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="part${String(part + 1).padStart(2, "0")}"`,
          "Content-Length": String(end - start + 1),
          "Cache-Control": "no-store",
        },
      });
    }

    // پشتیبانی Range — دانلود تکه‌ای ۲MB بدون بار RAM
    const range = req.headers.get("range");
    if (range) {
      const m = range.match(/bytes=(\d*)-(\d*)/);
      if (m) {
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (Number.isNaN(start) || start > end || start >= total) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${total}` },
          });
        }
        const stream = createReadStream(resolved.file, { start, end });
        return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
          status: 206,
          headers: {
            "Content-Type": "application/zip",
            "Content-Length": String(end - start + 1),
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Cache-Control": "no-store",
          },
        });
      }
    }

    // پاسخ کامل — استریم (بدون readFile کل فایل)
    const stream = createReadStream(resolved.file);
    return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${resolved.versionLabel}"`,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json({ error: "خطا در دانلود فایل" }, { status: 500 });
  }
}

/* ---------------- POST — مستندات ----------------
 * برای انقضا از POST /api/download-source/expire استفاده کنید.
 */
export async function POST() {
  return NextResponse.json(
    { success: false, error: "برای انقضا از POST /api/download-source/expire استفاده کنید" },
    { status: 405 }
  );
}
