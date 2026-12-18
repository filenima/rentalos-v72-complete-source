// ============================================================================
// instrumentation.ts — قلاب بوت Next.js 16 (R15)
// ----------------------------------------------------------------------------
// در هر شروعِ سرور (dev / production) یک‌بار اجرا می‌شود. کارهای بوت:
//  ۱) بیمهٔ بانک مقالات بلاگ: اگر جدول BlogPost خالی بود و فایل پشتیبان
//     bundled (db/blog-backup.json.gz) موجود بود، همهٔ مقالات خودکار
//     بازگردانی می‌شوند — پنل «مدیریت وبلاگ» دیگر هیچ‌وقت خالی نیست، حتی
//     روی استقرارِ تازه با DB خالی (درخواست سه‌راندی مالک).
// ============================================================================

export async function register() {
  // فقط runtime Node (نه edge) — Prisma/SQLite اینجاست
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // FIX(v4-admin): بازگردانی بکاف معلق — باید «قبل» از هر اتصال Prisma اعمال شود
  try {
    const { applyPendingRestore } = await import("@/lib/backup");
    const msg = await applyPendingRestore();
    if (msg) console.info(msg);
  } catch (e) {
    console.warn("[instrumentation] restore check failed:", e instanceof Error ? e.message : e);
  }

  try {
    const { blogAutoRestore } = await import("@/lib/blog-auto-restore");
    const result = await blogAutoRestore();
    if (!result.skipped) {
      console.info(`[instrumentation] blog auto-restore: ${result.restored} مقاله`);
    } else if (result.error && process.env.NODE_ENV === "development") {
      // در dev لاگ کوتاه؛ در production سکوت (بوت نباید نویز بدهد)
      console.info(`[instrumentation] blog auto-restore skipped (${result.error})`);
    }
  } catch (e) {
    // هرگز بوت را نشکن — بیمه اختیاری است
    console.warn(
      "[instrumentation] blog auto-restore failed (non-blocking):",
      e instanceof Error ? e.message : String(e)
    );
  }
}
