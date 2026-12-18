import Link from "next/link";
// FIX(v30-brand): برند پویا از پنل سوپرادمین — H1 و متن‌های معرفی
import { getBrandName } from "@/lib/brand-interpolate";

/**
 * SeoHero — محتوای بازاریابی سرور-رندرشده برای صفحه اصلی
 * ============================================================
 * صفحه اصلی اپلیکیشن (AppShell) محتوای خود را سمت کلاینت رندر می‌کند؛
 * برای اینکه HTML اولیه برای موتورهای جستجو غنی باشد (H1 + محتوای متنی +
 * لینک‌های داخلی)، این کامپوننت سروری در کنار AppShell رندر می‌شود و
 * پس از mount شدن لندینگ واقعی، توسط SeoHeroGate از دید کاربر پنهان می‌شود.
 *
 * دامنه: رنتال — سیستم‌عامل مدیریت اجاره تجهیزات.
 * این کامپوننت عمداً server component است (بدون "use client").
 */

/** لینک‌های داخلی اصلی — برای خزنده‌ها و کاربران بدون جاوااسکریپت */
const SEO_LINKS: { href: string; label: string; primary?: boolean }[] = [
  { href: "/pricing", label: "مشاهده تعرفه‌ها", primary: true },
  { href: "/features", label: "امکانات کامل" },
  { href: "/blog", label: "وبلاگ آموزشی اجاره تجهیزات" },
  { href: "/calculators", label: "ماشین‌حساب‌های اجاره تجهیزات" },
];

export async function SeoHero() {
  const brand = await getBrandName();
  return (
    <div
      id="seo-hero"
      dir="rtl"
      className="bg-background text-foreground antialiased"
    >
      <section className="mx-auto w-full max-w-7xl px-4 pb-12 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <p className="mb-3 inline-flex rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          سیستم‌عامل شرکت‌های اجاره تجهیزات
        </p>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          سیستم‌عامل مدیریت اجاره تجهیزات {brand}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {brand} یک پلتفرم ابری ایرانی برای مدیریت شرکت‌های اجاره تجهیزات
          است؛ از ماشین‌آلات ساختمانی و دوربین فیلم‌برداری تا ژنراتور، تجهیزات
          مجالس و تجهیزات پزشکی. همه‌ی رزروها در یک تقویم موجودی شاخص جمع
          می‌شوند، رزرو تکراری و تداخل تاریخ عملاً غیرممکن می‌شود و هر قرارداد
          با امضای دیجیتال، ودیعه و تعهداتش به‌صورت دیجیتال آرشیو می‌گردد —
          جایگزین کامل اکسل، تماس‌های تلفنی و قراردادهای چاپی.
        </p>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          اجاره‌بها، دیرکرد، خسارت و کسری به‌صورت خودکار در تسویه‌حساب نهایی
          هر قرارداد اعمال می‌شود؛ تحویل و بازگشت تجهیز با ثبت عکس قبل و بعد
          ثبت می‌گردد و گزارش سودآوری هر دستگاه نشان می‌دهد کدام تجهیز آب
          می‌خورد و کدام سرمایه شما را خوابانده است. ۷ روز اول رایگان است —
          بدون نیاز به کارت بانکی و با راه‌اندازی ۱۰ دقیقه‌ای.
        </p>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          برای دیدن تعرفه پلن‌ها، فهرست کامل امکانات، محتوای آموزشی مدیریت
          ناوگان اجاره‌ای و ماشین‌حساب‌های تخصصی این حوزه، از لینک‌های زیر
          استفاده کنید:
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {SEO_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={
                l.primary
                  ? "inline-flex items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
                  : "inline-flex items-center rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
              }
            >
              {l.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
