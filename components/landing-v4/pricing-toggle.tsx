"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { toPersianDigits } from "@/lib/persian";

/**
 * PricingToggle — تیزر تعرفه‌ها با لنگر قیمتی (Anchoring) (W1-c / v6)
 * ============================================================================
 * ترفند روان‌شناسی: Anchoring — قیمت «پس از افزایش» خط‌خورده بالای قیمت
 * فعلی نشان داده می‌شود تا قیمت فعلی ارزان‌تر درک شود؛ سوئیچ ماهانه/
 * سالانه با برچسب «۲ ماه رایگان» انتخاب سالانه را پیش‌فرض ذهنی می‌کند.
 * جزیرهٔ کلاینتِ کوچک: رندر اولیه (SSR) نمای ماهانه است — بدون Layout Shift.
 */

export interface PricingPlan {
  name: string;
  desc: string;
  /** قیمت فعلی ماهانه (میلیون تومان) */
  monthly: string;
  /** قیمت پس از افزایش — خط‌خورده (لنگر) */
  monthlyAfter: string;
  /** قیمت هر ماه در پرداخت سالانه (۲ ماه رایگان) */
  annualMonthly: string;
  features: string[];
  popular?: boolean;
}

const PLANS: PricingPlan[] = [
  {
    name: "شروع",
    desc: "برای دیجیتال‌کردن ناوگان کوچک",
    monthly: "۱٫۹",
    monthlyAfter: "۲٫۴",
    annualMonthly: "۱٫۶",
    features: ["تا ۵۰ دستگاه و ۲ کاربر", "رزرو، قرارداد و مالی", "پشتیبانی ایمیلی"],
  },
  {
    name: "رشد",
    desc: "انتخاب اکثر شرکت‌های اجاره‌ای",
    monthly: "۳٫۹",
    monthlyAfter: "۴٫۹",
    annualMonthly: "۳٫۲",
    features: ["تا ۲۵۰ دستگاه و ۵ کاربر", "همه ۹ ماژول + قرارداد دیجیتال", "گزارش سودآوری هر دستگاه"],
    popular: true,
  },
  {
    name: "سازمانی",
    desc: "برای ناوگان بزرگ و چند شعبه",
    monthly: "۷٫۹",
    monthlyAfter: "۹٫۹",
    annualMonthly: "۶٫۶",
    features: ["تا ۱٬۰۰۰ دستگاه و ۱۵ کاربر", "چند شعبه و انتقال تجهیزات", "گزارش‌های پیشرفته و API"],
  },
  {
    name: "اختصاصی",
    desc: "استقرار و ماژول اختصاصی",
    monthly: "از ۱۴٫۹",
    monthlyAfter: "از ۱۸٫۹",
    annualMonthly: "از ۱۲٫۴",
    features: ["استقرار و SLA اختصاصی", "ماژول سفارشی برای گردش‌کار شما", "مدیر موفقیت اختصاصی"],
  },
];

export function PricingToggle({ plans = PLANS }: { plans?: PricingPlan[] }) {
  const [annual, setAnnual] = React.useState(false);

  return (
    <div>
      {/* سوئیچ ماهانه/سالانه — لنگر + «۲ ماه رایگان» */}
      <div className="flex justify-center">
        <div
          role="group"
          aria-label="نوع پرداخت"
          className="relative inline-flex w-[21rem] max-w-full items-center rounded-full border border-slate-200 bg-slate-100 p-1"
        >
          <span
            aria-hidden="true"
            className={`absolute bottom-1 top-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-md shadow-slate-900/10 transition-transform duration-300 ease-out ${
              annual ? "-translate-x-full" : "translate-x-0"
            }`}
            style={{ right: "0.25rem" }}
          />
          <button
            type="button"
            onClick={() => setAnnual(false)}
            aria-pressed={!annual}
            className={`relative z-10 flex flex-1 items-center justify-center rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
              annual ? "text-slate-500 hover:text-slate-700" : "text-teal-700"
            }`}
          >
            ماهانه
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            aria-pressed={annual}
            className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold transition-colors ${
              annual ? "text-teal-700" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            سالانه
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
              annual ? "bg-amber-400 text-slate-900" : "bg-amber-100 text-amber-700"
            }`}>
              ۲ ماه رایگان
            </span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {plans.map((p) => (
          <article
            key={p.name}
            className={`relative flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${
              p.popular
                ? "border-teal-500 bg-gradient-to-b from-teal-50/80 to-white shadow-xl shadow-teal-900/10"
                : "border-slate-200/80 bg-white hover:border-teal-200 hover:shadow-xl hover:shadow-teal-900/5"
            }`}
          >
            {p.popular ? (
              <span className="absolute -top-3.5 right-6 rounded-full bg-teal-600 px-3.5 py-1.5 text-[10.5px] font-extrabold text-white shadow-lg shadow-teal-600/30">
                محبوب‌ترین
              </span>
            ) : null}
            <h3 className="text-[15px] font-extrabold text-slate-900">{p.name}</h3>
            <p className="mt-1 text-[11.5px] text-slate-500">{p.desc}</p>

            {/* بلوک قیمت — با سوئیچ، ورود انیمیشنی (بدون Layout Shift: ارتفاع ثابت) */}
            <div className="mt-4 flex min-h-[4.25rem] flex-col justify-end">
              {/* لنگر: قیمت پس از افزایش — خط‌خورده */}
              <p className="flex items-baseline gap-1.5 text-[12px] font-semibold text-slate-400">
                <span className="line-through decoration-rose-400/70 decoration-2" aria-label={`قیمت پس از افزایش: ${p.monthlyAfter} میلیون تومان`}>
                  {p.monthlyAfter}
                </span>
                <span className="text-[10px] font-medium">میلیون / ماه — پس از افزایش</span>
              </p>
              <p key={annual ? "a" : "m"} className="ros-price-in mt-0.5 flex items-baseline gap-1.5">
                <span className={`text-3xl font-black tabular-nums tracking-tight ${p.popular ? "text-teal-700" : "text-slate-900"}`}>
                  {annual ? p.annualMonthly : p.monthly}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  میلیون تومان / ماه
                </span>
              </p>
              <p className="mt-1 text-[10.5px] font-bold leading-4">
                {annual ? (
                  <span className="inline-flex items-center gap-1 text-amber-700">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    پرداخت سالانه — ۲ ماه رایگان
                  </span>
                ) : (
                  <span className="text-teal-700">قیمت فعلی پیش از افزایش تعرفه‌ها</span>
                )}
              </p>
            </div>

            <ul className="mt-5 flex-1 space-y-2.5">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[12.5px] leading-5 text-slate-600">
                  <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${p.popular ? "text-teal-600" : "text-teal-500"}`} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/pricing"
              className={`mt-6 inline-flex h-10 items-center justify-center rounded-xl text-[13px] font-bold transition-all ${
                p.popular
                  ? "bg-teal-600 text-white shadow-lg shadow-teal-600/25 hover:bg-teal-500"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-700"
              }`}
            >
              جزئیات پلن {p.name}
            </Link>
          </article>
        ))}
      </div>

      <style>{`
        @keyframes rosPriceIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .ros-price-in { animation: rosPriceIn .35s ease both; }
        @media (prefers-reduced-motion: reduce) { .ros-price-in { animation: none !important; } }
      `}</style>
    </div>
  );
}
