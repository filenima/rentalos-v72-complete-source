"use client";

/**
 * BreakEvenCalculator — ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره (Task 6)
 * ============================================================================
 * مرز سربه‌سر کل ناوگان را عدد می‌کند:
 *   • حاشیهٔ مشارکت هر روز اجاره = نرخ روزانه − هزینهٔ متغیر
 *   • روزهای سربه‌سر ماهانه = هزینهٔ ثابت ماهانه ÷ حاشیهٔ مشارکت
 *   • سربه‌سر هر تجهیز = (هزینهٔ ثابت ÷ تعداد تجهیزات) ÷ حاشیهٔ مشارکت
 *   • نرخ استفادهٔ سربه‌سر = روزهای سربه‌سر ÷ ظرفیت کل ناوگان
 *   • نمودار کلاسیک سربه‌سر: خط درآمد و خط هزینهٔ کل که همدیگر را قطع می‌کنند
 *   • جدول حساسیت: سربه‌سر در نرخ‌های −۱۵٪ / فعلی / +۱۵٪
 *
 * همهٔ محاسبات در مرورگر — بدون ارسال داده.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Coins,
  Equal,
  Gauge,
  Layers,
  Scale,
  TrendingUp,
  Warehouse,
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
import { CHART_COLORS, ChartFrame, ToolComposedChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* پیش‌فرض‌ها                                                            */
/* ------------------------------------------------------------------ */

const DAYS_PER_MONTH = 30;

const DEFAULTS = {
  monthlyFixedCosts: 480_000_000,
  fleetSize: 12,
  avgDailyRate: 2_500_000,
  variableCostPerDay: 700_000,
  currentRentedDays: 210,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

/* ------------------------------------------------------------------ */
/* منطق محاسبه                                                          */
/* ------------------------------------------------------------------ */

interface BreakEvenInput {
  monthlyFixedCosts: number;
  fleetSize: number;
  avgDailyRate: number;
  variableCostPerDay: number;
  currentRentedDays: number;
}

interface BreakEvenResult {
  contributionPerDay: number;
  contributionMarginPct: number;
  breakEvenDays: number;
  breakEvenRevenue: number;
  fixedPerAsset: number;
  breakEvenDaysPerAsset: number;
  breakEvenUtilizationPct: number;
  monthlyRevenueNow: number;
  monthlyProfitNow: number;
  marginOfSafetyPct: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeBreakEven(i: BreakEvenInput): BreakEvenResult {
  const fleet = Math.max(1, i.fleetSize);
  const rate = Math.max(1, i.avgDailyRate);
  const variable = Math.max(0, i.variableCostPerDay);
  const fixed = Math.max(1, i.monthlyFixedCosts);

  const contributionPerDay = rate - variable;
  const breakEvenDays = contributionPerDay > 0 ? fixed / contributionPerDay : Infinity;
  const breakEvenRevenue = breakEvenDays * rate;

  const fixedPerAsset = fixed / fleet;
  const breakEvenDaysPerAsset = contributionPerDay > 0 ? fixedPerAsset / contributionPerDay : Infinity;
  const totalCapacity = fleet * DAYS_PER_MONTH;
  const breakEvenUtilizationPct = (breakEvenDays / totalCapacity) * 100;

  const monthlyRevenueNow = i.currentRentedDays * rate;
  const monthlyProfitNow = i.currentRentedDays * contributionPerDay - fixed;
  const marginOfSafetyPct =
    i.currentRentedDays > 0 ? ((i.currentRentedDays - breakEvenDays) / i.currentRentedDays) * 100 : 0;

  return {
    contributionPerDay,
    contributionMarginPct: (contributionPerDay / rate) * 100,
    breakEvenDays,
    breakEvenRevenue,
    fixedPerAsset,
    breakEvenDaysPerAsset,
    breakEvenUtilizationPct,
    monthlyRevenueNow,
    monthlyProfitNow,
    marginOfSafetyPct,
  };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function BreakEvenCalculator() {
  const [monthlyFixedCosts, setMonthlyFixedCosts] = React.useState(DEFAULTS.monthlyFixedCosts);
  const [fleetSize, setFleetSize] = React.useState(DEFAULTS.fleetSize);
  const [avgDailyRate, setAvgDailyRate] = React.useState(DEFAULTS.avgDailyRate);
  const [variableCostPerDay, setVariableCostPerDay] = React.useState(DEFAULTS.variableCostPerDay);
  const [currentRentedDays, setCurrentRentedDays] = React.useState(DEFAULTS.currentRentedDays);

  const r = React.useMemo(
    () =>
      computeBreakEven({
        monthlyFixedCosts,
        fleetSize,
        avgDailyRate,
        variableCostPerDay,
        currentRentedDays,
      }),
    [monthlyFixedCosts, fleetSize, avgDailyRate, variableCostPerDay, currentRentedDays]
  );

  const reset = React.useCallback(() => {
    setMonthlyFixedCosts(DEFAULTS.monthlyFixedCosts);
    setFleetSize(DEFAULTS.fleetSize);
    setAvgDailyRate(DEFAULTS.avgDailyRate);
    setVariableCostPerDay(DEFAULTS.variableCostPerDay);
    setCurrentRentedDays(DEFAULTS.currentRentedDays);
  }, []);

  /* نمودار کلاسیک سربه‌سر — درآمد و هزینهٔ کل در برابر روزهای اجاره ماه */
  const breakEvenData = React.useMemo(() => {
    const capacity = Math.max(DAYS_PER_MONTH, fleetSize * DAYS_PER_MONTH);
    // حداکثر ۱۲ نقطه + نقطهٔ سربه‌سر برای خوانایی نمودار
    const maxDays = Math.max(
      Math.ceil((Number.isFinite(r.breakEvenDays) ? r.breakEvenDays : 0) * 1.6),
      Math.ceil(currentRentedDays * 1.15),
      DAYS_PER_MONTH
    );
    const step = Math.max(1, Math.ceil(maxDays / 10));
    const rows: Record<string, string | number>[] = [];
    const points = new Set<number>();
    for (let d = 0; d <= maxDays; d += step) points.add(d);
    points.add(Math.min(maxDays, currentRentedDays));
    if (Number.isFinite(r.breakEvenDays) && r.breakEvenDays <= maxDays) {
      points.add(Math.round(r.breakEvenDays));
    }
    for (const d of Array.from(points).sort((a, b) => a - b)) {
      rows.push({
        name: toPersianDigits(d),
        "درآمد کل": Math.round(d * avgDailyRate),
        "هزینهٔ کل": Math.round(monthlyFixedCosts + d * variableCostPerDay),
        "هزینهٔ ثابت": Math.round(monthlyFixedCosts),
        marker: d,
      });
    }
    void capacity;
    return rows;
  }, [fleetSize, r.breakEvenDays, currentRentedDays, avgDailyRate, variableCostPerDay, monthlyFixedCosts]);

  /* جدول حساسیت به نرخ */
  const rateScenarios = React.useMemo(() => {
    const deltas = [
      { label: "نرخ پایین‌تر", factor: 0.85 },
      { label: "نرخ فعلی", factor: 1 },
      { label: "نرخ بالاتر", factor: 1.15 },
    ];
    return deltas.map((d) => {
      const rate = avgDailyRate * d.factor;
      const contribution = rate - variableCostPerDay;
      const beDays = contribution > 0 ? monthlyFixedCosts / contribution : Infinity;
      return {
        label: d.label,
        rate,
        contribution,
        beDays,
        beRevenue: beDays * rate,
      };
    });
  }, [avgDailyRate, variableCostPerDay, monthlyFixedCosts]);

  const copyText = React.useCallback(
    () =>
      [
        "نتیجهٔ ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره — رنتال",
        `هزینهٔ ثابت ماهانه: ${formatNumber(monthlyFixedCosts)} تومان در ${toPersianDigits(fleetSize)} تجهیز`,
        `حاشیهٔ مشارکت هر روز اجاره: ${formatNumber(Math.round(r.contributionPerDay))} تومان (${faDecimal(r.contributionMarginPct, 0)}٪ نرخ)`,
        Number.isFinite(r.breakEvenDays)
          ? `نقطهٔ سربه‌سر: ${faDecimal(r.breakEvenDays, 1)} روز اجاره در ماه (درآمد ${formatCompactToman(r.breakEvenRevenue)})`
          : "با این نرخ و هزینه‌ها سربه‌سر نمی‌شوید",
        `سهم هزینهٔ ثابت هر تجهیز: ${formatNumber(Math.round(r.fixedPerAsset))} تومان`,
        Number.isFinite(r.breakEvenDaysPerAsset)
          ? `سربه‌سر هر تجهیز: ${faDecimal(r.breakEvenDaysPerAsset, 1)} روز در ماه`
          : "—",
        `نرخ استفادهٔ سربه‌سر کل ناوگان: ${faDecimal(r.breakEvenUtilizationPct, 0)}٪`,
        `وضعیت فعلی: ${toPersianDigits(currentRentedDays)} روز اجاره → سود ماهانه ${formatCompactToman(r.monthlyProfitNow)}`,
        `حاشیه ایمنی: ${faDecimal(r.marginOfSafetyPct, 0)}٪`,
      ].join("\n"),
    [r, monthlyFixedCosts, fleetSize, currentRentedDays]
  );

  const healthy = Number.isFinite(r.breakEvenDays) && currentRentedDays > r.breakEvenDays;

  return (
    <section
      id="break-even"
      aria-label="ماشین‌حساب نقطهٔ سربه‌سر ناوگان اجاره"
      className="relative overflow-hidden border-y border-border bg-muted/30 py-10 sm:py-14"
    >
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-24 right-[10%] h-56 w-56 rounded-full bg-primary/[0.05] blur-3xl" />
        <div className="absolute bottom-0 left-[5%] h-64 w-64 rounded-full bg-emerald-500/[0.04] blur-3xl" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* ------------- ورودی‌ها ------------- */}
          <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm lg:col-span-2">
            <CardContent className="space-y-6 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Scale className="h-4 w-4 text-primary" />
                  هزینه‌ها، ناوگان و نرخ شما
                </h3>
                <ResetButton onClick={reset} />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>۱. هزینه‌های ثابت ماهانه</ToolGroupTitle>
                <ToolInput
                  label="هزینهٔ ثابت ماهانهٔ کل کسب‌وکار"
                  hint="اجارهٔ انبار و دفتر، حقوق پایه پرسنل، بیمه‌ها، سیستم‌ها و هر هزینه‌ای که فارغ از اجاره رفتنِ تجهیزات می‌پردازید."
                  value={monthlyFixedCosts}
                  onChange={setMonthlyFixedCosts}
                  min={1_000_000}
                  max={10_000_000_000}
                  step={5_000_000}
                  unit="تومان"
                  icon={Warehouse}
                />
                <ToolInput
                  label="تعداد تجهیزات ناوگان"
                  hint="تعداد دستگاه‌هایی که هزینهٔ ثابت رویشان پخش می‌شود — ناوگان بزرگ‌تر یعنی سهم هزینهٔ ثابتِ کمتر برای هر دستگاه."
                  value={fleetSize}
                  onChange={setFleetSize}
                  min={1}
                  max={500}
                  step={1}
                  unit="دستگاه"
                  icon={Layers}
                />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>۲. اقتصاد هر روز اجاره</ToolGroupTitle>
                <ToolInput
                  label="میانگین نرخ روزانهٔ اجاره"
                  hint="میانگین وزنی نرخ‌های مختلف دستگاه‌ها — اگر نمی‌دانید، کل درآمد ماه اخیر را بر کل روزهای اجاره تقسیم کنید."
                  value={avgDailyRate}
                  onChange={setAvgDailyRate}
                  min={100_000}
                  max={50_000_000}
                  step={100_000}
                  unit="تومان"
                  icon={Coins}
                />
                <ToolInput
                  label="هزینهٔ متغیر هر روز اجاره"
                  hint="سوخت، اپراتور، حمل‌ونقل و سهم تعمیرِ هر روزِ اجاره — هزینه‌هایی که فقط وقتی دستگاه اجاره می‌رود می‌پردازید."
                  value={variableCostPerDay}
                  onChange={setVariableCostPerDay}
                  min={0}
                  max={20_000_000}
                  step={50_000}
                  unit="تومان"
                  icon={Banknote}
                />
              </div>

              <div className="space-y-5">
                <ToolGroupTitle>۳. وضعیت فعلی ناوگان</ToolGroupTitle>
                <ToolSlider
                  label="کل روزهای اجارهٔ ماه اخیر"
                  hint="جمع روزهای اجاره‌رفتهٔ همهٔ دستگاه‌ها در یک ماه — ظرفیت کل ناوگان شما در ماه، برابر تعداد تجهیزات × ۳۰ روز است."
                  value={currentRentedDays}
                  onChange={setCurrentRentedDays}
                  min={0}
                  max={Math.max(30, fleetSize * DAYS_PER_MONTH)}
                  step={Math.max(1, Math.round((fleetSize * DAYS_PER_MONTH) / 60))}
                  icon={Gauge}
                  formatValue={(v) => `${toPersianDigits(v)} روز (≈ ${toPersianDigits(Math.round((v / Math.max(1, fleetSize * DAYS_PER_MONTH)) * 100))}٪ ظرفیت)`}
                />
              </div>

              <ToolDisclaimer>
                <strong className="text-foreground">فرض‌های شفاف:</strong> ماه تجاری {toPersianDigits(DAYS_PER_MONTH)} روز و
                نرخ‌ها و هزینه‌ها ثابت فرض شده‌اند؛ استهلاک جزء هزینهٔ متغیر نیست (اگر می‌خواهید آن را هم
                ببینید، از{" "}
                <a href="/calculators/depreciation" className="font-medium text-primary hover:underline">
                  ماشین‌حساب استهلاک
                </a>{" "}
                نرخ ماهانه بگیرید و به هزینهٔ ثابت اضافه کنید). این ابزار تخمینی آموزشی است و جایگزین
                تحلیل مالی نیست.
              </ToolDisclaimer>
            </CardContent>
          </Card>

          {/* ------------- نتایج ------------- */}
          <div className="space-y-4 lg:col-span-3">
            <HeroResultCard
              label="نقطهٔ سربه‌سر ناوگان — روز اجاره در ماه"
              value={Number.isFinite(r.breakEvenDays) ? faDecimal(r.breakEvenDays, 1) : "—"}
              unit="روز"
              tone={healthy ? "primary" : "rose"}
              badge={
                <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                  {Number.isFinite(r.breakEvenDays)
                    ? `معادل ${faDecimal(r.breakEvenUtilizationPct, 0)}٪ ظرفیت کل ناوگان · درآمد ${formatCompactToman(r.breakEvenRevenue)}`
                    : "با این نرخ و هزینه‌ها سربه‌سر نمی‌شوید"}
                </Badge>
              }
              sub={
                <>
                  فرمول: هزینهٔ ثابت {formatCompactToman(monthlyFixedCosts)} ÷ حاشیهٔ مشارکت{" "}
                  {formatNumber(Math.round(r.contributionPerDay))} تومان هر روز اجاره
                </>
              }
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <ToolStat
                label="حاشیهٔ مشارکت هر روز"
                value={formatCompactToman(r.contributionPerDay)}
                sub={`${faDecimal(r.contributionMarginPct, 0)}٪ نرخ — بعد از هزینهٔ متغیر`}
                icon={Equal}
                tone="primary"
              />
              <ToolStat
                label="سهم هزینهٔ ثابت هر تجهیز"
                value={formatCompactToman(r.fixedPerAsset)}
                sub={`هزینهٔ ثابت ÷ ${toPersianDigits(fleetSize)} دستگاه`}
                icon={Layers}
                tone="amber"
              />
              <ToolStat
                label="سربه‌سر هر تجهیز"
                value={Number.isFinite(r.breakEvenDaysPerAsset) ? `${faDecimal(r.breakEvenDaysPerAsset, 1)} روز` : "—"}
                sub={`از ${toPersianDigits(DAYS_PER_MONTH)} روز ماه`}
                icon={Gauge}
                tone={r.breakEvenDaysPerAsset <= DAYS_PER_MONTH * 0.7 ? "emerald" : "rose"}
              />
              <ToolStat
                label="سود (زیان) ماه فعلی"
                value={formatCompactToman(r.monthlyProfitNow)}
                sub={`${toPersianDigits(currentRentedDays)} روز اجاره در ماه گذشته`}
                icon={TrendingUp}
                tone={r.monthlyProfitNow >= 0 ? "emerald" : "rose"}
              />
              <ToolStat
                label="حاشیهٔ ایمنی"
                value={`${faDecimal(r.marginOfSafetyPct, 0)}٪`}
                sub="چقدر می‌توانید قرارداد از دست بدهید؟"
                icon={Scale}
                tone={r.marginOfSafetyPct >= 25 ? "emerald" : r.marginOfSafetyPct > 0 ? "amber" : "rose"}
              />
              <ToolStat
                label="درآمد ماه جاری"
                value={formatCompactToman(r.monthlyRevenueNow)}
                sub="روزهای اجاره × نرخ روزانه"
                icon={Coins}
                tone="default"
              />
            </div>

            {/* نمودار کلاسیک سربه‌سر */}
            <ChartFrame
              title="نمودار سربه‌سر — درآمد و هزینهٔ کل ناوگان"
              hint="نقطهٔ تلاقی خط زمردی (درآمد) با خط کهربایی (هزینهٔ کل)، نقطهٔ سربه‌سر است؛ خط خاکستری، کف هزینهٔ ثابت شماست."
            >
              <ToolComposedChart
                data={breakEvenData}
                xKey="name"
                height={270}
                yToman
                series={[
                  { key: "درآمد کل", name: "درآمد کل", color: CHART_COLORS.primary, kind: "line" },
                  { key: "هزینهٔ کل", name: "هزینهٔ کل", color: CHART_COLORS.amber, kind: "line" },
                  { key: "هزینهٔ ثابت", name: "هزینهٔ ثابت", color: CHART_COLORS.slate, kind: "line" },
                ]}
              />
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                محور افقی: کل روزهای اجارهٔ ناوگان در ماه. تا پیش از نقطهٔ تلاقی، ناحیهٔ بین دو خط
                قرمزِ زیان است؛ بعد از آن، سبزِ سود.
              </p>
            </ChartFrame>

            {/* جدول حساسیت به نرخ */}
            <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4 sm:p-5">
                <h4 className="text-xs font-bold text-foreground">سربه‌سر در سه سناریوی نرخ</h4>
                <div className="mt-3 overflow-x-auto rounded-lg border border-border/60">
                  <table className="w-full min-w-[480px] text-right text-[11px]">
                    <thead className="bg-muted/60 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-bold">سناریو</th>
                        <th className="px-3 py-2 font-bold">نرخ روزانه</th>
                        <th className="px-3 py-2 font-bold">حاشیهٔ مشارکت</th>
                        <th className="px-3 py-2 font-bold">روزهای سربه‌سر</th>
                        <th className="px-3 py-2 font-bold">درآمد سربه‌سر</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rateScenarios.map((sc) => (
                        <tr key={sc.label} className="border-t border-border/50">
                          <td className="px-3 py-2 font-bold text-foreground">{sc.label}</td>
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {formatNumber(Math.round(sc.rate))}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {formatNumber(Math.round(sc.contribution))}
                          </td>
                          <td
                            className={`px-3 py-2 tabular-nums font-bold ${
                              Number.isFinite(sc.beDays) ? "text-foreground" : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {Number.isFinite(sc.beDays) ? `${faDecimal(sc.beDays, 1)} روز` : "سربه‌سر نمی‌شود"}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {Number.isFinite(sc.beDays) ? formatCompactToman(sc.beRevenue) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2.5 text-[10px] leading-relaxed text-muted-foreground">
                  با ۱۵٪ تخفیف نرخ، سربه‌سر چند روز جابه‌جا می‌شود؟ این جدول همان‌جاست که جنگ قیمت رقیب
                  تصمیم می‌گیرد — نرخ‌گذاری درست را از{" "}
                  <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                    ماشین‌حساب قیمت‌گذاری اجاره
                  </a>{" "}
                  بگیرید.
                </p>
              </CardContent>
            </Card>

            {/* اکشن‌ها */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]" asChild>
                <Link href="/pricing" prefetch={false}>
                  سربه‌سر هر دستگاه را زنده ببینید — تریال ۷ روزه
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
