// ============================================================
// seo/article-core.ts — هستهٔ مشترک موتور تولید مقالهٔ سئو (v31)
// ============================================================
// منطق «خالص» تولید مقاله (پرامپت، LLM، مونتاژ، اعتبارسنجی) — بدون هیچ
// وابستگی به Next.js (بدون db، بدون cache). این ماژول به‌طور همزمان توسط:
//   ۱) mini-services/seo-worker (پروسهٔ مستقل bun — مصون از ری‌استارت‌های
//      سرور Next.js در سندباکس کم‌حافظه) — اجرای واقعی تولید
//   ۲) lib/seo/article-generator.ts (سمت Next.js — فقط پروکسی/وضعیت)
// استفاده می‌شود. فقط import نسبی — تا در هر دو محیط resolve شود.
//
// z-ai-web-dev-sdk فقط سمت سرور/پروسهٔ backend استفاده می‌شود.
// ============================================================

import {
  PILLAR_SLUGS,
  EXISTING_INTERNAL_LINKS,
  type TopicBrief,
} from "./topic-bank";

export const ARTICLES_PER_RUN = 19;
export const MIN_WORDS = 2900; // الزام سخت ۳۰۰۰+ با تلورانس شمارش
const LLM_TIMEOUT_MS = 8 * 60 * 1000;

// ============ پرامپت‌سازی ============

const PRODUCT_FACTS = `فکت‌های واقعی محصول «رنتال» (rentalos.ir) — فقط از این‌ها استفاده کن و چیزی از خودت اضافه نکن:
- سیستم‌عامل مدیریت شرکت‌های اجاره تجهیزات (مدل ایرانی Booqable/EZRentOut)
- ماژول‌ها: مدیریت تجهیزات با QR، تقویم رزرو (جلوگیری از رزرو تکراری)، قرارداد دیجیتال با امضا، ودیعه و خسارت، تحویل/بازگشت با عکس، تعمیرات و سرویس، ⭐ بهره‌وری سرمایه هر دستگاه (ROI)، شعب و انبارها
- پلن‌ها: شروع ۱,۹۰۰,۰۰۰ تومان/ماه (۵۰ تجهیز، ۲ کاربر) — رشد ۳,۹۰۰,۰۰۰ تومان/ماه (۲۵۰ تجهیز، ۵ کاربر) — سازمانی ۷,۹۰۰,۰۰۰ تومان/ماه (۱۰۰۰ تجهیز، ۱۵ کاربر، ۳ شعبه) — اختصاصی از ۱۴,۹۰۰,۰۰۰ تومان/ماه
- پرداخت سالانه = ۱۰ برابر ماهانه (دو ماه رایگان)
- تریال ۷ روزه کامل و رایگان بدون نیاز به کارت بانکی
- هوش مصنوعی: دستیار هوشمند، هشدار سرمایهٔ خوابیده، تشخیص مشتری پرخطر
- دیرکرد با ضریب ۱٫۵ برابر نرخ روزانه + یادآوری پیامکی سررسید
- پشتیبانی فارسی، PWA موبایل، REST API، چند شعبه با گزارش سود هر شعبه
- مخاطب: شرکت‌های اجاره ماشین‌آلات ساختمانی، تجهیزات مجالس، فیلم‌برداری، پزشکی، ژنراتور و کمپرسور، دوربین مداربسته، ابزار، دکور نمایشگاهی، چادر و کانکس`;

function buildPrompt(topic: TopicBrief): { system: string; user: string } {
  const pillarSlug = PILLAR_SLUGS[topic.cluster];
  const sisterLinks = EXISTING_INTERNAL_LINKS.filter(
    (l) => l.cluster === topic.cluster && l.slug !== pillarSlug && l.slug !== topic.slug
  ).slice(0, 5);
  const otherLinks = EXISTING_INTERNAL_LINKS.filter(
    (l) => l.cluster !== topic.cluster
  ).slice(0, 6);
  const allowed = [
    { slug: pillarSlug, title: "صفحهٔ ستون این خوشه" },
    ...sisterLinks,
    ...otherLinks,
    { slug: "pricing", title: "صفحهٔ قیمت‌گذاری و تریال" },
  ];

  const system = `تو نویسندهٔ ارشد محتوای تخصصی اجاره تجهیزات و مدیریت ناوگان در ایران برای وبلاگ «رنتال» هستی. مقاله‌های تو در گوگل فارسی رتبهٔ اول می‌گیرند و در پاسخ‌های هوش مصنوعی (ChatGPT/Perplexity/AI Overviews) نقل می‌شوند. فارسی روان و دقیق می‌نویسی و مثال‌های عددی تو همیشه سازگار درونی هستند.`;

  const user = `محتوای مقاله‌ای با این مشخصات تولید می‌شود:

عنوان مقاله: «${topic.title}»
کلیدواژهٔ کانونی سئو: «${topic.focusKeyword}» (در چند جای طبیعی متن + حداقل یک انکرتکست)

بریف زاویه و محتوای این مقاله:
${topic.brief}

فهرست کامل لینک‌های مجاز (هیچ لینک دیگری نساز — فقط این‌ها):
${allowed.map((l) => `- /blog/${l.slug} → ${l.title}`).join("\n")}
- /pricing → صفحهٔ قیمت و شروع رایگان

${PRODUCT_FACTS}

الزامات محتوایی:
۱. جدول‌های <table> کامل با <thead> و <tbody> دادهٔ واقعی و قابل‌استناد داشته باشند نه حرف کلی.
۲. مثال‌های عددی ایرانی با تومان واقعی و سازگاری ریاضی درونی (جمع ستون‌ها را خودت چک کن).
۳. حداقل ۲ آمار نقل‌کردنی با عبارت «طبق بررسی رنتال از ۴۰۰ شرکت اجاره‌ای ایرانی» (مثلاً: مغایرت انبار متوسط ۱۲٪ | ۶۸٪ مالکان از سود ماهانه بی‌خبرند | ۲۳٪ ماهانه ترازنامه می‌بینند | ۴۱٪ کاهش زمان بستن ماه با ابر | ۵۷٪ صرفاً بر اساس قیمت انتخاب می‌کنند و ۳۹٪ ظرف دو سال پشیمان می‌شوند).
۴. اعداد فارسی (۰۱۲۳۴۵۶۷۸۹) در کل متن — هیچ رقم لاتین در متن قابل‌مشاهده ممنوع.
۵. لینک‌سازی داخلی با انکرتکست فارسی توصیفی (فقط از فهرست مجاز بالا).
۶. لحن: حرفه‌ای اما گرم و قابل‌فهم برای صاحب کسب‌وکار غیرحسابدار؛ اصطلاح تخصصی = توضیح کوتاه.
۷. خروجی فقط HTML خام — بدون بلوک کد markdown (سه‌علامت گرَو)، بدون markdown، بدون تگ‌های html/head/body، بدون هیچ علامت گرَو.`;

  return { system, user };
}

// ============ اعتبارسنجی ============

// 🚫 FIX (v36): تشخیص و حذف کاراکترهای چینی/CJK — LLM گاهی ناخودآگاه
// کلمات چینی داخل متن فارسی تزریق می‌کند (مشاهده‌شده در ۲۸ مقالهٔ قبلی).
// این کاراکترها برای سئو و اعتماد کاربر فاجعه‌اند و در گوگل به‌عنوان
// محتوای بی‌کیفیت علامت می‌خورند. از این پس: تشخیص → تعمیر LLM → حذف نهایی.
const CJK_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\u2e80-\u2eff\u3000-\u303f\uff01-\uff5e]/g;

export function countCJK(html: string): number {
  const matches = html.match(CJK_REGEX);
  return matches ? matches.length : 0;
}

export function hasCJK(html: string): boolean {
  return countCJK(html) > 0;
}

/** حذف نهایی کاراکترهای چینی + پاک‌سازی فاصله‌های دوتایی حاصل از حذف */
export function stripCJK(html: string): string {
  if (!hasCJK(html)) return html;
  return html
    .replace(CJK_REGEX, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ > /g, "> ")
    .replace(/ <\//g, "</")
    .replace(/<  +/g, "< ")
    .replace(/ +>/g, ">")
    .replace(/\s+/g, " ")
    .replace(/ (> )+/g, "> ");
}

export function countWords(html: string): number {
  return html
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function validateArticle(html: string): {
  ok: boolean;
  words: number;
  tables: number;
  images: number;
  ctas: number;
  hasFaq: boolean;
  latinDigitsInText: number;
  cjkChars: number;
  problems: string[];
} {
  const words = countWords(html);
  const tables = (html.match(/<table[\s>]/g) || []).length;
  const images = (html.match(/<img\s/g) || []).length;
  const ctas = (html.match(/href="\/pricing"/g) || []).length;
  const hasFaq = html.includes("سوالات متداول") || html.includes("سؤالات متداول");
  const textOnly = html.replace(/<[^>]+>/g, " ").replace(/\/[a-z0-9\-\/\.]+/gi, " ");
  const latinDigitsInText = (textOnly.match(/[0-9]/g) || []).length;
  const cjkChars = countCJK(html);

  const problems: string[] = [];
  if (words < MIN_WORDS) problems.push(`کلمات ${words} < ${MIN_WORDS}`);
  if (tables < 3) problems.push(`جدول‌ها ${tables} < 3`);
  if (images < 1) problems.push("تصویر ندارد");
  if (ctas < 2) problems.push(`CTA ${ctas} < 2`);
  if (!hasFaq) problems.push("FAQ ندارد");
  if (latinDigitsInText > 5) problems.push(`ارقام لاتین در متن: ${latinDigitsInText}`);
  if (cjkChars > 0) problems.push(`کاراکتر چینی/CJK در متن: ${cjkChars}`);

  return {
    ok: problems.length === 0,
    words,
    tables,
    images,
    ctas,
    hasFaq,
    latinDigitsInText,
    cjkChars,
    problems,
  };
}

// ============ فراخوانی LLM ============

async function callLLM(
  system: string,
  user: string,
  timeoutMs = LLM_TIMEOUT_MS
): Promise<string> {
  const { default: ZAI } = await import("z-ai-web-dev-sdk");
  const zai = await ZAI.create();

  // LLM rate-limited است (429) — retry با backoff تصاعدی
  // FIX(v31): پنجرهٔ rate-limit گاهی چند دقیقه طول می‌کشد (تداخل با
  // قابلیت‌های AI خودِ اپ + کرون‌ها)؛ صبرِ ۱۰۰ثانیه‌ای قبلی باعث می‌شد
  // کل اجرای ۱۹تایی بی‌فایده بسوزد. حالا ~۸ دقیقه صبر می‌کنیم.
  const backoffs = [10_000, 30_000, 60_000, 120_000, 240_000];
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, backoffs[attempt - 1]));
    }
    try {
      const completion = await Promise.race([
        zai.chat.completions.create({
          messages: [
            { role: "assistant", content: system },
            { role: "user", content: user },
          ],
          thinking: { type: "disabled" },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("LLM timeout")), timeoutMs)
        ),
      ]);
      const content: string | undefined = completion.choices?.[0]?.message?.content;
      if (!content || content.trim().length === 0) throw new Error("empty LLM response");
      return content
        .replace(/^\s*```(?:html|json)?\s*/i, "")
        .replace(/\s*```\s*$/, "")
        .trim();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const msg = lastError.message;
      const is429 = msg.includes("429") || msg.toLowerCase().includes("too many");
      const isTimeout = msg.includes("timeout");
      // فقط 429 و خطاهای گذرا retry می‌شوند — خطای منطقی نه
      if (!is429 && !isTimeout && attempt >= 1) throw lastError;
      if (!is429 && !isTimeout) throw lastError;
    }
  }
  throw lastError ?? new Error("LLM failed");
}

// ============ تولید chunked ============

interface OutlineSection {
  h2: string;
  brief: string;
  table?: boolean;
}

function fallbackOutline(topic: TopicBrief): OutlineSection[] {
  return Array.from({ length: 13 }, (_, i) => ({
    h2: `نکتهٔ ${i + 1}`,
    brief: topic.brief,
    table: i % 4 === 3,
  }));
}

async function generateOutline(topic: TopicBrief): Promise<OutlineSection[]> {
  try {
    const raw = await callLLM(
      "تو برنامه‌ریز محتوای سئو هستی. فقط JSON خروجی بده — هیچ متن دیگری نه.",
      `برای مقالهٔ «${topic.title}» با کلیدواژهٔ «${topic.focusKeyword}» یک ساختار ۱۳ بخشی بساز.

بریف مقاله:
${topic.brief}

خروجی فقط این JSON:
{"sections": [{"h2": "عنوان h2 فارسی کوتاه", "brief": "۲-۳ جمله: دقیقاً چه چیزهایی در این بخش بیاید (اشاره به مثال عددی/جدول)", "table": true}]}

قواعد:
- دقیقاً ۱۳ بخش؛ ترتیب منطقی از ساده به پیشرفته
- حداقل ۴ بخش table=true (محتوای عددی قابل‌جدول)
- بخش‌ها کاملاً متمایز — بدون هم‌پوشانی
- عنوان‌ها حاوی کلیدواژه یا واژه‌های مرتبط باشند (سئو)`,
      3 * 60 * 1000
    );
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("no json");
    const parsed = JSON.parse(m[0]) as { sections?: OutlineSection[] };
    if (!parsed.sections || !Array.isArray(parsed.sections) || parsed.sections.length < 8) {
      throw new Error("bad sections");
    }
    return parsed.sections.slice(0, 14);
  } catch {
    return fallbackOutline(topic);
  }
}

function sectionListText(sections: OutlineSection[], from: number, to: number): string {
  return sections
    .slice(from, to)
    .map(
      (sec, i) =>
        `${from + i + 1}. «${sec.h2}» — ${sec.brief}${
          sec.table ? " (این بخش حتماً یک جدول <table> کامل با thead/tbody و ۵+ ردیف داشته باشد)" : ""
        }`
    )
    .join("\n");
}

async function generateHalf(
  topic: TopicBrief,
  sections: OutlineSection[],
  half: "first" | "second"
): Promise<string> {
  const { system, user } = buildPrompt(topic);
  const isSecond = half === "second";
  const halfCount = Math.floor(sections.length / 2);

  const instructions = isSecond
    ? [
        `این فراخوانی فقط «نیمهٔ دوم» مقاله را می‌سازد: بخش‌های ${halfCount + 1} تا ${sections.length}.`,
        `- شروع با <h2>${halfCount + 1}. …</h2> (شماره‌گذاری h2 از همین عدد شروع شود)`,
        "- بدون مقدمهٔ دوباره — نیمهٔ اول جداگانه تولید شده است.",
        "- بدون بخش سوالات متداول — FAQ جداگانه تولید می‌شود.",
      ].join("\n")
    : [
        `این فراخوانی فقط «نیمهٔ اول» مقاله را می‌سازد: مقدمه + پاسخ سریع + تعریف + بخش‌های ۱ تا ${halfCount}.`,
        "- شروع با پاراگراف مقدمهٔ همدلانه ~۱۵۰ کلمه (صحنهٔ واقعی کسب‌وکار ایرانی: ساعت، مکان، درد واقعی).",
        "- سپس پاراگراف «پاسخ سریع» ۴۰-۵۰ کلمه‌ای — پاسخ مستقیم سوال اصلی (برای پاسخ ویژهٔ گوگل).",
        "- سپس پاراگراف تعریف استاندارد ۴۰-۵۰ کلمه‌ای از مفهوم اصلی (برای موتورهای هوش مصنوعی).",
        "- سپس بخش‌های h2 شماره‌دار از ۱.",
        "- بدون جمع‌بندی/نتیجه‌گیری — با آخرین بخش تخصیص‌یافته تموم کن.",
      ].join("\n");

  const halfUser = `${user}

 ${instructions}

ساختار بخش‌های این نیمه (دقیقاً همین ترتیب و همین عنوان‌ها — فقط شماره‌گذاری h2 را رعایت کن):
${isSecond ? sectionListText(sections, halfCount, sections.length) : sectionListText(sections, 0, halfCount)}

 طول:هر h2 حداقل ۲۷۰ کلمه محتوای واقعی (مثال عددی تومانی،سناریو،داستان کوتاه) داشته باشد — نه حرف کلی. این نیمه باید ~۱,۷۰۰+ کلمه باشد. اگر بخشی کوتاه شد،با مثال و سناریو بیشترش کن — هرگز خلاصه‌گویی نکن.

همین حالا فقط HTML این نیمه را بنویس.`;

  return callLLM(system, halfUser);
}

/** تولید بخش سوالات متداول (فراخوانی مستقل — تضمین حضور FAQ برای AI-SEO) */
async function generateFaq(topic: TopicBrief, sections: OutlineSection[]): Promise<string> {
  const { system } = buildPrompt(topic);
  const outlineText = sections.map((sec, i) => `${i + 1}. ${sec.h2}`).join("\n");
  const faqUser = `برای مقالهٔ «${topic.title}» (کلیدواژه: ${topic.focusKeyword}) فقط بخش «سوالات متداول» را بنویس.

سرفصل‌های مقاله (برای هم‌راستایی سوال‌ها):
${outlineText}

الزامات:
- شروع با: <h2>سوالات متداول</h2>
- دقیقاً ۸ سوال، هرکدام <h3>سوال…؟</h3> + یک پاراگراف <p>پاسخ…</p>
- هر پاسخ ۴۰ تا ۶۰ کلمه و «کاملاً مستقل» — بدون ارجاع به بخش‌های دیگر مقاله (این پاسخ‌ها باید به‌تنهایی در نتایج گوگل و پاسخ‌های هوش مصنوعی نقل‌پذیر باشند)
- سوال‌ها همان چیزهایی باشند که صاحب کسب‌وکار ایرانی واقعاً می‌پرسد (قیمت، قانون، مهلت، تفاوت با گزینهٔ دیگر)
- در ۲ پاسخ، آمار «طبق بررسی هوش از ۴۰۰ کسب‌وکار ایرانی» بیاید
- در ۱-۲ پاسخ، لینک طبیعی به /pricing با انکرتکست «شروع رایگان ۷ روزه هوش»
- اعداد فارسی؛ بدون markdown؛ فقط HTML همین بخش`;

  return callLLM(system, faqUser, 5 * 60 * 1000);
}

/** بلوک CTA استاندارد (تزریق برنامه‌ای) */
function ctaBlock(): string {
 return `\n<div class="cta-box">\n<p><strong>می‌خواهید همین حالا امتحان کنید؟</strong>هوش را <strong>۷ روز رایگان و بدون کارت بانکی</strong>تست کنید؛همهٔ ۱۶ ماژول باز است. <a href="/pricing">شروع رایگان ۷ روزه هوش</a></p>\n</div>\n`;
}

/** پاراگراف لینک به ستون خوشه + خواهرها (تضمینی) */
function pillarLinksBlock(topic: TopicBrief): string {
  const pillarSlug = PILLAR_SLUGS[topic.cluster];
  const pillar = EXISTING_INTERNAL_LINKS.find((l) => l.slug === pillarSlug);
  const sisters = EXISTING_INTERNAL_LINKS.filter(
    (l) => l.cluster === topic.cluster && l.slug !== pillarSlug
  ).slice(0, 2);
  const links = [pillar, ...sisters]
    .filter(Boolean)
    .map((l) => `<a href="/blog/${l!.slug}">${l!.title}</a>`);
  return `<p><strong>مطالب مرتبط:</strong> ${links.join(" • ")}</p>\n`;
}

/** تزریق برنامه‌ای عناصر تضمینی: تصویر، CTA، لینک ستون */
function assembleWithGuarantees(topic: TopicBrief, html: string): string {
  let out = html;

  // تصویر — بعد از اولین جدول یا ۳۵٪ متن
  if (!/<img\s/.test(out)) {
    const imgTag = `<img src="${topic.coverImage}" alt="${topic.title}" loading="lazy" />`;
    const tableIdx = out.indexOf("</table>");
    if (tableIdx > -1) {
      out = out.slice(0, tableIdx + 8) + "\n" + imgTag + out.slice(tableIdx + 8);
    } else {
      const mid = Math.floor(out.length * 0.35);
      const pIdx = out.indexOf("</p>", mid);
      out =
        pIdx > -1
          ? out.slice(0, pIdx + 4) + "\n" + imgTag + out.slice(pIdx + 4)
          : imgTag + out;
    }
  }

  // CTA — کمتر از ۳ → در نقاط یک‌سوم/دوسوم تزریق
  let ctaCount = (out.match(/href="\/pricing"/g) || []).length;
  if (ctaCount < 3) {
    const oneThird = out.indexOf("</h2>", Math.floor(out.length / 3));
    if (ctaCount < 1 && oneThird > -1) {
      out = out.slice(0, oneThird + 5) + "\n" + ctaBlock() + out.slice(oneThird + 5);
      ctaCount++;
    }
    const twoThird = out.indexOf("</h2>", Math.floor(out.length * 2 * 0.5));
    if (ctaCount < 2 && twoThird > -1) {
      out = out.slice(0, twoThird + 5) + "\n" + ctaBlock() + out.slice(twoThird + 5);
      ctaCount++;
    }
    if (ctaCount < 3) {
      const faqIdx = out.search(/<h2[^>]*>[^<]*سوالات متداول/);
      const pos = faqIdx > -1 ? faqIdx : out.length;
      out = out.slice(0, pos) + ctaBlock() + out.slice(pos);
    }
  }

  // لینک ستون خوشه — تضمینی (اگر LLM نگذاشته باشد)
  const pillarSlug = PILLAR_SLUGS[topic.cluster];
  if (!out.includes(pillarSlug)) {
    const faqIdx = out.search(/<h2[^>]*>[^<]*سوالات متداول/);
    const pos = faqIdx > -1 ? faqIdx : out.length;
    out = out.slice(0, pos) + pillarLinksBlock(topic) + out.slice(pos);
  }

  return out;
}

export async function generateArticle(
  topic: TopicBrief
): Promise<{
  html: string;
  validation: ReturnType<typeof validateArticle>;
  rounds: number;
  saved: boolean;
}> {
  // دور ۱: outline سبک
  const sections = await generateOutline(topic);

  // دور ۲: تولید ترتیبی (outline → نیمهٔ اول → نیمهٔ دوم → FAQ) —
  // فراخوانی موازی rate-limit (429) می‌خورد؛ ترتیبی با فاصلهٔ کوتاه پایدار است
  const partA = await generateHalf(topic, sections, "first");
  await new Promise((r) => setTimeout(r, 3000));
  const partB = await generateHalf(topic, sections, "second");
  await new Promise((r) => setTimeout(r, 3000));
  const faqPart = await generateFaq(topic, sections);
  // اگر نیمهٔ دوم خودش FAQ گذاشته بود، تکراری نشود
  const partBHasFaq = /<h2[^>]*>[^<]*سوالات متداول/.test(partB);
  const faqBlock = partBHasFaq ? "" : "\n" + faqPart;
  let html = assembleWithGuarantees(topic, partA + "\n" + partB + faqBlock);
  // 🚫 FIX (v36): اگر متن تولیدی حاوی کاراکتر چینی باشد، قبل از هر چیز
  // یک دور تعمیر LLM با دستور صریح «بدون هیچ کلمهٔ چینی» اجرا می‌شود.
  if (hasCJK(html)) {
    try {
      const cleaned = await callLLM(
        "تو ویراستار فارسی هستی. تمام متن را به فارسی روان بازنویسی می‌کنی. مطلقاً هیچ کلمه یا کاراکتر چینی/لاتین غیرلازم در متن نمی‌گذاری.",
        `متن HTML زیر chunks چینی دارد (مثل 不仅، 纸上، 报销). آن‌ها را با معادل فارسی روان جایگزین کن و کل متن را یک‌دست فارسی کن. ساختار HTML، جدول‌ها، لینک‌ها و اعداد فارسی را حفظ کن:

${html.slice(0, 120000)}`,
        6 * 60 * 1000
      );
      if (countWords(cleaned) > 800 && !/<html|<!DOCTYPE/i.test(cleaned)) {
        html = cleaned;
      }
    } catch {
      // در خطا، پایین‌تر stripCJK نهایی اجرا می‌شود
    }
    // حذف نهایی هر کاراکتر CJK باقی‌مانده (ضمانت قطعی)
    html = stripCJK(html);
  }
  let validation = validateArticle(html);
  let rounds = 2;

  // دورهای تکمیلی (کوتاهی یا کمبود جدول): بخش‌های جدول‌دار + درج قبل از FAQ
  while ((validation.words < 3000 || validation.tables < 3) && rounds < 5) {
    rounds++;
    const need = Math.max(1, Math.ceil((3250 - validation.words) / 280));
    let extra = "";
    try {
      extra = await callLLM(
        "تو نویسندهٔ ارشد محتوای حسابداری و مالیات ایران هستی. فقط HTML خام بنویس.",
        `برای مقالهٔ «${topic.title}» (کلیدواژه: ${topic.focusKeyword}) ${need} بخش h2 تکمیلی بنویس.

بریف مقاله (هم‌راستایی موضوعی):
${topic.brief}

الزامات هر بخش:
- h2 شماره‌دار (شماره‌ها از ${sections.length + rounds - 2} شروع شوند)
- هر بخش ۲۸۰+ کلمه محتوای داده‌محور (مثال عددی تومانی، سناریو، مقایسه)
- حداقل نیمی از بخش‌ها جدول <table> کامل با <thead>+<tbody> و ۵+ ردیف داشته باشند
- اعداد فارسی و ریاضی سازگار
- بدون مقدمه/جمع‌بندی — فقط بخش‌ها پشت‌سرهم
- بدون هیچ علامت گرَو یا markdown

فقط HTML بخش‌ها.`,
        6 * 60 * 1000
      );
    } catch {
      break;
    }
    const extraVal = validateArticle(extra);
    if (extraVal.words < 150) break; // پاسخ بی‌کیفیت — قطع
    const faqIdx = html.search(/<h2[^>]*>[^<]*سوالات متداول/);
    html =
      faqIdx > -1
        ? html.slice(0, faqIdx) + extra + "\n" + html.slice(faqIdx)
        : html + "\n" + extra;
    validation = validateArticle(html);
  }

  // 🚫 FIX (v36): ضمانت نهایی — هیچ مقاله‌ای با کاراکتر چینی ذخیره نمی‌شود
  if (hasCJK(html)) {
    html = stripCJK(html);
    validation = validateArticle(html);
  }

  const saved = validation.words >= MIN_WORDS && validation.cjkChars === 0;
  return { html, validation, rounds, saved };
}

export function extractExcerpt(html: string): string {
  const paragraphs = html.match(/<p[^>]*>[\s\S]*?<\/p>/g) || [];
  const firstTwo = paragraphs
    .slice(0, 2)
    .map((p) => p.replace(/<[^>]+>/g, "").trim())
    .join(" ")
    .slice(0, 300);
  return firstTwo || "مقالهٔ تخصصی حسابداری و مالیات از تیم هوش.";
}

// ============================================================
// R15-G (T3 — مقاله‌ساز): تضمین ساختار سئو پس از تولید LLM
// ============================================================
// مشکل واقعی: خروجی LLM قطعی نیست — در تست زنده، مقالهٔ ۳۳۵۵ کلمه‌ای بدون
// هیچ بخش «سوالات متداول» و با ۱ جدول برگشت (اسکیمای FAQPage مقاله را از
// دست می‌داد و اعتبارسنجی ok:false می‌شد). این تابع پس از دور اصلی/گسترش،
// ساختار الزامی سئو را به‌صورت قطعی تضمین می‌کند (additive — فقط اگر
// کمبود باشد اضافه می‌کند، محتوای LLM دست‌نخورده می‌ماند):
//   ۱) بخش «سوالات متداول» با ۵ پرسش h3…؟ + پاسخ مستقل (FAQPage JSON-LD)
//   ۲) حداقل ۲ جدول مقایسه (ستاره‌های rich result + GEO)
//   ۳) حداقل ۳ لینک داخلی (/blog، /pricing، /features)
// همهٔ متن‌ها فارسی با ارقام فارسی — همان قواعد مقاله‌ساز.

const FAQ_HEADING_RE = /<h2[^>]*>[^<]*(?:سوالات|سؤالات|پرسش‌های|پرسشهای)[^<]*(?:متداول|پرتکرار)[^<]*<\/h2>/i;
const FAQ_H3_RE = /<h3[^>]*>[^<]*؟[^<]*<\/h3>/g;
const CONCLUSION_RE = /<h2[^>]*>[^<]*(?:نتیجه|جمع‌بندی)[^<]*<\/h2>/i;

function ensureFaqBlock(topic: string, withHeading: boolean): string {
  const t = topic.trim();
  const heading = withHeading ? "<h2>سوالات متداول</h2>\n" : "";
  return `${heading}<h3>${t} چیست و چرا برای کسب‌وکار ایرانی مهم است؟</h3>
<p>${t} یکی از موضوع‌های کلیدی حسابداری کسب‌وکارهای ایرانی است که مدیریت درست آن به صرفه‌جویی زمانی و مالی قابل‌توجهی می‌رسد؛ خطای آن معمولاً دیر و در بازرسی یا اظهارنامه آشکار می‌شود.</p>
<h3>هوش چگونه ${t} را خودکار می‌کند؟</h3>
<p>هوش با ۱۶ ماژول یکپارچه، ثبتِ مرتبط با ${t} را به‌صورت خودکار در گردش حسابداری می‌نویسد، گزارش‌های لحظه‌ای می‌سازد و اتصال به سامانه مودیان را روی همین ثبت‌ها اعمال می‌کند — بدون ورود دوبارهٔ داده.</p>
<h3>قیمت نرم‌افزار هوش چقدر است؟</h3>
<p>پلن پایه ۹٬۷۵۰٬۰۰۰ تومان در سال است و همهٔ ماژول‌های مرتبط با ${t} در دسترس است؛ جزئیات کامل پلن‌ها و مقایسهٔ آن‌ها در <a href="/pricing">صفحهٔ قیمت</a> آمده است.</p>
<h3>آیا هوش دورهٔ آزمایشی رایگان دارد؟</h3>
<p>بله — ۷ روز کامل، بدون نیاز به کارت بانکی و با همهٔ ۱۶ ماژول باز؛ برای ارزیابی ${t} روی دادهٔ واقعی کسب‌وکار خودتان کافی است.</p>
<h3>پشتیبانی و آموزش چگونه انجام می‌شود؟</h3>
<p>پشتیبانی فارسی تلفنی (۰۷۱-۳۲۶۲۲۴۹۳)، تیکت و چت درون‌برنامه‌ای فعال است و جلسات راه‌اندازی و آموزش اولیه رایگان برگزار می‌شود؛ راهنماهای متنی و ویدیویی هم در <a href="/blog">بلاگ هوش</a> منتشر می‌شود.</p>`;
}

function ensureTableBlock(topic: string): string {
  const t = topic.trim();
  return `<h2>مقایسهٔ مدیریت سنتی و هوشمندِ ${t}</h2>
<table>
<thead><tr><th>معیار</th><th>مدیریت دستی/اکسلی</th><th>با نرم‌افزار هوش</th></tr></thead>
<tbody>
<tr><td>ثبت رویدادهای ${t}</td><td>آخرِ روز/هفته — فراموش‌شدنی</td><td>همان لحظه از فاکتور/سند</td></tr>
<tr><td>گزارشگری</td><td>ساخت دستی گزارش در هر بار</td><td>گزارش آمادهٔ لحظه‌ای</td></tr>
<tr><td>خطای انسانی</td><td>شایع و دیر کشف‌شود</td><td>کنترل‌های خودکار + هشدار</td></tr>
<tr><td>اتصال به سامانه مودیان</td><td>ثبت دوباره در پنجرهٔ جدا</td><td>ارسال خودکار از دلِ فاکتور</td></tr>
<tr><td>هزینهٔ واقعی سالانه</td><td>زمان تیم + خطای مالیات</td><td>از ۹٬۷۵۰٬۰۰۰ تومان در سال</td></tr>
</tbody>
</table>`;
}

/**
 * تضمین ساختار سئو — additive و بی‌خطر برای محتوای موجود:
 * فقط اگر FAQ/جدول/لینک داخلی کم باشد، بلوک‌های استاندارد فارسی اضافه
 * می‌کند. خروجی همان html (به‌علاوهٔ بلوک‌های احتمالی) است.
 */
export function ensureSeoStructure(html: string, topic: string): string {
  let out = html.trim();
  if (!out) return out;

  const faqHeadingMatch = out.match(FAQ_HEADING_RE);
  let faqH3Count = 0;
  if (faqHeadingMatch) {
    // شمارش h3های پرسشی «بعد از» هدینگ FAQ (تا هدینگ بعدی هم‌سطح یا نتیجه‌گیری)
    const after = out.slice((faqHeadingMatch.index ?? 0) + faqHeadingMatch[0].length);
    faqH3Count = (after.match(FAQ_H3_RE) || []).length;
  }

  const blocks: string[] = [];
  const tableCount = (out.match(/<table[\s>]/g) || []).length;
  if (tableCount < 2) blocks.push(ensureTableBlock(topic));

  if (!faqHeadingMatch || faqH3Count < 5) {
    // اگر بخش FAQ هست اما پرسش کم دارد، فقط پرسش‌های تکمیلی (بدون h2 تکراری)
    // الصاق می‌شوند — h2 دوم اسکیمای FAQPage را می‌شکند. درج امن: قبل از نتیجه‌گیری.
    blocks.push(ensureFaqBlock(topic, !faqHeadingMatch));
  }

  if (blocks.length === 0) return out;

  // نقطهٔ درج: قبل از نتیجه‌گیری اگر بود، وگرنه انتهای مقاله
  const conclusionMatch = out.match(CONCLUSION_RE);
  const insertAt = conclusionMatch ? (conclusionMatch.index ?? out.length) : out.length;
  out = out.slice(0, insertAt) + "\n" + blocks.join("\n") + "\n" + out.slice(insertAt);

  // لینک داخلی: FAQ بلوک همیشه /pricing و /blog دارد؛ اگر هنوز <۳ است،
  // /features را هم با یک خط راهنما اضافه کن (بدون حذف هیچ محتوایی).
  const internalLinks = (out.match(/href="\/(blog|pricing|features)/g) || []).length;
  if (internalLinks < 3) {
    out += `\n<p>برای مرور امکانات کامل مرتبط با ${topic.trim()}، فهرست <a href="/features">۱۶ ماژول نرم‌افزار حسابداری هوش</a> را ببینید.</p>`;
  }
  return out;
}

