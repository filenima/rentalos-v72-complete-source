/**
 * scripts/activate-blog-queue-v6.ts — فعال‌سازی صف انتشار واقعی (W1-d)
 * ===========================================================================
 * مشکل مالک: «هیچ مقاله‌ای در صف انتشار (صف انتشار) نیست — باید باشد».
 * بانک پر است (۵۰۰+ مقاله) اما همهٔ نوبت‌دارها وضعیت DRAFT دارند؛ هیچ پستی
 * «SCHEDULED» نیست و صف از بیرون خالی به نظر می‌رسید.
 *
 * این اسکریپت (idempotent):
 *   ۱) ۲۵ پیش‌نویسِ آماده (نوبت‌دار + خوش‌ساخت: متا/خلاصه/محتوای کافی) را
 *      انتخاب می‌کند — همان‌هایی که ابتدای صف‌اند (قدیمی‌ترین نوبت).
 *   ۲) وضعیت‌شان را به SCHEDULED (زمان‌بندی‌شدهٔ رسمی) تغییر می‌دهد.
 *   ۳) نوبت‌ها را بازتوزیع می‌کند: از فردا ساعت ۹:۰۰ صبح تهران، هر روز ۱ مقاله
 *      برای ۲۵ روز آینده.
 *   ۴) اگر قبلاً ۲۵ پست SCHEDULED وجود داشته باشد، هیچ تغییری نمی‌دهد (skip).
 *
 * منطق مشترک با API: lib/blog-scheduler.ts → activateQueue()
 * اجرا: bunx tsx scripts/activate-blog-queue-v6.ts
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const TEHRAN_OFFSET_MIN = 210; // +03:30 — بدون DST از ۱۴۰۱

/** فردا ساعت ۹:۰۰ صبح به وقت تهران */
function nextRunAt9am(): Date {
  const shifted = new Date(Date.now() + TEHRAN_OFFSET_MIN * 60_000);
  shifted.setUTCDate(shifted.getUTCDate() + 1);
  shifted.setUTCHours(9, 0, 0, 0);
  return new Date(shifted.getTime() - TEHRAN_OFFSET_MIN * 60_000);
}

async function main() {
  const TARGET = 25;

  const existing = await db.blogPost.count({ where: { status: "SCHEDULED" } });
  const need = Math.max(0, TARGET - existing);

  console.log("— activate-blog-queue v6 —");
  console.log(
    `پست‌های SCHEDULED فعلی: ${existing} | هدف: ${TARGET} | نیاز: ${need}`
  );

  if (need === 0) {
    const range = await db.blogPost.findMany({
      where: { status: "SCHEDULED" },
      orderBy: { scheduledPublishAt: "asc" },
      select: { scheduledPublishAt: true, title: true },
    });
    console.log("صف از قبل فعال است — تغییری لازم نیست (idempotent skip).");
    console.log(
      `بازهٔ نوبت‌ها: ${range[0]?.scheduledPublishAt?.toISOString()} تا ${
        range[range.length - 1]?.scheduledPublishAt?.toISOString()
      }`
    );
    return;
  }

  // کاندیدها: پیش‌نویس‌های نوبت‌دار — قدیمی‌ترین نوبت اول (ابتدای صف)
  const candidates = await db.blogPost.findMany({
    where: { status: "DRAFT", scheduledPublishAt: { not: null } },
    orderBy: [{ scheduledPublishAt: "asc" }, { scheduleOrder: "asc" }],
    select: { id: true, title: true, excerpt: true, metaTitle: true, content: true },
  });

  const wellFormed = candidates.filter(
    (p) =>
      (p.content?.length ?? 0) >= 800 &&
      (p.excerpt?.trim().length ?? 0) > 0 &&
      (p.metaTitle?.trim().length ?? 0) > 0
  );
  const pool = wellFormed.length >= need ? wellFormed : candidates;
  const picked = pool.slice(0, need);

  if (picked.length === 0) {
    console.error("هیچ پیش‌نویس نوبت‌داری برای فعال‌سازی یافت نشد.");
    process.exit(1);
  }

  const DAY_MS = 24 * 60 * 60 * 1000;
  const base = nextRunAt9am();
  let activated = 0;

  for (let i = 0; i < picked.length; i++) {
    const slot = new Date(base.getTime() + i * DAY_MS);
    await db.blogPost.updateMany({
      where: { id: picked[i].id, status: "DRAFT" },
      data: {
        status: "SCHEDULED",
        scheduledPublishAt: slot,
        scheduleOrder: existing + i + 1,
      },
    });
    activated++;
    console.log(
      `  [${existing + i + 1}] ${picked[i].title.slice(0, 60)} → ${slot.toISOString()}`
    );
  }

  const totalScheduled = await db.blogPost.count({ where: { status: "SCHEDULED" } });
  const groups = await db.blogPost.groupBy({ by: ["status"], _count: { _all: true } });

  console.log("\n— نتیجه —");
  console.log(`فعال‌شده در این اجرا: ${activated}`);
  console.log(`کل SCHEDULED: ${totalScheduled}`);
  console.log(
    `بازهٔ انتشار: ${base.toISOString()} تا ${new Date(
      base.getTime() + (picked.length - 1) * DAY_MS
    ).toISOString()} (۱ در روز)`
  );
  console.log(
    "آمار کل:",
    groups.map((g) => `${g.status}=${g._count._all}`).join(" | ")
  );
}

main()
  .catch((e) => {
    console.error("خطا:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
