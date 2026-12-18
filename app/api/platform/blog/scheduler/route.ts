import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { cacheDeleteByPrefix } from "@/lib/cache";
// R14-K2 (ایجنت ۴): انتشار دستی ادمین هم برای ایندکس سریع IndexNow پینگ می‌شود
import { notifyIndexNowForSlugs } from "@/lib/indexnow";
import {
  autoScheduleDrafts,
  getPublishIntervalDays,
  setPublishIntervalDays,
  publishDueScheduledPosts,
  getScheduleStats,
  setPublishPaused,
  structureLibrary,
  at9am,
  activateQueue,
  QUEUE_STATUSES,
} from "@/lib/blog-scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/platform/blog/scheduler — آمار صف انتشار + صف کامل + انتشارهای اخیر
 *   پاسخ: { stats: {...}, queue: [...], recent: [...] }
 *
 * PUT — تغییر بازهٔ انتشار / توقف-ادامهٔ صف / نوبت‌دهی خودکار / انتشار فوری
 *   body: { intervalDays?: number, autoSchedule?: boolean, publishNow?: boolean, paused?: boolean }
 *
 * POST — عملیات تک‌آیتمی صف:
 *   { action: "reorder", orderedIds: string[] }      — جابه‌جایی ترتیب صف (drag-reorder)
 *   { action: "reschedule", postId: string, date }    — تغییر تاریخ انتشار یک مقاله
 *   { action: "unschedule", postId: string }           — خروج از صف (برگشت به «بدون نوبت»)
 *   { action: "addToQueue", postId: string }          — افزودن پیش‌نویس به آخر صف
 *   { action: "publishNowOne", postId: string }        — انتشار فوری همان مقاله
 */

interface QueueItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  scheduledPublishAt: string;
  scheduleOrder: number;
}

interface RecentItem {
  id: string;
  title: string;
  slug: string;
  publishedAt: string;
}

async function getQueue(): Promise<QueueItem[]> {
  // W1-d (v6): صف شامل DRAFT نوبت‌دار + SCHEDULED است — صف انتشار واقعی
  const rows = await db.blogPost.findMany({
    where: { status: { in: QUEUE_STATUSES }, scheduledPublishAt: { not: null } },
    orderBy: [{ scheduledPublishAt: "asc" }, { scheduleOrder: "asc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      category: true,
      status: true,
      scheduledPublishAt: true,
      scheduleOrder: true,
    },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    category: r.category,
    status: r.status,
    scheduledPublishAt: (r.scheduledPublishAt as Date).toISOString(),
    scheduleOrder: r.scheduleOrder ?? 0,
  }));
}

async function getRecent(): Promise<RecentItem[]> {
  const rows = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: 5,
    select: { id: true, title: true, slug: true, publishedAt: true },
  });
  return rows
    .filter((r) => r.publishedAt)
    .map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      publishedAt: (r.publishedAt as Date).toISOString(),
    }));
}

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;
  try {
    const [stats, queue, recent] = await Promise.all([
      getScheduleStats(),
      getQueue(),
      getRecent(),
    ]);
    return NextResponse.json({ success: true, data: { stats, queue, recent } });
  } catch (error) {
    console.error("Blog scheduler stats error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت آمار زمان‌بند" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;
  try {
    const body = await req.json().catch(() => ({}));
    const { intervalDays, autoSchedule, publishNow, paused, structureLibraryTo } = body as {
      intervalDays?: number;
      autoSchedule?: boolean;
      publishNow?: boolean;
      paused?: boolean;
      /** v37: ساختاردهی کتابخانه — «۶۷ منتشر + بقیه در صف» */
      structureLibraryTo?: number;
    };

    let scheduled = 0;
    let publishedNow = 0;

    if (typeof intervalDays === "number" && intervalDays >= 1) {
      await setPublishIntervalDays(intervalDays);
    }

    // FIX(3-a): توقف/ادامهٔ کل صف
    if (typeof paused === "boolean") {
      await setPublishPaused(paused);
    }

    if (autoSchedule) {
      const res = await autoScheduleDrafts();
      scheduled = res.scheduled;
    }

    // v37 — ساختاردهی کتابخانهٔ بلاگ (هدف مالک: ۶۷ منتشر + ۲۰۰ پیش‌نویس صف)
    let structured: {
      keptPublished: number;
      unPublished: number;
      totalDrafts: number;
      scheduled: number;
      intervalDays: number;
    } | undefined;
    if (typeof structureLibraryTo === "number" && structureLibraryTo >= 1) {
      const res = await structureLibrary(Math.round(structureLibraryTo));
      structured = res;
    }

    if (publishNow) {
      // انتشار فوری اولین پستِ صف (یا بدون نوبت) — DRAFT یا SCHEDULED
      const next = await db.blogPost.findFirst({
        where: { status: { in: QUEUE_STATUSES } },
        orderBy: [
          { scheduledPublishAt: "asc" },
          { scheduleOrder: "asc" },
          { createdAt: "asc" },
        ],
        select: { id: true, slug: true },
      });
      if (next) {
        // FIX(3-a — بهداشت نوبت): نوبت صف پس از انتشار پاک می‌شود (همانند کرون)
        await db.blogPost.updateMany({
          where: { id: next.id, status: { in: QUEUE_STATUSES } },
          data: {
            status: "PUBLISHED",
            publishedAt: new Date(),
            scheduledPublishAt: null,
            scheduleOrder: null,
          },
        });
        publishedNow = 1;
        cacheDeleteByPrefix("blog:");
        // R14-K2: پینگ IndexNow برای مقالهٔ تازه‌منتشرشده (fire-and-forget)
        if (next.slug) notifyIndexNowForSlugs([next.slug]);
      }
    }

    const [stats, queue, recent] = await Promise.all([
      getScheduleStats(),
      getQueue(),
      getRecent(),
    ]);
    return NextResponse.json({
      success: true,
      data: { stats, queue, recent, newlyScheduled: scheduled, publishedNow, structured },
      message: structured
        ? `کتابخانه ساختاردهی شد: ${structured.keptPublished} منتشر + ${structured.scheduled} پیش‌نویس در صف (هر ${structured.intervalDays} روز یک انتشار)`
        : typeof paused === "boolean"
          ? paused
            ? "صف انتشار متوقف شد — نوبت‌ها سرجایشان می‌مانند"
            : "صف انتشار فعال شد"
          : `تنظیمات ذخیره شد — بازهٔ انتشار هر ${stats.intervalDays} روز`,
    });
  } catch (error) {
    console.error("Blog scheduler update error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ذخیرهٔ تنظیمات زمان‌بند" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;
  try {
    const body = await req.json().catch(() => ({}));
    const { action } = body as { action?: string };
    const intervalDays = await getPublishIntervalDays();
    const DAY_MS = 24 * 60 * 60 * 1000;

    // ─── W1-d (v6): activateQueue — فعال‌سازی صف واقعی: N پیش‌نویس آماده ───
    // → وضعیت SCHEDULED با نوبت روزانه (۱ در روز). idempotent.
    if (action === "activateQueue") {
      const target = Math.max(1, Math.min(100, Math.round(Number(body.target) || 25)));
      const res = await activateQueue(target);
      const [stats, queue, recent] = await Promise.all([
        getScheduleStats(),
        getQueue(),
        getRecent(),
      ]);
      await db.platformAuditLog
        .create({
          data: {
            superAdminId: auth.admin.id,
            action: "BLOG_QUEUE_ACTIVATE",
            entity: "BlogPost",
            entityId: null,
            details: JSON.stringify({
              target,
              activated: res.activated,
              totalScheduled: res.totalScheduled,
            }),
            ipAddress: req.headers.get("x-forwarded-for") || null,
          },
        })
        .catch(() => null);
      return NextResponse.json({
        success: true,
        data: { stats, queue, recent, activation: res },
        message: res.skipped
          ? `صف انتشار از قبل فعال است — ${res.totalScheduled} مقالهٔ زمان‌بندی‌شده`
          : `${res.activated} مقاله به وضعیت «زمان‌بندی‌شده» رفت — انتشار روزانه از فردا ساعت ۹:۰۰`,
      });
    }

    // ─── reorder: بازچینی کل صف بر اساس ترتیب ارسالی ───
    if (action === "reorder") {
      const orderedIds = (body.orderedIds as string[] | undefined) || [];
      if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
        return NextResponse.json(
          { success: false, error: "orderedIds الزامی است" },
          { status: 400 }
        );
      }
      // FIX(3-a — ضد stale): ترتیب ارسالی ممکن است از snapshot قدیمیِ کلاینت
      // بیاید؛ اگر meanwhile کرون پستی را منتشر کرده یا آیتمی از صف خارج/
      // حذف شده باشد، نباید نوبتِ تازه روی پست منتشرشده «بازآفرینی» شود و
      // حذف‌شده‌ها نباید 500 (P2025) بدهند. پس فقط آیتم‌هایِ فعلیِ صف
      // (DRAFT + نوبت‌دار) که در لیست آمده‌اند بازچینی می‌شوند؛ بقیه نادیده.
      const currentQueue = await db.blogPost.findMany({
        where: { status: { in: QUEUE_STATUSES }, scheduledPublishAt: { not: null } },
        select: { id: true },
      });
      const currentIds = new Set(currentQueue.map((r) => r.id));
      const validIds = orderedIds.filter(
        (id) => typeof id === "string" && currentIds.has(id)
      );
      if (validIds.length === 0) {
        return NextResponse.json(
          { success: false, error: "هیچ آیتم معتبری از صف در لیست نیست" },
          { status: 400 }
        );
      }
      // پایهٔ صف = نوبت اولِ فعلی (قدیمی‌ترین سررسیده)؛ اگر صف خالی بود فردا ۹ صبح.
      const first = await db.blogPost.findFirst({
        where: { status: { in: QUEUE_STATUSES }, scheduledPublishAt: { not: null } },
        orderBy: { scheduledPublishAt: "asc" },
        select: { scheduledPublishAt: true },
      });
      let base: Date;
      const now = new Date();
      if (first?.scheduledPublishAt && new Date(first.scheduledPublishAt) > now) {
        base = at9am(new Date(first.scheduledPublishAt));
      } else {
        base = at9am(new Date(now.getTime() + DAY_MS)); // فردا ۹ صبح
      }
      for (let i = 0; i < validIds.length; i++) {
        const slot = new Date(base.getTime() + i * intervalDays * DAY_MS);
        // updateMany با گارد در-صف بودن → idempotent؛ آیتمِ ناگهان منتشرشده
        // (توسط کرونِ موازی) نادیده گرفته می‌شود، نه خطا.
        await db.blogPost.updateMany({
          where: { id: validIds[i], status: { in: QUEUE_STATUSES } },
          data: { scheduledPublishAt: slot, scheduleOrder: i + 1 },
        });
      }
      const [stats, queue, recent] = await Promise.all([
        getScheduleStats(),
        getQueue(),
        getRecent(),
      ]);
      await db.platformAuditLog.create({
        data: {
          superAdminId: auth.admin.id,
          action: "BLOG_QUEUE_REORDER",
          entity: "BlogPost",
          entityId: null,
          details: JSON.stringify({
            count: validIds.length,
            staleSkipped: orderedIds.length - validIds.length,
          }),
          ipAddress: req.headers.get("x-forwarded-for") || null,
        },
      });
      return NextResponse.json({
        success: true,
        data: { stats, queue, recent },
        message: "ترتیب صف انتشار ذخیره شد",
      });
    }

    // ─── reschedule: تغییر تاریخ انتشار یک مقاله ───
    if (action === "reschedule") {
      const postId = body.postId as string | undefined;
      const rawDate = body.date as string | undefined;
      if (!postId || !rawDate) {
        return NextResponse.json(
          { success: false, error: "postId و date الزامی است" },
          { status: 400 }
        );
      }
      const parsed = new Date(rawDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { success: false, error: "تاریخ نامعتبر است" },
          { status: 400 }
        );
      }
      const post = await db.blogPost.findUnique({ where: { id: postId } });
      if (!post || !QUEUE_STATUSES.includes(post.status)) {
        return NextResponse.json(
          { success: false, error: "پست صف انتشار یافت نشد" },
          { status: 404 }
        );
      }
      const slot = at9am(parsed);
      await db.blogPost.update({
        where: { id: postId },
        data: { scheduledPublishAt: slot },
      });
      const [stats, queue, recent] = await Promise.all([
        getScheduleStats(),
        getQueue(),
        getRecent(),
      ]);
      await db.platformAuditLog.create({
        data: {
          superAdminId: auth.admin.id,
          action: "BLOG_QUEUE_RESCHEDULE",
          entity: "BlogPost",
          entityId: postId,
          details: JSON.stringify({ slot: slot.toISOString() }),
          ipAddress: req.headers.get("x-forwarded-for") || null,
        },
      });
      return NextResponse.json({
        success: true,
        data: { stats, queue, recent },
        message: "نوبت انتشار مقاله به‌روزرسانی شد",
      });
    }

    // ─── unschedule: خروج از صف ───
    if (action === "unschedule") {
      const postId = body.postId as string | undefined;
      if (!postId) {
        return NextResponse.json(
          { success: false, error: "postId الزامی است" },
          { status: 400 }
        );
      }
      // R14-J2 FIX: قبلاً بدون بررسی وجود/وضعیت، مستقیم update می‌زد — postId
      // ناموجود → استثنای P2025 و پاسخ ۵۰۰ (به‌جای ۴۰۴)؛ و روی پست منتشرشده
      // هم بی‌گارد می‌نوشت. حالا مثل بقیهٔ اکشن‌ها گارد + audit دارد.
      const post = await db.blogPost.findUnique({ where: { id: postId } });
      if (!post || !QUEUE_STATUSES.includes(post.status)) {
        return NextResponse.json(
          { success: false, error: "پست صف انتشار یافت نشد" },
          { status: 404 }
        );
      }
      await db.blogPost.update({
        where: { id: postId },
        data: { status: "DRAFT", scheduledPublishAt: null, scheduleOrder: null },
      });
      const [stats, queue, recent] = await Promise.all([
        getScheduleStats(),
        getQueue(),
        getRecent(),
      ]);
      await db.platformAuditLog.create({
        data: {
          superAdminId: auth.admin.id,
          action: "BLOG_QUEUE_UNSCHEDULE",
          entity: "BlogPost",
          entityId: postId,
          ipAddress: req.headers.get("x-forwarded-for") || null,
        },
      }).catch(() => null);
      return NextResponse.json({
        success: true,
        data: { stats, queue, recent },
        message: "مقاله از صف انتشار خارج شد",
      });
    }

    // ─── addToQueue: افزودن پیش‌نویسِ بدون نوبت به آخر صف ───
    if (action === "addToQueue") {
      const postId = body.postId as string | undefined;
      if (!postId) {
        return NextResponse.json(
          { success: false, error: "postId الزامی است" },
          { status: 400 }
        );
      }
      const post = await db.blogPost.findUnique({ where: { id: postId } });
      if (!post || !QUEUE_STATUSES.includes(post.status)) {
        return NextResponse.json(
          { success: false, error: "پست صف انتشار یافت نشد" },
          { status: 404 }
        );
      }
      const last = await db.blogPost.findFirst({
        where: { status: { in: QUEUE_STATUSES }, scheduledPublishAt: { not: null } },
        orderBy: { scheduledPublishAt: "desc" },
        select: { scheduledPublishAt: true },
      });
      const now = new Date();
      const hasFuture =
        last?.scheduledPublishAt && new Date(last.scheduledPublishAt) > now;
      const slot = hasFuture
        ? new Date(
            at9am(new Date(last!.scheduledPublishAt as unknown as string)).getTime() +
              intervalDays * DAY_MS
          )
        : at9am(new Date(now.getTime() + DAY_MS));
      const maxOrder = await db.blogPost.findFirst({
        where: { status: { in: QUEUE_STATUSES }, scheduleOrder: { not: null } },
        orderBy: { scheduleOrder: "desc" },
        select: { scheduleOrder: true },
      });
      await db.blogPost.update({
        where: { id: postId },
        data: {
          scheduledPublishAt: slot,
          scheduleOrder: (maxOrder?.scheduleOrder ?? 0) + 1,
        },
      });
      const [stats, queue, recent] = await Promise.all([
        getScheduleStats(),
        getQueue(),
        getRecent(),
      ]);
      return NextResponse.json({
        success: true,
        data: { stats, queue, recent },
        message: "مقاله به انتهای صف انتشار اضافه شد",
      });
    }

    // ─── publishNowOne: انتشار فوری یک مقالهٔ مشخص ───
    if (action === "publishNowOne") {
      const postId = body.postId as string | undefined;
      if (!postId) {
        return NextResponse.json(
          { success: false, error: "postId الزامی است" },
          { status: 400 }
        );
      }
      const post = await db.blogPost.findUnique({ where: { id: postId } });
      if (!post || !QUEUE_STATUSES.includes(post.status)) {
        return NextResponse.json(
          { success: false, error: "پست صف انتشار یافت نشد" },
          { status: 404 }
        );
      }
      // R14-J2 FIX: updateMany با گارد در-صف بودن — اگر کرونِ موازی همین
      // لحظه منتشرشده باشد، دوباره publishedAt بازنویسی نمی‌شود (idempotent).
      const upd = await db.blogPost.updateMany({
        where: { id: postId, status: { in: QUEUE_STATUSES } },
        data: {
          status: "PUBLISHED",
          publishedAt: new Date(),
          scheduledPublishAt: null,
          scheduleOrder: null,
        },
      });
      if (upd.count === 0) {
        return NextResponse.json(
          { success: false, error: "این مقاله همین حالا منتشر/غیرفعال شده است" },
          { status: 409 }
        );
      }
      cacheDeleteByPrefix("blog:");
      // R14-K2: پینگ IndexNow برای مقالهٔ تازه‌منتشرشده (fire-and-forget)
      if (post.slug) notifyIndexNowForSlugs([post.slug]);
      const [stats, queue, recent] = await Promise.all([
        getScheduleStats(),
        getQueue(),
        getRecent(),
      ]);
      await db.platformAuditLog.create({
        data: {
          superAdminId: auth.admin.id,
          action: "BLOG_PUBLISH_NOW",
          entity: "BlogPost",
          entityId: postId,
          ipAddress: req.headers.get("x-forwarded-for") || null,
        },
      });
      return NextResponse.json({
        success: true,
        data: { stats, queue, recent },
        message: "مقاله همین حالا منتشر شد",
      });
    }

    return NextResponse.json(
      { success: false, error: "action نامعتبر است" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Blog scheduler action error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در اجرای عملیات زمان‌بند" },
      { status: 500 }
    );
  }
}
