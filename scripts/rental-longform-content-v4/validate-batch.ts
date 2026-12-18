// Quick validator for batch files — run: npx tsx scripts/rental-longform-content-v4/validate-batch.ts
import fs from "node:fs";
import path from "node:path";

const file = process.argv[2] || "scripts/rental-longform-content-v4/batch-1.ts";
const src = fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

// Extract html template literals via a crude transform: turn `...` into JS strings
const htmls: { slug: string; html: string }[] = [];
const slugRe = /slug:\s*"([^"]+)"/g;
const htmlRe = /html:\s*`([\s\S]*?)`/g;
const slugs: string[] = [];
let m: RegExpExecArray | null;
while ((m = slugRe.exec(src))) slugs.push(m[1]);
let hm: RegExpExecArray | null;
while ((hm = htmlRe.exec(src))) {
  htmls.push({ slug: slugs[htmls.length] ?? ("#" + htmls.length), html: hm[1] });
}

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

const PUBLISHED = [
  "multi-branch-rental-management","rental-business-iran-market","rental-equipment-maintenance-schedule","rental-deposit-damage-management","equipment-roi-capital-efficiency","rental-contract-digital-signature","equipment-rental-calendar-reservations","rental-equipment-management-guide","generator-rental-guide-iran","scaffolding-rental-guide","manlift-forklift-rental-guide","air-compressor-rental-guide","camera-lens-rental-guide","wedding-event-equipment-rental","film-lighting-rental-guide","tent-canex-rental-guide","exhibition-decor-rental-guide","stage-sound-rental-guide","rental-pricing-strategy-guide","rental-contract-clauses-guide","deposit-guarantee-management","late-return-penalty-guide","rental-crm-guide","equipment-warehouse-management","qr-code-equipment-tracking","rental-calendar-overbooking","preventive-maintenance-rental","rental-accounting-guide","buy-vs-rent-equipment","start-rental-business-iran","seasonal-demand-rental","rental-management-reports","rental-management-mistakes","construction-machinery-rental-iran","medical-equipment-rental-guide","crane-truck-rental-guide","excavator-rental-guide-iran","concrete-pump-mixer-rental","welding-plasma-rental-guide","surveying-equipment-rental","cctv-camera-rental-guide","led-screen-rental-guide","conference-equipment-rental","simultaneous-interpretation-rental","streaming-equipment-rental","walkie-talkie-rental-guide","drone-rental-professional-guide","corporate-laptop-rental","server-network-rental-guide","printer-copier-rental-guide","office-furniture-rental-guide","event-chairs-tables-rental","espresso-machine-rental","catering-equipment-rental","home-medical-care-equipment","ac-heater-rental-guide","portable-toilet-shower-rental","agricultural-machinery-rental","laboratory-equipment-rental","rental-software-selection-guide","rental-kpi-guide","vehicle-rental-management",
];
const ALLOWED_IMGS = [
  "/images/rental-asset-roi.avif","/images/rental-camera-gear.avif","/images/rental-construction.avif","/images/rental-contract-sign.avif","/images/rental-delivery.avif","/images/rental-equipment-yard.avif","/images/rental-event.avif","/images/rental-generator.avif","/images/rental-hero-fleet.avif","/images/rental-maintenance.avif","/images/rental-medical.avif","/images/rental-qr-scan.avif","/images/crm-customers.avif","/images/inventory-warehouse.avif","/images/invoice-management.avif","/images/rental-crane-truck.avif","/images/rental-excavator.avif","/images/rental-led-screen.avif","/images/rental-conference.avif","/images/rental-laptops.avif","/images/rental-coffee.avif","/images/rental-medical-home.avif","/images/rental-toilet-trailer.avif","/images/rental-drone.avif","/images/rental-agriculture.avif","/images/rental-stage-lighting.avif","/images/rental-tools.avif","/images/rental-cleaning.avif","/images/rental-coldstorage.avif","/images/rental-safety.avif","/images/rental-podcast.avif","/images/rental-photobooth.avif","/images/rental-vr.avif","/images/rental-logistics.avif","/images/rental-tehran.avif","/images/rental-event-hall.avif","/images/rental-camera-stabilizer.avif",
];
const ALLOWED_TAGS = new Set(["p","h2","h3","ul","ol","li","strong","table","thead","tbody","tr","th","td","a","img","blockquote"]);

// also parse meta fields crudely
const metaRe = /(?:slug|title|excerpt|metaTitle|metaDescription|focusKeyword):\s*"((?:[^"\\]|\\.)*)"/g;

for (const { slug, html } of htmls) {
  const words = countWords(html);
  const problems: string[] = [];
  if (words < 3000) problems.push("words " + words + " < 3000");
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
    // FAQ answer word counts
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
  const cjk = (html.match(CJK_RE) || []).length;
  if (cjk) problems.push("CJK=" + cjk);
  const emoji = (html.match(EMOJI_RE) || []).length;
  if (emoji) problems.push("emoji=" + emoji);
  if (html.includes("`")) problems.push("backtick in html");
  if (html.includes("${")) problems.push("template inject");
  const lat = latinDigits(html);
  if (lat > 5) problems.push("latin digits=" + lat);
  // img check
  const imgs = html.match(/<img\s[^>]*>/g) || [];
  if (imgs.length < 1 || imgs.length > 2) problems.push("img count=" + imgs.length);
  for (const im of imgs) {
    const src = (im.match(/src="([^"]+)"/) || [])[1];
    if (!ALLOWED_IMGS.includes(src)) problems.push("img src invalid: " + src);
    if (!/loading="lazy"/.test(im) || !/width="1200"/.test(im) || !/height="630"/.test(im) || !/alt="[^"]+"/.test(im)) problems.push("img attrs wrong: " + im);
  }
  // tag whitelist
  const tagsUsed = new Set((html.match(/<\/?([a-zA-Z0-9]+)/g) || []).map((t) => t.replace(/<\/?/, "")));
  const badTags = [...tagsUsed].filter((t) => !ALLOWED_TAGS.has(t));
  if (badTags.length) problems.push("bad tags: " + badTags.join(","));
  // brand mention
  if (!/Rental OS/.test(html)) problems.push("no Rental OS mention");
  console.log((problems.length ? "FAIL" : "OK  ") + " " + slug + " — words=" + words + (problems.length ? " | " + problems.join("؛ ") : ""));
}

// meta fields check
const metas: Record<string, string>[] = [];
const objRe = /\{[\s\S]*?\n\};/g;
let om: RegExpExecArray | null;
while ((om = objRe.exec(src))) {
  const obj = om[0];
  const get = (k: string) => (obj.match(new RegExp(k + ':\\s*"((?:[^"\\\\]|\\\\.)*)"')) || [])[1] || "";
  metas.push({ slug: get("slug"), title: get("title"), excerpt: get("excerpt"), metaTitle: get("metaTitle"), metaDescription: get("metaDescription") });
}
for (const mt of metas) {
  const probs: string[] = [];
  if (mt.title.length > 65) probs.push("title len=" + mt.title.length);
  if (mt.metaTitle.length > 65) probs.push("metaTitle len=" + mt.metaTitle.length);
  if (mt.excerpt.length < 140 || mt.excerpt.length > 175) probs.push("excerpt len=" + mt.excerpt.length);
  if (mt.metaDescription.length < 140 || mt.metaDescription.length > 175) probs.push("metaDescription len=" + mt.metaDescription.length);
  const kwCount = (src.match(/keywords:\s*\[/g) || []).length;
  console.log((probs.length ? "META-FAIL " : "META-OK   ") + mt.slug + " | title=" + mt.title.length + " metaTitle=" + mt.metaTitle.length + " excerpt=" + mt.excerpt.length + " metaDesc=" + mt.metaDescription.length + (probs.length ? " | " + probs.join("؛ ") : ""));
}
