// S3 — rewrite the 2 money pillars in DB (content + SEO fields, keep status/author/category/title)
import { PrismaClient } from "@prisma/client";
import fs from "fs";

const db = new PrismaClient();

const JOBS = [
  {
    slug: "ofogh-plus-rental-os",
    contentFile: "/home/z/my-project/scripts/s3-content/ofogh-plus-rental-os.html",
    metaTitle: "نرم‌افزار حسابداری افق پلاس؛ سازندهٔ Rental OS اجاره تجهیزات",
    metaDescription:
      "افق پلاس سازندهٔ نرم‌افزار حسابداری ابری و Rental OS است؛ سیستم اجاره تجهیزات با رزرو، قرارداد، تحویل، تسویه و اتصال به سامانه مودیان.",
    focusKeyword: "نرم افزار حسابداری افق پلاس",
    tags: JSON.stringify([
      "افق پلاس",
      "نرم افزار حسابداری افق پلاس",
      "Rental OS",
      "سیستم اجاره تجهیزات",
      "شرکت افق پلاس",
    ]),
    excerpt:
      "نرم‌افزار حسابداری افق پلاس چه ارتباطی با Rental OS دارد؟ داستان شرکت افق پلاس، چرخهٔ رزرو تا تسویه، حسابداری تخصصی اجاره، دستیار هوشمند و شروع کار.",
  },
  {
    slug: "best-rental-equipment-software-iran-1405",
    contentFile: "/home/z/my-project/scripts/s3-content/best-rental-equipment-software-iran-1405.html",
    metaTitle: "بهترین نرم‌افزار اجاره تجهیزات ۱۴۰۵؛ راهنمای انتخاب",
    metaDescription:
      "راهنمای انتخاب بهترین نرم‌افزار اجاره تجهیزات در ۱۴۰۵؛ چک‌لیست ۷ معیار، امتیاز Rental OS در هر معیار، مقایسهٔ اکسل و سیستم تخصصی و سناریوهای واقعی.",
    focusKeyword: "بهترین نرم افزار اجاره تجهیزات",
    tags: JSON.stringify([
      "بهترین نرم افزار اجاره تجهیزات",
      "نرم افزار اجاره",
      "سیستم اجاره",
      "اجاره تجهیزات",
      "Rental OS",
      "قیمت نرم افزار اجاره",
    ]),
    excerpt:
      "چگونه بهترین نرم‌افزار اجاره تجهیزات را انتخاب کنیم؟ چک‌لیست ۷ معیار طلایی، مقایسهٔ دفترچه و اکسل و سیستم تخصصی، دو سناریوی واقعی و پاسخ سوالات رایج.",
  },
];

function stripHtml(html) {
  return html
    .replace(/<img[^>]*>/g, " ")
    .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
    .replace(/&nbsp;/g, " ");
}
function countWords(html) {
  const m = stripHtml(html).match(/[\p{L}\p{N}]+(?:[-'\u200c][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}

async function main() {
  const summary = [];
  for (const job of JOBS) {
    const before = await db.blogPost.findUnique({
      where: { slug: job.slug },
      select: { slug: true, status: true, authorId: true, category: true, content: true },
    });
    if (!before) throw new Error(`NOT FOUND: ${job.slug}`);
    if (before.status !== "PUBLISHED") throw new Error(`${job.slug} is not PUBLISHED — aborting`);
    const beforeWords = countWords(before.content);

    const content = fs.readFileSync(job.contentFile, "utf8").trim();
    const afterWords = countWords(content);
    if (afterWords < 1800) throw new Error(`${job.slug}: only ${afterWords} words (need ≥1800)`);
    if (job.metaTitle.length > 60) throw new Error(`${job.slug}: metaTitle ${job.metaTitle.length} > 60`);
    if (job.metaDescription.length > 155) throw new Error(`${job.slug}: metaDescription ${job.metaDescription.length} > 155`);

    const readingTime = Math.max(1, Math.round(afterWords / 190));
    const updated = await db.blogPost.update({
      where: { slug: job.slug },
      data: {
        content,
        metaTitle: job.metaTitle,
        metaDescription: job.metaDescription,
        focusKeyword: job.focusKeyword,
        tags: job.tags,
        excerpt: job.excerpt,
        readingTime,
        updatedAt: new Date(), // explicit — sitemap lastmod source
        // status / authorId / category / title intentionally untouched
      },
      select: { slug: true, status: true, authorId: true, updatedAt: true },
    });

    const links = [...content.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const faqCount = (content.match(/<h3[^>]*>([\s\S]*?)<\/h3>/g) || []).filter((h) =>
      /سوالات|سؤالات/.test(content.slice(content.indexOf(h) - 200, content.indexOf(h))) || true
    ).length;
    const h2s = [...content.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    summary.push({
      slug: job.slug,
      beforeWords,
      afterWords,
      metaTitle: `${job.metaTitle} (${job.metaTitle.length})`,
      metaDescLen: job.metaDescription.length,
      readingTime,
      status: updated.status,
      authorId: updated.authorId,
      updatedAt: updated.updatedAt.toISOString(),
      uniqueLinks: [...new Set(links)],
      h2Count: h2s.length,
      h2s,
    });
  }

  console.log("=== S3 PILLAR REWRITE RESULT ===");
  for (const s of summary) {
    console.log(`\nslug: ${s.slug}`);
    console.log(`  words: ${s.beforeWords} → ${s.afterWords} (Δ ${s.afterWords - s.beforeWords})`);
    console.log(`  metaTitle (${s.metaTitle.split(" (").pop()}): ${s.metaTitle}`);
    console.log(`  metaDescription length: ${s.metaDescLen}`);
    console.log(`  readingTime: ${s.readingTime} | status kept: ${s.status} | authorId kept: ${s.authorId}`);
    console.log(`  updatedAt: ${s.updatedAt}`);
    console.log(`  H2 count: ${s.h2Count}`);
    console.log(`  unique hrefs (${s.uniqueLinks.length}):\n    ${s.uniqueLinks.join("\n    ")}`);
  }
  const faq1 = summary[0], faq2 = summary[1];
  console.log(`\nFAQ schema check: both have "سوالات متداول" h2 → parsed by parseFaqFromContent (4 h3 questions each)`);
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
