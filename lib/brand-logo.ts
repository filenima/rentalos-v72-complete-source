import { readFile } from "fs/promises";
import path from "path";
import { getBrandingSettings } from "@/lib/system-settings";

// ============================================================
// lib/brand-logo.ts — منبع واحد «لوگوی آپلودشدهٔ برند» برای سئو (Task 5)
// ============================================================
// مسئلهٔ مالک: «لوگویی که از پنل آپلود می‌کنم باید کنار سایت در نتایج
// جستجوی گوگل دیده شود.»
//
// لوگوی برند (branding_logo_url در SystemSettings → سوپرادمین آپلود می‌کند،
// فایل در public/uploads/logo-platform-*.{png|jpg|webp|gif} ذخیره می‌شود)
// تا الان فقط در هدر/فوتر سمت کاربر (BrandMark) استفاده می‌شد — برای
// موتور جستجو هیچ سیگنالی از آن وجود نداشت:
//   ✗ فاوآیکون (link rel=icon) → SVG ایستای نشان پیش‌فرض
//   ✗ manifest icons → PNG ایستا
//   ✗ Organization.logo در JSON-LD → /logo.svg ایستا
//   ✗ robots.txt کل /uploads/ را بلاک می‌کرد
//
// این ماژول خواندن امن فایل لوگو + ساخت Response تصویری را یکجا فراهم
// می‌کند تا app/icon.tsx (فاوآیکون داینامیک /icon) و app/apple-icon.tsx
// (apple-touch-icon داینامیک /apple-icon) از همان منبع سرو کنند.
// ============================================================

/** MIME مجاز — همان لیست سفیدِ endpoint آپلود لوگو (SVG ممنوع: XSS) */
const RASTER_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

export interface BrandLogoFile {
  /** بایت‌های خام فایل تصویر */
  buffer: Buffer;
  /** MIME واقعی بر اساس پسوند فایل */
  mime: string;
  /** مسیر عمومی نسبی — مثل /uploads/logo-platform-abc123.png */
  publicPath: string;
}

/**
 * خواندن امن فایل لوگوی برند آپلودشده از public/uploads/.
 *
 * محافظت‌ها (هم‌ارز app/uploads/[name]/route.ts):
 *  - فقط مسیرهای نسبیِ /uploads/ با پسوند رستر مجاز
 *  - رد path traversal (.. / \ و null-byte)
 *  - مسیر حل‌شده باید داخل public/uploads بماند
 *
 * @returns null اگر لوگویی تنظیم/یافت نشد یا خطا خورد (fallback به نشان پیش‌فرض)
 */
export async function readBrandLogoFile(): Promise<BrandLogoFile | null> {
  try {
    const { logoUrl } = await getBrandingSettings();
    if (!logoUrl) return null;
    if (!logoUrl.startsWith("/uploads/")) return null;

    const name = decodeURIComponent(logoUrl.slice("/uploads/".length)).trim();
    if (
      !name ||
      name.includes("/") ||
      name.includes("\\") ||
      name.includes("..") ||
      name.includes("\0") ||
      name !== name.trim()
    ) {
      return null;
    }

    const ext = name.split(".").pop()?.toLowerCase() || "";
    const mime = RASTER_MIME[ext];
    if (!mime) return null;

    const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
    const filePath = path.resolve(uploadsRoot, name);
    if (!filePath.startsWith(uploadsRoot + path.sep)) return null;

    const buffer = await readFile(filePath);
    if (buffer.length === 0) return null;

    return { buffer, mime, publicPath: `/uploads/${name}` };
  } catch {
    return null;
  }
}

/**
 * Response تصویری از لوگوی آپلودشده — برای مسیرهای فاوآیکون داینامیک
 * (app/icon.tsx و app/apple-icon.tsx).
 *
 * کش کوتاه (پیش‌فرض ۵ دقیقه = TTL کش برندینگ) تا پس از آپلود لوگوی جدید
 * توسط سوپرادمین، همهٔ کلاینت‌ها و خزندهٔ گوگل در چند دقیقه نسخهٔ تازه
 * را بگیرند. خروجی null یعنی «لوگو نیست → fallback نشان پیش‌فرض».
 */
export async function brandLogoImageResponse(maxAgeSeconds = 300): Promise<Response | null> {
  const logo = await readBrandLogoFile();
  if (!logo) return null;

  // کپی مستقل از بافر (جداسازی از Buffer pooling نود) — BodyInit امن
  const body = new Uint8Array(logo.buffer);

  return new Response(body, {
    headers: {
      "Content-Type": logo.mime,
      "Cache-Control": `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 2}`,
    },
  });
}
