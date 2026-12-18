/* ============================================================
 * lib/custom-themes-server.ts — تم‌های سفارشی (فقط سرور)
 * ============================================================
 * ADMIN-1 FIX: دو تابع سروریِ CSS تم‌های سفارشی از lib/custom-themes.ts
 * (که client-safe است) به این‌جا منتقل شدند. قبلاً import("@/lib/db")
 * تنبل داخل آن فایل، کل lib/db را در باندل مرورگر می‌کشید.
 */

import { db } from "@/lib/db";
import {
  KEY_THEMES_CUSTOM,
  generateAllCustomThemesCss,
  readSettingJson,
  sanitizeCustomThemes,
} from "@/lib/custom-themes";

let layoutCssCache: { at: number; css: string } | null = null;
const LAYOUT_TTL = 60_000;

/**
 * CSS همهٔ تم‌های سفارشی برای تزریق در <head> (کش ۶۰ ثانیه).
 * فقط در سرور صدا زده شود.
 */
export async function getCustomThemesCssForLayout(): Promise<string> {
  if (layoutCssCache && Date.now() - layoutCssCache.at < LAYOUT_TTL) {
    return layoutCssCache.css;
  }
  try {
    const raw = await readSettingJson<unknown>(db, KEY_THEMES_CUSTOM, []);
    const list = sanitizeCustomThemes(raw);
    const css = list.length ? generateAllCustomThemesCss(list) : "";
    layoutCssCache = { at: Date.now(), css };
    return css;
  } catch {
    return layoutCssCache?.css ?? "";
  }
}

/** باطل‌کردن کش CSS (بعد از ذخیرهٔ ادمین) */
export function invalidateCustomThemesCssCache(): void {
  layoutCssCache = null;
}
