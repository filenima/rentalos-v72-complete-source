"use client";

/**
 * DepreciationCalculator — ماشین‌حساب استهلاک تجهیزات (Task 6)
 * ============================================================================
 * استهلاک سال‌به‌سال تجهیزات اجاره‌ای را با دو روش استاندارد محاسبه می‌کند:
 *
 *   • خط مستقیم (Straight-line):
 *       استهلاک سال = (بهای تمام‌شده − ارزش اسقاط) ÷ عمر مفید
 *   • نزولی متراکم (Declining Balance، نرخ ۲×):
 *       استهلاک سال = ارزش دفتری ابتدای سال × (۲ ÷ عمر مفید)
 *       (سال آخر تا رسیدن به ارزش اسقاط محدود می‌شود)
 *
 * خروجی: جدول سال‌به‌سال با برچسب سال شمسی (۱۴۰۵، ۱۴۰۶، ...)،
 * استهلاک ماهانه، مجموع استهلاک و نمودار ارزش دفتری.
 *
 * همهٔ محاسبات در مرورگر — بدون ارسال داده.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  CalendarRange,
  Coins,
  Sigma,
  TrendingDown,
  Wrench,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toPersianDigits, getCurrentJalaliYear, formatCompactToman, formatNumber } from "@/lib/persian";
import {
  faDecimal,
  CopyResultButton,
  HeroResultCard,
  PrintResultButton,
  ResetButton,
  ToolDisclaimer,
  ToolGroupTitle,
  ToolInput,
  ToolStat,
} from "@/components/calculators/tool-ui";
import { CHART_COLORS, ChartFrame, ToolComposedChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* پیش‌فرض‌ها                                                            */
/* ------------------------------------------------------------------ */

const DEFAULTS = {
  acquisitionCost: 800_000_000,
  salvageValue: 120_000_000,
  usefulLifeYears: 8,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

type Method = "straight" | "declining";

/* ------------------------------------------------------------------ */
/* منطق محاسبه                                                          */
/* ------------------------------------------------------------------ */

interface DepRow {
  yearIndex: number; // ۱ مبنا
  jalaliYear: number;
  beginningBook: number;
  depreciation: number;
  endingBook: number;
}

interface DepResult {
  rows: DepRow[];
  totalDepreciation: number;
  annualStraight: number;
  monthlyStraight: number;
  firstYearDeclining: number;
  decliningRatePct: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeDepreciation(
  cost: number,
  salvage: number,
  lifeYears: number,
  method: Method,
  jalaliBaseYear: number
): DepResult {
  const c = Math.max(1, cost);
  const s = Math.min(Math.max(0, salvage), c * 0.9);
  const life = Math.max(1, Math.min(25, Math.round(lifeYears)));
  const depreciable = Math.max(0, c - s);

  const rows: DepRow[] = [];
  let total = 0;

  if (method === "straight") {
    const annual = depreciable / life;
    let book = c;
    for (let y = 1; y <= life; y++) {
      const dep = y === life ? Math.min(annual, book - s) : annual;
      book = Math.max(s, book - dep);
      rows.push({ yearIndex: y, jalaliYear: jalaliBaseYear + y - 1, beginningBook: book + dep, depreciation: dep, endingBook: book });
      total += dep;
    }
  } else {
    // نزولی متراکم با نرخ ۲ برابر خط مستقیم
    const rate = 2 / life;
    let book = c;
    for (let y = 1; y <= life; y++) {
      let dep = book * rate;
      dep = Math.min(dep, book - s); // از اسقاط پایین‌تر نمی‌رود
      book = book - dep;
      rows.push({ yearIndex: y, jalaliYear: jalaliBaseYear + y - 1, beginningBook: book + dep, depreciation: dep, endingBook: book });
      total += dep;
    }
  }

  const decliningRatePct = (2 / life) * 100;

  return {
    rows,
    totalDepreciation: total,
    annualStraight: depreciable / life,
    monthlyStraight: depreciable / life / 12,
    firstYearDeclining: rows.length > 0 ? rows[0].depreciation : 0,
    decliningRatePct,
  };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function DepreciationCalculator() {
  const [acquisitionCost, setAcquisitionCost] = React.useState(DEFAULTS.acquisitionCost);
  const [salvageValue, setSalvageValue] = React.useState(DEFAULTS.salvageValue);
  const [usefulLifeYears, setUsefulLifeYears] = React.useState(DEFAULTS.usefulLifeYears);
  const [method, setMethod] = React.useState<Method>("straight");

  const jalaliBaseYear = React.useMemo(() => getCurrentJalaliYear(), []);

  const r = React.useMemo(
    () => computeDepreciation(acquisitionCost, salvageValue, usefulLifeYears, method, jalaliBaseYear),
    [acquisitionCost, salvageValue, usefulLifeYears, method, jalaliBaseYear]
  );

  const reset = React.useCallback(() => {
    setAcquisitionCost(DEFAULTS.acquisitionCost);
    setSalvageValue(DEFAULTS.salvageValue);
    setUsefulLifeYears(DEFAULTS.usefulLifeYears);
    setMethod("straight");
  }, []);

  /* دادهٔ نمودار — استهلاک سال (ستون) و ارزش دفتری پایان سال (خط) */
  const chartData = React.useMemo(
    () =>
      r.rows.map((row) => ({
        name: toPersianDigits(row.jalaliYear),
        "استهلاک سال": Math.round(row.depreciation),
        "ارزش دفتری پایان سال": Math.round(row.endingBook),
      })),
    [r.rows]
  );

  const copyText = React.useCallback(
    () =>
      [
        `نتیجهٔ ماشین‌حساب استهلاک تجهیزات — رنتال`,
        `روش: ${method === "straight" ? "خط مستقیم" : "نزولی متراکم (نرخ ۲×)"}`,
        `بهای تمام‌شده: ${formatNumber(acquisitionCost)} تومان · ارزش اسقاط: ${formatNumber(salvageValue)} تومان · عمر مفید: ${toPersianDigits(usefulLifeYears)} سال`,
        `مجموع استهلاک دوره: ${formatNumber(Math.round(r.totalDepreciation))} تومان`,
        method === "straight"
          ? `استهلاک سالانه: ${formatNumber(Math.round(r.annualStraight))} تومان (${formatNumber(Math.round(r.monthlyStraight))} تومان در ماه)`
          : `استهلاک سال اول: ${formatNumber(Math.round(r.firstYearDeclining))} تومان (نرخ ${faDecimal(r.decliningRatePct, 1)}٪ سالانه)`,
        "جدول سال‌به‌سال:",
        ...r.rows.map(
          (row) =>
            `سال ${toPersianDigits(row.jalaliYear)}: دفتری ابتدای سال ${formatNumber(Math.round(row.beginningBook))} → استهلاک ${formatNumber(Math.round(row.depreciation))} → دفتری پایان سال ${formatNumber(Math.round(row.endingBook))}`
        ),
      ].join("\n"),
    [r, method, acquisitionCost, salvageValue, usefulLifeYears]
  );

  return (
    <section
      id="depreciation"
      aria-label="ماشین‌حساب استهلاک تجهیزات"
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
                  <Wrench className="h-4 w-4 text-primary" />
                  مشخصات دارایی و روش استهلاک
                </h3>
                <ResetButton onClick={reset} />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>دارایی</ToolGroupTitle>
                <ToolInput
                  label="بهای تمام‌شدهٔ تجهیز"
                  hint="قیمت خرید + حمل + نصب و راه‌اندازی — همان عددی که در دفتر دارایی‌ها ثبت می‌کنید."
                  value={acquisitionCost}
                  onChange={setAcquisitionCost}
                  min={1_000_000}
                  max={20_000_000_000}
                  step={5_000_000}
                  unit="تومان"
                  icon={Banknote}
                />
                <ToolInput
                  label="ارزش اسقاط (پایان عمر مفید)"
                  hint="ارزش تخمینی فروش دستگاه در پایان عمر مفید — تجهیزات صنعتی معمولاً ۱۵ تا ۳۵٪ قیمت خرید را نگه می‌دارند."
                  value={salvageValue}
                  onChange={setSalvageValue}
                  min={0}
                  max={10_000_000_000}
                  step={5_000_000}
                  unit="تومان"
                  icon={Coins}
                />
                <ToolInput
                  label="عمر مفید (سال)"
                  hint="طبق تجربهٔ صنعت یا ضوابط سازمان امور مالیاتی: ماشین‌آلات سنگین ۸ تا ۱۲ سال، تجهیزات الکترونیکی ۳ تا ۵ سال."
                  value={usefulLifeYears}
                  onChange={setUsefulLifeYears}
                  min={1}
                  max={25}
                  step={1}
                  unit="سال"
                  icon={CalendarRange}
                />
              </div>

              <div className="space-y-3">
                <ToolGroupTitle>روش استهلاک</ToolGroupTitle>
                <Tabs value={method} onValueChange={(v) => setMethod(v as Method)} dir="rtl" className="w-full">
                  <TabsList className="grid h-auto w-full grid-cols-2 rounded-xl p-1">
                    <TabsTrigger value="straight" className="h-9 rounded-lg text-xs font-bold">
                      خط مستقیم
                    </TabsTrigger>
                    <TabsTrigger value="declining" className="h-9 rounded-lg text-xs font-bold">
                      نزولی متراکم (۲×)
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {method === "straight"
                    ? "خط مستقیم: هر سال مبلغ ثابتی از ارزش کسر می‌شود — روش رایج و ساده برای گزارشگری و سازمان امور مالیاتی."
                    : "نزولی متراکم: سال‌های اول بیشتر مستهلک می‌شود (نرخ ۲ برابر خط مستقیم روی ارزش دفتری) — منطبق بر واقعیت فنی تجهیزات اجاره‌ای که سایششان در ابتدای عمر بیشتر است."}
                </p>
              </div>

              <ToolDisclaimer>
                <strong className="text-foreground">فرض‌های شفاف:</strong> محاسبه بر مبنای سال شمسی و
                روش‌های استاندارد استهلاک است؛ سال مبنا {toPersianDigits(jalaliBaseYear)} فرض شده است.
                ضوابط گروه دارایی سازمان امور مالیاتی (تجهیزات اجاره‌ای معمولاً گروه ۳ و ۴) و سیاست
                حسابداری خودتان را ملاک نهایی قرار دهید — این ابزار تخمینی آموزشی است.
              </ToolDisclaimer>
            </CardContent>
          </Card>

          {/* ------------- نتایج ------------- */}
          <div className="space-y-4 lg:col-span-3">
            <HeroResultCard
              label={method === "straight" ? "استهلاک سالانه (خط مستقیم)" : "استهلاک سال اول (نزولی ۲×)"}
              value={formatCompactToman(method === "straight" ? r.annualStraight : r.firstYearDeclining)}
              tone="primary"
              badge={
                <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                  {method === "straight"
                    ? `معادل ${formatCompactToman(r.monthlyStraight)} در ماه`
                    : `نرخ ${faDecimal(r.decliningRatePct, 1)}٪ روی ارزش دفتری — سال‌های بعد کمتر`}
                </Badge>
              }
              sub={
                <>
                  (بهای تمام‌شده {formatCompactToman(acquisitionCost)} − اسقاط{" "}
                  {formatCompactToman(salvageValue)}) ÷ {toPersianDigits(usefulLifeYears)} سال عمر مفید
                </>
              }
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <ToolStat
                label="مجموع استهلاک دوره"
                value={formatCompactToman(r.totalDepreciation)}
                sub="مبلغی که در طول عمر مفید هزینه می‌شود"
                icon={Sigma}
                tone="default"
              />
              <ToolStat
                label="ارزش دفتری پایان دوره"
                value={formatCompactToman(acquisitionCost - r.totalDepreciation)}
                sub={`دستگاه پس از ${toPersianDigits(usefulLifeYears)} سال ≈ ارزش اسقاط`}
                icon={TrendingDown}
                tone="default"
              />
              <ToolStat
                label="عمر مفید"
                value={`${toPersianDigits(usefulLifeYears)} سال`}
                sub={`تا سال ${toPersianDigits(jalaliBaseYear + usefulLifeYears - 1)}`}
                icon={CalendarDays}
                tone="primary"
              />
            </div>

            {/* نمودار */}
            <ChartFrame
              title="نمودار استهلاک و ارزش دفتری سال‌به‌سال"
              hint="ستون‌ها استهلاک هر سال و خط فیروزه‌ای ارزش دفتری پایان سال است — در روش نزولی، ستون‌های اول بلندترند."
            >
              <ToolComposedChart
                data={chartData}
                xKey="name"
                height={260}
                yToman
                series={[
                  { key: "استهلاک سال", name: "استهلاک سال", color: CHART_COLORS.amber },
                  { key: "ارزش دفتری پایان سال", name: "ارزش دفتری", color: CHART_COLORS.teal, kind: "line" },
                ]}
              />
            </ChartFrame>

            {/* جدول سال‌به‌سال */}
            <ChartFrame
              title="جدول زمان‌بندی استهلاک (سال شمسی)"
              hint="ارزش دفتری ابتدای سال، هزینهٔ استهلاک و ارزش دفتری پایان هر سال — آمادهٔ انتقال به دفتر دارایی‌ها."
            >
              <div className="overflow-x-auto rounded-lg border border-border/60">
                <table className="w-full min-w-[560px] text-right text-[11px]">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-bold">سال شمسی</th>
                      <th className="px-3 py-2 font-bold">دفتری ابتدای سال</th>
                      <th className="px-3 py-2 font-bold">استهلاک سال</th>
                      <th className="px-3 py-2 font-bold">دفتری پایان سال</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.rows.map((row) => (
                      <tr key={row.yearIndex} className="border-t border-border/50">
                        <td className="px-3 py-2 font-bold text-foreground">
                          {toPersianDigits(row.jalaliYear)}
                          <span className="mr-1 font-normal text-muted-foreground">(سال {toPersianDigits(row.yearIndex)})</span>
                        </td>
                        <td className="px-3 py-2 tabular-nums text-muted-foreground">
                          {formatNumber(Math.round(row.beginningBook))}
                        </td>
                        <td className="px-3 py-2 tabular-nums font-bold text-amber-600 dark:text-amber-400">
                          {formatNumber(Math.round(row.depreciation))}
                        </td>
                        <td className="px-3 py-2 tabular-nums text-foreground">
                          {formatNumber(Math.round(row.endingBook))}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-border bg-muted/30 font-bold">
                      <td className="px-3 py-2 text-foreground">جمع</td>
                      <td className="px-3 py-2 text-muted-foreground">—</td>
                      <td className="px-3 py-2 tabular-nums text-foreground">
                        {formatNumber(Math.round(r.totalDepreciation))}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-foreground">
                        {formatNumber(Math.round(acquisitionCost - r.totalDepreciation))}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                استهلاک را در قیمت اجاره لحاظ کنید — سهم استهلاک از نرخ روزانه را با{" "}
                <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                  ماشین‌حساب قیمت‌گذاری اجاره
                </a>{" "}
                و اثرش بر بازگشت سرمایه را با{" "}
                <a href="/calculators/roi" className="font-medium text-primary hover:underline">
                  ماشین‌حساب بازگشت سرمایه تجهیزات
                </a>{" "}
                ببینید.
              </p>
            </ChartFrame>

            {/* اکشن‌ها */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]" asChild>
                <Link href="/pricing" prefetch={false}>
                  استهلاک و سود هر تجهیز را خودکار ببینید — تریال ۷ روزه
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
