import type { ReactNode } from "react";

import { Reveal } from "@/components/landing-v8/reveal";

/**
 * SectionHeader (v8.2) — تیتر ادیتوریالی بخش‌ها
 * ===========================================================================
 * بازتولیدِ سرور-رندرِ همان الگوی تیتر لندینگ اصلی (landing-dynamic):
 *  • eyebrow: خط کوتاه رنگی + متن ریز بولد (به‌جای pill قبلی)
 *  • عنوان درشت extrabold با tracking-tight
 *  • چیدمان «split»: عنوان در یک سو، توضیح در سوی دیگر (دسکتاپ) —
 *    یا «center» برای بخش‌های نظرات/سوالات.
 *  • حالت dark برای سطوح تیرهٔ ثابت (اسلیت).
 * انیمیشن ورود همان Reveal مشترک (transform/opacity، بدون framer-motion).
 */

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "split",
  dark = false,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  align?: "split" | "center";
  dark?: boolean;
}) {
  const eyebrowText = dark ? "text-emerald-300" : "text-teal-700 dark:text-teal-300";
  const eyebrowDash = dark ? "bg-emerald-400" : "bg-emerald-500";
  const titleText = dark ? "text-white" : "text-foreground";
  const descText = dark ? "text-slate-300" : "text-muted-foreground";

  if (align === "center") {
    return (
      <div className="mx-auto max-w-3xl text-center">
        <Reveal>
          <span className={`inline-flex items-center gap-2 text-xs font-bold tracking-wide ${eyebrowText}`}>
            <span className={`h-1 w-6 rounded-full ${eyebrowDash}`} aria-hidden="true" />
            {eyebrow}
          </span>
        </Reveal>
        <Reveal delay={60}>
          <h2 className={`mt-4 text-3xl font-extrabold leading-[1.25] tracking-tight sm:text-4xl ${titleText}`}>
            {title}
          </h2>
        </Reveal>
        {description ? (
          <Reveal delay={120}>
            <p className={`mt-4 text-base leading-relaxed sm:text-lg ${descText}`}>{description}</p>
          </Reveal>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <Reveal>
          <span className={`inline-flex items-center gap-2 text-xs font-bold tracking-wide ${eyebrowText}`}>
            <span className={`h-1 w-6 rounded-full ${eyebrowDash}`} aria-hidden="true" />
            {eyebrow}
          </span>
        </Reveal>
        <Reveal delay={60}>
          <h2 className={`mt-4 text-3xl font-extrabold leading-[1.25] tracking-tight sm:text-4xl ${titleText}`}>
            {title}
          </h2>
        </Reveal>
      </div>
      {description ? (
        <Reveal delay={120} className="lg:pb-1.5">
          <p className={`max-w-md text-sm leading-relaxed sm:text-base ${descText} lg:text-left`}>{description}</p>
        </Reveal>
      ) : null}
    </div>
  );
}
