"use client";

/**
 * GoogleAdsBudgetCalculator — ماشین‌حساب بودجه گوگل ادز (Task 6 — نسخهٔ ارتقایافته)
 * ============================================================================
 * سه لایه:
 *
 * ۱) اقتصاد تبلیغات (سقف CPC):
 *   • سود هر مشتری = ارزش هر قرارداد × حاشیهٔ سود
 *   • ارزش هر لید = سود هر مشتری × نرخ بستن
 *   • حداکثر CPC (سربه‌سر) = ارزش هر لید × نرخ تبدیل سایت
 *   • CPC پیشنهادی = ۷۵٪ حداکثر (حاشیهٔ ایمنی ۲۵٪)
 *
 * ۲) برنامه‌ریز کلمات کلیدی (سطح کلیدواژه):
 *   • ۶ کلیدواژهٔ رایج صنعت اجاره با CPC پیش‌فرض واقع‌بینانهٔ ۱۴۰۵ (تومان)
 *   • وزن تخصیص بودجه و CPC هر کلیدواژه قابل ویرایش است
 *   • کلیک/لید/مشتری هر کلیدواژه + نمودار تخصیص بودجه
 *
 * ۳) مقایسهٔ سناریو A/B:
 *   • دو بودجهٔ ماهانه را کنار هم بگذارید؛ کلیک، لید، مشتری، سود خالص
 *     و بازگشت هزینهٔ تبلیغ (ROAS) هر دو محاسبه می‌شود.
 *
 * همهٔ محاسبات در مرورگر — بدون ارسال داده.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  FlaskConical,
  Keyboard,
  Megaphone,
  MousePointerClick,
  Percent,
  Scale,
  Target,
  TrendingUp,
  UserCheck,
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
  ToolSlider,
  ToolStat,
} from "@/components/calculators/tool-ui";
import { CHART_COLORS, ChartFrame, ToolBarChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* ثابت‌ها و پیش‌فرض‌ها                                                  */
/* ------------------------------------------------------------------ */

const CPC_SAFETY = 0.75; // پیشنهاد: ۷۵٪ حد سربه‌سر بید کنید (۲۵٪ حاشیهٔ ایمنی)

const SCENARIOS = [
  {
    id: "conservative",
    label: "محافظه‌کارانه",
    targetCustomers: 5,
    cpcFactor: 0.9,
    desc: "برای شروع محتاطانه و جمع‌آوری دادهٔ واقعی",
  },
  {
    id: "expected",
    label: "متعادل — پیشنهادی",
    targetCustomers: 12,
    cpcFactor: 0.75,
    desc: "متعادل‌ترین نسبت سود به بودجه برای رشد پایدار",
  },
  {
    id: "aggressive",
    label: "تهاجمی",
    targetCustomers: 25,
    cpcFactor: 0.6,
    desc: "برای رشد سریع وقتی ظرفیت ناوگان و نیرو اجازه می‌دهد",
  },
] as const;

/** کلیدواژه‌های رایج صنعت اجاره تجهیزات — CPC پیش‌فرض ۱۴۰۵ به تومان */
const KEYWORD_PRESETS = [
  { kw: "اجاره لیفتراک", cpc: 22_000, weight: 30 },
  { kw: "اجاره ژنراتور", cpc: 15_000, weight: 20 },
  { kw: "اجاره داربست", cpc: 9_000, weight: 15 },
  { kw: "اجاره دوربین حرفه‌ای", cpc: 12_000, weight: 15 },
  { kw: "اجاره صدا و نور مجالس", cpc: 8_000, weight: 10 },
  { kw: "اجاره تجهیزات ساختمانی", cpc: 14_000, weight: 10 },
] as const;

const DEFAULTS = {
  avgOrderValue: 40_000_000,
  profitMarginPct: 40,
  siteConvPct: 2,
  closeRatePct: 35,
  keywordMonthlyBudget: 60_000_000,
  budgetA: 40_000_000,
  budgetB: 80_000_000,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

/* ------------------------------------------------------------------ */
/* منطق محاسبه                                                          */
/* ------------------------------------------------------------------ */

interface AdsInput {
  avgOrderValue: number;
  profitMarginPct: number;
  siteConvPct: number;
  closeRatePct: number;
}

interface ScenarioResult {
  id: string;
  label: string;
  desc: string;
  customers: number;
  clicks: number;
  leads: number;
  cpc: number;
  dailyBudget: number;
  monthlyBudget: number;
  cac: number;
  netProfit: number;
  recommended: boolean;
}

interface AdsResult {
  profitPerCustomer: number;
  valuePerLead: number;
  maxCpc: number;
  recommendedCpc: number;
  funnelRate: number;
  scenarios: ScenarioResult[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeAds(i: AdsInput): AdsResult {
  const margin = clamp(i.profitMarginPct, 1, 95) / 100;
  const conv = clamp(i.siteConvPct, 0.1, 50) / 100;
  const close = clamp(i.closeRatePct, 1, 100) / 100;

  const profitPerCustomer = i.avgOrderValue * margin;
  const valuePerLead = profitPerCustomer * close;
  const maxCpc = valuePerLead * conv;
  const recommendedCpc = maxCpc * CPC_SAFETY;
  const funnelRate = conv * close;

  const scenarios: ScenarioResult[] = SCENARIOS.map((s) => {
    const customers = s.targetCustomers;
    const clicks = Math.ceil(customers / Math.max(0.0001, funnelRate));
    const leads = Math.round(clicks * conv);
    const cpc = maxCpc * s.cpcFactor;
    const monthlyBudget = clicks * cpc;
    const cac = monthlyBudget / customers;
    return {
      id: s.id,
      label: s.label,
      desc: s.desc,
      customers,
      clicks,
      leads,
      cpc,
      dailyBudget: monthlyBudget / 30,
      monthlyBudget,
      cac,
      netProfit: customers * profitPerCustomer - monthlyBudget,
      recommended: s.id === "expected",
    };
  });

  return { profitPerCustomer, valuePerLead, maxCpc, recommendedCpc, funnelRate, scenarios };
}

/** خروجی یک بودجهٔ مشخص با CPC پیشنهادی */
function budgetOutcome(monthlyBudget: number, cpc: number, funnelRate: number, conv: number, profitPerCustomer: number) {
  const clicks = cpc > 0 ? Math.floor(monthlyBudget / cpc) : 0;
  const leads = Math.round(clicks * conv);
  const customers = Math.max(1, Math.round(clicks * funnelRate));
  const netProfit = customers * profitPerCustomer - monthlyBudget;
  const roas = monthlyBudget > 0 ? (customers * profitPerCustomer) / monthlyBudget : 0;
  return { clicks, leads, customers, netProfit, roas };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function GoogleAdsBudgetCalculator() {
  const [avgOrderValue, setAvgOrderValue] = React.useState(DEFAULTS.avgOrderValue);
  const [profitMarginPct, setProfitMarginPct] = React.useState(DEFAULTS.profitMarginPct);
  const [siteConvPct, setSiteConvPct] = React.useState(DEFAULTS.siteConvPct);
  const [closeRatePct, setCloseRatePct] = React.useState(DEFAULTS.closeRatePct);
  const [keywordMonthlyBudget, setKeywordBudget] = React.useState(DEFAULTS.keywordMonthlyBudget);
  const [budgetA, setBudgetA] = React.useState(DEFAULTS.budgetA);
  const [budgetB, setBudgetB] = React.useState(DEFAULTS.budgetB);

  // کلمات کلیدی: CPC و وزن تخصیص قابل ویرایش
  const [keywords, setKeywords] = React.useState<{ kw: string; cpc: number; weight: number }[]>(
    () => KEYWORD_PRESETS.map((k) => ({ ...k }))
  );

  const r = React.useMemo(
    () => computeAds({ avgOrderValue, profitMarginPct, siteConvPct, closeRatePct }),
    [avgOrderValue, profitMarginPct, siteConvPct, closeRatePct]
  );

  const reset = React.useCallback(() => {
    setAvgOrderValue(DEFAULTS.avgOrderValue);
    setProfitMarginPct(DEFAULTS.profitMarginPct);
    setSiteConvPct(DEFAULTS.siteConvPct);
    setCloseRatePct(DEFAULTS.closeRatePct);
    setKeywordBudget(DEFAULTS.keywordMonthlyBudget);
    setBudgetA(DEFAULTS.budgetA);
    setBudgetB(DEFAULTS.budgetB);
    setKeywords(KEYWORD_PRESETS.map((k) => ({ ...k })));
  }, []);

  /* ---------- برنامه‌ریز کلمات کلیدی ---------- */
  const keywordPlan = React.useMemo(() => {
    const conv = clamp(siteConvPct, 0.1, 50) / 100;
    const close = clamp(closeRatePct, 1, 100) / 100;
    const totalWeight = Math.max(1, keywords.reduce((a, k) => a + Math.max(0, k.weight), 0));
    const rows = keywords.map((k) => {
      const budget = (Math.max(0, k.weight) / totalWeight) * keywordMonthlyBudget;
      const effCpc = Math.max(1, k.cpc);
      const clicks = Math.floor(budget / effCpc);
      const leads = Math.round(clicks * conv);
      const customers = Math.max(1, Math.round(clicks * conv * close));
      return { kw: k.kw, budget, clicks, leads, customers, cpc: effCpc };
    });
    const totals = rows.reduce(
      (a, row) => ({
        budget: a.budget + row.budget,
        clicks: a.clicks + row.clicks,
        leads: a.leads + row.leads,
        customers: a.customers + row.customers,
      }),
      { budget: 0, clicks: 0, leads: 0, customers: 0 }
    );
    return { rows, totals };
  }, [keywords, keywordMonthlyBudget, siteConvPct, closeRatePct]);

  /* ---------- مقایسهٔ A/B ---------- */
  const ab = React.useMemo(() => {
    const conv = clamp(siteConvPct, 0.1, 50) / 100;
    const cpc = Math.max(1, r.recommendedCpc);
    const A = budgetOutcome(budgetA, cpc, r.funnelRate, conv, r.profitPerCustomer);
    const B = budgetOutcome(budgetB, cpc, r.funnelRate, conv, r.profitPerCustomer);
    return { A, B };
  }, [budgetA, budgetB, r.recommendedCpc, r.funnelRate, r.profitPerCustomer, siteConvPct]);

  /* ---------- نمودار تخصیص ---------- */
  const allocationChartData = keywordPlan.rows.map((row) => ({
    name: row.kw,
    بودجه: Math.round(row.budget),
    کلیک: row.clicks,
  }));

  /* ---------- نمودار قیف سناریوی پیشنهادی ---------- */
  const recommended = r.scenarios.find((s) => s.recommended) ?? r.scenarios[1];
  const funnelData = [
    { name: "کلیک", تعداد: recommended.clicks },
    { name: "لید", تعداد: recommended.leads },
    { name: "مشتری", تعداد: recommended.customers },
  ];

  const copyText = React.useCallback(
    () =>
      [
        "نتیجهٔ ماشین‌حساب بودجه گوگل ادز — رنتال",
        `سود هر مشتری: ${formatCompactToman(r.profitPerCustomer)}`,
        `ارزش هر لید: ${formatNumber(Math.round(r.valuePerLead))} تومان`,
        `حداکثر CPC (سربه‌سر): ${formatNumber(Math.round(r.maxCpc))} تومان`,
        `CPC پیشنهادی: ${formatNumber(Math.round(r.recommendedCpc))} تومان`,
        ...r.scenarios.map(
          (s) =>
            `سناریوی ${s.label}: بودجهٔ روزانه ${formatCompactToman(s.dailyBudget)} · ماهانه ${formatCompactToman(s.monthlyBudget)} · ${toPersianDigits(s.clicks)} کلیک → ${toPersianDigits(s.leads)} لید → ${toPersianDigits(s.customers)} مشتری`
        ),
        "--- برنامه‌ریز کلمات کلیدی (ماهانه) ---",
        ...keywordPlan.rows.map(
          (row) =>
            `${row.kw}: بودجه ${formatCompactToman(row.budget)} · CPC ${formatNumber(row.cpc)} · ${toPersianDigits(row.clicks)} کلیک → ${toPersianDigits(row.leads)} لید → ${toPersianDigits(row.customers)} مشتری`
        ),
        `جمع: ${toPersianDigits(keywordPlan.totals.clicks)} کلیک · ${toPersianDigits(keywordPlan.totals.leads)} لید · ${toPersianDigits(keywordPlan.totals.customers)} مشتری`,
        "--- مقایسهٔ A/B ---",
        `بودجهٔ A (${formatCompactToman(budgetA)}): ${toPersianDigits(ab.A.clicks)} کلیک · ${toPersianDigits(ab.A.customers)} مشتری · سود خالص ${formatCompactToman(ab.A.netProfit)} · ROAS ${faDecimal(ab.A.roas, 2)}`,
        `بودجهٔ B (${formatCompactToman(budgetB)}): ${toPersianDigits(ab.B.clicks)} کلیک · ${toPersianDigits(ab.B.customers)} مشتری · سود خالص ${formatCompactToman(ab.B.netProfit)} · ROAS ${faDecimal(ab.B.roas, 2)}`,
      ].join("\n"),
    [r, keywordPlan, ab, budgetA, budgetB]
  );

  const setKeyword = (idx: number, patch: Partial<{ cpc: number; weight: number }>) => {
    setKeywords((prev) => prev.map((k, i) => (i === idx ? { ...k, ...patch } : k)));
  };

  return (
    <section
      id="google-ads-budget"
      aria-label="ماشین‌حساب بودجه گوگل ادز"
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
                  <Target className="h-4 w-4 text-primary" />
                  اقتصاد کسب‌وکار و قیف شما
                </h3>
                <ResetButton onClick={reset} />
              </div>

              <div className="space-y-4">
                <ToolGroupTitle>اقتصاد هر قرارداد</ToolGroupTitle>
                <ToolInput
                  label="میانگین ارزش هر قرارداد"
                  hint="میانگین مبلغ فاکتور هر قرارداد اجاره — همهٔ قراردادها را ببینید، نه فقط بزرگ‌ترین‌ها. برای اجاره تجهیزات معمولاً بین ۵ تا ۱۰۰ میلیون تومان."
                  value={avgOrderValue}
                  onChange={setAvgOrderValue}
                  min={100_000}
                  max={2_000_000_000}
                  step={1_000_000}
                  unit="تومان"
                  icon={Banknote}
                />
                <ToolInput
                  label="حاشیهٔ سود ناخالص (٪)"
                  hint="از هر قرارداد بعد از هزینه‌های مستقیم (حمل، تعمیر، سوخت، اپراتور) چه درصدی برای شما می‌ماند؟ قبل از مالیات و هزینه‌های اداری."
                  value={profitMarginPct}
                  onChange={setProfitMarginPct}
                  min={5}
                  max={95}
                  step={1}
                  unit="٪"
                  icon={Percent}
                />
              </div>

              <div className="space-y-5">
                <ToolGroupTitle>قیف بازاریابی — نرخ‌های تبدیل (قابل تنظیم)</ToolGroupTitle>
                <ToolSlider
                  label="نرخ تبدیل سایت به لید"
                  hint="از هر ۱۰۰ بازدید سایت چند نفر فرم می‌زنند یا تماس می‌گیرند؟ میانگین صنعت ۱ تا ۳٪ است."
                  value={siteConvPct}
                  onChange={setSiteConvPct}
                  min={0.5}
                  max={20}
                  step={0.5}
                  unit="٪"
                  icon={MousePointerClick}
                  formatValue={(v) => `${faDecimal(v, 1)}٪`}
                />
                <ToolSlider
                  label="نرخ بستن لید به مشتری"
                  hint="از هر ۱۰۰ لید (تماس/فرم)، چند قرارداد بسته می‌شود؟ در اجاره تجهیزات معمولاً ۲۰ تا ۵۰٪."
                  value={closeRatePct}
                  onChange={setCloseRatePct}
                  min={5}
                  max={100}
                  step={1}
                  unit="٪"
                  icon={UserCheck}
                  formatValue={(v) => `${toPersianDigits(v)}٪`}
                />
              </div>

              <ToolDisclaimer>
                <strong className="text-foreground">فرض‌های شفاف:</strong> CPC پیشنهادی ={" "}
                {toPersianDigits(75)}٪ حد سربه‌سر (۲۵٪ حاشیهٔ ایمنی). در سناریوها فرض شده
                محافظه‌کارانه نزدیک سقف، متعادل با CPC پیشنهادی و تهاجمی با بهینه‌سازی کمپین
                (۶۰٪ سقف) کلیک بخرد. CPC کلیدواژه‌های پیش‌فرض، میانگین تقریبی بازار ۱۴۰۵ ایران است —
                آن‌ها را با قیمت واقعی حراج کلمات خودتان جایگزین کنید. این ابزار تخمینی آموزشی است و
                جایگزین مشاورهٔ تبلیغات نیست.
              </ToolDisclaimer>
            </CardContent>
          </Card>

          {/* ------------- نتایج ------------- */}
          <div className="space-y-4 lg:col-span-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <HeroResultCard
                label="حداکثر هزینهٔ هر کلیک (CPC سربه‌سر)"
                value={formatNumber(Math.round(r.maxCpc))}
                unit="تومان"
                tone="primary"
                badge={
                  <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                    سقف پرداخت — بالاتر از این یعنی زیان
                  </Badge>
                }
                sub={<>فرمول: سود هر مشتری × نرخ تبدیل سایت × نرخ بستن</>}
              />
              <HeroResultCard
                label="CPC پیشنهادی برای بید"
                value={formatNumber(Math.round(r.recommendedCpc))}
                unit="تومان"
                tone="emerald"
                badge={
                  <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                    {toPersianDigits(75)}٪ سقف — با حاشیهٔ ایمنی
                  </Badge>
                }
                sub={<>با این سقف بید، به‌ازای هر مشتری هنوز سود می‌ماند</>}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <ToolStat
                label="سود هر مشتری"
                value={formatCompactToman(r.profitPerCustomer)}
                sub="ارزش قرارداد × حاشیهٔ سود"
                icon={TrendingUp}
                tone="primary"
              />
              <ToolStat
                label="ارزش آماری هر لید"
                value={`${formatNumber(Math.round(r.valuePerLead))}`}
                sub="سود مشتری × نرخ بستن"
                icon={Users}
                tone="primary"
              />
              <ToolStat
                label="کلیک لازم برای ۱ مشتری"
                value={`${toPersianDigits(Math.ceil(1 / Math.max(0.0001, r.funnelRate)))} کلیک`}
                sub="۱ ÷ (تبدیل سایت × نرخ بستن)"
                icon={MousePointerClick}
                tone="primary"
              />
            </div>

            {/* قیف سناریوی پیشنهادی — نمودار */}
            <ChartFrame
              title="قیف کلیک ← لید ← مشتری (سناریوی متعادل)"
              hint="شکاف ستون‌ها همان جایی است که پول هدر می‌رود — هرچه اسلایدرهای نرخ تبدیل را بالا ببرید، قیف جمع‌تر و هر کلیک ارزشمندتر می‌شود."
            >
              <ToolBarChart
                data={funnelData}
                xKey="name"
                height={200}
                series={[{ key: "تعداد", name: "تعداد در ماه", color: CHART_COLORS.primary }]}
              />
            </ChartFrame>

            {/* سه سناریو */}
            <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground">
                    بودجه و نتایج ماهانه در سه سناریو
                  </h4>
                  <Badge variant="secondary" className="border border-primary/20 bg-primary/10 text-[10px] text-primary">
                    هدف، تعداد مشتری را تعیین می‌کند
                  </Badge>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {r.scenarios.map((s) => (
                    <div
                      key={s.id}
                      className={`relative rounded-xl border p-3.5 transition-all ${
                        s.recommended
                          ? "border-primary/50 bg-primary/[0.06] shadow-md"
                          : "border-border bg-muted/20"
                      }`}
                    >
                      {s.recommended ? (
                        <span className="absolute -top-2 right-3 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground">
                          پیشنهاد ما
                        </span>
                      ) : null}
                      <h5 className={`text-xs font-bold ${s.recommended ? "text-primary" : "text-foreground"}`}>
                        {s.label}
                      </h5>
                      <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{s.desc}</p>

                      <div className="mt-3 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">بودجهٔ روزانه</span>
                          <span className="font-extrabold tabular-nums text-foreground">
                            {formatCompactToman(s.dailyBudget)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">بودجهٔ ماهانه</span>
                          <span className="font-bold tabular-nums text-foreground">
                            {formatCompactToman(s.monthlyBudget)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">کلیک → لید</span>
                          <span className="font-medium tabular-nums text-foreground">
                            {toPersianDigits(s.clicks)} ← {toPersianDigits(s.leads)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">مشتری جدید</span>
                          <span className="font-extrabold tabular-nums text-primary">
                            {toPersianDigits(s.customers)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-dashed border-border pt-2">
                          <span className="text-muted-foreground">هزینهٔ جذب هر مشتری</span>
                          <span className="font-bold tabular-nums text-foreground">
                            {formatCompactToman(s.cac)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">سود پس از تبلیغ</span>
                          <span
                            className={`font-bold tabular-nums ${
                              s.netProfit >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {formatCompactToman(s.netProfit)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-2 border-t border-dashed border-border pt-4">
                  <BreakdownRow
                    label={`سهم تبلیغ از سود هر مشتری (سناریوی ${recommended.label.split(" — ")[0]})`}
                    value={`${toPersianDigits(Math.round((recommended.cac / Math.max(1, r.profitPerCustomer)) * 100))}٪`}
                    share={recommended.cac / Math.max(1, r.profitPerCustomer)}
                    tone="bg-amber-500"
                  />
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    قاعدهٔ سالم: هزینهٔ جذب هر مشتری نباید بیش از یک‌سوم سودِ او شود؛ در اجاره تجهیزات
                    مشتری تکراری این قاعده را جا باز می‌کند — ارزش طول‌ عمر او را در{" "}
                    <a href="/calculators/lead-value" className="font-medium text-primary hover:underline">
                      ماشین‌حساب ارزش لید
                    </a>{" "}
                    ببینید.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* اکشن‌ها */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]" asChild>
                <Link href="/pricing" prefetch={false}>
                  سفارش‌ها را سیستماتیک ببندید — تریال ۷ روزه
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
              <CopyResultButton buildText={copyText} />
              <PrintResultButton />
            </div>
          </div>
        </div>

        {/* ================= برنامه‌ریز کلمات کلیدی — تمام عرض ================= */}
        <Card className="mt-6 border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Keyboard className="h-4 w-4 text-primary" />
                برنامه‌ریز بودجه در سطح کلیدواژه
              </h3>
              <Badge variant="secondary" className="w-fit border border-primary/20 bg-primary/10 text-[10px] text-primary">
                CPC پیش‌فرض = میانگین بازار ۱۴۰۵ ایران
              </Badge>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              بودجهٔ کل ماهانه را بین کلیدواژه‌ها با «وزن» تقسیم کنید؛ CPC هر کلیدواژه را با قیمت حراج واقعی
              خودتان عوض کنید. نتیجه: کلیک، لید و مشتری مورد انتظارِ هر کلیدواژه — محاسبه با نرخ‌های قیف بالا.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <ToolInput
                label="بودجهٔ کل ماهانهٔ کمپین"
                hint="همان عددی که قصد دارید در ماه به گوگل بدهید — بین کلیدواژه‌ها با وزن تقسیم می‌شود."
                value={keywordMonthlyBudget}
                onChange={setKeywordBudget}
                min={1_000_000}
                max={2_000_000_000}
                step={5_000_000}
                unit="تومان"
                icon={Banknote}
              />
              <ToolStat
                label="جمع مشتری مورد انتظار"
                value={toPersianDigits(keywordPlan.totals.customers)}
                sub={`${toPersianDigits(keywordPlan.totals.clicks)} کلیک و ${toPersianDigits(keywordPlan.totals.leads)} لید از کل کلیدواژه‌ها`}
                icon={Users}
                tone="primary"
              />
              <ToolStat
                label="هزینهٔ هر مشتری (کل کمپین)"
                value={formatCompactToman(
                  keywordPlan.totals.customers > 0 ? keywordPlan.totals.budget / keywordPlan.totals.customers : 0
                )}
                sub="بودجهٔ کل ÷ مشتریان مورد انتظار"
                icon={Scale}
                tone={keywordPlan.totals.customers > 0 && keywordPlan.totals.budget / keywordPlan.totals.customers < r.profitPerCustomer ? "emerald" : "rose"}
              />
            </div>

            <div className="mt-4 overflow-x-auto rounded-lg border border-border/60">
              <table className="w-full min-w-[680px] text-right text-[11px]">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-bold">کلیدواژه</th>
                    <th className="px-3 py-2 font-bold">CPC (تومان)</th>
                    <th className="px-3 py-2 font-bold">وزن تخصیص</th>
                    <th className="px-3 py-2 font-bold">بودجه</th>
                    <th className="px-3 py-2 font-bold">کلیک</th>
                    <th className="px-3 py-2 font-bold">لید</th>
                    <th className="px-3 py-2 font-bold">مشتری</th>
                  </tr>
                </thead>
                <tbody>
                  {keywordPlan.rows.map((row, idx) => (
                    <tr key={row.kw} className="border-t border-border/50">
                      <td className="px-3 py-2 font-bold text-foreground">{row.kw}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          dir="ltr"
                          min={500}
                          max={500_000}
                          step={500}
                          value={keywords[idx].cpc}
                          onChange={(e) => setKeyword(idx, { cpc: clamp(Number(e.target.value) || 0, 500, 500_000) })}
                          className="h-8 w-24 rounded-md border border-border bg-background px-2 text-left text-[11px] font-semibold tabular-nums text-foreground outline-none focus:border-primary/50"
                          aria-label={`CPC کلیدواژه ${row.kw}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          dir="ltr"
                          min={0}
                          max={100}
                          step={5}
                          value={keywords[idx].weight}
                          onChange={(e) => setKeyword(idx, { weight: clamp(Number(e.target.value) || 0, 0, 100) })}
                          className="h-8 w-16 rounded-md border border-border bg-background px-2 text-left text-[11px] font-semibold tabular-nums text-foreground outline-none focus:border-primary/50"
                          aria-label={`وزن کلیدواژه ${row.kw}`}
                        />
                      </td>
                      <td className="px-3 py-2 tabular-nums text-muted-foreground">{formatCompactToman(row.budget)}</td>
                      <td className="px-3 py-2 tabular-nums text-foreground">{toPersianDigits(row.clicks)}</td>
                      <td className="px-3 py-2 tabular-nums text-foreground">{toPersianDigits(row.leads)}</td>
                      <td className="px-3 py-2 tabular-nums font-bold text-primary">{toPersianDigits(row.customers)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-border bg-muted/30 font-bold">
                    <td className="px-3 py-2 text-foreground">جمع</td>
                    <td className="px-3 py-2 text-muted-foreground">—</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {toPersianDigits(keywords.reduce((a, k) => a + k.weight, 0))}
                    </td>
                    <td className="px-3 py-2 tabular-nums text-foreground">{formatCompactToman(keywordPlan.totals.budget)}</td>
                    <td className="px-3 py-2 tabular-nums text-foreground">{toPersianDigits(keywordPlan.totals.clicks)}</td>
                    <td className="px-3 py-2 tabular-nums text-foreground">{toPersianDigits(keywordPlan.totals.leads)}</td>
                    <td className="px-3 py-2 tabular-nums text-primary">{toPersianDigits(keywordPlan.totals.customers)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5">
              <ChartFrame
                title="تخصیص بودجه و کلیک به‌ازای هر کلیدواژه"
                hint="مقایسهٔ بودجهٔ هر کلیدواژه با تعداد کلیکی که می‌خرد — کلیدواژه‌ای که بودجهٔ زیادی می‌گیرد اما کلیک کمی می‌خرد، گران است."
              >
                <ToolBarChart
                  data={allocationChartData}
                  xKey="name"
                  height={250}
                  yToman
                  legend
                  series={[
                    { key: "بودجه", name: "بودجهٔ ماهانه", color: CHART_COLORS.primary },
                    { key: "کلیک", name: "تعداد کلیک", color: CHART_COLORS.amber },
                  ]}
                />
              </ChartFrame>
            </div>
          </CardContent>
        </Card>

        {/* ================= مقایسهٔ A/B — تمام عرض ================= */}
        <Card className="mt-6 border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <FlaskConical className="h-4 w-4 text-primary" />
                مقایسهٔ سناریوی A/B — دو بودجهٔ ماهانه
              </h3>
              <Badge variant="secondary" className="border border-primary/20 bg-primary/10 text-[10px] text-primary">
                محاسبه با CPC پیشنهادی
              </Badge>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              دو بودجهٔ مختلف را کنار هم بگذارید تا ببینید تومان اضافه چند مشتری اضافه می‌خرد و سود خالص کدام
              بیشتر است — «بازگشت هزینهٔ تبلیغ» (ROAS) سود هر تومان تبلیغ را نشان می‌دهد.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {(
                [
                  { key: "A", budget: budgetA, set: setBudgetA, label: "سناریوی A" },
                  { key: "B", budget: budgetB, set: setBudgetB, label: "سناریوی B" },
                ] as const
              ).map((sc) => {
                const out = ab[sc.key];
                const winner = out.netProfit >= (sc.key === "A" ? ab.B : ab.A).netProfit;
                return (
                  <div
                    key={sc.key}
                    className={`rounded-xl border p-4 transition-all ${
                      winner ? "border-primary/50 bg-primary/[0.06] shadow-md" : "border-border bg-muted/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-foreground">{sc.label}</h4>
                      {winner ? (
                        <Badge className="bg-primary px-2 text-[9px] text-primary-foreground">سود خالص بیشتر</Badge>
                      ) : null}
                    </div>
                    <div className="mt-3">
                      <ToolInput
                        label="بودجهٔ ماهانه"
                        hint="بودجه‌ای که در ماه به گوگل ادز اختصاص می‌دهید — با CPC پیشنهادی به کلیک تبدیل می‌شود."
                        value={sc.budget}
                        onChange={sc.set}
                        min={1_000_000}
                        max={2_000_000_000}
                        step={5_000_000}
                        unit="تومان"
                        icon={Banknote}
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-lg border border-border bg-background/60 p-2.5">
                        <span className="text-muted-foreground">کلیک</span>
                        <span className="mt-0.5 block font-extrabold tabular-nums text-foreground">
                          {toPersianDigits(out.clicks)}
                        </span>
                      </div>
                      <div className="rounded-lg border border-border bg-background/60 p-2.5">
                        <span className="text-muted-foreground">لید</span>
                        <span className="mt-0.5 block font-extrabold tabular-nums text-foreground">
                          {toPersianDigits(out.leads)}
                        </span>
                      </div>
                      <div className="rounded-lg border border-border bg-background/60 p-2.5">
                        <span className="text-muted-foreground">مشتری جدید</span>
                        <span className="mt-0.5 block font-extrabold tabular-nums text-primary">
                          {toPersianDigits(out.customers)}
                        </span>
                      </div>
                      <div className="rounded-lg border border-border bg-background/60 p-2.5">
                        <span className="text-muted-foreground">ROAS (سود ÷ هزینه)</span>
                        <span
                          className={`mt-0.5 block font-extrabold tabular-nums ${
                            out.roas >= 1 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {faDecimal(out.roas, 2)}×
                        </span>
                      </div>
                      <div className="col-span-2 rounded-lg border border-border bg-background/60 p-2.5">
                        <span className="text-muted-foreground">سود خالص پس از تبلیغ</span>
                        <span
                          className={`mt-0.5 block font-extrabold tabular-nums ${
                            out.netProfit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {formatCompactToman(out.netProfit)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/[0.04] p-3 text-[11px] leading-relaxed text-muted-foreground">
              <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <p>
                خواندن درست مقایسه: سناریویی که ROAS بالاتری دارد «بهداشت» بهتری دارد، اما سناریوی با سود
                خالص بیشتر پول بیشتری روی میز می‌گذارد. در اجاره تجهیزات معمولاً بودجهٔ بزرگ‌تر تا جایی می‌خرد
                که نرخ تبدیل سایت یا ظرفیت ناوگان محدودش نکند — سقف سودآور کلیک را از همین صفحه بگیرید و
                کمپین‌سازی گام‌به‌گام را در{" "}
                <a href="/blog/google-ads-rental-business" className="font-medium text-primary hover:underline">
                  راهنمای گوگل ادز اجاره تجهیزات
                </a>{" "}
                بخوانید.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
