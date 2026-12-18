import { db } from "@/lib/db";
import { getBrandName } from "@/lib/brand-interpolate";
import { getSiteUrl } from "@/lib/seo";

export const runtime = "nodejs";

// GET /rss.xml — تولید RSS Feed
// FIX(3-a باگ #۸): کوئری فقط فیلدهای لازم را می‌کشد؛ content از R14-K2 دوباره
// انتخاب می‌شود چون فید «محتوای کامل» دارد (GEO — خوانندگان فید و ربات‌های
// هوش مصنوعی متن کامل را نقل‌قول می‌کنند، نه خلاصه را). سقف ۲۰ آیتم +
// کش ۱ ساعته → هزینهٔ قابل‌قبول (میانگین مقاله ~۲۳KB؛ فید ≈ ۴۵۰KB).
// R14-K2 (ایجنت ۴):
//  - <content:encoded> با CDATA برای متن کامل مقاله (استاندارد RSS 2.0 module)
//  - description = خلاصه (excerpt) — همان رفتار قبلی برای خوانندگان فید
//  - pubDate از publishedAt واقعی + لینک‌های مطلق روی دامنهٔ برند (rentalos.ir)

/** ایمنی CDATA: «]]>» در محتوا باید شکسته شود — الگوی استاندارد جایگزینی */
function cdataSafe(text: string): string {
 return text.replace(/]]>/g, "]]]]><![CDATA[>");
}

export async function GET() {
 try {
 const posts = await db.blogPost.findMany({
 where: { status: "PUBLISHED" },
 orderBy: { publishedAt: "desc" },
 take: 50, // FIX(SEO-v66 — GEO): ۵۰ آیتم کامل به‌جای ۲۰ — پوشش بهتر خزنده‌ها/خبرخوان‌ها
 select: {
 slug: true,
 title: true,
 excerpt: true,
 content: true,
 publishedAt: true,
 category: true,
 },
 });

 // Task 7-ج: دامنه از تنظیمات برندینگ سوپرادمین (وایت‌لیبل) — نه هاردکد
 const baseUrl = await getSiteUrl();

 const items = posts
 .map((post) => {
 const link = `${baseUrl}/blog/${post.slug}`;
 // محتوای کامل — GEO: فید کامل = نقل‌قول مستقیم در خوانندگان/AI؛
 // اگر مقاله content نداشت (دادهٔ قدیمی) به خلاصه برمی‌گردیم.
 const full = post.content?.trim()
 ? cdataSafe(post.content)
 : cdataSafe(post.excerpt || "");
 return ` <item>
 <title><![CDATA[${cdataSafe(post.title)}]]></title>
 <link>${link}</link>
 <guid isPermaLink="true">${link}</guid>
 <description><![CDATA[${cdataSafe(post.excerpt || "")}]]></description>
 <content:encoded><![CDATA[${full}]]></content:encoded>
 <category>${post.category}</category>
 <pubDate>${post.publishedAt?.toUTCString() || new Date().toUTCString()}</pubDate>
 </item>`;
 })
 .join("\n");

 const brand = await getBrandName();
 // FIX(v4-seo#4): escapeXml برای برند + lastBuildDate (سیگنال تازگی برای اگریگاتورها)
 const escapeXml = (s: string) =>
 s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
 const brandXml = escapeXml(brand);
 const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
 <channel>
 <title>بلاگ ${brandXml} — مدیریت اجاره تجهیزات</title>
 <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
 <link>${baseUrl}/blog</link>
 <description>آموزش مدیریت اجاره تجهیزات: رزرو، قرارداد، ودیعه، تعمیرات، بهره‌وری سرمایه و نکات کسب‌وکار شرکت‌های اجاره‌ای</description>
 <language>fa-IR</language>
 <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
${items}
 </channel>
</rss>`;

 return new Response(xml, {
 headers: {
 "Content-Type": "application/rss+xml; charset=utf-8",
 "Cache-Control": "public, max-age=3600",
 },
 });
 } catch (error) {
 console.error("RSS error:", error);
 return new Response("Error generating RSS feed", { status: 500 });
 }
}
