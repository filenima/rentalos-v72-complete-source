import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { getLandingPromo, saveLandingPromo, type LandingPromo } from "@/lib/system-settings";

export const runtime = "nodejs";

// GET /api/platform/settings/landing-promo — دریافت تنظیمات تبلیغ لندینگ (سوپرادمین)
export async function GET(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;
    const promo = await getLandingPromo();
    return NextResponse.json({ success: true, data: promo });
  } catch (error) {
    console.error("Landing promo admin GET error:", error);
    return NextResponse.json({ success: false, error: "خطا در دریافت تنظیمات تبلیغ" }, { status: 500 });
  }
}

// POST /api/platform/settings/landing-promo — ذخیرهٔ تبلیغ لندینگ (سوپرادمین)
export async function POST(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin(req);
    if ("error" in auth) return auth.error;

    const body = (await req.json().catch(() => null)) as Partial<LandingPromo> | null;
    if (!body) {
      return NextResponse.json({ success: false, error: "ساختار درخواست نامعتبر" }, { status: 400 });
    }
    // اعتبارسنجی URL — فقط http(s)
    const url = String(body.ctaUrl || "").trim();
    if (url && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { success: false, error: "لینک دکمه باید با http:// یا https:// شروع شود" },
        { status: 400 }
      );
    }
    const saved = await saveLandingPromo(body as LandingPromo);
    return NextResponse.json({ success: true, data: saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : "خطا در ذخیرهٔ تبلیغ";
    console.error("Landing promo admin POST error:", error);
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
