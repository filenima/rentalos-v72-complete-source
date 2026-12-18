# گزارش بهینه‌سازی سرعت — Task 3-b (موبایل + لپ‌تاپ‌های ضعیف)

**تاریخ:** آذر ۱۴۰۴ · **دامنه:** بارگذاری سمت کلاینت در کل سایت (صفحات عمومی + پوستهٔ /app)
**اصل طلایی مأموریت:** هیچ ویژگی/انیمیشنی حذف نشد — فقط «چگونگی بارگذاری» بهینه شد.

---

## ۱) خلاصهٔ تغییرات اعمال‌شده

| # | فایل | مشکل (شدت) | اصلاح |
|---|------|------------|-------|
| ۱ | `components/blog/lazy-blog-widgets.tsx` **(جدید)** | framer-motion (~۳۵–۵۰KB gz) در مسیر بحرانی اولین لود «همهٔ» صفحات عمومی بلاگ بود (بالا) | wrapper کلاینت با `next/dynamic` + `ssr:false` + مونت فقط بعد از `requestIdleCallback` (timeout ۱٫۵s، fallback ۰٫۹s) |
| ۲ | `app/blog/page.tsx` (خط ۳۳) | import استاتیک `SavedArticlesFab` (بالا) | جایگزینی با `LazySavedArticlesFab` |
| ۳ | `app/blog/[slug]/page.tsx` (خط ۴۹) | import استاتیک `ArticleReadingTools` → framer-motion eager (بالا) | جایگزینی با `LazyArticleReadingTools` (props یکسان) |
| ۴ | `components/blog/saved-articles-fab.tsx` | پولینگ localStorage هر **۴ ثانیه** + `setItems(آرایهٔ جدید)` بی‌قید و شرط → رندر مجدد هر ۴s حتی بدون تغییر (متوسط) | مقایسهٔ رشتهٔ خام قبل از setState (رفع کامل رندر بی‌دلیل) + بازهٔ ۱۵s + حفظ مسیرهای فوری `storage`/`focus` |
| ۵ | `hooks/use-offline-sync.ts` | (الف) هر mount یک پینگ مستقل `/api/health` داشت → در /app دو mount (GlobalOfflineSync در layout + OfflineBanner در shell) = **دو fetch هر ۲۰ ثانیه** (بالا). (ب) بازهٔ ۲۰s < قاعدهٔ ۳۰s (متوسط). (ج) خود hook در تب مخفی pause نمی‌شد (متوسط) | مانیتور **singleton** سراسری (یک interval و یک fetch بین همهٔ mountها + خاموشی خودکار وقتی مصرف‌کننده‌ای نماند) + بازهٔ ۳۰s + گارد `document.hidden` + پینگ فوری روی `visibilitychange`/`online` + گارد هم‌پوشانی درخواست (`healthInFlight`) |
| ۶ | `components/trial-banner.tsx` (خط ۸۱) | پول ۶۰s وضعیت لایسنس حتی در تب مخفی (کم) | گارد `document.hidden` داخل interval + fetch بی‌صدا در بازگشت به تب (همان الگوی notification-center) |
| ۷ | `public/sw.js` | مهلت شبکه: ناوبری **۵s** و API **۸s** — روی شبکهٔ کندِ اما زنده (۳G، DNS کند، لپ‌تاپ ضعیف) پاسخ سالم بعد از مهلت می‌آمد و SW «پوستهٔ آفلاین» یا JSON خالی سرو می‌کرد = صفحهٔ «خراب/خالی» (بالا برای شبکهٔ ضعیف) | ناوبری **۱۰s** و API **۱۲s** (آفلاینِ واقعی همچنان فوری fallback می‌گیرد چون reject فوری است) + باج نسخه `hoosh-v3.2 → v3.3` برای تازه‌سازی کش کلاینت‌ها |

## ۲) اثر تخمینی روی وزن صفحه (استاتیک — build در سندباکس ممکن نیست)

- **/blog و /blog/[slug]:** حذف framer-motion + دو ویجت از JS اولیه ≈ **۴۰–۶۰KB gz کمتر** در مسیر بحرانی (دانلود + parse + کامپایل JS روی CPU ضعیف). مونت ویجت‌ها به idle موکول شد → رقابت صفر با هیدریشن/LCP.
- **همهٔ صفحات (پولینگ):** پینگ سلامت از «۲ درخواست در هر ۲۰ ثانیه» به «۱ درخواست در هر ۳۰ ثانیه» در /app = **~۶۶٪ کاهش بار پس‌زمینه**؛ در تب مخفی = **صفر درخواست**. شمارش IndexedDB صف هم singleton شد (نصف شد در /app).
- **بلاگ (رندر):** حذف رندر مجدد اجباری هر ۴ ثانیه در FAB ذخیره‌شده‌ها (روی گوشی میان‌رده = صرفه‌جویی باتری/CPU).
- **شبکهٔ ضعیف:** ناوبری‌هایی که قبلاً بین ۵–۱۰ ثانیه پاسخ می‌گرفتند و به‌اشتباه آفلاین می‌شدند، حالا پاسخ واقعی می‌گیرند (رفع «صفحهٔ خالی»).

## ۳) موارد ممیزی‌شده و سالم (بدون تغییر — عمداً)

- **لندینگ `/`:** صفر framer-motion؛ انیمیشن‌های CSS-only روی transform/opacity؛ `Reveal` با IntersectionObserver مشترک؛ `CountUp`/`OfferCountdown` فقط در viewport می‌چرخند؛ تصاویر صنایع `loading="lazy"` + `decoding="async"`؛ هیرو CSS خالص (LCP تصویر نیست) ✓
- **فونت‌ها (`lib/fonts.ts`):** Vazirmatn با `display:"swap"` + preload؛ JetBrains Mono با `preload:false` (۴۶۵ استفاده در پنل — حذف نشد) ✓
- **layout ریشه:** Sentry فقط با DSN واقعی و import پویا؛ SW فقط بعد از `load` ثبت می‌شود؛ Sonner Toaster از قبل `dynamic ssr:false`؛ اسکریپت‌های inline هر دو ES5 و < ۲KB ✓
- **تحلیل‌ها (`analytics-scripts.tsx`):** همهٔ اسکریپت‌ها `strategy="lazyOnload"` + گیت consent ✓ (فقط داخل /app مونت می‌شود)
- **notification-center:** ۶۰s + توقف کامل در تب مخفی + گارد هم‌پوشانی (`fetchingRef`) ✓
- **app-shell:** فازبندی ۵ مرحله‌ای مونت (uiPhase ۱٫۵s→۲۲s)، ~۶۰ ماژول با retryLazy/dynamic، سایدبار `React.memo` + کال‌بک‌های پایدار، prewarm فقط در production و غیر lite-mode، ویجت‌های آزمایشی هدر (تیکر/حضور زنده) با feature-flag خاموش ✓
- **پیش‌گرم چانک‌ها (`lib/module-prewarm.ts`):** فقط production، core پنج‌ماژوله در idle، ثانویه پلکانی با `requestIdleCallback` و غیرفعال روی lite-mode ✓
- **تصاویر:** همهٔ صفحات عمومی ممیزی شدند — هیروی بلاگ `priority`، بقیه lazy؛ `next.config.ts` با AVIF/WebP و کش ۲۴ساعت ✓
- **superadmin/ماژول‌ها:** همهٔ pollerهای سنگین داخل چانک‌های lazy هستند و فقط با باز شدن همان صفحه فعال می‌شوند ✓
- **middleware:** گیت ۳۰۷ فقط روی `/app` (کار Task قبلی) ✓

## ۴) توصیه‌های باقی‌مانده برای production (نیازمند استقرار/ابزار واقعی)

1. **سنجش باندل واقعی:** اجرای `ANALYZE=true bun run build` روی سرور با RAM کافی و بررسی سه چانک: shell اولیهٔ /app، چانک framer-motion بلاگ (حالا باید جدا/دیرآینده باشد)، و CSS لندینگ.
2. **CDN و فشرده‌سازی:** فعال‌سازی Brotli/gzip در پروکسی جلویی (Caddy) برای HTML/CSS/JS؛ سرو `/_next/static` و تصاویر از CDN لبه‌ای داخل ایران (ارزنگ/دراک/ابهید) برای TTFB موبایل.
3. **دامنه‌های تصویر:** `remotePatterns: [{hostname: "**"}]` در next.config را به دامنه‌های واقعی آپلود (مثلاً `self` + دامنهٔ OSS آپلودها) محدود کنید — هم امنیت هم جلوگیری از fetch تصاویر ناشناس کند.
4. **`experimental.optimizePackageImports`** از قبل گسترده است؛ قدم بعدی مفید: بررسی حذف `@mdxeditor/editor` از مسیرهای عمومی (اگر فقط پنل استفاده می‌کند، مطمئن شوید dynamic است).
5. **مانیتورینگ واقعی CWV:** نصب `web-vitals` + ارسال به سرویس تحلیلی با consent کاربر تا اثر این تغییرات روی LCP/INP موبایل اندازه‌گیری شود (در dev قابل اندازه‌گیری نیست).
6. **SW:** در نسخهٔ بعد می‌توان استراتژی «stale-while-revalidate» را برای `/_next/static` با `Cache-Control: no-cache` revalidation ترکیب کرد تا آپدیت‌ها سریع‌تر فعال شوند؛ رفتار فعلی (network-first برای HTML) درست و امن است.

## ۵) شواهد راستی‌آزمایی (سندباکس dev)

- `bunx eslint` روی هر ۶ فایل تغییرکردهٔ TS/TSX: **صفر خطا/هشدار** (sw.js توسط ignore-pattern الاگذاشته شد؛ با `node --check` سینتکس آن تأیید شد).
- `npx tsc -p` اسکوپ‌شده روی فایل‌های تغییریافته + کل گراف وابستگی‌شان: **صفر خطا**.
- `curl` صفحات عمومی بعد از تغییرات: `/` → **200** · `/blog` → **200** · `/blog/[slug]` → **200** · `/pricing` → **200** · `/auth` → **200**.
- `dev.log`: بدون خطای کامپایل/رندر (فقط ری‌استارت‌های مدیریتی supervisor مربوط به سقف حافظهٔ Turbopack در dev — پدیدهٔ شناخته‌شدهٔ سندباکس ۴GB، بی‌ربط به این تغییرات؛ کامپایل /app در dev به‌عمد توسط OOM-loop breaker سرکوب شد).
- HTML اولیهٔ `/blog` بعد از تغییر: ارجاع به `lazy-blog-widgets` موجود، ارجاعی به `framer` در مسیر بحرانی نیست.
