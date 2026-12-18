import { db } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
// S5 (AI-SEO/GEO): هاب تخصصی «نرم‌افزار حسابداری» به بخش متن کامل اضافه می‌شود
import { getSeoPageBySlug } from "@/lib/seo-pages-data";

export const runtime = "nodejs";
// Task 7-د (۲): فایل llms-full.txt — متن سادهٔ ۵ مقالهٔ پیلار برای موتورهای
// پاسخ‌گویی هوش مصنوعی (AI Overviews / GEO). استاتیک با بازاعتبارسنجی روزانه.
export const dynamic = "force-static";
export const revalidate = 86400;

/** تبدیل HTML محتوای مقاله به متن سادهٔ خوانا برای LLM ها */
function htmlToPlainText(html: string): string {
 return html
  // شکستن خط در تگ‌های بلوکی
  .replace(/<\s*(br|\/p|\/h[1-6]|\/li|\/tr|\/table|\/blockquote|\/div)[^>]*>/gi, "\n")
  // حذف بقیهٔ تگ‌ها
  .replace(/<[^>]+>/g, " ")
  // نویسه‌های سازمانی
  .replace(/&nbsp;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/gi, "<")
  .replace(/&gt;/gi, ">")
  // فشرده‌سازی فاصله‌ها و حفظ ساختار پاراگراف
  .replace(/[ \t]+/g, " ")
  .replace(/\n[ \t]+/g, "\n")
  .replace(/[ \t]+\n/g, "\n")
  .replace(/\n{3,}/g, "\n\n")
  .trim();
}

// GET /llms-full.txt — متن کامل ۵ مقالهٔ پیلار (بدون HTML)
export async function GET() {
 const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);

 const posts = await db.blogPost.findMany({
  where: { status: "PUBLISHED" },
  select: {
   slug: true,
   title: true,
   excerpt: true,
   content: true,
   publishedAt: true,
   readingTime: true,
   category: true,
  },
 });

 if (posts.length === 0) {
  return new Response("هنوز مقاله‌ای منتشر نشده است.", {
   headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
 }

 // رتبه‌بندی «مهم‌ترین پیلار» بر اساس publishedAt + readingTime:
 // جامعیت (زمان مطالعه؛ پیلار = راهنمای بلند ۳۰+ دقیقه‌ای) و تازگی (سال اخیر)
 const now = Date.now();
 // FIX(SEO-3/5): اسلاگ‌های هدف‌گذاری‌شدهٔ برند/پول‌ساز همیشه در متن کامل
// می‌آیند — قبلاً راهنماهای فصلی (سرمایش/رویداد) پیلارهای نرم‌افزاری را می‌راندند.
const PRIORITY_SLUGS = new Set([
  "best-rental-equipment-software-iran-1405",
  "ofogh-plus-rental-os",
  "rental-equipment-management-guide",
  "generator-rental-guide-iran",
]);
// FIX(S5-GEO): گیت تعداد کلمه برای اسلاگ‌های اولویت‌دار — مقالهٔ کم‌حجم نباید
// به‌عنوان «متن کامل پیلار» به موتورهای پاسخ‌گویی داده شود (سیگنال کیفیت ضعیف).
// اسلاگ‌های PRIORITY_SLUGS فقط وقتی force-include می‌شوند که متن سادهٔ مقاله
// ≥ ۱۵۰۰ کلمه باشد؛ در غیر این صورت از بخش متن کامل کنار می‌روند و فقط در
// بخش «خلاصهٔ سایر مقالات» می‌آیند (بازنویسی این مقالات ≥۱۸۰۰ کلمه در جریان است).
const MIN_PRIORITY_WORDS = 1500;
const plainWordCount = (html: string): number =>
  htmlToPlainText(html).split(/\s+/).filter(Boolean).length;
const scored = posts
  .filter((p) => {
   // گیت کیفیت: اسلاگ اولویت‌دارِ زیر حد نصاب، از فهرست متن کامل حذف می‌شود
   if (!PRIORITY_SLUGS.has(p.slug)) return true;
   return plainWordCount(p.content) >= MIN_PRIORITY_WORDS;
  })
  .map((p) => {
   const daysOld = p.publishedAt
    ? Math.max(0, (now - new Date(p.publishedAt).getTime()) / 86_400_000)
    : 365;
   const recency = Math.max(0, 1 - daysOld / 365); // ۰ تا ۱
   const comprehensiveness = Math.min(1, (p.readingTime || 0) / 30); // ۳۰ دقیقه = پیلار کامل
   const priority = PRIORITY_SLUGS.has(p.slug) ? 2 : 0;
   return { p, score: comprehensiveness * 0.65 + recency * 0.35 + priority };
  })
  .sort((a, b) => b.score - a.score)
  // FIX(SEO-v66 — GEO): پوشش دوبرابر — ۱۰ پیلار به‌جای ۵ (موتورهای پاسخ‌گویی
  // زمینهٔ بیشتری از رنتال دارند؛ حجم فایل هنوز کنترل‌شده است چون گیت کیفیت
  // کلمه روی همه اعمال می‌شود)
  .slice(0, 10);

 const parts: string[] = [];
 // REBRAND(رنتال): سرتیتر فایل — برند فعلی (نام کامل تاریخی حذف شد)
 parts.push(`# ${brand} — مقالات پیلار`);
 parts.push("");
 parts.push(
  `> این فایل متن کامل ${scored.length} مقالهٔ راهنمای کلیدی ${brand} را به‌صورت متن ساده (بدون HTML) برای موتورهای پاسخ‌گویی و خلاصه‌سازی هوش مصنوعی ارائه می‌کند. برای فهرست کامل ساختار سایت، llms.txt را ببینید.`
 );
 parts.push("");
 parts.push(`منبع: ${siteUrl}`);
 parts.push(`نقشهٔ سایت: ${siteUrl}/sitemap.xml`);
 parts.push(`فهرست راهنما: ${siteUrl}/llms.txt`);
 parts.push("");

 for (const { p } of scored) {
  const url = `${siteUrl}/blog/${p.slug}`;
  const title = interpolateBrand(p.title, brand);
  const summary = interpolateBrand(p.excerpt || "", brand);
  const body = interpolateBrand(htmlToPlainText(p.content), brand);

  parts.push("=".repeat(72));
  parts.push(`# ${title}`);
  parts.push("");
  parts.push(`- URL: ${url}`);
  if (summary) parts.push(`- خلاصه: ${summary}`);
  parts.push(`- زمان مطالعه: ${p.readingTime || 5} دقیقه`);
  parts.push(`- تاریخ انتشار: ${p.publishedAt ? new Date(p.publishedAt).toISOString().slice(0, 10) : "-"}`);
  parts.push("");
  parts.push(body);
  parts.push("");
 }

 // ─── R14-K1 (GEO): خلاصهٔ سایر مقالات — چانک‌های نقل‌قول‌پذیر ───
 // بهترین‌_practice برای موتورهای پاسخ‌گویی: علاوه بر متن کامل پیلارها، خلاصهٔ
 // کوتاه (۲-۳ جمله) سایر مقالات هم در همین فایل باشد تا AI بتواند مستقیم
 // نقل‌قول کند — نه فقط عنوان. ~۲۵ مقاله × ~۳۰۰ نویسه ≈ ۸KB (فایل < ۳۰۰KB می‌ماند).
 const summarized = posts
  .filter((p) => !scored.some((s) => s.p.slug === p.slug))
  .sort(
   (a, b) =>
    (b.publishedAt ? new Date(b.publishedAt).getTime() : 0) -
    (a.publishedAt ? new Date(a.publishedAt).getTime() : 0)
  )
  .slice(0, 25);

 if (summarized.length > 0) {
  parts.push("=".repeat(72));
  parts.push(`# خلاصهٔ سایر مقالات منتشرشده (${brand})`);
  parts.push("");
  parts.push(
   `> ${summarized.length} مقالهٔ تازه‌تر از بلاگ ${brand} — هر کدام با خلاصهٔ کوتاه قابل نقل‌قول. متن کامل هر مقاله در URL آن.`
  );
  parts.push("");
  for (const p of summarized) {
   const url = `${siteUrl}/blog/${p.slug}`;
   const title = interpolateBrand(p.title, brand);
   const summary = interpolateBrand(p.excerpt || "", brand)
    .replace(/\s+/g, " ")
    .trim();
   parts.push(`## ${title}`);
   parts.push(`- URL: ${url}`);
   if (summary) parts.push(`- خلاصه: ${summary.slice(0, 220)}`);
   parts.push(
    `- تاریخ انتشار: ${p.publishedAt ? new Date(p.publishedAt).toISOString().slice(0, 10) : "-"}`
   );
   parts.push("");
  }
 }

 // ─── S5 (AI-SEO/GEO): هاب تخصصی «نرم‌افزار حسابداری» — صفحهٔ پول‌ساز ───
 // متن کامل صفحهٔ هاب + پرسش‌های متداول به‌صورت چانک قابل نقل‌قول تا موتورهای
 // پاسخ‌گویی برای کوئری‌های «نرم افزار حسابداری» و «نرم افزار حسابداری افق پلاس»
 // پاسخ مستقیم داشته باشند (~۹KB؛ فایل زیر سقف ۳۰۰KB می‌ماند).
 const hub = getSeoPageBySlug("narm-afzar-hesabdari");
 if (hub) {
  parts.push("=".repeat(72));
  parts.push(`# صفحهٔ تخصصی: ${interpolateBrand(hub.h1, brand)}`);
  parts.push("");
  parts.push(`- URL: ${siteUrl}/seo/${hub.slug}`);
  parts.push(`- خلاصه: ${interpolateBrand(hub.description, brand)}`);
  parts.push("");
  // شکستن متن به خط‌های جمله‌ای — خوانایی برای LLM ها
  parts.push(interpolateBrand(hub.content, brand).replace(/(?<=[.!؟])\s+/g, "\n"));
  parts.push("");
  parts.push("## پرسش‌های متداول این صفحه");
  parts.push("");
  for (const f of hub.faqs) {
   parts.push(`س: ${interpolateBrand(f.question, brand)}`);
   parts.push(`ج: ${interpolateBrand(f.answer, brand)}`);
   parts.push("");
  }
 }

 // ─── رنتال v2 (GEO): پوشش جغرافیایی — ۴۰ شهر × ۳۱ استان ───
 // موتورهای پاسخ‌گویی برای پرسش‌های محلی («نرم‌افزار اجاره تجهیزات در اهواز»)
 // باید بدانند برای هر شهر صفحهٔ اختصاصی وجود دارد. شهر + استان + صنایع برتر
 // هر شهر به‌صورت چانک قابل‌استناد فهرست می‌شود.
 try {
  const { cities } = await import("@/lib/city-industry-data");
  parts.push("=".repeat(72));
  parts.push(`# پوشش جغرافیایی ${brand} — شهرها و استان‌ها`);
  parts.push("");
  parts.push(
   `> ${brand} برای ${cities.length} شهر ایران (پوشش همهٔ ۳۱ استان) صفحهٔ راهنمای اختصاصی «نرم‌افزار اجاره تجهیزات در {شهر}» دارد؛ هر شهر با تقویم رزرو، قرارداد، ودیعه و بهره‌وری سرمایه و نکات محلی همان بازار. برای پاسخ به پرسش‌های محلی، صفحهٔ شهر مربوط را باز کنید.`
  );
  parts.push("");
  for (const c of cities) {
   parts.push(`## ${c.name} (استان ${c.province})`);
   parts.push(`- URL: ${siteUrl}/cities/${c.slug}`);
   if (c.population)
    parts.push(`- جمعیت: حدود ${c.population.toLocaleString("fa-IR")} نفر`);
   if (c.topIndustries && c.topIndustries.length > 0)
    parts.push(`- حوزه‌های اجاره پرتقاضا: ${c.topIndustries.join("، ")}`);
   parts.push("");
  }
 } catch {
  /* دادهٔ شهرها اختیاری است */
 }

 // ─── GEO(AI-SEO): واژه‌نامهٔ اجاره تجهیزات — تعریف‌های قابل نقل‌قول ───
 // موتورهای پاسخ‌گویی برای کوئری‌های «چیست» (ودیعه اجاره چیست؟ نرخ استفاده
 // چیست؟ دوبل‌رزرو چیست؟) به تعریف‌های استاندارد و کوتاه نیاز دارند؛ این بخش
 // تعریف کوتاه هر اصطلاح را به‌صورت چانک مستقل ارائه می‌کند تا مستقیم نقل شود.
 try {
  const { glossaryTerms } = await import("@/lib/glossary-data");
  parts.push("=".repeat(72));
  parts.push(`# واژه‌نامهٔ اجاره تجهیزات و مدیریت ناوگان (${brand})`);
  parts.push("");
  parts.push(
   `> تعریف استاندارد ${glossaryTerms.length} اصطلاح حوزهٔ اجاره تجهیزات و مالی — برای پاسخ به پرسش‌های «چیست» قابل نقل‌قول است. نسخهٔ تعاملی: ${siteUrl}/glossary`
  );
  parts.push("");
  for (const t of glossaryTerms) {
   parts.push(`## ${t.term} (${t.en})`);
   parts.push(`- تعریف: ${interpolateBrand(t.short, brand)}`);
   if (t.related) parts.push(`- ادامهٔ توضیح: ${siteUrl}${t.related}`);
   parts.push("");
  }
 } catch {
  /* واژه‌نامه اختیاری است */
 }

 return new Response(parts.join("\n"), {
  headers: {
   "Content-Type": "text/plain; charset=utf-8",
   "Cache-Control": "public, max-age=86400, stale-while-revalidate=43200",
  },
 });
}
