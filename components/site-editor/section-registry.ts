import type { CustomSectionType, SiteCustomSection } from "@/lib/site-content";

/**
 * section-registry — رجیستری سکشن‌ها و فیلدهای قابل ویرایش صفحه فرود
 * ============================================================================
 * این فایل «منبع حقیقت» ویرایشگر است: شناسهٔ سکشن‌ها ( همان id های واقعی
 * wrapper های app/page.tsx)، عنوان فارسی هر سکشن (برچسب overlay / لیست
 * مدیریت سکشن‌ها) و فیلدهای متنی قابل بازنویسی با مسیر (path) یکسان با
 * کلیدهای overrides.fields که t() در app/page.tsx مصرف می‌کند.
 *
 * v70/T3-a: بازنویسی کامل — سکشن‌های واقعی لندینگ رنتال:
 * hero, logos, stats, problems, features, online-store, how, industries,
 * excel, pricing, testimonials, faq, cta, footer
 * (مقادیر default دقیقاً از کپی فعلی app/page.tsx برداشته شده‌اند.)
 */

// ============ انواع ============

export interface SectionFieldDef {
  /** مسیر فیلد — همان کلید در overrides.fields و در t() صفحهٔ فرود */
  path: string;
  /** برچسب فارسی در فرم ویرایش */
  label: string;
  /** مقدار پیش‌فرض (متن فعلی کد) — خالی یعنی «مقدار داینامیک/بدون override» */
  default: string;
  /** Textarea به‌جای Input */
  multiline?: boolean;
  /** فیلد لینک/URL است */
  isLink?: boolean;
  /** فیلد عددی است (مثل قیمت/آمار) */
  isNumber?: boolean;
  /** فیلد آدرس تصویر است — دکمهٔ آپلود (/api/files/upload) کنارش رندر می‌شود */
  isImage?: boolean;
}

export interface SectionMeta {
  id: string;
  title: string;
  description?: string;
  fields: SectionFieldDef[];
}

// ============ سکشن‌های اصلی صفحه فرود (به ترتیب پیش‌فرض) ============

export const SECTION_META: SectionMeta[] = [
  {
    id: "hero",
    title: "هیرو (معرفی محصول)",
    description: "بخش آبی-تیره بالای صفحه با عنوان اصلی و دکمه‌های شروع/دمو",
    fields: [
      { path: "hero.eyebrow", label: "متن چیپ بالای عنوان", default: "سیستم‌عامل تخصصی اجاره تجهیزات در ایران" },
      { path: "hero.title1", label: "عنوان H1 — بخش اول", default: "نرم‌افزار اجاره تجهیزات که" },
      { path: "hero.title2", label: "عنوان H1 — بخش برجسته (سبز)", default: "کل چرخهٔ کسب‌وکارت" },
      { path: "hero.title3", label: "عنوان H1 — بخش سوم", default: "را می‌چرخاند" },
      {
        path: "hero.subtitle",
        label: "زیرعنوان",
        default:
          "رزرو، قرارداد، تحویل، بازگشت، تسویه و سودآوری هر دستگاه — همه در یک داشبورد فارسی که از همین امروز برای شما کار می‌کند.",
        multiline: true,
      },
      { path: "hero.cta1", label: "متن دکمه اصلی", default: "شروع رایگان" },
      { path: "hero.cta1.href", label: "لینک دکمه اصلی", default: "/auth?start=trial", isLink: true },
      { path: "hero.cta1.badge", label: "بج کوچک دکمه اصلی", default: "۷ روز" },
      { path: "hero.cta2", label: "متن دکمه دوم (دمو)", default: "تماشای دمو" },
      { path: "hero.cta2.href", label: "لینک دکمه دوم", default: "/auth?start=demo", isLink: true },
      { path: "hero.cta2.hint", label: "متن کمکی کنار دکمه دوم", default: "بدون ثبت‌نام" },
      { path: "hero.trust1", label: "مورد اعتماد ۱", default: "بدون نیاز به کارت بانکی" },
      { path: "hero.trust2", label: "مورد اعتماد ۲", default: "راه‌اندازی ۱۰ دقیقه‌ای" },
      { path: "hero.trust3", label: "مورد اعتماد ۳", default: "پشتیبانی فارسی" },
      { path: "hero.rating", label: "امتیاز نمایشی هیرو", default: "۴٫۹" },
      { path: "hero.socialProof", label: "متن اثبات اجتماعی", default: "۶۴۰+ شرکت اجاره‌ای" },
      {
        path: "hero.image",
        label: "تصویر ستون کناری هیرو (خالی = کارت‌های شیشه‌ای پیش‌فرض)",
        default: "",
        isLink: true,
        isImage: true,
      },
    ],
  },
  {
    id: "logos",
    title: "نوار اعتماد و سازگاری",
    description: "نوار «سازگار با» + مارکی صنایع زیر آن",
    fields: [
      { path: "logos.title", label: "متن معرفی", default: "سازگار با" },
      { path: "logos.item1", label: "آیتم ۱", default: "زرین‌پال" },
      { path: "logos.item2", label: "آیتم ۲", default: "درگاه بانک‌ها" },
      { path: "logos.item3", label: "آیتم ۳", default: "ووکامرس" },
      { path: "logos.item4", label: "آیتم ۴", default: "افق پلاس" },
      { path: "logos.item5", label: "آیتم ۵", default: "پرداخت کارت‌به‌کارت" },
      { path: "logos.badge1", label: "بج ۱", default: "نماد اعتماد الکترونیکی" },
      { path: "logos.badge2", label: "بج ۲", default: "ساماندهی رسانه‌های دیجیتال" },
    ],
  },
  {
    id: "stats",
    title: "نوار آمار",
    description: "۴ آمار کلیدی (مقدار عددی + برچسب)",
    fields: [
      { path: "stats.value1", label: "مقدار آمار ۱ (عدد)", default: "72", isNumber: true },
      { path: "stats.label1", label: "برچسب آمار ۱", default: "کاهش خطای رزرو" },
      { path: "stats.value2", label: "مقدار آمار ۲ (عدد)", default: "3", isNumber: true },
      { path: "stats.label2", label: "برچسب آمار ۲", default: "سرعت تسویهٔ حساب" },
      { path: "stats.value3", label: "مقدار آمار ۳ (عدد)", default: "640", isNumber: true },
      { path: "stats.label3", label: "برچسب آمار ۳", default: "شرکت اجاره‌ای فعال" },
      { path: "stats.value4", label: "مقدار آمار ۴ (عدد)", default: "4.9", isNumber: true },
      { path: "stats.label4", label: "برچسب آمار ۴", default: "امتیاز رضایت کاربران" },
    ],
  },
  {
    id: "problems",
    title: "دردها (وضعیت موجود)",
    description: "۴ کارت شماره‌دار مشکلات مدیریت اجاره",
    fields: [
      { path: "problems.eyebrow", label: "برچسب", default: "وضعیت موجود" },
      { path: "problems.title1", label: "عنوان — بخش اول", default: "هر روز بدون" },
      { path: "problems.title2", label: "عنوان — بخش برجسته (سبز)", default: "رنتال" },
      {
        path: "problems.subtitle",
        label: "زیرعنوان",
        default:
          "مدیریت اجاره با اکسل و دفتر و تماس تلفنی، روزی چند هزینهٔ پنهان به شما می‌دهد؛ هزینه‌ای که در هیچ گزارشی دیده نمی‌شود.",
        multiline: true,
      },
      { path: "problems.card1.title", label: "کارت ۱ — عنوان", default: "قراردادها کجا هستند؟" },
      {
        path: "problems.card1.desc",
        label: "کارت ۱ — توضیح",
        default: "فایل‌های پراکنده در واتس‌اپ، اکسل و کمد — هر بار ۲۰ دقیقه جستجو برای یک تاریخ تحویل.",
        multiline: true,
      },
      { path: "problems.card1.fix", label: "کارت ۱ — راه‌حل", default: "آرشیو دیجیتال با جست‌وجوی لحظه‌ای" },
      { path: "problems.card2.title", label: "کارت ۲ — عنوان", default: "رزرو دوباره و تداخل" },
      {
        path: "problems.card2.desc",
        label: "کارت ۲ — توضیح",
        default: "دستگاهی که همین هفته به دو مشتری قول داده شده؛ خسارت اعتبار و جبران پرهزینه.",
        multiline: true,
      },
      { path: "problems.card2.fix", label: "کارت ۲ — راه‌حل", default: "تقویم موجودی با قفل ضدتداخل" },
      { path: "problems.card3.title", label: "کارت ۳ — عنوان", default: "ودیعه‌های فراموش‌شده" },
      {
        path: "problems.card3.desc",
        label: "کارت ۳ — توضیح",
        default: "چک‌ها و ودیعه‌هایی که سر موعد پیگیری نمی‌شوند — پول شما در جیب دیگران می‌ماند.",
        multiline: true,
      },
      { path: "problems.card3.fix", label: "کارت ۳ — راه‌حل", default: "یادآوری خودکار سر موعد ودیعه" },
      { path: "problems.card4.title", label: "کارت ۴ — عنوان", default: "سود نامعلوم هر دستگاه" },
      {
        path: "problems.card4.desc",
        label: "کارت ۴ — توضیح",
        default: "چند روز کار دستی برای درآمد، بدهی و سود هر دستگاه — با خطای انسانی تضمین‌شده.",
        multiline: true,
      },
      { path: "problems.card4.fix", label: "کارت ۴ — راه‌حل", default: "گزارش سود هر دستگاه در ۱۰ ثانیه" },
    ],
  },
  {
    id: "features",
    title: "ماژول‌ها (۱۳ ماژول یکپارچه)",
    description: "گرید کارت‌های ماژول — عنوان و توضیح هر ماژول",
    fields: [
      { path: "features.eyebrow", label: "برچسب", default: "۱۳ ماژول یکپارچه" },
      { path: "features.title", label: "عنوان", default: "هر قابلیت، دقیقاً برای چرخهٔ اجاره ساخته شده" },
      {
        path: "features.subtitle",
        label: "زیرعنوان",
        default:
          "ثبت یک رزرو به‌صورت خودکار در تقویم موجودی، قرارداد، مالی و گزارش‌ها اعمال می‌شود؛ هیچ ورودی دوباره‌ای لازم نیست.",
        multiline: true,
      },
      { path: "features.m1.title", label: "ماژول ۱ — عنوان", default: "مدیریت تجهیزات" },
      { path: "features.m1.desc", label: "ماژول ۱ — توضیح", default: "ثبت هر دستگاه با QR، شماره سریال، تصویر و مشخصات فنی؛ موقعیت و وضعیت لحظه‌ای هر تجهیز همیشه مشخص است.", multiline: true },
      { path: "features.m2.title", label: "ماژول ۲ — عنوان", default: "تقویم رزرو هوشمند" },
      { path: "features.m2.desc", label: "ماژول ۲ — توضیح", default: "کل ناوگان را در یک نگاه ببینید: رزرو، تحویل، بازگشت و تعمیر — با رنگ‌بندی وضعیت هر دستگاه در هر روز و قفل ضدتداخل.", multiline: true },
      { path: "features.m3.title", label: "ماژول ۳ — عنوان", default: "قرارداد دیجیتال + امضا" },
      { path: "features.m3.desc", label: "ماژول ۳ — توضیح", default: "قالب‌های آماده با شماره‌گذاری خودکار و امضای مشتری در محل؛ آرشیو امن و قابل جست‌وجو.", multiline: true },
      { path: "features.m4.title", label: "ماژول ۴ — عنوان", default: "مالی و تسویه" },
      { path: "features.m4.desc", label: "ماژول ۴ — توضیح", default: "اجاره‌بها، دیرکرد، خسارت و کسری به‌صورت خودکار محاسبه و در تسویه‌حساب همان قرارداد اعمال می‌شود.", multiline: true },
      { path: "features.m5.title", label: "ماژول ۵ — عنوان", default: "تحویل و بازگشت با QR" },
      { path: "features.m5.desc", label: "ماژول ۵ — توضیح", default: "برچسب QR روی هر دستگاه → اسکن، چک‌لیست تحویل و عکس وضعیت؛ مستندسازی کامل بدون کاغذ.", multiline: true },
      { path: "features.m6.title", label: "ماژول ۶ — عنوان", default: "تعمیرات و سرویس دوره‌ای" },
      { path: "features.m6.desc", label: "ماژول ۶ — توضیح", default: "یادآوری سرویس‌های دوره‌ای، ثبت هزینه تعمیرات و دیدن اثر واقعی‌شان بر سود هر دستگاه.", multiline: true },
      { path: "features.m7.title", label: "ماژول ۷ — عنوان", default: "مشتریان و اعتبار" },
      { path: "features.m7.desc", label: "ماژول ۷ — توضیح", default: "پروفایل هر مشتری با سابقه اجاره، سابقه خسارت و امتیاز اعتبار؛ تصمیم‌های آگاهانه‌تر برای ودیعه.", multiline: true },
      { path: "features.m8.title", label: "ماژول ۸ — عنوان", default: "پنل مشتری" },
      { path: "features.m8.desc", label: "ماژول ۸ — توضیح", default: "مشتری خودش رزرو می‌کند، قرارداد و وضعیت تحویل را دنبال می‌کند — تماس‌های تکراری حذف می‌شود.", multiline: true },
      { path: "features.m9.title", label: "ماژول ۹ — عنوان", default: "سودآوری هر دستگاه" },
      { path: "features.m9.desc", label: "ماژول ۹ — توضیح", default: "درآمد، هزینه و بهره‌وری هر دستگاه به‌صورت زنده — تصمیم خرید بعدی با عدد، نه حدس.", multiline: true },
      { path: "features.m10.title", label: "ماژول ۱۰ — عنوان", default: "گزارش‌ساز کشیدنی" },
      { path: "features.m10.desc", label: "ماژول ۱۰ — توضیح", default: "گزارش دلخواه را با کشیدن و رها کردن فیلدها بسازید و خروجی اکسل/PDF بگیرید.", multiline: true },
      { path: "features.m11.title", label: "ماژول ۱۱ — عنوان", default: "دستیار هوشمند فارسی" },
      { path: "features.m11.desc", label: "ماژول ۱۱ — توضیح", default: "پیشنهاد قیمت، هشدار تقاضای بالا و تحلیل سودآوری هر کالا — به زبان فارسی.", multiline: true },
      { path: "features.m12.title", label: "ماژول ۱۲ — عنوان", default: "چند شعبه و انتقال تجهیزات" },
      { path: "features.m12.desc", label: "ماژول ۱۲ — توضیح", default: "موجودی مشترک بین شعب، انتقال بین‌شعبه با تاریخ و مقصد، و گزارش تفکیکی هر شعبه — همه در یک حساب.", multiline: true },
      { path: "features.m13.title", label: "ماژول ۱۳ — عنوان", default: "ویترین خودکار" },
      { path: "features.m13.desc", label: "ماژول ۱۳ — توضیح", default: "چند کلیک تا صفحهٔ اختصاصی اجاره‌ای شما؛ کاتالوگ تجهیزات با عکس و موجودی روز، رزرو و سفارش ۲۴ ساعته و پرداخت کارت‌به‌کارت/شبا — بدون یک خط کد.", multiline: true },
    ],
  },
  {
    id: "online-store",
    title: "فروشگاه آنلاین (ویترین خودکار)",
    description: "سکشن ویژه سایت اختصاصی اجاره‌ای + ۴ ویژگی",
    fields: [
      { path: "online-store.eyebrow", label: "برچسب", default: "ویترین خودکار" },
      { path: "online-store.title1", label: "عنوان — بخش اول", default: "چند کلیک تا" },
      { path: "online-store.title2", label: "عنوان — بخش برجسته (سبز)", default: "سایت اختصاصی اجاره‌ای" },
      { path: "online-store.title3", label: "عنوان — بخش سوم", default: "شما" },
      {
        path: "online-store.subtitle",
        label: "زیرعنوان",
        default:
          "با انتخاب یکی از قالب‌های آماده، رنتال برای کسب‌وکار شما یک وب‌سایت عمومی می‌سازد؛ تجهیزات با عکس و موجودی روز در آن نمایش داده می‌شوند و سفارش‌ها مستقیم وارد پنل می‌شوند.",
        multiline: true,
      },
      { path: "online-store.badge", label: "بج بالای ویژگی‌ها", default: "مشمول پلن‌های رنتال — بدون هزینهٔ ماژول جداگانه" },
      { path: "online-store.f1.title", label: "ویژگی ۱ — عنوان", default: "چند کلیک تا راه‌اندازی — بدون یک خط کد" },
      { path: "online-store.f1.desc", label: "ویژگی ۱ — توضیح", default: "از میان قالب‌های آماده یکی را انتخاب می‌کنید، رنگ و لوگو را تنظیم می‌کنید و سایت شما با آدرس اختصاصی منتشر می‌شود؛ نه هاست می‌خواهد، نه برنامه‌نویس.", multiline: true },
      { path: "online-store.f2.title", label: "ویژگی ۲ — عنوان", default: "کاتالوگ تجهیزات با عکس و موجودی روز" },
      { path: "online-store.f2.desc", label: "ویژگی ۲ — توضیح", default: "قیمت، تصویر و موجودی هر تجهیز به‌صورت خودکار و زنده از همان داده‌های پنل در فروشگاه نمایش داده می‌شود؛ موجودی که تمام شد، همان لحظه روی سایت «ناموجود» می‌شود.", multiline: true },
      { path: "online-store.f3.title", label: "ویژگی ۳ — عنوان", default: "سفارش ۲۴ ساعته، بدون تماس تلفنی" },
      { path: "online-store.f3.desc", label: "ویژگی ۳ — توضیح", default: "مشتری هر ساعت از شبانه‌روز، بدون نصب هیچ برنامه‌ای سفارش می‌دهد؛ سفارش‌ها با اعلان درون‌برنامه‌ای وارد پنل شما می‌شوند و صبح منتظر تأیید شما هستند.", multiline: true },
      { path: "online-store.f4.title", label: "ویژگی ۴ — عنوان", default: "پرداخت کارت‌به‌کارت با رسید" },
      { path: "online-store.f4.desc", label: "ویژگی ۴ — توضیح", default: "شماره کارت فروشگاه روی صفحهٔ تسویه است؛ مشتری واریز می‌کند و تصویر رسید را بارگذاری می‌کند — تأیید نهایی یک‌کلیکی با شماست.", multiline: true },
      { path: "online-store.cta", label: "متن دکمه تعرفه", default: "تعرفهٔ پلن‌ها" },
      { path: "online-store.note", label: "متن یادداشت پایین", default: "بدون هاست، بدون دامنهٔ اجباری و بدون یک خط کد — آدرس اختصاصی فروشگاه، همان لحظهٔ فعال‌سازی آماده است." },
    ],
  },
  {
    id: "how",
    title: "چطور کار می‌کند (۴ قدم)",
    description: "تایم‌لاین ۴ گام شروع",
    fields: [
      { path: "how.eyebrow", label: "برچسب", default: "از صفر تا اولین قرارداد، در یک بعدازظهر" },
      { path: "how.title", label: "عنوان", default: "در ۴ قدم شروع کنید" },
      { path: "how.step1.title", label: "قدم ۱ — عنوان", default: "داده‌هایتان را وارد کنید" },
      { path: "how.step1.desc", label: "قدم ۱ — توضیح", default: "اکسل تجهیزات و مشتری‌ها را بکشید و رها کنید — درون‌ریزی هوشمند ستون‌ها را خودش تشخیص می‌دهد.", multiline: true },
      { path: "how.step2.title", label: "قدم ۲ — عنوان", default: "رزرو و قرارداد ثبت کنید" },
      { path: "how.step2.desc", label: "قدم ۲ — توضیح", default: "در تقویم، دستگاه آزاد را انتخاب کنید؛ قرارداد با امضا و ودیعه در ۲ دقیقه صادر می‌شود.", multiline: true },
      { path: "how.step3.title", label: "قدم ۳ — عنوان", default: "با QR تحویل بدهید" },
      { path: "how.step3.desc", label: "قدم ۳ — توضیح", default: "اسکن برچسب دستگاه، چک‌لیست وضعیت و عکس — مستندسازی کامل بدون کاغذ.", multiline: true },
      { path: "how.step4.title", label: "قدم ۴ — عنوان", default: "سود هر دستگاه را ببینید" },
      { path: "how.step4.desc", label: "قدم ۴ — توضیح", default: "درآمد، هزینه و بهره‌وری هر دستگاه به‌صورت زنده — تصمیم خرید بعدی با عدد، نه حدس.", multiline: true },
    ],
  },
  {
    id: "industries",
    title: "صنایع (۱۰ کارت تصویری)",
    description: "گرید تصویری صنایع — تصویر/عنوان/توضیح هر کارت",
    fields: [
      { path: "industries.eyebrow", label: "برچسب", default: "هر ناوگانی، هر شهری" },
      { path: "industries.title", label: "عنوان", default: "برای صنعت شما ساخته شده است" },
      {
        path: "industries.subtitle",
        label: "زیرعنوان",
        default:
          "از ژنراتور و ماشین‌آلات سنگین تا دوربین سینمایی و تجهیزات پزشکی — اگر اجاره می‌دهید، جای شما اینجاست.",
        multiline: true,
      },
      { path: "industries.card1.image", label: "کارت ۱ — تصویر", default: "/images/rental-excavator.avif", isLink: true, isImage: true },
      { path: "industries.card1.title", label: "کارت ۱ — عنوان", default: "ماشین‌آلات ساختمانی" },
      { path: "industries.card1.desc", label: "کارت ۱ — توضیح", default: "بیل مکانیکی، لودر و جرثقیل" },
      { path: "industries.card2.image", label: "کارت ۲ — تصویر", default: "/images/rental-event.avif", isLink: true, isImage: true },
      { path: "industries.card2.title", label: "کارت ۲ — عنوان", default: "تجهیزات رویداد" },
      { path: "industries.card2.desc", label: "کارت ۲ — توضیح", default: "صدا، نور و غرفه‌سازی" },
      { path: "industries.card3.image", label: "کارت ۳ — تصویر", default: "/images/rental-medical.avif", isLink: true, isImage: true },
      { path: "industries.card3.title", label: "کارت ۳ — عنوان", default: "تجهیزات پزشکی" },
      { path: "industries.card3.desc", label: "کارت ۳ — توضیح", default: "تخت، اکسیژن‌ساز و مانیتورینگ" },
      { path: "industries.card4.image", label: "کارت ۴ — تصویر", default: "/images/rental-camera-gear.avif", isLink: true, isImage: true },
      { path: "industries.card4.title", label: "کارت ۴ — عنوان", default: "دوربین و تولید محتوا" },
      { path: "industries.card4.desc", label: "کارت ۴ — توضیح", default: "بدنه، لنز و استابیلایزر" },
      { path: "industries.card5.image", label: "کارت ۵ — تصویر", default: "/images/rental-generator.avif", isLink: true, isImage: true },
      { path: "industries.card5.title", label: "کارت ۵ — عنوان", default: "ژنراتور و برق اضطراری" },
      { path: "industries.card5.desc", label: "کارت ۵ — توضیح", default: "دیزل ژنراتور و UPS" },
      { path: "industries.card6.image", label: "کارت ۶ — تصویر", default: "/images/rental-drone.avif", isLink: true, isImage: true },
      { path: "industries.card6.title", label: "کارت ۶ — عنوان", default: "پهپاد و تصویربرداری هوایی" },
      { path: "industries.card6.desc", label: "کارت ۶ — توضیح", default: "نقشه‌برداری و فیلم هوایی" },
      { path: "industries.card7.image", label: "کارت ۷ — تصویر", default: "/images/rental-construction.avif", isLink: true, isImage: true },
      { path: "industries.card7.title", label: "کارت ۷ — عنوان", default: "ابزار و داربست" },
      { path: "industries.card7.desc", label: "کارت ۷ — توضیح", default: "قالب‌بندی و تجهیزات ساخت" },
      { path: "industries.card8.image", label: "کارت ۸ — تصویر", default: "/images/rental-vr.avif", isLink: true, isImage: true },
      { path: "industries.card8.title", label: "کارت ۸ — عنوان", default: "واقعیت مجازی و AR" },
      { path: "industries.card8.desc", label: "کارت ۸ — توضیح", default: "گیمینگ، نمایشگاه و آموزش" },
      { path: "industries.card9.image", label: "کارت ۹ — تصویر", default: "/images/rental-led-screen.avif", isLink: true, isImage: true },
      { path: "industries.card9.title", label: "کارت ۹ — عنوان", default: "نمایشگر LED" },
      { path: "industries.card9.desc", label: "کارت ۹ — توضیح", default: "کنفرانس، کنسرت و تبلیغات" },
      { path: "industries.card10.image", label: "کارت ۱۰ — تصویر", default: "/images/rental-crane-truck.avif", isLink: true, isImage: true },
      { path: "industries.card10.title", label: "کارت ۱۰ — عنوان", default: "حمل‌ونقل و بالابر" },
      { path: "industries.card10.desc", label: "کارت ۱۰ — توضیح", default: "کامیون‌بدر و لیفتراک" },
    ],
  },
  {
    id: "excel",
    title: "اکسل در برابر رنتال",
    description: "مقایسهٔ تعاملی با اسلایدر",
    fields: [
      { path: "excel.eyebrow", label: "برچسب", default: "محاسبهٔ زنده با اعداد خودتان" },
      { path: "excel.title1", label: "عنوان — بخش اول", default: "اکسل در برابر" },
      { path: "excel.title2", label: "عنوان — بخش دوم (لاتین)", default: "رنتال" },
      {
        path: "excel.subtitle",
        label: "زیرعنوان",
        default:
          "اسلایدر را روی اندازهٔ ناوگان خودتان بگذارید تا ساعت‌های هدررفتهٔ ماهانه در دو سناریو حساب شود — فرمول و همهٔ فرض‌ها شفاف زیر جدول آمده است، بدون هیچ عدد تبلیغاتی.",
        multiline: true,
      },
    ],
  },
  {
    id: "pricing",
    title: "تعرفه (تیزر پلن‌ها)",
    description: "عنوان/زیرعنوان + نام و قیمت سالانهٔ پلن‌ها (خالی = از پنل پلن‌ها)",
    fields: [
      { path: "pricing.eyebrow", label: "برچسب", default: "تعرفه شفاف" },
      { path: "pricing.title", label: "عنوان", default: "بدون هزینه راه‌اندازی، بدون قرارداد بلندمدت" },
      {
        path: "pricing.subtitle",
        label: "زیرعنوان",
        default:
          "هر زمان خواستید ارتقا بگیرید یا پلن را تغییر دهید؛ همهٔ پلن‌ها با ۷ روز رایگان شروع می‌شوند و پرداخت سالانه ۲ ماه تخفیف دارد.",
        multiline: true,
      },
      { path: "pricing.offer", label: "متن پیشنهاد ویژه", default: "پیشنهاد ۱۰ مشتری اول: ۳۰٪ تخفیف سال اول" },
      { path: "pricing.plan.basic.name", label: "پلن شروع — نام (خالی = نام پنل)", default: "" },
      { path: "pricing.plan.basic.price", label: "پلن شروع — قیمت سالانه (تومان، خالی = پنل)", default: "", isNumber: true },
      { path: "pricing.plan.basic.cta", label: "پلن شروع — متن دکمه", default: "جزئیات پلن شروع" },
      { path: "pricing.plan.pro.name", label: "پلن رشد — نام (خالی = نام پنل)", default: "" },
      { path: "pricing.plan.pro.price", label: "پلن رشد — قیمت سالانه (تومان، خالی = پنل)", default: "", isNumber: true },
      { path: "pricing.plan.pro.cta", label: "پلن رشد — متن دکمه", default: "شروع رایگان ۷ روزه" },
      { path: "pricing.plan.enterprise.name", label: "پلن سازمانی — نام (خالی = نام پنل)", default: "" },
      { path: "pricing.plan.enterprise.price", label: "پلن سازمانی — قیمت سالانه (تومان، خالی = پنل)", default: "", isNumber: true },
      { path: "pricing.plan.enterprise.cta", label: "پلن سازمانی — متن دکمه", default: "جزئیات پلن سازمانی" },
      { path: "pricing.trust1", label: "مورد اعتماد ۱", default: "ضمانت بازگشت ۱۴ روزه" },
      { path: "pricing.trust2", label: "مورد اعتماد ۲", default: "پشتیبانی فارسی ۷ روز هفته" },
      { path: "pricing.trust3", label: "مورد اعتماد ۳", default: "راه‌اندازی و انتقال داده رایگان" },
      { path: "pricing.viewAll", label: "متن دکمه تعرفه کامل", default: "مشاهده تعرفه کامل" },
    ],
  },
  {
    id: "testimonials",
    title: "نظرات مشتریان",
    description: "کاروسل نظرات + فرم ثبت نظر (نظرات از دیتابیس خوانده می‌شوند)",
    fields: [
      { path: "testimonials.eyebrow", label: "برچسب", default: "از زبان مشتریان" },
      { path: "testimonials.title1", label: "عنوان — بخش اول", default: "شرکت‌هایی که ناوگان‌شان را" },
      { path: "testimonials.title2", label: "عنوان — بخش دوم (لاتین)", default: "رنتال" },
      { path: "testimonials.title3", label: "عنوان — بخش سوم", default: "سپردند" },
    ],
  },
  {
    id: "faq",
    title: "پرسش‌های متداول",
    description: "۸ پرسش و پاسخ (JSON-LD هم هماهنگ به‌روز می‌شود)",
    fields: [
      { path: "faq.eyebrow", label: "برچسب", default: "پرسش‌های پرتکرار" },
      { path: "faq.title", label: "عنوان", default: "هر چه قبل از شروع باید بدانید" },
      { path: "faq.subtitle", label: "زیرعنوان", default: "پاسخ سؤال‌تان را پیدا نکردید؟ تیم پشتیبانی فارسی ما ۲۴/۷ پاسخگوی شماست." },
      { path: "faq.q1", label: "سوال ۱", default: "بهترین نرم‌افزار اجاره تجهیزات در ایران چیست؟" },
      { path: "faq.a1", label: "پاسخ ۱", default: "رنتال؛ سیستم‌عامل تخصصی مدیریت اجاره تجهیزات با تقویم رزرو ضدتداخل، قرارداد دیجیتال و سود هر دستگاه — کاملاً فارسی و با پشتیبانی ۷ روز هفته.", multiline: true },
      { path: "faq.q2", label: "سوال ۲", default: "آیا برای اجاره ماشین‌آلات سنگین هم مناسب است؟" },
      { path: "faq.a2", label: "پاسخ ۲", default: "بله؛ مدیریت ساعت‌کاری، اپراتور، ودیعهٔ چک و قرارداد ماشین‌آلات سنگین دقیقاً برای همین تجهیزات طراحی شده است. سود هر دستگاه هم به‌صورت زنده محاسبه می‌شود.", multiline: true },
      { path: "faq.q3", label: "سوال ۳", default: "رنتال دقیقاً چه کارهایی برایم انجام می‌دهد؟" },
      { path: "faq.a3", label: "پاسخ ۳", default: "کل چرخهٔ اجاره را یک‌جا می‌بندد: رزرو بدون تداخل، قرارداد با امضای مشتری، ودیعه و خسارت، تحویل با QR و فاکتور. گزارش سود واقعی هر دستگاه هم زنده تولید می‌شود.", multiline: true },
      { path: "faq.q4", label: "سوال ۴", default: "چقدر طول می‌کشد تا راه بیندازم؟" },
      { path: "faq.a4", label: "پاسخ ۴", default: "ثبت‌نام ۲ دقیقه است و با درون‌ریزی اکسل تجهیزات، بیشتر کسب‌وکارها همان روز اول قرارداد صادر می‌کنند. انتقال داده‌ها توسط تیم پشتیبانی رایگان انجام می‌شود.", multiline: true },
      { path: "faq.q5", label: "سوال ۵", default: "داده‌های من امن است؟" },
      { path: "faq.a5", label: "پاسخ ۵", default: "بله؛ رمزنگاری در انتقال و ذخیره، پشتیبان‌گیری خودکار روزانه و کنترل دسترسی نقش‌محور فعال است. داده‌ها متعلق به شماست و خروجی کامل اکسل/PDF همیشه در دسترس است.", multiline: true },
      { path: "faq.q6", label: "سوال ۶", default: "اگر رضایت نداشتم چه؟" },
      { path: "faq.a6", label: "پاسخ ۶", default: "۷ روز اول کاملاً رایگان است بدون نیاز به کارت بانکی؛ بعد از آن هم تا ۱۴ روز ضمانت بازگشت کامل وجه دارید. کافی است یک پیام بدهید — بدون قیدوشرط.", multiline: true },
      { path: "faq.q7", label: "سوال ۷", default: "با نرم‌افزار حسابداری فعلی‌ام سازگار است؟" },
      { path: "faq.a7", label: "پاسخ ۷", default: "خروجی استاندارد اکسل/CSV می‌گیرید و در حسابداری خودتان وارد می‌کنید. در پلن‌های بالاتر اتصال مستقیم به حسابداری از جمله افق پلاس هم فعال می‌شود.", multiline: true },
      { path: "faq.q8", label: "سوال ۸", default: "روی موبایل هم کار می‌کند؟" },
      { path: "faq.a8", label: "پاسخ ۸", default: "کاملاً؛ رنتال وب‌اپلیکیشن واکنش‌گرا و PWA است و بدون نصب از مرورگر اجرا می‌شود. اسکن QR تحویل و امضای مشتری دقیقاً برای موبایل طراحی شده‌اند.", multiline: true },
    ],
  },
  {
    id: "cta",
    title: "دعوت نهایی (CTA)",
    description: "پنل گرادیانی انتهای صفحه",
    fields: [
      { path: "cta.chip", label: "متن چیپ", default: "راه‌اندازی ۱۰ دقیقه‌ای" },
      { path: "cta.title", label: "عنوان", default: "ناوگان شما همین امروز، باهوش‌تر مدیریت می‌شود" },
      {
        path: "cta.subtitle",
        label: "زیرعنوان",
        default:
          "۷ روز رایگان، بدون کارت بانکی. اگر راضی نبودید، ۱۴ روز ضمانت بازگشت وجه داریم. تیم ما هم داده‌هایتان را رایگان منتقل می‌کند.",
        multiline: true,
      },
      { path: "cta.button1", label: "متن دکمه اصلی", default: "ساخت حساب رایگان" },
      { path: "cta.button1.href", label: "لینک دکمه اصلی", default: "/auth?start=trial", isLink: true },
      { path: "cta.button2", label: "متن دکمه دوم", default: "مشاهدهٔ تعرفه‌ها" },
      { path: "cta.button2.href", label: "لینک دکمه دوم", default: "/pricing", isLink: true },
      { path: "cta.note1", label: "مورد اطمینان ۱", default: "بدون نیاز به کارت بانکی" },
      { path: "cta.note2", label: "مورد اطمینان ۲", default: "راه‌اندازی و انتقال دادهٔ رایگان" },
      { path: "cta.note3", label: "مورد اطمینان ۳", default: "ثبت‌نام ۲ دقیقه‌ای" },
    ],
  },
  {
    id: "footer",
    title: "فوتر",
    description: "معرفی برند، ستون‌های لینک، خبرنامه و نوار پایانی",
    fields: [
      { path: "footer.tagline", label: "زیرنام برند", default: "سیستم‌عامل مدیریت اجاره تجهیزات" },
      {
        path: "footer.description",
        label: "توضیح برند",
        default: "ساخته‌شده برای اجاره‌دهندگان ایرانی — از اجاره‌خانهٔ ۱۰ دستگاهی تا ناوگان‌های چندشعبه.",
        multiline: true,
      },
      { path: "footer.aboutLink", label: "متن لینک دربارهٔ سازنده", default: "محصول شرکت افق پلاس — سازندهٔ نرم‌افزار حسابداری افق پلاس" },
      { path: "footer.chip1", label: "چیپ ۱", default: "نماد اعتماد" },
      { path: "footer.chip2", label: "چیپ ۲", default: "۶۴۰+ اجاره‌دهنده" },
      { path: "footer.chip3", label: "چیپ ۳", default: "پشتیبانی فارسی" },
      { path: "footer.newsletterTitle", label: "عنوان خبرنامه", default: "خبرنامهٔ مدیریت اجاره" },
      { path: "footer.newsletterText", label: "توضیح خبرنامه", default: "ماهی یک ایمیل کوتاه: ترفندهای قیمت‌گذاری، بهره‌وری ناوگان و به‌روزرسانی‌های محصول." },
      { path: "footer.col1.title", label: "ستون ۱ — عنوان", default: "محصول" },
      { path: "footer.col1.link1", label: "ستون ۱ — لینک ۱", default: "امکانات" },
      { path: "footer.col1.link2", label: "ستون ۱ — لینک ۲", default: "تعرفه" },
      { path: "footer.col1.link3", label: "ستون ۱ — لینک ۳", default: "محاسبهٔ ROI" },
      { path: "footer.col1.link4", label: "ستون ۱ — لینک ۴", default: "مقایسه با رقبا" },
      { path: "footer.col1.link5", label: "ستون ۱ — لینک ۵", default: "ورود به پنل" },
      { path: "footer.col2.title", label: "ستون ۲ — عنوان", default: "منابع" },
      { path: "footer.col2.link1", label: "ستون ۲ — لینک ۱", default: "خدمات رشد" },
      { path: "footer.col2.link2", label: "ستون ۲ — لینک ۲", default: "وبلاگ تخصصی اجاره" },
      { path: "footer.col2.link3", label: "ستون ۲ — لینک ۳", default: "صنایع اجاره" },
      { path: "footer.col2.link4", label: "ستون ۲ — لینک ۴", default: "شهرها و نمایندگان" },
      { path: "footer.col2.link5", label: "ستون ۲ — لینک ۵", default: "مطالعات موردی" },
      { path: "footer.col2.link6", label: "ستون ۲ — لینک ۶", default: "واژه‌نامهٔ اجاره" },
      { path: "footer.col2.link7", label: "ستون ۲ — لینک ۷", default: "پادکست" },
      { path: "footer.col2.link8", label: "ستون ۲ — لینک ۸", default: "آموزش‌ها" },
      { path: "footer.col3.title", label: "ستون ۳ — عنوان", default: "شرکت" },
      { path: "footer.col3.link1", label: "ستون ۳ — لینک ۱", default: "درباره افق پلاس" },
      { path: "footer.col3.link2", label: "ستون ۳ — لینک ۲", default: "همکاری در فروش" },
      { path: "footer.col3.link3", label: "ستون ۳ — لینک ۳", default: "روابط عمومی" },
      { path: "footer.col3.link4", label: "ستون ۳ — لینک ۴", default: "مستندات API" },
      { path: "footer.col4.title", label: "ستون ۴ — عنوان", default: "قانونی" },
      { path: "footer.col4.link1", label: "ستون ۴ — لینک ۱", default: "حریم خصوصی" },
      { path: "footer.col4.link2", label: "ستون ۴ — لینک ۲", default: "شرایط استفاده" },
      { path: "footer.col4.link3", label: "ستون ۴ — لینک ۳", default: "سیاست داده‌ها" },
      { path: "footer.copyright", label: "متن کپی‌رایت", default: "تمام حقوق محفوظ است." },
      { path: "footer.poweredBy", label: "متن «قدرت گرفته از»", default: "قدرت گرفته از وبزلوکس" },
      { path: "footer.location", label: "موقعیت (نوار پایانی)", default: "ایران، شیراز" },
      { path: "footer.statusText", label: "متن وضعیت (نوار پایانی)", default: "همهٔ سیستم‌ها آنلاین" },
    ],
  },
];

/** ترتیب پیش‌فرض سکشن‌ها */
export const DEFAULT_SECTION_ORDER: string[] = SECTION_META.map((s) => s.id);

/** عنوان فارسی سکشن بر اساس شناسه */
export function getSectionTitle(id: string): string {
  const meta = SECTION_META.find((s) => s.id === id);
  if (meta) return meta.title;
  return id;
}

// ============ سکشن‌های سفارشی ============

export interface CustomTypeMeta {
  type: CustomSectionType;
  label: string;
  hint: string;
  fields: SectionFieldDef[];
}

export const CUSTOM_SECTION_TYPES: CustomTypeMeta[] = [
  {
    type: "html",
    label: "HTML",
    hint: "کد HTML امن (بدون اسکریپت/فریم)",
    fields: [
      { path: "html", label: "کد HTML", default: "", multiline: true },
    ],
  },
  {
    type: "shortcode",
    label: "شورت‌کد",
    hint: "مثل [cta]، [alert]متن[/alert]، [button href=\"…\"]برچسب[/button]",
    fields: [
      { path: "code", label: "کد شورت‌کد", default: "", multiline: true },
    ],
  },
  {
    type: "richtext",
    label: "متن",
    hint: "پاراگراف‌های متنی (با خط خالی جدا می‌شوند)",
    fields: [
      { path: "title", label: "عنوان (اختیاری)", default: "" },
      { path: "text", label: "متن", default: "", multiline: true },
    ],
  },
  {
    type: "image-text",
    label: "تصویر + متن",
    hint: "تصویر در یک طرف و متن در طرف دیگر",
    fields: [
      { path: "title", label: "عنوان", default: "" },
      { path: "text", label: "متن", default: "", multiline: true },
      { path: "image", label: "آدرس تصویر (URL)", default: "", isLink: true, isImage: true },
      { path: "imageAlt", label: "متن جایگزین تصویر", default: "" },
      { path: "imageSide", label: "سمت تصویر (right یا left)", default: "right" },
      { path: "link", label: "لینک دکمه (اختیاری)", default: "", isLink: true },
      { path: "linkLabel", label: "برچسب دکمه", default: "" },
    ],
  },
  {
    type: "cta",
    label: "CTA (دعوت به اقدام)",
    hint: "جعبه گرادیانی با دکمه",
    fields: [
      { path: "title", label: "عنوان", default: "" },
      { path: "text", label: "متن", default: "", multiline: true },
      { path: "buttonLabel", label: "برچسب دکمه", default: "" },
      { path: "href", label: "لینک دکمه", default: "", isLink: true },
    ],
  },
];

export function getCustomTypeMeta(type: string): CustomTypeMeta | undefined {
  return CUSTOM_SECTION_TYPES.find((t) => t.type === type);
}

/** عنوان نمایشی سکشن سفارشی در لیست‌ها */
export function getCustomSectionTitle(section: SiteCustomSection): string {
  const meta = getCustomTypeMeta(section.type);
  const label = meta?.label ?? section.type;
  const headline =
    section.props.title ||
    section.props.buttonLabel ||
    section.props.code ||
    "";
  const clean = headline.replace(/\[.*?\]/g, "").trim();
  if (clean) {
    return `${label}: ${clean.slice(0, 30)}${clean.length > 30 ? "…" : ""}`;
  }
  return `سکشن سفارشی (${label})`;
}
