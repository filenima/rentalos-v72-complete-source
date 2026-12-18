// Final strict audit for batch 10 — run: bun scripts/rental-longform-content-v4/audit-batch-10.ts
import { LONGFORM_V4_BATCH_10 } from "./batch-10";
import { PUBLISHED_RENTAL_SLUGS, ALLOWED_V4_IMAGES, V4_SLUGS, VALID_INDUSTRY_SLUGS, type RentalLongformSpecV4 } from "./types";

const PUBLISHED = new Set<string>(PUBLISHED_RENTAL_SLUGS);
const ALLOWED_IMGS = new Set<string>(ALLOWED_V4_IMAGES);
const V4 = new Set<string>(V4_SLUGS);
const INDUSTRIES = new Set<string>(VALID_INDUSTRY_SLUGS);
const ALLOWED_TAGS = new Set(["p", "h2", "h3", "ul", "ol", "li", "strong", "table", "thead", "tbody", "tr", "th", "td", "a", "img", "blockquote"]);
const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf\u2e80-\u2eff\u3000-\u303f\uff01-\uff5e]/g;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, " ");
}
function countWords(html: string) {
  return stripTags(html).split(/\s+/).filter(Boolean).length;
}

let totalFail = 0;
console.log("batch length:", LONGFORM_V4_BATCH_10.length);

const EXPECTED_ORDER = [
  "ahvaz-industrial-rental-guide",
  "qom-ceremony-rental-guide",
  "yazd-mining-rental-guide",
  "kerman-mining-rental-guide",
];
const CITY_LINKS: Record<string, string> = {
  "ahvaz-industrial-rental-guide": "/cities/ahvaz",
  "qom-ceremony-rental-guide": "/cities/qom",
  "yazd-mining-rental-guide": "/cities/yazd",
  "kerman-mining-rental-guide": "/cities/kerman",
};

LONGFORM_V4_BATCH_10.forEach((p: RentalLongformSpecV4, idx: number) => {
  const probs: string[] = [];
  if (!V4.has(p.slug)) probs.push("slug not in V4_SLUGS");
  if (p.slug !== EXPECTED_ORDER[idx]) probs.push("order mismatch");
  if (CITY_LINKS[p.slug] && !p.html.includes('href="' + CITY_LINKS[p.slug] + '"')) probs.push("missing city link " + CITY_LINKS[p.slug]);

  const words = countWords(p.html);
  if (words < 3000) probs.push("words=" + words);
  if (words > 9000) probs.push("words too high=" + words);
  if (p.title.length > 65) probs.push("title len=" + p.title.length);
  if (p.metaTitle.length > 65) probs.push("metaTitle len=" + p.metaTitle.length);
  if (p.excerpt.length < 140 || p.excerpt.length > 175) probs.push("excerpt len=" + p.excerpt.length);
  if (p.metaDescription.length < 140 || p.metaDescription.length > 175) probs.push("metaDescription len=" + p.metaDescription.length);
  if (p.keywords.length < 8 || p.keywords.length > 12) probs.push("keywords=" + p.keywords.length);
  const longtail = p.keywords.filter((k) => k.trim().split(/\s+/).length >= 3).length;
  if (longtail < 4) probs.push("longtail keywords=" + longtail);
  if (p.tags.length < 6) probs.push("tags=" + p.tags.length);
  if (p.relatedSlugs.length !== 3) probs.push("relatedSlugs=" + p.relatedSlugs.length);
  p.relatedSlugs.forEach((s) => { if (!PUBLISHED.has(s)) probs.push("bad relatedSlug: " + s); });
  if (!ALLOWED_IMGS.has(p.coverImage)) probs.push("bad coverImage");

  const html = p.html;
  if (/<h1[\s>]/.test(html)) probs.push("has h1");
  const h2s = html.match(/<h2[^>]*>[\s\S]*?<\/h2>/g) || [];
  if (h2s.length < 8) probs.push("h2=" + h2s.length);
  const tables = (html.match(/<table[\s>]/g) || []).length;
  if (tables < 4) probs.push("tables=" + tables);
  const tableBlocks = html.match(/<table>[\s\S]*?<\/table>/g) || [];
  tableBlocks.forEach((t, i) => { if (!/<thead>[\s\S]*?<\/thead>/.test(t) || !/<tbody>[\s\S]*?<\/tbody>/.test(t)) probs.push("table " + (i + 1) + " missing thead/tbody"); });
  const faqH2 = h2s.find((h) => h.includes("سوالات متداول"));
  if (!faqH2) probs.push("FAQ h2 missing");
  const faqIdx = html.indexOf(faqH2 || "");
  const faqH3s = (html.slice(faqIdx).match(/<h3[\s>]/g) || []).length;
  if (faqH3s < 5 || faqH3s > 7) probs.push("FAQ h3=" + faqH3s);
  const afterFaq = html.slice(faqIdx);
  const qaPairs = afterFaq.split(/<h3[\s>]/).slice(1).map((seg) => {
    const pm = seg.match(/<p>[\s\S]*?<\/p>/);
    return pm ? countWords(pm[0]) : 0;
  });
  qaPairs.forEach((w, i) => { if (w < 40) probs.push("FAQ answer " + (i + 1) + " words=" + w); });

  const blogHrefs = [...new Set(html.match(/href="\/blog\/([^"]+)"/g) || [])].map((s) => s.replace('href="/blog/', "").replace('"', ""));
  if (blogHrefs.length < 6) probs.push("unique blog links=" + blogHrefs.length);
  blogHrefs.forEach((t) => { if (!PUBLISHED.has(t)) probs.push("bad blog link: " + t); });
  const pricing = (html.match(/href="\/pricing"/g) || []).length;
  if (pricing < 2 || pricing > 4) probs.push("pricing=" + pricing);
  const features = (html.match(/href="\/features"/g) || []).length;
  if (features < 1) probs.push("features=0");
  const industryLinks = [...html.matchAll(/href="\/industries\/([^"]+)"/g)].map((m) => m[1]);
  if (industryLinks.length < 1) probs.push("no industries link");
  industryLinks.forEach((s) => { if (!INDUSTRIES.has(s)) probs.push("bad industry slug: " + s); });

  const imgs = html.match(/<img\s[^>]*>/g) || [];
  if (imgs.length < 1 || imgs.length > 2) probs.push("img count=" + imgs.length);
  imgs.forEach((im) => {
    const src = (im.match(/src="([^"]+)"/) || [])[1];
    if (!ALLOWED_IMGS.has(src)) probs.push("img src not allowed: " + src);
    const attrRe = /^<img src="[^"]+" alt="[^"]+" loading="lazy" width="1200" height="630">$/;
    if (!attrRe.test(im)) probs.push("img attr order/format wrong: " + im);
  });

  if ((html.match(CJK_RE) || []).length) probs.push("CJK chars");
  if ((html.match(EMOJI_RE) || []).length) probs.push("emoji");
  if (html.includes("`")) probs.push("backtick");
  if (html.includes("${")) probs.push("template literal injection");
  const latinDigits = (stripTags(html).match(/[0-9]/g) || []).length;
  if (latinDigits > 5) probs.push("latin digits=" + latinDigits);

  const tagsUsed = new Set((html.match(/<\/?([a-zA-Z0-9]+)/g) || []).map((t) => t.replace(/<\/?/, "")));
  [...tagsUsed].forEach((t) => { if (!ALLOWED_TAGS.has(t)) probs.push("bad tag: " + t); });
  const aTags = html.match(/<a\s[^>]*>/g) || [];
  aTags.forEach((a) => { if (!/^<a href="\/[^"]*">$/.test(a)) probs.push("bad a tag: " + a); });

  if (!html.includes("Rental OS")) probs.push("no Rental OS mention");
  const firstTags = html.match(/<(p|h2|h3|ul|ol|table|img|blockquote)[\s>]/g) || [];
  if (!firstTags[0]?.startsWith("<p") || !firstTags[1]?.startsWith("<p")) probs.push("first two blocks are not paragraphs");

  if (probs.length) { totalFail++; console.log("FAIL", p.slug, "| words=" + words, "|", probs.join("؛ ")); }
  else console.log("OK  ", p.slug, "| words=" + words, "| h2=" + h2s.length, "| tables=" + tables, "| FAQ=" + faqH3s, "| blogLinks=" + blogHrefs.length, "| pricing=" + pricing, "| features=" + features, "| industries=" + industryLinks.join(","), "| imgs=" + imgs.length, "| keywords=" + p.keywords.length, "(LT" + longtail + ")", "| tags=" + p.tags.length, "| title=" + p.title.length, "| metaTitle=" + p.metaTitle.length, "| excerpt=" + p.excerpt.length, "| metaDesc=" + p.metaDescription.length);
});

console.log(totalFail === 0 ? "\nALL PASS" : "\n" + totalFail + " POSTS FAILED");
process.exit(totalFail === 0 ? 0 : 1);
