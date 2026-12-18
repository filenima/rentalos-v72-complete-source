// ============ lib/rental-money.ts — نگهبان سقف مبالغ ریالی ماژول اجاره ============
//
// FIX(W1-a): ستون‌های پولی مدل‌های اجاره (Equipment.purchasePrice و …) طبق
// قرارداد پروژه «Int ریال» هستند — یعنی سقف ۳۲بیتی ۲,۱۴۷,۴۸۳,۶۴۷ ریال.
// SQLite مقدار بزرگ‌تر را در خود ذخیره می‌کند اما Prisma هنگام «خواندن»
// خطای P2023 (does not fit in an INT column) می‌دهد و کل ماژول تجهیزات/
// بهره‌وری سرمایه با 500 از کار می‌افتد. این نگهبان ورودی‌های فرم را قبل
// از نوشتن متوقف می‌کند تا دادهٔ فاسد هرگز وارد دیتابیس نشود.

/** سقف امن مبالغ ریالی برای ستون‌های Int (۲^۳۱ − ۱) */
export const MAX_RIAL_INT = 2_147_483_647;

/**
 * بررسی سقف مبالغ ریالی — اگر هر فیلدی از سقف عبور کند، پیام خطای فارسیِ
 * قابل‌نمایش برمی‌گرداند؛ در غیر این صورت null (یعنی همه سالم).
 * @example
 * const err = validateRentalMoney({ "قیمت خرید": purchasePrice, "نرخ روزانه": dailyRate });
 * if (err) return NextResponse.json({ success: false, error: err }, { status: 400 });
 */
export function validateRentalMoney(
  fields: Record<string, number | null | undefined>
): string | null {
  for (const [label, value] of Object.entries(fields)) {
    if (value == null || Number.isNaN(Number(value))) continue;
    if (Math.trunc(Number(value)) > MAX_RIAL_INT) {
      return `مبلغ «${label}» از سقف مجاز سیستم (${MAX_RIAL_INT.toLocaleString(
        "en-US"
      )} ریال) بیشتر است. لطفاً مقدار کمتری وارد کنید.`;
    }
  }
  return null;
}
