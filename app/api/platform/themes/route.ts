import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { db } from "@/lib/db";
import {
  KEY_THEMES_CUSTOM,
  KEY_THEMES_HIDDEN,
  MAX_CUSTOM_THEMES,
  isCustomThemeId,
  readSettingJson,
  sanitizeCustomThemes,
  sanitizeHiddenIds,
  writeSettingJson,
  type CustomTheme,
} from "@/lib/custom-themes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/platform/themes — عمومی و سبک: لیست تم‌های سفارشی + شناسه‌های پنهان
 * POST /api/platform/themes — مدیریت تم‌ها (سوپرادمین):
 *   { action: "add", theme: { nameFa, primary, accent, tagline? } }
 *   { action: "delete", id: "custom-..." }
 *   { action: "hide", id: "mocha", hidden: true|false }
 *
 * v60 — درخواست مالک: تغییر/حذف/افزودن تم رنگی از پنل ادمین.
 */

async function loadAll(): Promise<{ custom: CustomTheme[]; hidden: string[] }> {
  const [customRaw, hiddenRaw] = await Promise.all([
    readSettingJson<unknown>(db, KEY_THEMES_CUSTOM, []),
    readSettingJson<unknown>(db, KEY_THEMES_HIDDEN, []),
  ]);
  return { custom: sanitizeCustomThemes(customRaw), hidden: sanitizeHiddenIds(hiddenRaw) };
}

export async function GET(req: NextRequest) {
  try {
    // عمومی — فقط نام/رنگ؛ بدون دادهٔ حساس
    const { custom, hidden } = await loadAll();
    return NextResponse.json(
      { success: true, data: { custom, hidden } },
      { headers: { "Cache-Control": "public, max-age=45" } }
    );
  } catch (error) {
    console.error("platform themes GET error:", error);
    return NextResponse.json({ success: false, error: "خطای سرور" }, { status: 500 });
  }
}

/** تبدیل نام فارسی به شناسهٔ slug یکتا (لاتین) */
function slugifyName(name: string, existing: Set<string>): string {
  const base =
    name
      .trim()
      .replace(/[\u064B-\u0652]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "";
  const ascii = base || `t${Date.now().toString(36).slice(-4)}`;
  let id = `custom-${ascii}`.slice(0, 48);
  let i = 2;
  while (existing.has(id)) {
    id = `custom-${ascii}-${i}`.slice(0, 48);
    i++;
  }
  return id;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;

    const body = (await req.json().catch(() => ({}))) as {
      action?: string;
      theme?: { nameFa?: string; primary?: string; accent?: string; tagline?: string };
      id?: string;
      hidden?: boolean;
    };
    const action = String(body.action ?? "");

    if (action === "add") {
      const nameFa = String(body.theme?.nameFa ?? "").trim();
      const primary = String(body.theme?.primary ?? "").trim();
      const accent = String(body.theme?.accent ?? "").trim();
      const tagline = String(body.theme?.tagline ?? "").trim() || "تم سفارشی ساختهٔ مدیر";
      if (nameFa.length < 2 || nameFa.length > 24) {
        return NextResponse.json(
          { success: false, error: "نام تم باید ۲ تا ۲۴ حرف باشد" },
          { status: 400 }
        );
      }
      const hex = /^#[0-9a-fA-F]{6}$/;
      if (!hex.test(primary) || !hex.test(accent)) {
        return NextResponse.json(
          { success: false, error: "رنگ‌ها باید به قالب #RRGGBB باشند" },
          { status: 400 }
        );
      }
      const { custom, hidden } = await loadAll();
      if (custom.length >= MAX_CUSTOM_THEMES) {
        return NextResponse.json(
          { success: false, error: `حداکثر ${MAX_CUSTOM_THEMES} تم سفارشی — یکی را حذف کنید` },
          { status: 400 }
        );
      }
      const id = slugifyName(nameFa, new Set([...custom.map((t) => t.id), ...hidden]));
      const theme: CustomTheme = {
        id,
        nameFa,
        tagline: tagline.slice(0, 60),
        primary,
        accent,
        createdAt: new Date().toISOString(),
      };
      const next = [...custom, theme];
      await writeSettingJson(db, KEY_THEMES_CUSTOM, next);
      return NextResponse.json({ success: true, data: { theme } });
    }

    if (action === "delete") {
      const id = String(body.id ?? "");
      if (!isCustomThemeId(id)) {
        return NextResponse.json(
          { success: false, error: "حذف فقط برای تم‌های سفارشی ممکن است — تم آماده را «پنهان» کنید" },
          { status: 400 }
        );
      }
      const { custom, hidden } = await loadAll();
      const next = custom.filter((t) => t.id !== id);
      if (next.length === custom.length) {
        return NextResponse.json({ success: false, error: "تم یافت نشد" }, { status: 404 });
      }
      await writeSettingJson(db, KEY_THEMES_CUSTOM, next);
      // اگر تم حذف‌شده پنهان هم بود، از فهرست پنهان‌ها هم پاک شود
      const nextHidden = hidden.filter((h) => h !== id);
      if (nextHidden.length !== hidden.length) {
        await writeSettingJson(db, KEY_THEMES_HIDDEN, nextHidden);
      }
      return NextResponse.json({ success: true, data: { removed: id } });
    }

    if (action === "hide") {
      const id = String(body.id ?? "");
      const hide = body.hidden !== false;
      if (!id || id.length > 48) {
        return NextResponse.json({ success: false, error: "شناسهٔ تم نامعتبر است" }, { status: 400 });
      }
      const { custom, hidden } = await loadAll();
      let nextHidden: string[];
      if (hide) {
        if (hidden.includes(id)) return NextResponse.json({ success: true, data: { hidden } });
        nextHidden = [...hidden, id];
      } else {
        nextHidden = hidden.filter((h) => h !== id);
      }
      await writeSettingJson(db, KEY_THEMES_HIDDEN, nextHidden);
      return NextResponse.json({ success: true, data: { hidden: nextHidden } });
    }

    return NextResponse.json(
      { success: false, error: "action نامعتبر است (add | delete | hide)" },
      { status: 400 }
    );
  } catch (error) {
    console.error("platform themes POST error:", error);
    return NextResponse.json({ success: false, error: "خطای سرور" }, { status: 500 });
  }
}
