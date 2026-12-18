import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { acquireScrape, getLatestRates } from "@/lib/currency-fetch";

export const runtime = "nodejs";
export const maxDuration = 120;

/* ============================================================
 * /api/cron/currency — کرون نرخ طلا/سکه/ارز (فعال — v32-B)
 * ============================================================
 * GET/POST — الگوی امنیتی مثل /api/cron/trial-reminders (FIX H8):
 * با هدر x-cron-secret (اگر CRON_SECRET تنظیم شده) یا open در development.
 * این endpoint داده می‌نویسد (scrape → ExchangeRate) پس باید مثل
 * سایر کرون‌های تغییریافته‌ساز گارد داشته باشد. kicker داخلی (app/api/health)
 * هم هدر secret را ارسال می‌کند.
 *   - اگر تازه‌ترین ردیف ExchangeRate منبع tgju بیش از ۱۰ دقیقه عمر
 *     داشته باشد → یک scrape بلاک‌کننده (منبع اول ajax.json سبک است).
 *   - گارد ضداسپم در-حافظه: حداکثر یک scrape هر ۵ دقیقه.
 *   - پاسخ: { success, scraped, skipped, fetchedAt, count }
 */

const STALE_THRESHOLD_MS = 10 * 60 * 1000; // کهنگی آستانهٔ تازه‌سازی
const MIN_SCRAPE_GAP_MS = 5 * 60 * 1000; // حداقل فاصلهٔ دو scrape

// module-level — با هر فراخوانی فقط یک بار در ۵ دقیقه scrape می‌شود
let lastScrapeAt = 0;

async function handle(req: NextRequest) {
  // FIX(H8): گارد CRON_SECRET — یکسان با الگوی /api/cron/trial-reminders
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const provided =
      req.headers.get("x-cron-secret") ||
      new URL(req.url).searchParams.get("secret");
    if (provided !== secret) {
      return NextResponse.json({ success: false, error: "unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    // FIX(HUNT-4/P1): قبلاً اگر CRON_SECRET تنظیم نشده بود، این کرون حتی در
    // production هم بدون احراز هویت اجرا می‌شد (fail-open). حالا در production
    // بدون CRON_SECRET درخواست ۴۰۱ می‌گیرد — «open» فقط برای development است.
    return NextResponse.json(
      { success: false, error: "CRON_SECRET env is not configured" },
      { status: 401 }
    );
  }

  let scraped = false;
  let skipped: string | null = null;

  try {
    const freshest = await db.exchangeRate.findFirst({
      where: { source: "tgju" },
      orderBy: { fetchedAt: "desc" },
      select: { fetchedAt: true },
    });
    const ageMs = freshest
      ? Date.now() - new Date(freshest.fetchedAt).getTime()
      : Infinity;

    if (ageMs > STALE_THRESHOLD_MS) {
      if (Date.now() - lastScrapeAt >= MIN_SCRAPE_GAP_MS) {
        lastScrapeAt = Date.now(); // قبل از شروع ثبت می‌شود (ضد هجوم همزمان)
        scraped = true;
        await acquireScrape().catch(() => undefined); // best-effort
      } else {
        skipped = "rate-limited";
      }
    } else {
      skipped = "fresh";
    }
  } catch {
    skipped = "error";
  }

  let fetchedAt: string | null = null;
  let count = 0;
  try {
    const latest = await getLatestRates();
    fetchedAt = latest.fetchedAt;
    count = latest.count;
  } catch {
    // خواندن وضعیت اختیاری است
  }

  return NextResponse.json({ success: true, scraped, skipped, fetchedAt, count });
}

// FIX(v53): GET/POST بدون پاس‌دادن req صدا می‌زدند → req.headers روی undefined
// TypeError می‌داد (لاگ سرور). حالا req به handle پاس داده می‌شود.
export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
