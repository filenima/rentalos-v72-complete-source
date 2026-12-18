# SPEC — محتوای ۲۷ مقاله بلند Rental OS (v2)

## فایل و خروجی
- نوع فایل: TypeScript در `scripts/rental-longform-content/`
- هر بچ: `export const LONGFORM_BATCH_<N>: RentalLongformSpec[] = [ ... ]`
- ایمپورت تایپ: `import type { RentalLongformSpec } from "./types";`
- «Rental OS» در متن هر مقاله ۲ تا ۴ بار طبیعی بیاید.

## قواعد سخت (اعتبارسنجی خودکار — رد = خروج خطا)
1. **تعداد کلمات html ≥ ۳۰۰۰** (شمارش = حذف تگ‌ها → split فاصله). هدف بنویس ۳۱۰۰-۳۵۰۰.
2. **≥ ۸ عدد `<h2>`** — کاملاً `<h2>` بدون h1 (صفحه خودش h1 می‌گذارد).
3. **≥ ۴ عدد `<table>`** با ساختار کامل `<table><thead><tr><th>…</th></tr></thead><tbody><tr><td>…</td></tr></tbody></table>` — جدول‌ها دادهٔ واقعی‌نمای ایران (قیمت به تومان، مقایسه، چک‌لیست).
4. **بخش سوالات متداول**: دقیقاً `<h2>سوالات متداول</h2>` سپس ۵ تا ۷ بار الگوی `<h3>سؤال؟</h3>` + `<p>پاسخ ۴۰ تا ۹۰ کلمه‌ای خودبسنده</p>`.
5. **لینک داخلی**: ≥ ۶ لینک `<a href="/blog/...">` به مقالات فهرست مجاز (پیلارها + مقالات جدید این جدول)؛ ≥ ۲ لینک `/pricing`؛ ≥ ۱ لینک `/features`؛ ≥ ۱ لینک `/industries/<slug>`.
6. **تصویر**: ۱ تا ۲ `<img src="<از فهرست مجاز>" alt="…کلمه کلیدی کانونی…" loading="lazy" width="1200" height="630" />` فقط از ALLOWED_RENTAL_IMAGES در types.ts.
7. **CTA**: ۲ تا ۳ بلوک `<div class="cta-box"><p>…<a href="/pricing">…</a>…</p></div>` (اولی بعد از بخش دوم، آخری در جمع‌بندی).
8. **ارقام**: فقط فارسی ۰۱۲۳۴۵۶۷۸۹ در متن قابل‌مشاهده (در `href` و `src` لاتین آزاد). حداکثر ۵ رقم لاتین در کل متن.
9. **ممنوع مطلق**: کاراکتر چینی/ژاپنی/کره‌ای (CJK)، ایموجی، استایل inline، اسکریپت، تگ h1.
10. متادیتا: `metaTitle` ≤ ۶۵ کاراکتر؛ `metaDescription` و `excerpt` هر یک ۱۴۰-۱۷۵ کاراکتر؛ `title` ≤ ۶۵ کاراکتر.
11. `keywords`: ۸-۱۲ عبارت شامل کلیدواژه کانونی + حداقل ۳ لانگ‌تیل (مثل «اجاره ژنراتور در تهران قیمت»).
12. `relatedSlugs`: دقیقاً ۳ اسلاگ از پیلارهای منتشرشده.
13. لحن: متخصص ایرانی، مستقیم، بدون آب‌بندی؛ مثال‌های بازار ایران (تومان، شهرهای ایران، مناسبت‌ها).

## ساختار پیشنهادی html (الگو)
```
<p>قلاب همدلانه — درد واقعی مخاطب (۲-۳ جمله)</p>
<p>وعده مقاله + پاسخ سریع (۲-۳ جمله)</p>

<h2>عنوان بخش ۱ (تعریف/بازار)</h2> <p>…</p> <ul><li>…</li></ul>
<h2>بخش ۲ (انواع/انتخاب)</h2> <p>…</p> + جدول ۱
<div class="cta-box">…</div>
<h2>بخش ۳ (قیمت/نرخ)</h2> + جدول ۲ + <img>
<h2>بخش ۴ (قرارداد/ودیعه/ایمنی)</h2> + جدول ۳
<h2>بخش ۵ (مدیریت/سیستم)</h2> + جدول ۴
<h2>بخش ۶ (اشتباهات رایج/چک‌لیست)</h2>
<h2>بخش ۷ (نکات ایران/فصل)</h2>
<h2>بخش ۸ (جمع‌بندی عملی)</h2>
<h2>سوالات متداول</h2> + ۵-۷ سؤال
<div class="cta-box">…</div>
```

## اسلاگهای مجاز لینک داخلی /blog/
پیلارهای منتشرشده:
- multi-branch-rental-management
- rental-business-iran-market
- rental-equipment-maintenance-schedule
- rental-deposit-damage-management
- equipment-roi-capital-efficiency
- rental-contract-digital-signature
- equipment-rental-calendar-reservations
- rental-equipment-management-guide

مقالات جدید (هم‌زمان درج می‌شوند — لینک بدهید):
generator-rental-guide-iran · scaffolding-rental-guide · manlift-forklift-rental-guide · air-compressor-rental-guide · camera-lens-rental-guide · wedding-event-equipment-rental · film-lighting-rental-guide · tent-canex-rental-guide · exhibition-decor-rental-guide · stage-sound-rental-guide · rental-pricing-strategy-guide · rental-contract-clauses-guide · deposit-guarantee-management · late-return-penalty-guide · rental-crm-guide · equipment-warehouse-management · qr-code-equipment-tracking · rental-calendar-overbooking · preventive-maintenance-rental · rental-accounting-guide · buy-vs-rent-equipment · start-rental-business-iran · seasonal-demand-rental · rental-management-reports · rental-management-mistakes · construction-machinery-rental-iran · medical-equipment-rental-guide

## اسلاگ صنایع برای /industries/
construction · events · film · medical · industrial · power · security · tools · decoration · tents
