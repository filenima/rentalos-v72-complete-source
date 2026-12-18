// Thorough validator for batch-7 — run: npx tsx scripts/rental-longform-content-v4/_validate-batch7.ts
import { LONGFORM_V4_BATCH_7 } from "./batch-7";
import { PUBLISHED_RENTAL_SLUGS, ALLOWED_V4_IMAGES, VALID_INDUSTRY_SLUGS, V4_SLUGS } from "./types";

const PUBLISHED = PUBLISHED_RENTAL_SLUGS as readonly string[];
const IMGS = ALLOWED_V4_IMAGES as readonly string[];
const INDUSTRIES = VALID_INDUSTRY_SLUGS as readonly string[];

const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf\u2e80-\u2eff\u3000-\u303f\uff01-\uff5e]/g;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, " ");
}
function countWords(html: string) {
  return stripTags(html).split(/\s+/).filter(Boolean).length;
}
function latinDigits(html: string) {
  return (stripTags(html).replace(/href="[^"]*"/g, " ").match(/[0-9]/g) || []).length;
}

let allOk = true;
for (const post of LONGFORM_V4_BATCH_7) {
  const problems: string[] = [];
  const html = post.html;

  if (!V4_SLUGS.includes(post.slug as never)) problems.push("slug not in V4_SLUGS");
  const words = countWords(html);
  if (words < 3000) problems.push("words " + words + " < 3000");
  if (words > 3800) console.log("  note: words=" + words + " (above target range, fine)");
  const h2 = (html.match(/<h2[\s>]/g) || []).length;
  if (h2 < 8) problems.push("h2=" + h2);
  const tables = (html.match(/<table[\s>]/g) || []).length;
  if (tables < 4) problems.push("tables=" + tables);
  if (/<h1[\s>]/.test(html)) problems.push("has h1");
  const faqIdx = html.indexOf("سوالات متداول");
  if (faqIdx < 0) problems.push("no FAQ heading");
  else {
    const faqH3 = (html.slice(faqIdx).match(/<h3[\s>]/g) || []).length;
    if (faqH3 < 5 || faqH3 > 7) problems.push("FAQ h3=" + faqH3);
    const beforeFaqH3 = (html.slice(0, faqIdx).match(/<h3[\s>]/g) || []).length;
    if (beforeFaqH3 > 0) problems.push("h3 outside FAQ=" + beforeFaqH3);
    const faqPart = html.slice(faqIdx);
    const qas = faqPart.split(/<h3[\s>]/).slice(1).map((s) => s.replace(/<\/h3>[\s\S]*?<p>/, " ").replace(/<\/p>[\s\S]*$/, "</p>"));
    qas.forEach((qa, i) => {
      const w = stripTags(qa).split(/\s+/).filter(Boolean).length;
      if (w < 40) problems.push("FAQ q" + (i + 1) + " answer words=" + w);
    });
  }
  const blogLinks = new Set(html.match(/href="\/blog\/([^"]+)"/g) || []);
  if (blogLinks.size < 6) problems.push("unique blog links=" + blogLinks.size);
  const bad = [...blogLinks].map((s) => s.replace('href="/blog/', "").replace('"', "")).filter((t) => !PUBLISHED.includes(t));
  if (bad.length) problems.push("bad blog links: " + bad.join(","));
  const pricing = (html.match(/href="\/pricing"/g) || []).length;
  if (pricing < 2 || pricing > 4) problems.push("pricing links=" + pricing);
  const features = (html.match(/href="\/features"/g) || []).length;
  if (features < 1) problems.push("no /features link");
  const industries = (html.match(/href="\/industries\//g) || []).length;
  if (industries < 1) problems.push("no /industries link");
  const badInd = (html.match(/href="\/industries\/([^"]+)"/g) || []).map((s) => s.replace('href="/industries/', "").replace('"', "")).filter((t) => !INDUSTRIES.includes(t));
  if (badInd.length) problems.push("bad industry slugs: " + badInd.join(","));
  const cjk = (html.match(CJK_RE) || []).length;
  if (cjk) problems.push("CJK=" + cjk);
  const emoji = (html.match(EMOJI_RE) || []).length;
  if (emoji) problems.push("emoji=" + emoji);
  if (html.includes("`")) problems.push("backtick in html");
  if (html.includes("${")) problems.push("template inject");
  const lat = latinDigits(html);
  if (lat > 5) problems.push("latin digits=" + lat);
  const imgs = html.match(/<img\s[^>]*>/g) || [];
  if (imgs.length < 1 || imgs.length > 2) problems.push("img count=" + imgs.length);
  for (const im of imgs) {
    const src = (im.match(/src="([^"]+)"/) || [])[1];
    if (!IMGS.includes(src)) problems.push("img src invalid: " + src);
    if (!/loading="lazy"/.test(im) || !/width="1200"/.test(im) || !/height="630"/.test(im) || !/alt="[^"]+"/.test(im)) problems.push("img attrs wrong: " + im);
  }
  const tagsUsed = new Set((html.match(/<\/?([a-zA-Z0-9]+)/g) || []).map((t) => t.replace(/<\/?/, "")));
  const allowed = new Set(["p","h2","h3","ul","ol","li","strong","table","thead","tbody","tr","th","td","a","img","blockquote"]);
  const badTags = [...tagsUsed].filter((t) => !allowed.has(t));
  if (badTags.length) problems.push("bad tags: " + badTags.join(","));
  if (!/Rental OS/.test(html)) problems.push("no Rental OS mention");

  // meta
  if (post.title.length > 65) problems.push("title len=" + post.title.length);
  if (post.metaTitle.length > 65) problems.push("metaTitle len=" + post.metaTitle.length);
  if (post.excerpt.length < 140 || post.excerpt.length > 175) problems.push("excerpt len=" + post.excerpt.length);
  if (post.metaDescription.length < 140 || post.metaDescription.length > 175) problems.push("metaDescription len=" + post.metaDescription.length);
  if (post.keywords.length < 8 || post.keywords.length > 12) problems.push("keywords count=" + post.keywords.length);
  const longtails = post.keywords.filter((k) => k.split(/\s+/).length >= 3).length;
  if (longtails < 4) problems.push("longtail keywords=" + longtails);
  if (post.tags.length < 6) problems.push("tags count=" + post.tags.length);
  if (!IMGS.includes(post.coverImage)) problems.push("coverImage invalid");
  if (post.relatedSlugs.length !== 3) problems.push("relatedSlugs count=" + post.relatedSlugs.length);
  const badRel = post.relatedSlugs.filter((s) => !PUBLISHED.includes(s));
  if (badRel.length) problems.push("bad relatedSlugs: " + badRel.join(","));
  if (!post.focusKeyword || post.focusKeyword.length < 3) problems.push("focusKeyword missing");

  if (problems.length) allOk = false;
  console.log((problems.length ? "FAIL  " : "OK    ") + post.slug + " — words=" + words + " h2=" + h2 + " tables=" + tables + " pricing=" + pricing + " features=" + features + " industries=" + industries + " blogLinks=" + blogLinks.size + " imgs=" + imgs.length);
  console.log("       meta: title=" + post.title.length + " metaTitle=" + post.metaTitle.length + " excerpt=" + post.excerpt.length + " metaDesc=" + post.metaDescription.length + " kw=" + post.keywords.length + " (lt=" + longtails + ") tags=" + post.tags.length);
  if (problems.length) console.log("       PROBLEMS: " + problems.join("؛ "));
}

console.log(LONGFORM_V4_BATCH_7.length === 4 ? "postCount=4 OK" : "postCount=" + LONGFORM_V4_BATCH_7.length + " (expected 4)");
console.log(allOk ? "ALL OK" : "HAS FAILURES");
