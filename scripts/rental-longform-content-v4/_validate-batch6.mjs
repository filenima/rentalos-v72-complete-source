// Comprehensive validator for batch-6.ts against SPEC rules
import fs from "fs";

const DIR = "/home/z/my-project/scripts/rental-longform-content-v4";

// --- transform TS to JS ---
const ts = fs.readFileSync(DIR + "/batch-6.ts", "utf8");
const js = ts
  .replace(/import type[^;]+;/, "")
  .replace(/: RentalLongformSpecV4\[\]/, "");
fs.writeFileSync(DIR + "/_batch6-parsed.mjs", js, "utf8");
const { LONGFORM_V4_BATCH_6 } = await import(DIR + "/_batch6-parsed.mjs");

// --- constants from types.ts ---
const typesSrc = fs.readFileSync(DIR + "/types.ts", "utf8");
const grab = (name) => {
  const m = typesSrc.match(new RegExp("export const " + name + " = \\[([\\s\\S]*?)\\] as const"));
  return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
};
const PUBLISHED = grab("PUBLISHED_RENTAL_SLUGS");
const ALLOWED_IMAGES = grab("ALLOWED_V4_IMAGES");
const INDUSTRIES = grab("VALID_INDUSTRY_SLUGS");
const V4SLUGS = grab("V4_SLUGS");

const EXPECTED = ["quotation-automation-rental", "moadian-invoicing-rental", "rental-tax-deductions-guide", "delivery-logistics-rental-guide"];

const ALLOWED_TAGS = new Set(["p","h2","h3","ul","ol","li","strong","table","thead","tbody","tr","th","td","a","img","blockquote"]);
const PERSIAN = /[\u0600-\u06FF\u0750-\u077F]/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}]/u;
const CJK = /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/;

const words = (s) => s.split(/\s+/).filter((t) => t.length > 0);
const persianWords = (s) => words(s).filter((t) => PERSIAN.test(t));

let allOk = true;
const fail = (slug, msg) => { allOk = false; console.log("  FAIL [" + slug + "] " + msg); };

console.log("posts:", LONGFORM_V4_BATCH_6.length, "| order ok:", JSON.stringify(LONGFORM_V4_BATCH_6.map(p => p.slug)) === JSON.stringify(EXPECTED));

for (const post of LONGFORM_V4_BATCH_6) {
  const s = post.slug;
  console.log("\n=== " + s + " ===");

  if (!V4SLUGS.includes(s)) fail(s, "slug not in V4_SLUGS");
  if (post.title.length > 65) fail(s, "title length " + post.title.length);
  if (post.metaTitle.length > 65) fail(s, "metaTitle length " + post.metaTitle.length);
  console.log("  lens: title=" + post.title.length + " metaTitle=" + post.metaTitle.length + " excerpt=" + post.excerpt.length + " metaDesc=" + post.metaDescription.length);
  if (post.excerpt.length < 140 || post.excerpt.length > 175) fail(s, "excerpt length " + post.excerpt.length);
  if (post.metaDescription.length < 140 || post.metaDescription.length > 175) fail(s, "metaDescription length " + post.metaDescription.length);
  if (post.keywords.length < 8 || post.keywords.length > 12) fail(s, "keywords count " + post.keywords.length);
  const longtail = post.keywords.filter((k) => k.trim().split(/\s+/).length >= 3);
  if (longtail.length < 4) fail(s, "longtail keywords " + longtail.length);
  if (post.tags.length < 6) fail(s, "tags count " + post.tags.length);
  if (!ALLOWED_IMAGES.includes(post.coverImage)) fail(s, "coverImage not allowed");
  if (post.relatedSlugs.length !== 3) fail(s, "relatedSlugs count " + post.relatedSlugs.length);
  for (const r of post.relatedSlugs) if (!PUBLISHED.includes(r)) fail(s, "relatedSlug not published: " + r);

  const html = post.html;
  if (html.includes("`")) fail(s, "backtick in html");
  if (html.includes("${")) fail(s, "template literal interpolation in html");
  if (EMOJI.test(html)) fail(s, "emoji in html");
  if (CJK.test(html)) fail(s, "CJK in html");
  if (!/Rental OS/.test(html)) fail(s, "no Rental OS mention");

  const tagNames = new Set([...html.matchAll(/<\/?([a-zA-Z0-9]+)/g)].map((m) => m[1].toLowerCase()));
  for (const t of tagNames) if (!ALLOWED_TAGS.has(t)) fail(s, "disallowed tag: " + t);
  if (/<h1[\s>]/i.test(html)) fail(s, "h1 present");

  const h2s = [...html.matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map((m) => m[1].trim());
  if (h2s.length < 8) fail(s, "h2 count " + h2s.length);

  const tables = [...html.matchAll(/<table>([\s\S]*?)<\/table>/g)].map((m) => m[1]);
  const goodTables = tables.filter((t) => t.includes("<thead>") && t.includes("<tbody>"));
  if (goodTables.length < 4) fail(s, "tables with thead/tbody " + goodTables.length);

  const faqIdx = h2s.findIndex((h) => h.includes("سوالات متداول"));
  if (faqIdx === -1) fail(s, "FAQ h2 missing");
  if (faqIdx !== -1) {
    const pos = html.indexOf("</h2>", html.indexOf(h2s[faqIdx]));
    const after = html.slice(pos);
    const faqH3s = [...after.matchAll(/<h3>([\s\S]*?)<\/h3>/g)];
    if (faqH3s.length < 5 || faqH3s.length > 7) fail(s, "FAQ h3 count " + faqH3s.length);
    let cursor = pos;
    for (const m of faqH3s) {
      const qStart = after.indexOf(m[0], cursor - pos);
      const ansStart = qStart + m[0].length;
      const nextH = after.slice(ansStart).search(/<h[23][\s>]/);
      const ansHtml = after.slice(ansStart, nextH === -1 ? undefined : ansStart + nextH);
      const ansText = ansHtml.replace(/<[^>]+>/g, " ");
      const wc = persianWords(ansText).length;
      if (wc < 40) fail(s, "FAQ answer too short (" + wc + "): " + m[1].slice(0, 40));
      cursor = pos + ansStart + (nextH === -1 ? 0 : nextH);
    }
  }

  const hrefs = [...html.matchAll(/<a href="([^"]+)">/g)].map((m) => m[1]);
  for (const h of hrefs) if (!h.startsWith("/")) fail(s, "non-root href " + h);
  const blogLinks = hrefs.filter((h) => /^\/blog\//.test(h));
  const uniqueBlog = [...new Set(blogLinks)];
  if (uniqueBlog.length < 6) fail(s, "unique blog links " + uniqueBlog.length);
  for (const h of uniqueBlog) {
    const slug = h.replace("/blog/", "");
    if (!PUBLISHED.includes(slug)) fail(s, "blog slug not published: " + slug);
  }
  const pricing = hrefs.filter((h) => h === "/pricing").length;
  if (pricing < 2 || pricing > 4) fail(s, "pricing links " + pricing);
  if (!hrefs.includes("/features")) fail(s, "no /features link");
  const indLinks = hrefs.filter((h) => h.startsWith("/industries/"));
  const indOk = indLinks.some((h) => INDUSTRIES.includes(h.replace("/industries/", "")));
  if (!indOk) fail(s, "no valid industry link");

  const imgs = [...html.matchAll(/<img ([^>]+)>/g)].map((m) => m[0]);
  if (imgs.length < 1 || imgs.length > 2) fail(s, "img count " + imgs.length);
  for (const im of imgs) {
    const mSrc = im.match(/src="([^"]+)"/);
    if (!mSrc || !ALLOWED_IMAGES.includes(mSrc[1])) fail(s, "img src not allowed: " + (mSrc && mSrc[1]));
    const re = /^<img src="\/images\/[a-z0-9-]+\.avif" alt="[^"]+" loading="lazy" width="1200" height="630">$/;
    if (!re.test(im)) fail(s, "img attribute pattern mismatch: " + im.slice(0, 80));
  }

  const aTags = [...html.matchAll(/<a ([^>]+)>/g)].map((m) => m[1]);
  for (const at of aTags) if (!/^href="[^"]+"$/.test(at)) fail(s, "a tag extra attrs: " + at);
  for (const t of ["p","h2","h3","ul","ol","li","strong","table","thead","tbody","tr","th","td","blockquote"]) {
    if (new RegExp("<" + t + "[ \\t]", "i").test(html)) fail(s, "attributes on " + t);
  }

  const text = html.replace(/<[^>]+>/g, " ");
  const totalW = words(text).length;
  const faW = persianWords(text).length;
  console.log("  total tokens:", totalW, "| persian tokens:", faW);
  if (faW < 3000) fail(s, "persian words below 3000: " + faW);

  const lat = text.match(/[0-9]/g);
  if (lat && lat.length > 0) fail(s, "latin digits " + lat.length + " e.g. " + text.substr(Math.max(0, text.search(/[0-9]/)) - 10, 30));
  const altTexts = [...html.matchAll(/alt="([^"]*)"/g)].map((m) => m[1]).join(" ");
  const latAlt = altTexts.match(/[0-9]/g);
  if (latAlt && latAlt.length > 0) fail(s, "latin digits in alt");

  console.log("  h2:", h2s.length, "| tables:", goodTables.length, "| blogLinks:", uniqueBlog.length, "| pricing:", pricing, "| imgs:", imgs.length, "| html chars:", html.length);
}

console.log("\n" + (allOk ? "ALL CHECKS PASSED" : "SOME CHECKS FAILED"));
