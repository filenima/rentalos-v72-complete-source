import { FileSignature, TrendingUp } from "lucide-react";

import { toPersianDigits } from "@/lib/persian";
import { Reveal } from "@/components/landing-v8/reveal";

/**
 * HeroGlassCards (v8.2 + TASK-3 دو-تم) — کارت‌های شیشه‌ای هیرو
 * ===========================================================================
 * کارت‌های شیشه‌ای تقویم موجودی — همه سطوح/متن‌ها از --lnd-* تغذیه می‌شوند:
 *  • تاریک = همان شیشهٔ دودی اسلیت قبلی؛ روشن = شیشهٔ سفید مات حرفه‌ای.
 *  • پنل «تقویم موجودی» + کارت شناور «قرارداد امضاشده» + «سود دستگاه».
 * سرور-رندر + انیمیشن‌های CSS فقط transform (l8-float) — بدون framer-motion.
 */

const fa = (n: number | string): string => toPersianDigits(n);

/** سلول‌های تقویم موجودی ماکاپ: r=رزرو f=آزاد m=تعمیر */
const CAL_CELLS: Array<"r" | "f" | "m"> = [
  "f", "f", "r", "r", "r", "f", "m",
  "r", "r", "f", "f", "r", "r", "r",
];

const EQUIPMENT = [
  { name: "ژنراتور ۱۰۰ کاوا", code: "EQ-1042" },
  { name: "بالابر ۱۸ متری", code: "EQ-1087" },
];

export function HeroGlassCards() {
  return (
    <div className="relative mx-auto hidden w-full max-w-md sm:block lg:max-w-none" dir="rtl">
      {/* پنل اصلی: تقویم موجودی — شیشهٔ دو-تم */}
      <Reveal delay={300}>
        <div
          className="lnd-glass-strong relative rounded-2xl p-4 sm:p-5"
          role="img"
          aria-label="نمای تقویم موجودی رنتال — وضعیت رزرو دو دستگاه در دو هفته"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold lnd-text">تقویم موجودی</p>
            <div className="flex items-center gap-3 text-[10px] font-medium lnd-muted">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[4px] bg-emerald-400" aria-hidden="true" />
                رزرو شده
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[4px] bg-slate-400 dark:bg-slate-500" aria-hidden="true" />
                تعمیرات
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[4px] bg-[var(--lnd-mock-cell-free)]" aria-hidden="true" />
                آزاد
              </span>
            </div>
          </div>

          {EQUIPMENT.map((eq, rowIdx) => (
            <div key={eq.code} className={rowIdx === 0 ? "mt-4" : "mt-3"}>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold lnd-text-2">{eq.name}</span>
                <span className="font-mono text-[10px] lnd-muted" dir="ltr">
                  {eq.code}
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-7 gap-1">
                {CAL_CELLS.slice(rowIdx * 7, rowIdx * 7 + 7).map((c, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={`flex h-6 items-center justify-center rounded-md text-[10px] font-bold ${
                      c === "r"
                        ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/40"
                        : c === "m"
                          ? "bg-slate-400 text-slate-900 shadow-sm shadow-black/20 dark:bg-slate-400 dark:text-slate-900"
                          : "bg-[var(--lnd-mock-cell-free)] lnd-muted"
                    }`}
                  >
                    {fa(i + 3)}
                  </span>
                ))}
              </div>
            </div>
          ))}

          <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--lnd-mock-card)] px-3 py-2.5">
            <span className="text-[11px] font-medium lnd-muted">اشغال این ماه</span>
            <span className="text-xs font-extrabold text-[var(--lnd-accent)]">
              {fa(86)}٪
              <span className="ms-1.5 font-medium lnd-muted">از ظرفیت</span>
            </span>
          </div>
        </div>
      </Reveal>

      {/* کارت شناور: قرارداد امضاشده */}
      <Reveal delay={550} className="l8-float absolute -top-9 -left-3 w-52 sm:-left-7 sm:w-56">
        <div
          className="lnd-glass-strong rounded-xl p-3"
          role="img"
          aria-label="اعلان امضای قرارداد دیجیتال در رنتال"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-lg shadow-emerald-500/40">
              <FileSignature className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold lnd-text">
                قرارداد CT-{fa(1024)} امضا شد
              </p>
              <p className="text-[10px] lnd-muted">ودیعه {fa(50)} میلیون ثبت شد</p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* کارت شناور: سود دستگاه */}
      <Reveal delay={700} className="l8-float-2 absolute -bottom-8 -right-2 w-56 sm:-right-6">
        <div
          className="lnd-glass-strong rounded-xl p-3"
          role="img"
          aria-label="گزارش سودآوری هر دستگاه در رنتال"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--lnd-accent)] text-white shadow-lg shadow-black/30">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold lnd-text">سود ژنراتور این ماه</p>
              <p className="text-[10px] font-bold text-[var(--lnd-accent)]">
                {fa(42)} میلیون تومان — بازده {fa(31)}٪
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
