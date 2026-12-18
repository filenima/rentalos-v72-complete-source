"use client";

/**
 * RentalPricingCalculator — ماشین‌حساب قیمت‌گذاری اجاره تجهیزات (Task 6 — ارتقایافته)
 * ============================================================================
 * نرخ روزانه/هفتگی/ماهانهٔ اجاره را با «فرمول شش‌عاملی» محاسبه می‌کند:
 *   ۱) استهلاک ماهانه = قیمت خرید ÷ عمر مفید
 *   ۲) روزهای اجاره در ماه = ۳۰ × نرخ استفاده
 *   ۳) هزینهٔ کامل هر روز اجاره = استهلاک روزانه + سربار روزانه
 *   ۴) نگهداری و تعمیرات (٪ از درآمد)
 *   ۵) حاشیهٔ سود هدف (٪ از درآمد)
 *   ۶) نرخ روزانه = ۳ ÷ (۱ − ۴ − ۵)
 *
 * به‌علاوه: نرخ هفتگی (تخفیف ۱۰٪)، نرخ ماهانه (تخفیف ۲۵٪)، روزهای سربه‌سر
 * در ماه، سود سالانهٔ تخمینی، نرخ فصل اوج/فصل مرده (فصلی‌بودن بازار)،
 * نمودار درآمد-هزینه-سود ماهانه و نمودار حساسیت نرخ به نرخ استفاده.
 * همهٔ محاسبات در مرورگر — بدون ارسال داده.
 */

import * as React from "react";
import {
  ArrowLeft,
  Banknote,
  CalendarClock,
  CalendarDays,
  Coins,
  Gauge,
  PiggyBank,
  Scale,
  Sun,
  Tag,
  TrendingUp,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toPersianDigits, formatCompactToman, formatNumber } from "@/lib/persian";
import {
  faDecimal,
  BreakdownRow,
  CopyResultButton,
  HeroResultCard,
  PrintResultButton,
  ResetButton,
  ToolDisclaimer,
  ToolGroupTitle,
  ToolInput,
  ToolSlider,
  ToolStat,
} from "@/components/calculators/tool-ui";
import { CHART_COLORS, ChartFrame, ToolBarChart, ToolComposedChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* ثابت‌ها و پیش‌فرض‌ها                                                  */
/* ------------------------------------------------------------------ */

const DAYS_PER_MONTH = 30;
const WEEKLY_DISCOUNT = 0.1; // تخفیف قرارداد هفتگی
const MONTHLY_DISCOUNT = 0.25; // تخفیف قرارداد ماهانه
const MIN_KEEP_SHARE = 0.05; // حداقل سهم درآمد که هزینه‌ها را می‌پوشاند (۵٪)

const DEFAULTS = {
  purchasePrice: 500_000_000,
  lifetimeMonths: 60,
  utilizationPct: 55,
  maintenancePct: 12,
  overheadMonthly: 8_000_000,
  targetMarginPct: 35,
  seasonBoostPct: 20,
  seasonDropPct: 15,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

/* ------------------------------------------------------------------ */
/* منطق محاسبه                                                          */
/* ------------------------------------------------------------------ */

interface PricingInput {
  purchasePrice: number;
  lifetimeMonths: number;
  utilizationPct: number;
  maintenancePct: number;
  overheadMonthly: number;
  targetMarginPct: number;
  seasonBoostPct: number;
  seasonDropPct: number;
}

interface PricingResult {
  monthlyDepreciation: number;
  rentedDaysPerMonth: number;
  depreciationPerDay: number;
  overheadPerDay: number;
  costPerDay: number;
  keepShare: number;
  pricingMultiplier: number;
  dailyRate: number;
  weeklyRate: number;
  monthlyRate: number;
  peakDailyRate: number;
  offPeakDailyRate: number;
  breakevenDays: number;
  monthlyRevenue: number;
  monthlyCost: number;
  monthlyProfit: number;
  annualProfit: number;
  realizedMarginPct: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computePricing(i: PricingInput): PricingResult {
  const utilization = clamp(i.utilizationPct, 1, 100) / 100;
  const maintenance = clamp(i.maintenancePct, 0, 90) / 100;
  const targetMargin = clamp(i.targetMarginPct, 0, 90) / 100;
  const seasonBoost = clamp(i.seasonBoostPct, 0, 100) / 100;
  const seasonDrop = clamp(i.seasonDropPct, 0, 80) / 100;

  const lifetime = Math.max(1, i.lifetimeMonths);
  const rentedDays = Math.max(1, DAYS_PER_MONTH * utilization);

  const monthlyDepreciation = i.purchasePrice / lifetime;
  const depreciationPerDay = monthlyDepreciation / rentedDays;
  const overheadPerDay = i.overheadMonthly / rentedDays;
  const costPerDay = depreciationPerDay + overheadPerDay;

  // سهمی از هر تومان درآمد که بعد از نگهداری و حاشیهٔ هدف برای هزینه‌ها می‌ماند
  const keepShare = Math.max(MIN_KEEP_SHARE, 1 - maintenance - targetMargin);
  const dailyRate = costPerDay / keepShare;

  const weeklyRate = dailyRate * 7 * (1 - WEEKLY_DISCOUNT);
  const monthlyRate = dailyRate * DAYS_PER_MONTH * (1 - MONTHLY_DISCOUNT);

  // نرخ فصلی: اوج تقاضا بالاتر، فصل مرده با تخفیف برای پرکردن روزهای خالی
  const peakDailyRate = dailyRate * (1 + seasonBoost);
  const offPeakDailyRate = dailyRate * (1 - seasonDrop);

  // سربه‌سر: درآمد روزهای اجاره بعد از کسر نگهداری = استهلاک + سربار
  const breakevenDays = (monthlyDepreciation + i.overheadMonthly) / (dailyRate * (1 - maintenance));

  const monthlyRevenue = dailyRate * rentedDays;
  const monthlyCost = monthlyDepreciation + i.overheadMonthly + monthlyRevenue * maintenance;
  const monthlyProfit = monthlyRevenue - monthlyCost;

  return {
    monthlyDepreciation,
    rentedDaysPerMonth: rentedDays,
    depreciationPerDay,
    overheadPerDay,
    costPerDay,
    keepShare,
    pricingMultiplier: 1 / keepShare,
    dailyRate,
    weeklyRate,
    monthlyRate,
    peakDailyRate,
    offPeakDailyRate,
    breakevenDays,
    monthlyRevenue,
    monthlyCost,
    monthlyProfit,
    annualProfit: monthlyProfit * 12,
    realizedMarginPct: monthlyRevenue > 0 ? (monthlyProfit / monthlyRevenue) * 100 : 0,
  };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function RentalPricingCalculator() {
  const [purchasePrice, setPurchasePrice] = React.useState(DEFAULTS.purchasePrice);
  const [lifetimeMonths, setLifetimeMonths] = React.useState(DEFAULTS.lifetimeMonths);
  const [utilizationPct, setUtilizationPct] = React.useState(DEFAULTS.utilizationPct);
  const [maintenancePct, setMaintenancePct] = React.useState(DEFAULTS.maintenancePct);
  const [overheadMonthly, setOverheadMonthly] = React.useState(DEFAULTS.overheadMonthly);
  const [targetMarginPct, setTargetMarginPct] = React.useState(DEFAULTS.targetMarginPct);
  const [seasonBoostPct, setSeasonBoostPct] = React.useState(DEFAULTS.seasonBoostPct);
  const [seasonDropPct, setSeasonDropPct] = React.useState(DEFAULTS.seasonDropPct);

  const r = React.useMemo(
    () =>
      computePricing({
        purchasePrice,
        lifetimeMonths,
        utilizationPct,
        maintenancePct,
        overheadMonthly,
        targetMarginPct,
        seasonBoostPct,
        seasonDropPct,
      }),
    [purchasePrice, lifetimeMonths, utilizationPct, maintenancePct, overheadMonthly, targetMarginPct, seasonBoostPct, seasonDropPct]
  );

  const reset = React.useCallback(() => {
    setPurchasePrice(DEFAULTS.purchasePrice);
    setLifetimeMonths(DEFAULTS.lifetimeMonths);
    setUtilizationPct(DEFAULTS.utilizationPct);
    setMaintenancePct(DEFAULTS.maintenancePct);
    setOverheadMonthly(DEFAULTS.overheadMonthly);
    setTargetMarginPct(DEFAULTS.targetMarginPct);
    setSeasonBoostPct(DEFAULTS.seasonBoostPct);
    setSeasonDropPct(DEFAULTS.seasonDropPct);
  }, []);

  /* حساسیت نرخ روزانه به نرخ استفاده — سناریوهای ۳۰ تا ۹۰٪ */
  const sensitivityData = React.useMemo(() => {
    return [30, 40, 50, 60, 70, 80, 90].map((u) => {
      const res = computePricing({
        purchasePrice,
        lifetimeMonths,
        utilizationPct: u,
        maintenancePct,
        overheadMonthly,
        targetMarginPct,
        seasonBoostPct,
        seasonDropPct,
      });
      return {
        name: `${toPersianDigits(u)}٪`,
        "نرخ روزانه": Math.round(res.dailyRate),
        "سود ماهانه": Math.round(res.monthlyProfit),
      };
    });
  }, [purchasePrice, lifetimeMonths, maintenancePct, overheadMonthly, targetMarginPct, seasonBoostPct, seasonDropPct]);

  const monthlyData = [
    {
      name: "ماه عادی",
      درآمد: Math.round(r.monthlyRevenue),
      هزینه: Math.round(r.monthlyCost),
      سود: Math.round(r.monthlyProfit),
    },
  ];

  const copyText = React.useCallback(
    () =>
      [
        "نتیجهٔ ماشین‌حساب قیمت‌گذاری اجاره — رنتال",
        `نرخ روزانهٔ پیشنهادی: ${formatNumber(Math.round(r.dailyRate))} تومان`,
        `نرخ روزانهٔ فصل اوج (${toPersianDigits(seasonBoostPct)}٪+): ${formatNumber(Math.round(r.peakDailyRate))} تومان`,
        `نرخ روزانهٔ فصل مرده (${toPersianDigits(seasonDropPct)}٪−): ${formatNumber(Math.round(r.offPeakDailyRate))} تومان`,
        `نرخ هفتگی (تخفیف ${toPersianDigits(10)}٪): ${formatNumber(Math.round(r.weeklyRate))} تومان`,
        `نرخ ماهانه (تخفیف ${toPersianDigits(25)}٪): ${formatNumber(Math.round(r.monthlyRate))} تومان`,
        `روزهای سربه‌سر در ماه: ${faDecimal(r.breakevenDays, 1)} روز از ${toPersianDigits(DAYS_PER_MONTH)} روز`,
        `درآمد ماهانه: ${formatCompactToman(r.monthlyRevenue)} · هزینهٔ ماهانه: ${formatCompactToman(r.monthlyCost)}`,
        `سود تخمینی سالانه: ${formatCompactToman(r.annualProfit)}`,
        `فرمول: استهلاک روزانه ${formatNumber(Math.round(r.depreciationPerDay))} + سربار روزانه ${formatNumber(Math.round(r.overheadPerDay))} تومان ÷ سهم ${toPersianDigits(Math.round(r.keepShare * 100))}٪`,
      ].join("\n"),
    [r, seasonBoostPct, seasonDropPct]
  );

  // نسبت روزهای سربه‌سر به روزهای تقویمی ماه
  const breakevenShare = Math.min(1, r.breakevenDays / DAYS_PER_MONTH);
  const profitable = r.monthlyProfit > 0;

  return (
    <section
      id="rental-pricing"
      aria-label="ماشین‌حساب قیمت‌گذاری اجاره تجهیزات"
      className="relative overflow-hidden border-y border-border bg-muted/30 py-10 sm:py-14"
    >
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-24 right-[10%] h-56 w-56 rounded-full bg-primary/[0.05] blur-3xl" />
        <div className="absolute bottom-0 left-[5%] h-64 w-64 rounded-full bg-emerald-500/[0.04] blur-3xl" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* ------------- ورودی‌ها ------------- */}
          <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm lg:col-span-3">
            <CardContent className="space-y-6 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Tag className="h-4 w-4 text-primary" />
                  مشخصات تجهیز و بازار شما
                </h3>
                <ResetButton onClick={reset} />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>۱. تجهیز</ToolGroupTitle>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ToolInput
                    label="قیمت خرید تجهیز"
                    hint="بهای تمام‌شدهٔ خرید و راه‌اندازی دستگاه — همان که در دفتر دارایی‌ها ثبت می‌کنید."
                    value={purchasePrice}
                    onChange={setPurchasePrice}
                    min={1_000_000}
                    max={10_000_000_000}
                    step={10_000_000}
                    unit="تومان"
                    icon={Banknote}
                  />
                  <ToolInput
                    label="عمر مفید (ماه)"
                    hint="از خرید تا کنار گذاشتن تجهیز — لیفتراک معمولاً ۸ تا ۱۲ سال (۹۶ تا ۱۴۴ ماه)، دوربین حرفه‌ای ۳ تا ۵ سال."
                    value={lifetimeMonths}
                    onChange={setLifetimeMonths}
                    min={6}
                    max={240}
                    step={6}
                    unit="ماه"
                    icon={CalendarDays}
                  />
                </div>
              </div>

              <div className="space-y-5">
                <ToolGroupTitle>۲. بهره‌بری و هزینه‌ها</ToolGroupTitle>
                <ToolSlider
                  label="نرخ استفاده (٪ روزهای اجاره ماه)"
                  hint="از هر ۳۰ روز ماه، چند روز دستگاه اجاره می‌رود؟ نرخ ۵۰–۶۰٪ برای یک ناوگان سالم عادی است؛ زیر ۳۰٪ یعنی سرمایهٔ خوابیده."
                  value={utilizationPct}
                  onChange={setUtilizationPct}
                  min={5}
                  max={100}
                  step={5}
                  icon={Gauge}
                  formatValue={(v) => `${toPersianDigits(v)}٪ (≈ ${faDecimal((v / 100) * DAYS_PER_MONTH, 0)} روز)`}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ToolInput
                    label="نگهداری و تعمیرات (٪ از درآمد)"
                    hint="سهم سرویس دوره‌ای، لاستیک و قطعهٔ مصرفی از درآمد همین تجهیز — در صنعت اجاره معمولاً ۸ تا ۱۵ درصد."
                    value={maintenancePct}
                    onChange={setMaintenancePct}
                    min={0}
                    max={60}
                    step={1}
                    unit="٪"
                    icon={Wrench}
                  />
                  <ToolInput
                    label="سربار ماهانهٔ تخصیصی"
                    hint="بخشی از اجارهٔ انبار، بیمه، نیروی اداری و حمل که به‌طور منطقی به این دستگاه تخصیص می‌یابد."
                    value={overheadMonthly}
                    onChange={setOverheadMonthly}
                    min={0}
                    max={200_000_000}
                    step={500_000}
                    unit="تومان"
                    icon={Coins}
                  />
                </div>
                <ToolSlider
                  label="حاشیهٔ سود هدف (٪ از درآمد)"
                  hint="سودی که از هر تومان اجاره می‌خواهید بماند، بعد از هزینه‌ها — قبل از مالیات. ۲۵ تا ۴۰ درصد برای اجاره تجهیزات رایج است."
                  value={targetMarginPct}
                  onChange={setTargetMarginPct}
                  min={0}
                  max={80}
                  step={1}
                  icon={Scale}
                  formatValue={(v) => `${toPersianDigits(v)}٪`}
                />
              </div>

              <div className="space-y-5">
                <ToolGroupTitle>۳. فصلی‌بودن بازار شما</ToolGroupTitle>
                <ToolSlider
                  label="افزایش نرخ فصل اوج تقاضا"
                  hint="در پیک تقاضا (مثلاً بهار برای ساخت‌وساز، تیر برای رویدادها) چند درصد بالاتر از نرخ عادی بگیرید؟ رواج بازار: ۱۰ تا ۳۰٪."
                  value={seasonBoostPct}
                  onChange={setSeasonBoostPct}
                  min={0}
                  max={60}
                  step={5}
                  icon={Sun}
                  formatValue={(v) => `+${toPersianDigits(v)}٪`}
                />
                <ToolSlider
                  label="کاهش نرخ فصل مرده"
                  hint="در فصل کم‌تقاضا چند درصد تخفیف بدهید تا روزهای خالی پر شود؟ روزِ اجاره‌شده با نرخ پایین بهتر از روز خالی است — رواج بازار: ۱۰ تا ۲۰٪."
                  value={seasonDropPct}
                  onChange={setSeasonDropPct}
                  min={0}
                  max={50}
                  step={5}
                  icon={CalendarClock}
                  formatValue={(v) => `−${toPersianDigits(v)}٪`}
                />
              </div>

              <ToolDisclaimer>
                <strong className="text-foreground">فرض‌های شفاف:</strong> ماه تجاری ۳۰ روز در نظر گرفته شده؛
                قرارداد هفتگی {toPersianDigits(10)}٪ و قرارداد ماهانه {toPersianDigits(25)}٪ تخفیف نرخ روزانه
                می‌گیرد (مداول بازار). محاسبهٔ استهلاک خط مستقیم است و مالیات/بهرهٔ تسهیلات را شامل نمی‌شود —
                این ابزار تخمینی آموزشی است و جایگزین مشاورهٔ مالی نیست. نرخ فصلی، نرخ عادی را در اوج/کم‌تقاضا
                جابه‌جا می‌کند و هزینهٔ نگهداری را ثابت فرض می‌کند.
              </ToolDisclaimer>
            </CardContent>
          </Card>

          {/* ------------- نتایج ------------- */}
          <div className="space-y-4 lg:col-span-2">
            <HeroResultCard
              label="نرخ روزانهٔ پیشنهادی اجاره"
              value={formatNumber(Math.round(r.dailyRate))}
              unit="تومان"
              tone="primary"
              badge={
                <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                  معادل {formatCompactToman(r.dailyRate)} در روز
                </Badge>
              }
              sub={
                <>
                  با حاشیهٔ هدف {toPersianDigits(targetMarginPct)}٪ و نرخ استفادهٔ{" "}
                  {toPersianDigits(utilizationPct)}٪ — نتیجه با تغییر ورودی‌ها زنده به‌روز می‌شود.
                </>
              }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ToolStat
                label="نرخ هفتگی (۷ روزه)"
                value={`${formatNumber(Math.round(r.weeklyRate))}`}
                sub={`با تخفیف ${toPersianDigits(10)}٪ نرخ روزانه`}
                icon={CalendarDays}
                tone="primary"
              />
              <ToolStat
                label="نرخ ماهانه (۳۰ روزه)"
                value={`${formatNumber(Math.round(r.monthlyRate))}`}
                sub={`با تخفیف ${toPersianDigits(25)}٪ نرخ روزانه`}
                icon={CalendarClock}
                tone="primary"
              />
              <ToolStat
                label="نرخ روزانهٔ فصل اوج"
                value={formatNumber(Math.round(r.peakDailyRate))}
                sub={`نرخ عادی + ${toPersianDigits(seasonBoostPct)}٪ در پیک تقاضا`}
                icon={Sun}
                tone="amber"
              />
              <ToolStat
                label="نرخ روزانهٔ فصل مرده"
                value={formatNumber(Math.round(r.offPeakDailyRate))}
                sub={`نرخ عادی − ${toPersianDigits(seasonDropPct)}٪ برای پرکردن روزهای خالی`}
                icon={CalendarClock}
                tone="default"
              />
              <ToolStat
                label="روزهای سربه‌سر در ماه"
                value={`${faDecimal(r.breakevenDays, 1)} روز`}
                sub={`شما روی ${faDecimal(r.rentedDaysPerMonth, 1)} روز اجاره هستید`}
                icon={Gauge}
                tone={profitable ? "emerald" : "rose"}
              />
              <ToolStat
                label="سود تخمینی سالانه"
                value={formatCompactToman(r.annualProfit)}
                sub={`سود ماهانهٔ همین تجهیز: ${formatCompactToman(r.monthlyProfit)}`}
                icon={TrendingUp}
                tone={profitable ? "emerald" : "rose"}
              />
            </div>

            {/* نمودار درآمد-هزینه-سود ماه عادی */}
            <ChartFrame
              title="درآمد، هزینه و سود ماه عادی"
              hint="هزینه = استهلاک + سربار تخصیصی + سهم نگهداری از درآمد — اگر ستون سود منفی شود، حاشیهٔ هدف یا نرخ استفاده را اصلاح کنید."
            >
              <ToolBarChart
                data={monthlyData}
                xKey="name"
                height={200}
                yToman
                legend
                series={[
                  { key: "درآمد", name: "درآمد ماه", color: CHART_COLORS.primary },
                  { key: "هزینه", name: "هزینهٔ کامل", color: CHART_COLORS.amber },
                  { key: "سود", name: "سود ناخالص", color: r.monthlyProfit >= 0 ? CHART_COLORS.teal : CHART_COLORS.rose },
                ]}
              />
            </ChartFrame>

            {/* نمودار حساسیت نرخ به نرخ استفاده */}
            <ChartFrame
              title="حساسیت نرخ و سود به نرخ استفاده"
              hint="اگر نرخ استفاده‌تان تغییر کند، نرخ روزانهٔ سودآور چقدر می‌شود؟ نوار زمردی نرخ لازم، خط نارنجی سود ماهانه — با همان ورودی‌های فعلی."
            >
              <ToolComposedChart
                data={sensitivityData}
                xKey="name"
                height={250}
                yToman
                series={[
                  { key: "نرخ روزانه", name: "نرخ روزانهٔ لازم", color: CHART_COLORS.primary },
                  { key: "سود ماهانه", name: "سود ماهانه", color: CHART_COLORS.amber, kind: "line" },
                ]}
              />
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                هرچه نرخ استفاده بالاتر، استهلاک و سربار روی روزهای بیشتری پخش می‌شود و نرخِ لازم پایین می‌آید —
                دستگاهِ پرکار، اجازه می‌دهد ارزان‌تر از رقیب باشید و هنوز سود کنید.
              </p>
            </ChartFrame>

            {/* فرمول شش‌عاملی */}
            <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4 sm:p-5">
                <h4 className="text-xs font-bold text-foreground">تفکیک فرمول شش‌عاملی</h4>
                <div className="mt-3 space-y-2.5">
                  <BreakdownRow
                    label={`۱. استهلاک روز (${toPersianDigits(30)} روز ÷ ${toPersianDigits(Math.round(r.rentedDaysPerMonth))} روز اجاره)`}
                    value={`${formatNumber(Math.round(r.depreciationPerDay))} ت`}
                    share={r.depreciationPerDay / r.costPerDay}
                    tone="bg-primary"
                  />
                  <BreakdownRow
                    label="۲. سربار تخصیصی روز"
                    value={`${formatNumber(Math.round(r.overheadPerDay))} ت`}
                    share={r.overheadPerDay / r.costPerDay}
                    tone="bg-emerald-500"
                  />
                  <div className="flex items-center justify-between border-t border-dashed border-border pt-2 text-[11px]">
                    <span className="font-bold text-foreground">۳. هزینهٔ کامل هر روز اجاره</span>
                    <span className="font-bold tabular-nums text-foreground">
                      {formatNumber(Math.round(r.costPerDay))} تومان
                    </span>
                  </div>
                  <BreakdownRow
                    label="۴. نگهداری و تعمیرات (از درآمد)"
                    value={`${toPersianDigits(maintenancePct)}٪`}
                    share={maintenancePct / 100}
                    tone="bg-amber-500"
                  />
                  <BreakdownRow
                    label="۵. حاشیهٔ سود هدف (از درآمد)"
                    value={`${toPersianDigits(targetMarginPct)}٪`}
                    share={targetMarginPct / 100}
                    tone="bg-teal-500"
                  />
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-[11px] leading-relaxed text-foreground">
                    <strong>۶. نرخ روزانه = ۳ ÷ (۱ − ۴ − ۵)</strong> — یعنی{" "}
                    {formatNumber(Math.round(r.costPerDay))} ÷{" "}
                    {toPersianDigits(Math.round(r.keepShare * 100))}٪ (ضریب{" "}
                    {faDecimal(r.pricingMultiplier, 2)}) ={" "}
                    <strong className="text-primary">{formatNumber(Math.round(r.dailyRate))} تومان</strong>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-dashed border-border pt-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">
                      روزهای سربه‌سر از {toPersianDigits(DAYS_PER_MONTH)} روز ماه
                    </span>
                    <span className="font-bold tabular-nums text-foreground">
                      {faDecimal(r.breakevenDays, 1)} روز
                    </span>
                  </div>
                  <div className="relative h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-[width] duration-500"
                      style={{ width: `${Math.max(2, breakevenShare * 100)}%` }}
                    />
                    <span
                      className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-primary"
                      style={{ right: `${Math.min(100, (r.rentedDaysPerMonth / DAYS_PER_MONTH) * 100)}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    خط عمودی = نرخ استفادهٔ فعلی شما ({faDecimal(r.rentedDaysPerMonth, 1)} روز).
                    اگر خط عمودی جلوتر از نوار کهربایی باشد، این تجهیز با فرض‌های فعلی سودده است.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* اکشن‌ها */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]"
                asChild
              >
                <Link href="/pricing" prefetch={false}>
                  قیمت‌ها را خودکار حساب کنید — تریال ۷ روزه
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
              <CopyResultButton buildText={copyText} />
              <PrintResultButton />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
