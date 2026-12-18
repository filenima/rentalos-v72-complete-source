// ============================================================================
// scripts/geo-v55-short-answers.ts — GEO/AIO v55: جعبهٔ «پاسخ کوتاه» Top-30
// ----------------------------------------------------------------------------
// دو تکنیک اثبات‌شدهٔ GEO (Generative Engine Optimization) روی ۳۰ مقالهٔ
// پربار-value منتشرشده (کلیدواژهٔ کانونی + جدیدترین انتشار):
//
//   ۱) «پاسخ کوتاه» — جعبهٔ ۴۰ تا ۶۰ کلمه‌ای بلافاصله بعد از شروع مقاله که
//      مستقیم به سؤالِ کلیدواژهٔ کانونی پاسخ می‌دهد + ۱-۲ جملهٔ واقعی از خود
//      مقاله (اعداد استخراج‌شده از محتوا؛ بدون عددسازی). هدف: citation شدن در
//      AI Overviews و پاسخ LLMها.
//
//   ۲) خط منابع — فقط از لیست سفیدِ ۵ ریشهٔ واقعی و پایدار:
//        • موضوع گوگل/سئو → مستندات رسمی گوگل
//        • صنعت اجارهٔ تجهیزات → وبلاگ Booqable
//        • موضوع بدون منطقِ مطابق → هیچ لینکی (بدون الزام)
//      (لیست STRICT — هیچ URL عمیق‌تر/ساختی مجاز نیست.)
//
// انتخاب: Top-30 PUBLISHED با focusKeyword، جدیدترین publishedAt — منهای
// پست‌هایی که از قبل «short-answer-box» دارند. Idempotent: اجرای مجدد روی
// پست‌های دارای جعبه skip می‌شود (۰ تکرار).
//
// اجرا:   bun scripts/geo-v55-short-answers.ts          (اجرای واقعی)
//         bun scripts/geo-v55-short-answers.ts --dry    (فقط گزارش، بدون WRITE)
//         GEO_DEBUG=1 bun … --dry                       (چاپ متن کامل پاسخ‌ها)
// ============================================================================

import { PrismaClient } from "@prisma/client";

// ─── تعیین مسیر مطلق دیتابیس پروژه (ضد-hijack متغیر محیطی سندباکس) ───
process.env.DATABASE_URL = "file:/home/z/my-project/db/custom.db";
const db = new PrismaClient({ log: ["error", "warn"] });

const DRY_RUN = process.argv.includes("--dry");
const DEBUG = !!process.env.GEO_DEBUG;

// ═══════════════ لیست STRICT منابع خارجی مجاز (فقط همین ۵ ریشه) ═══════════════
const ALLOWED_SOURCES = {
  googleAds: {
    href: "https://support.google.com/google-ads/",
    label: "مستندات رسمی Google Ads",
  },
  searchCentral: {
    href: "https://developers.google.com/search/docs",
    label: "مستندات Google Search Central",
  },
  googleBusiness: {
    href: "https://support.google.com/business",
    label: "مستندات Google Business Profile",
  },
  structuredData: {
    href: "https://developers.google.com/search/docs/appearance/structured-data",
    label: "مستندات داده‌های ساختاریافته Google",
  },
  booqable: {
    href: "https://booqable.com/blog",
    label: "وبلاگ Booqable — مرجع جهانی صنعت اجاره تجهیزات",
  },
} as const;

// ═══════════════ اسکلت HTML جعبهٔ پاسخ کوتاه (فقط استایل inline — بدون Tailwind) ═══════════════
const BOX_OPEN =
  '<div class="short-answer-box" dir="rtl" style="margin:20px 0;padding:16px 20px;border:1px solid rgba(16,185,129,.35);border-right:4px solid rgb(16,185,129);border-radius:14px;background:rgba(16,185,129,.07);font-size:1.02em;line-height:2">';
const BOX_LABEL =
  '<strong style="display:block;margin-bottom:6px;color:rgb(5,122,85)">پاسخ کوتاه:</strong> ';
const BOX_FOOTER =
  ' <span style="display:block;margin-top:6px;font-size:.82em;opacity:.75">خلاصهٔ ۵۰کلمه‌ای برای مرجع سریع — ادامهٔ راهنما در همین صفحه.</span>';
const BOX_CLOSE = "</div>";

// ═══════════════ ابزار متن ═══════════════

/** شمارش کلمه (جداسازی با فاصله؛ نیم‌فاصله جزو همان کلمه می‌ماند) */
function wc(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** HTML → متن ساده */
function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&laquo;|&raquo;/g, "")
    .replace(/[<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── فیلترهای کیفیت جملهٔ واقعی (استخراج‌شده از خود مقاله) ───
// کلاس حروف فارسی (بدون علائم: ، ؛ ؟ ٪ ٫ ٬)
const FA_LETTER = "\u0621-\u064A\u066E-\u06D5\u06F0-\u06FF\u200c";
const JUNK = /[؟?«»]/; // پرسش و دیالوگ/روایت داستانی
const PROMO =
  /رایگان|کارت[\u200c ]?بانکی|Rental OS|رزرو\s?دمو|اشتراک|در\s+دسترس|وبلاگ|همین\s+صفحه|OCR/;
const NARRATIVE =
  /جدول|ببینید|ببینیم|خواهید\s+دید|می[\u200c]?توانید|می[\u200c]?کنیم|بکنیم|کنید|بخوانید|کالبدشکافی|کنجکاوتان|پیاده\s+کنیم|می[\u200c]?گوید|مقاله|بررسی\s+هوش\s+از\s+۴۰۰|تأیید\s+می[\u200c]?کند|تجربه[\u200c ]?ٔ?ای\s+میدانی/;
const FRAGMENT_START = new RegExp(
  `^(اول|دوم|سوم|چهارم|پنجم|گام|قدم|نکته|اشتباه|جمع[\u200c]?بندی|نتیجه[\u200c]?گیری|مثال|یعنی|اگر|فرض|آیا|چرا|چگونه|چقدر|چند|چون|از\s+منظر|از\s+دیدگاه|از\s+سوی\s+دیگر|در\s+نهایت|در\s+کنار\s+آن|به\s+عبارت\s+دیگر)(?![${FA_LETTER}])`
);
// شمارهٔ ردیف جدول در ابتدای جمله (مثل «4 ودیعهٔ …»)
const NUMROW_START = /^\d[\s.):]/;
// ردیف جدول جمع‌وظرب — مگر ردیف قیمتِ دارای تومان
const isArithmeticRow = (s: string) => /\s[+×÷]\s/.test(s) && !/تومان/.test(s);
// مرجع آویخته بدون پیشینا (بریده‌شده از متن بالاتر)
const DANGLING =
  /این\s+ضریب|این\s+عدد|همین\s+موجودی|همین\s+قرارداد|همین\s+پکیج|این\s+پکیج|در\s+تمام\s+این\s+مدت|این\s+مدت|این\s+دوره/;

/** کلمهٔ فارسی مستقل — نه زیررشتهٔ کلمهٔ دیگر (مثلاً «است» داخل «استهلاک») */
function faWord(word: string): RegExp {
  return new RegExp(`(?:^|[^\\u0600-\\u06FF\\u200c])${word}(?![\\u0600-\\u06FF\\u200c])`);
}

/** شکل جملهٔ واقعی: فعل مستقل یا بازهٔ عددی «X تا Y» (رد ردیف‌های جدول) */
function hasFactShape(s: string): boolean {
  if (/[۰-۹0-9]+\s*(تا|[-–—])\s*[۰-۹0-9]/.test(s)) return true; // بازهٔ عددی
  return (
    /(شده|گردد|بوده|دارند|کنند|می[\u200c]?(شود|کند|گیرد|رسد|ماند|دهد|خرد|فروشد|گویند|شناسایی|تواند))/.test(
      s
    ) ||
    ["است", "شد", "بود", "اند", "دارد", "کرد", "هست"].some((w) => faWord(w).test(s))
  );
}

type Fact = { text: string; score: number };

/**
 * استخراج جمله‌های واقعیِ دارای عدد از خود مقاله (بدون عددسازی).
 * پایپ‌لاین: strip → جمله‌بندی → (جملهٔ بلند؟ تکه روی ؛ و :) → فیلتر کیفیت
 * → پاک‌سازی. ترجیح: جمله‌های دارای تومان/درصد.
 */
function extractFacts(html: string, excerpt?: string | null): Fact[] {
  const rawTexts = [stripHtml(html)];
  if (excerpt) rawTexts.push(stripHtml(excerpt));

  const facts: Fact[] = [];
  const seen = new Set<string>();

  const consider = (raw: string, fromExcerpt: boolean) => {
    let s = raw.trim();
    if (!s) return;

    if (JUNK.test(s)) return; // باید جملهٔ خبری باشد
    if (!/[۰-۹0-9]/.test(s) && !/درصد/.test(s)) return; // باید عدد واقعی داشته باشد

    // ─── پاک‌سازی سبک برای خوانایی داخل جعبه ───
    s = s
      .replace(/بر\s*اساس\s*داده[\u200c ]?های\s*واقعی\s*بازار\s*[:،]?\s*/, "")
      .replace(/در\s+مثال\s+این\s+مقاله[،,]?\s*/g, "")
      .replace(/:/g, "،")
      .replace(/\s*،\s*/g, "، ")
      .replace(/،\s*،/g, "،")
      .replace(/[.]{2,}|…/g, ".")
      .replace(/\s+/g, " ")
      .replace(/^[،,.\s]+/, "")
      .replace(/[،,\s]+$/, "")
      .trim();
    // حذف پیوندهای آغازین (ممکن است چندتایی باشند: «حتی با فرضِ …»)
    for (let k = 0; k < 3; k++) {
      const stripped = s.replace(/^(و|اما|یا|که|پس|با|حالا|حتی|بعد\s+از|قبل\s+از)\s+/, "");
      if (stripped === s) break;
      s = stripped;
    }

    if (!s) return;
    if (PROMO.test(s) || NARRATIVE.test(s) || FRAGMENT_START.test(s)) return;
    if (NUMROW_START.test(s)) return;
    if (isArithmeticRow(s)) return;
    if (DANGLING.test(s)) return;
    if ((s.match(/\(/g) ?? []).length !== (s.match(/\)/g) ?? []).length) return; // پرانتز نصفه
    if (!/[۰-۹0-9]/.test(s)) return; // پاک‌سازی نباود عدد را بکشد
    if (!hasFactShape(s)) return; // جملهٔ کامل یا بازهٔ عددی
    s = s.replace(/[.،؛!؟\s]+$/, "") + "."; // پایان استاندارد جمله

    const words = s.split(/\s+/).filter(Boolean);
    if (words.length < 6 || words.length > 26) return; // سوخت پاسخ ۴۰-۶۰ کلمه‌ای
    if (s.length > 210) return;
    // نسبت عدد به کلمه — رد ردیف‌های جدولیِ بی‌فعل با تلمبار ارقام
    const numeric = words.filter((w) => /^[۰-۹0-9]/.test(w)).length;
    if (numeric / words.length > 0.3) return;

    const key = s.slice(0, 50);
    if (seen.has(key)) return;
    seen.add(key);

    let score = 0;
    if (/تومان/.test(s)) score += 2;
    if (/درصد|٪/.test(s)) score += 1;
    if (words.length >= 8 && words.length <= 18) score += 1;
    if (fromExcerpt) score -= 2; // محتوای خود مقاله مقدم بر چکیده است
    if (/^[۰-۹]/.test(s)) score -= 3; // آغاز عددی = معمولاً ردیف جدول
    facts.push({ text: s, score });
  };

  rawTexts.forEach((text, sourceIdx) => {
    // جمله‌بندی روی . ! ؟ … — ؛ و : فقط برای جمله‌های بیش‌ازحد بلند تکه می‌شوند
    for (const sentence of text.split(/(?<=[.!؟…])\s+/)) {
      const s = sentence.trim();
      if (!s) continue;
      if (wc(s) > 26) {
        for (const piece of s.split(/[؛:]/)) consider(piece, sourceIdx === 1);
      } else {
        consider(s, sourceIdx === 1);
      }
    }
  });

  return facts;
}

/** کلید فراوانی بین‌پستی (جمله‌های قالبی مشترک بین مقاله‌های هم‌خانواده) */
function freqKey(text: string): string {
  return text.replace(/[\s\u200c]+/g, " ").trim();
}

/**
 * امتیاز نهایی: امتیاز پایه منهای جریمهٔ تکرار بین‌پستی و حذف تکه‌های
 * بریده‌شده از جمله‌های کامل‌تر (آرتیفکت تکه‌کردن روی «:»).
 */
function finalizeFacts(facts: Fact[], freq: Map<string, number>): Fact[] {
  const scored = facts.map((f) => ({
    text: f.text,
    score: f.score - 3 * ((freq.get(freqKey(f.text)) ?? 1) - 1),
  }));
  return scored
    .filter((f) => !scored.some((g) => g !== f && g.text.includes(f.text)))
    .sort((a, b) => b.score - a.score);
}

/**
 * مونتاژ پاسخ: هستهٔ دست‌نویس + ۱-۲ جملهٔ واقعی؛ خروجی باید ۴۰-۶۰ کلمه باشد.
 * رتبه‌بندی: اول بازهٔ ۴۰-۶۰، بعد توازن کیفیت (امتیاز جمله‌ها) و نزدیکی به ۵۰ کلمه.
 */
function buildAnswer(core: string, facts: Fact[]): { text: string; words: number } {
  const combos: { text: string; words: number; cost: number }[] = [];
  const add = (text: string, score: number) => {
    const words = wc(text);
    combos.push({ text, words, cost: Math.abs(words - 50) - 2 * score });
  };
  add(core, 0);
  for (let i = 0; i < facts.length && i < 6; i++) add(`${core} ${facts[i].text}`, facts[i].score);
  for (let i = 0; i < facts.length && i < 5; i++)
    for (let j = i + 1; j < facts.length && j < 6; j++)
      add(`${core} ${facts[i].text} ${facts[j].text}`, facts[i].score + facts[j].score);

  const inRange = combos.filter((c) => c.words >= 40 && c.words <= 60);
  const pool = inRange.length ? inRange : combos;
  pool.sort((a, b) => a.cost - b.cost);
  return { text: pool[0].text, words: pool[0].words };
}

// ═══════════════ هستهٔ پاسخ مستقیم (دست‌نویس، بدون عدد — اعداد از خود مقاله) ═══════════════
const CORES: Record<string, string> = {
  "shiraz-rental-market-guide":
    "اجارهٔ تجهیزات در شیراز یعنی دسترسی به تجهیزات رویدادی، کشاورزی و صنعتیِ فارس بدون خرید ناوگان؛ در بازاری دو رگه که رویدادهای فرهنگی و کشاورزی عظیم استان را با هم ترکیب می‌کند و در بهار پیک می‌گیرد.",
  "beauty-clinic-accounting":
    "حسابداری کلینیک زیبایی یعنی جدا کردن درآمد هر جلسه از هزینهٔ مواد مصرفی و استهلاک پنهان دستگاه؛ سود واقعی جلسه فقط وقتی مشخص می‌شود که آمپول، ژل و هزینهٔ بلااستفاده‌مانی دستگاه از قیمت کسر شود.",
  "currency-exchange-accounting":
    "حسابداری صرافی یعنی دفتر دو‌ارزی: ثبت هر معامله هم به ارز و هم به معادل تومانی؛ سود واقعی صرافی از اسپرد خرید و فروش است و حوالهٔ در راه هنوز درآمد شناسایی‌شده نیست.",
  "auto-parts-shop-accounting":
    "حسابداری قطعه‌فروشی یعنی فروش بر پایهٔ کد فنی به‌جای اسم محلی، همراه با ردیابی مرجوعی، ضمانت‌نامه و فروش نسیه به تعمیرگاه‌ها؛ با این قاعده، موجودی انبار و سود واقعی مغازه شفاف می‌ماند.",
  "moadian-invoice-vs-paper-invoice":
    "تفاوت اصلی اینجاست که صورتحساب الکترونیکی در سامانهٔ مودیان ثبت می‌شود و ملاک قانونی تشخیص درآمد و اعتبار اسناد است؛ فاکتور کاغذیِ بدون ارسال الکترونیکی چنین پشتوانه‌ای ندارد.",
  "home-business-e-invoice-moadian":
    "مشاغل خانگی هم مشمول سامانهٔ مودیان‌اند و باید صورتحساب الکترونیکی صادر کنند؛ کاری چند دقیقه‌ای در ماه که اعتبار قانونی معاملات را می‌سازد و پروندهٔ وام، تسهیلات و فروش به سازمان‌ها را باز نگه می‌دارد.",
  "tailor-shop-accounting":
    "حسابداری خیاطی یعنی تفکیک دو مدل مالی: اجرتِ دوخت پارچهٔ امانی مشتری و دوخت با پارچهٔ خود کارگاه؛ پارچهٔ امانی در انبار جدا ثبت می‌شود و درآمد در زمان تحویل شناسایی می‌گردد.",
  "isfahan-rental-market-guide":
    "اجارهٔ تجهیزات در اصفهان یعنی پاسخ به بازاری دو چهره: تقاضای پایدار تجهیزات صنعتی سنگین در منطقهٔ مبارکه و فولاد، و موج گردشگری و رویدادهای شهر؛ بدون آنکه سرمایه در خرید ناوگان قفل شود.",
  "fisheries-aquaculture-accounting":
    "حسابداری پرورش ماهی یعنی محاسبهٔ بهای هر کیلوگرم از تقسیم هزینهٔ کل چرخهٔ پرورش بر وزن برداشت؛ سود واقعی مزرعه فقط با نرخ روزِ فروش مشخص می‌شود، نه با نرخ دورهٔ قبل.",
  "wedding-hall-accounting":
    "حسابداری تالار عروسی یعنی ثبت بیعانهٔ رزرو به‌عنوان بدهی، نه درآمد؛ درآمد هر مراسم در زمان برگزاری شناسایی می‌شود و سود واقعی پس از کسر هزینهٔ پکیج، خدمات اختیاری و جریمهٔ کنسلی مشخص می‌گردد.",
  "franchise-chain-restaurant-accounting":
    "حسابداری رستوران زنجیره‌ای و فرانشیز یعنی دو حسابداری موازی: حق‌امتیاز درصدی به‌عنوان هزینهٔ دوره‌ای فروش در هر شعبه، و واریزی اولیهٔ برند به‌عنوان هزینهٔ سرمایه‌ای نامشهود؛ با رویهٔ واحد برای همهٔ شعبه‌ها.",
  "livestock-poultry-farm-accounting":
    "حسابداری دامداری و مرغداری یعنی محاسبهٔ بهای هر کیلوگرم از تقسیم کل هزینهٔ چرخهٔ پرورش بر وزن برداشت؛ سود واقعی دوره فقط پس از کسر تلفات و نرخ روزِ جوجه و خوراک مشخص می‌شود.",
  "it-services-company-accounting":
    "حسابداری شرکت نرم‌افزاری یعنی تفکیک دو جریان درآمد: پروژهٔ یک‌باره که با درصد پیشرفت کار شناسایی می‌شود و قرارداد پشتیبانی سالانه که در طول دوره پخش می‌شود؛ قاطی‌شدن این دو، تصویر سود را خراب می‌کند.",
  "gold-gallery-coin-shop-accounting":
    "حسابداری گالری طلا یعنی تفکیک سود کاغذیِ انبار از سود عملیاتی واقعی؛ رشد قیمت طلا سودی شناسایی‌نشده می‌سازد که قابل خرج کردن نیست و فقط مارجین واقعی فروش، درآمدِ قابل اتکاست.",
  "law-office-advocacy-accounting":
    "حسابداری دفتر وکالت یعنی حسابداری پرونده‌محور: حق‌الوکاله در زمان وصول و پایان پرونده شناسایی می‌شود، حساب امانی موکل جدا از درآمد دفتر می‌ماند و هر پرونده سود و زیان خودش را دارد.",
  "veterinary-clinic-accounting":
    "حسابداری کلینیک دامپزشکی یعنی تفکیک دو کسب‌وکار: خدمات درمانی با حاشیهٔ بالا و فروش دارو با حاشیهٔ کم؛ سود واقعی کلینیک فقط با گزارش تفکیکی این دو و احتساب پروریشن مشخص می‌شود.",
  "withholding-tax-contracts":
    "مالیات تکلیفی (موضوع ۱۰۴ قانون مالیات‌های مستقیم) یعنی تکلیف قانونی خریدار برای کسر مالیات پرداخت‌های قراردادی به پیمانکار، مشاور و طراح؛ اگر کسر نشود، جریمهٔ عدم کسر گردن خریدار است.",
  "tehran-rental-market-guide":
    "اجارهٔ تجهیزات در تهران بزرگ‌ترین و رقابتی‌ترین بازار اجارهٔ ایران است؛ برنده کسی است که لجستیک سریع، پشتیبانی و تخصص فنی را بهتر بفروشد، نه لزوماً ارزان‌ترین قیمت را.",
  "moadian-buyer-credit-guide":
    "اعتبار مالیاتی صورتحساب یعنی ارزش افزودهٔ قابل کسرِ خریدهای دارای صورتحساب رسمی؛ به همین دلیل خرید بدون صورتحساب در عمل گران‌تر تمام می‌شود و اعتبار انباشتهٔ دوره‌های کم‌فروش، بدهی دوره‌های پرفروش را جبران می‌کند.",
  "accrued-expenses-accounting":
    "هزینهٔ انباشته، هزینهٔ مصرف‌شدهٔ دوره است که هنوز صورتحساب نگرفته؛ از قبض برق فصلی و حق‌الزحمهٔ پیمانکار تا ذخیرهٔ عیدی، سنوات و بهرهٔ وام. ثبت برآوردی ماهانه از جهش سودِ آخر دوره جلوگیری می‌کند.",
  "safteh-promissory-notes-guide":
    "سفته سندی تجاری بر پایهٔ مادهٔ ۳۰۸ به بعد قانون تجارت است: ابزاری برای ضمانت حسن انجام کار و تعهد اقساطی، بدون تاریخ سررسید اجباری — و همین، کلیدی‌ترین فرق آن با چک صیادی است.",
  "currency-revaluation-tesir-guide":
    "تسعیر ارز یعنی بازنگری ماندهٔ حساب‌های ارزی با نرخ پایان دوره؛ فقط اقلام پولی مثل حساب بانکی، مطالبات و بدهی ارزی تسعیر می‌شوند، نه موجودی کالا و دارایی ثابت.",
  "salary-tax-exemptions":
    "معافیت مالیات حقوق یعنی خروج بخشی از فیش از پایهٔ محاسبهٔ مالیات پلکانی؛ عیدی تا دو برابر حقوق ماهانه، سنوات، حق مسکن و بن در سقف مصوب و مزایای غیرنقدی، بخش بزرگی از فیش را قانوناً معاف می‌کنند.",
  "industrial-cleaning-rental-guide":
    "اجارهٔ تجهیزات نظافت صنعتی یعنی دسترسی به کف‌شوی صنعتی، کارواش و تجهیزات تخلیهٔ مخزن بدون خرید ماشین سنگینی که سالی چند بار لازم است؛ بهرهٔ ماشین در نظافت حرفه‌ای چند برابر نظافت دستی است.",
  "catering-equipment-rental-guide":
    "اجارهٔ تجهیزات کترینگ یعنی راه‌اندازی آشپزخانه و پذیرایی موقتِ استاندارد برای رویدادها؛ از پکیج ظروف و سینی تا یخچال و فریزر رویدادی، بدون سرمایه‌گذاری خرید و با کیفیتی که آبروی برگزارکننده است.",
  "stage-led-screen-rental-guide":
    "اجارهٔ اسکرین LED یعنی انتخاب پیکسل مناسب فاصلهٔ دید مخاطب و نصب حرفه‌ای و بی‌لرزش؛ پیکسل اشتباه یا نصب ضعیف، کل بودجهٔ بصری رویداد را می‌سوزاند.",
  "it-server-network-rental-guide":
    "اجارهٔ سرور و تجهیزات شبکه یعنی راه‌اندازی زیرساخت IT موقت برای رویدادها — سرور ثبت‌نام، سوئیچ، اکسس‌پوینت و اینترنت پایدار — بدون خرید سخت‌افزاری که بعد از رویداد بلااستفاده می‌ماند.",
  "security-camera-rental-guide":
    "اجارهٔ دوربین مداربسته یعنی پوشش امنیتی و نظارت موقتِ پروژه یا رویداد بدون خرید تجهیزات؛ تعداد دوربین، محل و مدت ضبط و سرعت نصب، هم هزینه و هم کیفیت پوشش را تعیین می‌کنند.",
  "hvac-cooling-rental-guide":
    "اجارهٔ کولر صنعتی یعنی تأمین سرمایش موقت رویداد، سالن و پروژه با ظرفیتی که از تعداد نفرات و متراژ محاسبه می‌شود؛ انتخاب کولر آبی یا گازی به شرایط محل نصب بستگی دارد.",
  "power-backup-energy-rental-guide":
    "اجارهٔ UPS یعنی تأمین برق اضطراریِ رویداد و پروژه بدون خرید؛ ظرفیت از توان مصرفی تجهیزات و مدت پشتیبانی محاسبه می‌شود و برای قطعی‌های طولانی، ترکیب UPS و ژنراتور پاسخ درست است.",
};

// ═══════════════ انتخاب منابع بر اساس موضوع (فقط لیست STRICT) ═══════════════
function pickSources(post: {
  slug: string;
  title: string;
  category: string;
  focusKeyword: string | null;
  tags: string | null;
}): { href: string; label: string }[] {
  const hay = [post.title, post.focusKeyword ?? "", post.tags ?? "", post.category, post.slug].join(" ");

  const isGoogleTopic =
    /\b(google|seo|ppc|structured\s+data|rich\s+results?|search\s+console|business\s+profile|schema)\b/i.test(
      hay
    ) ||
    faWord("سئو").test(hay) ||
    faWord("گوگل").test(hay) ||
    faWord("اسکیما").test(hay) ||
    /تبلیغات\s+گوگل|گوگل\s+ادز|تبلیغات\s+کلیکی|پرداخت\s+به\s+ازای\s+کلیک|داده[\u200c ]?های\s+ساختاریافته|داده\s+ساختاریافته|سرچ\s+کنسول|نتیجه[\u200c ]?های\s+ریچ/.test(
      hay
    );

  if (isGoogleTopic) {
    const picked: { href: string; label: string }[] = [];
    if (/تبلیغات\s+گوگل|گوگل\s+ادز|تبلیغات\s+کلیکی|پرداخت\s+به\s+ازای\s+کلیک|\bgoogle\s+ads\b|\bppc\b/i.test(hay))
      picked.push(ALLOWED_SOURCES.googleAds);
    if (/داده[\u200c ]?های\s+ساختاریافته|داده\s+ساختاریافته|اسکیما|\bstructured\s+data\b|\brich\s+results?\b|\bschema\b/i.test(hay))
      picked.push(ALLOWED_SOURCES.structuredData);
    if (/پروفایل\s+گوگل|گوگل\s+بیزینس|نقشه\s+گوگل|\bbusiness\s+profile\b|\bgoogle\s+business\b/i.test(hay))
      picked.push(ALLOWED_SOURCES.googleBusiness);
    if (picked.length === 0) picked.push(ALLOWED_SOURCES.searchCentral);
    return picked.slice(0, 2); // حداکثر ۲ منبع
  }

  // صنعت اجارهٔ تجهیزات → مرجع بین‌المللی صنعت اجاره (Booqable Blog)
  const isRentalIndustry =
    /^اجاره/.test(post.focusKeyword ?? "") ||
    post.category.includes("اجاره") ||
    /rental/.test(post.slug);
  if (isRentalIndustry) return [ALLOWED_SOURCES.booqable];

  return []; // موضوع بدون منبع منطبق → هیچ لینکی (بدون الزام)
}

function sourcesLine(sources: { href: string; label: string }[]): string {
  if (!sources.length) return "";
  return (
    '<span style="display:block;margin-top:10px;font-size:.85em">' +
    sources
      .map((s) => `<a href="${s.href}" rel="noopener nofollow" target="_blank">${s.label}</a>`)
      .join(" · ") +
    "</span>"
  );
}

// ═══════════════ اجرای اصلی ═══════════════
async function main() {
  console.log(`GEO v55 — پاسخ کوتاه Top-30 ${DRY_RUN ? "[DRY RUN]" : ""}\n` + "=".repeat(72));

  // Top-30: دارای focusKeyword → جدیدترین publishedAt؛ منهای پست‌های دارای جعبه
  const withFk = await db.blogPost.findMany({
    where: {
      status: "PUBLISHED",
      focusKeyword: { not: null },
      content: { not: { contains: "short-answer-box" } },
    },
    orderBy: { publishedAt: "desc" },
    take: 30,
    select: {
      id: true,
      slug: true,
      title: true,
      content: true,
      focusKeyword: true,
      category: true,
      tags: true,
      excerpt: true,
    },
  });

  let posts = withFk;
  if (posts.length < 30) {
    // تکمیل از پست‌های بدون FK (همچنان بدون جعبه) — فقط برای اطمینان از Top-30
    const extra = await db.blogPost.findMany({
      where: {
        status: "PUBLISHED",
        focusKeyword: null,
        content: { not: { contains: "short-answer-box" } },
      },
      orderBy: { publishedAt: "desc" },
      take: 30 - posts.length,
      select: {
        id: true,
        slug: true,
        title: true,
        content: true,
        focusKeyword: true,
        category: true,
        tags: true,
        excerpt: true,
      },
    });
    posts = posts.concat(extra);
  }

  // پاس ۱: استخراج کاندیدها + فراوانی جمله‌های قالبیِ مشترک بین پست‌ها
  const candidates = posts.map((p) => extractFacts(p.content, p.excerpt));
  const freq = new Map<string, number>();
  for (const facts of candidates) {
    for (const key of new Set(facts.map((f) => freqKey(f.text)))) {
      freq.set(key, (freq.get(key) ?? 0) + 1);
    }
  }

  let updated = 0;
  let skipped = 0;
  let errors = 0;
  const outOfRange: string[] = [];

  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    const idx = `[${String(i + 1).padStart(2, "0")}/${posts.length}]`;

    // idempotency دومرحله‌ای (علاوه بر where)
    if (p.content.includes("short-answer-box")) {
      console.log(`${idx} ${p.slug} — SKIP (already has short-answer-box)`);
      skipped++;
      continue;
    }

    // هستهٔ پاسخ دست‌نویس (fallback: جملهٔ نخست چکیده، بدون عددسازی)
    let core = CORES[p.slug];
    if (!core) {
      core = stripHtml(p.excerpt ?? "").split(/(?<=[.!؟…])\s+/)[0]?.slice(0, 260) ?? "";
      console.log(`${idx} WARN: هستهٔ دست‌نویس نیست؛ از چکیده استفاده شد: ${p.slug}`);
    }

    // پاسخ ۴۰-۶۰ کلمه‌ای: هسته + ۱-۲ جملهٔ واقعی از خود مقاله
    const facts = finalizeFacts(candidates[i], freq);
    const answer = buildAnswer(core, facts);
    if (answer.words < 40 || answer.words > 60) outOfRange.push(`${p.slug} (${answer.words})`);
    if (DEBUG) {
      console.log(
        `      ── متن پاسخ (${answer.words} کلمه):\n      ${answer.text}\n` +
          `      ── کاندیدهای واقعی: ${facts
            .slice(0, 4)
            .map((f) => `[${f.score}] ${f.text}`)
            .join(" | ")}`
      );
    }

    // منابع فقط از لیست STRICT بر اساس موضوع
    const picked = pickSources(p);
    const srcLine = sourcesLine(picked);

    const box = BOX_OPEN + BOX_LABEL + answer.text.trim() + BOX_FOOTER + srcLine + BOX_CLOSE;
    const newContent = box + "\n\n" + p.content;

    try {
      if (!DRY_RUN) {
        await db.blogPost.update({
          where: { id: p.id },
          data: { content: newContent }, // updatedAt خودکار via @updatedAt
        });
      }
      updated++;
      console.log(
        `${idx} ${p.slug} | FK: ${p.focusKeyword} | پاسخ ${answer.words} کلمه | ` +
          `منابع: ${picked.length ? picked.map((s) => s.label).join(" + ") : "—"} ` +
          `${DRY_RUN ? "(dry)" : "✅"}`
      );
    } catch (e) {
      errors++;
      console.error(`${idx} ${p.slug} — ERROR:`, e instanceof Error ? e.message : e);
    }
  }

  console.log("=".repeat(72));
  console.log(
    `خلاصه: ${DRY_RUN ? "شبیه‌سازی" : "به‌روزرسانی"}=${updated} | skip=${skipped} | error=${errors}` +
      (outOfRange.length
        ? ` | خارج از ۴۰-۶۰ کلمه: ${outOfRange.join(", ")}`
        : " | همهٔ پاسخ‌ها ۴۰-۶۰ کلمه ✅")
  );
}

main()
  .catch((e) => {
    console.error("FATAL:", e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
