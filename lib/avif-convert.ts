import sharp from "sharp";

/**
 * ============ avif-convert.ts ============
 * تبدیل خودکار تصاویر آپلودی به AVIF (رنتال v7).
 *
 * چرا AVIF؟ ~۵۰٪ کوچک‌تر از JPEG با کیفیت بصری یکسان؛ پشتیبانی همهٔ
 * مرورگرهای مدرن (Chrome 85+، Firefox 93+، Safari 16.4+). برای بازار ایران
 * که پهنای باند و سرعت موبایل حیاتی است، تفاوت LCP واقعی می‌سازد.
 *
 * قواعد:
 *  • gif (انیمیشن) و svg هرگز تبدیل نمی‌شوند.
 *  • تصاویر بزرگ‌تر از ۲۵۶۰px به عرض ۲۵۶۰ کوچک می‌شوند.
 *  • quality ۶۲ = تعادل کیفیت/حجم برای عکس کالا و لوگو.
 *  • اگر خروجی بزرگ‌تر/صفر شد یا sharp خطا داد → همان بافر اصلی
 *    برمی‌گردد (آپلود هرگز به‌خاطر تبدیل شکست نمی‌خورد).
 */

export interface AvifResult {
  buf: Buffer;
  ext: string;
  converted: boolean;
  originalSize: number;
}

const CONVERTIBLE = new Set(["jpg", "jpeg", "png", "webp", "bmp", "tiff"]);

export function isAvifConvertible(ext: string): boolean {
  return CONVERTIBLE.has(ext);
}

export async function convertToAvif(
  buf: Buffer,
  ext: string,
  opts?: { quality?: number; maxWidth?: number }
): Promise<AvifResult> {
  const originalSize = buf.length;
  if (!CONVERTIBLE.has(ext)) {
    return { buf, ext, converted: false, originalSize };
  }
  try {
    // FIX(BH-5/F6 + BH-7/F8): سقف پیکسل + failOn truncated — ضد decompression-bomb
    const meta = await sharp(buf, { failOn: "truncated", limitInputPixels: 40_000_000 }).metadata();
    if ((meta.width ?? 0) * (meta.height ?? 0) > 40_000_000) {
      return { buf, ext, converted: false, originalSize };
    }
    let pipeline = sharp(buf, { failOn: "truncated", limitInputPixels: 40_000_000 }).rotate(); // اعمال جهت EXIF
    const maxWidth = opts?.maxWidth ?? 2560;
    if ((meta.width ?? 0) > maxWidth) {
      pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
    }
    const avifBuf = await pipeline
      .avif({
        quality: opts?.quality ?? 62,
        effort: 4,
        chromaSubsampling: "4:2:0",
      })
      .toBuffer();
    if (avifBuf.length === 0 || avifBuf.length > buf.length) {
      return { buf, ext, converted: false, originalSize };
    }
    return { buf: avifBuf, ext: "avif", converted: true, originalSize };
  } catch (err) {
    console.error("[avif-convert] failed, keeping original:", (err as Error).message);
    return { buf, ext, converted: false, originalSize };
  }
}
