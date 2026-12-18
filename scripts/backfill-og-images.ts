// ============================================================
// scripts/backfill-og-images.ts — پرکردن ogImage خالیِ پست‌های منتشرشده (7-FIX)
// ============================================================
// مسئله: ۱۲۵ از ~۲۳۵ پست منتشرشده ogImage خالی داشتند. زنجیرهٔ fallback
// رندر (app/blog/[slug]/page.tsx → resolveSocialOgImage) در زمان رندر
// تصویر داینامیک /api/og می‌سازد، اما فیلد DB خالی می‌ماند — برای
// یکدستی در خواننده‌های sitemap/سوشال و ابزارهای سئو، مقدار صریح ذخیره می‌شود.
//
// مقدار = همان فرمت پارامترهای مسیر /api/og که صفحهٔ مقاله می‌سازد:
//   /api/og?title=<عنوان انکدشده>&type=blog
// (مسیر /api/og پارامتر title می‌گیرد نه slug — همان قرارداد buildOgImageUrl.)
//
// اجرا:
//   bun scripts/backfill-og-images.ts            # dry-run (پیش‌فرض)
//   bun scripts/backfill-og-images.ts --apply    # اعمال واقعی
// idempotent: فقط رکوردهایی را به‌روز می‌کند که ogImage خالی/تهی دارند.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const APPLY = process.argv.includes("--apply");

async function main() {
 const posts = await db.blogPost.findMany({
 where: {
 status: "PUBLISHED",
 OR: [{ ogImage: null }, { ogImage: "" }],
 },
 select: { id: true, slug: true, title: true },
 orderBy: { updatedAt: "desc" },
 });

 console.log(`پست‌های منتشرشده با ogImage خالی: ${posts.length} (${APPLY ? "APPLY" : "DRY-RUN"})`);

 let updated = 0;
 for (const p of posts) {
 const ogImage = `/api/og?title=${encodeURIComponent(p.title)}&type=blog`;
 if (APPLY) {
 await db.blogPost.update({ where: { id: p.id }, data: { ogImage } });
 }
 updated++;
 if (updated <= 5) {
 console.log(`  [${p.slug}] ogImage → ${ogImage.slice(0, 90)}${ogImage.length > 90 ? "…" : ""}`);
 }
 }

 if (APPLY) {
 console.log(`\n✅ ${updated} رکورد به‌روز شد (ogImage = /api/og?title=…&type=blog).`);
 } else {
 console.log(`\n(dry-run — برای اعمال: bun scripts/backfill-og-images.ts --apply)`);
 }
}

main()
 .catch((e) => {
 console.error(e);
 process.exit(1);
 })
 .finally(() => db.$disconnect());
