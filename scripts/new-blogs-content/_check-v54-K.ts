// _check-v54-K.ts — اعتبارسنجی بچ K (راهنمای عمومی، سکافلد، جرثقیل، جوش، نمایشگاهی، اداری)
import { V54_K } from "./v54-batch-K";

const POOL = [
  "rental-equipment-management-guide",
  "rental-software-selection-guide",
  "construction-machinery-rental-iran",
  "aerial-work-platform-rental-guide",
  "rental-deposit-damage-management",
  "equipment-rental-calendar-reservations",
  "rental-kpi-metrics-guide",
  "equipment-warehouse-management",
];
const ALLOWED_LINK = new Set<string>([
  "/pricing",
  "/features",
  "/industries",
  "/roi-calculator",
  "/compare",
  "/tutorials",
]);
POOL.forEach((s) => ALLOWED_LINK.add("/blog/" + s));

const CATEGORY: Record<string, string> = {
  "rental-software-general-guide": "مدیریت اجاره",
  "scaffolding-rental-software": "اجاره تجهیزات",
  "crane-rental-software": "اجاره تجهیزات",
  "welding-rental-software": "اجاره تجهیزات",
  "exhibition-decor-rental-software": "اجاره تجهیزات",
  "office-equipment-rental-software": "اجاره تجهیزات",
};

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;
const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf\u2e80-\u2eff\u3000-\u303f\uff01-\uff5e]/g;

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ");
}
function words(s: string): number {
  return stripTags(s).split(/\s+/).filter(Boolean).length;
}
function latinDigitsInText(html: string): string[] {
  return html
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter((w) => /[0-9]/.test(w));
}
function englishWords(html: string): string[] {
  const text = stripTags(html).replace(/[^A-Za-z\s]/g, " ");
  return text
    .split(/\s+/)
    .filter((w) => w.length > 0 && !["Rental", "OS"].includes(w));
}

let fail = 0;
function chk(cond: boolean, msg: string, ctx: string) {
  if (!cond) {
    fail++;
    console.log(`  ✗ [${ctx}] ${msg}`);
  }
}

if (V54_K.length !== 6) {
  console.log(`✗ تعداد مقالات: ${V54_K.length} (باید ۶ باشد)`);
  fail++;
}

for (const a of V54_K) {
  const ctx = a.slug;
  console.log(`\n=== ${ctx} ===`);
  const allText = [
    a.title,
    a.excerpt,
    a.metaDescription,
    ...a.keywords,
    ...a.intro,
    ...a.sections,
    ...a.faq.map((f) => f.q + " " + f.a),
    ...a.conclusion,
  ].join("\n");

  const wc =
    a.intro.reduce((n, p) => n + words(p), 0) +
    a.sections.reduce((n, p) => n + words(p), 0) +
    a.faq.reduce((n, f) => n + words(f.q) + words(f.a), 0) +
    a.conclusion.reduce((n, p) => n + words(p), 0);
  console.log(`  words: ${wc}`);
  chk(wc >= 3100, `کلمات ${wc} < ۳۱۰۰`, ctx);

  const forbidden: Array<[RegExp, string]> = [
    [/هوش/, "واژهٔ «هوش»"],
    [/افق/, "واژهٔ «افق»"],
    [/پلاس/, "واژهٔ «پلاس»"],
    [/hooshhesab/i, "hooshhesab"],
    [/ofogh/i, "ofogh"],
  ];
  for (const [re, name] of forbidden) {
    if (re.test(allText)) {
      fail++;
      console.log(`  ✗ [${ctx}] کلمهٔ ممنوع «${name}» یافت شد`);
    }
  }

  const badDigits = latinDigitsInText(allText);
  chk(badDigits.length === 0, `ارقام لاتین در متن: ${badDigits.slice(0, 5).join(", ")}`, ctx);
  const eng = englishWords(allText);
  chk(eng.length === 0, `واژهٔ انگلیسی در متن: ${eng.slice(0, 5).join(", ")}`, ctx);
  chk(!CJK_RE.test(allText), "کاراکتر چینی", ctx);
  CJK_RE.lastIndex = 0;
  chk(!EMOJI_RE.test(allText), "ایموجی", ctx);
  chk(!/<h1/i.test(allText), "تگ h1", ctx);
  chk(!/style\s*=/i.test(allText), "استایل درون‌خطی", ctx);

  chk(a.intro.length >= 2 && a.intro.length <= 3, `intro ${a.intro.length}`, ctx);
  chk(a.sections.length >= 9 && a.sections.length <= 11, `sections ${a.sections.length}`, ctx);
  chk(a.conclusion.length === 2, `conclusion ${a.conclusion.length}`, ctx);
  chk(a.faq.length >= 6 && a.faq.length <= 7, `faq ${a.faq.length}`, ctx);
  chk(a.keywords.length >= 8 && a.keywords.length <= 12, `keywords ${a.keywords.length}`, ctx);

  a.sections.forEach((s, i) => {
    chk(/^<h2>/.test(s), `بخش ${i + 1} با h2 شروع نمی‌شود`, ctx);
    const pCount = (s.match(/<p>/g) || []).length;
    chk(pCount >= 2 && pCount <= 4, `بخش ${i + 1} پاراگراف‌ها: ${pCount}`, ctx);
  });

  const tables = a.sections.filter((s) => s.includes("<table>"));
  chk(tables.length >= 1, `تعداد جدول: ${tables.length}`, ctx);
  tables.forEach((t, i) => {
    chk(t.includes("<thead>") && t.includes("<tbody>"), `جدول ${i + 1} thead/tbody ندارد`, ctx);
    const rows = (t.match(/<tr>/g) || []).length - 1;
    chk(rows >= 4, `جدول ${i + 1} ردیف‌های داده: ${rows}`, ctx);
  });

  const ulCount = a.sections.filter((s) => s.includes("<ul>")).length;
  chk(ulCount >= 2 && ulCount <= 3, `تعداد ul: ${ulCount}`, ctx);

  a.faq.forEach((f, i) => {
    const w = words(f.a);
    chk(w >= 60 && w <= 120, `پاسخ faq ${i + 1}: ${w} کلمه`, ctx);
  });

  const sectionText = a.sections.join("\n");
  const hrefs = [...sectionText.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  const uniq = [...new Set(hrefs)];
  chk(hrefs.length >= 6 && hrefs.length <= 10, `لینک‌های داخلی در بخش‌ها: ${hrefs.length}`, ctx);
  chk(uniq.length >= 6, `لینک‌های یکتا: ${uniq.length}`, ctx);
  for (const h of uniq) {
    chk(ALLOWED_LINK.has(h), `لینک غیرمجاز: ${h}`, ctx);
  }

  [...a.intro.join(" ").matchAll(/href="([^"]+)"/g)].forEach((m) =>
    chk(ALLOWED_LINK.has(m[1]), `لینک غیرمجاز در intro: ${m[1]}`, ctx)
  );

  chk(a.relatedSlugs.length === 3, `relatedSlugs: ${a.relatedSlugs.length}`, ctx);
  for (const s of a.relatedSlugs) chk(POOL.includes(s), `relatedSlugs نامعتبر: ${s}`, ctx);
  chk(new Set(a.relatedSlugs).size === 3, "relatedSlugs تکراری", ctx);

  chk(a.title.length <= 65, `طول عنوان: ${a.title.length}`, ctx);
  console.log(
    `  excerpt: ${a.excerpt.length} chars | meta: ${a.metaDescription.length} chars | title: ${a.title.length}`
  );
  chk(a.excerpt.length >= 150 && a.excerpt.length <= 160, `طول excerpt: ${a.excerpt.length}`, ctx);
  chk(
    a.metaDescription.length >= 150 && a.metaDescription.length <= 165,
    `طول meta: ${a.metaDescription.length}`,
    ctx
  );

  chk(a.cluster === "vertical", `cluster: ${a.cluster}`, ctx);
  chk(a.category === CATEGORY[a.slug], `category: ${a.category} (انتظار ${CATEGORY[a.slug]})`, ctx);
  chk(a.focusKeyword.length > 3, "focusKeyword ندارد", ctx);
}

console.log(fail === 0 ? "\n✅ همهٔ بررسی‌ها موفق" : `\n❌ ${fail} خطا`);
process.exit(fail === 0 ? 0 : 1);
