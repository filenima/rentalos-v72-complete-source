/**
 * set-session-90d.ts — تنظیم مهلت نشست روی ۹۰ روز (SESSION-90D)
 * ===========================================================================
 * نیازمندی کاربر: «نشست بعد از ورود نباید تا ۹۰ روز منقضی شود» (قبلاً ۷ روز).
 *
 * این اسکریپت مقدار SystemSettings کلید `session_timeout_days` را روی "90"
 * قرار می‌دهد (idempotent — اجرای چندباره بی‌ضرر است و همیشه همان نتیجه
 * را می‌دهد). پیش‌فرض کد در lib/system-settings.ts هم به ۹۰ روز تغییر کرده،
 * پس این اسکریپت برای نصب‌های موجودی است که هنوز مقدار قدیمی (یا هیچ
 * مقداری) در DB ندارند.
 *
 * اجرا: bun run scripts/set-session-90d.ts
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// باید با SETTING_KEYS.SESSION_TIMEOUT_DAYS در lib/system-settings.ts یکی باشد
const SESSION_TIMEOUT_DAYS_KEY = "session_timeout_days";
const TARGET_DAYS = "90";

async function main() {
  const before = await db.systemSettings.findUnique({
    where: { key: SESSION_TIMEOUT_DAYS_KEY },
  });
  console.log(
    before
      ? `[before] ${SESSION_TIMEOUT_DAYS_KEY} = "${before.value}"`
      : `[before] ${SESSION_TIMEOUT_DAYS_KEY} تنظیم نشده (پیش‌فرض کد اعمال می‌شود)`
  );

  // upsert idempotent — مقدار همیشه "90" می‌شود (چه نباشد، چه قدیمی باشد)
  const after = await db.systemSettings.upsert({
    where: { key: SESSION_TIMEOUT_DAYS_KEY },
    update: { value: TARGET_DAYS },
    create: { key: SESSION_TIMEOUT_DAYS_KEY, value: TARGET_DAYS },
  });

  console.log(`[after]  ${SESSION_TIMEOUT_DAYS_KEY} = "${after.value}" (updatedAt: ${after.updatedAt.toISOString()})`);

  if (after.value === TARGET_DAYS) {
    console.log("OK — نشست کاربران از این پس ۹۰ روز اعتبار دارد.");
  } else {
    throw new Error(`مقدار مورد انتظار "${TARGET_DAYS}" نیست — "${after.value}"`);
  }
}

main()
  .catch((err) => {
    console.error("FAILED:", err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
