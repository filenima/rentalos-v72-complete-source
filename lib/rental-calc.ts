/* ============================================================
 * lib/rental-calc.ts — مدل محاسبهٔ اجارهٔ عمیق (v59)
 * ============================================================
 * ورودی‌های واقعی بازار اجارهٔ ایران:
 *  • «روز کاری» — پنجشنبه/جمعه (یا انتخابی) و تعطیلات رسمی حساب نمی‌شوند
 *  • «محاسبه از فردا» — روز تحویل (امروز) شمرده نمی‌شود؛ اجاره از فردا شروع می‌شود
 *  • توالی روزانه/هفتگی/ماهانه — نرخ هر پله نسبت به پلهٔ قبل با درصد اضافه می‌شود
 *    (مثال: هفتگی +۵٪ یعنی هفتهٔ دوم ۵٪ گران‌تر از هفتهٔ اول)
 *  • درصد per-دستگاه — هر دستگاه ضریب خاص خودش را دارد (نوسان، اسکافولد قدیمی و…)
 *  • چک‌سام کد ملی و روز هفتهٔ جلالی همهٔ محلی و بدون اینترنت
 * ============================================================ */

import { gregorianToJalali, jalaliToGregorian } from "@/lib/persian";

export interface DeviceRate {
  /** نام دستگاه (مثلاً «ژنراتور ۵۰۰ کاوا») */
  name: string;
  /** نرخ روزانهٔ پایه (تومان) */
  dailyRate: number;
  /** درصد تعدیل این دستگاه نسبت به نرخ پایه — مثبت = گران‌تر */
  percentDelta: number;
  /** تعداد دستگاه */
  qty: number;
}

export interface RentalCalcInput {
  /** بازه — YYYY-MM-DD میلادی (ISO محلی) */
  startDate: string;
  endDate: string;
  /** «امروز حساب نشود؛ اجاره از فردا شروع می‌شود» */
  countFromTomorrow: boolean;
  /** فقط روزهای کاری (پنجشنبه/جمعه تعطیل) */
  businessDaysOnly: boolean;
  /** روزهای تعطیل هفتگی — ۰=شنبه … ۶=جمعه (پیش‌فرض [4,6]؟ نه — پنجشنبه=۴ و جمعه=۶) */
  weekendDays?: number[]; // پیش‌فرض [4, 6]
  /** تعطیلات رسمی — رشته‌های YYYY-MM-DD */
  holidays?: string[];
  /** توالی افزایش نرخ */
  progression: {
    /** هر چه؟ "day" | "week" | "month" */
    unit: "day" | "week" | "month";
    /** درصد افزایش هر پله نسبت به پلهٔ قبل */
    percentPerStep: number;
  };
  /** دستگاه‌ها و ضرایب per-دستگاه */
  devices: DeviceRate[];
  /** درصد شارژ روزهای غیرکاری که اجاره می‌شوند (وقتی businessDaysOnly=false) */
  weekendSurchargePercent?: number;
}

export interface CalcDayRow {
  dateISO: string;
  jalaliLabel: string; // ۱۴۰۴/۰۸/۱۲ — سه‌شنبه
  weekIndex: number; // پلهٔ توالی (۱ مبنا)
  isHoliday: boolean;
  dayFactor: number; // ضریب روز (شارژ آخر هفته)
  deviceName: string;
  rateToman: number; // نرخ مؤثر این روز این دستگاه
}

export interface DeviceSummary {
  name: string;
  qty: number;
  baseDailyRate: number;
  percentDelta: number;
  chargedDays: number;
  totalToman: number;
  avgDailyToman: number;
}

export interface RentalCalcResult {
  totalToman: number;
  totalChargedDays: number; // مجموع روز-دستگاه شمرده‌شده
  skippedWeekend: number;
  skippedHoliday: number;
  spanDays: number; // طول بازهٔ تقویمی
  firstChargedDateISO: string | null;
  devices: DeviceSummary[];
  /** تفکیک روزانهٔ نرخ پایه (بدون per-دستگاه) — برای نمودار */
  timeline: Array<{
    dateISO: string;
    jalaliLabel: string;
    weekIndex: number;
    baseRateToman: number; // نرخ پایه در آن پله
    charged: boolean;
    reason: "" | "weekend" | "holiday" | "before-tomorrow";
  }>;
}

const DAY_MS = 86_400_000;
const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const WEEKDAY_FA = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

function fa(n: number | string): string {
  return String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** ایندکس روز هفتهٔ ایرانی از ISO — ۰=شنبه … ۶=جمعه */
export function persianWeekdayIndex(dateISO: string): number {
  const d = new Date(`${dateISO}T12:00:00`);
  return (d.getDay() + 1) % 7;
}

function jalaliLabel(dateISO: string): string {
  const d = new Date(`${dateISO}T12:00:00`);
  const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const wd = persianWeekdayIndex(dateISO);
  return `${fa(jy)}/${fa(String(jm).padStart(2, "0"))}/${fa(String(jd).padStart(2, "0"))} — ${WEEKDAY_FA[wd]}`;
}

function nextDayISO(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return new Date(d.getTime() + DAY_MS).toISOString().slice(0, 10);
}

/** موتور اصلی — کاملاً محلی و قطعی (بدون API) */
export function computeDeepRental(input: RentalCalcInput): RentalCalcResult {
  const weekend = new Set(input.weekendDays ?? [4, 6]); // پنجشنبه + جمعه
  const holidays = new Set(input.holidays || []);

  // بازهٔ تقویمی
  const start = new Date(`${input.startDate}T12:00:00`);
  const end = new Date(`${input.endDate}T12:00:00`);
  const spanDays = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1
  );

  // اولین روز قابل‌محاسبه — «از فردا» یعنی روز تحویل شمرده نمی‌شود
  let firstISO = input.startDate;
  if (input.countFromTomorrow) firstISO = nextDayISO(firstISO);

  // مرور روزهای بازه
  const timeline: RentalCalcResult["timeline"] = [];
  let skippedWeekend = 0;
  let skippedHoliday = 0;
  const perDayIndex: Array<{ iso: string; weekIndex: number; charged: boolean }> = [];

  let cursor = firstISO;
  let step = Math.pow(1 + input.progression.percentPerStep / 100, 0); // پلهٔ ۱ = نرخ پایه
  let lastPivotISO = firstISO; // آخرین روزی که پله جابه‌جا شد

  const stepOf = (iso: string, unit: "day" | "week" | "month"): number => {
    // فاصلهٔ واحدی از اولین روز شروع → شمارهٔ پله (۱ مبنا)
    const cur = new Date(`${iso}T12:00:00`).getTime();
    const base = new Date(`${firstISO}T12:00:00`).getTime();
    const diffDays = Math.max(0, Math.round((cur - base) / DAY_MS));
    if (unit === "day") return diffDays + 1;
    if (unit === "week") return Math.floor(diffDays / 7) + 1;
    // ماه: تقریب ۳۰.۴۴ روز (ماه شمسی) — برای قیمت‌گذاری کافی و پایدار است
    return Math.floor(diffDays / 30.44) + 1;
  };

  const days: string[] = [];
  for (let i = 0; i < spanDays + 1; i++) {
    if (cursor > input.endDate) break;
    days.push(cursor);
    cursor = nextDayISO(cursor);
  }

  for (const iso of days) {
    const wd = persianWeekdayIndex(iso);
    const isHol = holidays.has(iso);
    let charged = true;
    let reason: "" | "weekend" | "holiday" | "before-tomorrow" = "";

    if (input.countFromTomorrow && iso < nextDayISO(input.startDate)) {
      charged = false;
      reason = "before-tomorrow";
    }
    if (input.businessDaysOnly && charged && weekend.has(wd)) {
      charged = false;
      reason = "weekend";
      skippedWeekend += 1;
    }
    if (charged && isHol) {
      charged = false;
      reason = "holiday";
      skippedHoliday += 1;
    }

    const weekIndex = stepOf(iso, input.progression.unit);
    const weekFactor = Math.pow(1 + input.progression.percentPerStep / 100, weekIndex - 1);
    const dayFactor = !input.businessDaysOnly && weekend.has(wd) && charged
      ? 1 + (input.weekendSurchargePercent || 0) / 100
      : 1;

    timeline.push({
      dateISO: iso,
      jalaliLabel: jalaliLabel(iso),
      weekIndex,
      baseRateToman: Math.round(1), // بعداً پر می‌شود (نرخ پایهٔ واحد = ۱ → × device)
      charged,
      reason,
    });
    perDayIndex.push({ iso, weekIndex, charged });
    void dayFactor;
    void step;
    void lastPivotISO;
  }

  // نرخ پایهٔ هر روز (پله × شارژ آخر هفته) — به نسبت نرخ ۱ تومان
  for (const t of timeline) {
    const dayFactor = !input.businessDaysOnly &&
      weekend.has(persianWeekdayIndex(t.dateISO)) &&
      t.charged
      ? 1 + (input.weekendSurchargePercent || 0) / 100
      : 1;
    const stepFactor = Math.pow(1 + input.progression.percentPerStep / 100, t.weekIndex - 1);
    t.baseRateToman = Math.round(stepFactor * dayFactor * 100) / 100; // ضریب
  }

  // نرخ هر روز = پلهٔ توالی × شارژ آخر هفته (ضریب نسبت به نرخ پایه)
  for (const t of timeline) {
    const dayFactor =
      !input.businessDaysOnly && weekend.has(persianWeekdayIndex(t.dateISO)) && t.charged
        ? 1 + (input.weekendSurchargePercent || 0) / 100
        : 1;
    const stepFactor = Math.pow(1 + input.progression.percentPerStep / 100, t.weekIndex - 1);
    t.baseRateToman = Math.round(stepFactor * dayFactor * 1000) / 1000; // ضریب
  }

  // جمع‌بندی per-دستگاه
  const devices: DeviceSummary[] = [];
  let total = 0;
  let totalChargedDays = 0;

  for (const d of input.devices) {
    const factor = 1 + d.percentDelta / 100;
    let devTotal = 0;
    let devDays = 0;
    for (const t of timeline) {
      if (!t.charged) continue;
      const rate = d.dailyRate * t.baseRateToman * factor;
      devTotal += rate * d.qty;
      devDays += 1;
    }
    total += devTotal;
    totalChargedDays += devDays * d.qty; // روز-دستگاه
    devices.push({
      name: d.name,
      qty: d.qty,
      baseDailyRate: d.dailyRate,
      percentDelta: d.percentDelta,
      chargedDays: devDays,
      totalToman: Math.round(devTotal),
      avgDailyToman: devDays > 0 ? Math.round(devTotal / devDays) : 0,
    });
  }

  // پیش‌نمایش ۴۵ روز اول برای UI (سبک)
  const timelinePreview = timeline.slice(0, 45);

  return {
    totalToman: Math.round(total),
    totalChargedDays,
    skippedWeekend,
    skippedHoliday,
    spanDays,
    firstChargedDateISO: perDayIndex.find((d) => d.charged)?.iso || null,
    devices,
    timeline: timelinePreview,
  };
}

/** چک‌سام کد ملی — اینجا هم بیرون گذاشته می‌شود برای استفادهٔ عمومی */
export function isValidIranNationalId(code: string): boolean {
  if (!/^\d{10}$/.test(code)) return false;
  const d = code.split("").map(Number);
  if (d.every((x) => x === d[0])) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += d[i] * (10 - i);
  const r = sum % 11;
  return (r < 2 && d[9] === r) || (r >= 2 && d[9] === 11 - r);
}

/** تعطیلات رسمی نمونهٔ ۱۴۰۴ (شمسی) — تبدیل به ISO برای ورودی پیش‌فرض UI */
export function sampleHolidays1404ISO(): string[] {
  // چند تعطیل پرتکرار سال ۱۴۰۴ (شمسی) — برای پیش‌فرضِ دموی UI
  const jalali: Array<[number, number, number]> = [
    [1404, 1, 1], // نوروز
    [1404, 1, 2],
    [1404, 1, 3],
    [1404, 1, 12], // روز جمهوری اسلامی
    [1404, 1, 13], // سیزده‌بدر
    [1404, 3, 14], // رحلت امام
    [1404, 3, 15],
    [1404, 11, 22], // پیروزی انقلاب
    [1404, 12, 29], // ملی شدن نفت
  ];
  return jalali.map(([y, m, dd]) => {
    const [gy, gm, gd] = jalaliToGregorian(y, m, dd);
    return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
  });
}
