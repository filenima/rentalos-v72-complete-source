import { TOPICS, validateTopics, coverImageFor } from "./topics";
import { composeArticle, countWords, buildArticleMeta } from "./compose";

const problems = validateTopics();
console.log("validate problems:", problems.length ? problems : "OK");
console.log("topics:", TOPICS.length);

for (const [i, t] of TOPICS.entries()) {
  const html = composeArticle(t, i);
  const meta = buildArticleMeta(t, html);
  const h2 = (html.match(/<h2/g) || []).length;
  const h3 = (html.match(/<h3/g) || []).length;
  const tables = (html.match(/<table/g) || []).length;
  const uls = (html.match(/<ul/g) || []).length;
  const faq = t.faqs.length;
  const links = {
    pricing: html.includes('href="/pricing"'),
    features: html.includes('href="/features"'),
    roi: html.includes('href="/roi-calculator"'),
    blog: html.includes('href="/blog"'),
    siblings: (html.match(/href="\/blog\/[a-z0-9-]+"/g) || []).length,
    cta: html.includes("شروع ۷ روز تست رایگان"),
  };
  console.log(
    `${t.slug} | w=${meta.words} rt=${meta.readingTime} h2=${h2} h3=${h3} tbl=${tables} ul=${uls} faq=${faq} sib=${links.siblings} cta=${links.cta} mt=${meta.metaTitle.length} md=${meta.metaDescription.length} cover=${coverImageFor(t.slug)}`
  );
  if (i === 0) {
    console.log("--- metaTitle:", meta.metaTitle);
    console.log("--- metaDesc:", meta.metaDescription);
    console.log("--- excerpt:", meta.excerpt.slice(0, 120) + "…");
  }
}
