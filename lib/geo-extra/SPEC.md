# SPEC — دادهٔ ۲۰ شهر جدید GEO برای رنتال (v2)

## فایل و خروجی
- مسیر: `lib/geo-extra/cities-batch-<N>.ts`
- خروجی: `export const CITIES_BATCH_<N> = [ { … }, … ]` (بدون `as const`، بدون ایمپورت — تایپ در محل merge ساختاری چک می‌شود)
- شکل دقیق هر آبجکت:
```ts
{
  slug: "qazvin",            // لاتین kebab-case یکتا
  name: "قزوین",             // نام فارسی
  province: "قزوین",         // استان
  population: 580000,        // عدد لاتین (فقط این فیلد لاتین)
  topIndustries: [           // دقیقاً ۴ رشته از فهرست ۱۰تایی پایین (کپی مو‌به‌مو)
    "ماشین‌آلات و تجهیزات ساختمانی",
    "..."
  ],
  longform: `<p>…</p>…`,     // HTML بلند ۹۰۰ تا ۱۴۰۰ کلمه
}
```

## فهرست ۱۰ صنعت (رشته‌ها را مو‌به‌مو کپی کن)
"ماشین‌آلات و تجهیزات ساختمانی" · "تجهیزات مجالس و رویداد" · "تجهیزات فیلم‌برداری و عکاسی" · "تجهیزات پزشکی و درمانی" · "کمپرسور و تجهیزات صنعتی" · "ژنراتور و برق اضطراری" · "دوربین مداربسته و نظارت تصویری" · "ابزار و ماشین‌آلات سبک" · "دکور و تجهیزات نمایشگاهی" · "چادر، کانکس و سازه‌های موقت"

## قواعد سخت longform (HTML)
1. پاراگراف اول حتماً شامل `<strong>«نرم‌افزار اجاره تجهیزات {نام شهر}»</strong>` باشد و بلافاصله بعدش این تگ تصویر:
   `<img src="/images/hero-cities.avif" alt="نرم‌افزار اجاره تجهیزات {نام شهر} — مدیریت رزرو و قرارداد رنتال" loading="lazy" width="1200" height="630" />`
2. **≥ ۵ عدد `<h2>`** — بدون h1.
3. **≥ ۱ جدول** (`<table>` کامل با thead/tbody) یا دو `<ul>` غنی.
4. **جزئیات محلی واقعی**: نام مناطق/شهرک‌های صنعتی، جاده‌ها، پروژه‌ها، دانشگاه‌ها، مناسبت‌های محلی، اقتصاد واقعی شهر (چرا تقاضای اجاره تجهیزات آنجا وجود دارد). تکرار قالبی ممنون — هر شهر متن کاملاً یونیک.
5. **لینک‌ها**: ≥ ۲ لینک `/pricing`، ≥ ۱ لینک `/features`، ۲-۳ لینک `/industries/<slug>`، ۲-۳ لینک `/cities/<slug>` به شهرهای دیگر (از فهرست کامل پایین)، ۱-۲ لینک `/blog/<pillar>`.
6. **یک CTA**: `<div class="cta-box"><p>…<a href="/pricing">…</a>…</p></div>` در انتها (یا وسط).
7. ارقام فارسی فقط؛ **ممنوع**: CJK، ایموجی، استایل inline، h1.
8. طول: ۹۰۰ تا ۱۴۰۰ کلمه (شمارش بعد از حذف تگ‌ها).
9. کلمه «رنتال» ۲-۳ بار طبیعی.
10. topIndustries باید با اقتصاد واقعی شهر هم‌خوان باشد (شهر صنعتی → ساخت/صنعتی/ژنراتور؛ شهر گردشگری/رویدادی → مجالس/فیلم/دکور).

## اسلاگ ۴۰ شهر برای لینک‌دهی متقاطع
موجود: tehran · mashhad · isfahan · karaj · shiraz · tabriz · qom · ahvaz · kermanshah · urmia · rasht · zahedan · kerman · bandar-abbas · hamedan · yazd · ardabil · arak · zanjan · sari
جدید: qazvin · sanandaj · gorgan · khorramabad · birjand · semnan · bojnord · yasuj · shahrekord · ilam · asaluyeh · mahshahr · sirjan · bushehr · gonbad · kish · bandar-anzali · najafabad · kashan · qaemshahr

## اسلاگ پیلار برای /blog/ لینک
multi-branch-rental-management · rental-business-iran-market · rental-equipment-maintenance-schedule · rental-deposit-damage-management · equipment-roi-capital-efficiency · rental-contract-digital-signature · equipment-rental-calendar-reservations · rental-equipment-management-guide

## جمعیت‌های مرجع (عدد لاتین در فیلد population)
qazvin ۵۸۰هزار · sanandaj ۵۳۰هزار · gorgan ۴۰۰هزار · khorramabad ۳۵۰هزار · birjand ۲۳۰هزار · semnan ۲۰۰هزار · bojnord ۲۵۰هزار · yasuj ۱۴۰هزار · shahrekord ۱۹۰هزار · ilam ۱۲۰هزار · asaluyeh ۶۰هزار · mahshahr ۱۲۰هزار · sirjan ۲۵۰هزار · bushehr ۲۵۰هزار · gonbad ۱۵۰هزار · kish ۴۰هزار · bandar-anzali ۱۲۰هزار · najafabad ۳۰۰هزار · kashan ۲۰۰هزار · qaemshahr ۲۰۰هزار
(به عدد تبدیل کن: ۵۸۰هزار → 580000)
