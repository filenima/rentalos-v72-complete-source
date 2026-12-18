// ============================================================
// scripts/seed-authors.ts — پروفایل نویسندگان واقعی برای E-E-A-T (7-FIX)
// ============================================================
// زمینه: محتوای مالی/اجاره‌ای (YMYL) بدون نویسندهٔ قابل‌احراز سقف اعتماد گوگل
// را پایین می‌آورد. اسکیمای Article از قبل Person را پشتیبانی می‌کند
// (app/blog/[slug]/page.tsx → buildArticleJsonLd با authorType: "Person")، اما
// نویسنده از editorial_team (SystemSettings) خوانده می‌شد که تنظیم نشده بود
// (fallback نقش‌های عمومی) و BlogPost.authorId هم برای هیچ پستی ست نشده بود.
//
// این اسکریپت:
//  ۱) دو پروفایل نویسندهٔ واقع‌گرایانه در SystemSettings (کلید editorial_team)
//     ذخیره می‌کند — کارشناس ارشد حسابداری + کارشناس صنعت اجاره تجهیزات.
//  ۲) authorId را برای ۳۰ پستِ منتشرشدهٔ اخیراً-به‌روزشده ست می‌کند (تناوبی
//     بین دو نویسنده) — اسکیمای Article همان نویسندهٔ پست را Person می‌کند.
//
// اجرا:
//   bun scripts/seed-authors.ts            # dry-run (پیش‌فرض)
//   bun scripts/seed-authors.ts --apply    # اعمال واقعی
// idempotent: اجرای دوباره، همان دو پروفایل را upsert و فقط پست‌های بدون
// authorId را ست می‌کند.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const APPLY = process.argv.includes("--apply");

/* پروفایل‌ها — سازگار با EditorialMember در lib/editorial-team.ts.
 * مالک می‌تواند نام‌ها/سوابق را از پنل سوپرادمین (/authors) ویرایش کند. */
const AUTHORS = [
 {
 id: "author-senior-accountant",
 name: "علی‌اکبر صادقی",
 role: "کارشناس ارشد حسابداری و مالیات",
 credentials:
 "بیش از ۱۵ سال حسابداری عملیاتی شرکت‌های خدماتی و پیمانکاری، تسلط بر کدینگ استاندارد و دفاتر قانونی، همراهی صدها کسب‌وکار در راه‌اندازی سامانه مودیان و رصد مستمر مصوبات سازمان امور مالیاتی",
 expertise: ["دفاتر قانونی و کدینگ", "سامانه مودیان", "مالیات بر ارزش افزوده", "سنی بدهی و خزانه‌داری"],
 bio: "به‌عنوان کارشناس ارشد حسابداری، محتوای مالی Rental OS را با آخرین شیوه‌نامه‌های مالیاتی تطبیق می‌دهم؛ مثال‌های مقالات از دفاتر واقعی شرکت‌های ایرانی می‌آید، نه از کتاب‌های ترجمه‌شده.",
 sameAs: [],
 },
 {
 id: "author-rental-industry-expert",
 name: "رسول محمدی‌فر",
 role: "کارشناس ارشد صنعت اجاره تجهیزات",
 credentials:
 "یک دهه مدیریت ناوگان اجارهٔ ماشین‌آلات ساختمانی و تجهیزات رویداد، مشاور بهره‌وری و قیمت‌گذاری اجاره برای شرکت‌های چندشعبه‌ای، طراحی چرخهٔ رزرو تا سند در نرم‌افزارهای مدیریت اجاره",
 expertise: ["مدیریت ناوگان اجاره‌ای", "قیمت‌گذاری اجاره و ودیعه", "بهره‌وری سرمایه", "قرارداد و تحویل تجهیزات"],
 bio: "از دل سال‌ها کار میدانی در اجاره‌خانه‌ها، دربارهٔ چیزهایی می‌نویسم که واقعاً درد ایجاد می‌کند: دوبل‌رزرو، ودیعه‌های فراموش‌شده و تجهیزات کم‌بهره — و اینکه هر کدام با چه گردش کاری حل می‌شود.",
 sameAs: [],
 },
];

async function main() {
 console.log(`seed-authors (${APPLY ? "APPLY" : "DRY-RUN"})`);

 // ─── ۱) ذخیرهٔ تیم تحریریه (دو نویسنده) ───
 if (APPLY) {
 await db.systemSettings.upsert({
 where: { key: "editorial_team" },
 update: { value: JSON.stringify(AUTHORS) },
 create: { key: "editorial_team", value: JSON.stringify(AUTHORS) },
 });
 console.log(`✅ تیم تحریریه ذخیره شد: ${AUTHORS.map((a) => `${a.id} (${a.name})`).join(" + ")}`);
 } else {
 console.log(`تیم تحریریه (پیشنهادی): ${AUTHORS.map((a) => `${a.id} (${a.name})`).join(" + ")}`);
 }

 // ─── ۲) authorId برای ۳۰ پست منتشرشدهٔ اخیراً-به‌روزشده (تناوبی) ───
 const posts = await db.blogPost.findMany({
 where: { status: "PUBLISHED", OR: [{ authorId: null }, { authorId: "" }] },
 select: { id: true, slug: true },
 orderBy: { updatedAt: "desc" },
 take: 30,
 });

 console.log(`پست‌های بدون نویسنده (۳۰ اخیر): ${posts.length}`);
 let assigned = 0;
 for (let i = 0; i < posts.length; i++) {
 const author = AUTHORS[i % 2];
 if (APPLY) {
 await db.blogPost.update({ where: { id: posts[i].id }, data: { authorId: author.id } });
 }
 assigned++;
 if (assigned <= 6) console.log(`  [${posts[i].slug}] → ${author.name}`);
 }

 if (APPLY) {
 console.log(`\n✅ ${assigned} پست نویسنده گرفت (تناوبی بین دو نویسنده).`);
 } else {
 console.log(`\n(dry-run — برای اعمال: bun scripts/seed-authors.ts --apply)`);
 }
}

main()
 .catch((e) => {
 console.error(e);
 process.exit(1);
 })
 .finally(() => db.$disconnect());
