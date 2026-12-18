// Verification script for v54-batch-D.ts
import { V54_D } from "./v54-batch-D";

const FORBIDDEN = ["افق پلاس", "هوش حساب", "هوش‌حساب", "هوشمندی", "هوشمندانه", "hooshhesab", "ofogh", "هلو", "سپیدار", "راهکاران سیستم", "ژیار"];
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;
const allowedPaths = ["/pricing", "/features", "/industries", "/roi-calculator", "/compare", "/tutorials"];
const pool = [
  "construction-machinery-rental-iran", "tehran-construction-rental-guide", "karaj-construction-rental-guide",
  "sound-light-rental-events", "festival-stage-production-rental", "professional-camera-rental-guide",
  "film-production-complete-rental", "power-backup-energy-rental-guide", "rental-equipment-management-guide",
];

function countWords(html: string): number {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
}
function latinDigits(s: string): number {
  return (s.replace(/<[^>]+>/g, " ").replace(/href="[^"]*"/g, " ").match(/[0-9]/g) || []).length;
}
function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, " ");
}

let fail = 0;
for (const a of V54_D) {
  console.log("\n========== " + a.slug + " ==========");
  const all = [...a.intro, ...a.sections];
  const fullText = stripTags(all.join(" ") + " " + a.faq.map((f) => f.q + " " + f.a).join(" ") + " " + a.conclusion.join(" "));
  const words = countWords(a.intro.join(" ")) + countWords(a.sections.join(" ")) + countWords(a.faq.map((f) => f.q + " " + f.a).join(" ")) + countWords(a.conclusion.join(" "));

  // checks
  const titleLen = [...a.title].length;
  const excLen = [...a.excerpt].length;
  const metaLen = [...a.metaDescription].length;
  const kwCount = a.keywords.length;
  const secCount = a.sections.length;
  const faqCount = a.faq.length;
  const faqWordRange = a.faq.map((f) => [countWords(f.a)]);
  const tables = (a.sections.join(" ").match(/<table>/g) || []).length;
  const tableRows = a.sections.map((s) => (s.match(/<tr>/g) || []).length - (s.match(/<th/g) || []).length ? (s.match(/<tr>/g) || []).length - (s.match(/<tr><th/g) || []).length : 0);
  const uls = (a.sections.join(" ").match(/<ul/g) || []).length;
  const links = [...all.join(" ").matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  const blogLinks = links.filter((l) => l.startsWith("/blog/"));
  const nonBlog = links.filter((l) => !l.startsWith("/blog/"));

  console.log(`words(intro+sections+faq+conclusion): ${words} ${words >= 3100 ? "OK" : "!!! SHORT"}`);
  if (words < 3100) fail++;
  console.log(`title: ${titleLen} ${titleLen <= 65 ? "OK" : "!!! TOO LONG"}`);
  console.log(`excerpt: ${excLen} ${excLen >= 150 && excLen <= 165 ? "OK" : "!!!"} | meta: ${metaLen} ${metaLen >= 150 && metaLen <= 165 ? "OK" : "!!!"}`);
  console.log(`keywords: ${kwCount} ${kwCount >= 8 && kwCount <= 12 ? "OK" : "!!!"}`);
  console.log(`sections: ${secCount} ${secCount >= 9 && secCount <= 11 ? "OK" : "!!!"}`);
  console.log(`faq: ${faqCount} ${faqCount >= 6 && faqCount <= 7 ? "OK" : "!!!"}`);
  console.log(`faq answer word counts: ${faqWordRange.join(",")}  (need 60-120 each)`);
  console.log(`conclusion paragraphs: ${a.conclusion.length} ${a.conclusion.length === 2 ? "OK" : "!!!"}`);
  console.log(`intro paragraphs: ${a.intro.length} | h2 count: ${(a.sections.join(" ").match(/<h2>/g) || []).length}`);
  console.log(`tables: ${tables} | rows per section: ${JSON.stringify(tableRows)} | uls: ${uls}`);
  console.log(`links total: ${links.length} (need 6-10) | blog: ${blogLinks.join(",")} | other: ${nonBlog.join(",")}`);
  const badBlog = blogLinks.filter((l) => !pool.includes(l.replace("/blog/", "")));
  const badOther = nonBlog.filter((l) => !allowedPaths.includes(l));
  if (badBlog.length || badOther.length) { console.log(`!!! BAD LINKS: ${[...badBlog, ...badOther].join(",")}`); fail++; }

  // forbidden
  for (const f of FORBIDDEN) {
    if (fullText.includes(f) || a.title.includes(f) || a.excerpt.includes(f) || a.metaDescription.includes(f) || a.keywords.some((k) => k.includes(f))) {
      console.log(`!!! FORBIDDEN WORD FOUND: ${f}`); fail++;
    }
  }
  // «هوش» standalone (word-boundary)
  if (/\u0647\u0648\u0634(?!\u0645\u0646\u062f)/.test(a.title + " " + a.excerpt + " " + fullText)) { console.log("!!! FORBIDDEN: هوش"); fail++; }
  if (/h1/i.test(a.intro.join("") + a.sections.join("") + a.conclusion.join(""))) { console.log("!!! h1 found"); fail++; }
  if (a.sections.join("").includes("style=")) { console.log("!!! inline style found"); fail++; }
  if (EMOJI_RE.test(fullText + a.title + a.excerpt)) { console.log("!!! emoji found"); fail++; }
  const ld = latinDigits(a.intro.join(" ") + " " + a.sections.join(" ") + " " + a.conclusion.join(" ") + " " + a.faq.map((f) => f.q + f.a).join(" ") + a.excerpt + a.metaDescription);
  if (ld > 0) { console.log(`!!! latin digits in text: ${ld}`); fail++; }
  // English words (Latin letters) besides Rental OS
  const latinWords = (stripTags(fullText).match(/[A-Za-z]+/g) || []).filter((w: string) => !["Rental", "OS", "UPS"].includes(w));
  if (latinWords.length) { console.log(`!!! latin words: ${latinWords.join(",")}`); fail++; }
  // relatedSlugs
  console.log(`relatedSlugs: ${a.relatedSlugs.join(",")} ${a.relatedSlugs.length === 3 && a.relatedSlugs.every((s) => pool.includes(s)) ? "OK" : "!!!"}`);
  // intro no h1
  if (a.intro.some((p) => !p.startsWith("<p>"))) { console.log("!!! intro not all <p>"); fail++; }
}
console.log("\n" + (fail === 0 ? "ALL CHECKS PASSED" : `FAILURES: ${fail}`));
