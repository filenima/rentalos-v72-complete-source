import { readFile, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

/* ============================================================
 * lib/source-download.ts — منبع واحد کلید/وضعیت دانلود سورس (v53)
 * ============================================================
 * تاریخچهٔ باگ‌ها که این ماژول حل می‌کند:
 *  ۱) HUNT-1/P1: دو route کلید پیش‌فرض متفاوت داشتند («Ofogh-Owner-1404»
 *     vs «rentalos-owner») → دکمهٔ «منقضی کنید» همیشه ۴۰۳ می‌گرفت.
 *  ۲) HUNT-4/P1: کلید هاردکد در کد، داخل zip توزیع‌شده هم بود → هر دانلودکننده
 *     کلید مالک را داشت. حذف شد (fail-closed).
 *  ۳) اما مالک در پیش‌نمایش dev دانلود «یک‌کلیک» می‌خواهد و پلتفرم گاهی .env
 *     را ریست می‌کند → راه‌حل: در حالت غیر-production، یک کلید تصادفیِ
 *     «مخصوص همین نصب» در فایل روت (.source-dev-key) ساخته می‌شود؛ داخل
 *     سورس نیست، env لازم ندارد، و هرگز در production سرو نمی‌شود.
 *
 * نتیجه:
 *  • production: فقط SOURCE_EXPIRE_KEY از env (fail-closed) + توکن سوپرادمین
 *  • dev/پیش‌نمایش: کلید فایل → مالک یک‌کلیک دانلود/منقضی می‌کند
 *  • هیچ کلید جهانی در کد نیست؛ zip توزیعی کلیدِ این نصب را ندارد
 * ============================================================ */

const DEV_KEY_FILE = () => path.join(process.cwd(), ".source-dev-key");

let devKeyCache: string | null = null;

/** کلید dev مخصوص این نصب — بار اول ساخته و کش می‌شود */
export async function getDevKey(): Promise<string> {
  if (devKeyCache) return devKeyCache;
  try {
    const existing = (await readFile(DEV_KEY_FILE(), "utf8")).trim();
    if (existing.length >= 24) {
      devKeyCache = existing;
      return existing;
    }
  } catch {
    /* فایل نیست — ساخته می‌شود */
  }
  const generated = crypto.randomBytes(24).toString("hex");
  try {
    await writeFile(DEV_KEY_FILE(), generated, "utf8");
  } catch {
    /* فقط-خواندنی — کلید فقط در حافظهٔ این پروسه می‌ماند */
  }
  devKeyCache = generated;
  return generated;
}

/**
 * کلید مؤثر مالک:
 *  • production → فقط env (بدون env = null = احراز با کلید غیرفعال، fail-closed)
 *  • غیر-production → env اگر باشد، وگرنه کلید dev این نصب
 */
export function expireKeyEnv(): string | null {
  return process.env.SOURCE_EXPIRE_KEY || process.env.SOURCE_DOWNLOAD_KEY || null;
}

export async function effectiveOwnerKey(): Promise<string | null> {
  const envKey = expireKeyEnv();
  if (envKey) return envKey;
  if (process.env.NODE_ENV === "production") return null; // fail-closed
  return await getDevKey();
}
