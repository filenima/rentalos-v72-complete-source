/* ============================================================
 * lib/custom-themes.ts — سیستم مدیریت تم‌های سفارشی (v60)
 * ============================================================
 * درخواست مالک: «توی پنل ادمین بتونم تم رنگی‌ها رو تغییر بدم،
 * حذفشون کنم یا تم رنگی جدید اضافه کنم.»
 *
 * معماری:
 *  • تم سفارشی = نام + دو رنگ (primary + accent) که از آن‌ها یک پالت
 *    کامل ۴۱-متغیره (روشن/تاریک) با ریاضیات HSL ساخته می‌شود — همان
 *    ساختار [data-theme] که تم‌های آماده در globals.css دارند.
 *  • ذخیره‌سازی: SystemSettings به‌صورت JSON (کلیدهای themes_custom
 *    و themes_hidden) — بدون تغییر شِما.
 *  • تزریق CSS: root layout تم‌های سفارشی را می‌خواند و یک <style>
 *    با بلوک‌های [data-theme="custom-*"] رندر می‌کند.
 *  • انتخابگرها (لندینگ/پنل) از GET عمومی /api/platform/themes لیست را
 *    می‌گیرند و با تم‌های آماده ادغام می‌کنند (تم‌های hidden حذف می‌شوند).
 *
 * این فایل «client-safe» است: توابع خالص رنگ در کلاینت هم قابل
 * استفاده‌اند؛ توابع DB فقط در سرور صدا زده می‌شوند (هر importer
 * کلاینت Directive خودش را دارد).
 */

import * as React from "react";

/* ============ انواع ============ */

export interface CustomTheme {
  /** شناسهٔ یکتا — الگو: custom-<slug> */
  id: string;
  nameFa: string;
  tagline: string;
  /** رنگ اصلی #RRGGBB */
  primary: string;
  /** رنگ اکسنت #RRGGBB */
  accent: string;
  createdAt: string;
}

export const CUSTOM_THEME_PREFIX = "custom-";
export const MAX_CUSTOM_THEMES = 12;

export function isCustomThemeId(id: string): boolean {
  return /^custom-[a-z0-9-]{1,40}$/.test(id);
}

/* ============ ریاضیات رنگ (خالص) ============ */

export interface Hsl { h: number; s: number; l: number }

export function hexToHsl(hex: string): Hsl {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return { h: 174, s: 62, l: 28 };
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** اشباع رنگ برای سطوح خنثی (پس‌زمینه/کارت) — حداکثر ~14٪ */
const neutralS = (s: number) => clamp(s * 0.16, 3, 14);

/**
 * تولید CSS کامل یک تم سفارشی — همان ساختار بلوک‌های globals.css.
 * از primary یک خانوادهٔ هم‌رنگ و از accent یک اکسنت مکمل می‌سازد.
 */
export function generateCustomThemeCss(t: CustomTheme): string {
  const p = hexToHsl(t.primary);
  const a = hexToHsl(t.accent);
  const ns = neutralS(p.h === a.h ? p.s : p.s);

  /* ===== روشن ===== */
  const light: string[] = [];
  light.push(`--background: ${hsl(p.h, ns, 98)};`);
  light.push(`--foreground: ${hsl(p.h, ns * 1.6, 13)};`);
  light.push(`--card: ${hsl(p.h, ns, 100)};`);
  light.push(`--card-foreground: ${hsl(p.h, ns * 1.6, 13)};`);
  light.push(`--popover: ${hsl(p.h, ns, 100)};`);
  light.push(`--popover-foreground: ${hsl(p.h, ns * 1.6, 13)};`);
  light.push(`--primary: ${hsl(p.h, p.s, clamp(p.l, 26, 46))};`);
  light.push(`--primary-foreground: #FFFFFF;`);
  light.push(`--primary-deep: ${hsl(p.h, p.s, clamp(p.l - 12, 12, 34))};`);
  light.push(`--secondary: ${hsl(p.h, ns, 93)};`);
  light.push(`--secondary-foreground: ${hsl(p.h, ns * 1.4, 26)};`);
  light.push(`--muted: ${hsl(p.h, ns, 95)};`);
  light.push(`--muted-foreground: ${hsl(p.h, ns * 0.9, 42)};`);
  light.push(`--accent: ${hsl(p.h, ns, 92)};`);
  light.push(`--accent-foreground: ${hsl(p.h, p.s, clamp(p.l, 22, 34))};`);
  light.push(`--teal: ${hsl(p.h, p.s, clamp(p.l, 26, 46))};`);
  light.push(`--teal-foreground: #FFFFFF;`);
  light.push(`--border: ${hsl(p.h, ns, 89)};`);
  light.push(`--input: ${hsl(p.h, ns, 89)};`);
  light.push(`--ring: ${hsl(p.h, p.s, clamp(p.l, 26, 46))};`);
  light.push(`--chart-1: ${hsl(p.h, p.s, clamp(p.l, 30, 48))};`);
  light.push(`--chart-2: ${hsl(a.h, a.s, clamp(a.l, 30, 48))};`);
  light.push(`--chart-3: ${hsl((p.h + a.h) / 2, (p.s + a.s) / 2, clamp((p.l + a.l) / 2, 40, 58))};`);
  light.push(`--chart-4: ${hsl(p.h, p.s * 0.5, clamp(p.l + 26, 60, 78))};`);
  light.push(`--chart-5: ${hsl(p.h, p.s, clamp(p.l - 14, 10, 30))};`);
  light.push(`--sidebar: ${hsl(p.h, ns, 96)};`);
  light.push(`--sidebar-foreground: ${hsl(p.h, ns * 1.5, 15)};`);
  light.push(`--sidebar-primary: ${hsl(p.h, p.s, clamp(p.l, 26, 46))};`);
  light.push(`--sidebar-primary-foreground: #FFFFFF;`);
  light.push(`--sidebar-accent: ${hsl(p.h, ns, 91)};`);
  light.push(`--sidebar-accent-foreground: ${hsl(p.h, p.s, clamp(p.l - 8, 14, 30))};`);
  light.push(`--sidebar-border: ${hsl(p.h, ns, 89)};`);
  light.push(`--sidebar-ring: ${hsl(p.h, p.s, clamp(p.l, 26, 46))};`);
  light.push(`--swatch-1: ${hsl(a.h, a.s, clamp(a.l, 42, 64))};`);
  light.push(`--swatch-2: ${hsl(p.h, p.s, clamp(p.l, 26, 46))};`);
  light.push(`--swatch-3: ${hsl(p.h, p.s, clamp(p.l - 12, 12, 32))};`);
  light.push(`--glow: ${hsl(a.h, a.s, clamp(a.l + 14, 55, 72))};`);
  light.push(`--grad-primary: linear-gradient(135deg, ${hsl(p.h, p.s, clamp(p.l, 26, 46))} 0%, ${hsl((p.h + 10) % 360, p.s * 0.9, clamp(p.l + 12, 38, 56))} 100%);`);
  light.push(`--grad-sidebar: linear-gradient(180deg, ${hsl(p.h, ns, 97)} 0%, ${hsl(p.h, ns, 93.5)} 100%);`);
  light.push(`--glow-ring: 0 0 0 1px hsla(${p.h}, ${p.s}%, ${clamp(p.l, 26, 46)}%, 0.19), 0 4px 18px -4px hsla(${a.h}, ${a.s}%, ${clamp(a.l, 40, 60)}%, 0.25);`);

  /* ===== تاریک ===== */
  const dark: string[] = [];
  const dp = { h: p.h, s: p.s, l: clamp(p.l + 24, 56, 68) }; // primary روشن‌شده برای تم تاریک
  dark.push(`--background: ${hsl(p.h, ns * 1.4, 8)};`);
  dark.push(`--foreground: ${hsl(p.h, ns * 1.2, 92)};`);
  dark.push(`--card: ${hsl(p.h, ns * 1.4, 11)};`);
  dark.push(`--card-foreground: ${hsl(p.h, ns * 1.2, 92)};`);
  dark.push(`--popover: ${hsl(p.h, ns * 1.4, 11)};`);
  dark.push(`--popover-foreground: ${hsl(p.h, ns * 1.2, 92)};`);
  dark.push(`--primary: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--primary-foreground: ${hsl(p.h, 30, 10)};`);
  dark.push(`--primary-deep: ${hsl(p.h, p.s, clamp(dp.l + 8, 60, 76))};`);
  dark.push(`--secondary: ${hsl(p.h, ns, 16)};`);
  dark.push(`--secondary-foreground: ${hsl(p.h, ns, 88)};`);
  dark.push(`--muted: ${hsl(p.h, ns, 15)};`);
  dark.push(`--muted-foreground: ${hsl(p.h, ns, 62)};`);
  dark.push(`--accent: ${hsl(p.h, ns, 18)};`);
  dark.push(`--accent-foreground: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--teal: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--teal-foreground: ${hsl(p.h, 30, 10)};`);
  dark.push(`--border: ${hsl(p.h, ns, 22)};`);
  dark.push(`--input: ${hsl(p.h, ns, 22)};`);
  dark.push(`--ring: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--chart-1: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--chart-2: ${hsl(a.h, a.s, clamp(a.l + 18, 56, 72))};`);
  dark.push(`--chart-3: ${hsl((p.h + a.h) / 2, (p.s + a.s) / 2, 62)};`);
  dark.push(`--chart-4: ${hsl(p.h, p.s * 0.6, clamp(dp.l + 12, 66, 80))};`);
  dark.push(`--chart-5: ${hsl(p.h, p.s, clamp(p.l, 30, 48))};`);
  dark.push(`--sidebar: ${hsl(p.h, ns * 1.3, 10)};`);
  dark.push(`--sidebar-foreground: ${hsl(p.h, ns, 90)};`);
  dark.push(`--sidebar-primary: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--sidebar-primary-foreground: ${hsl(p.h, 30, 10)};`);
  dark.push(`--sidebar-accent: ${hsl(p.h, ns, 16)};`);
  dark.push(`--sidebar-accent-foreground: ${hsl(p.h, ns, 90)};`);
  dark.push(`--sidebar-border: ${hsl(p.h, ns, 20)};`);
  dark.push(`--sidebar-ring: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--swatch-1: ${hsl(a.h, a.s, clamp(a.l + 20, 58, 74))};`);
  dark.push(`--swatch-2: ${hsl(dp.h, dp.s, dp.l)};`);
  dark.push(`--swatch-3: ${hsl(p.h, p.s, clamp(p.l + 14, 44, 60))};`);
  dark.push(`--glow: ${hsl(a.h, a.s, clamp(a.l + 22, 60, 78))};`);
  dark.push(`--grad-primary: linear-gradient(135deg, ${hsl(dp.h, dp.s, dp.l)} 0%, ${hsl((dp.h + 10) % 360, dp.s * 0.9, clamp(dp.l + 10, 64, 78))} 100%);`);
  dark.push(`--grad-sidebar: linear-gradient(180deg, ${hsl(p.h, ns * 1.3, 11)} 0%, ${hsl(p.h, ns * 1.3, 9)} 100%);`);
  dark.push(`--glow-ring: 0 0 0 1px hsla(${dp.h}, ${dp.s}%, ${dp.l}%, 0.22), 0 4px 18px -4px hsla(${a.h}, ${a.s}%, ${clamp(a.l + 18, 58, 72)}%, 0.28);`);

  return `[data-theme="${t.id}"] { /* ${t.nameFa} — روشن */\n  ${light.join("\n  ")}\n}\n.dark[data-theme="${t.id}"] { /* ${t.nameFa} — تاریک */\n  ${dark.join("\n  ")}\n}\n`;
}

/** CSS همهٔ تم‌های سفارشی (یک رشته) — برای تزریق در root layout */
export function generateAllCustomThemesCss(list: CustomTheme[]): string {
  return list.map(generateCustomThemeCss).join("\n");
}

/* ============ لایهٔ سرور (DB) — فقط در سرور صدا زده شود ============ */

const KEY_THEMES_CUSTOM = "themes_custom";
const KEY_THEMES_HIDDEN = "themes_hidden";

type DbLike = {
  systemSettings: {
    findUnique: (a: { where: { key: string } }) => Promise<{ value: string } | null>;
    upsert: (a: { where: { key: string }; update: { value: string }; create: { key: string; value: string } }) => Promise<unknown>;
  };
};

/** خواندن امن JSON از SystemSettings (بدون وابستگی مستقیم به db) */
async function readSettingJson<T>(db: DbLike, key: string, fallback: T): Promise<T> {
  try {
    const row = await db.systemSettings.findUnique({ where: { key } });
    if (!row) return fallback;
    const parsed = JSON.parse(row.value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function writeSettingJson(db: DbLike, key: string, value: unknown): Promise<void> {
  await db.systemSettings.upsert({
    where: { key },
    update: { value: JSON.stringify(value) },
    create: { key, value: JSON.stringify(value) },
  });
}

export function sanitizeCustomThemes(raw: unknown): CustomTheme[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomTheme[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const t = item as Record<string, unknown>;
    const id = String(t.id ?? "");
    const nameFa = String(t.nameFa ?? "").trim();
    const primary = String(t.primary ?? "");
    const accent = String(t.accent ?? "");
    if (!isCustomThemeId(id) || seen.has(id)) continue;
    if (nameFa.length < 2 || nameFa.length > 24) continue;
    if (!/^#[0-9a-fA-F]{6}$/.test(primary) || !/^#[0-9a-fA-F]{6}$/.test(accent)) continue;
    seen.add(id);
    out.push({
      id,
      nameFa,
      tagline: String(t.tagline ?? "تم سفارشی ساختهٔ مدیر").slice(0, 60),
      primary,
      accent,
      createdAt: String(t.createdAt ?? new Date().toISOString()).slice(0, 30),
    });
    if (out.length >= MAX_CUSTOM_THEMES) break;
  }
  return out;
}

export function sanitizeHiddenIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const v of raw) {
    const id = String(v ?? "");
    if (id && id.length <= 48) out.add(id);
    if (out.size >= 64) break;
  }
  return Array.from(out);
}

export {
  KEY_THEMES_CUSTOM,
  KEY_THEMES_HIDDEN,
  readSettingJson,
  writeSettingJson,
};

/* ============ تزریق CSS در root layout (سرور) ============
 * ADMIN-1 FIX: این دو تابع به lib/custom-themes-server.ts منتقل شدند.
 * قبلاً «import("@/lib/db")» تنبل داخل همین فایل client-safe، باعث می‌شد
 * کل lib/db (و PrismaClient) در باندل مرورگر کشیده شود؛ حالا لبهٔ
 * مرورگری حذف شده و db فقط در سرور باندل می‌شود.
 */

/* ============ هوک کلاینت: لیست کامل تم‌ها (آماده + سفارشی − hidden) ============ */

export interface AllThemesResult {
  /** تم‌های آمادهٔ رجیستری — import مستقیم برای ری‌رندر فوری */
  builtIn: import("@/lib/theme-registry").AppTheme[];
  /** تم‌های سفارشی به‌شکل AppTheme (id + نام) */
  custom: import("@/lib/theme-registry").AppTheme[];
  /** شناسه‌های پنهان‌شده توسط ادمین */
  hidden: string[];
  /** کل تم‌های قابل‌نمایش (built-in بدون hidden + custom) */
  all: import("@/lib/theme-registry").AppTheme[];
}

let themesCache: { at: number; data: { custom: CustomTheme[]; hidden: string[] } } | null = null;
const THEMES_TTL = 90 * 1000;

/**
 * useAllThemes — تم‌های آماده + سفارشی + پنهان (کش ۹۰ ثانیه).
 * GET عمومی و سبک /api/platform/themes — بدون احراز هویت (فقط نام/رنگ).
 */
export function useAllThemes(builtIn: import("@/lib/theme-registry").AppTheme[]): AllThemesResult {
  const [extra, setExtra] = React.useState<{ custom: CustomTheme[]; hidden: string[] } | null>(
    themesCache && Date.now() - themesCache.at < THEMES_TTL ? themesCache.data : null
  );

  React.useEffect(() => {
    if (extra && Date.now() - (themesCache?.at ?? 0) < THEMES_TTL) return;
    let alive = true;
    fetch("/api/platform/themes", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!alive || !j?.success || !j?.data) return;
        const data = {
          custom: sanitizeCustomThemes(j.data.custom),
          hidden: sanitizeHiddenIds(j.data.hidden),
        };
        themesCache = { at: Date.now(), data };
        setExtra(data);
      })
      .catch(() => { /* آفلاین — تم‌های آماده کافی است */ });
    return () => { alive = false; };
  }, []);

  const customThemes: import("@/lib/theme-registry").AppTheme[] = (extra?.custom ?? []).map((t) => ({
    id: t.id,
    nameFa: t.nameFa,
    tagline: t.tagline,
    psychology: "پالت انتخابی مدیر — هماهنگ با هویت برند شما",
    category: "flagship" as const,
    iconSet: {} as Record<string, string>,
  }));

  const hidden = extra?.hidden ?? [];
  const visibleBuiltIn = builtIn.filter((t) => !hidden.includes(t.id));
  return {
    builtIn,
    custom: customThemes,
    hidden,
    all: [...visibleBuiltIn, ...customThemes],
  };
}
