// ============================================================
// license-countdown.ts — دادهٔ شمارش معکوس هدر داشبورد (v61)
// ============================================================
// درخواست مالک: «اشتراک لایسنس مثل نرم‌افزار حسابداری اقساطی هم بشه؛
// نزدیک پرداخت، هدر داشبورد نشان بده — مثلاً ۷ روز مونده یا اعتبارتون
// تموم بشه یا تا ۷ روز اقساطتون رو پرداخت کنید.»
//
// این ماژول از روی دادهٔ واقعی (لایسنس فعال + طرح اقساطی فعال) یک
// «نزدیک‌ترین رویداد پرداخت» استخراج می‌کند تا ویجت هدر
// (components/dashboard/license-countdown-badge.tsx) با روانشناسی
// دقیق (فوریت + کاهش زیان + شمارهٔ مشخص) نمایشش بدهد:
//
//   ۱) قسطِ عقب‌افتاده        → قرمز — «قسط عقب‌افتاده — همین امروز پرداخت کنید»
//   ۲) قسطِ نزدیک (≤۷ روز)   → کهربایی — «تا X روز قسط Y از Z — مبلغ مشخص»
//   ۳) تریال رو به پایان (≤۷) → «X روز تا پایان دورهٔ رایگان»
//   ۴) لایسنس رو به پایان    → «اعتبار اشتراک: X روز مانده»
//   ۵) هیچ‌کدام → null (هدر تمیز می‌ماند)
// ============================================================

import { db } from "@/lib/db";

export interface InstallmentInfo {
  seq: number; // شمارهٔ قسط جاری (۱-based)
  count: number; // تعداد کل اقساط
  paidCount: number; // اقساط پرداخت‌شده
  amountToman: number; // مبلغ قسط جاری (تومان)
  totalAmountToman: number; // مبلغ کل طرح
  dueDate: string; // ISO سررسید قسط جاری
  daysUntilDue: number; // روز تا سررسید (منفی = عقب‌افتاده)
  overdue: boolean; // آیا از سررسید گذشته؟
  planStatus: string; // وضعیت طرح
  period: string; // yearly | monthly
}

export interface LicenseCountdown {
  kind: "installment" | "trial" | "license" | null;
  days: number; // روز باقی‌مانده (منفی = عقب‌افتاده)
  installment?: InstallmentInfo; // فقط kind === "installment"
  endDate?: string | null; // پایان اعتبار (trial/license)
}

/** روزِ باقی‌مانده تا یک تاریخ (k=0 = امروز، منفی = گذشته) */
export function daysUntil(iso: Date | string | null | undefined): number | null {
  if (!iso) return null;
  try {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return null;
    return Math.ceil((t - Date.now()) / (24 * 60 * 60 * 1000));
  } catch {
    return null;
  }
}

/**
 * استخراج «نزدیک‌ترین رویداد پرداخت» برای هدر داشبورد.
 * ترتیب اولویت: قسط عقب‌افتاده > قسط نزدیک > تریال > انقضای لایسنس.
 */
export async function getLicenseCountdown(input: {
  tenantId: string | null | undefined;
  isTrial: boolean;
  trialEndsAt: Date | string | null;
  activeLicense: { endDate: Date | string | null; source?: string | null } | null;
}): Promise<LicenseCountdown> {
  const { tenantId, isTrial, trialEndsAt, activeLicense } = input;

  // ---------- ۱) طرح اقساطی فعال ----------
  if (tenantId) {
    try {
      const plan = await db.licensePaymentPlan.findFirst({
        where: { tenantId, status: { in: ["ACTIVE", "DEFAULTED"] } },
        orderBy: { createdAt: "desc" },
        include: { installments: { orderBy: { seq: "asc" } } },
      });
      if (plan && plan.installments.length > 0) {
        const unpaid = plan.installments
          .filter((i) => i.status === "PENDING" || i.status === "OVERDUE")
          .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
        const next = unpaid[0];
        if (next) {
          const d = daysUntil(next.dueDate) ?? 0;
          // فقط اگر واقعاً «مهم» است نمایش بده: عقب‌افتاده یا ≤۳۰ روز مانده
          if (d <= 30) {
            const overdue = d < 0 || next.status === "OVERDUE";
            return {
              kind: "installment",
              days: d,
              installment: {
                seq: next.seq,
                count: plan.installmentCount,
                paidCount: plan.paidCount,
                amountToman: next.amountToman,
                totalAmountToman: plan.totalAmountToman,
                dueDate: new Date(next.dueDate).toISOString(),
                daysUntilDue: d,
                overdue,
                planStatus: plan.status,
                period: plan.period,
              },
              endDate: activeLicense?.endDate
                ? new Date(activeLicense.endDate).toISOString()
                : null,
            };
          }
          // قسط جاری دیرتر از ۳۰ روز — به انقضای لایسنس/تریال نگاه کن
        }
      }
    } catch {
      // خطای DB در این دادهٔ جانبی نباید کل status را شکست بدهد
    }
  }

  // ---------- ۲) تریال رو به پایان (فقط ≤۷ روز) ----------
  if (isTrial && trialEndsAt) {
    const d = daysUntil(trialEndsAt);
    if (d !== null && d >= 0 && d <= 7) {
      return {
        kind: "trial",
        days: d,
        endDate: new Date(trialEndsAt).toISOString(),
      };
    }
  }

  // ---------- ۳) لایسنس رو به پایان (≤۱۴ روز) ----------
  if (activeLicense?.endDate) {
    const d = daysUntil(activeLicense.endDate);
    if (d !== null && d >= 0 && d <= 14) {
      return {
        kind: "license",
        days: d,
        endDate: new Date(activeLicense.endDate).toISOString(),
      };
    }
  }

  // ---------- ۴) اتفاق مهمی نیست — هدر تمیز ----------
  return { kind: null, days: 0 };
}
