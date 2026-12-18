# گزارش شکار باگ — نسخه v10 (Bug Hunt)

تاریخ: ۲۰۲۶-۱۱-۲۲ • دامنه: اجزای کلاینت مسیر دمو/ثبت‌نام/ورود، برند، لینک‌ها، API، app-shell، هیدریشن، دارک‌مود
سرور dev روی :3000 فعال بود و در طول ممیزی ری‌استارت نشد. همهٔ فایل‌های ممنوعه (app/page.tsx، landing-v5، layout، superadmin* و…) دست‌نخورده ماندند.

خلاصهٔ صحت‌سنجی نهایی: `bunx eslint` روی هر ۱۱ فایل اصلاح‌شده بدون حتی یک خطا/هشدار؛ مسیرهای `/auth`، `/auth?start=demo`، `/calculators` و `/app` پس از اصلاحات 200 شدند (کامپایل مجدد سنگین /app حدود ۳۰ ثانیه — رفتار طبیعی dev روی سرور ۴GB).

---

## پاس ۱ — جریان دمو/ثبت‌نام/ورود (auth-view + auth page + demo-provider)

### ۱-۱) بحرانی — مسابقهٔ ناوبری در همهٔ مسیرهای موفقیت احراز هویت
- **فایل:** `components/auth-gate.tsx:389-395` (قدیمی)
- **توضیح:** `onOpenChange(false)` در انتهای هر مسیر موفق (ورود عادی، ۲FA، ساخت تریال، ریدایرکت دمو) صدا زده می‌شود و هندلر آن بلافاصله `window.location.assign("/")` را اجرا می‌کرد. این ناوبری با `onAuthed → fetch("/app") → assign("/app")` مسابقه می‌داد و چون کامپایل `/app` ده‌ها ثانیه طول می‌کشد، تقریباً همیشه لندینگ می‌برد: کاربر بعد از ورود موفق به صفحهٔ اصلی پرتاب می‌شد؛ در حالت تریال، مودال `TrialSuccessModal` (نام کاربری/رمزی که باید ذخیره می‌کرد) هرگز دیده نمی‌شد؛ در دکمهٔ «مشاهده دمو» داخل فرم، assign دوم assign اول را لغو می‌کرد.
- **وضعیت: FIXED** — الگوی `authedRef` + خروج تأخیری (۸۰۰ms) به لندینگ که در صورت موفقیت لغو می‌شود؛ ست‌شدن فلگ در هر ۴ مسیر موفق (`runDemoAccess`، `handleTrialCreate`، `handleUserLoginSuccess`، `handleSuperAdminLoginSuccess`) و در ریدایرکت دمو؛ پاک‌سازی تایمر در unmount؛ بستن مودال تریال بدون ورود به پنل → بازگشت به لندینگ (قبلاً کاربر روی گیت خالی گیر می‌کرد).
- **شدت:** Critical

### ۱-۲) res.json بدون guard در ورود دمو گیت
- **فایل:** `components/auth-gate.tsx:159`
- **توضیح:** پاسخ غیر-JSON (صفحهٔ خطای پروکسی 502/504) → SyntaxError خام با پیام انگلیسی در toast.
- **وضعیت: FIXED** — `res.json().catch(() => ({}))` + تایپ امن. **شدت:** Medium

### ۱-۳) پاسخ ناقص تریال → TypeError
- **فایل:** `components/auth-gate.tsx:240-254`
- **توضیح:** `data.user.username` بدون بررسی وجود `user` → «Cannot read properties of undefined» در toast؛ به‌علاوه همان مشکل json بدون guard.
- **وضعیت: FIXED** — guard کامل + پیام فارسی «پاسخ سرور کامل نیست». **شدت:** Medium

### ۱-۴) همان دو مورد در AuthView و AppShell
- `components/views/auth-view.tsx:567-579` — **FIXED** (json بدون guard در مسیر fallback دمو).
- `components/app-shell.tsx:2060` و `:2171` (هندلرهای تریال/دموی داخل پوسته) — **FIXED** (هر دو + گارد `data.user` در 2072).
- **شدت:** Medium

### ۱-۵) مسدودسازی نادرست endpointهای مجاز در حالت دمو
- **فایل:** `components/demo-provider.tsx:37-53`
- **توضیح:** وقتی fetch با شیء `Request` صدا زده می‌شد، `input.url` آدرس کامل (`http://…`) بود و `startsWith("/api/auth/")` هرگز مطابقت نمی‌داد → مسیرهای مجازِ دمو (auth/trial/demo/POS) بلاک می‌شدند.
- **وضعیت: FIXED** — استخراج pathname با `new URL(raw, "http://localhost")`. **شدت:** Medium

### موارد بررسی‌شده و سالم
- `app/auth/page.tsx` — سبک و درست؛ searchParams با await.
- `components/auth-gate-shell.tsx` — حلقهٔ self-heal سقف‌دار (۴۰ تلاش)، شمارندهٔ ثانیه deterministic؛ بدون باگ.
- `demo-provider` — پچ fetch با cleanup درست؛ الگوی startedRef در برابر strict-mode سالم.
- نکتهٔ عملیاتی: پاسخ 000/۵۰s گاه‌به‌گاه `/app` = کامپایل سنگین گراف dev روی ۴GB (مستند در کامنت‌های کد)، نه باگ.

---

## پاس ۲ — باقی‌ماندهٔ برند «هوش» (رشته‌های قابل‌مشاهده)

### FIXED
- `components/tax-calculator-section.tsx:604` — «فیش برآوردی ۱۴۰۴ — هوش … — hoosh» → «— Rental OS» (متن قابل‌کپی کاربر).
- `components/tax-calculator-section.tsx:711` — «اظهارنامهٔ ارزش افزوده … — هوش … — hoosh» → «— Rental OS».
- `components/views/landing-view.tsx:700` — کارت اکوسیستم `name: "هوش"` → `"Rental OS"` (slug لینک عمداً دست‌نخورده چون شناساگر است).
- **هم‌رده (برند قدیمی «افق پلاس» در app-shell):** `components/app-shell.tsx` — «کاربر افق پلاس» (:3685)، «مهمان افق پلاس» (:2985)، `guest@ofoghplus.ir` (:2988)، fallback عنوان «افق پلاس» (:1870) → همگی «Rental OS». **شدت:** Medium

### PENDING (خارج دامنهٔ مجاز این مأموریت)
- `components/views/superadmin-login.tsx:99,207,213` و `components/views/superadmin-panel.tsx:9621,9837,10621` — برند «هوش» قابل‌مشاهده؛ **فایل ممنوعه** (superadmin*).
- `components/views/support-view.tsx:292,581` — نام «هوش‌یار» (دستیار AI)؛ تصمیم محصولی می‌خواهد.
- باقی‌ماندهٔ گستردهٔ برند «افق پلاس»: `app/page.tsx` (ممنوعه)، `app/not-found.tsx:51`، `support-view.tsx:63,120,310`، `help-view.tsx:76-93`، `command-palette.tsx:545`، `push-permission.tsx:127`، `financial-health-section.tsx` (چند مورد)، `lib/nobatime-ecosystem-data.ts` (منبع عنوان تب «افق پلاس | …» در صفحات ecosystem). پیشنهاد: یک پاس rebrand متمرکز جداگانه.
- عنوان متادیتای `/ecosystem/hoosh`仍是 «افق پلاس | … | Rental OS» — برند mixed؛ خارج دامنهٔ components.

---

## پاس ۳ — لینک‌های ناوبری/فوتر

- همهٔ لینک‌های ناوبری و فوتر اصلی (`components/views/_marketing-shell.tsx:621-711`، `landing-view.tsx:730`، `tax-calculator-section.tsx:863,873`، `auth-gate.tsx:406,458`) با curl بررسی شدند: `/features`، `/industries`، `/compare`، `/ecosystem`، `/tutorials`، `/taxes`، `/api-docs`، `/widgets`، `/partners`، `/seo/online-accounting-software-iran`، `/seo/cloud-accounting-modian`، `/podcasts`، `/cities`، `/banks`، `/portal/register`، `/pricing` و ۴ اسلاگ اکوسیستم — **همگی 200**.
- فوتر پنل کاربر (app-shell:3109) دکمه‌های داخلی setView دارد — سالم.
- **وضعیت: هیچ لینک شکسته‌ای یافت نشد (no fix needed).** نکتهٔ فرعی: `app/ecosystem/[slug]` برای slug ناموجود هم 200 برمی‌گرداند (soft-404) — پیشنهاد notFound() در فرصت بعدی (خارج دامنه).

---

## پاس ۴ — بررسی نقطه‌ای API

- توکن دمو: `POST /api/demo/access` → موفق (توکن JWT ۲۴۴ کاراکتری).
- `GET /api/dashboard` → **200** (شکل: `{success, data}`)
- `GET /api/products` → **200** (۲۲.۸KB، `{success, data, total, limit, offset}`)
- `GET /api/notifications` → **200** (`{success, data, unreadCount}`)
- پس از اصلاحات هم دوباره تست شد → سالم. **وضعیت: بدون باگ کد-سطح.**

---

## پاس ۵ — منابع کرش app-shell.tsx

- **window/document در مسیر رندر:** بررسی همهٔ ۲۵+ نقطهٔ استفاده — همگی داخل effect/callback یا گارد `typeof window`؛ AppShell از مسیر `ssr:false` لود می‌شود → **بدون ریسک**.
- **JSON.parse:** تنها مورد (:1081، رمزگشایی JWT) داخل try/catch است → سالم.
- **FIXED (Medium):** `app-shell.tsx:2060/2072/2171` — json بدون guard + TypeError پاسخ ناقص تریال (شرح در پاس ۱-۴).
- **یافتهٔ متدولوژیک مهم (ثبت برای آینده):** خروجی ابزارها رشتهٔ `[m` را به‌عنوان escape انسی «می‌خورَند» — خط `const [mobileNavOpen, …` در نمایش «const obileNavOpen, …» دیده می‌شد و شبیه خطای سینتکس بود؛ با od/بایت‌ها صحت‌سنجی شد که فایل سالم است. در ادیتورهای RTL/ANSI حتماً بایت‌ها را ببینید، نه رندر را.

---

## پاس ۶ — بهبودهای ایمن کارایی

- **FIXED:** `React.memo` برای `SidebarHeader` (app-shell.tsx:3412) و `SidebarFooter` (:3604) + ۴ هندلر پایدار `useCallback` (`toggleSidebarCollapsed`، `closeMobileNav`، `openAccountView`، `openAccountFromMobile` در :896-906) — قبلاً هر تغییر state (toast، ticker، سوئیچ ماژول) فوتر/هدر سایدبار را دوباره رندر می‌کرد.
- **از قبل موجود و کافی:** `SidebarNav` با React.memo + `grouped/groupTitles` با useMemo؛ ~۹۰ ماژول با dynamic()/retryLazy؛ prewarm در idle. هیچ ایمپورت سنگین استاتیک باقی نمانده → فرصت redesigned لازم نبود.

---

## پاس ۷ — دام‌های هیدریشن در viewها

- **FIXED (High):** `components/app-shell-loader.tsx:54` — `Math.random()` در مقدار اولیهٔ useState؛ AppShellLoader در SSR رندر می‌شود (import مستقیم در app/app/page.tsx) → mismatch متن نکتهٔ چرخشی. الگوی امن: شروع از ۰.
- **FIXED (High):** `components/tax-calculator-section.tsx:417-431` — `useNow` با `new Date()` اولیه + رندر مستقیم («زنده — {toJalali(now)}» و شمارش معکوس DeadlineCard) روی صفحهٔ SSR شدهٔ `/calculators` → اختلاف timezone سرور/کلاینت = mismatch تضمینی. الگوی null-until-mount + جای‌نگهدار «در حال محاسبه…» (رعایت قانون هوک‌ها: useMemo قبل از return مشروط).
- **بررسی و سالم:** blog-view (فقط ssr:false)، newsletter-widget (variant در effect)، price-ticker (effect)، `new Date` هدر app-shell (ssr:false)، trial-success-modal (درون handler کپی).

---

## پاس ۸ — دارک‌مود (bg-white و هم‌رده‌ها در پنل کاربر) — ۵ مورد اصلی

1. **FIXED (High):** `components/ux/locked-module-dialog.tsx:34-36` — کانتینر شیشه‌ای سفید + گرادیان روشن inline + `text-foreground` → در دارک‌مود متن عنوان نامرئی. اکنون `bg-card/95 + border-border/60` + هدر amber با `dark:` (در حالت روشن ظاهر تقریباً یکسان).
2. **FIXED:** `locked-module-dialog.tsx:55-63` — باکس amber و فوتر `bg-white/40` → `dark:bg-amber-950/…` و `dark:bg-white/5`.
3. **FIXED (High):** `components/ux/module-help-popup.tsx:31-32` — همین باگ کانتینر (متن راهنمای ماژول در دارک نامرئی) → `bg-card/95`.
4. **FIXED:** `module-help-popup.tsx:81-89` — باکس نکتهٔ amber + فوتر → dark variants.
5. **FIXED:** `components/modules/license-management.tsx:297-304` (کارت amber امنیتی لایسنس) و `components/ux/social-proof.tsx:214` (بج کاربران) → dark variants افزایشی.
- **عمداً دست‌نخورده (قابل‌دفاع):** `account-view.tsx:1630` پد QR سفید (اسکن‌پذیری)، پیش‌نمایش‌های چاپ/سند (کاغذ سفید)، پریست‌های storefront، landing-dynamic (طراحی light-only با colorScheme:light).

---

## فایل‌های اصلاح‌شده (۱۱)

`components/auth-gate.tsx` • `components/views/auth-view.tsx` • `components/demo-provider.tsx` • `components/tax-calculator-section.tsx` • `components/views/landing-view.tsx` • `components/app-shell.tsx` • `components/app-shell-loader.tsx` • `components/ux/locked-module-dialog.tsx` • `components/ux/module-help-popup.tsx` • `components/modules/license-management.tsx` • `components/ux/social-proof.tsx`

## اقدامات پیشنهادی بعدی

1. پاس rebrand متمرکز «افق پلاس» (۱۰+ فایل + متادیتا/ecosystem).
2. تصمیم محصولی دربارهٔ نام «هوش‌یار» و رشته‌های superadmin (پس از رفع محدودیت فایل ممنوعه).
3. `notFound()` برای slugهای ناموجود ecosystem.
4. تست مرورگر واقعی (Playwright) برای مسیر کامل: لندینگ → دمو → پنل → تریال، پس از این اصلاحات ناوبری.
