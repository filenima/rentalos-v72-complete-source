import {
  Lock,
  TrendingUp,
  BellRing,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { bidi } from "@/components/landing-v8/bidi";

/**
 * HeroMockup (v8.1 — polish + TASK-3 دو-تم) — موکاپ داشبورد اجاره با CSS خالص
 * ===========================================================================
 * قطعهٔ مرکزی هیرو: قاب شیشه‌ای شامل سایدبار مینیاتوری، ردیف KPI،
 * نمودار پرشدگی هفتگی و منحنی نرم درآمد و جدول قراردادها.
 * • TASK-3: همهٔ سطوح/متن‌ها از --lnd-mock-* (globals.css) تغذیه می‌شوند —
 *   تاریک = همان داشبورد شیشه‌ای تیره قبلی؛ روشن = داشبورد سفیدِ تیز
 *   با خط‌های مویی و سایه‌های نرم (استایل Stripe/Linear).
 * • صفر تصویر/فونت/JS → هیچ توقف رنگی روی LCP ندارد.
 * • ورود: پرسپکتیو + فرود نرم (l8-mock — یک‌بار، CSS-only).
 * • فقط ۲ چیپ شناور در گوشه‌های غیرهمپوشان؛ توکن‌های لاتین با <bdi> ایزوله.
 */

const KPIS: Array<{ t: string; v: string; d: string; up: boolean }> = [
  { t: "نرخ بهره‌وری ناوگان", v: "۸۷٪", d: "+۴٪", up: true },
  { t: "رزروهای فعال", v: "۲۳", d: "+۶ این هفته", up: true },
  { t: "درآمد ماه", v: "۸۴۲ م.ت", d: "+۱۸٪", up: true },
  { t: "سررسید نزدیک", v: "۵ مورد", d: "پیگیری امروز", up: false },
];

/* پرشدگی واقع‌گرایانهٔ هفته (توزیع داده‌مانند، نه یکنواخت) */
const WEEK: Array<{ day: string; fill: number }> = [
  { day: "ش", fill: 40 },
  { day: "ی", fill: 65 },
  { day: "د", fill: 30 },
  { day: "س", fill: 80 },
  { day: "چ", fill: 55 },
  { day: "پ", fill: 90 },
  { day: "ج", fill: 70 },
];

/* POLLISH(B12): هر عدد قابل‌مشاهده فارسی — «UPS ۳۰kVA» به‌عنوان یک توکن
   لاتین یکپارچه داخل <bdi dir="ltr"> تا ترتیب ارقام/واحد به‌هم نریزد. */
const CONTRACTS: Array<{ c: string; t: ReactNode; st: string; tone: "on" | "go" | "warn" }> = [
  { c: "شرکت ساختمانی آریا", t: "۲ ژنراتور · ۱۲ روز", st: "فعال", tone: "on" },
  { c: "استودیو فیلم نور", t: "۳ لنز سینمایی · ۵ روز", st: "تحویل امروز", tone: "go" },
  {
    c: "مدیریت مجتمع مروارید",
    t: (
      <>
        <bdi dir="ltr">UPS ۳۰kVA</bdi> · ماهانه
      </>
    ),
    st: "سررسید ودیعه",
    tone: "warn",
  },
];

/* برچسب‌های کوتاه — با truncate، هیچ برشی وسط حروف رخ نمی‌دهد */
const SIDEBAR: Array<{ t: string; on?: boolean }> = [
  { t: "داشبورد", on: true },
  { t: "رزروها" },
  { t: "قراردادها" },
  { t: "تجهیزات" },
  { t: "تحویل" },
  { t: "تعمیرات" },
  { t: "گزارش‌ها" },
];

const CHIP_TONE: Record<string, string> = {
  on: "bg-primary/15 text-primary dark:bg-teal-400/15 dark:text-teal-200",
  go: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200",
  warn: "bg-rose-500/10 text-rose-700 dark:bg-rose-400/15 dark:text-rose-200",
};

function FloatChip({
  icon: Icon,
  title,
  sub,
  className,
  anim,
  ring = false,
}: {
  icon: LucideIcon;
  title: ReactNode;
  sub: string;
  className: string;
  anim: string;
  ring?: boolean;
}) {
  return (
    <div
      className={`${anim} lnd-glass-strong absolute z-20 hidden rounded-2xl px-3.5 py-2 lg:block ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`l8-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            ring ? "l8-ring" : ""
          }`}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div>
          <p className="text-[12px] font-black lnd-text">{title}</p>
          <p className="mt-0.5 text-[11px] font-semibold lnd-muted">{sub}</p>
        </div>
      </div>
    </div>
  );
}

export function HeroMockup() {
  return (
    <div className="relative mx-auto mt-8 max-w-5xl sm:mt-10">
      {/* هالهٔ پشت موکاپ — مهارشده داخل overflow-hidden هیرو؛
          l8-blob: بلور تزئینی روی موبایل سبک‌تر می‌شود (64px→36px) */}
      <div
        className="l8-blob absolute -inset-x-8 -top-10 bottom-6 rounded-[44px] blur-3xl"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--primary) 24%, transparent), transparent 72%)",
        }}
        aria-hidden="true"
      />

      {/* قاب مرورگر شیشه‌ای — دو-تم (تاریک = شیشهٔ دودی قبلی، روشن = شیشهٔ سفید) */}
      <div className="l8-mock relative overflow-hidden rounded-2xl border-[var(--lnd-glass-border)] bg-[var(--lnd-mock-frame)] shadow-[var(--lnd-panel-shadow)] backdrop-blur-xl" aria-hidden="true">
        {/* نوار مرورگر */}
        <div className="flex items-center gap-2 border-b border-[var(--lnd-mock-line)] bg-[var(--lnd-mock-bar)] px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-rose-400/90" />
          {/* m-brand: چراغ میانی macOS — کهربای برند به‌جای slate خاکستری-آبی */}
          <span className="h-3 w-3 rounded-full bg-amber-400/90" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/90" />
          <span className="mx-auto flex items-center gap-2 rounded-lg bg-[var(--lnd-mock-input)] px-4 py-1 text-[11px] font-semibold lnd-muted">
            <Lock className="h-3 w-3 text-primary" />
            <bdi dir="ltr">app.rentalos.ir</bdi>
            <span>— داشبورد عملیات اجاره</span>
          </span>
        </div>

        {/* بدنهٔ داشبورد */}
        <div className="grid gap-0 bg-[var(--lnd-mock-body)] sm:grid-cols-[176px_1fr]">
          {/* سایدبار */}
          <div className="hidden flex-col gap-1 border-l border-[var(--lnd-mock-line)] bg-[var(--lnd-mock-panel)] p-3.5 sm:flex">
            <div className="mb-3 flex items-center gap-2">
              <span className="l8-tile flex h-8 w-8 items-center justify-center rounded-lg text-[13px] font-black">
                R
              </span>
              <bdi dir="ltr" className="truncate text-[12.5px] font-extrabold lnd-text-2">
                رنتال
              </bdi>
            </div>
            {SIDEBAR.map((it) => (
              <span
                key={it.t}
                className={`flex w-full items-center gap-2 truncate rounded-lg px-3 py-2 text-[11.5px] ${
                  it.on
                    ? "bg-primary/12 font-black text-primary ring-1 ring-inset ring-primary/25 dark:bg-teal-400/20 dark:text-teal-200 dark:ring-teal-300/30"
                    : "font-bold lnd-muted"
                }`}
              >
                {it.on && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary dark:bg-teal-300" aria-hidden="true" />}
                <span className="truncate">{it.t}</span>
              </span>
            ))}
            <span className="mt-auto rounded-xl bg-[var(--lnd-mock-card)] p-3 text-[11px] font-semibold leading-5 lnd-muted">
              پلن رشد
              <span className="mt-1 block text-primary dark:text-teal-300">۲۳۴ از ۲۵۰ دستگاه</span>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--lnd-mock-cell-free)]">
                <span className="block h-full w-[86%] rounded-full bg-gradient-to-l from-teal-400 to-teal-500" />
              </span>
            </span>
          </div>

          {/* محتوای داشبورد */}
          <div className="p-4 sm:p-6">
            {/* KPI ها */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {KPIS.map((k) => (
                <div key={k.t} className="rounded-xl border border-[var(--lnd-mock-line)] bg-[var(--lnd-mock-card)] p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold lnd-muted">
                    <span className={`h-1.5 w-1.5 rounded-full ${k.up ? "l8-dot bg-teal-500 dark:bg-teal-400" : "bg-rose-400"}`} />
                    {k.t}
                  </p>
                  <p className="mt-1.5 text-[16px] font-black lnd-text">{k.v}</p>
                  <p className={`mt-0.5 text-[11px] font-bold ${k.up ? "text-primary dark:text-teal-300" : "text-rose-500 dark:text-rose-300"}`}>
                    {k.d}
                  </p>
                </div>
              ))}
            </div>

            {/* پرشدگی هفته + منحنی درآمد */}
            <div className="mt-4 grid gap-3 lg:grid-cols-[1.5fr_1fr]">
              {/* نمودار میله‌ای هفتگی — با خط‌راهنما و برچسب روزها */}
              <div className="rounded-xl border border-[var(--lnd-mock-line)] bg-[var(--lnd-mock-card-2)] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[12px] font-extrabold lnd-text-2">پرشدگی ناوگان این هفته</p>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:bg-teal-400/10 dark:text-teal-300">
                    به‌روزِ زنده
                  </span>
                </div>
                <div className="flex items-end gap-2" dir="rtl">
                  {WEEK.map((d) => (
                    <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="relative flex h-20 w-full items-end overflow-hidden rounded-md bg-[var(--lnd-mock-cell-free)]">
                        <span className="absolute inset-x-0 top-1/4 border-t border-dashed border-[var(--lnd-mock-line)]" aria-hidden="true" />
                        <span className="absolute inset-x-0 top-2/4 border-t border-dashed border-[var(--lnd-mock-line)]" aria-hidden="true" />
                        <span className="absolute inset-x-0 top-3/4 border-t border-dashed border-[var(--lnd-mock-line)]" aria-hidden="true" />
                        <div
                          className="w-full rounded-md bg-gradient-to-t from-teal-600 to-teal-400"
                          style={{ height: `${d.fill}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold lnd-muted">{d.day}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* منحنی نرم درآمد — مسیر ۳ نقطه‌ای با پرشدگی و نقطهٔ درخشان */}
              <div className="rounded-xl border border-[var(--lnd-mock-line)] bg-[var(--lnd-mock-card-2)] p-4">
                <p className="mb-3 text-[12px] font-extrabold lnd-text-2">درآمد اجاره (۶ ماه)</p>
                <div className="relative" dir="ltr">
                  <svg viewBox="0 0 100 44" className="h-20 w-full" fill="none" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="l8-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" style={{ stopColor: "var(--primary)", stopOpacity: 0.35 }} />
                        <stop offset="1" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="11" x2="100" y2="11" stroke="var(--lnd-mock-line)" strokeDasharray="3 4" />
                    <line x1="0" y1="22" x2="100" y2="22" stroke="var(--lnd-mock-line)" strokeDasharray="3 4" />
                    <line x1="0" y1="33" x2="100" y2="33" stroke="var(--lnd-mock-line)" strokeDasharray="3 4" />
                    <path d="M0 34 C 18 30, 30 22, 45 21 C 62 20, 74 12, 100 6 L100 44 L0 44 Z" fill="url(#l8-area)" />
                    <path
                      d="M0 34 C 18 30, 30 22, 45 21 C 62 20, 74 12, 100 6"
                      stroke="var(--primary)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span
                    className="l8-glow-dot l8-dot absolute right-0 top-[7%] h-2.5 w-2.5 translate-x-1/2 rounded-full"
                    style={{ background: "var(--primary)" }}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-[11px] font-bold text-primary dark:text-teal-300">+۱۸٪ نسبت به ماه قبل</p>
              </div>
            </div>

            {/* جدول قراردادهای اخیر */}
            <div className="mt-4 rounded-xl border border-[var(--lnd-mock-line)] bg-[var(--lnd-mock-card-2)] p-4">
              <p className="mb-3 text-[12px] font-extrabold lnd-text-2">قراردادهای اخیر</p>
              <div className="space-y-2">
                {CONTRACTS.map((r) => (
                  <div key={r.c} className="flex items-center justify-between rounded-lg bg-[var(--lnd-mock-card)] px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-extrabold lnd-text-2">{r.c}</p>
                      <p className="text-[11px] font-semibold lnd-muted">{typeof r.t === "string" ? bidi(r.t) : r.t}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${CHIP_TONE[r.tone]}`}>
                      {r.st}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* چیپ‌های شناور — فقط ۲ عدد، کاملاً بیرون از قاب (بالا/پایین)، بی‌همپوشانی با داده */}
      <FloatChip
        icon={BellRing}
        title="رزرو جدید — بیل مکانیکی"
        sub="۱۲ روز · از شنبهٔ آینده"
        className="-top-9 left-10 lg:-left-2"
        anim="l8-float"
        ring
      />
      <FloatChip
        icon={TrendingUp}
        title={
          <>
            <bdi dir="ltr">ROI</bdi> +۳۲٪
          </>
        }
        sub="بازگشت سرمایهٔ هر دستگاه"
        className="-bottom-9 left-16 lg:-left-2"
        anim="l8-float-2"
      />
    </div>
  );
}
