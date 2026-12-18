"use client";

// ============================================================
// LicenseCountdownBadge — v61 (درخواست مالک)
// ============================================================
// «اشتراک لایسنس مثل نرم‌افزار حسابداری اقساطی هم بشه و اقساطی می‌خرن؛
//  نزدیک پرداخت، هدر داشبورد نشان بده — مثلاً ۷ روز مونده یا اعتبارتون
//  تموم بشه یا تا ۷ روز اقساطتون رو پرداخت کنید؛ روانشناسی‌شده و حرفه‌ای.»
//
// ویجت مینیمال هدر — نزدیک‌ترین رویداد پرداخت را با روانشناسی رفتاری نشان می‌دهد:
//   • قسط عقب‌افتاده      → قرمز + نبض ملایم (Loss Aversion + Urgency)
//   • قسط تا ≤۷ روز       → کهربایی + شمارندهٔ روز (Deadline Effect)
//   • تریال تا ≤۷ روز     → فیروزه‌ای (Endowed Progress — دستاورد حفظ شود)
//   • لایسنس تا ≤۱۴ روز   → کهربایی (Renewal window)
//   • هیچ‌کدام            → هیچ چیزی نمایش داده نمی‌شود (هدر تمیز)
//
// طراحی: فوق‌سبک — بدون کتابخانهٔ انیمیشن، فقط یک keyframe CSS؛
// فقط یک fetch از /api/license/status (به‌ازای باز شدن داشبورد).
// ============================================================

import * as React from "react";
import { Hourglass, CreditCard, AlarmClock, Sparkles } from "lucide-react";

interface InstallmentInfo {
  seq: number;
  count: number;
  paidCount: number;
  amountToman: number;
  dueDate: string;
  daysUntilDue: number;
  overdue: boolean;
}

interface CountdownData {
  kind: "installment" | "trial" | "license" | null;
  days: number;
  installment?: InstallmentInfo;
  endDate?: string | null;
}

const fa = (n: number) => n.toLocaleString("fa-IR", { maximumFractionDigits: 0 });
const toman = (n: number) => n.toLocaleString("fa-IR");

export function LicenseCountdownBadge({ token }: { token: string }) {
  const [data, setData] = React.useState<CountdownData | null>(null);
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/license/status", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const j = (await res.json()) as { data?: { countdown?: CountdownData } };
        if (alive && j.data?.countdown) setData(j.data.countdown);
      } catch {
        /* ساکت — ویجت هدر هرگز نباید خطا نشان بدهد */
      }
    };
    load();
    // بازخوانی هر ساعت (شمارنده تازه بماند بدون رفرش)
    const iv = setInterval(load, 60 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [token]);

  if (!data || !data.kind) return null;

  const openLicense = () => {
    window.dispatchEvent(
      new CustomEvent("hoshhesab:navigate", { detail: { module: "license" } })
    );
    setExpanded((v) => !v);
  };

  // ---------- محتوای روانشناسی‌شده بر اساس نوع رویداد ----------
  let icon: React.ReactNode;
  let text: string;
  let detail: string;
  let cls: string;
  let urgency = 0; // ۰=آرام ۱=متوسط ۲=فوری

  if (data.kind === "installment" && data.installment) {
    const ins = data.installment;
    const overdue = ins.overdue || data.days < 0;
    icon = <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    if (overdue) {
      urgency = 2;
      cls =
        "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400 animate-[lcb-pulse_2s_ease-in-out_infinite]";
      text = "قسط عقب‌افتاده";
      const late = Math.abs(data.days);
      detail = `قسط ${fa(ins.seq)} از ${fa(ins.count)} — ${toman(ins.amountToman)} تومان — ${late > 0 ? `${fa(late)} روز تأخیر` : "سررسید امروز"}؛ برای حفظ دسترسی کامل، همین امروز پرداخت کنید.`;
    } else {
      urgency = 1;
      cls = "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400";
      text =
        data.days === 0
          ? `قسط ${fa(ins.seq)} — سررسید امروز`
          : `تا ${fa(data.days)} روز: قسط ${fa(ins.seq)} از ${fa(ins.count)}`;
      detail = `قسط ${fa(ins.seq)} از ${fa(ins.count)} — ${toman(ins.amountToman)} تومان — سررسید ${new Date(ins.dueDate).toLocaleDateString("fa-IR")}. با پرداخت به‌موقع، سرویس شما بدون وقفه فعال می‌ماند.`;
    }
  } else if (data.kind === "trial") {
    icon = <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    cls = "border-primary/40 bg-primary/10 text-primary";
    urgency = data.days <= 2 ? 2 : 1;
    text =
      data.days === 0
        ? "آخرین روز دورهٔ رایگان"
        : `${fa(data.days)} روز تا پایان دورهٔ رایگان`;
    detail =
      data.days <= 2
        ? `فقط ${fa(data.days)} روز تا پایان دسترسی رایگان دارید. همین حالا فعال کنید تا داده‌ها، رزروها و فاکتورهایتان دست‌نخورده بماند.`
        : `دورهٔ رایگان ${fa(data.days)} روز دیگر تمام می‌شود. با فعال‌سازی امروز، همهٔ داده‌ها و تنظیماتتان حفظ می‌شود.`;
  } else {
    // license
    icon = <AlarmClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    urgency = data.days <= 5 ? 2 : 1;
    cls =
      data.days <= 5
        ? "border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-400"
        : "border-primary/40 bg-primary/10 text-primary";
    text = `اعتبار اشتراک: ${fa(data.days)} روز مانده`;
    detail = `اعتبار اشتراک شما ${fa(data.days)} روز دیگر تمام می‌شود. تمدید زودهنگام = بدون وقفه در سرویس + حفظ قیمت امروزی.`;
  }
  if (urgency === 2 && data.kind === "trial") {
    cls = "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400";
  }

  // نوار پیشرفت اقساط (شمارش بصری — Endowed Progress Effect)
  const progress =
    data.kind === "installment" && data.installment
      ? (data.installment.paidCount / data.installment.count) * 100
      : null;

  return (
    <div className="relative">
      <button
        onClick={openLicense}
        aria-label={detail}
        title={detail}
        className={`inline-flex items-center gap-1.5 h-9 max-w-[11rem] sm:max-w-none rounded-full border px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium transition-all hover:scale-[1.03] active:scale-95 ${cls}`}
      >
        {icon}
        <span className="truncate">{text}</span>
        <Hourglass className="hidden sm:inline h-3 w-3 opacity-60" aria-hidden="true" />
      </button>

      {/* کارت جزئیات — با کلیک باز/بسته می‌شود (روی موبایل هم کار می‌کند) */}
      {expanded && (
        <>
          <button
            className="fixed inset-0 z-40 cursor-default"
            aria-label="بستن جزئیات"
            onClick={() => setExpanded(false)}
            tabIndex={-1}
          />
          <div className="absolute top-11 end-0 z-50 w-72 rounded-xl border border-border bg-background/95 backdrop-blur-xl p-3.5 shadow-2xl space-y-2.5 lcb-pop">
            <div className="flex items-start gap-2">
              <span className="mt-0.5">{icon}</span>
              <div className="flex-1">
                <p className="text-xs font-bold text-foreground leading-5">{text}</p>
                <p className="text-[11px] text-muted-foreground leading-5 mt-1">{detail}</p>
              </div>
            </div>
            {progress !== null && (
              <div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                  <span>پیشرفت اقساط</span>
                  <span>
                    {fa(data.installment!.paidCount)} از {fa(data.installment!.count)} قسط
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.max(4, progress)}%` }}
                  />
                </div>
              </div>
            )}
            <button
              onClick={() => {
                setExpanded(false);
                window.dispatchEvent(
                  new CustomEvent("hoshhesab:navigate", { detail: { module: "license" } })
                );
              }}
              className="w-full h-9 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity"
            >
              {data.kind === "installment" ? "پرداخت قسط" : "فعال‌سازی / تمدید اشتراک"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default LicenseCountdownBadge;
