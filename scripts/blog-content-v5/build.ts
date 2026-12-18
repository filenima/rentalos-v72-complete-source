// ============================================================
// scripts/blog-content-v5/build.ts — آهنگرِ مقاله‌ها (composer)
// ============================================================
// از TopicSpec (دادهٔ یکتای هر تاپیک) + ۳۴ قالب بخش، یک مقالهٔ کامل
// ۳۰۰۰+ کلمه‌ای می‌سازد:
//   مقدمهٔ ۲۰۰+ کلمه‌ای → ۹-۱۱ بخش H2 (قالب‌های متفاوت) →
//   سوالات متداول (۶+) → مطالب مرتبط (لینک داخلی) → نتیجه‌گیری + CTA
// تضمین طول: اگر متن زیر ۳۰۰۰ کلمه شد، بخش‌های اضافی از قالب‌های
// استفاده‌نشده (به‌ترتیب قطعیِ هش اسلاگ) الصاق می‌شود — بدون placeholder.
// ------------------------------------------------------------
import type { TopicSpec, BuiltArticle } from "./types";
import { TEMPLATES, TEMPLATE_IDS, hashSlug } from "./templates";

function pick<T>(slug: string, salt: string, arr: readonly T[]): T {
  const h = hashSlug(slug + "::" + salt);
  return arr[h % arr.length];
}

function countWords(html: string): number {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
}

// ---------------- مقدمه (۲۰۰+ کلمه) ----------------
function buildIntro(t: TopicSpec): string {
  const s1 = t.stats[hashSlug(t.slug + "::intro1") % t.stats.length];
  const s2 = t.stats[hashSlug(t.slug + "::intro2") % t.stats.length];
  const p1 = t.personas[hashSlug(t.slug + "::introp") % t.personas.length];
  const v = pick(t.slug, "intro", [
    `${t.hero.scene} ${t.hero.hook}`,
    `${t.hero.scene} اگر این صحنه برایتان آشناست، تنها نیستید؛ ${t.hero.hook}`,
    `بیایید از یک صحنهٔ واقعی شروع کنیم. ${t.hero.scene} ${t.hero.hook}`,
    `${t.hero.hook} ${t.hero.scene}`,
  ] as const);

  const bridge = pick(t.slug, "intro:bridge", [
    `این مقاله دقیقاً برای همین لحظه نوشته شده است. ${t.hero.promise}؛ نه با شعار، که با عدد، جدول، چک‌لیست و تجربهٔ مدیرانی که این مسیر را رفته‌اند. در پایان، شما یک نقشهٔ عملی در دست دارید که فردا صبح قابل اجراست.`,
    `ما در این راهنمای جامع، همهٔ ابعاد موضوع را باز کرده‌ایم: از تخمین هزینه و انتخاب گزینه تا قرارداد، ودیعه، تعمیرات و ابزارهای مدیریتی. ${t.hero.promise} — همراه با مثال‌های عددی تومانی که می‌توانید همین امروز روی کسب‌وکار خودتان پیاده کنید.`,
    `ادامهٔ این مقاله، مسیر را قدم‌به‌قدم روشن می‌کند: ابتدا بازار و اعداد، بعد فرایند اجرایی، سپس نکات حقوقی و مالی، و در پایان ابزارهایی که کار را خودکار می‌کنند. ${t.hero.promise}؛ بدون حاشیه و بدون وعدهٔ توخالی.`,
  ] as const);

  const statPara = pick(t.slug, "intro:stat", [
    `دو عدد را از همین ابتدا با خودتان ببرید: ${s1.figure} — ${s1.detail} همچنین ${s2.figure}؛ اعدادی که نشان می‌دهند این موضوع حاشیه‌ای نیست و مستقیماً روی سود و جریان نقدی اثر می‌گذارد.`,
    `چند واقعیت بازار: ${s1.detail} و در کنارش، ${s2.detail} این دو یعنی هم فرصت واقعی هست و هم ریسک واقعی؛ و تفاوت این دو، فقط به کیفیت مدیریت بستگی دارد.`,
    `پشت این بحث، اعداد سرسختی قرار دارند: ${s1.figure} و ${s2.figure}. ${s1.detail} ${s2.detail} وقتی این اعداد را کنار تجربهٔ میدانی بگذاریم، تصویر کامل می‌شود.`,
  ] as const);

  const personaPara = pick(t.slug, "intro:persona", [
    `${p1.name}، ${p1.role} از ${p1.city}، یکی از همان مدیرانی است که این مسیر را تجربه کرده است: ${p1.story} نتیجهٔ او: ${p1.result} تجربهٔ او و ده‌ها مدیر دیگر، ستون فقرات این راهنماست.`,
    `به تجربهٔ ${p1.name} (${p1.role}، ${p1.city}) نگاه کنید: ${p1.story} و امروز ${p1.result} داستان‌های مشابهی را در سراسر ایران دیده‌ایم و در همین مقاله جمع کرده‌ایم.`,
    `${p1.name} که ${p1.role} است و در ${p1.city} کار می‌کند، مسیر ساده‌ای نداشت: ${p1.story} اما خروجی کارش قابل تکرار است: ${p1.result} در ادامه نشان می‌دهیم این نتیجه استثنا نیست؛ محصول نظم است.`,
  ] as const);

  const closing = pick(t.slug, "intro:close", [
    `پیشنهاد می‌کنیم مقاله را با یک خودکار یا فایل یادداشت باز کنید؛ جدول‌ها و چک‌لیست‌ها را مستقیم روی کسب‌وکار خودتان تطبیق دهید. همچنین برای دیدن تصویر بزرگ‌تر مدیریت اجاره، <a href="/blog">بلاگ Rental OS</a> مجموعهٔ کاملی از راهنماهای مرتبط دارد.`,
    `اگر فقط پنج دقیقه وقت دارید، سراغ جدول‌ها و بخش «سوالات متداول» بروید؛ اما اگر این موضوع برای کسب‌وکارتان حیاتی است، کل مقاله — به‌ویژه بخش فرایند گام‌به‌گام — ارزش مطالعهٔ کامل را دارد. برای راهنماهای مکمل، <a href="/blog">بلاگ Rental OS</a> را ببینید.`,
    `این راهنما بخشی از مجموعهٔ محتوای تخصصی مدیریت اجاره است؛ برای موضوع‌های مرتبط — از قرارداد و ودیعه تا قیمت‌گذاری و تعمیرات — <a href="/blog">بلاگ Rental OS</a> مرجع کامل شماست.`,
  ] as const);

  return `<p>${v} ${bridge}</p>\n<p>${statPara}</p>\n<p>${personaPara}</p>\n<p>${closing}</p>`;
}

// ---------------- سوالات متداول ----------------
function buildFaq(t: TopicSpec): string {
  const lead = pick(t.slug, "faq:lead", [
    "پرسش‌هایی که مدیران شرکت‌های اجاره‌ای در جلسات و تماس‌هایشان بیش از همه مطرح می‌کنند، این‌هاست؛ پاسخ‌ها کوتاه و قابل استنادند.",
    "این بخش را با سؤالات واقعی پر کرده‌ایم — همان‌هایی که در تماس‌های اولیه، جلسات تسویه و بحث‌های فنی تکرار می‌شوند.",
    "اگر سؤال شما در این فهرست نیست، احتمالاً پاسخش در بدنهٔ مقاله آمده؛ اما شش پرسش زیر، پرتکرارترین‌ها هستند.",
  ] as const);
  const items = t.faqs
    .slice(0, Math.min(6, t.faqs.length))
    .map((f) => `<h3>${f.q}</h3>\n<p>${f.a}</p>`)
    .join("\n");
  return `<h2>سوالات متداول</h2>\n<p>${lead}</p>\n${items}`;
}

// ---------------- مطالب مرتبط (لینک داخلی) ----------------
const SLUG_TITLES: Record<string, string> = {
  "multi-branch-rental-management": "مدیریت چند شعبهٔ شرکت اجاره‌ای",
  "rental-business-iran-market": "بازار کسب‌وکار اجاره در ایران",
  "rental-equipment-maintenance-schedule": "برنامهٔ نگهداری تجهیزات اجاره‌ای",
  "rental-deposit-damage-management": "مدیریت ودیعه و خسارت",
  "equipment-roi-capital-efficiency": "بهره‌وری سرمایه و ROI تجهیزات",
  "rental-contract-digital-signature": "امضای دیجیتال قرارداد اجاره",
  "equipment-rental-calendar-reservations": "تقویم رزرو تجهیزات",
  "rental-equipment-management-guide": "راهنمای مدیریت تجهیزات اجاره‌ای",
  "generator-rental-guide-iran": "راهنمای اجارهٔ ژنراتور در ایران",
  "scaffolding-rental-guide": "راهنمای اجاره داربست",
  "manlift-forklift-rental-guide": "راهنمای اجاره بالابر و لیفتراک",
  "air-compressor-rental-guide": "راهنمای اجاره کمپرسور باد",
  "camera-lens-rental-guide": "راهنمای اجاره دوربین و لنز",
  "wedding-event-equipment-rental": "تجهیزات مجالس و عروسی",
  "film-lighting-rental-guide": "اجاره نورپردازی فیلم‌برداری",
  "tent-canex-rental-guide": "اجاره چادر و کانکس",
  "exhibition-decor-rental-guide": "دکوراسیون نمایشگاهی",
  "stage-sound-rental-guide": "صدا و صحنه",
  "rental-pricing-strategy-guide": "استراتژی قیمت‌گذاری اجاره",
  "rental-contract-clauses-guide": "بندهای قرارداد اجاره",
  "deposit-guarantee-management": "مدیریت ضمانت و ودیعه",
  "late-return-penalty-guide": "جریمهٔ تأخیر بازگشت",
  "rental-crm-guide": "CRM شرکت اجاره‌ای",
  "equipment-warehouse-management": "مدیریت انبار تجهیزات",
  "qr-code-equipment-tracking": "ردیابی QR تجهیزات",
  "rental-calendar-overbooking": "جلوگیری از تداخل رزرو",
  "preventive-maintenance-rental": "نگهداری پیشگیرانه",
  "rental-accounting-guide": "حسابداری کسب‌وکار اجاره",
  "buy-vs-rent-equipment": "خرید یا اجارهٔ تجهیزات",
  "start-rental-business-iran": "شروع کسب‌وکار اجاره در ایران",
  "seasonal-demand-rental": "تقاضای فصلی اجاره",
  "rental-management-reports": "گزارش‌های مدیریتی اجاره",
  "rental-management-mistakes": "اشتباهات مدیریت اجاره",
  "construction-machinery-rental-iran": "ماشین‌آلات ساختمانی",
  "medical-equipment-rental-guide": "تجهیزات پزشکی",
  "crane-truck-rental-guide": "کمپرس و کامیون‌های یدک‌کش",
  "excavator-rental-guide-iran": "بیل مکانیکی",
  "concrete-pump-mixer-rental": "پمپ و میکسر بتن",
  "welding-plasma-rental-guide": "جوش و پلاسما",
  "surveying-equipment-rental": "تجهیزات نقشه‌برداری",
  "cctv-camera-rental-guide": "دوربین مداربسته",
  "led-screen-rental-guide": "صفحه LED",
  "conference-equipment-rental": "تجهیزات همایش",
  "simultaneous-interpretation-rental": "ترجمهٔ همزمان",
  "streaming-equipment-rental": "استریم و پخش زنده",
  "walkie-talkie-rental-guide": "بی‌سیم",
  "drone-rental-professional-guide": "پهپاد حرفه‌ای",
  "corporate-laptop-rental": "لپ‌تاپ سازمانی",
  "server-network-rental-guide": "سرور و شبکه",
  "printer-copier-rental-guide": "پرینتر و کپی",
  "office-furniture-rental-guide": "مبلمان اداری",
  "event-chairs-tables-rental": "صندلی و میز رویداد",
  "espresso-machine-rental": "اسپرسوساز",
  "catering-equipment-rental": "تجهیزات کترینگ",
  "home-medical-care-equipment": "مراقبت خانگی",
  "ac-heater-rental-guide": "کولر و بخاری",
  "portable-toilet-shower-rental": "سرویس سیار",
  "agricultural-machinery-rental": "ماشین‌آلات کشاورزی",
  "laboratory-equipment-rental": "تجهیزات آزمایشگاهی",
  "rental-software-selection-guide": "انتخاب نرم‌افزار اجاره",
  "rental-kpi-guide": "شاخص‌های KPI اجاره",
  "vehicle-rental-management": "مدیریت خودرو",
  "hospital-clinic-equipment-rental": "بیمارستان و کلینیک",
  "school-university-equipment-rental": "مدارس و دانشگاه‌ها",
  "corporate-retreat-equipment-rental": "رویدادهای سازمانی",
  "car-rental-fleet-management": "ناوگان خودرویی",
  "festival-stage-production-rental": "جشنواره و کنسرت",
  "sports-event-equipment-rental": "رویدادهای ورزشی",
  "rental-kpi-metrics-guide": "معیارهای KPI",
  "political-campaign-equipment-rental": "کمپین‌های تبلیغاتی",
  "film-production-complete-rental": "تولید فیلم",
  "summer-cooling-solutions-rental": "سرمایش تابستانی",
  "winter-heating-solutions-rental": "گرمایش زمستانی",
  "kerman-mining-rental-guide": "بازار کرمان",
  "yazd-mining-rental-guide": "بازار یزد",
  "qom-ceremony-rental-guide": "مراسم قم",
  "mobile-toilet-shower-rental": "سرویس سیار",
  "ahvaz-industrial-rental-guide": "بازار اهواز",
  "karaj-construction-rental-guide": "ساختمانی کرج",
  "cooling-heating-equipment-rental": "سرمایش و گرمایش",
  "tabriz-conference-rental-guide": "همایش تبریز",
  "shiraz-wedding-rental-guide": "عروسی شیراز",
  "isfahan-industrial-rental-guide": "صنعتی اصفهان",
  "mashhad-event-rental-guide": "رویداد مشهد",
  "tehran-construction-rental-guide": "ساختمانی تهران",
  "warehouse-staff-training-rental": "آموزش انباردار",
  "coffee-machine-espresso-rental": "قهوه و اسپرسو",
  "customer-portal-rental-business": "پورتال مشتری",
  "rental-business-scaling-guide": "مقیاس‌پذیری اجاره",
  "event-furniture-rental-guide": "مبلمان رویداد",
  "last-minute-booking-management": "رزرو لحظهٔ آخر",
  "equipment-photography-listings": "عکاسی آگهی تجهیزات",
  "delivery-logistics-rental-guide": "لجستیک تحویل",
  "photocopier-printer-rental": "پرینتر اداری",
  "rental-tax-deductions-guide": "کاهش‌دهنده‌های مالیاتی",
  "moadian-invoicing-rental": "مودیان و صورتحساب",
  "server-network-equipment-rental": "سرور و تجهیزات شبکه",
  "quotation-automation-rental": "پیش‌فاکتور خودکار",
  "damage-settlement-workflow": "گردش‌کار تسویهٔ خسارت",
  "laptop-computer-rental-guide": "لپ‌تاپ و کامپیوتر",
  "fleet-utilization-optimization": "بهینه‌سازی بهره‌وری ناوگان",
  "equipment-lifecycle-management": "چرخهٔ حیات تجهیزات",
  "drone-rental-guide-iran": "پهپاد در ایران",
  "customer-credit-check-rental": "بررسی اعتبار مشتری",
  "rental-insurance-guide": "بیمهٔ اجاره",
  "live-streaming-equipment-rental": "پخش زنده",
  "photobooth-rental-guide": "فتوبوث",
  "vr-event-technology-rental": "واقعیت مجازی",
  "simultaneous-translation-rental": "ترجمهٔ همزمان",
  "podcast-studio-rental-guide": "استودیوی پادکست",
  "conference-av-equipment-rental": "صدا و تصویر همایش",
  "safety-fire-equipment-rental": "ایمنی و آتش‌نشانی",
  "portable-office-canex-rental": "دفتر سیار کانکس",
  "cold-storage-container-rental": "کانکس سرد",
  "industrial-cleaning-equipment-rental": "تجهیزات نظافت صنعتی",
  "security-camera-rental-guide": "دوربین امنیتی",
  "power-tools-rental-guide": "ابزار برقی",
  "hvac-chiller-rental-guide": "چیلر و HVAC",
  "surveying-equipment-rental-guide": "نقشه‌برداری",
  "power-distribution-rental-guide": "توزیع برق",
  "truss-system-rental-guide": "تراس و سازه",
  "welding-machine-rental-guide": "دستگاه جوش",
  "stage-lighting-rental-guide": "نورپردازی صحنه",
  "gimbal-stabilizer-rental-guide": "گیمبال و استبیلایزر",
  "rental-marketing-strategies": "استراتژی بازاریابی اجاره",
  "rental-fraud-prevention-guide": "جلوگیری از تقلب",
  "excel-vs-rental-software": "اکسل یا نرم‌افزار اجاره",
};

function buildRelated(t: TopicSpec): string {
  const links = t.relatedSlugs
    .filter((s) => SLUG_TITLES[s])
    .map((s) => `<li><a href="/blog/${s}">${SLUG_TITLES[s]}</a></li>`)
    .join("\n");
  const extra = pick(t.slug, "rel:extra", [
    "برای دیدن همهٔ راهنماها، فهرست کامل <a href=\"/blog\">مقالات مدیریت اجاره Rental OS</a> را مرور کنید.",
    "مجموعهٔ کامل این راهنماها در <a href=\"/blog\">بلاگ Rental OS</a> به‌روزرسانی می‌شود.",
  ] as const);
  return `<h2>مطالب مرتبط</h2>\n<p>اگر این مقاله برایتان مفید بود، این راهنماها هم در همین راستا نوشته شده‌اند:</p>\n<ul>\n${links}\n</ul>\n<p>${extra}</p>`;
}

// ---------------- نتیجه‌گیری + CTA ----------------
function buildConclusion(t: TopicSpec): string {
  const v = pick(t.slug, "concl", [
    `جمع‌بندی یک‌خطی این راهنما: در ${t.focusKeyword}، برندهٔ بازار کسی است که زودتر از بقیه از «حدس» به «فرایند» و از «فرایند» به «داده» مهاجرت کند. شما الان نقشه را دارید؛ قدم بعدی اجراست.`,
    `اگر فقط سه چیز از این مقاله با خودتان ببرید، همین سه چیز باشد: اعداد را قبل از تصمیم ببینید، همه‌چیز را مکتوب کنید و ابزاری انتخاب کنید که با رشدتان مقیاس می‌یابد. بقیهٔ مسیر، تکرار همین سه عادت است.`,
    `این راهنما نشان داد که ${t.focusKeyword} نه یک موضوع لوکس، که ستون فقرات سودآوری پایدار در کسب‌وکار اجاره است. از چک‌لیست‌ها شروع کنید؛ تغییرات کوچک و پیوسته، نتیجهٔ بزرگ می‌سازند.`,
  ] as const);
  const cta = pick(t.slug, "concl:cta", [
    `گام عملی بعدی ساده است: <a href="/pricing">همین امروز نسخهٔ آزمایشی ۷ روزهٔ Rental OS را رایگان شروع کنید</a> — بدون نیاز به کارت بانکی — و تقویم، قرارداد و ودیعهٔ شرکت خودتان را همان هفته سامان دهید. اگر هنوز در مرحلهٔ ارزیابی هستید، <a href="/features">فهرست کامل امکانات</a> و <a href="/roi-calculator">ماشین‌حساب بازگشت سرمایه</a> تصویر دقیق‌تری به شما می‌دهند.`,
    `برای این‌که این راهنما از روی کاغذ به زمین بیاید، ابزار درست لازم است: <a href="/pricing">Rental OS را ۷ روز رایگان تست کنید</a> (بدون کارت بانکی)، فهرست تجهیزات و مشتریان‌تان را از اکسل منتقل کنید و همین هفته اول گزارش بهره‌وری ناوگان‌تان را ببینید. <a href="/features">امکانات</a> و <a href="/roi-calculator">محاسبه‌گر ROI</a> را هم مرور کنید.`,
    `نظم، خودش یک مزیت رقابتی است و با ابزار درست، ارزان هم تمام می‌شود: <a href="/pricing">تست ۷ روزهٔ رایگان Rental OS</a> را شروع کنید، داده‌های فعلی‌تان را وارد کنید و ببینید کدام نشت‌های این مقاله در شرکت شما فعال است. مسیر کم‌هزینهٔ ارزیابی: <a href="/features">مرور امکانات</a> + <a href="/roi-calculator">محاسبهٔ بازگشت سرمایه</a>.`,
  ] as const);
  return `<h2>نتیجه‌گیری؛ از خواندن تا اجرا</h2>\n<p>${v}</p>\n<p>${cta}</p>`;
}

// ---------------- آهنگر اصلی ----------------
export function buildArticle(t: TopicSpec): BuiltArticle {
  // بخش‌های برنامه‌ریزی‌شده
  const usedIds = new Set<string>();
  const sections: string[] = [];
  for (const ref of t.sectionPlan) {
    const fn = TEMPLATES[ref.tmpl];
    if (!fn || usedIds.has(ref.tmpl)) continue;
    usedIds.add(ref.tmpl);
    sections.push(fn({ t, ref }));
  }

  // تضمین حداقل ۲ جدول: اگر هیچ قالب جدول‌داری انتخاب نشده بود (نباید
  // رخ دهد چون sectionPlanها کنترل‌شده‌اند)، دو قالب جدول‌دار اضافه می‌شود.
  const tableBearer = ["market", "selection", "sizing", "pricing", "kpi", "risk", "roi", "inaction"];
  if (tableBearer.filter((id) => usedIds.has(id)).length < 2) {
    for (const id of tableBearer) {
      if (usedIds.has(id)) continue;
      usedIds.add(id);
      sections.push(
        TEMPLATES[id]({ t, ref: { tmpl: id, h2: fallbackH2(id, t) } })
      );
      if (tableBearer.filter((x) => usedIds.has(x)).length >= 2) break;
    }
  }

  const intro = buildIntro(t);
  const faq = buildFaq(t);
  const related = buildRelated(t);
  const conclusion = buildConclusion(t);

  let html = `${intro}\n\n${sections.join("\n\n")}\n\n${faq}\n\n${related}\n\n${conclusion}`;

  // تضمین طول ۳۰۰۰+: الصاق بخش‌های اضافی از قالب‌های استفاده‌نشده
  let words = countWords(html);
  if (words < 3050) {
    const order = [...TEMPLATE_IDS].sort(
      (a, b) => (hashSlug(t.slug + a) % 97) - (hashSlug(t.slug + b) % 97)
    );
    for (const id of order) {
      if (words >= 3050) break;
      if (usedIds.has(id)) continue;
      const fn = TEMPLATES[id];
      if (!fn) continue;
      // بخش‌های اضافی پیش از FAQ درج می‌شوند تا ساختار سئو حفظ شود
      const faqIdx = html.search(/<h2[^>]*>سوالات متداول<\/h2>/);
      const block = fn({ t, ref: { tmpl: id, h2: fallbackH2(id, t) } });
      html =
        faqIdx > -1
          ? html.slice(0, faqIdx) + block + "\n\n" + html.slice(faqIdx)
          : html + "\n\n" + block;
      usedIds.add(id);
      words = countWords(html);
    }
  }

  words = countWords(html);
  const readingTime = Math.max(12, Math.min(20, Math.round(words / 190)));

  return {
    slug: t.slug,
    title: t.title,
    excerpt: t.excerpt,
    html,
    category: t.category,
    tags: [...t.tags],
    coverImage: t.coverImage,
    metaTitle: t.metaTitle,
    metaDescription: t.metaDescription,
    focusKeyword: t.focusKeyword,
    readingTime,
    draft: Boolean(t.draft),
    words,
  };
}

/** عنوان پشتیبان برای قالب‌های اضافی — قطعی بر اساس اسلاگ */
function fallbackH2(tmplId: string, t: TopicSpec): string {
  const map: Record<string, string[]> = {
    whyNow: [`چرا ${t.focusKeyword} همین امروز مهم است`, `چرا الان زمان اقدام است`],
    market: [`تصویر بزرگ بازار و ${t.focusKeyword}`, `چشم‌انداز بازار اجاره`],
    personas: [`سه داستان واقعی از خط مقدم`, `مدیرانی که این مسیر را رفتند`],
    pain: [`کالبدشکافی دردهای پنهان`, `پنج دردی که سود را می‌بلعد`],
    inaction: [`هزینهٔ واقعی بی‌عملی`, `اگر هیچ‌چیز تغییر نکند چه می‌شود؟`],
    selection: [`راهنمای انتخاب هوشمندانه`, `چگونه گزینهٔ درست را انتخاب کنیم`],
    sizing: [`محاسبه و مشخصات فنی`, `از محاسبه تا سفارش`],
    steps: [`فرایند گام‌به‌گام اجرا`, `مسیر عملیاتی به زبان ساده`],
    checklist: [`چک‌لیست عملیاتی`, `فهرست اجرایی همین هفته`],
    pricing: [`کالبدشکافی قیمت و هزینه‌ها`, `اجزای تشکیل‌دهندهٔ قیمت`],
    roi: [`محاسبهٔ بازگشت سرمایه`, `ROI: عددی که تصمیم را می‌سازد`],
    kpi: [`داشبورد شاخص‌های کلیدی`, `آنچه باید هر هفته بسنجید`],
    mistakes: [`اشتباهات رایج و راه‌حل‌ها`, `خطاهایی که تکرار می‌شوند`],
    risk: [`مدیریت ریسک به روش حرفه‌ای`, `ریسک‌ها و پاسخ‌های آماده`],
    legal: [`نکات حقوقی که پول ندادن آموزنده است`, `بُعد حقوقی ماجرا`],
    deposit: [`گردش‌کار ودیعه و خسارت`, `ودیعه؛ از دریافت تا تسویه`],
    insurance: [`بیمه و پوشش ریسک`, `نقش بیمه در سلامت مالی`],
    maintenance: [`تعمیرات و نگهداری پیشگیرانه`, `برنامهٔ نگهداری ناوگان`],
    logistics: [`لجستیک، تحویل و بازگشت`, `استاندارد تحویل حرفه‌ای`],
    warehouse: [`انبارداری و آماده‌سازی`, `نظم انبار، سرعت پاسخ`],
    tracking: [`شناسه‌گذاری و ردیابی`, `ردیابی؛ حافظهٔ تجهیز`],
    calendar: [`تقویم رزرو و تقاضا`, `مدیریت تقویم اجاره`],
    branch: [`مدیریت چند شعبه`, `رشد بدون از دست دادن کنترل`],
    software: [`نقش نرم‌افزار در این مسیر`, `وقتی ابزار، فرایند را حفظ می‌کند`],
    excelVs: [`اکسل یا نرم‌افزار؟`, `مقایسهٔ صادقانهٔ ابزارها`],
    roadmap: [`نقشهٔ راه دیجیتال‌سازی`, `پنج فاز تا نظم پایدار`],
    team: [`تیم، نقش‌ها و آموزش`, `افرادی که فرایند را زنده نگه می‌دارند`],
    cx: [`تجربهٔ مشتری اجاره‌ای`, `سه لحظهٔ تعیین‌کننده`],
    marketing: [`بازاریابی و رشد پایدار`, `جذب مشتری در مسیر جستجو`],
    seasonal: [`برنامه‌ریزی فصلی`, `ریتم تقاضا و اقدام‌های فصلی`],
    city: [`ریتم بازار شهرهای ایران`, `نگاه محلی به تقاضا`],
    glossary: [`واژنامهٔ تخصصی`, `زبان مشترک صنعت اجاره`],
    quotes: [`گفت‌وگو با مدیران اجاره‌ای`, `جمله‌هایی که تجربه فشرده‌اند`],
    future: [`روندها و آیندهٔ بازار`, `آنچه در راه است`],
  };
  const opts = map[tmplId] || ["نکته‌های تکمیلی"];
  return opts[hashSlug(t.slug + tmplId) % opts.length];
}
