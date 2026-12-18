// ============================================================
// lib/services-content.ts — دادهٔ مشترک صفحات خدمات رشد (fa + en)
// ------------------------------------------------------------
// منبع واحد برای صفحات /services و /en/services:
//  • تعریف ۴ سرویس (طراحی سایت، سئو، گوگل ادز، جذب لید)
//  • FAQهای فارسی/انگلیسی هر صفحه (برای UI + FAQPage JSON-LD)
//  • فهرست کشورها/شهرهای دیاسپورا (بخش «ایرانیان خارج از کشور»)
//  • گزینه‌های فرم جذب لید (کشور/شهر + سرویس)
//  • لینک راهنماهای مرتبط بلاگ (اسلاگ‌های واقعی)
//  • buildServiceSchema — اسکیمای Service استاندارد
// ============================================================

import type { FaqItem } from "@/lib/seo";

export type ServiceSlug = "web-design" | "seo" | "google-ads" | "lead-generation";

export const SERVICE_SLUGS: ServiceSlug[] = ["web-design", "seo", "google-ads", "lead-generation"];

export interface ServiceInfo {
  slug: ServiceSlug;
  faName: string;
  enName: string;
  faOneLiner: string;
  enOneLiner: string;
}

export const SERVICES: Record<ServiceSlug, ServiceInfo> = {
  "web-design": {
    slug: "web-design",
    faName: "طراحی سایت",
    enName: "Website Design",
    faOneLiner: "سایت تخصصی اجاره با کاتالوگ، رزرو آنلاین و اتصال به رنتال",
    enOneLiner: "Rental-native websites with catalog, online booking and رنتال integration",
  },
  seo: {
    slug: "seo",
    faName: "سئو",
    enName: "SEO",
    faOneLiner: "رتبهٔ گوگل برای کلمات «اجاره + تجهیز + شهر» با گزارش شفاف",
    enOneLiner: "Google rankings for “rental + equipment + city” keywords with clear reporting",
  },
  "google-ads": {
    slug: "google-ads",
    faName: "گوگل ادز",
    enName: "Google Ads",
    faOneLiner: "مدیریت کمپین جست‌وجو، Performance Max و ریمارکتینگ با بهینه‌سازی مستمر",
    enOneLiner: "Search, Performance Max and remarketing management with continuous optimization",
  },
  "lead-generation": {
    slug: "lead-generation",
    faName: "جذب لید",
    enName: "Lead Generation",
    faOneLiner: "قیف کامل: فرم‌های هوشمند، واتس‌اپ و اتوماسیون پیگیری تا قرارداد",
    enOneLiner: "Full funnel: smart forms, WhatsApp and automated follow-up through to contract",
  },
};

/** گزینه‌های سرویس فرم لید (۴ سرویس + مشاورهٔ کلی) */
export const LEAD_SERVICE_OPTIONS: {
  value: ServiceSlug | "growth-consult";
  faLabel: string;
  enLabel: string;
}[] = [
  { value: "web-design", faLabel: "طراحی سایت", enLabel: "Website design" },
  { value: "seo", faLabel: "سئو (SEO)", enLabel: "SEO" },
  { value: "google-ads", faLabel: "گوگل ادز", enLabel: "Google Ads" },
  { value: "lead-generation", faLabel: "جذب لید", enLabel: "Lead generation" },
  { value: "growth-consult", faLabel: "مشاورهٔ کلی رشد", enLabel: "General growth consult" },
];

/** گروه‌بندی کشور/شهر فرم لید — فارسی */
export const LEAD_LOCATIONS_FA: { group: string; options: string[] }[] = [
  { group: "ایران", options: ["ایران"] },
  {
    group: "کانادا",
    options: ["تورنتو، کانادا", "ونکوور، کانادا", "مونترال، کانادا"],
  },
  {
    group: "آمریکا",
    options: ["لس‌آنجلس، آمریکا", "نیویورک، آمریکا"],
  },
  { group: "انگلیس", options: ["لندن، انگلیس"] },
  {
    group: "اروپا",
    options: ["برلین، آلمان", "هامبورگ، آلمان", "آمستردام، هلند", "استکهلم، سوئد", "پاریس، فرانسه"],
  },
  {
    group: "خلیج فارس و ترکیه",
    options: ["دبی، امارات", "ابوظبی، امارات", "دوحه، قطر", "استانبول، ترکیه"],
  },
  {
    group: "استرالیا و نیوزیلند",
    options: ["سیدنی، استرالیا", "ملبورن، استرالیا", "اوکلند، نیوزیلند"],
  },
  { group: "سایر", options: ["سایر (خارج از فهرست)"] },
];

/** گروه‌بندی کشور/شهر فرم لید — انگلیسی */
export const LEAD_LOCATIONS_EN: { group: string; options: string[] }[] = [
  { group: "Iran", options: ["Iran"] },
  { group: "Canada", options: ["Toronto, Canada", "Vancouver, Canada", "Montreal, Canada"] },
  { group: "United States", options: ["Los Angeles, USA", "New York, USA"] },
  { group: "United Kingdom", options: ["London, UK"] },
  {
    group: "Europe",
    options: ["Berlin, Germany", "Hamburg, Germany", "Amsterdam, Netherlands", "Stockholm, Sweden", "Paris, France"],
  },
  { group: "Persian Gulf & Turkey", options: ["Dubai, UAE", "Abu Dhabi, UAE", "Doha, Qatar", "Istanbul, Türkiye"] },
  { group: "Australia & New Zealand", options: ["Sydney, Australia", "Melbourne, Australia", "Auckland, New Zealand"] },
  { group: "Other", options: ["Other (not listed)"] },
];

/** کشورهای دیاسپورا — بخش هایلایت (نمایشی) */
export const DIASPORA_COUNTRIES_FA = [
  "کانادا",
  "آمریکا",
  "انگلیس",
  "آلمان",
  "هلند",
  "سوئد",
  "فرانسه",
  "استرالیا",
  "نیوزیلند",
  "امارات",
  "قطر",
  "ترکیه",
];

export const DIASPORA_COUNTRIES_EN = [
  "Canada",
  "United States",
  "United Kingdom",
  "Germany",
  "Netherlands",
  "Sweden",
  "France",
  "Australia",
  "New Zealand",
  "UAE",
  "Qatar",
  "Türkiye",
];

/** شهرهای دیاسپورا — چیپ‌های شهر */
export const DIASPORA_CITIES_FA = [
  "تورنتو",
  "ونکوور",
  "مونترال",
  "لندن",
  "لس‌آنجلس",
  "نیویورک",
  "برلین",
  "هامبورگ",
  "آمستردام",
  "استکهلم",
  "پاریس",
  "دبی",
  "ابوظبی",
  "دوحه",
  "استانبول",
  "سیدنی",
  "ملبورن",
  "اوکلند",
];

export const DIASPORA_CITIES_EN = [
  "Toronto",
  "Vancouver",
  "Montreal",
  "London",
  "Los Angeles",
  "New York",
  "Berlin",
  "Hamburg",
  "Amsterdam",
  "Stockholm",
  "Paris",
  "Dubai",
  "Abu Dhabi",
  "Doha",
  "Istanbul",
  "Sydney",
  "Melbourne",
  "Auckland",
];

/** areaServed برای اسکیمای Service (نام انگلیسی کشورها — ماشین‌خوان) */
export const AREA_SERVED_SCHEMA = [
  "Iran",
  "Canada",
  "United States",
  "United Kingdom",
  "Germany",
  "Netherlands",
  "Sweden",
  "France",
  "Australia",
  "New Zealand",
  "United Arab Emirates",
  "Qatar",
  "Türkiye",
];

/** راهنماهای مرتبط بلاگ (اسلاگ‌های واقعی محتوای اجاره) */
export interface ServiceGuideLink {
  href: string;
  faTitle: string;
  enTitle: string;
}

export const SERVICE_BLOG_GUIDES: Record<ServiceSlug, ServiceGuideLink[]> = {
  "web-design": [
    {
      href: "/blog/rental-website-design-guide",
      faTitle: "طراحی سایت اجاره تجهیزات؛ راهنمای کامل ۱۴۰۵",
      enTitle: "Rental website design: the complete guide (Persian)",
    },
    {
      href: "/blog/rental-business-seo-guide",
      faTitle: "سئو کسب‌وکار اجاره؛ برنامهٔ ۱۲ مرحله‌ای عملی",
      enTitle: "SEO for rental businesses: 12-step plan (Persian)",
    },
  ],
  seo: [
    {
      href: "/blog/rental-business-seo-guide",
      faTitle: "سئو کسب‌وکار اجاره؛ برنامهٔ ۱۲ مرحله‌ای عملی",
      enTitle: "SEO for rental businesses: 12-step plan (Persian)",
    },
    {
      href: "/blog/rental-website-design-guide",
      faTitle: "طراحی سایت اجاره تجهیزات؛ راهنمای کامل",
      enTitle: "Rental website design: the complete guide (Persian)",
    },
  ],
  "google-ads": [
    {
      href: "/blog/google-ads-rental-business",
      faTitle: "گوگل ادز اجاره تجهیزات؛ ۷ گام کمپین با ریاضی سود",
      enTitle: "Google Ads for rental: 7-step campaign math (Persian)",
    },
    {
      href: "/blog/rental-business-seo-guide",
      faTitle: "سئو کسب‌وکار اجاره؛ برنامهٔ ۱۲ مرحله‌ای عملی",
      enTitle: "SEO for rental businesses: 12-step plan (Persian)",
    },
  ],
  "lead-generation": [
    {
      href: "/blog/lead-generation-rental-business",
      faTitle: "جذب لید اجاره تجهیزات؛ ۱۵ کانال با جدول مقایسه",
      enTitle: "Lead generation for rentals: 15 channels compared (Persian)",
    },
    {
      href: "/blog/google-ads-rental-business",
      faTitle: "گوگل ادز اجاره تجهیزات؛ ۷ گام کمپین",
      enTitle: "Google Ads for rental: 7-step campaign math (Persian)",
    },
  ],
};

// ============ FAQها — هاب ============
export const HUB_FAQS_FA: FaqItem[] = [
  {
    question: "خدمات رشد رنتال دقیقاً چه چیزهایی را پوشش می‌دهد؟",
    answer:
      "چهار سرویس اصلی: طراحی سایت تخصصی کسب‌وکار اجاره، سئو (متخصص سئو اجاره)، مدیریت گوگل ادز و ساخت سیستم جذب لید. همهٔ سرویس‌ها توسط همان تیمی انجام می‌شود که نرم‌افزار مدیریت اجاره رنتال را ساخته — یعنی جریان سایت، تبلیغات و نرم‌افزار شما یکپارچه می‌شود.",
  },
  {
    question: "من خارج از ایران زندگی می‌کنم (کانادا، آمریکا، امارات، اروپا) — همکاری چطور انجام می‌شود؟",
    answer:
      "کل مسیر آنلاین است: جلسهٔ مشاورهٔ اول روی زوم یا واتس‌اپ با ساعت کشور خودتان، قرارداد دیجیتال، تسویهٔ تومانی یا ارزی (دلار کانادا/آمریکا، درهم، یورو) و پشتیبانی روزانه در واتس‌اپ. تیم ما دو‌زبانه (فارسی/انگلیسی) است و بیشتر مشتریان خارج از کشور ما کسب‌وکارهای اجاره‌ای ایرانی‌تبار در تورنتو، دبی، لندن و سیدنی هستند.",
  },
  {
    question: "هزینهٔ هر سرویس چقدر است؟",
    answer:
      "بازهٔ شروع هر سرویس: طراحی سایت از ۲۵ میلیون تومان (یا معادل دلاری/کانادایی)، سئو از ۱۸ میلیون تومان برای ممیزی اول + ۲۴ میلیون در ماه، مدیریت گوگل ادز از ۱۵٪ بودجهٔ تبلیغات و جذب لید از ۳۵ میلیون تومان راه‌اندازی قیف. قیمت نهایی پس از جلسهٔ رایگان و بر اساس اندازهٔ کسب‌وکار شما مشخص می‌شود.",
  },
  {
    question: "آیا این خدمات فقط برای مشتریان نرم‌افزار رنتال است؟",
    answer:
      "خیر — هر کسب‌وکار اجاره‌ای می‌تواند سفارش‌دهنده باشد. اما مشتریان رنتال دو مزیت دارند: لیدها مستقیم داخل CRM نرم‌افزار می‌نشینند (بدون هزینهٔ راه‌اندازی قیف) و داده‌های واقعی اجاره — قیمت‌ها، تقویم، تجهیزات — برای سئو و تبلیغات قابل استفاده است.",
  },
  {
    question: "چطور شروع کنم؟",
    answer:
      "دو راه: فرم همین صفحه را پر کنید تا کمتر از ۲ ساعت کاری با شما تماس بگیریم، یا اگر می‌خواهید اول نرم‌افزار را بشناسید، ۷ روز تست رایگان رنتال را (بدون کارت بانکی) شروع کنید و بعد سرویس رشد را انتخاب کنید.",
  },
];

export const HUB_FAQS_EN: FaqItem[] = [
  {
    question: "What exactly do رنتال growth services cover?",
    answer:
      "Four core services: rental website design, SEO, Google Ads management and lead generation systems. Everything is delivered by the same team that built the رنتال rental-management software — so your website, ads and operations are designed to work as one pipeline.",
  },
  {
    question: "I live outside Iran (Canada, USA, UAE, Europe) — how does the engagement work?",
    answer:
      "The entire process is remote: a free consultation over Zoom or WhatsApp scheduled in your timezone, a digital contract, payment in CAD/USD, EUR, AED or IRR, and day-to-day support on WhatsApp. Our team is bilingual (Persian/English) and many of our clients are Persian-speaking rental business owners in Toronto, Dubai, London and Sydney.",
  },
  {
    question: "How much do the services cost?",
    answer:
      "Starting ranges: website design from ~$400 USD, SEO from a one-time audit plus monthly retainers, Google Ads management from 15% of ad spend, and lead generation funnels from a one-time setup. Final pricing is confirmed after the free consultation and depends on the size of your fleet and market.",
  },
  {
    question: "Do I need to be a رنتال software customer?",
    answer:
      "No — any rental business can order these services. But رنتال customers get two advantages: leads land directly inside the built-in CRM (no extra funnel setup cost), and your real rental data — pricing, calendar, inventory — feeds the SEO and Ads work.",
  },
  {
    question: "How do I get started?",
    answer:
      "Two ways: fill in the form on this page and we will reach out within 2 business hours, or start the 7-day free trial of رنتال (no credit card) first and choose the growth service afterwards.",
  },
];

// ============ FAQها — طراحی سایت ============
export const WEB_DESIGN_FAQS_FA: FaqItem[] = [
  {
    question: "قیمت طراحی سایت کسب‌وکار اجاره چقدر است؟",
    answer:
      "سه پکیج: «راه‌انداز» ۲۵ میلیون تومان (~۶۰۰ دلار کانادا) برای سایت تا ۵ صفحه با کاتالوگ، «حرفه‌ای» ۵۵ میلیون تومان با رزرو آنلاین و اتصال کامل به رنتال، و «سازمانی» از ۱۲۰ میلیون تومان برای پلتفرم اختصاصی چندزبانه. برای مشتریان خارج از ایران، معادل دلاری/کانادایی با همان تسویهٔ ارزی محاسبه می‌شود.",
  },
  {
    question: "ساخت سایت چقدر طول می‌کشد؟",
    answer:
      "پکیج راه‌انداز حدود ۲ تا ۳ هفته، حرفه‌ای ۴ تا ۶ هفته و سازمانی ۲ تا ۳ ماه. بزرگ‌ترین عامل تأخیر آماده نبودن محتواست (عکس تجهیزات، لیست قیمت‌ها) — اگر از قبل آماده باشد، زمان به‌طور محسوس کوتاه‌تر می‌شود.",
  },
  {
    question: "آیا سایت به نرم‌افزار رنتال متصل می‌شود؟",
    answer:
      "بله — و این تفاوت اصلی ما با آژانس‌های معمولی است: کاتالوگ، تقویم رزرو و فرم‌های استعلام مستقیم به پنل رنتال وصل می‌شوند؛ وضعیت موجودی روی سایت هم‌زمان با تقویم واقعی اجاره است و هر لید مستقیم در CRM می‌نشیند.",
  },
  {
    question: "سایت چندزبانه (فارسی/انگلیسی) هم می‌سازید؟",
    answer:
      "بله. برای کسب‌وکارهای ایرانی‌تبار خارج از کشور، سایت با دو زبان کامل ساخته می‌شود: آدرس‌های جدا per زبان (hreflang استاندارد)، ترجمهٔ واقعی نه ماشینی، قیمت‌ها به ارز محلی و پرداخت با کارت از طریق درگاه‌های رایج بازار مقصد.",
  },
  {
    question: "مالکیت سایت و کد نهای با کیست؟",
    answer:
      "کاملاً با شما. آخر پروژه، کل کد، دامنه و دسترسی‌ها تحویل داده می‌شود و پنل مدیریت طوری آموزش داده می‌شود که خودتان قیمت، عکس و صفحه اضافه کنید — بدون قفل‌شدن به ما (no lock-in؛ همان سیاست خود نرم‌افزار رنتال).",
  },
];

export const WEB_DESIGN_FAQS_EN: FaqItem[] = [
  {
    question: "How much does a rental website cost?",
    answer:
      "Three packages: Starter (~$400 USD / ~550 CAD) for a catalog site up to 5 pages, Professional (~$900 USD) with online booking and full رنتال integration, and Enterprise (from ~$2,000 USD) for a custom multilingual platform. Payments in CAD, USD, EUR, AED or IRR.",
  },
  {
    question: "How long does it take to build?",
    answer:
      "Starter takes about 2–3 weeks, Professional 4–6 weeks and Enterprise 2–3 months. The biggest delay factor is content (equipment photos, price lists) — when it is ready up front, delivery gets noticeably faster.",
  },
  {
    question: "Does the website connect to the رنتال software?",
    answer:
      "Yes — and that is the key difference from a generic agency: the catalog, booking calendar and inquiry forms connect directly to your رنتال dashboard. Availability on the website stays in sync with the real rental calendar, and every lead lands in the CRM.",
  },
  {
    question: "Can you build a bilingual (Persian/English) site?",
    answer:
      "Yes. For Persian-speaking owners abroad we build fully bilingual sites: separate per-language URLs with proper hreflang, real (not machine) translation, local-currency pricing and card payments through the payment providers common in your market.",
  },
  {
    question: "Who owns the website and the code?",
    answer:
      "You do — fully. At handover you receive the complete code, domain and access, plus admin-panel training so you can update prices, photos and pages yourself. No lock-in, the same policy as the رنتال software itself.",
  },
];

// ============ FAQها — سئو ============
export const SEO_FAQS_FA: FaqItem[] = [
  {
    question: "چند ماه تا نتیجهٔ سئو طول می‌کشد؟",
    answer:
      "برای کلمات میان‌رده (مثل «اجاره ژنراتور شیراز») معمولاً رتبه‌های صفحهٔ اول در ۳ تا ۶ ماه دیده می‌شود؛ کلمات پررقابت شهری ۶ تا ۱۲ ماه. سیگنال‌های اولیه — ایندکس بهتر، ترافیک برند — از ماه اول در گزارش ماهانه قابل مشاهده است.",
  },
  {
    question: "سئوی محلی و گوگل‌مپ را هم انجام می‌دهید؟",
    answer:
      "بله — یکی از تخصص‌های ماست: بهینه‌سازی کامل پروفایل کسب‌وکار گوگل (GBP)، جمع‌آوری نظام‌مند نظرات مشتری، صفحات شهر برای جستجوهای «اجاره + تجهیز + شهر» و یکپارچه‌سازی نقشه/آدرس/ساعت کاری با سایت.",
  },
  {
    question: "گزارش‌دهی چطور است؟",
    answer:
      "گزارش ماهانهٔ شفاف: رتبهٔ کلمات هدف، ترافیک ارگانیک، کلیک/نمایش، لیدهای دریافتی از سئو و کارهای انجام‌شده و برنامهٔ ماه بعد. بدون اصطلاح‌های مبهم؛ هر عدد به صفحهٔ کسب‌وکار شما وصل است.",
  },
  {
    question: "تضمین رتبهٔ ۱ گوگل می‌دهید؟",
    answer:
      "خیر — هیچ متخصص سئوی صادق‌ی چنین تضمینی نمی‌دهد و گوگل خودش این را سوءاستفاده می‌داند. آنچه تضمین می‌کنیم شفافیت است: KPIهای مشخص در قرارداد، گزارش ماهانه و امکان توقف همکاری در هر زمان بدون جریمه.",
  },
  {
    question: "محتوا را چه کسی تولید می‌کند؟",
    answer:
      "تیم محتوای خود ما — نویسنده‌هایی که کسب‌وکار اجاره را از درون می‌شناسند. هر ماه ۲ یا ۴ محتوای تخصصی (مثل «اجاره داربست؛ هزینه و نکات انتخاب») تولید می‌شود که هم مشتری می‌خواند و هم گوگل.",
  },
];

export const SEO_FAQS_EN: FaqItem[] = [
  {
    question: "How long until I see SEO results?",
    answer:
      "For mid-competition keywords (e.g. “generator rental Toronto”) first-page movement typically shows in 3–6 months; highly competitive city terms take 6–12 months. Early signals — better indexing, brand traffic — appear in the monthly report from month one.",
  },
  {
    question: "Do you also do local SEO and Google Maps?",
    answer:
      "Yes — it is one of our specialties: full Google Business Profile optimization, systematic customer-review generation, city landing pages for “rental + equipment + city” searches, and mapping your address and hours into the website.",
  },
  {
    question: "What does reporting look like?",
    answer:
      "A transparent monthly report: rankings of your target keywords, organic traffic, impressions and clicks, leads attributed to SEO, the work completed and next month’s plan. No vague jargon — every number is tied to your business pages.",
  },
  {
    question: "Do you guarantee the #1 position on Google?",
    answer:
      "No — no honest SEO specialist can, and Google itself considers such guarantees abusive. What we do guarantee is transparency: clear KPIs in the contract, monthly reporting, and the freedom to stop at any time without penalty.",
  },
  {
    question: "Who writes the content?",
    answer:
      "Our in-house content team — writers who know the rental industry from the inside. Each month we produce 2 or 4 expert articles (like “scaffolding rental: costs and choosing right”) that both customers and Google value.",
  },
];

// ============ FAQها — گوگل ادز ============
export const GOOGLE_ADS_FAQS_FA: FaqItem[] = [
  {
    question: "حداقل بودجهٔ گوگل ادز چقدر است؟",
    answer:
      "برای کسب‌وکار اجاره، از حدود ۱۰۰ دلار در ماه تبلیغ شروع می‌کنیم؛ بازهٔ واقع‌بینانهٔ بیشتر کسب‌وکارها ۲۰۰ تا ۶۰۰ دلار در ماه است. بودجهٔ تبلیغ جدا از حق مدیریت است و مستقیم به گوگل پرداخت می‌شود.",
  },
  {
    question: "هزینهٔ مدیریت چگونه محاسبه می‌شود؟",
    answer:
      "دو مدل: درصدی — ۱۵٪ از بودجهٔ ماهانهٔ تبلیغ (حداقل ۸ میلیون تومان) که با رشد بودجه برای شما صرفه‌جویی می‌شود؛ یا ثابت — از ۱۵ میلیون تومان در ماه مستقل از اندازهٔ بودجه. انتخاب مدل در جلسهٔ رایگان بر اساس برنامهٔ رشد شما انجام می‌شود.",
  },
  {
    question: "من خارج از ایران هستم؛ پرداخت به گوگل چطور حل می‌شود؟",
    answer:
      "اگر کسب‌وکار شما خارج از ایران ثبت شده باشد (کانادا، امارات، انگلیس و…)، حساب تبلیغاتی با کارت و آدرس همان کشور کاملاً قانونی راه‌اندازی می‌شود و مدیریت کامل با ماست. برای کسب‌وکارهای داخل ایران، راهکارهای موجود را صادقانه در جلسهٔ مشاوره بررسی می‌کنیم.",
  },
  {
    question: "چه نوع کمپین‌هایی راه‌اندازی می‌کنید؟",
    answer:
      "چهار نوع اصلی: جست‌وجو (Search) برای گرفتن تقاضای موجود، Display و یوتیوب برای برندسازی، Performance Max برای پوشش هوشمند همه‌جا و ریمارکتینگ برای بازگشت بازدیدکننده‌های نزدیک به تصمیم — همه با کلمات کلیدی منفی و کنترل کیفیت ترافیک.",
  },
  {
    question: "کی نتیجه دیده می‌شود؟",
    answer:
      "داده از همان هفتهٔ اول جمع می‌شود؛ سیگنال‌های بهینه‌سازی (نرخ کلیک، CPA) معمولاً در ۴ تا ۸ هفته پایدار می‌شوند. در گزارش ماهانه، هزینهٔ هر لید و هر قرارداد را شفاف می‌بینید — تبلیغاتی که به درآمد اجاره وصل نیست را هم متوقف می‌کنیم.",
  },
];

export const GOOGLE_ADS_FAQS_EN: FaqItem[] = [
  {
    question: "What is the minimum Google Ads budget?",
    answer:
      "For rental businesses we start from about $100/month in ad spend; the realistic range for most rental companies is $200–$600/month. Ad spend is separate from the management fee and is paid directly to Google.",
  },
  {
    question: "How is the management fee calculated?",
    answer:
      "Two models: percentage — 15% of monthly ad spend (minimum equivalent in IRR), which scales down for you as the budget grows; or fixed — a flat monthly fee independent of budget size. We choose the model together in the free consultation based on your growth plan.",
  },
  {
    question: "Can you run ads for my business registered outside Iran?",
    answer:
      "Yes — if your rental business is registered in Canada, the UAE, the UK, etc., we set up a fully compliant Google Ads account with a local card and billing address and manage it end-to-end. For Iran-based businesses we honestly review the available options in the consultation call.",
  },
  {
    question: "Which campaign types do you run?",
    answer:
      "The four core types: Search to capture existing demand, Display and YouTube for branding, Performance Max for intelligent full-coverage reach, and remarketing to bring back visitors close to a decision — all with negative keywords and traffic-quality controls.",
  },
  {
    question: "When will I see results?",
    answer:
      "Data flows from the very first week; optimization signals (click-through rate, cost per acquisition) usually stabilize within 4–8 weeks. The monthly report shows cost per lead and per contract transparently — and we pause anything that is not generating rental revenue.",
  },
];

// ============ FAQها — جذب لید ============
export const LEAD_GEN_FAQS_FA: FaqItem[] = [
  {
    question: "«قیف جذب لید» دقیقاً یعنی چه؟",
    answer:
      "یعنی مسیر کامل از کلیک تا قرارداد: لندینگ‌گ اختصاصی (مثلاً «اجاره صندلی عروسی در تورنتو»)، پیشنهاد جذاب مثل محاسبه‌گر فوری قیمت اجاره، فرم کوتاه یا دکمهٔ واتس‌اپ، پرسش‌های گزینش خودکار و نهایتاً پیگیری تا قرارداد — همهٔ مراحل اندازه‌گیری می‌شوند.",
  },
  {
    question: "پیگیری در واتس‌اپ و اینستاگرام خودکار می‌شود؟",
    answer:
      "بله — پیام اول، پاسخ سؤالات پرتکرار (قیمت، ودیعه، تحویل) و یادآوری پیگیری به‌صورت خودکار ارسال می‌شود؛ گفت‌وگوی انسانی هم دقیقاً همان‌جا ادامه پیدا می‌کند تا حس شخصی از بین نرود. دایرکت اینستاگرام هم به همین مسیر وصل می‌شود.",
  },
  {
    question: "اتصال به CRM نرم‌افزار رنتال چطور کار می‌کند؟",
    answer:
      "هر لید از هر کانالی (سایت، واتس‌اپ، تبلیغات، اینستاگرام) مستقیم داخل پنل رنتال می‌نشیند با وضعیت «جدید»؛ تیم فروش در همان‌جا پیگیری، یادآوری و تبدیل به قرارداد اجاره را انجام می‌دهد — بدون کپی‌پیست بین ابزارها.",
  },
  {
    question: "چطور مطمئن شویم لیدی از دست نمی‌رود؟",
    answer:
      "با SLA مکتوب: هر لید جدید در کمتر از ۲ ساعت کاری پاسخ می‌گیرد (شاخصی که مستقیماً نرخ تبدیل را بالا می‌برد)، اعلان فوری برای تیم می‌رسد و گزارش هفتگی زمان پاسخ و وضعیت هر لید را نشان می‌دهد.",
  },
  {
    question: "هزینهٔ راه‌اندازی و نگهداری چقدر است؟",
    answer:
      "راه‌اندازی قیف پایه از ۳۵ میلیون تومان، اتوماسیون کامل چندکاناله از ۶۵ میلیون تومان و رشد مستمر (بهینه‌سازی ماهانه + محتوا) از ۳۰ میلیون تومان در ماه. برای مشتریان رنتال هزینهٔ راه‌اندازی CRM صفر است.",
  },
];

export const LEAD_GEN_FAQS_EN: FaqItem[] = [
  {
    question: "What exactly is a “lead generation funnel”?",
    answer:
      "The complete path from click to contract: a dedicated landing page (e.g. “wedding chair rental in Toronto”), an attractive offer like an instant rental price calculator, a short form or WhatsApp button, automated qualifying questions, and follow-up through to the signed contract — with every step measured.",
  },
  {
    question: "Is WhatsApp and Instagram follow-up automated?",
    answer:
      "Yes — the first message, answers to common questions (price, deposit, delivery) and follow-up reminders are sent automatically, while human conversation continues right in the same thread so the personal touch stays intact. Instagram DMs feed into the same pipeline.",
  },
  {
    question: "How does the رنتال CRM integration work?",
    answer:
      "Every lead from every channel (website, WhatsApp, ads, Instagram) lands directly inside your رنتال dashboard marked “new”; your sales team does the follow-up, reminders and contract conversion right there — no copy-pasting between tools.",
  },
  {
    question: "How do we make sure no lead is lost?",
    answer:
      "With a written SLA: every new lead gets a response in under 2 business hours (a metric that directly lifts conversion rates), the team gets instant notifications, and a weekly report shows response time and the status of every single lead.",
  },
  {
    question: "What does setup and maintenance cost?",
    answer:
      "Basic funnel setup from ~$550 USD, full multichannel automation from ~$1,000 USD, and ongoing monthly optimization with content from ~$450 USD/month. For رنتال customers the CRM setup cost is zero.",
  },
];

// ============ اسکیمای Service ============
export interface ServiceSchemaInput {
  siteUrl: string;
  brand: string;
  /** نام سرویس (فارسی یا انگلیسی) */
  name: string;
  description: string;
  /** URL کامل صفحهٔ سرویس */
  url: string;
  serviceType: string;
  inLanguage: "fa-IR" | "en";
  areaServed?: string[];
  /** توضیح پلن قیمت (متن آزاد) */
  offerDescription?: string;
}

export function buildServiceSchema(input: ServiceSchemaInput): object {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${input.url}#service`,
    name: input.name,
    description: input.description,
    url: input.url,
    serviceType: input.serviceType,
    inLanguage: input.inLanguage,
    provider: {
      "@type": "Organization",
      "@id": `${input.siteUrl}/#org`,
      name: input.brand,
      url: input.siteUrl,
    },
    ...(input.areaServed && input.areaServed.length > 0
      ? {
          areaServed: input.areaServed.map((c) => ({
            "@type": "Country",
            name: c,
          })),
        }
      : {}),
    audience: {
      "@type": "BusinessAudience",
      name:
        input.inLanguage === "en"
          ? "Persian-speaking rental business owners"
          : "صاحبان کسب‌وکارهای اجاره تجهیزات",
    },
    ...(input.offerDescription
      ? {
          offers: {
            "@type": "Offer",
            description: input.offerDescription,
            url: input.url,
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
  };
}
