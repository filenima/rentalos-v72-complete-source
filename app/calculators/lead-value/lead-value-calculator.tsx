"use client";

/**
 * LeadValueCalculator — ماشین‌حساب ارزش لید و LTV/CAC (Task 7)
 * ============================================================================
 * ارزش طول عمر مشتری (LTV)، هزینهٔ جذب مشتری (CAC)، نسبت LTV:CAC و
 * دورهٔ بازگشت هزینهٔ جذب را محاسبه می‌کند:
 *   • LTV = درآمد سالانهٔ هر مشتری × حاشیهٔ سود × سال‌های ماندگاری
 *   • CAC = هزینهٔ بازاریابی ماهانه ÷ مشتریان جدید همان ماه
 *   • نسبت LTV:CAC — سبز ≥۳ (سالم)، کهربایی ۱ تا ۳ (هشدار)، قرمز <۱ (زیان)
 *   • دورهٔ بازگشت = CAC ÷ سود ناخالص ماهانهٔ هر مشتری
 *
 * همهٔ محاسبات در مرورگر — بدون ارسال داده.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarRange,
  Coins,
  Megaphone,
  Repeat,
  Scale,
  Timer,
  TrendingUp,
  UserPlus,
  Users,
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
  ToolStat,
} from "@/components/calculators/tool-ui";
import { CHART_COLORS, ChartFrame, ToolBarChart, ToolLineChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* پیش‌فرض‌ها                                                            */
/* ------------------------------------------------------------------ */

const DEFAULTS = {
  avgRevenuePerRental: 15_000_000,
  rentalsPerCustomerYear: 4,
  retentionYears: 3,
  grossMarginPct: 45,
  marketingSpendMonth: 30_000_000,
  leadsPerMonth: 100,
  leadToCustomerPct: 12,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

/* ------------------------------------------------------------------ */
/* منطق محاسبه                                                          */
/* ------------------------------------------------------------------ */

interface LeadValueInput {
  avgRevenuePerRental: number;
  rentalsPerCustomerYear: number;
  retentionYears: number;
  grossMarginPct: number;
  marketingSpendMonth: number;
  leadsPerMonth: number;
  leadToCustomerPct: number;
}

interface LeadValueResult {
  annualRevenuePerCustomer: number;
  annualGrossProfit: number;
  monthlyGrossProfit: number;
  ltv: number;
  newCustomersPerMonth: number;
  cac: number;
  ratio: number;
  ratioTone: "emerald" | "amber" | "rose";
  ratioLabel: string;
  ratioDesc: string;
  paybackMonths: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeLeadValue(i: LeadValueInput): LeadValueResult {
  const rentals = Math.max(0.1, i.rentalsPerCustomerYear);
  const years = Math.max(0.25, i.retentionYears);
  const margin = clamp(i.grossMarginPct, 1, 95) / 100;
  const conv = clamp(i.leadToCustomerPct, 0.5, 100) / 100;

  const annualRevenuePerCustomer = i.avgRevenuePerRental * rentals;
  const annualGrossProfit = annualRevenuePerCustomer * margin;
  const monthlyGrossProfit = annualGrossProfit / 12;

  const ltv = annualGrossProfit * years;

  const newCustomersPerMonth = Math.max(0.01, i.leadsPerMonth * conv);
  const cac = i.marketingSpendMonth / newCustomersPerMonth;

  const ratio = ltv / Math.max(1, cac);
  const ratioTone: "emerald" | "amber" | "rose" = ratio >= 3 ? "emerald" : ratio >= 1 ? "amber" : "rose";
  const ratioLabel =
    ratio >= 3 ? "سلامت اقتصاد بازاریابی: عالی" : ratio >= 1 ? "سلامت اقتصاد بازاریابی: هشدار" : "سلامت اقتصاد بازاریابی: زیان‌ده";
  const ratioDesc =
    ratio >= 3
      ? "نسبت سالم — قاعدهٔ تجربه‌شده: هر تومان جذب مشتری، دست‌کم ۳ تومان سود برمی‌گرداند."
      : ratio >= 1
        ? "مرزی — بلندمدت سود می‌سازد اما جریان نقدی و رشد را کند می‌کند؛ ماندگاری یا تبدیل را بهتر کنید."
        : "زیان‌ده — هزینهٔ جذب از ارزش مشتری بیشتر است؛ قبل از افزایش بودجه، نرخ‌ها را اصلاح کنید.";

  const paybackMonths = cac / Math.max(1, monthlyGrossProfit);

  return {
    annualRevenuePerCustomer,
    annualGrossProfit,
    monthlyGrossProfit,
    ltv,
    newCustomersPerMonth,
    cac,
    ratio,
    ratioTone,
    ratioLabel,
    ratioDesc,
    paybackMonths,
  };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function LeadValueCalculator() {
  const [avgRevenuePerRental, setAvgRevenue] = React.useState(DEFAULTS.avgRevenuePerRental);
  const [rentalsPerCustomerYear, setRentalsPerYear] = React.useState(DEFAULTS.rentalsPerCustomerYear);
  const [retentionYears, setRetentionYears] = React.useState(DEFAULTS.retentionYears);
  const [grossMarginPct, setGrossMargin] = React.useState(DEFAULTS.grossMarginPct);
  const [marketingSpendMonth, setMarketingSpend] = React.useState(DEFAULTS.marketingSpendMonth);
  const [leadsPerMonth, setLeadsPerMonth] = React.useState(DEFAULTS.leadsPerMonth);
  const [leadToCustomerPct, setLeadToCustomer] = React.useState(DEFAULTS.leadToCustomerPct);

  const r = React.useMemo(
    () =>
      computeLeadValue({
        avgRevenuePerRental,
        rentalsPerCustomerYear,
        retentionYears,
        grossMarginPct,
        marketingSpendMonth,
        leadsPerMonth,
        leadToCustomerPct,
      }),
    [
      avgRevenuePerRental,
      rentalsPerCustomerYear,
      retentionYears,
      grossMarginPct,
      marketingSpendMonth,
      leadsPerMonth,
      leadToCustomerPct,
    ]
  );

  const reset = React.useCallback(() => {
    setAvgRevenue(DEFAULTS.avgRevenuePerRental);
    setRentalsPerYear(DEFAULTS.rentalsPerCustomerYear);
    setRetentionYears(DEFAULTS.retentionYears);
    setGrossMargin(DEFAULTS.grossMarginPct);
    setMarketingSpend(DEFAULTS.marketingSpendMonth);
    setLeadsPerMonth(DEFAULTS.leadsPerMonth);
    setLeadToCustomer(DEFAULTS.leadToCustomerPct);
  }, []);

  const copyText = React.useCallback(
    () =>
      [
        "نتیجهٔ ماشین‌حساب ارزش لید — رنتال",
        `LTV (ارزش طول عمر مشتری): ${formatCompactToman(r.ltv)}`,
        `CAC (هزینهٔ جذب مشتری): ${formatCompactToman(r.cac)}`,
        `نسبت LTV:CAC = ${faDecimal(r.ratio, 1)} — ${r.ratioLabel}`,
        `دورهٔ بازگشت هزینهٔ جذب: ${faDecimal(r.paybackMonths, 1)} ماه`,
        `مشتری جدید در ماه: ${faDecimal(r.newCustomersPerMonth, 1)}`,
        `سود ناخالص ماهانهٔ هر مشتری: ${formatNumber(Math.round(r.monthlyGrossProfit))} تومان`,
      ].join("\n"),
    [r]
  );

  // نوار نسبت LTV:CAC — مقیاس ۰ تا ۵
  const ratioShare = Math.min(1, r.ratio / 5);
  const ratioBarTone =
    r.ratioTone === "emerald" ? "bg-emerald-500" : r.ratioTone === "amber" ? "bg-amber-500" : "bg-rose-500";

  /* دادهٔ نمودار بازگشت هزینهٔ جذب — سود تجمعی ماهانه در برابر CAC */
  const paybackData = React.useMemo(() => {
    const months = Math.min(36, Math.max(12, Math.ceil(r.paybackMonths * 2)));
    const rows: Record<string, string | number>[] = [];
    for (let m = 0; m <= months; m++) {
      rows.push({
        name: `ماه ${toPersianDigits(m)}`,
        ماه: m,
        "سود تجمعی": Math.round(r.monthlyGrossProfit * m),
        "هزینهٔ جذب (CAC)": Math.round(r.cac),
      });
    }
    return rows;
  }, [r.monthlyGrossProfit, r.cac, r.paybackMonths]);

  /* دادهٔ نمودار ساختار LTV به تفکیک سال ماندگاری */
  const ltvByYear = React.useMemo(() => {
    const years = Math.min(10, Math.max(1, Math.round(retentionYears)));
    return Array.from({ length: years }, (_, i) => ({
      name: `سال ${toPersianDigits(i + 1)}`,
      "سود تجمعی": Math.round(r.annualGrossProfit * (i + 1)),
    }));
  }, [retentionYears, r.annualGrossProfit]);

  return (
    <section
      id="lead-value"
      aria-label="ماشین‌حساب ارزش لید و LTV/CAC"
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
                  <Users className="h-4 w-4 text-primary" />
                  مشتری و بازاریابی شما
                </h3>
                <ResetButton onClick={reset} />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>۱. اقتصاد مشتری</ToolGroupTitle>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ToolInput
                    label="میانگین درآمد هر قرارداد"
                    hint="میانگین مبلغ فاکتور هر اجاره — نه بهترین قراردادها؛ میانگین کل. اولین داده‌ای که برای ارزش‌گذاری مشتری لازم است."
                    value={avgRevenuePerRental}
                    onChange={setAvgRevenue}
                    min={100_000}
                    max={1_000_000_000}
                    step={500_000}
                    unit="تومان"
                    icon={Coins}
                  />
                  <ToolInput
                    label="قرارداد در سال به‌ازای هر مشتری"
                    hint="یک مشتری معمولی در سال چند بار از شما اجاره می‌گیرد؟ مشتریان B2B اجاره تجهیزات معمولاً ۳ تا ۸ قرارداد در سال می‌بندند."
                    value={rentalsPerCustomerYear}
                    onChange={setRentalsPerYear}
                    min={1}
                    max={52}
                    step={1}
                    unit="عدد"
                    icon={Repeat}
                  />
                  <ToolInput
                    label="سال‌های ماندگاری مشتری"
                    hint="به‌طور میانگین چند سال مشتری با شما می‌ماند؟ ۲ تا ۵ سال برای شرکت‌های اجاره‌ای با سرویس خوب عادی است."
                    value={retentionYears}
                    onChange={setRetentionYears}
                    min={1}
                    max={15}
                    step={1}
                    unit="سال"
                    icon={CalendarRange}
                  />
                  <ToolInput
                    label="حاشیهٔ سود ناخالص (٪)"
                    hint="از هر قرارداد بعد از هزینه‌های مستقیم (حمل، تعمیر، سوخت، اپراتور) چه درصدی می‌ماند — قبل از هزینه‌های اداری."
                    value={grossMarginPct}
                    onChange={setGrossMargin}
                    min={5}
                    max={95}
                    step={1}
                    unit="٪"
                    icon={Scale}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>۲. قیف بازاریابی ماهانه</ToolGroupTitle>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ToolInput
                    label="هزینهٔ بازاریابی ماهانه"
                    hint="کل هزینهٔ جذب در ماه: تبلیغات، سایت و سئو، نیروی فروش و پیگیری — هر چیزی که برای لید ورودی خرج می‌کنید."
                    value={marketingSpendMonth}
                    onChange={setMarketingSpend}
                    min={0}
                    max={2_000_000_000}
                    step={1_000_000}
                    unit="تومان"
                    icon={Megaphone}
                  />
                  <ToolInput
                    label="لید در ماه"
                    hint="هر تماس، فرم یا پیامی که تبدیل به گفتگوی فروش شده — به همهٔ کانال‌ها: تلفن، سایت، اینستاگرام، معرفی."
                    value={leadsPerMonth}
                    onChange={setLeadsPerMonth}
                    min={1}
                    max={10_000}
                    step={5}
                    unit="لید"
                    icon={UserPlus}
                  />
                  <ToolInput
                    label="نرخ تبدیل لید به مشتری (٪)"
                    hint="از هر ۱۰۰ لید چند قرارداد بسته می‌شود؟ برای اجاره تجهیزات ۸ تا ۲۵٪ رایج است — سرعت پیگیری مهم‌ترین عامل آن."
                    value={leadToCustomerPct}
                    onChange={setLeadToCustomer}
                    min={1}
                    max={100}
                    step={1}
                    unit="٪"
                    icon={UserPlus}
                  />
                </div>
              </div>

              <ToolDisclaimer>
                <strong className="text-foreground">فرض‌های شفاف:</strong> LTV بر مبنای سود ناخالص
                (نه درآمد) محاسبه می‌شود؛ CAC کل هزینهٔ بازاریابی ماهانه ÷ مشتریان جدید همان ماه
                است. نسبت LTV:CAC طبق قاعدهٔ رایج SaaS و کسب‌وکارهای اشتراکی تفسیر می‌شود:
                ۳ و بالاتر سبز، ۱ تا ۳ کهربایی، زیر ۱ قرمز. این ابزار تخمینی آموزشی است و
                جایگزین تحلیل مالی نیست.
              </ToolDisclaimer>
            </CardContent>
          </Card>

          {/* ------------- نتایج ------------- */}
          <div className="space-y-4 lg:col-span-2">
            <HeroResultCard
              label="نسبت LTV به CAC"
              value={faDecimal(r.ratio, 1)}
              tone={r.ratioTone}
              badge={
                <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                  {r.ratioLabel}
                </Badge>
              }
              sub={r.ratioDesc}
            />

            {/* نوار سلامت نسبت */}
            <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">مقیاس سلامت (۰ تا ۵+)</span>
                  <span className="font-bold text-foreground">۳ = آستانهٔ سالم</span>
                </div>
                <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${ratioBarTone} transition-[width] duration-500 ease-out`}
                    style={{ width: `${Math.max(3, ratioShare * 100)}%` }}
                  />
                  <span
                    className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-foreground/60"
                    style={{ right: "60%" }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[9px] text-muted-foreground">
                  <span>زیان‌ده</span>
                  <span>مرزی</span>
                  <span>سالم</span>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ToolStat
                label="LTV — ارزش طول عمر مشتری"
                value={formatCompactToman(r.ltv)}
                sub={`سود ناخالص ${formatCompactToman(r.annualGrossProfit)} در سال × ${toPersianDigits(retentionYears)} سال`}
                icon={TrendingUp}
                tone="primary"
              />
              <ToolStat
                label="CAC — هزینهٔ جذب مشتری"
                value={formatCompactToman(r.cac)}
                sub={`${formatCompactToman(marketingSpendMonth)} ÷ ${faDecimal(r.newCustomersPerMonth, 1)} مشتری جدید`}
                icon={UserPlus}
                tone="primary"
              />
              <ToolStat
                label="دورهٔ بازگشت هزینهٔ جذب"
                value={`${faDecimal(r.paybackMonths, 1)} ماه`}
                sub="ماه‌هایی که سود مشتری CAC را پس می‌دهد"
                icon={Timer}
                tone={r.paybackMonths <= 12 ? "emerald" : r.paybackMonths <= 24 ? "amber" : "rose"}
              />
              <ToolStat
                label="مشتری جدید در ماه"
                value={faDecimal(r.newCustomersPerMonth, 1)}
                sub={`${toPersianDigits(leadsPerMonth)} لید × ${toPersianDigits(leadToCustomerPct)}٪ تبدیل`}
                icon={Users}
                tone="default"
              />
            </div>

            {/* تفکیک ساختار LTV */}
            <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4 sm:p-5">
                <h4 className="text-xs font-bold text-foreground">از کجا می‌آید این LTV؟</h4>
                <div className="mt-3 space-y-2.5">
                  <BreakdownRow
                    label={`درآمد سالانهٔ هر مشتری (${toPersianDigits(rentalsPerCustomerYear)} قرارداد)`}
                    value={`${formatNumber(Math.round(r.annualRevenuePerCustomer / 10_000) * 10_000)} ت`}
                    share={1}
                    tone="bg-muted-foreground/50"
                  />
                  <BreakdownRow
                    label={`سود ناخالص سالانه (حاشیهٔ ${toPersianDigits(grossMarginPct)}٪)`}
                    value={`${formatNumber(Math.round(r.annualGrossProfit / 10_000) * 10_000)} ت`}
                    share={grossMarginPct / 100}
                    tone="bg-primary"
                  />
                  <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-[11px] leading-relaxed text-foreground">
                    <span className="font-bold">LTV = سود سالانه × {toPersianDigits(retentionYears)} سال ماندگاری</span>
                    <span className="font-extrabold text-primary">{formatCompactToman(r.ltv)}</span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    برای پایدارسازی این عدد، سه اهرم دارید: قراردادهای بیشتر در سال، حاشیهٔ بهتر با
                    قیمت‌گذاری درست (فرمول آن در{" "}
                    <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                      ماشین‌حساب قیمت‌گذاری
                    </a>
                    ) و ماندگاری بلندتر با سرویس پس از تحویل.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* نمودار بازگشت هزینهٔ جذب */}
            <ChartFrame
              title="نمودار بازگشت هزینهٔ جذب"
              hint="خط زمردی سود تجمعی هر مشتری است؛ جایی که از خط نارنجیِ CAC عبور کند، مشتری تازه سودده می‌شود."
            >
              <ToolLineChart
                data={paybackData}
                xKey="name"
                height={230}
                yToman
                series={[
                  { key: "سود تجمعی", name: "سود ناخالص تجمعی", color: CHART_COLORS.primary },
                  { key: "هزینهٔ جذب (CAC)", name: "هزینهٔ جذب (CAC)", color: CHART_COLORS.amber },
                ]}
              />
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                نقطهٔ عبور = دورهٔ بازگشت {faDecimal(r.paybackMonths, 1)} ماه — هر چه این عدد کوچک‌تر،
                جریان نقدی شما برای رشد آزادتر.
              </p>
            </ChartFrame>

            {/* نمودار ساختار LTV به تفکیک سال */}
            <ChartFrame
              title="ساختار LTV به تفکیک سال ماندگاری"
              hint={`هر ستون، سود تجمعی مشتری تا پایان آن سال است — LTV نهایی شما در سال ${toPersianDigits(Math.min(10, Math.round(retentionYears)))} محقق می‌شود.`}
            >
              <ToolBarChart
                data={ltvByYear}
                xKey="name"
                height={210}
                yToman
                legend={false}
                series={[{ key: "سود تجمعی", name: "سود تجمعی مشتری", color: CHART_COLORS.teal }]}
              />
            </ChartFrame>

            {/* اکشن‌ها */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]" asChild>
                <Link href="/pricing" prefetch={false}>
                  لیدها را دنبال کنید — تریال ۷ روزه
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
