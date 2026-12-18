import type { Metadata } from "next";
import Link from "next/link";
import { Scale, ShieldCheck, ArrowLeft } from "lucide-react";

/* ============================================================
 * /legal — شرایط استفاده و حریم خصوصی (صفحهٔ عمومی SSR)
 * ============================================================
 * FIX(BH-3): فوتر لندینگ به /legal لینک می‌داد اما مسیر وجود نداشت (404).
 * محتوای کامل در components/views/legal-view.tsx (داخل پنل) نیز موجود است؛
 * این نسخهٔ عمومی همان متن‌های کلیدی را به‌صورت سئو-پسند و بدون لاگین
 * ارائه می‌کند. برای متن کامل حقوقی به پشتیبانی مراجعه شود.
 * ============================================================ */

export const metadata: Metadata = {
  title: "شرایط استفاده و حریم خصوصی | رنتال",
  description:
    "شرایط استفاده از نرم‌افزار اجاره تجهیزات رنتال، سیاست حریم خصوصی، مالکیت داده‌ها و ضمانت بازگشت وجه — به زبان ساده و شفاف.",
  alternates: { canonical: "/legal" },
  robots: { index: true, follow: true },
};

const TERMS: Array<{ title: string; body: string }> = [
  {
    title: "۱. پذیرش شرایط",
    body: "با ثبت‌نام و استفاده از رنتال، شرایط استفاده را می‌پذیرید. رنتال یک نرم‌افزار اشتراکی مدیریت اجاره تجهیزات است که توسط شرکت افق پلاس ارائه می‌شود.",
  },
  {
    title: "۲. حساب کاربری و امنیت",
    body: "مسئولیت حفظ محرمانگی رمز عبور و کنترل دسترسی کارمندان با شماست. احراز هویت دو مرحله‌ای، لاگ ورود و محدودیت IP از ابزارهای امنیتی در دسترس شماست. فعالیت‌های غیرقانونی از طریق حساب شما، مسؤولیت شماست.",
  },
  {
    title: "۳. اشتراک، پرداخت و تمدید",
    body: "اشتراک‌ها ماهانه یا سالانه هستند (سالانه شامل ۲ ماه تخفیف). دورهٔ آزمایشی ۷ روزه بدون نیاز به کارت بانکی است. در صورت عدم تمدید، حساب شما فقط‌خواندنی می‌شود و داده‌ها تا ۹۰ روز قابل خروجی‌گیری است.",
  },
  {
    title: "۴. ضمانت بازگشت وجه",
    body: "تا ۱۴ روز پس از اولین پرداخت، اگر راضی نبودید کل مبلغ بدون قیدوشرط بازگردانده می‌شود. کافی است از طریق تیکت پشتیبانی یا تماس مستقیم اعلام کنید.",
  },
  {
    title: "۵. سطح خدمات (SLA)",
    body: "هدف دسترس‌پذیری ۹۹٫۵٪ است. پشتیبانی فارسی ۷ روز هفته از ساعت ۹ تا ۲۱ از طریق تیکت، چت داخل برنامه و تلفن پاسخگوست. زمان پاسخ‌گویی هدف: حداکثر ۴ ساعت کاری.",
  },
  {
    title: "۶. محدودیت مسئولیت",
    body: "رنتال ابزار مدیریت است و مسئولیت صحت داده‌های ورودی و تصمیم‌های تجاری با کاربر است. مسئولیت ما حداکثر معادل مبلغ اشتراک دریافت‌شده در ۳ ماه اخیر است.",
  },
];

const PRIVACY: Array<{ title: string; body: string }> = [
  {
    title: "۱. چه داده‌هایی جمع می‌کنیم؟",
    body: "داده‌هایی که خودتان وارد می‌کنید (تجهیزات، مشتریان، قراردادها)، داده‌های فنی لازم برای سرو (لاگ ورود، نوع مرورگر) و داده‌های پرداخت (پردازش‌شده نزد درگاه‌های معتبر بانکی — شماره کارت هرگز نزد ما ذخیره نمی‌شود).",
  },
  {
    title: "۲. داده‌های شما متعلق به شماست",
    body: "هر زمان بخواهید خروجی کامل Excel/CSV از همهٔ داده‌هایتان دریافت می‌کنید. داده‌ها بدون اجازهٔ صریح شما با هیچ شخص ثالثی به اشتراک گذاشته نمی‌شود.",
  },
  {
    title: "۳. امنیت و پشتیبان‌گیری",
    body: "رمزنگاری در انتقال (TLS) و ذخیره‌سازی، پشتیبان‌گیری خودکار روزانه، کنترل دسترسی نقش‌محور و لاگ کامل تغییرات. سرورها داخل ایران میزبانی می‌شوند.",
  },
  {
    title: "۴. کوکی‌ها",
    body: "فقط کوکی‌های ضروری نشست (ورود) و ترجیحات (تم، زبان) استفاده می‌شود. ابزار تحلیل ترافیک به‌صورت ناشناس و قابل غیرفعال‌سازی از تنظیمات است.",
  },
  {
    title: "۵. حذف حساب و داده‌ها",
    body: "با درخواست حذف حساب، همهٔ داده‌های شما پس از ۳۰ روز مهلت انصراف، به‌طور کامل و غیرقابل بازگشت حذف می‌شود و تأییدیهٔ آن ارائه می‌گردد.",
  },
];

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-800" dir="rtl">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="رنتال — بازگشت به صفحه اصلی">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 text-sm font-black text-white">
              R
            </span>
            <span className="text-[15px] font-extrabold text-stone-900">رنتال</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-[12.5px] font-bold text-stone-600 transition hover:border-teal-300 hover:text-teal-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            بازگشت به سایت
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-black tracking-tight text-stone-900">شرایط استفاده و حریم خصوصی</h1>
        <p className="mt-3 text-[14px] leading-8 text-stone-500">
          آخرین به‌روزرسانی: آبان ۱۴۰۵ — این صفحه خلاصهٔ شفاف حقوق شماست. برای دریافت متن کامل حقوقی، با
          پشتیبانی تماس بگیرید.
        </p>

        <section aria-labelledby="terms-title" className="mt-10">
          <h2 id="terms-title" className="flex items-center gap-2.5 text-xl font-black text-stone-900">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            شرایط استفاده
          </h2>
          <div className="mt-5 space-y-4">
            {TERMS.map((s) => (
              <article key={s.title} className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="text-[14.5px] font-extrabold text-stone-800">{s.title}</h3>
                <p className="mt-2 text-[13.5px] leading-8 text-stone-600">{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="privacy-title" className="mt-12">
          <h2 id="privacy-title" className="flex items-center gap-2.5 text-xl font-black text-stone-900">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            حریم خصوصی
          </h2>
          <div className="mt-5 space-y-4">
            {PRIVACY.map((s) => (
              <article key={s.title} className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="text-[14.5px] font-extrabold text-stone-800">{s.title}</h3>
                <p className="mt-2 text-[13.5px] leading-8 text-stone-600">{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-teal-200 bg-teal-50/60 p-6 text-center">
          <p className="text-[14px] font-extrabold text-teal-900">سوالی دربارهٔ حقوقتان دارید؟</p>
          <p className="mt-2 text-[13px] leading-7 text-teal-800/80">
            پشتیبانی فارسی ما ۷ روز هفته پاسخگوست — از طریق تیکت داخل برنامه یا تماس مستقیم.
          </p>
          <Link
            href="/auth?start=trial"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-l from-teal-600 to-teal-500 px-6 text-[13.5px] font-extrabold text-white shadow-lg shadow-teal-500/25 transition hover:-translate-y-0.5"
          >
            شروع رایگان ۷ روزه
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6 text-center text-[12px] text-stone-400">
        © {new Date().getFullYear()} رنتال — محصول شرکت افق پلاس. تمام حقوق محفوظ است.
      </footer>
    </div>
  );
}
