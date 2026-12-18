import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/platform/vitals (F4 — ردیف فشردهٔ «سلامت سیستم» داشبورد)
 *
 * سه شاخص سبک برای ردیف فشردهٔ سلامت در مرکز فرمان:
 *  - dbLatencyMs: یک ping واقعی Prisma ($queryRaw SELECT 1)
 *  - upload: حجم پوشهٔ upload (fs stat بازگشتی — فایل‌ها + پوشه‌ها)
 *  - memory: process.memoryUsage (rss/heapUsed/heapTotal)
 *
 * کش درون‌ماژولی ۶۰ ثانیه‌ای — فراخوانی مکرر داشبورد هزینهٔ I/O ندارد.
 * گارد: requireSuperAdmin.
 */

const CACHE_TTL_MS = 60_000;
let vitalsCache: { at: number; payload: Omit<VitalsPayload, "cached"> } | null = null;

type UploadWalk = { files: number; totalBytes: number; error?: string };

async function walkUploadDir(dir: string, acc: UploadWalk, depth = 0): Promise<void> {
  // سقف عمق ۶ — جلوگیری از حلقه/سی‌لینک‌های عمیق؛ فقط ساختار upload پروژه است
  if (depth > 6) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    acc.error = "پوشهٔ upload در دسترس نیست";
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    try {
      if (entry.isDirectory()) {
        await walkUploadDir(full, acc, depth + 1);
      } else if (entry.isFile()) {
        const st = await fs.stat(full);
        acc.files += 1;
        acc.totalBytes += st.size;
      }
    } catch {
      // فایل/پوشهٔ ناپدیدشده حین پیمایش — نادیده گرفته می‌شود
    }
  }
}

type VitalsPayload = {
  dbLatencyMs: number;
  dbStatus: "up" | "down";
  upload: { files: number; totalBytes: number; error?: string };
  memory: { rssMB: number; heapUsedMB: number; heapTotalMB: number };
  cached: boolean;
  generatedAt: string;
};

async function collectVitals(): Promise<Omit<VitalsPayload, "cached">> {
  // ① پینگ دیتابیس — یک کوئری سبک
  const dbStart = Date.now();
  let dbStatus: "up" | "down" = "up";
  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = "down";
  }
  const dbLatencyMs = Date.now() - dbStart;

  // ② حجم پوشهٔ upload — fs stat بازگشتی سبک
  const upload: UploadWalk = { files: 0, totalBytes: 0 };
  const uploadRoot = path.join(process.cwd(), "upload");
  await walkUploadDir(uploadRoot, upload);

  // ③ حافظهٔ فرایند
  const mu = process.memoryUsage();

  return {
    dbLatencyMs,
    dbStatus,
    upload: { files: upload.files, totalBytes: upload.totalBytes, error: upload.error },
    memory: {
      rssMB: Math.round(mu.rss / 1024 / 1024),
      heapUsedMB: Math.round(mu.heapUsed / 1024 / 1024),
      heapTotalMB: Math.round(mu.heapTotal / 1024 / 1024),
    },
    generatedAt: new Date().toISOString(),
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    if (vitalsCache && Date.now() - vitalsCache.at < CACHE_TTL_MS) {
      return NextResponse.json({
        success: true,
        data: { ...vitalsCache.payload, cached: true } satisfies VitalsPayload,
      });
    }
    const payload = await collectVitals();
    vitalsCache = { at: Date.now(), payload };
    return NextResponse.json({
      success: true,
      data: { ...payload, cached: false } satisfies VitalsPayload,
    });
  } catch (error) {
    console.error("platform/vitals error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت شاخص‌های سلامت" },
      { status: 500 }
    );
  }
}
