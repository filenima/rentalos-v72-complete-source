// ============ Validation for batch-3.ts against SPEC.md rules ============
// Run: node validate-batch-3.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const typesSrc = fs.readFileSync(path.join(dir, "types.ts"), "utf8");
const batchSrc = fs.readFileSync(path.join(dir, "batch-3.ts"), "utf8");

function extractConst(name) {
  const m = typesSrc.match(new RegExp("export const " + name + " = \\[([\\s\\S]*?)\\] as const"));
  if (!m) throw new Error("cannot extract " + name);
  return eval("[" + m[1] + "]");
}

const PUBLISHED = extractConst("PUBLISHED_RENTAL_SLUGS");
const ALLOWED_IMAGES = extractConst("ALLOWED_V4_IMAGES");
const INDUSTRIES = extractConst("VALID_INDUSTRY_SLUGS");
const V4_SLUGS = extractConst("V4_SLUGS");

// --- load batch ---
const cleaned = batchSrc
  .replace(/import type[^;]+;/, "")
  .replace(/export const (LONGFORM_V4_BATCH_3): RentalLongformSpecV4\[\] =/, "const $1 =");
const BATCH = eval(cleaned + "\nLONGFORM_V4_BATCH_3");

const ALLOWED_TAGS = new Set(["p","h2","h3","ul","ol","li","strong","table","thead","tbody","tr","th","td","a","img","blockquote"]);
const PERSIAN = /[\u0600-\u06FF]/;
const EXPECTED_ORDER = ["safety-fire-equipment-rental","gimbal-stabilizer-rental-guide","podcast-studio-rental-guide","vr-event-technology-rental"];

let allOk = true;
const problems = [];
const summary = [];

function fail(slug, msg) { allOk = false; problems.push("[" + slug + "] " + msg); }
function stripTags(html) { return html.replace(/<[^>]*>/g, " "); }

function countPersianWords(text) {
  return text.split(/\s+/).filter((t) => PERSIAN.test(t)).length;
}

console.log("posts:", BATCH.length, "| order ok:", JSON.stringify(BATCH.map((p) => p.slug)) === JSON.stringify(EXPECTED_ORDER));
if (BATCH.length !== 4) fail("BATCH", "expected 4 posts, got " + BATCH.length);
if (JSON.stringify(BATCH.map((p) => p.slug)) !== JSON.stringify(EXPECTED_ORDER)) fail("BATCH", "slug order mismatch");

for (const post of BATCH) {
  const s = post.slug;
  const html = post.html;

  // metadata
  if (!V4_SLUGS.includes(s)) fail(s, "slug not in V4_SLUGS");
  if (post.title.length > 65) fail(s, "title too long: " + post.title.length);
  if (post.metaTitle.length > 65) fail(s, "metaTitle too long: " + post.metaTitle.length);
  if (post.excerpt.length < 140 || post.excerpt.length > 175) fail(s, "excerpt len " + post.excerpt.length);
  if (post.metaDescription.length < 140 || post.metaDescription.length > 175) fail(s, "metaDescription len " + post.metaDescription.length);
  if (post.keywords.length < 8 || post.keywords.length > 12) fail(s, "keywords count " + post.keywords.length);
  const longtail = post.keywords.filter((k) => k.trim().split(/\s+/).length >= 3).length;
  if (longtail < 4) fail(s, "longtail keywords only " + longtail);
  if (post.tags.length < 6) fail(s, "tags count " + post.tags.length);
  if (!post.tags.every((t) => PERSIAN.test(t))) fail(s, "non-Persian tag present");
  if (!ALLOWED_IMAGES.includes(post.coverImage)) fail(s, "coverImage not allowed: " + post.coverImage);
  if (post.relatedSlugs.length !== 3) fail(s, "relatedSlugs != 3");
  if (!post.relatedSlugs.every((r) => PUBLISHED.includes(r))) fail(s, "relatedSlugs has unpublished slug");

  // raw safety
  if (html.includes("`")) fail(s, "backtick inside html");
  if (html.includes("${")) fail(s, "dollar-brace inside html");
  const emoji = html.match(/\p{Extended_Pictographic}/u);
  if (emoji) fail(s, "emoji found: " + JSON.stringify(emoji[0]));
  const cjk = html.match(/[\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uFF01-\uFF60]/);
  if (cjk) fail(s, "CJK char found: " + JSON.stringify(cjk[0]));

  // headings / tables
  const h2count = (html.match(/<h2>/g) || []).length;
  if (h2count < 8) fail(s, "h2 count " + h2count);
  if (/<h1/.test(html)) fail(s, "h1 present");
  const tables = html.match(/<table>[\s\S]*?<\/table>/g) || [];
  if (tables.length < 4) fail(s, "table count " + tables.length);
  tables.forEach((t, i) => {
    if (!t.includes("<thead>") || !t.includes("<tbody>")) fail(s, "table " + (i + 1) + " missing thead/tbody");
    const rows = (t.match(/<tr>/g) || []).length;
    if (rows < 3) fail(s, "table " + (i + 1) + " has only " + rows + " rows");
  });

  // FAQ
  const faqIdx = html.indexOf("سوالات متداول");
  if (faqIdx === -1) fail(s, "FAQ heading text missing");
  const faqH2 = (html.slice(0, faqIdx + 40).match(/<h2>[^<]*$/)) || (html.slice(Math.max(0, faqIdx - 10), faqIdx + 10).includes("<h2>"));
  if (!faqH2) fail(s, "FAQ term not inside h2");
  const afterFaq = html.slice(faqIdx);
  const faqH3s = (afterFaq.match(/<h3>/g) || []).length;
  if (faqH3s < 5 || faqH3s > 7) fail(s, "FAQ h3 count " + faqH3s);
  const qaRegex = /<h3>[\s\S]*?<\/h3>([\s\S]*?)(?=<h3>|<\/table>|$)/g;
  let qm;
  let qi = 0;
  while ((qm = qaRegex.exec(afterFaq)) !== null) {
    qi++;
    const wc = countPersianWords(stripTags(qm[1]));
    if (wc < 40) fail(s, "FAQ answer " + qi + " too short: " + wc + " words");
  }

  // links
  const hrefs = [...html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
  const blogLinks = [...new Set(hrefs.filter((h) => h.startsWith("/blog/")))];
  if (blogLinks.length < 6) fail(s, "unique blog links " + blogLinks.length);
  blogLinks.forEach((l) => {
    if (!PUBLISHED.includes(l.replace("/blog/", ""))) fail(s, "blog link not published: " + l);
  });
  const pricingCount = hrefs.filter((h) => h === "/pricing").length;
  if (pricingCount < 2 || pricingCount > 4) fail(s, "pricing links " + pricingCount);
  if (!hrefs.includes("/features")) fail(s, "no /features link");
  const industryLinks = hrefs.filter((h) => h.startsWith("/industries/"));
  if (!industryLinks.some((h) => INDUSTRIES.includes(h.replace("/industries/", "")))) fail(s, "no valid industry link");
  // hrefs must start with /
  hrefs.forEach((h) => { if (!h.startsWith("/")) fail(s, "href does not start with /: " + h); });

  // images
  const imgs = [...html.matchAll(/<img ([^>]*)>/g)].map((m) => m[1]);
  if (imgs.length < 1 || imgs.length > 2) fail(s, "img count " + imgs.length);
  imgs.forEach((attrs) => {
    const srcM = attrs.match(/^src="([^"]+)" alt="[^"]+" loading="lazy" width="1200" height="630"$/);
    if (!srcM) fail(s, "img attrs malformed: " + attrs.slice(0, 80));
    else if (!ALLOWED_IMAGES.includes(srcM[1])) fail(s, "img src not allowed: " + srcM[1]);
  });

  // allowed tags only
  const tagNames = [...new Set([...html.matchAll(/<\/?([a-zA-Z0-9]+)/g)].map((m) => m[1].toLowerCase()))];
  tagNames.forEach((t) => { if (!ALLOWED_TAGS.has(t)) fail(s, "disallowed tag: " + t); });
  // <a> must have only href
  const badA = html.match(/<a (?!href=")[^>]*>/);
  if (badA) fail(s, "a tag with non-href first attr");
  if (/<a href="[^"]*" [a-zA-Z]/.test(html)) fail(s, "a tag with extra attributes");

  // latin digits in visible text
  const visible = stripTags(html);
  const latinDigits = (visible.match(/[0-9]/g) || []).length;
  if (latinDigits > 5) fail(s, "latin digits in visible text: " + latinDigits);

  // word count
  const words = countPersianWords(visible);
  if (words < 3000) fail(s, "word count " + words + " < 3000");

  summary.push({ slug: s, words, h2: h2count, tables: tables.length, faqH3: faqH3s, blogLinks: blogLinks.length, pricing: pricingCount, kb: Math.round(html.length / 102.4) / 10 });
}

console.table ? console.table(summary) : console.log(summary);
console.log("--------------------------------------------------");
if (allOk) console.log("ALL CHECKS PASSED");
else { console.log("PROBLEMS (" + problems.length + "):"); problems.forEach((p) => console.log(" - " + p)); }
process.exit(allOk ? 0 : 1);
