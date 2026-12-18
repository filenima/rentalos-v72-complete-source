// ============================================================
// seo/topics/rental.ts — بانک بریف‌های خوشهٔ «اجاره تجهیزات» (رنتال v2)
// ------------------------------------------------------------
// خوشهٔ اصلی برند رنتال — سئوورکر خودکار از این بریف‌ها مقالهٔ
// ۳۰۰۰+ کلمه‌ای می‌سازد. بریف‌ها عمداً مکمل ۲۷+۸ مقالهٔ دست‌نویس‌اند
// (زوایای جدید، نه تکرار) و به پیلار rental-equipment-management-guide
// لینک می‌شوند.
// ============================================================

import type { TopicBrief } from "../topic-bank"; // type-only — چرخهٔ ران‌تایم ندارد

export const RENTAL_TOPIC_BANK: TopicBrief[] = [
  {
    slug: "rental-inventory-audit-guide",
    cluster: "rental",
    title: "ممیزی موجودی شرکت اجاره تجهیزات؛ چک‌لیست فصلی کامل",
    focusKeyword: "ممیزی موجودی اجاره تجهیزات",
    category: "TUTORIAL",
    brief:
      "چرا ممیزی ادواری ناوگان اجاره‌ای با انبار فروش فرق دارد (تجهیز اجاره‌شده بیرون است!). شمارش چرخشی، تطبیق با رزروهای فعال، تجهیزات مفقودشده، کاهش اختلاف. چک‌لیست فصلی جدول‌دار.",
    coverImage: "/images/inventory-warehouse.avif",
  },
  {
    slug: "rental-insurance-guide-iran",
    cluster: "rental",
    title: "بیمه تجهیزات اجاره‌ای در ایران؛ چه ریسک‌هایی را پوشش دهیم؟",
    focusKeyword: "بیمه تجهیزات اجاره‌ای",
    category: "INDUSTRY",
    brief:
      "انواع بیمه (بدنه ماشین‌آلات، مسئولیت مدنی، حوادث انبار)، تفکیک مسئولیت مالک/اجاره‌گیرنده، هزینه واقعی‌نمای حق بیمه، چه چیزهایی بیمه نمی‌شوند، پیوند با ودیعه و قرارداد.",
    coverImage: "/images/rental-contract-sign.avif",
  },
  {
    slug: "equipment-transportation-logistics-rental",
    cluster: "rental",
    title: "لجستیک حمل تجهیزات اجاره‌ای؛ هزینه، ایمنی و زمان‌بندی",
    focusKeyword: "حمل تجهیزات اجاره‌ای",
    category: "TUTORIAL",
    brief:
      "هزینه پنهان حمل در سود هر رزرو، ناوگان حمل داخلی vs برون‌سپاری، بسته‌بندی و ایمنی حمل ماشین‌آلات سنگین، برنامه‌ریزی مسیرهای چندتحویلی، جریمه دیرکرد حمل.",
    coverImage: "/images/rental-delivery.avif",
  },
  {
    slug: "rental-damage-dispute-resolution",
    cluster: "rental",
    title: "اختلاف خسارت در اجاره تجهیزات؛ مستندسازی و حل منصفانه",
    focusKeyword: "اختلاف خسارت اجاره تجهیزات",
    category: "TUTORIAL",
    brief:
      "ایست بازرسی تحویل/بازگشت با عکس به‌عنوان مرجع، استهلاک عادی vs خسارت واقعی، جدول عمر مفید و درصد کسری، مذاکره و سازش، کجا حقوقی شود.",
    coverImage: "/images/rental-delivery.avif",
  },
  {
    slug: "corporate-rental-contracts-guide",
    cluster: "rental",
    title: "قرارداد اجاره سازمانی (B2B)؛ چک‌لیست مدیران پروژه",
    focusKeyword: "قرارداد اجاره سازمانی تجهیزات",
    category: "INDUSTRY",
    brief:
      "تفاوت قرارداد B2B: صورت‌وضعیت ماهانه، تمدید خودکار، SLA، نیروی اپراتور، حواله بار، چک تضمین. نمونه بندبه‌بند + جدول ریسک‌ها. برای پیمانکاران و پتروشیمی‌ها.",
    coverImage: "/images/rental-contract-sign.avif",
  },
  {
    slug: "rental-fleet-financing-iran",
    cluster: "rental",
    title: "تأمین مالی ناوگان اجاره‌ای در ایران؛ از leasing تا مشارکت",
    focusKeyword: "تأمین مالی تجهیزات اجاره",
    category: "INDUSTRY",
    brief:
      "راه‌های خرید ناوگان: وام صنعتی، لیزینگ (اجاره به شرط تملیک)، مشارکت با مالک، خرید اقساطی سازنده. مقایسه هزینه کل هر روش + اثر بر قیمت تمام‌شده اجاره.",
    coverImage: "/images/rental-asset-roi.avif",
  },
  {
    slug: "rental-software-excel-migration-guide",
    cluster: "rental",
    title: "مهاجرت از اکسل به نرم‌افزار اجاره تجهیزات؛ نقشه راه بدون وقفه",
    focusKeyword: "مهاجرت اکسل به نرم‌افزار اجاره",
    category: "TUTORIAL",
    brief:
      "پاک‌سازی داده‌های اکسل، نگاشت ستون‌ها به فیلدهای سیستم، وارد کردن مشتریان/تجهیزات/قراردادهای باز، اجرای موازی، آموزش تیم، زمان‌بندی کات‌آور. جدول نگاشت نمونه.",
    coverImage: "/images/rental-qr-scan.avif",
  },
  {
    slug: "photography-studio-rental-management",
    cluster: "rental",
    title: "مدیریت استودیو اجاره تجهیزات عکاسی و فیلم‌برداری",
    focusKeyword: "مدیریت استودیو اجاره دوربین",
    category: "INDUSTRY",
    brief:
      "چالش‌های خاص اپتیک: بیمه بالای لنز، تست سنسور هنگام تحویل، رزرو ساعتی (نه روزانه)، پکیج‌ها، مشتریان VIP تولیدی. چرخه کاری استودیوی ایرانی.",
    coverImage: "/images/rental-camera-gear.avif",
  },
  {
    slug: "generator-maintenance-rental-operators",
    cluster: "rental",
    title: "نگهداری ژنراتورهای اجاره‌ای؛ راهنمای اپراتورها",
    focusKeyword: "نگهداری ژنراتور اجاره‌ای",
    category: "INDUSTRY",
    brief:
      "سرویس بر اساس ساعت کارکرد، فیلتر و روغن، تست بار، باتری، سوخت و رسوب، آماده‌سازی قبل از هر اجاره، چک‌لیست تحویل. جدول برنامه سرویس.",
    coverImage: "/images/rental-generator.avif",
  },
  {
    slug: "event-rental-night-logistics",
    cluster: "rental",
    title: "لجستیک شبانه مجالس؛ تحویل عصر، جمع‌آوری نیمه‌شب",
    focusKeyword: "لجستیک تجهیزات مجالس",
    category: "INDUSTRY",
    brief:
      "چرا صنعت مجالس با بقیه فرق دارد: پنجره‌های تحویل تنگ، برون‌سپاری جمع‌آوری، استاف شبانه، آسیب‌های پارچه و شیشه، شمارش در محل، تسویه ودیعه همان شب.",
    coverImage: "/images/rental-event.avif",
  },
  {
    slug: "rental-business-kpis-dashboard",
    cluster: "rental",
    title: "KPI های شرکت اجاره تجهیزات؛ ۱۲ شاخص که باید رصد کنید",
    focusKeyword: "شاخص KPI اجاره تجهیزات",
    category: "TUTORIAL",
    brief:
      "نرخ استفاده ناوگان، درآمد هر دستگاه، متوسط مدت اجاره، نرخ لغو، دیرکرد، خسارت، NPS مشتری، گردش ودیعه... هر KPI با فرمول + بازه هدف + مثال عددی ایرانی.",
    coverImage: "/images/rental-asset-roi.avif",
  },
  {
    slug: "rental-employee-training-guide",
    cluster: "rental",
    title: "آموزش نیروی شرکت اجاره تجهیزات؛ از اپراتور تا فروشنده",
    focusKeyword: "آموزش پرسنل شرکت اجاره",
    category: "EDUCATION",
    brief:
      "نقش‌ها (انباردار، اپراتور تحویل، فروشنده، تعمیرکار)، مهارت‌های هر نقش، آموزش نرم‌افزار، استاندارد ایست بازرسی، رویboarding هفتگی، سنجش.",
    coverImage: "/images/rental-hero-fleet.avif",
  },
  {
    slug: "construction-rental-vs-buying-tco",
    cluster: "rental",
    title: "پیمانکاران: اجاره یا خرید ماشین‌آلات؟ تحلیل TCO واقعی",
    focusKeyword: "اجاره یا خرید ماشین‌آلات ساختمانی",
    category: "COMPARISON",
    brief:
      "از دید پیمانکار: تحلیل هزینه کل مالکیت (خرید+حمل+اپراتور+استهلاک+خواب) vs اجاره شیفتی. نقطه سربه‌سر بر اساس روزهای استفاده در ماه. جدول تصمیم پروژه‌ای.",
    coverImage: "/images/rental-construction.avif",
  },
  {
    slug: "rental-customer-scoring-model",
    cluster: "rental",
    title: "امتیازدهی مشتریان اجاره؛ از ریسک تا وفاداری",
    focusKeyword: "اعتبارسنجی مشتری اجاره",
    category: "TUTORIAL",
    brief:
      "مدل امتیاز ساده: سوابق پرداخت، دیرکرد، خسارت، وسعت اجاره. امتیاز → ودیعه و نرخ اختصاصی. کاهش ریسک نکول. جدول نمونه امتیازدهی + آستانه‌ها.",
    coverImage: "/images/crm-customers.avif",
  },
  {
    slug: "rental-data-security-backup",
    cluster: "rental",
    title: "امنیت داده‌های شرکت اجاره‌ای؛ بکاپ، دسترسی و حریم مشتری",
    focusKeyword: "امنیت داده شرکت اجاره",
    category: "TUTORIAL",
    brief:
      "داده‌های حساس (مشتریان، قراردادها، دارایی)، سطح دسترسی کاربران، بکاپ روزانه، رمز و 2FA، آنچه در لپ‌تاپ اپراتور نباید باشد، چک‌لیست امنیتی فصلی.",
    coverImage: "/images/rental-maintenance.avif",
  },
  {
    slug: "seasonal-fleet-preparation",
    cluster: "rental",
    title: "آماده‌سازی ناوگان اجاره‌ای برای فصل پیک",
    focusKeyword: "آماده‌سازی ناوگان فصل اجاره",
    category: "TUTORIAL",
    brief:
      "۶ هفته قبل از پیک (عروسی/ساخت/تابستان): تعمیرات همه، خرید ملزومات، قرارداد فصلی با مشتریان ثابت، قیمت‌گذاری پویا، استخدام موقت. تقویم معکوس جدول‌دار.",
    coverImage: "/images/rental-equipment-yard.avif",
  },
  {
    slug: "rental-competitor-analysis-iran",
    cluster: "rental",
    title: "تحلیل رقبا در بازار اجاره تجهیزات ایران؛ چطور برنده شویم؟",
    focusKeyword: "رقابت بازار اجاره تجهیزات",
    category: "COMPARISON",
    brief:
      "شناسایی رقبای محلی، مقایسه نرخ/خدمت/ناوگان، تمایز (سرعت تحویل؟ تخصص صنف؟ قرارداد شفاف؟)، قیمت‌گذاری رقابتی بدون جنگ قیمتی. ماتریس تمایز.",
    coverImage: "/images/rental-hero-fleet.avif",
  },
  {
    slug: "long-term-rental-strategy",
    cluster: "rental",
    title: "اجاره بلندمدت تجهیزات؛ مدل درآمد پایدار برای ناوگان‌ها",
    focusKeyword: "اجاره بلندمدت تجهیزات",
    category: "INDUSTRY",
    brief:
      "چرا اجاره ماهانه سود پایدارتر است، تخفیف نردبانی درست، قرارداد نگهدارنده، تعویض تجهیز حین دوره، مدیریت فرسودگی، وقتی اجاره بلندمدت ضرر می‌کند.",
    coverImage: "/images/rental-asset-roi.avif",
  },
  {
    slug: "rental-referral-program-design",
    cluster: "rental",
    title: "طراحی سیستم معرفی (Referral) برای شرکت‌های اجاره‌ای",
    focusKeyword: "سیستم معرفی مشتری اجاره",
    category: "TUTORIAL",
    brief:
      "چرا صنعت اجاره دهان‌به‌دهان قوی دارد، طراحی پاداش دوطرفه (تخفیف اجاره بعدی)، لحظه درخواست معرفی (بعد از تحویل رضایت‌بخش)، ابزار و پیگیری.",
    coverImage: "/images/crm-customers.avif",
  },
  {
    slug: "rental-tender-participation-guide",
    cluster: "rental",
    title: "شرکت در مناقصات اجاره تجهیزات؛ راهنمای پیمانکاران",
    focusKeyword: "مناقصه اجاره تجهیزات",
    category: "INDUSTRY",
    brief:
      "مناقصات دولتی و پیمانکاری که تجهیزات اجاره‌ای می‌خواهند، مدارک آماده، قیمت‌گذانی مناقصه (حاشیه سود واقعی)، ضمانت‌نامه‌ها، گزارش‌دهی دوره‌ای، ریسک‌های پرداخت.",
    coverImage: "/images/rental-construction.avif",
  },

  // ----- موج سوم: ۱۰ بریف تکمیلی — زوایای جدید، بدون تداخل با مقالات منتشرشدهٔ DB -----
  {
    slug: "camera-rental-software-guide",
    cluster: "rental",
    title: "نرم‌افزار اجاره دوربین و تجهیزات عکاسی؛ راهنمای انتخاب",
    focusKeyword: "نرم‌افزار اجاره دوربین",
    category: "COMPARISON",
    brief:
      "نیازهای خاص مغازه اجاره اپتیک که اکسل جوابشان را نمی‌دهد: رزرو ساعتی و نیم‌روزه، ردیابی سریال بدنه و لنز و فلاش، پکیج لوازم جانبی (باتری، شارژر، کارت حافظه)، درجه‌بندی وضعیت و چک‌لیست تست سنسور در تحویل و بازگشت. معیارهای انتخاب نرم‌افزار اجاره دوربین + جدول مقایسه امکانات و نقشه راه پیاده‌سازی برای استودیوهای ایرانی.",
    coverImage: "/images/rental-camera-gear.avif",
  },
  {
    slug: "event-rental-liability-insurance",
    cluster: "rental",
    title: "بیمه مسئولیت مدنی اجاره تجهیزات مجالس و رویدادها",
    focusKeyword: "بیمه مسئولیت مدنی شرکت اجاره تجهیزات",
    category: "INDUSTRY",
    brief:
      "تفاوت بیمه بدنه تجهیز و بیمه مسئولیت مدنی در قبال اشخاص ثالث؛ سناریوهای واقعی حادثه در رویدادها (فروافتادن سازه نور، برخورد داربست با مهمان، آسیب به اموال سالن). الزام سالن‌دارها و برگزارکننده‌ها به ارائه بیمه‌نامه، تعیین سقف پوشش متناسب با ناوگان و هزینه واقعی‌نمای حق بیمه. جدول سناریو به پوشش + چک‌لیست هماهنگی سه‌ضلعی اجاره‌دهنده/سالن/مشتری.",
    coverImage: "/images/rental-event.avif",
  },
  {
    slug: "rental-rate-inflation-adjustment",
    cluster: "rental",
    title: "تعدیل نرخ اجاره تجهیزات با تورم؛ فرمول و مذاکره",
    focusKeyword: "تعدیل نرخ اجاره تجهیزات",
    category: "TUTORIAL",
    brief:
      "نرخ ثابت در تورم چهل‌درصدی یعنی سودآوری ذوب‌شده؛ فرمول تعدیل سالانه و شش‌ماهه نرخ بر اساس شاخص بهای کالا و خدمات، درج بند تعدیل در قراردادهای بلندمدت، اجرای خودکار تعدیل در سیستم به‌جای مذاکره دوباره، مدیریت گفت‌وگو با مشتریان ثابت بدون از دست دادن آن‌ها. جدول سناریو نرخ اولیه به تعدیل‌شده + مثال عددی ژنراتور با تومان.",
    coverImage: "/images/rental-asset-roi.avif",
  },
  {
    slug: "rental-with-operator-service-model",
    cluster: "rental",
    title: "اجاره تجهیزات با اپراتور؛ قیمت‌گذاری شیفت و مسئولیت",
    focusKeyword: "اجاره تجهیزات با اپراتور",
    category: "INDUSTRY",
    brief:
      "اجاره خشک یا با اپراتور؟ کدام تجهیزات را بدون اپراتور ندهید (بالابر، جرثقیل، پمپ بتن)، قیمت‌گذاری شیفت اپراتور و اضافه‌کاری شبانه، برنامه‌ریزی شیفت‌ها در فصل پیک، مسئولیت حوادث اپراتور شما در سایت مشتری و پوشش بیمه نیروی انسانی، بند نیروی انسانی در قرارداد سازمانی. جدول مقایسه دو مدل + مثال نرخ شیفت با تومان.",
    coverImage: "/images/rental-construction.avif",
  },
  {
    slug: "rental-peer-subcontracting-guide",
    cluster: "rental",
    title: "زیراجاره بین شرکت‌های اجاره؛ وقتی ناوگان پُر است چه کنیم؟",
    focusKeyword: "زیراجاره تجهیزات اجاره‌ای",
    category: "TUTORIAL",
    brief:
      "مشتری ثابت می‌خواهد و ناوگان پُر است: رزرو از همکار به نام خودتان؛ قرارداد زیراجاره (مسئولیت خسارت، بیمه، نرخ عمده‌فروشی همکار)، انتخاب همکارهای قابل اعتماد و حفظ مالکیت مشتری، مارجین منصفانه بدون سوءاستفاده از قیمت، جلوگیری از نشت اطلاعات مشتری به رقیب، جایگزین لیست انتظار. جدول سناریوها + چک‌لیست قرارداد همکاری.",
    coverImage: "/images/rental-hero-fleet.avif",
  },
  {
    slug: "rental-equipment-breakdown-response",
    cluster: "rental",
    title: "خرابی تجهیز وسط اجاره؛ تعویض اضطراری و مدیریت بحران",
    focusKeyword: "خرابی تجهیزات اجاره‌ای",
    category: "TUTORIAL",
    brief:
      "ساعت یازده شب ژنراتور مراسم خاموش می‌شود؛ تعویض اضطراری را از قبل طراحی کنید: SLA تعویض (چند ساعت؟)، تجهیز یدکی سر راه، هزینه تعویض اضطراری بر عهده کیست، تفکیک خرابی فنی از سوءاستفاده مشتری، حفظ اعتبار برند در بحران، ثبت رخداد برای ادعا و بیمه. جدول ماتریس سناریو به مسئولیت و هزینه + چک‌لیست کیت بحران.",
    coverImage: "/images/rental-maintenance.avif",
  },
  {
    slug: "rental-spare-parts-consumables-guide",
    cluster: "rental",
    title: "مدیریت قطعات یدک و ملزومات مصرفی در شرکت اجاره تجهیزات",
    focusKeyword: "قطعات یدک تجهیزات اجاره‌ای",
    category: "TUTORIAL",
    brief:
      "باتری، فیلتر، شلنگ و کابل؛ حداقل موجودی هر قطعه پرمصرف بر اساس ترکیب ناوگان، تفکیک انبار قطعه از انبار اصلی، خرید متمرکز در برابر خرید فوری، ارتباط مصرف قطعات با سن ناوگان و برنامه تعمیرات، کنترل سرقت خرد. جدول حداقل موجودی نمونه برای ناوگان سی‌دستگاهی + فرمول نقطه سفارش.",
    coverImage: "/images/inventory-warehouse.avif",
  },
  {
    slug: "rental-cancellation-policy-guide",
    cluster: "rental",
    title: "سیاست لغو رزرو در اجاره تجهیزات؛ طراحی قواعد منصفانه",
    focusKeyword: "سیاست لغو رزرو اجاره تجهیزات",
    category: "TUTORIAL",
    brief:
      "هزینه پنهان لغو آخر‌ساعت: دستگاه از تقویم بلاک بوده و فروخته نشده. طراحی پله‌ای منصفانه (لغو رایگان تا چند روز قبل، درصدی از ودیعه، نرخ کامل در ۲۴ ساعت پایانی)، قواعد فورس‌ماژور و شرایط جوی برای مجالس، شفاف‌سازی قواعد هنگام رزرو و در قرارداد، اتصال به لیست انتظار برای پر کردن جای خالی. جدول پله‌های لغو + نمونه بند قرارداد.",
    coverImage: "/images/rental-delivery.avif",
  },
  {
    slug: "rental-equipment-handover-safety",
    cluster: "rental",
    title: "آموزش ایمنی تحویل تجهیزات اجاره‌ای؛ مسئولیت حقوقی و HSE",
    focusKeyword: "آموزش ایمنی تجهیزات اجاره‌ای",
    category: "INDUSTRY",
    brief:
      "وقتی تجهیز ناایمن حادثه می‌کند مسئول کیست؟ الزام آموزش ایمنی به اجاره‌گیرنده (برق‌گرفتگی ژنراتور، سقوط از نردبان و داربست، حمل نادرست)، برگه تحویل ایمنی با امضای مشتری، مستندسازی آموزش به‌عنوان دفاع حقوقی و اثرش بر بیمه، هماهنگی با الزامات HSE کارفرمایان صنعتی. جدول تجهیز به ریسک و آموزش ضروری + نمونه فرم تحویل ایمن.",
    coverImage: "/images/rental-generator.avif",
  },
  {
    slug: "gps-tracking-rental-equipment",
    cluster: "rental",
    title: "ردیابی GPS ماشین‌آلات اجاره‌ای؛ ضدسرقت و ساعت کارکرد واقعی",
    focusKeyword: "ردیابی GPS تجهیزات اجاره",
    category: "TUTORIAL",
    brief:
      "کدام تجهیزات ارزش ردیابی دارند (ژنراتور، ماشین‌آلات سنگین، کانکس) و کجا QR کافی است؛ مکان لحظه‌ای و geofencing سایت پروژه، شمارش ساعت کارکرد واقعی برای سرویس به‌موقع و صداقت در صورت‌وضعیت، هزینه راه‌اندازی و بازگشت سرمایه، ملاحظات حقوقی ردیابی دارایی در دست مشتری. جدول مقایسه QR در برابر GPS + چک‌لیست استقرار.",
    coverImage: "/images/rental-equipment-yard.avif",
  },
];
