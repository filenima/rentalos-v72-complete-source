"use client";

/**
 * RentalRoiCalculator — ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای (Task 6)
 * ============================================================================
 * تصمیم «این دستگاه را بخرم یا نه؟» را عددی می‌کند:
 *   • سود نقدی ماهانه = درآمد × (۱ − هزینهٔ عملیاتی) − سربار ماهانهٔ تخصیصی
 *   • دورهٔ بازگشت (ماه) = (خرید − ارزش اسقاط) ÷ سود نقدی ماهانه
 *   • بازدهی سالانه (٪) = سود نقدی سالانه ÷ سرمایهٔ به‌کار‌رفته
 *   • بازگشت سرمایهٔ کل دوره = (سود کل دوره + اسقاط − خرید) ÷ خرید
 *   • نمودار جریان نقدی تجمعی: نقطهٔ عبور از صفر = دورهٔ بازگشت
 *
 * همهٔ محاسبات در مرورگر — بدون ارسال داده.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  CalendarRange,
  Coins,
  Gauge,
  PiggyBank,
  Scale,
  TrendingUp,
  Wrench,
} from "lucide-react";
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
import { CHART_COLORS, ChartFrame, ToolLineChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* پیش‌فرض‌ها                                                            */
/* ------------------------------------------------------------------ */

const DAYS_PER_MONTH = 30;

const DEFAULTS = {
  purchasePrice: 900_000_000,
  residualValue: 250_000_000,
  holdYears: 5,
  rentedDaysPerMonth: 18,
  dailyRate: 3_000_000,
  operatingCostPct: 25,
  fixedMonthlyCost: 4_000_000,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

/* ------------------------------------------------------------------ */
/* منطق محاسبه                                                          */
/* ------------------------------------------------------------------ */

interface RoiInput {
  purchasePrice: number;
  residualValue: number;
  holdYears: number;
  rentedDaysPerMonth: number;
  dailyRate: number;
  operatingCostPct: number;
  fixedMonthlyCost: number;
}

interface RoiResult {
  monthlyRevenue: number;
  monthlyOpCost: number;
  monthlyCashProfit: number;
  annualCashProfit: number;
  netInvestment: number;
  paybackMonths: number;
  paybackYears: number;
  yearlyYieldPct: number;
  lifetimeProfit: number;
  lifetimeRoiPct: number;
  monthlyDepreciation: number;
  accountingMonthlyProfit: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeRoi(i: RoiInput): RoiResult {
  const opPct = clamp(i.operatingCostPct, 0, 90) / 100;
  const months = Math.max(1, i.holdYears * 12);
  const rentedDays = Math.max(1, i.rentedDaysPerMonth);

  const monthlyRevenue = i.dailyRate * rentedDays;
  const monthlyOpCost = monthlyRevenue * opPct;
  const monthlyCashProfit = monthlyRevenue - monthlyOpCost - i.fixedMonthlyCost;
  const annualCashProfit = monthlyCashProfit * 12;

  const netInvestment = Math.max(1, i.purchasePrice - i.residualValue);
  const paybackMonths = monthlyCashProfit > 0 ? netInvestment / monthlyCashProfit : Infinity;
  const yearlyYieldPct = (annualCashProfit / Math.max(1, i.purchasePrice)) * 100;

  const lifetimeProfit = monthlyCashProfit * months + i.residualValue - i.purchasePrice;
  const lifetimeRoiPct = (lifetimeProfit / Math.max(1, i.purchasePrice)) * 100;

  const monthlyDepreciation = netInvestment / months;
  const accountingMonthlyProfit = monthlyCashProfit - monthlyDepreciation;

  return {
    monthlyRevenue,
    monthlyOpCost,
    monthlyCashProfit,
    annualCashProfit,
    netInvestment,
    paybackMonths,
    paybackYears: paybackMonths / 12,
    yearlyYieldPct,
    lifetimeProfit,
    lifetimeRoiPct,
    monthlyDepreciation,
    accountingMonthlyProfit,
  };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function RentalRoiCalculator() {
  const [purchasePrice, setPurchasePrice] = React.useState(DEFAULTS.purchasePrice);
  const [residualValue, setResidualValue] = React.useState(DEFAULTS.residualValue);
  const [holdYears, setHoldYears] = React.useState(DEFAULTS.holdYears);
  const [rentedDaysPerMonth, setRentedDays] = React.useState(DEFAULTS.rentedDaysPerMonth);
  const [dailyRate, setDailyRate] = React.useState(DEFAULTS.dailyRate);
  const [operatingCostPct, setOperatingCost] = React.useState(DEFAULTS.operatingCostPct);
  const [fixedMonthlyCost, setFixedMonthlyCost] = React.useState(DEFAULTS.fixedMonthlyCost);

  const r = React.useMemo(
    () =>
      computeRoi({
        purchasePrice,
        residualValue,
        holdYears,
        rentedDaysPerMonth,
        dailyRate,
        operatingCostPct,
        fixedMonthlyCost,
      }),
    [purchasePrice, residualValue, holdYears, rentedDaysPerMonth, dailyRate, operatingCostPct, fixedMonthlyCost]
  );

  const reset = React.useCallback(() => {
    setPurchasePrice(DEFAULTS.purchasePrice);
    setResidualValue(DEFAULTS.residualValue);
    setHoldYears(DEFAULTS.holdYears);
    setRentedDays(DEFAULTS.rentedDaysPerMonth);
    setDailyRate(DEFAULTS.dailyRate);
    setOperatingCost(DEFAULTS.operatingCostPct);
    setFixedMonthlyCost(DEFAULTS.fixedMonthlyCost);
  }, []);

  /* جریان نقدی تجمعی — تا انتهای دورهٔ نگهداری (نقطهٔ عبور از صفر = بازگشت) */
  const cumulativeData = React.useMemo(() => {
    const totalMonths = Math.min(240, Math.max(12, holdYears * 12));
    const step = totalMonths > 60 ? 3 : 1;
    const rows: Record<string, string | number>[] = [];
    for (let m = 0; m <= totalMonths; m += step) {
      const cum = r.monthlyCashProfit * m - purchasePrice;
      rows.push({
        name: `ماه ${toPersianDigits(m)}`,
        "جریان نقدی تجمعی": Math.round(cum),
        "نقطهٔ سربه‌سر": 0,
      });
    }
    return rows;
  }, [holdYears, r.monthlyCashProfit, purchasePrice]);

  const copyText = React.useCallback(
    () =>
      [
        "نتیجهٔ ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای — رنتال",
        `سرمایهٔ به‌کار‌رفته: ${formatNumber(purchasePrice)} تومان · ارزش اسقاط: ${formatNumber(residualValue)} تومان`,
        `سود نقدی ماهانه: ${formatCompactToman(r.monthlyCashProfit)} (درآمد ${formatCompactToman(r.monthlyRevenue)})`,
        `دورهٔ بازگشت سرمایه: ${Number.isFinite(r.paybackMonths) ? `${faDecimal(r.paybackMonths, 1)} ماه (≈ ${faDecimal(r.paybackYears, 1)} سال)` : "با این فرض‌ها برنمی‌گردد"}`,
        `بازدهی سالانه: ${faDecimal(r.yearlyYieldPct, 1)}٪ سرمایه`,
        `سود کل دورهٔ ${toPersianDigits(holdYears)} ساله + اسقاط: ${formatCompactToman(r.lifetimeProfit)}`,
        `بازگشت سرمایهٔ کل دوره: ${faDecimal(r.lifetimeRoiPct, 1)}٪`,
      ].join("\n"),
    [r, purchasePrice, residualValue, holdYears]
  );

  const paybackHealthy = Number.isFinite(r.paybackMonths) && r.paybackMonths <= holdYears * 12;

  return (
    <section
      id="roi"
      aria-label="ماشین‌حساب بازگشت سرمایه تجهیزات اجاره‌ای"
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
                  <TrendingUp className="h-4 w-4 text-primary" />
                  سرمایه، درآمد و هزینه‌های تجهیز
                </h3>
                <ResetButton onClick={reset} />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>۱. سرمایه‌گذاری</ToolGroupTitle>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ToolInput
                    label="قیمت خرید تجهیز"
                    hint="بهای تمام‌شدهٔ خرید و راه‌اندازی — شامل حمل، نصب و راه‌اندازی اولیه."
                    value={purchasePrice}
                    onChange={setPurchasePrice}
                    min={10_000_000}
                    max={20_000_000_000}
                    step={10_000_000}
                    unit="تومان"
                    icon={Banknote}
                  />
                  <ToolInput
                    label="ارزش اسقاط پایان دوره"
                    hint="بعد از این سال‌ها، دستگاه را چند فکر می‌کنید؟ تجهیزات صنعتی معمولاً ۱۵ تا ۳۵٪ قیمت خرید را نگه می‌دارند."
                    value={residualValue}
                    onChange={setResidualValue}
                    min={0}
                    max={10_000_000_000}
                    step={5_000_000}
                    unit="تومان"
                    icon={PiggyBank}
                  />
                  <ToolInput
                    label="دورهٔ نگهداری (سال)"
                    hint="چند سال دستگاه را نگه می‌دارید قبل از فروش یا کنار گذاشتن؟"
                    value={holdYears}
                    onChange={setHoldYears}
                    min={1}
                    max={20}
                    step={1}
                    unit="سال"
                    icon={CalendarRange}
                  />
                </div>
              </div>

              <div className="space-y-5">
                <ToolGroupTitle>۲. درآمد و بهره‌بری</ToolGroupTitle>
                <ToolSlider
                  label="روزهای اجاره در ماه"
                  hint="به‌طور میانگین چند روز در ماه این دستگاه اجاره می‌رود؟ ۱۲ روز (۴۰٪) تا ۲۱ روز (۷۰٪) برای ناوگان سالم رایج است."
                  value={rentedDaysPerMonth}
                  onChange={setRentedDays}
                  min={3}
                  max={30}
                  step={1}
                  icon={Gauge}
                  formatValue={(v) => `${toPersianDigits(v)} روز (≈ ${toPersianDigits(Math.round((v / DAYS_PER_MONTH) * 100))}٪)`}
                />
                <ToolInput
                  label="نرخ روزانهٔ اجاره"
                  hint="نرخ روزانه‌ای که واقعاً می‌گیرید — اگر عدد ندارید، از ماشین‌حساب قیمت‌گذاری اجاره بگیرید."
                  value={dailyRate}
                  onChange={setDailyRate}
                  min={100_000}
                  max={100_000_000}
                  step={100_000}
                  unit="تومان"
                  icon={Coins}
                />
              </div>

              <div className="space-y-5">
                <ToolGroupTitle>۳. هزینه‌های عملیات</ToolGroupTitle>
                <ToolSlider
                  label="هزینهٔ عملیاتی (٪ از درآمد)"
                  hint="سوخت، اپراتور، حمل‌ونقل، سرویس دوره‌ای و تعمیرات — سهمی که از هر تومان درآمد می‌رود. ۲۰ تا ۳۵٪ برای تجهیزات متداول است."
                  value={operatingCostPct}
                  onChange={setOperatingCost}
                  min={5}
                  max={80}
                  step={1}
                  icon={Wrench}
                  formatValue={(v) => `${toPersianDigits(v)}٪`}
                />
                <ToolInput
                  label="سربار ماهانهٔ تخصیصی"
                  hint="سهم این دستگاه از اجارهٔ انبار، بیمه، نیروی اداری و سیستم‌ها — هزینه‌هایی که فارغ از اجاره رفتن هم می‌پردازید."
                  value={fixedMonthlyCost}
                  onChange={setFixedMonthlyCost}
                  min={0}
                  max={200_000_000}
                  step={500_000}
                  unit="تومان"
                  icon={Scale}
                />
              </div>

              <ToolDisclaimer>
                <strong className="text-foreground">فرض‌های شفاف:</strong> دورهٔ بازگشت بر مبنای سود
                نقدی (بدون کسر استهلاک) و خالص‌سازی ارزش اسقاط است؛ بازدهی سالانه = سود نقدی سالانه ÷
                کل سرمایهٔ به‌کار‌رفته. مالیات و بهرهٔ تسهیلات محاسبه نمی‌شود. این ابزار تخمینی آموزشی
                است و جایگزین توجیه مالی حرفه‌ای نیست.
              </ToolDisclaimer>
            </CardContent>
          </Card>

          {/* ------------- نتایج ------------- */}
          <div className="space-y-4 lg:col-span-2">
            <HeroResultCard
              label="دورهٔ بازگشت سرمایه"
              value={Number.isFinite(r.paybackMonths) ? faDecimal(r.paybackMonths, 1) : "—"}
              unit="ماه"
              tone={paybackHealthy ? (r.paybackMonths <= 30 ? "emerald" : "amber") : "rose"}
              badge={
                <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                  {paybackHealthy
                    ? `≈ ${faDecimal(r.paybackYears, 1)} سال از ${toPersianDigits(holdYears)} سال نگهداری`
                    : "با این فرض‌ها، سرمایه برنمی‌گردد — نرخ یا روزهای اجاره را بالا ببرید"}
                </Badge>
              }
              sub={
                <>
                  (خرید − اسقاط) ÷ سود نقدی ماهانه — سود نقدی هر ماه:{" "}
                  {formatCompactToman(r.monthlyCashProfit)}
                </>
              }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ToolStat
                label="سود نقدی ماهانه"
                value={formatCompactToman(r.monthlyCashProfit)}
                sub={`درآمد ${formatCompactToman(r.monthlyRevenue)} − عملیات − سربار`}
                icon={Coins}
                tone={r.monthlyCashProfit > 0 ? "emerald" : "rose"}
              />
              <ToolStat
                label="بازدهی سالانهٔ سرمایه"
                value={`${faDecimal(r.yearlyYieldPct, 1)}٪`}
                sub="سود نقدی سالانه ÷ سرمایهٔ به‌کار‌رفته"
                icon={TrendingUp}
                tone={r.yearlyYieldPct >= 30 ? "emerald" : r.yearlyYieldPct >= 15 ? "amber" : "rose"}
              />
              <ToolStat
                label="سود کل دوره + اسقاط"
                value={formatCompactToman(r.lifetimeProfit)}
                sub={`${toPersianDigits(holdYears)} سال سود + فروش اسقاط − خرید`}
                icon={PiggyBank}
                tone={r.lifetimeProfit > 0 ? "emerald" : "rose"}
              />
              <ToolStat
                label="بازگشت سرمایهٔ کل دوره"
                value={`${faDecimal(r.lifetimeRoiPct, 1)}٪`}
                sub="کل بازده نسبت به قیمت خرید"
                icon={TrendingUp}
                tone={r.lifetimeRoiPct >= 50 ? "emerald" : r.lifetimeRoiPct > 0 ? "amber" : "rose"}
              />
            </div>

            {/* نمودار جریان نقدی تجمعی */}
            <ChartFrame
              title="جریان نقدی تجمعی — نقطهٔ عبور از صفر"
              hint="خط زمردی، پولی است که از جیب شما خارج و برمی‌گردد؛ جایی که از صفر بالاتر می‌رود، سرمایه‌تان برگشته."
            >
              <ToolLineChart
                data={cumulativeData}
                xKey="name"
                height={250}
                yToman
                series={[
                  { key: "جریان نقدی تجمعی", name: "جریان نقدی تجمعی", color: CHART_COLORS.primary },
                  { key: "نقطهٔ سربه‌سر", name: "سربه‌سر", color: CHART_COLORS.amber },
                ]}
              />
            </ChartFrame>

            {/* تفکیک سود ماهانه */}
            <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4 sm:p-5">
                <h4 className="text-xs font-bold text-foreground">سود نقدی ماهانه از کجا می‌آید؟</h4>
                <div className="mt-3 space-y-2.5">
                  <BreakdownRow
                    label={`درآمد ماه (${toPersianDigits(rentedDaysPerMonth)} روز × نرخ روزانه)`}
                    value={formatCompactToman(r.monthlyRevenue)}
                    share={1}
                    tone="bg-muted-foreground/50"
                  />
                  <BreakdownRow
                    label={`هزینهٔ عملیاتی (${toPersianDigits(operatingCostPct)}٪ درآمد)`}
                    value={`${formatCompactToman(r.monthlyOpCost)}−`}
                    share={r.monthlyRevenue > 0 ? r.monthlyOpCost / r.monthlyRevenue : 0}
                    tone="bg-amber-500"
                  />
                  <BreakdownRow
                    label="سربار ماهانهٔ تخصیصی"
                    value={`${formatCompactToman(fixedMonthlyCost)}−`}
                    share={r.monthlyRevenue > 0 ? fixedMonthlyCost / r.monthlyRevenue : 0}
                    tone="bg-rose-500"
                  />
                  <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-[11px] leading-relaxed text-foreground">
                    <span className="font-bold">سود نقدی ماهانه (قبل از استهلاک)</span>
                    <span className="font-extrabold text-primary">{formatCompactToman(r.monthlyCashProfit)}</span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    اگر استهلاک ({formatCompactToman(r.monthlyDepreciation)} در ماه) را هم کم کنید، سود
                    حسابداری ماهانه {formatCompactToman(r.accountingMonthlyProfit)} می‌شود — برای محاسبهٔ
                    دقیق استهلاک به{" "}
                    <a href="/calculators/depreciation" className="font-medium text-primary hover:underline">
                      ماشین‌حساب استهلاک تجهیزات
                    </a>{" "}
                    بروید.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* اکشن‌ها */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]" asChild>
                <Link href="/pricing" prefetch={false}>
                  سود هر تجهیز را زنده ببینید — تریال ۷ روزه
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
