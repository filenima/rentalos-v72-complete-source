"use client";

/**
 * DepositCalculator — ماشین‌حساب ودیعه و خسارت (Task 6 — نسخهٔ ارتقایافته)
 * ============================================================================
 * دو حالت دارد (Tabs):
 *
 * ۱) محاسبهٔ ودیعه — منطق شفاف دو-مبنایی:
 *   • احتمال خسارت قرارداد = ۱ − (۱ − ریسک پایه)^(مدت ÷ ۱۰ روز)
 *   • هزینهٔ خسارت مورد انتظار = احتمال × برآورد هزینهٔ تعمیر
 *   • مبنای ارزش = ۲۰٪ ارزش تجهیز · مبنای ریسک = حداکثر (تعمیر، ۳× مورد انتظار)
 *   • ودیعهٔ پیشنهادی = حداکثر دو مبنای بالا، سقف ۵۰٪ ارزش تجهیز
 *   + نمودار مقایسهٔ ودیعه در برابر سناریوهای خسارت
 *
 * ۲) شبیه‌ساز تسویه خسارت:
 *   • خسارت واقعی هنگام بازگشت را وارد کنید → کسر از ودیعه، بازپرداخت،
 *     کسری جیب شما و رسید تسویه با تاریخ شمسی محاسبه می‌شود.
 *   • جدول ۵ سناریوی خسارت (بدون/جزئی/متوسط/سنگین/کل) با نمودار.
 *
 * همهٔ محاسبات در مرورگر — بدون ارسال داده. تاریخ‌ها شمسی (جلالی).
 */

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Banknote,
  CalendarDays,
  FileText,
  Landmark,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toPersianDigits, toJalali, formatCompactToman, formatNumber } from "@/lib/persian";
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
import { CHART_COLORS, ChartFrame, ToolBarChart } from "@/components/calculators/tool-charts";

/* ------------------------------------------------------------------ */
/* ثابت‌ها و پیش‌فرض‌ها                                                  */
/* ------------------------------------------------------------------ */

const RISK_BASELINE_DAYS = 10; // ریسک پایه به‌ازای هر ۱۰ روز اجاره
const VALUE_BASE_PCT = 0.2; // مبنای ارزش: ۲۰٪ ارزش تجهیز
const RISK_SAFETY = 3; // مبنای ریسک: ۳ برابر هزینهٔ مورد انتظار
const DEPOSIT_CAP_PCT = 0.5; // سقف منطقی ودیعه: ۵۰٪ ارزش تجهیز

const DEFAULTS = {
  equipmentValue: 300_000_000,
  rentalDays: 7,
  damageRiskPct: 10,
  repairCost: 15_000_000,
  actualDamage: 18_000_000,
  depositTaken: 60_000_000,
}; // FIX(T13): حذف as const — مقادیر عددی literal می‌شدند و SetStateAction<literal> با پراپ (v: number) => void سازگار نبود

/** سناریوهای خسارت برای جدول تسویه — کسر از ودیعه */
const DAMAGE_SCENARIOS = [
  { id: "none", label: "بدون خسارت", factor: 0 },
  { id: "minor", label: "جزئی", factor: 0.2 },
  { id: "medium", label: "متوسط", factor: 0.6 },
  { id: "major", label: "سنگین", factor: 1 },
  { id: "total", label: "کل (نوسازی کامل)", factor: 1.8 },
] as const;

/* ------------------------------------------------------------------ */
/* منطق محاسبه — ودیعه                                                 */
/* ------------------------------------------------------------------ */

interface DepositInput {
  equipmentValue: number;
  rentalDays: number;
  damageRiskPct: number;
  repairCost: number;
}

interface DepositResult {
  damageProbability: number; // ۰ تا ۱
  expectedDamage: number;
  valueBased: number;
  riskBased: number;
  recommended: number;
  recommendedPctOfValue: number;
  capped: boolean;
  coverageVsExpected: number;
  coverageVsWorstCase: number;
  winningBase: "value" | "risk";
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeDeposit(i: DepositInput): DepositResult {
  const risk = clamp(i.damageRiskPct, 0.5, 90) / 100;
  const days = Math.max(1, i.rentalDays);
  const value = Math.max(1, i.equipmentValue);
  const repair = Math.max(0, i.repairCost);

  const periods = days / RISK_BASELINE_DAYS;
  const damageProbability = Math.min(0.99, 1 - Math.pow(1 - risk, periods));

  const expectedDamage = damageProbability * repair;

  const valueBased = value * VALUE_BASE_PCT;
  const riskBased = Math.max(repair, expectedDamage * RISK_SAFETY);

  const rawRecommended = Math.max(valueBased, riskBased);
  const cap = value * DEPOSIT_CAP_PCT;
  const recommended = Math.min(rawRecommended, cap);
  const capped = rawRecommended > cap;

  return {
    damageProbability,
    expectedDamage,
    valueBased,
    riskBased,
    recommended,
    recommendedPctOfValue: recommended / value,
    capped,
    coverageVsExpected: expectedDamage > 0 ? recommended / expectedDamage : Infinity,
    coverageVsWorstCase: repair > 0 ? recommended / repair : Infinity,
    winningBase: valueBased >= riskBased ? "value" : "risk",
  };
}

/* ------------------------------------------------------------------ */
/* منطق محاسبه — تسویه خسارت                                           */
/* ------------------------------------------------------------------ */

interface SettlementInput {
  depositTaken: number;
  actualDamage: number;
  repairCost: number;
}

interface SettlementResult {
  deduction: number; // کسر از ودیعه
  refund: number; // بازپرداخت به مشتری
  shortfall: number; // کسری که ودیعه نمی‌پوشاند (جیب شما)
  coveredPct: number; // ٪ خسارت پوشش‌داده‌شده
  damagePctOfRepair: number; // خسارت نسبت به تعمیر کامل
}

function computeSettlement(i: SettlementInput): SettlementResult {
  const deduction = Math.min(i.depositTaken, i.actualDamage);
  const refund = Math.max(0, i.depositTaken - i.actualDamage);
  const shortfall = Math.max(0, i.actualDamage - i.depositTaken);
  const coveredPct = i.actualDamage > 0 ? Math.min(1, i.depositTaken / i.actualDamage) : 1;
  const damagePctOfRepair = i.repairCost > 0 ? Math.min(3, i.actualDamage / i.repairCost) : 0;
  return { deduction, refund, shortfall, coveredPct, damagePctOfRepair };
}

/* ------------------------------------------------------------------ */
/* کامپوننت اصلی                                                        */
/* ------------------------------------------------------------------ */

export function DepositCalculator() {
  const [equipmentValue, setEquipmentValue] = React.useState(DEFAULTS.equipmentValue);
  const [rentalDays, setRentalDays] = React.useState(DEFAULTS.rentalDays);
  const [damageRiskPct, setDamageRiskPct] = React.useState(DEFAULTS.damageRiskPct);
  const [repairCost, setRepairCost] = React.useState(DEFAULTS.repairCost);
  const [actualDamage, setActualDamage] = React.useState(DEFAULTS.actualDamage);
  const [depositTaken, setDepositTaken] = React.useState(DEFAULTS.depositTaken);

  const r = React.useMemo(
    () => computeDeposit({ equipmentValue, rentalDays, damageRiskPct, repairCost }),
    [equipmentValue, rentalDays, damageRiskPct, repairCost]
  );

  const s = React.useMemo(
    () => computeSettlement({ depositTaken, actualDamage, repairCost }),
    [depositTaken, actualDamage, repairCost]
  );

  const reset = React.useCallback(() => {
    setEquipmentValue(DEFAULTS.equipmentValue);
    setRentalDays(DEFAULTS.rentalDays);
    setDamageRiskPct(DEFAULTS.damageRiskPct);
    setRepairCost(DEFAULTS.repairCost);
    setActualDamage(DEFAULTS.actualDamage);
    setDepositTaken(DEFAULTS.depositTaken);
  }, []);

  /* جدول سناریوهای خسارت — بر مبنای ودیعهٔ پیشنهادی */
  const scenarioTable = React.useMemo(() => {
    return DAMAGE_SCENARIOS.map((sc) => {
      const dmg = sc.factor * repairCost;
      const deduction = Math.min(r.recommended, dmg);
      const refund = Math.max(0, r.recommended - dmg);
      const shortfall = Math.max(0, dmg - r.recommended);
      return {
        name: sc.label,
        خسارت: Math.round(dmg),
        بازپرداخت: Math.round(refund),
        کسری: Math.round(shortfall),
        deduction,
        refund,
        shortfall,
      };
    });
  }, [repairCost, r.recommended]);

  const scenarioChartData = scenarioTable.map((row) => ({
    name: row.name,
    ودیعه: Math.round(r.recommended),
    خسارت: row.خسارت,
    بازپرداخت: row.بازپرداخت,
  }));

  const jalaliToday = React.useMemo(() => toJalali(new Date()), []);
  const jalaliReturn = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + Math.round(rentalDays));
    return toJalali(d);
  }, [rentalDays]);

  const copyText = React.useCallback(
    () =>
      [
        "نتیجهٔ ماشین‌حساب ودیعه و خسارت — رنتال",
        `تاریخ: ${jalaliToday}`,
        `ودیعهٔ پیشنهادی: ${formatNumber(Math.round(r.recommended))} تومان (${toPersianDigits(Math.round(r.recommendedPctOfValue * 100))}٪ ارزش تجهیز)`,
        `مبنای ارزش (۲۰٪ ارزش): ${formatNumber(Math.round(r.valueBased))} تومان`,
        `مبنای ریسک (حداقل تعمیر / ۳× مورد انتظار): ${formatNumber(Math.round(r.riskBased))} تومان`,
        `احتمال خسارت در این قرارداد: ${toPersianDigits(Math.round(r.damageProbability * 100))}٪`,
        `هزینهٔ خسارت مورد انتظار: ${formatNumber(Math.round(r.expectedDamage))} تومان`,
        `پوشش ودیعه: ${faDecimal(Math.max(0, r.coverageVsExpected), 1)} برابر هزینهٔ مورد انتظار`,
        `پوشش بدترین حالت (تعمیر کامل): ${faDecimal(Math.max(0, r.coverageVsWorstCase), 1)} برابر`,
        "---",
        `شبیه‌ساز تسویه: ودیعهٔ دریافتی ${formatNumber(depositTaken)} تومان · خسارت واقعی ${formatNumber(actualDamage)} تومان`,
        `کسر از ودیعه: ${formatNumber(Math.round(s.deduction))} تومان`,
        `بازپرداخت به مشتری: ${formatNumber(Math.round(s.refund))} تومان`,
        `کسری پوشش‌داده‌نشده: ${formatNumber(Math.round(s.shortfall))} تومان`,
      ].join("\n"),
    [r, s, depositTaken, actualDamage, jalaliToday]
  );

  return (
    <section
      id="deposit"
      aria-label="ماشین‌حساب ودیعه و خسارت"
      className="relative overflow-hidden border-y border-border bg-muted/30 py-10 sm:py-14"
    >
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-24 right-[10%] h-56 w-56 rounded-full bg-primary/[0.05] blur-3xl" />
        <div className="absolute bottom-0 left-[5%] h-64 w-64 rounded-full bg-emerald-500/[0.04] blur-3xl" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <Tabs defaultValue="deposit" dir="rtl" className="w-full">
          <TabsList className="mx-auto mb-6 grid h-auto w-full max-w-xl grid-cols-2 rounded-xl p-1">
            <TabsTrigger value="deposit" className="h-10 rounded-lg text-xs font-bold sm:text-sm">
              <ShieldCheck className="ml-1.5 h-4 w-4" />
              محاسبهٔ ودیعهٔ پیشنهادی
            </TabsTrigger>
            <TabsTrigger value="settle" className="h-10 rounded-lg text-xs font-bold sm:text-sm">
              <FileText className="ml-1.5 h-4 w-4" />
              شبیه‌ساز تسویه خسارت
            </TabsTrigger>
          </TabsList>

          {/* ================== تب ۱: محاسبهٔ ودیعه ================== */}
          <TabsContent value="deposit" className="mt-0">
            <div className="grid gap-6 lg:grid-cols-5">
              {/* ------------- ورودی‌ها ------------- */}
              <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm lg:col-span-3">
                <CardContent className="space-y-6 p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      تجهیز، قرارداد و ریسک شما
                    </h3>
                    <ResetButton onClick={reset} />
                  </div>

                  <div className="space-y-4">
                    <ToolGroupTitle>۱. تجهیز و قرارداد</ToolGroupTitle>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <ToolInput
                        label="ارزش روز تجهیز"
                        hint="ارزش جایگزینی دستگاه امروز — نه قیمت خرید ۵ سال پیش. همان عددی که اگر دستگاه را از دست بدهید باید دوباره بخرید."
                        value={equipmentValue}
                        onChange={setEquipmentValue}
                        min={1_000_000}
                        max={5_000_000_000}
                        step={5_000_000}
                        unit="تومان"
                        icon={Banknote}
                      />
                      <ToolInput
                        label="مدت اجاره"
                        hint="مدت این قرارداد به روز — ریسک خسارت با طول مدت به‌صورت مرکب رشد می‌کند."
                        value={rentalDays}
                        onChange={setRentalDays}
                        min={1}
                        max={365}
                        step={1}
                        unit="روز"
                        icon={CalendarDays}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <ToolGroupTitle>۲. ریسک و خسارت</ToolGroupTitle>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <ToolInput
                        label="ریسک خسارت (٪ به‌ازای هر ۱۰ روز)"
                        hint="از هر ۱۰ قرارداد مشابه، چند موردش خسارت می‌آورد؟ سابقهٔ خودتان را ببینید — ۵ تا ۱۵٪ برای ابزار سبک، بالاتر برای تجهیزات پروژه‌ای."
                        value={damageRiskPct}
                        onChange={setDamageRiskPct}
                        min={1}
                        max={90}
                        step={1}
                        unit="٪"
                        icon={AlertTriangle}
                      />
                      <ToolInput
                        label="برآورد هزینهٔ هر خسارت"
                        hint="میانگین هزینهٔ تعمیر وقتی خسارت واقعاً می‌آید — نه بدترین حالت، نه خرده‌فرسودگی. تعمیرگاه خودتان چه عددی می‌دهد؟"
                        value={repairCost}
                        onChange={setRepairCost}
                        min={100_000}
                        max={2_000_000_000}
                        step={500_000}
                        unit="تومان"
                        icon={Wrench}
                      />
                    </div>
                  </div>

                  {/* منطق دو-مبنایی */}
                  <div className="space-y-2.5 rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      منطق محاسبه — دو مبنای رقیب
                    </h4>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      <strong className="text-foreground">مبنای ارزش (Value-based):</strong>{" "}
                      {toPersianDigits(20)}٪ ارزش تجهیز — برای تجهیزات گران؛ ودیعه باید انگیزهٔ «مراقبت» بسازد و
                      خسارت جدی را پوشش دهد، حتی اگر احتمالش کم باشد.
                    </p>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      <strong className="text-foreground">مبنای ریسک (Risk-based):</strong> حداکثر هزینهٔ کامل
                      تعمیر و {toPersianDigits(3)} برابر هزینهٔ مورد انتظار — برای تجهیزاتی که خسارتشان پرتکرار
                      است؛ ودیعه باید «میانگین سنگین‌تر از واقعیت» را پوشش دهد.
                    </p>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      <strong className="text-primary">ودیعهٔ پیشنهادی = بزرگ‌ترینِ این دو</strong> — چون ودیعه
                      باید هم بازدارنده باشد هم پوشش؛ سقف منطقی هم {toPersianDigits(50)}٪ ارزش است. مکتب سومی هم
                      «مبنای درآمد» (۱ تا ۲ برابر اجاره‌بهای قرارداد) است — نرخ قرارداد را از{" "}
                      <a href="/calculators/rental-pricing" className="font-medium text-primary hover:underline">
                        ماشین‌حساب قیمت‌گذاری اجاره
                      </a>{" "}
                      بگیرید.
                    </p>
                  </div>

                  <ToolDisclaimer>
                    <strong className="text-foreground">فرض‌های شفاف:</strong> ریسک پایه به‌ازای هر{" "}
                    {toPersianDigits(RISK_BASELINE_DAYS)} روز اجاره است و برای مدت‌های طولانی به‌صورت مرکب
                    رشد می‌کند؛ ضریب اطمینان مبنای ریسک {toPersianDigits(RISK_SAFETY)}× است. ودیعه جای بیمه
                    نیست — برای پوشش خسارت کل (سرقت، حادثهٔ کامل) از بیمه یا چک تضمین بانکی استفاده کنید. این
                    ابزار تخمینی آموزشی است و جایگزین مشاورهٔ حقوقی نیست.
                  </ToolDisclaimer>
                </CardContent>
              </Card>

              {/* ------------- نتایج تب ۱ ------------- */}
              <div className="space-y-4 lg:col-span-2">
                <HeroResultCard
                  label="ودیعهٔ پیشنهادی این قرارداد"
                  value={formatCompactToman(r.recommended)}
                  tone="primary"
                  badge={
                    <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                      ≈ {toPersianDigits(Math.round(r.recommendedPctOfValue * 100))}٪ ارزش تجهیز
                    </Badge>
                  }
                  sub={
                    r.capped
                      ? "مبنای ریسک بالاتر از سقف ۵۰٪ بود — برای پوشش کامل، مابه‌التفاوت را با چک تضمین یا بیمه بگیرید."
                      : `بر اساس ${r.winningBase === "value" ? "مبنای ارزش" : "مبنای ریسک"} — بزرگ‌ترینِ دو مبنای محاسبه‌شده`
                  }
                />

                {/* دو مبنای رقیب */}
                <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
                  <CardContent className="p-4 sm:p-5">
                    <h4 className="text-xs font-bold text-foreground">دو مبنای رقیب — کدام برنده شد؟</h4>
                    <div className="mt-3 space-y-3">
                      <div
                        className={`rounded-lg border p-3 transition-all ${
                          r.winningBase === "value" ? "border-primary/40 bg-primary/[0.06]" : "border-border bg-muted/20"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-foreground">
                            مبنای ارزش — {toPersianDigits(20)}٪ ارزش تجهیز
                          </span>
                          {r.winningBase === "value" ? (
                            <Badge className="bg-primary px-1.5 text-[9px] text-primary-foreground">ملاک نهایی</Badge>
                          ) : null}
                        </div>
                        <span className="mt-1 block text-base font-extrabold tabular-nums text-foreground">
                          {formatNumber(Math.round(r.valueBased))}{" "}
                          <span className="text-[10px] font-medium text-muted-foreground">تومان</span>
                        </span>
                        <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                          مناسب تجهیزات گران که «خسارت کم‌احتمال اما سنگین» دارند.
                        </p>
                      </div>

                      <div
                        className={`rounded-lg border p-3 transition-all ${
                          r.winningBase === "risk" ? "border-primary/40 bg-primary/[0.06]" : "border-border bg-muted/20"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-foreground">
                            مبنای ریسک — حداکثر تعمیر / {toPersianDigits(3)}× مورد انتظار
                          </span>
                          {r.winningBase === "risk" ? (
                            <Badge className="bg-primary px-1.5 text-[9px] text-primary-foreground">ملاک نهایی</Badge>
                          ) : null}
                        </div>
                        <span className="mt-1 block text-base font-extrabold tabular-nums text-foreground">
                          {formatNumber(Math.round(r.riskBased))}{" "}
                          <span className="text-[10px] font-medium text-muted-foreground">تومان</span>
                        </span>
                        <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                          مناسب تجهیزاتی که خسارتشان پرتکرار است؛ با مدت قرارداد رشد می‌کند.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <ToolStat
                    label="احتمال خسارت در این قرارداد"
                    value={`${toPersianDigits(Math.round(r.damageProbability * 100))}٪`}
                    sub={`ریسک ${toPersianDigits(damageRiskPct)}٪ در ${toPersianDigits(rentalDays)} روز`}
                    icon={AlertTriangle}
                    tone="amber"
                  />
                  <ToolStat
                    label="هزینهٔ خسارت مورد انتظار"
                    value={formatCompactToman(r.expectedDamage)}
                    sub="احتمال × برآورد هزینهٔ تعمیر"
                    icon={Wrench}
                    tone="amber"
                  />
                  <ToolStat
                    label="پوشش هزینهٔ مورد انتظار"
                    value={`${toPersianDigits(Math.min(999, Math.round(r.coverageVsExpected)))}×`}
                    sub="ودیعه ÷ هزینهٔ مورد انتظار هر قرارداد"
                    icon={ShieldCheck}
                    tone={r.coverageVsExpected >= 3 ? "emerald" : r.coverageVsExpected >= 1 ? "amber" : "rose"}
                  />
                  <ToolStat
                    label="پوشش بدترین حالت (تعمیر کامل)"
                    value={`${toPersianDigits(Math.round(r.coverageVsWorstCase))}×`}
                    sub="ودیعه ÷ برآورد کامل هزینهٔ تعمیر"
                    icon={ShieldCheck}
                    tone={r.coverageVsWorstCase >= 1 ? "emerald" : "rose"}
                  />
                </div>

                {/* نمودار: ودیعه در برابر سناریوهای خسارت */}
                <ChartFrame
                  title="ودیعهٔ پیشنهادی در برابر سناریوهای خسارت"
                  hint="ستون سبز = ودیعهٔ پیشنهادی؛ اگر ستون خسارت از ودیعه بلندتر شود، مابه‌التفاوت از جیب شما می‌رود."
                >
                  <ToolBarChart
                    data={scenarioChartData}
                    xKey="name"
                    height={230}
                    yToman
                    legend
                    series={[
                      { key: "ودیعه", name: "ودیعهٔ پیشنهادی", color: CHART_COLORS.primary },
                      { key: "خسارت", name: "هزینهٔ خسارت", color: CHART_COLORS.amber },
                      { key: "بازپرداخت", name: "بازپرداخت به مشتری", color: CHART_COLORS.teal },
                    ]}
                  />
                </ChartFrame>

                {/* اکشن‌ها */}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button className="h-11 flex-1 gap-1.5 shadow-md transition-all active:scale-[0.98]" asChild>
                    <Link href="/pricing" prefetch={false}>
                      ودیعه‌ها را سیستم دنبال کند — تریال ۷ روزه
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </Button>
                  <CopyResultButton buildText={copyText} />
                  <PrintResultButton />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ================== تب ۲: شبیه‌ساز تسویه ================== */}
          <TabsContent value="settle" className="mt-0">
            <div className="grid gap-6 lg:grid-cols-5">
              {/* ورودی‌های تسویه */}
              <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm lg:col-span-2">
                <CardContent className="space-y-6 p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                      <FileText className="h-4 w-4 text-primary" />
                      تسویهٔ پایان قرارداد
                    </h3>
                    <ResetButton onClick={reset} />
                  </div>

                  <div className="space-y-4">
                    <ToolGroupTitle>وضعیت ودیعه و خسارت واقعی</ToolGroupTitle>
                    <ToolInput
                      label="ودیعهٔ دریافتی مشتری"
                      hint="مبلغ ودیعه‌ای که واقعاً در شروع قرارداد گرفته‌اید — نقد، چک تضمین یا ترکیبی."
                      value={depositTaken}
                      onChange={setDepositTaken}
                      min={0}
                      max={5_000_000_000}
                      step={1_000_000}
                      unit="تومان"
                      icon={Landmark}
                    />
                    <ToolInput
                      label="هزینهٔ خسارت اعلامی"
                      hint="بعد از بازبینی تحویل، تعمیرگاه یا کارشناس شما چه عددی برای خسارت اعلام کرده؟ همان را وارد کنید — با عکس و برگهٔ تحویل مستند کنید."
                      value={actualDamage}
                      onChange={setActualDamage}
                      min={0}
                      max={5_000_000_000}
                      step={500_000}
                      unit="تومان"
                      icon={Wrench}
                    />
                  </div>

                  <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4 text-[11px] leading-relaxed text-muted-foreground">
                    <strong className="text-foreground">قاعدهٔ تسویهٔ حرفه‌ای:</strong> هزینهٔ مستند خسارت را از
                    ودیعه کسر کنید، باقی را ظرف ۲۴ تا ۴۸ ساعت بازگردانید و صورت‌حساب تسویه را شفاف بدهید. تأخیر
                    در بازپرداخت، سریع‌ترین راه از دست دادن مشتری تکراری است — چک‌لیست کامل چک تضمین و
                    پیگیری سررسید را در{" "}
                    <a href="/blog/rental-deposit-check-tracking" className="font-medium text-primary hover:underline">
                      راهنمای مدیریت ودیعه و چک تضمین
                    </a>{" "}
                    بخوانید.
                  </div>

                  <ToolDisclaimer>
                    <strong className="text-foreground">فرض‌های شفاف:</strong> سناریوهای جدول بر مبنای «برآورد
                    هزینهٔ هر خسارت» تب اول محاسبه می‌شوند (جزئی {toPersianDigits(20)}٪ · متوسط{" "}
                    {toPersianDigits(60)}٪ · سنگین {toPersianDigits(100)}٪ · کل {toPersianDigits(180)}٪).
                    محاسبات تخمینی و آموزشی است و جایگزین مشاورهٔ حقوقی نیست.
                  </ToolDisclaimer>
                </CardContent>
              </Card>

              {/* نتایج تسویه */}
              <div className="space-y-4 lg:col-span-3">
                <HeroResultCard
                  label="بازپرداخت ودیعه به مشتری"
                  value={formatCompactToman(s.refund)}
                  tone={s.shortfall > 0 ? "amber" : "emerald"}
                  badge={
                    <Badge variant="outline" className="mt-3 border-current/30 text-[11px]">
                      {s.shortfall > 0
                        ? `ودیعه ${formatCompactToman(s.shortfall)} کم آورد`
                        : "ودیعه کل خسارت را پوشش می‌دهد"}
                    </Badge>
                  }
                  sub={
                    <>
                      ودیعهٔ {formatCompactToman(depositTaken)} − خسارت {formatCompactToman(actualDamage)} ·
                      پوشش {toPersianDigits(Math.round(s.coveredPct * 100))}٪ از خسارت
                    </>
                  }
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <ToolStat
                    label="کسر از ودیعه"
                    value={formatCompactToman(s.deduction)}
                    sub="هزینهٔ خسارتِ پوشش‌داده‌شده"
                    icon={Wrench}
                    tone="amber"
                  />
                  <ToolStat
                    label="کسری جیب شما"
                    value={formatCompactToman(s.shortfall)}
                    sub="خسارتی که ودیعه نمی‌پوشاند"
                    icon={AlertTriangle}
                    tone={s.shortfall > 0 ? "rose" : "emerald"}
                  />
                  <ToolStat
                    label="خسارت نسبت به تعمیر کامل"
                    value={`${toPersianDigits(Math.round(s.damagePctOfRepair * 100))}٪`}
                    sub="شدت خسارت این پرونده"
                    icon={ShieldCheck}
                    tone="default"
                  />
                </div>

                {/* جدول سناریوهای تسویه */}
                <ChartFrame
                  title="جدول تسویه در ۵ سناریوی خسارت"
                  hint="با ودیعهٔ پیشنهادی همین ابزار (تب اول) — اگر ستون «کسری» غیر صفر بود، ودیعه را بالا ببرید یا چک تضمین اضافه کنید."
                >
                  <div className="overflow-x-auto rounded-lg border border-border/60">
                    <table className="w-full min-w-[520px] text-right text-[11px]">
                      <thead className="bg-muted/60 text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-bold">سناریو</th>
                          <th className="px-3 py-2 font-bold">هزینهٔ خسارت</th>
                          <th className="px-3 py-2 font-bold">کسر از ودیعه</th>
                          <th className="px-3 py-2 font-bold">بازپرداخت</th>
                          <th className="px-3 py-2 font-bold">کسری از جیب شما</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scenarioTable.map((row) => (
                          <tr key={row.name} className="border-t border-border/50">
                            <td className="px-3 py-2 font-bold text-foreground">{row.name}</td>
                            <td className="px-3 py-2 tabular-nums text-muted-foreground">
                              {formatCompactToman(row.خسارت)}
                            </td>
                            <td className="px-3 py-2 tabular-nums text-amber-600 dark:text-amber-400">
                              {formatCompactToman(row.deduction)}
                            </td>
                            <td className="px-3 py-2 tabular-nums text-emerald-600 dark:text-emerald-400">
                              {formatCompactToman(row.refund)}
                            </td>
                            <td
                              className={`px-3 py-2 tabular-nums ${
                                row.shortfall > 0 ? "font-bold text-rose-600 dark:text-rose-400" : "text-muted-foreground"
                              }`}
                            >
                              {row.shortfall > 0 ? formatCompactToman(row.shortfall) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </ChartFrame>

                {/* رسید تسویه شمسی — قابل چاپ */}
                <Card className="border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <BadgeCheck className="h-3.5 w-3.5 text-primary" />
                        پیش‌نویس رسید تسویه (قابل چاپ)
                      </h4>
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">
                        تاریخ {jalaliToday}
                      </Badge>
                    </div>
                    <div className="mt-3 space-y-2 rounded-xl border border-dashed border-border bg-muted/20 p-3 text-[11px] leading-relaxed">
                      <p className="text-foreground">
                        <strong>رسید تسویهٔ ودیعه و خسارت قرارداد اجاره تجهیزات</strong>
                      </p>
                      <p className="text-muted-foreground">
                        تاریخ تسویه (پیش‌بینی بازگشت تجهیز): {jalaliReturn} · ودیعهٔ دریافتی:{" "}
                        {formatNumber(depositTaken)} تومان · هزینهٔ خسارت اعلامی:{" "}
                        {formatNumber(actualDamage)} تومان
                      </p>
                      <div className="space-y-2 pt-1">
                        <BreakdownRow
                          label="۱. کسر هزینهٔ خسارت مستند از ودیعه"
                          value={`${formatNumber(Math.round(s.deduction))} تومان`}
                          share={depositTaken > 0 ? s.deduction / depositTaken : 0}
                          tone="bg-amber-500"
                        />
                        <BreakdownRow
                          label="۲. بازپرداخت ودیعه به مشتری"
                          value={`${formatNumber(Math.round(s.refund))} تومان`}
                          share={depositTaken > 0 ? s.refund / depositTaken : 0}
                          tone="bg-emerald-500"
                        />
                      </div>
                      <p className="text-muted-foreground">
                        امضای طرفین پس از بازبینی تجهیز · وضعیت تجهیز با عکسِ برگهٔ تحویل ثبت شده است.
                      </p>
                    </div>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <PrintResultButton label="چاپ رسید تسویه" />
                      <CopyResultButton buildText={copyText} label="کپی خلاصهٔ تسویه" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
