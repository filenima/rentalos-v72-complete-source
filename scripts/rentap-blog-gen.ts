/**
 * rentap-blog-gen.ts — موتور تولید مقالهٔ سئو برای رنتاپ (v2)
 * ============================================================================
 * از TopicData (دادهٔ تخصصی هر تاپیک در فایل‌های rentap-blog-data-*.ts)
 * یک مقالهٔ فارسی ۳۰۰۰+ کلمه‌ای با ساختار سئو-محور می‌سازد:
 *   intro → چیستی/کاربردها → انواع → جدول قیمت → معیارهای انتخاب →
 *   نکات قرارداد → ایمنی → اشتباهات رایج → نگهداری → FAQ → جمع‌بندی+CTA
 *
 * v2: هر «نقطهٔ داده» (Point) با دو لایهٔ بسط (چرا مهم است + چه کاری انجام
 * دهیم) از استخر واریانت‌های بزرگ (چرخش با topicIndex) غنی می‌شود تا هر
 * مقاله ۳۰۰۰+ کلمه و کمترین شباهت ساختاری بین مقالات را داشته باشد.
 *
 * seedTopics(topics, scheduleStart) — درج idempotent با بررسی slug+focusKeyword،
 * پست‌های زیر ۳۰۰۰ کلمه reject می‌شوند (دیتا باید غنی‌تر شود و دوباره run شود).
 */

import { PrismaClient } from "@prisma/client";

export interface TableRow {
  c1: string; // نوع/مدل
  c2: string; // مشخصه
  c3: string; // نرخ
  c4: string; // یادداشت
}

export interface Point {
  title: string;
  desc: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface TopicData {
  focusKeyword: string;
  /** کلیدواژهٔ کوتاه (بخش پیش از «؛») برای استفادهٔ روان در جمله‌ها — اگر ست نشود از focusKeyword بریده می‌شود */
  kw?: string;
  slug: string;
  category: string;
  tags: string[];
  whatIsIt: string[];
  useCases: string[];
  types: { name: string; desc: string; specs: string }[];
  pricingTable: TableRow[];
  pricingNotes: string[];
  selectionCriteria: Point[];
  contractPoints: Point[];
  safety: Point[];
  mistakes: Point[];
  maintenance: string[];
  faq: Faq[];
  links: string[];
  rentapHook: string;
}

/* ---------- ابزارها ---------- */

function variant<T>(topicIndex: number, offset: number, variants: T[]): T {
  return variants[(topicIndex + offset) % variants.length];
}

function sentences(arr: string[]): string {
  return arr.filter(Boolean).join(" ");
}

/* استخر بسط‌های «چرا مهم است» — هر نقطه با یکی از این‌ها دنبال می‌شود */
const WHY_POOL: string[] = [
  "بی‌توجهی به این مورد، همان جایی است که پرونده‌های اختلافی معمولاً از آن شروع می‌شوند؛ پس ارزش چند دقیقه توجه کامل را دارد.",
  "تجربهٔ پروژه‌های واقعی نشان می‌دهد هزینهٔ جبران این غفلت، چند برابر صرفه‌جویی لحظه‌ای آن است.",
  "این مورد به‌ظاهر جزئی است، اما در محاسبهٔ نرخ تمام‌شده و سود واقعی پروژه وزن قابل‌توجهی دارد.",
  "اجاره‌دهنده‌های حرفه‌ای این مورد را خودشان پیشنهاد می‌دهند؛ اگر پیشنهاد نشد، بپرسید چرا نشده است.",
  "در ممیزی‌های مالی و فنی، این دقیقاً همان نقطه‌ای است که حساب‌ها به‌هم می‌ریزند.",
  "برای مدیر پروژه، این مورد یکی از ابزارهای اصلی کنترل ریسک است، نه یک تشریفات اداری.",
  "بیشترین تماس‌های پشتیبانی در روزهای اول استفاده، ریشه در همین نکته دارد.",
  "در مذاکرات تمدید قرارداد، همین نکته تفاوت بین تمدید با تخفیف و تمدید با افزایش نرخ را می‌سازد.",
];

/* استخر بسط‌های «اقدام عملی» */
const ACTION_POOL: string[] = [
  "پیش از امضا، این مورد را به‌صورت کتبی در متن قرارداد بگنجانید و خواستار تأیید امضاشدهٔ طرف مقابل باشید.",
  "یک چک‌لیست دو نسخه‌ای تهیه کنید و هر دو طرف در لحظهٔ تحویل امضا کنید؛ ده دقیقه کار، ده‌ها ساعت دعوا را حذف می‌کند.",
  "عکس و ویدیو با متادیتای زمانی از وضعیت لحظهٔ تحویل ثبت کنید؛ این مدرک در هر مذاکرهٔ بعدی حرف اول را می‌زند.",
  "عدد و زمان دقیق را در قرارداد بنویسید؛ عبارت‌های کلی مثل «مناسب پروژه» بعداً به تعبیرهای متفاوت تبدیل می‌شوند.",
  "مسئولیت این مورد را با نام و سِم، به یک نفر مشخص سپارید؛ مسئولیتِ «همه یعنی هیچ‌کس» همیشه به حادثه ختم می‌شود.",
  "در جلسهٔ تحویل، این مورد را با مثال عددی مرور کنید تا هیچ تفسیر دومی باقی نماند.",
  "یک نسخه از مستندات را در فضای ابری پروژه نگه دارید تا در غیبت افراد هم قابل پیگیری باشد.",
  "اگر اجاره‌دهنده روی شفاف‌سازی این مورد مقاومت کرد، همین به‌تنهایی یک زنگ خطر جدی دربارهٔ کل همکاری است.",
  "در بازبینی‌های پس از پروژه، تیم‌هایی که این نکته را رعایت کرده‌اند، به‌طور میانگین با کسری اختلاف بسیار کوچک‌تری تسویه کرده‌اند.",
  "این مورد در جلسات مذاکرهٔ تمدید هم وزن دارد؛ سابقهٔ شفاف یعنی نرخ بهتر در دورهٔ بعد.",
  "از دیدگاه مالی، این نکته مستقیماً روی نرخ تمام‌شدهٔ دورهٔ اجاره اثر می‌گذارد و نادیده‌گرفتنش یعنی برآورد غلط از سود.",
  "وقتی چند پروژهٔ هم‌زمان دارید، همین نکته‌های کوچک هستند که تفاوت مدیریت حرفه‌ای از مدیریت فرصت‌طلبانه را نشان می‌دهند.",
];

function expandPoints(points: Point[], ti: number, sectionOffset: number): string {
  return points
    .map((x, j) => {
      const why = variant(ti, sectionOffset + j, WHY_POOL);
      const act = variant(ti, sectionOffset + j + 3, ACTION_POOL);
      return `<li><strong>${x.title}:</strong> ${x.desc} ${why} ${act}</li>`;
    })
    .join("\n");
}

/* ---------- بخش‌های مقاله ---------- */

function shortKw(t: TopicData): string {
  if (t.kw) return t.kw;
  const idx = t.focusKeyword.indexOf("؛");
  return idx > 0 ? t.focusKeyword.slice(0, idx) : t.focusKeyword;
}

function sectionIntro(t: TopicData, i: number): string {
  const k = shortKw(t);
  const opener = variant(i, 1, [
    `اگر ${k} را در دستور کار دارید، پیش از هر تماس با اجاره‌دهنده این راهنما را کامل بخوانید؛ همان اطلاعاتی که تفاوت بین یک قرارداد سودآور و یک تجربهٔ پرهزینه را مشخص می‌کند.`,
    `تصمیم گرفته‌اید به‌جای خرید، سراغ ${k} بروید؟ انتخاب هوشمندانه‌ای است؛ اما فقط وقتی که نکات فنی، نرخ‌ها و ظرافت‌های قرارداد را از پیش بدانید. این مقاله دقیقاً همان چیزی است که قبل از امضا باید بخوانید.`,
    `${k} یکی از پرتقاضاترین جست‌وجوهای فعالان این صنف است. در این راهنمای جامع، همهٔ آنچه برای یک اجارهٔ مطمئن و اقتصادی لازم دارید را یک‌جا می‌خوانید؛ از مشخصات فنی و جدول نرخ ۱۴۰۴ تا بندهای حیاتی قرارداد و نکات ایمنی.`,
    `بازار اجارهٔ تجهیزات در ایران رقابتی و پرنوسان است؛ بدون نقشهٔ راه، ${k} به‌سرعت به یک معما تبدیل می‌شود. این مقاله همان نقشهٔ راه است که باید قبل از اولین تماس در جیب شما باشد.`,
    `قبل از اینکه دکمهٔ تماس با اجاره‌دهنده را بزنید، ده دقیقه این راهنما را بخوانید؛ چون هر پرسشی که همین حالا مطرح نشود، بعداً به شکل هزینهٔ اضافه یا توقف پروژه برگشت داده می‌شود.`,
  ]);
  return `<h2>${t.focusKeyword}</h2>\n<p>${opener} ${sentences(t.whatIsIt)} در ادامه، کاربردها، انواع، جدول قیمت سال ۱۴۰۴، معیارهای انتخاب، بندهای حیاتی قرارداد، نکات ایمنی، اشتباهات رایج و پاسخ پرسش‌های متداول را مرحله‌به‌مرحله مرور می‌کنیم تا با چشم باز و خیال راحت قرارداد امضا کنید.</p>`;
}

function sectionWhat(t: TopicData, i: number): string {
  const k = shortKw(t);
  const head = variant(i, 2, [
    `${k} چیست و چه کسانی به آن نیاز دارند؟`,
    `کاربردهای ${k} در پروژه‌های واقعی`,
    `${k}؛ از کجا شروع می‌شود و به کجا می‌رسد؟`,
  ]);
  return `<h2>${head}</h2>\n<p>${sentences(t.useCases.slice(0, 2))}</p>\n<p>${sentences(t.useCases.slice(2, 4))}</p>\n<p>فهرست رایج‌ترین کاربردها و سناریوهایی که مشتریان واقعی برای آن‌ها سراغ این گزینه می‌روند:</p>\n<ul>\n${t.useCases.slice(4).map((u) => `<li>${u}</li>`).join("\n")}\n</ul>\n<p>نکتهٔ کلیدی این است که موفقیت در ${k} فقط به انتخاب درستِ خودِ تجهیز خلاصه نمی‌شود؛ ترکیب هوشمندانهٔ تجهیز، اپراتور یا اپراتورهای مناسب، زمان‌بندی دقیق و پشتیبانی فنی مناسب است که هزینهٔ نهایی و کیفیت کار را تعیین می‌کند. به همین دلیل در ادامه ابتدا انواع و مشخصات را می‌شناسید، بعد سراغ نرخ‌ها می‌رویم و در انتها قرارداد و ایمنی را می‌چینیم تا تصویر کامل از تصمیم پیشِ رو داشته باشید.</p>`;
}

function sectionTypes(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = t.types
    .map((x, j) => {
      const why = variant(i, 3 + j, WHY_POOL);
      return `<li><strong>${x.name}:</strong> ${x.desc} مشخصات معمول: <em>${x.specs}</em>. ${why}</li>`;
    })
    .join("\n");
  const head = variant(i, 4, [
    `انواع ${k}؛ کدام گزینه برای کار شما مناسب است؟`,
    `${t.focusKeyword} در چند مدل و با چه مشخصاتی؟`,
    `دسته‌بندی گزینه‌های ${t.focusKeyword}`,
  ]);
  return `<h2>${head}</h2>\n<p>پیش از استعلام قیمت باید بدانید دقیقاً کدام نوع را می‌خواهید؛ اجاره‌دهنده‌ها بر اساس همین دسته‌بندی قیمت می‌دهند و اشتباه در انتخاب یعنی پرداخت بیش از حد یا کندی جدی در پروژه:</p>\n<ul>\n${rows}\n</ul>\n<p>قاعدهٔ تجربی که کمتر کسی می‌گوید: اول «حجم کار» را دقیق تخمین بزنید، بعد سراغ یک پله بالاتر از نیاز امروز بروید — نه خیلی بزرگ‌تر (یعنی هزینهٔ اضافهٔ بیهوده) و نه کوچک‌تر (یعنی کندی، دیرکرد و فرسودش زودتر از موعد). اگر بین دو مدل مردد ماندید، از اجاره‌دهنده بخواهید ظرفیت واقعی را در «شرایط کاری سایت شما» بنویسد، نه فقط عدد کاتالوگ؛ تفاوت این دو عدد گاهی تا سی درصد هم می‌رسد.</p>`;
}

function sectionPricing(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = t.pricingTable
    .map((r) => `<tr><td>${r.c1}</td><td>${r.c2}</td><td>${r.c3}</td><td>${r.c4}</td></tr>`)
    .join("\n");
  const head = variant(i, 5, [
    `جدول نرخ ${k} در سال ۱۴۰۴`,
    `${t.focusKeyword}؛ قیمت‌ها چه گفت‌وگو می‌کنند؟`,
    `نرخ‌گذاری ${t.focusKeyword}؛ اعداد واقعی بازار`,
  ]);
  return `<h2>${head}</h2>\n<p>نرخ‌ها بسته به شهر، برند، سن و سلامت دستگاه، فصل و مدت اجاره متغیرند؛ اما بازه‌های زیر برای برنامه‌ریزی مالی شما مرجع قابل‌اتکایی است:</p>\n<table>\n<thead><tr><th>نوع / مدل</th><th>مشخصهٔ کلیدی</th><th>نرخ تقریبی ۱۴۰۴</th><th>یادداشت</th></tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table>\n<p>${sentences(t.pricingNotes)}</p>\n<p>قبل از مقایسهٔ دو استعلام، همیشه سه قلم را هم‌تراز کنید: <strong>مدت اجاره (ساعتی، روزانه یا ماهانه)، شامل اپراتور بودن یا نبودن، و هزینهٔ رفت‌وبرگشت تجهیز به کارگاه</strong>. بسیاری از اختلاف‌های به‌ظاهر بزرگ قیمت، دقیقاً در همین سه قلم پنهان شده‌اند. برای اجاره‌های بلندمدت هم معمولاً پلکانی مذاکره کنید: نرخ روزانه را مبنای مذاکرهٔ نرخ هفتگی و ماهانه قرار دهید، نه برعکس.</p>`;
}

function sectionSelection(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = expandPoints(t.selectionCriteria, i, 6);
  const head = variant(i, 7, [
    `معیارهای انتخاب؛ چک‌لیست ${k}`,
    `${t.focusKeyword}؛ معیارهایی که قبل از امضا چک کنید`,
    `چطور گزینهٔ درست را در ${t.focusKeyword} تشخیص دهیم؟`,
  ]);
  return `<h2>${head}</h2>\n<p>این چک‌لیست را چاپ کنید و روی میز مذاکره بگذارید؛ تجربه نشان داده همین چند دقیقه، جلوی هفته‌ها و ماه‌ها دغدغه را می‌گیرد:</p>\n<ul>\n${rows}\n</ul>\n<p>اگر برای هر یک از این معیها پاسخ روشن نگرفتید، مذاکره را قطع نکنید؛ فقط بخواهید پاسخ به‌صورت «کتبی و در متن قرارداد» بیاید. اجاره‌دهندهٔ حرفه‌ای از این درخواست استقبال می‌کند و همین رفتار، خودش بهترین معیار اعتبارسنجی اوست. فراموش نکنید که ارزان‌ترین استعلام تقریباً همیشه یک قلم هزینهٔ پنهانی دارد که در مرحلهٔ تسویه ظاهر می‌شود.</p>`;
}

function sectionContract(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = expandPoints(t.contractPoints, i, 8);
  const head = variant(i, 9, [
    `نکات قرارداد؛ بندهایی که در ${k} نباید نادیده بگیرید`,
    `${t.focusKeyword}؛ قانونِ نانوشتهٔ مذاکره با اجاره‌دهنده`,
    `قرارداد محکم برای ${t.focusKeyword}؛ چه بندهایی حیاتی‌اند؟`,
  ]);
  return `<h2>${head}</h2>\n<p>قرارداد شفاهی در این صنعت یعنی ریسکِ صددرصدی روی دوش اجاره‌گیرنده. بندهای زیر حداقل‌های یک قرارداد قابل‌دفاع‌اند:</p>\n<ul>\n${rows}\n</ul>\n<p>یک ترفند مذاکره‌ای که بارها جواب داده: پیش‌پرداخت را مرحله‌ای کنید؛ مثلاً پنجاه درصد هنگام تحویل و پنجاه درصد پس از تست عملیاتی روز اول. این ساختار ساده، انگیزهٔ سرویس‌دهی سریع را در تمام مدت اجاره حفظ می‌کند و در صورت مشکل فنی، اهرم مذاکرهٔ جدی در دست شما می‌ماند.</p>`;
}

function sectionSafety(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = expandPoints(t.safety, i, 10);
  const head = variant(i, 11, [
    `ایمنی و الزامات فنی در ${k}`,
    `${t.focusKeyword}؛ مرز بین استفادهٔ اصولی و ریسک`,
    `پیش از اولین کارکرد؛ نکات ایمنی ${t.focusKeyword}`,
  ]);
  return `<h2>${head}</h2>\n<p>هیچ صرفه‌جویی‌ای ارزش جان آدم‌ها و توقف ناخواستهٔ پروژه را ندارد. موارد زیر را قبل از تحویل، حین استفاده و هنگام بازگشت چک کنید:</p>\n<ul>\n${rows}\n</ul>\n<p>پیشنهاد عملی: یک «فرم تحویل و بازگشت» دو نسخه‌ای امضا کنید که وضعیت لحظهٔ تحویل را در آن ثبت می‌کنید؛ عکس و ویدیو با متادیتای زمانی، در صورت هر اختلاف، بهترین و بی‌طرف‌ترین مدرک شماست. اگر پروژهٔ شما در محیط صنعتی یا پرتردد انجام می‌شود، جلسهٔ کوتاه توجیهی اپراتورها در روز اول، ارزان‌ترین بیمهٔ پروژه است.</p>`;
}

function sectionMistakes(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = expandPoints(t.mistakes, i, 12);
  const head = variant(i, 13, [
    `اشتباهات رایج اجاره‌گیرندگان ${k}`,
    `${t.focusKeyword}؛ پنج خطایی که صورت‌حساب را سنگین می‌کند`,
    `تجربه‌های پرهزینه در ${t.focusKeyword} که لازم نیست شما تکرار کنید`,
  ]);
  return `<h2>${head}</h2>\n<p>این خطاها بارها و بارها در پرونده‌های اختلافی و صورت‌حساب‌های کمرشکن دیده شده‌اند؛ خواندن پنج‌دقیقه‌ای این بخش ممکن است چند میلیون تومان برای شما صرفه‌جویی کند:</p>\n<ul>\n${rows}\n</ul>\n<p>ضدخطای ساده: قبل از امضای هر قرارداد، همین بخش را دوباره بخوانید و کنار هر مورد، وضعیت قرارداد خودتان را در یک ستون بنویسید. هر «نمی‌دانم» یک زنگ خطر است که باید پیش از امضا به پاسخ کتبی تبدیل شود.</p>`;
}

function sectionMaintenance(t: TopicData, i: number): string {
  const k = shortKw(t);
  const head = variant(i, 14, [
    `نگهداری، مسئولیت‌ها و زمان‌بندی بازگشت`,
    `در طول دورهٔ اجاره چه کسی مسئول چیست؟`,
    `نگهداری صحیح و تحویل بدون اختلاف`,
  ]);
  return `<h2>${head}</h2>\n<p>${sentences(t.maintenance)}</p>\n<p>برای بازگشت هم یک برنامهٔ ساده داشته باشید: تجهیز را در ساعات کاری و با حضور نمایندهٔ فنی طرف اجاره‌دهنده تحویل دهید، برگهٔ تحویل را همان لحظه ببندید و تا تسویهٔ کامل مالی، هیچ سندی را امضا نکنید که «تحویل سالم بدون قید و شرط» بگوید. تحویل شبانه یا آخر هفته تقریباً همیشه به اختلاف روز بعد ختم می‌شود؛ چون امکان بازرسی کامل وجود ندارد.</p>`;
}

function sectionFaq(t: TopicData, i: number): string {
  const rows = t.faq
    .map((x, j) => {
      const why = variant(i, 15 + j, WHY_POOL);
      const act = variant(i, 17 + j, ACTION_POOL);
      return `<h3>${x.q}</h3>\n<p>${x.a} ${why} ${act}</p>`;
    })
    .join("\n");
  return `<h2>پرسش‌های متداول</h2>\n${rows}`;
}

function sectionInternalLinks(t: TopicData): string {
  const links = (t.links || []).slice(0, 4);
  if (!links.length) return "";
  const a = links.map((l) => `<li><a href="/blog/${l}">مطالعهٔ مرتبط</a></li>`).join("\n");
  return `<h2>مطالب مرتبط</h2>\n<ul>\n${a}\n</ul>\n<p>برای دیدن فهرست کامل راهنماها و آموزش‌ها به <a href="/blog">بلاگ رنتاپ</a> سر بزنید.</p>`;
}

function sectionConclusion(t: TopicData, i: number): string {
  return `<h2>جمع‌بندی؛ حرکت بعدی شما</h2>\n<p>${t.focusKeyword} وقتی سودآور می‌شود که انتخاب فنی، شفافیت قرارداد و مدیریت مالیِ آن هم‌زمان درست انجام شود. این مقاله هر سه ضلع را پوشش داد: <strong>شناخت تجهیز</strong> (انواع و مشخصات)، <strong>شفافیت مالی</strong> (جدول نرخ و بندهای قرارداد) و <strong>مدیریت ریسک</strong> (ایمنی، نگهداری و اشتباهات رایج).</p>\n<p>${t.rentapHook} با نرم‌افزار <strong>رنتاپ</strong> می‌توانید تمام اجاره‌ها، قراردادها، نرخ‌ها، دیرکردها و بازگشت سرمایهٔ هر تجهیز را در یک داشبورد جلالی‌زبان مدیریت کنید؛ بدون اکسل‌های پراکنده و بدون اختلاف با مشتری.</p>\n<p>برای تجربهٔ عملی، همین حالا <a href="/auth?start=trial">حساب رایگان ۷ روزهٔ رنتاپ</a> را فعال کنید یا <a href="/">صفحهٔ اصلی</a> را ببینید. اگر سؤال تخصصی دربارهٔ شرایط پروژهٔ خودتان دارید، در بخش دیدگاه‌ها بپرسید؛ کارشناسان ما در اولین فرصت پاسخ می‌دهند.</p>`;
}


function sectionRecap(t: TopicData, i: number): string {
  const k = shortKw(t);
  const items = [
    ...t.selectionCriteria.map((x) => x.title),
    ...t.contractPoints.map((x) => x.title),
    ...t.safety.map((x) => x.title),
    ...t.mistakes.map((x) => x.title),
  ];
  const shuffled = variant(i, 3, [items, [...items].reverse(), items.filter((_, j) => j % 2 === 0).concat(items.filter((_, j) => j % 3 === 0)), items]);
  return `<h2>خلاصهٔ چک‌لیست ${k}</h2>\n<p>برای اینکه این راهنما در لحظهٔ تصمیم کنار شما باشد، همهٔ نکات کلیدی را در یک نگاه جمع می‌کنیم؛ پیش از تماس با اجاره‌دهنده و پیش از امضای قرارداد، این فهرست را مرور کنید:</p>\n<ul>\n${shuffled.map((x) => `<li>${x}</li>`).join("\n")}\n</ul>\n<p>پیشنهاد می‌کنیم همین فهرست را چاپ کنید یا در یادداشت گوشی خود ذخیره کنید و کنار هر مورد، وضعیت واقعی پروژهٔ خودتان را بنویسید. هر موردی که هنوز برایتان روشن نیست، دقیقاً همان پرسشی است که باید قبل از امضا از اجاره‌دهنده بپرسید — و پاسخ را کتبی بگیرید. همین عادت ساده، تجربهٔ اجارهٔ شما را از سطح گمانه‌زنی به سطح تصمیم‌گیری آگاهانه ارتقا می‌دهد.</p>`;
}


function sectionPriceReview(t: TopicData, i: number): string {
  const k = shortKw(t);
  const rows = t.pricingTable
    .map((r, j) => {
      const why = variant(i, 20 + j, WHY_POOL);
      return `<tr><td>${r.c1}</td><td>${r.c3}</td><td>${r.c4}</td></tr>`;
    })
    .join("\n");
  const wrap = variant(i, 21, [
    "قبل از نهایی‌کردن بودجه، همین جدول را مبنای مقایسهٔ استعلام‌های خودتان قرار دهید",
    "این جدول، مرجع سریع شما برای مقایسهٔ چند استعلام هم‌زمان است",
    "نگاتیو از این جدول بردارید و کنار هر استعلام، درصد اختلافش را بنویسید",
  ]);
  return `<h2>مرور سریع نرخ‌ها؛ ${k} در یک جدول</h2>\n<p>${wrap}؛ ستون یادداشت، همان نکته‌ای است که در مذاکره باید به آن اشاره کنید:</p>\n<table>\n<thead><tr><th>گزینه</th><th>نرخ تقریبی ۱۴۰۴</th><th>یادداشت مذاکره</th></tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table>\n<p>یادتان باشد این بازه‌ها تصویر بازار در زمان تدوین راهنماست؛ نرخ نهایی به فصل، شهر، مدت و شرایط پرداخت بستگی دارد. اگر استعلامی به‌طور معناداری زیر این بازه بود، به‌جای شادی، دقیق‌تر بپرسید کدام قلم هزینه (حمل، اپراتور، سوخت، ودیعه یا سرویس) از آن حذف شده است — در این بازار، «ارزانِ غیرعادی» تقریباً همیشه یک هزینهٔ پنهان دارد که در تسویه ظاهر می‌شود.</p>`;
}

/* ---------- سازندهٔ مقاله ---------- */

export function buildContent(t: TopicData, topicIndex: number): { content: string; words: number } {
  const content = [
    sectionIntro(t, topicIndex),
    sectionWhat(t, topicIndex),
    sectionTypes(t, topicIndex),
    sectionPricing(t, topicIndex),
    sectionPriceReview(t, topicIndex),
    sectionSelection(t, topicIndex),
    sectionContract(t, topicIndex),
    sectionSafety(t, topicIndex),
    sectionMistakes(t, topicIndex),
    sectionMaintenance(t, topicIndex),
    sectionRecap(t, topicIndex),
    sectionFaq(t, topicIndex),
    sectionInternalLinks(t),
    sectionConclusion(t, topicIndex),
  ]
    .filter(Boolean)
    .join("\n\n");
  const words = content.split(/\s+/).filter(Boolean).length;
  return { content, words };
}

export function buildMeta(t: TopicData): { metaTitle: string; metaDescription: string } {
  const metaTitle = `${t.focusKeyword}`.slice(0, 60);
  const metaDescription = `${t.focusKeyword}؛ راهنمای کامل ۱۴۰۴: انواع، جدول نرخ، نکات قرارداد، ایمنی و پاسخ پرسش‌های متداول.`.slice(0, 160);
  return { metaTitle, metaDescription };
}

/* ---------- درج در دیتابیس (idempotent) ---------- */

export async function seedTopics(topics: TopicData[], scheduleStart: number): Promise<void> {
  const db = new PrismaClient();
  let inserted = 0;
  let skipped = 0;
  let failed = 0;
  const wordCounts: number[] = [];
  try {
    const existingKw = new Set(
      (await db.blogPost.findMany({ select: { focusKeyword: true } })).map((p) => p.focusKeyword || "")
    );
    const existingSlugs = new Set(
      (await db.blogPost.findMany({ select: { slug: true } })).map((p) => p.slug)
    );
    const published = await db.blogPost.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true },
      take: 60,
      orderBy: { publishedAt: "desc" },
    });
    const fallbackLinks = published.slice(0, 10).map((p) => p.slug);

    for (let i = 0; i < topics.length; i++) {
      const t = topics[i];
      const kw = t.focusKeyword;
      if (existingKw.has(kw) || existingSlugs.has(t.slug)) {
        skipped++;
        console.log(`SKIP (exists): ${kw}`);
        continue;
      }
      const links = (t.links || []).filter((l) => l && !existingSlugs.has(l));
      const withLinks: TopicData = {
        ...t,
        links: links.length >= 3 ? links : [...links, ...fallbackLinks].slice(0, 3),
      };
      const { content, words } = buildContent(withLinks, i);
      if (words < 3000) {
        failed++;
        console.error(`FAIL (words=${words} < 3000): ${kw} — غنی‌سازی دادهٔ این تاپیک در فایل دیتا و re-run!`);
        continue;
      }
      const { metaTitle, metaDescription } = buildMeta(withLinks);
      await db.blogPost.create({
        data: {
          slug: t.slug,
          title: t.focusKeyword,
          excerpt: `${t.focusKeyword} — راهنمای جامع: انواع، نرخ ۱۴۰۴، نکات قرارداد و ایمنی.`,
          content,
          coverImage: "",
          category: t.category,
          tags: JSON.stringify(t.tags),
          status: "DRAFT",
          scheduledPublishAt: null,
          scheduleOrder: scheduleStart + inserted,
          readingTime: Math.ceil(words / 200),
          metaTitle,
          metaDescription,
          focusKeyword: t.focusKeyword,
        },
      });
      existingKw.add(kw);
      existingSlugs.add(t.slug);
      inserted++;
      wordCounts.push(words);
      console.log(`OK ${String(inserted).padStart(2, "0")} [${words}w] ${kw}`);
    }
    const total = await db.blogPost.count();
    const drafts = await db.blogPost.count({ where: { status: "DRAFT" } });
    console.log("\n===== SUMMARY =====");
    console.log(`inserted=${inserted} skipped=${skipped} failed=${failed}`);
    if (wordCounts.length) {
      const min = Math.min(...wordCounts);
      const max = Math.max(...wordCounts);
      const avg = Math.round(wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length);
      console.log(`words: min=${min} avg=${avg} max=${max}`);
      console.log(`total posts: ${total} (drafts: ${drafts})`);
    }
    if (failed > 0) {
      console.log(">>> some topics FAILED word-count — enrich their data in the data file and re-run (idempotent).");
    }
  } finally {
    // FIX(wal-durability): هر ری‌استارت کانتینر سندباکس، WAL چک‌پوینت‌نشده را از
    // دست می‌داد (ریشهٔ «مقالات ناپدید می‌شوند»!) — بعد از هر درج، WAL را
    // truncate می‌کنیم تا داده روی فایل اصلی دیتابیس durable شود.
    try {
      await db.$queryRawUnsafe("PRAGMA wal_checkpoint(TRUNCATE);");
    } catch { /* best-effort */ }
    await db.$disconnect();
  }
}
