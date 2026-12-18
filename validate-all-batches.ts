import { PUBLISHED_RENTAL_SLUGS, V4_SLUGS, ALLOWED_V4_IMAGES } from "./scripts/rental-longform-content-v4/types";

const batches = [1,2,3,4,5,6,7,8,9,10,11,12,13];
let allPosts: any[] = [];
for (const n of batches) {
  try {
    const m = await import(`./scripts/rental-longform-content-v4/batch-${n}.ts`);
    const posts = m[`LONGFORM_V4_BATCH_${n}`];
    if (!Array.isArray(posts)) { console.log(`batch-${n}: EXPORT NOT FOUND`); continue; }
    allPosts.push(...posts);
    const issues: string[] = [];
    for (const p of posts) {
      const words = p.html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
      const h2 = (p.html.match(/<h2/g) || []).length;
      const tables = (p.html.match(/<table/g) || []).length;
      const faqH3 = (p.html.match(/<h3/g) || []).length;
      const blogLinks = new Set((p.html.match(/href="\/blog\/([^"]+)"/g) || []).map(s => s.slice(12, -1)));
      const pricing = (p.html.match(/href="\/pricing"/g) || []).length;
      const features = (p.html.match(/href="\/features"/g) || []).length;
      const industries = (p.html.match(/href="\/industries\//g) || []).length;
      const latin = (p.html.replace(/href="[^"]*"/g, "").replace(/<[^>]+>/g, " ").match(/[0-9]/g) || []).length;
      const cjk = (p.html.match(/[\u4e00-\u9fff]/g) || []).length;
      const bt = (p.html.match(/`/g) || []).length;
      const tmpl = (p.html.match(/\$\{/g) || []).length;
      const badLinks = [...blogLinks].filter((l: unknown) => !(PUBLISHED_RENTAL_SLUGS as readonly string[]).includes(String(l)));
      const probs: string[] = [];
      if (words < 3000) probs.push(`words=${words}`);
      if (h2 < 8) probs.push(`h2=${h2}`);
      if (tables < 4) probs.push(`tables=${tables}`);
      if (faqH3 < 5 || faqH3 > 7) probs.push(`faqH3=${faqH3}`);
      if (blogLinks.size < 6) probs.push(`links=${blogLinks.size}`);
      if (badLinks.length) probs.push(`BADLINKS:${badLinks.join(",")}`);
      if (pricing < 2 || pricing > 4) probs.push(`pricing=${pricing}`);
      if (features < 1) probs.push(`features=${features}`);
      if (industries < 1) probs.push(`industries=${industries}`);
      if (latin > 5) probs.push(`latin=${latin}`);
      if (cjk > 0) probs.push(`cjk=${cjk}`);
      if (bt > 0 || tmpl > 0) probs.push(`backtick/tmpl`);
      if (!V4_SLUGS.includes(p.slug)) probs.push(`SLUG-NOT-IN-LIST`);
      if (!ALLOWED_V4_IMAGES.includes(p.coverImage)) probs.push(`COVER-INVALID`);
      if (p.title.length > 65) probs.push(`titleLen=${p.title.length}`);
      if (p.excerpt.length < 140 || p.excerpt.length > 175) probs.push(`excLen=${p.excerpt.length}`);
      if (p.metaDescription.length < 140 || p.metaDescription.length > 175) probs.push(`metaDescLen=${p.metaDescription.length}`);
      if (p.keywords.length < 8 || p.keywords.length > 12) probs.push(`kw=${p.keywords.length}`);
      if (p.tags.length < 6) probs.push(`tags=${p.tags.length}`);
      if (p.relatedSlugs.length !== 3) probs.push(`rel=${p.relatedSlugs.length}`);
      if (probs.length) issues.push(`${p.slug}: ${probs.join(" ; ")}`);
    }
    console.log(`batch-${n}: ${posts.length} posts ${issues.length ? "ISSUES:\n  " + issues.join("\n  ") : "ALL OK"}`);
  } catch (e: any) {
    console.log(`batch-${n}: IMPORT FAIL — ${e.message.slice(0, 120)}`);
  }
}
// duplicate slugs?
const slugs = allPosts.map(p => p.slug);
const dupes = slugs.filter((s, i) => slugs.indexOf(s) !== i);
console.log(`\nTOTAL POSTS: ${allPosts.length} / 50 | DUPLICATES: ${dupes.length ? dupes.join(",") : "none"}`);
const missing = (V4_SLUGS as readonly string[]).filter(s => !slugs.includes(s));
console.log(`MISSING SLUGS: ${missing.length ? missing.join(", ") : "none"}`);
