import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cities, industryInfos, bankNames, getCityBySlug, getIndustryInfoBySlug } from "@/lib/city-industry-data";
import { banks } from "@/lib/bank-data";
import { getIndustryBySlug } from "@/lib/industry-data";
import { generateCityIndustryLongform } from "@/lib/seo-longform";
import { generateBreadcrumbSchema, getSiteUrl, type FaqItem } from "@/lib/seo";
// FIX(7-FIX/faq-deep-template): قیمت‌های FAQ از منبع واحد پلن‌ها (ویرایش سوپرادمین
// + پله‌های افزایش قیمت) — نه هاردکد «۱٫۹م… ۱۴٫۹م».
import { getEffectivePlans, monthlyPriceOfYearly } from "@/lib/plans";
import { getBrandName, interpolateBrand } from "@/lib/brand-interpolate";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Building2, Factory, Sparkles, ChevronLeft, CheckCircle2, ArrowRight, Landmark } from "lucide-react";

// FIX(GEO-S2/TTFB): قبلاً `force-dynamic` بود → هر درخواست روی ۴۰۰ ترکیب
// شهر×صنعت از صفر رندر می‌شد (TTFB سنگین). دادهٔ شهر/صنعت از آرایه‌های استاتیک
// (lib/city-industry-data + lib/geo-extra) می‌آید نه دیتابیس → پررندر امن است.
// ISR: بازتولید هر ساعت + dynamicParams=true برای ترکیب‌های خارج از فهرست
// (در dev به‌صورت lazy رندر می‌شود — بدون build سنگین).
export const revalidate = 3600;
export const dynamicParams = true;

// پررندر همهٔ ترکیب‌های شهر×صنعت (۴۰ شهر × ۱۰ صنعت = ۴۰۰) — بدون هیچ کوئری DB
export function generateStaticParams() {
 return cities.flatMap((c) => industryInfos.map((ind) => ({ city: c.slug, industry: ind.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string; industry: string }> }): Promise<Metadata> {
 const { city, industry } = await params;
 const cityData = getCityBySlug(city);
 const industryData = getIndustryInfoBySlug(industry);
 if (!cityData ||!industryData) return { title: "صفحه یافت نشد", description: "صفحه موردنظر پیدا نشد." };
 // REBRAND(رنتال): عنوان دامنهٔ اجاره تجهیزات — قالب layout برند را می‌افزاید
 const brand = await getBrandName();
 const siteUrl = await getSiteUrl(); // Task 7-ج: دامنه از برندینگ (وایت‌لیبل)
 const title = `نرم‌افزار اجاره ${industryData.name} در ${cityData.name} | رنتال`;
 const description = interpolateBrand(`سیستم مدیریت اجاره تجهیزات برای ${industryData.name} در ${cityData.name} — رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و بازگشت، تعمیرات و بهره‌وری ناوگان با پشتیبانی فارسی`, brand);
 const url = `${siteUrl}/cities/${city}/industries/${industry}`;
 // FIX(SEO-v66): OG اختصاصی هر شهر×صنعت — پالت متمایز شهر
 const ogImage = `${siteUrl}/api/og?title=${encodeURIComponent(title)}&type=city&city=${encodeURIComponent(cityData.name)}&province=${encodeURIComponent(cityData.province || "")}`;
 // FIX(GEO-S2/UniqueTitle): قبلاً title رشتهٔ ساده بود و قالب layout «| رنتال»
 // را دوباره می‌چسباند → «... | رنتال | رنتال» (تکرار برند در سرتاسر
 // ۴۰۰ صفحه). `absolute` مانع اعمال template می‌شود و الگوی یونیک هر ترکیب:
 // «نرم‌افزار اجاره {صنعت} در {شهر} | رنتال» حفظ می‌شود.
 return {
 title: { absolute: title }, description,
 keywords: [`اجاره ${industryData.name}`, `نرم افزار اجاره تجهیزات ${cityData.name}`, `${industryData.name} ${cityData.name}`, `رزرو تجهیزات ${cityData.name}`, "رنتال", "سیستم اجاره تجهیزات"].map((k) => interpolateBrand(k, brand)),
 alternates: { canonical: url },
 openGraph: { title, description, url, type: "website", locale: "fa_IR", siteName: interpolateBrand("رنتال", brand), images: [{ url: ogImage, width: 1200, height: 630, alt: title }] },
 twitter: { card: "summary_large_image", title, description, images: [ogImage] },
 robots: { index: true, follow: true },
 };
}

export default async function CityIndustryPage({ params }: { params: Promise<{ city: string; industry: string }> }) {
 const { city, industry } = await params;
 const cityData = getCityBySlug(city);
 const industryData = getIndustryInfoBySlug(industry);
 if (!cityData ||!industryData) notFound();
 const brand = await getBrandName();
 const siteUrl = await getSiteUrl(); // Task 7-ج: دامنه از برندینگ (وایت‌لیبل)
 const industryFull = getIndustryBySlug(industry);
 // Task 23-I: محتوای بلند غنی صنعت + بخش‌های اختصاصی شهر (≥۲۰۰۰ کلمه)
 const longform = industryFull
 ? generateCityIndustryLongform(industryFull, {
 slug: cityData.slug,
 name: cityData.name,
 province: cityData.province,
 population: cityData.population,
 topIndustries: cityData.topIndustries,
 })
 : [];

 const pageUrl = `${siteUrl}/cities/${city}/industries/${industry}`;
 // نکته سئو: SoftwareApplication + LocalBusiness به‌صورت سراسری از طریق
 // StructuredData در app/layout.tsx تزریق می‌شوند — اینجا فقط BreadcrumbList
 // و FAQPage اضافه می‌شوند تا از تداخل @id جلوگیری شود.
 const breadcrumbSchema = generateBreadcrumbSchema([
 { name: "خانه", url: siteUrl },
 { name: cityData.name, url: `${siteUrl}/cities/${city}` },
 { name: industryData.name, url: pageUrl },
 ]);

 // FIX(7-FIX/faq-deep-template): قبلاً ۳ سوالِ قالبیِ تقریباً یکسان روی هر ۴۰۰ صفحهٔ
 // شهر×صنعت به‌عنوان FAQPage JSON-LD منتشر می‌شد (اسپم‌پترن گوگل با قیمت‌های هاردکد).
 // اکنون: (۱) اسکیمای FAQPage از این صفحات کاملاً حذف شد — سوالات فقط به‌صورت
 // محتوای قابل‌مشاهده (آکاردئون) می‌مانند تا الگوی «۴۰۰ صفحه با FAQPage تقریباً
 // یکسان» سیگنال اسپم ندهد؛ (۲) قیمت‌ها از getEffectivePlans (منبع واحد)،
 // (۳) متن سوال/پاسخ با دادهٔ شهر (جمعیت، استان، صنایع پرتقاضا) و چرخش قطعی
 // بر اساس اندیس شهر متنوع می‌شود — هر شهر واریانت سوال/پاسخ خودش را می‌گیرد.
 const cityIdx = Math.max(0, cities.findIndex((c) => c.slug === cityData.slug));
 const faqVariant = cityIdx % 3;
 const paidPlans = (await getEffectivePlans()).filter((p) => !p.hidden && p.priceToman > 0);
 const monthlyCompactFa = (yearlyToman: number) => {
 const millions = monthlyPriceOfYearly(yearlyToman) / 1_000_000;
 const s = millions >= 10 ? String(Math.round(millions)) : String(Math.round(millions * 10) / 10);
 return `${s.replace(".", "٫")}م`;
 };
 const priceSummary = paidPlans.length > 0
 ? `پلن‌های ماهانهٔ رنتال برای همین صنعت: ${paidPlans.map((p) => `${p.name} ${monthlyCompactFa(p.priceToman)}`).join("، ")} تومان`
 : "قیمت به‌روز پلن‌های رنتال در صفحهٔ قیمت‌گذاری آمده است";
 const pop = cityData.population ?? 0;
 const topDemand = (cityData.topIndustries || []).filter((t) => t !== industryData.name).slice(0, 2);
 const demandClause = topDemand.length > 0
 ? ` در کنار ${industryData.name}، صنایع پرتقاضای ${cityData.name} مثل ${topDemand.join(" و ")} هم در همان تقویم و قرارداد مدیریت می‌شوند.`
 : "";
 const suitabilityQ = [
 `آیا رنتال برای اجارهٔ ${industryData.name} در ${cityData.name} مناسب است؟`,
 `مدیریت شرکت اجارهٔ ${industryData.name} در ${cityData.name} با رنتال چگونه است؟`,
 `چرا اجاره‌دهندگان ${industryData.name} در ${cityData.name} رنتال را انتخاب می‌کنند؟`,
 ];
 const marketClause = pop >= 2_000_000
 ? `${cityData.name} کلان‌شهرِ استان ${cityData.province} است و حجم بالای رزرو ${industryData.name} در آن، تقویم ضدتداخل را به ابزار حیاتی مدیریت ناوگان تبدیل می‌کند.`
 : pop >= 1_000_000
 ? `در بازار رقابتی ${cityData.name} (استان ${cityData.province})، سرعت پاسخ به مشتری و نظم قراردادها مزیت اصلی اجاره‌دهندگان ${industryData.name} است.`
 : `از ${cityData.name} تا سراسر استان ${cityData.province}، شرکت‌های ${industryData.name} با یک سیستم و چند شعبه قابل مدیریت‌اند.`;
 const doubleBookingQ = [
 `جلوگیری از رزرو تکراری برای ${industryData.name} در ${cityData.name} چگونه است؟`,
 `چطور در فصل اوجِ اجارهٔ ${industryData.name} در ${cityData.name} جلوی دوبل‌رزرو را بگیریم؟`,
 `تقویم اجارهٔ ${industryData.name} در ${cityData.name} چطور از تداخل رزرو جلوگیری می‌کند؟`,
 ];
 const doubleBookingA = pop >= 2_000_000
 ? `تقویم اجارهٔ رنتال بازهٔ هر تجهیز را قفل می‌کند؛ اگر دستگاه در بازهٔ درخواستی مشغول باشد سیستم هشدار تعارض می‌دهد و اجازهٔ ثبت رزرو هم‌زمان روی همان تجهیز را نمی‌دهد. برای ناوگان‌های بزرگ ${cityData.name}، نمای تقویمی همهٔ تجهیزات یکجا قابل رزرو و قفل است.`
 : `تقویم اجارهٔ رنتال بازهٔ هر تجهیز را قفل می‌کند؛ اگر دستگاه در بازهٔ درخواستی مشغول باشد سیستم هشدار تعارض می‌دهد و اجازهٔ ثبت رزرو هم‌زمان روی همان تجهیز را نمی‌دهد — ریشه‌کنی دوبل‌رزرو و شرمنندگی پیش مشتری.`;
 const priceQ = [
 `قیمت نرم‌افزار اجاره تجهیزات برای ${industryData.name} چقدر است؟`,
 `هزینهٔ ماهانهٔ رنتال برای شرکت‌های ${industryData.name} چقدر است؟`,
 `تعرفه‌های استفاده از سیستم اجاره در ${cityData.name} چگونه است؟`,
 ];
 const faqItems: FaqItem[] = [
 { question: interpolateBrand(suitabilityQ[faqVariant], brand), answer: interpolateBrand(`بله؛ رنتال سیستم‌عامل مدیریت شرکت‌های اجاره تجهیزات است و همهٔ چرخهٔ اجاره — تقویم تجهیز، رزرو، قرارداد، ودیعه، تحویل/بازگشت و تعمیرات — را برای ${industryData.name} در ${cityData.name} پوشش می‌دهد. ${marketClause}${demandClause} تست رایگان ۷ روزه هم بدون کارت بانکی فعال می‌شود.`, brand) },
 { question: interpolateBrand(doubleBookingQ[faqVariant], brand), answer: interpolateBrand(doubleBookingA, brand) },
 { question: interpolateBrand(priceQ[faqVariant], brand), answer: interpolateBrand(`تریال ۷ روزهٔ رایگان بدون کارت بانکی فعال می‌شود؛ پس از آن ${priceSummary} — قابل پرداخت یک‌جا با تخفیف، اقساطی یا مرحله‌ایِ سالانه. برای ${industryData.name} در ${cityData.name} هزینهٔ راه‌اندازی جداگانه‌ای گرفته نمی‌شود.`, brand) },
 ];
 // NOTE(7-FIX): faqItems فقط برای آکاردئونِ قابل‌مشاهده است — اسکیمای FAQPage
 // عمداً emit نمی‌شود (دلایل بالا).

 const features = [
 "مدیریت تجهیزات و ناوگان اجاره‌ای",
 "رزرو و تقویم اجاره (بدون رزرو تکراری)",
 "قرارداد اجارهٔ چاپی و رسید ودیعه",
 "تحویل، بازگشت و چک‌لیست وضعیت",
 "تعمیرات و نگهداری (CMMS)",
 "بهره‌وری و نرخ استفادهٔ سرمایه",
 `پشتیبانی محلی در ${cityData.name}`,
 ];

 // ─── Task 7-هـ (۶): بانک‌های مورد استفاده این صنف در این شهر ───
 // کارت‌های بانک با لینک به /cities/{city}/industries/{industry}/banks/{bank}
 // → صفحات بانک دیگر «یتیم» نیستند (لینک زمینه‌ای + sitemap).
 // چون بانک‌ها ملی‌اند (در lib/city-industry-data نتوان شهری تفکیک کرد)، برای
 // یکی بودن محتوای هر ترکیب، ۶ بانک به‌صورت قطعی و چرخشی بر اساس شهر×صنف
 // انتخاب می‌شوند تا هر صفحه مجموعه/ترتیب متفاوتی داشته باشد (SEO یونیک).
 const bankHubSlugs = new Set(banks.map((b) => b.slug));
 const majorBanks = bankNames.filter((b) => bankHubSlugs.has(b.slug));
 // cityIdx بالاتر (بلوک FAQ) محاسبه شده — اینجا فقط indIdx لازم است
 const indIdx = Math.max(0, industryInfos.findIndex((i) => i.slug === industryData.slug));
 const bankOffset = (cityIdx * 5 + indIdx * 7) % majorBanks.length;
 const shownBanks = [
 ...majorBanks.slice(bankOffset),
 ...majorBanks.slice(0, bankOffset),
 ].slice(0, 6);

 // ─── FIX(GEO-S2/Mesh): «{صنعت} در سایر شهرها» همسایه‌محور شد ───
 // قبلاً همیشه ۸ شهر اول فهرست بود — مستقل از شهر فعلی (برای هر ترکیب یکسان).
 // اکنون: اول شهرهای هم‌استان (سیگنال جغرافیایی)، سپس چرخش قطعی بر اساس
 // اندیس شهر برای تنوع مش لینک داخلی بین ۴۰۰ صفحه.
 const otherCities = cities.filter((c) => c.slug !== cityData.slug);
 const sameProvinceCities = otherCities.filter((c) => c.province === cityData.province);
 const rot = cityIdx % Math.max(1, otherCities.length);
 const rotatedCities = [...otherCities.slice(rot), ...otherCities.slice(0, rot)];
 const meshCities: typeof cities = [];
 const seenCitySlugs = new Set<string>([cityData.slug]);
 for (const c of [...sameProvinceCities, ...rotatedCities]) {
  if (seenCitySlugs.has(c.slug)) continue;
  seenCitySlugs.add(c.slug);
  meshCities.push(c);
  if (meshCities.length >= 8) break;
 }

 return (
 <div className="flex min-h-screen flex-col bg-background" dir="rtl">
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="h-3.5 w-3.5" /></span>
 <span className="text-sm font-bold">{brand}</span>
 </Link>
 <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" prefetch={false}>صفحه اصلی <ArrowRight className="h-4 w-4" /></Link>
 </div>
 </header>
 <main className="flex-1">
 <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
 <nav aria-label="مسیر" className="mb-6 flex items-center gap-1 text-xs text-muted-foreground">
 <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">خانه</Link>
 <ChevronLeft className="h-3 w-3" />
 <Link href={`/cities/${city}`} prefetch={false} className="transition-colors hover:text-foreground">{cityData.name}</Link>
 <ChevronLeft className="h-3 w-3" />
 <span className="text-foreground">{industryData.name}</span>
 </nav>
 <div className="mb-8">
 <div className="mb-4 flex flex-wrap items-center gap-2">
 <Badge variant="secondary" className="text-xs"><Building2 className="h-3 w-3" />{cityData.name}</Badge>
 <Badge variant="outline" className="text-xs"><Factory className="h-3 w-3" />{industryData.name}</Badge>
 </div>
 <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">نرم‌افزار اجاره {industryData.name} در {cityData.name}</h1>
 <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">{interpolateBrand(`رنتال، سیستم‌عامل مدیریت اجاره تجهیزات برای ${industryData.name} در ${cityData.name} — رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و بازگشت، تعمیرات و بهره‌وری ناوگان`, brand)}</p>
 </div>

 <Card className="mb-8">
 <CardHeader>
 <div className="flex items-center gap-2">
 <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Sparkles className="h-4 w-4" /></div>
 <CardTitle className="text-base font-bold">{interpolateBrand(`امکانات رنتال برای ${industryData.name} در ${cityData.name}`, brand)}</CardTitle>
 </div>
 </CardHeader>
 <CardContent>
 <ul className="grid gap-2 sm:grid-cols-2">
 {features.map((f) => (
 <li key={f} className="flex items-start gap-2 text-sm text-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>
 ))}
 </ul>
 </CardContent>
 </Card>

 {/* ===== Task 23-I: محتوای بلند غنی — راهنمای کامل صنعت + شهر (≥۲۰۰۰ کلمه) ===== */}
 {longform.length > 0 && (
 <article className="mb-8 space-y-10">
 {longform.map((section, si) => (
 <section key={si} aria-labelledby={`ci-sec-${si}`}>
 <h2 id={`ci-sec-${si}`} className="mb-4 text-xl font-extrabold leading-snug text-foreground sm:text-2xl">
 {interpolateBrand(section.heading, brand)}
 </h2>
 <div className="space-y-3">
 {section.paragraphs?.map((p, pi) => (
 <p key={pi} className="text-sm leading-8 text-foreground/80 sm:text-base sm:leading-9">
 {interpolateBrand(p, brand)}
 </p>
 ))}
 </div>
 {section.bullets && (
 <ul className="mt-4 space-y-2.5 rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
 {section.bullets.map((b, bi) => (
 <li key={bi} className="text-sm leading-7 text-foreground/80 sm:text-[15px]">
 {interpolateBrand(b, brand)}
 </li>
 ))}
 </ul>
 )}
 {section.html && (
 <div
 className="blog-content mt-4 text-[15px] leading-8 text-foreground/90 sm:text-base sm:leading-9"
 dangerouslySetInnerHTML={{ __html: interpolateBrand(section.html, brand) }}
 />
 )}
 </section>
 ))}
 </article>
 )}

 {/* ===== Task 7-هـ (۶): بانک‌های مورد استفاده این صنف در این شهر ===== */}
 <section className="mb-8" aria-labelledby="city-industry-banks">
 <Card>
 <CardHeader>
 <div className="flex items-center gap-2">
 <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Landmark className="h-4 w-4" /></div>
 <CardTitle id="city-industry-banks" className="text-base font-bold">
 بانک‌های مورد استفاده {industryData.name} در {cityData.name}
 </CardTitle>
 </div>
 <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
 {interpolateBrand(`اکثر شرکت‌های ${industryData.name} در ${cityData.name} حساب‌های جاری و تنخواه خود را در این بانک‌ها نگه می‌دارند. با ثبت دریافت‌ها و پرداخت‌های اجاره در رنتال، وصول اجاره‌بها، بازگشت ودیعه و تسویه‌ها به‌صورت خودکار در گردش مالی شرکت اجاره‌ای ثبت می‌شود.`, brand)}
 </p>
 </CardHeader>
 <CardContent>
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
 {shownBanks.map((bank) => (
 <Link
 key={bank.slug}
 href={`/cities/${city}/industries/${industry}/banks/${bank.slug}`}
 prefetch={false}
 className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md hover:shadow-primary/5"
 >
 <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
 <Landmark className="h-4 w-4" />
 </span>
 <span className="min-w-0 flex-1">
 <span className="block text-sm font-bold text-foreground">{bank.name}</span>
 <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
 مدیریت مالی {industryData.name} با اتصال به {bank.name} در {cityData.name}
 </span>
 </span>
 <ChevronLeft className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
 </Link>
 ))}
 </div>
 </CardContent>
 </Card>
 </section>

 <Card className="mb-8">
 <CardHeader><CardTitle className="text-base font-bold">سوالات متداول</CardTitle></CardHeader>
 <CardContent>
 <Accordion type="single" collapsible className="w-full">
 {faqItems.map((faq, index) => (
 <AccordionItem key={index} value={`faq-${index}`}>
 <AccordionTrigger className="text-right text-sm font-medium leading-relaxed sm:text-base">{faq.question}</AccordionTrigger>
 <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">{faq.answer}</AccordionContent>
 </AccordionItem>
 ))}
 </Accordion>
 </CardContent>
 </Card>

 <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
 <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
 <div>
 <p className="text-sm font-bold text-foreground">{interpolateBrand(`شروع رایگان رنتال برای ${industryData.name} در ${cityData.name}`, brand)}</p>
 <p className="mt-1 text-xs text-muted-foreground">۷ روز آزمایش رایگان — بدون نیاز به کارت بانکی</p>
 </div>
 <Link href="/" prefetch={false} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">شروع رایگان <ChevronLeft className="h-3.5 w-3.5" /></Link>
 </div>
 </div>

 <div className="mt-10 border-t border-border pt-8">
 <h2 className="text-lg font-bold text-foreground">{industryData.name} در سایر شهرها</h2>
 <p className="mt-2 text-sm leading-relaxed text-muted-foreground">مدیریت اجارهٔ {industryData.name} در شهرهای نزدیک {cityData.name} و شهرهای هم‌استان:</p>
 <div className="mt-4 flex flex-wrap gap-2">
 {meshCities.map((c) => (
 <Link key={c.slug} href={`/cities/${c.slug}/industries/${industry}`} prefetch={false} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5">
 <Building2 className="h-3.5 w-3.5 text-primary" />{c.name}
 </Link>
 ))}
 </div>
 </div>

 <div className="mt-8 border-t border-border pt-8">
 <h2 className="text-lg font-bold text-foreground">سایر صنایع در {cityData.name}</h2>
 <div className="mt-4 flex flex-wrap gap-2">
 {industryInfos.filter((ind) => ind.slug!== industryData.slug).map((ind) => (
 <Link key={ind.slug} href={`/cities/${city}/industries/${ind.slug}`} prefetch={false} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5">
 <Factory className="h-3.5 w-3.5 text-primary" />{ind.name}
 </Link>
 ))}
 </div>
 </div>
 </div>
 </main>
 <footer className="mt-auto border-t border-border bg-card">
 <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
 <p>{brand} — تمامی حقوق محفوظ است.</p>
 <Link href="/" prefetch={false} className="font-medium text-primary transition-colors hover:text-primary/80">صفحه اصلی</Link>
 </div>
 </footer>
 <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
 </div>
 );
}
