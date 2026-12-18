// _v54-quick-H.ts — شمارش سریع کلمات/لینک‌های بچ H
import { V54_H } from "./new-blogs-content/v54-batch-H";

function words(html: string): number {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
}

for (const a of V54_H) {
  const introW = a.intro.map(words).reduce((x, y) => x + y, 0);
  const secW = a.sections.map(words).reduce((x, y) => x + y, 0);
  const faqW = a.faq.map((f) => words(f.a)).reduce((x, y) => x + y, 0);
  const conW = a.conclusion.map(words).reduce((x, y) => x + y, 0);
  const total = introW + secW + faqW + conW;
  const links = [...a.sections.join("").matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
  console.log(
    `${a.slug} | words: intro=${introW} sec=${secW} faq=${faqW} concl=${conW} TOTAL=${total} | secs=${a.sections.length} faqs=${a.faq.length} | links=${links.length}`
  );
  console.log(`   excerpt.len=${[...a.excerpt].length} meta.len=${[...a.metaDescription].length} kw=${a.keywords.length}`);
  console.log(`   faq words: ${a.faq.map((f) => words(f.a)).join(",")}`);
}
