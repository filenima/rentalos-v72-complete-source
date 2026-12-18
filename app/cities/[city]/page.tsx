import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cities, industryInfos, getCityBySlug } from "@/lib/city-industry-data";
// FIX(SEO-v66): قیمت FAQ شهرها از منبع واحد (getEffectivePlans) — مثل صفحات شهر×صنعت
import { getEffectivePlans, monthlyPriceOfYearly } from "@/lib/plans";
// v60: آیکون واقعی هر صنف از دادهٔ مرکزی صنایع (برای شبکهٔ «صنایع پشتیبانی‌شده»)
import { industries as allIndustries } from "@/lib/industry-data";
import { getBrandName, interpolateBrand, interpolateFaqs } from "@/lib/brand-interpolate";
import { generateBreadcrumbSchema, generateCityServiceSchema, generateFaqSchema, getSiteLogoUrl, getSiteUrl, type FaqItem } from "@/lib/seo";
import { JsonLd } from "@/components/seo/structured-data";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
// v60: جدول‌های محتوای بلند شهر در پوشش اسکرول افقی موبایل
import { wrapHtmlTables } from "@/lib/html-table-wrap";
import { toPersianDigits } from "@/lib/persian";
import { ArrowRight, ChevronLeft, Sparkles, Building2, Factory, CheckCircle2, HelpCircle, Boxes, Headset, Timer, MapPin, ShieldCheck, ClipboardCheck, type LucideIcon } from "lucide-react";

export function generateStaticParams() {
 return cities.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
// SPEED(v54): دامنه/برند/پارام مسیر موازی خوانده می‌شوند (کش سرور مشترک) —
// قبلاً سه await متوالی فقط تأخیر آبشاری می‌ساخت.
const [SITE_URL, paramsData, brand] = await Promise.all([
 getSiteUrl(), // FIX(v4-seo#3): دامنهٔ پویا (وایت‌لیبل)
 params,
 getBrandName(),
]);
 const { city } = paramsData;
 const cityData = getCityBySlug(city);
 if (!cityData) return { title: "شهر یافت نشد", description: "شهر موردنظر پیدا نشد." };
 // REBRAND(رنتال): عنوان دامنهٔ اجاره تجهیزات — قالب layout برند را می‌افزاید
 const title = `نرم‌افزار اجاره تجهیزات در ${cityData.name} | سیستم مدیریت اجاره`;
 // FIX(Local-SEO-v5): توضیح متای یونیک برای هر شهر — قبلاً قالب ثابت با تنها
 // جایگزینی نام شهر بود (برای ۴۰ شهر تقریباً یکسان؛ ریسک duplicate meta
 // description در Search Console). اکنون از حوزه‌های اجارهٔ واقعی شهر
 // (topIndustries) و استان ساخته می‌شود تا هر شهر توضیح متمایز داشته باشد.
 const topRentalFields = cityData.topIndustries?.[0] ?? "تجهیزات ساختمانی و رویداد";
 const description = interpolateBrand(`نرم‌افزار اجاره تجهیزات در ${cityData.name}${cityData.province && cityData.province !== cityData.name ? ` (${cityData.province})` : ""} برای ${topRentalFields}: رزرو بدون تکراری، قرارداد، ودیعه و بهره‌وری ناوگان — ۷ روز رایگان و مهاجرت از اکسل.`, brand);
 const url = `${SITE_URL}/cities/${cityData.slug}`;
 // FIX(SEO-v66): OG اختصاصی هر شهر — پالت/چیدمان متمایز بر اساس نام شهر
 const ogImage = `${SITE_URL}/api/og?title=${encodeURIComponent(title)}&type=city&city=${encodeURIComponent(cityData.name)}&province=${encodeURIComponent(cityData.province || "")}`;
 return {
 title, description,
 keywords: [`اجاره تجهیزات ${cityData.name}`, `نرم افزار اجاره تجهیزات ${cityData.name}`, `سیستم مدیریت اجاره ${cityData.name}`, `رزرو تجهیزات ${cityData.name}`, cityData.name, "رنتال"].map((k) => interpolateBrand(k, brand)),
 alternates: { canonical: url },
 openGraph: { title, description, url, type: "website", locale: "fa_IR", siteName: interpolateBrand("رنتال", brand), images: [{ url: ogImage, width: 1200, height: 630, alt: title }] },
 twitter: { card: "summary_large_image", title, description, images: [ogImage] },
 robots: { index: true, follow: true },
 };
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
// SPEED(v54): دامنه/پارام/برند/لوگو موازی خوانده می‌شوند (همه از کشِ برندینگ
// سرور) — قبلاً چهار await متوالی پشت‌سرهم فقط تأخیر آبشاری می‌ساخت.
const [SITE_URL, paramsData, brand, logoUrl] = await Promise.all([
 getSiteUrl(), // FIX(v4-seo#3): دامنهٔ پویا (وایت‌لیبل)
 params,
 getBrandName(),
 getSiteLogoUrl(),
]);
 const { city } = paramsData;
 const cityData = getCityBySlug(city);
 if (!cityData) notFound();

 const pageUrl = `${SITE_URL}/cities/${cityData.slug}`;
 // نکته سئو: SoftwareApplication + LocalBusiness به‌صورت سراسری از طریق
 // StructuredData در app/layout.tsx تزریق می‌شوند — اینجا فقط BreadcrumbList
 // اضافه می‌شود تا از تداخل @id و discard شدن هر دو توسط گوگل جلوگیری شود.
 const breadcrumbSchema = generateBreadcrumbSchema([{ name: "خانه", url: SITE_URL }, { name: "شهرها", url: `${SITE_URL}/cities` }, { name: cityData.name, url: pageUrl }]);

 // FIX(T5-Local-SEO): ProfessionalService اختصاصی هر شهر — areaServed = همین شهر
 // (+ استان) با NAP واقعی دفتر مرکزی (هماهنگ با LocalBusiness سراسری) و لوگوی
 // برند. قبلاً فقط LocalBusiness سراسری (شیراز) از layout تزریق می‌شد و هیچ
 // سیگنال «سرویس در این شهر» برای سئوی محلی وجود نداشت. بدون آدرس/geo جعلی.
 const cityServiceSchema = generateCityServiceSchema({
  cityName: cityData.name,
  province: cityData.province,
  pageUrl,
  brandName: brand,
  // SPEED(v54): لوگو بالاتر (موازی) خوانده شد
  logoUrl,
 });

 // FIX(GEO-S2/Mesh): «خدمات در شهرهای دیگر» — ۵ شهر همسایه برای مش لینک
 // داخلی محلی. اولویت: شهرهای هم‌استان (سیگنال جغرافیایی قوی)، سپس پرکنندهٔ
 // قطعی از بقیهٔ شهرها (چرخش بر اساس اندیس شهر تا مش بین ۴۰ صفحه متنوع بماند).
 const otherCityList = cities.filter((c) => c.slug !== cityData.slug);
 const sameProvinceList = otherCityList.filter((c) => c.province === cityData.province);
 const cityRot = Math.max(0, cities.findIndex((c) => c.slug === cityData.slug)) % Math.max(1, otherCityList.length);
 const rotatedOtherCities = [...otherCityList.slice(cityRot), ...otherCityList.slice(0, cityRot)];
 const neighborCities: typeof cities = [];
 const seenNeighbors = new Set<string>([cityData.slug]);
 for (const c of [...sameProvinceList, ...rotatedOtherCities]) {
  if (seenNeighbors.has(c.slug)) continue;
  seenNeighbors.add(c.slug);
  neighborCities.push(c);
  if (neighborCities.length >= 5) break;
 }

 // R14-K1 + FIX(SEO-v66): FAQPage اختصاصی شهر — سه اصلاح بحرانی:
 // (۱) قیمت‌ها دیگر هاردکد نیستند؛ از getEffectivePlans (منبع واحد — همان
 //     چیزی که صفحهٔ قیمت و صفحات شهر×صنعت نشان می‌دهند) می‌آیند تا با
 //     تغییر پلن‌ها از پنل، ۲۲۹ صفحه خودکار به‌روز شوند (ریسک قیمت کهنه).
 // (۲) چرخش ۳-واریانتی بر اساس اندیس شهر (cityIdx % 3) + تزریق
 //     topIndustries/جمعیت — پاسخ‌ها بین شهرها متمایز می‌شوند و الگوی
 //     «۲۲۹ صفحه با FAQ تقریباً یکسان» (سیگنال اسپم) حذف شد.
 // (۳) نقل‌قول‌پذیری برای GEO/AI حفظ شد (پاسخ مستقل و کامل).
 const cityIdx = Math.max(0, cities.findIndex((c) => c.slug === cityData.slug));
 const faqVariant = cityIdx % 3;
 const paidPlans = (await getEffectivePlans()).filter((p) => !p.hidden && p.priceToman > 0);
 const monthlyCompactFa = (yearlyToman: number) => {
 const millions = monthlyPriceOfYearly(yearlyToman) / 1_000_000;
 const s = millions >= 10 ? String(Math.round(millions)) : String(Math.round(millions * 10) / 10);
 return `${s.replace(".", "٫")}م`;
 };
 const priceSummary = paidPlans.length > 0
 ? `پلن‌های ماهانه: ${paidPlans.map((p) => `${p.name} ${monthlyCompactFa(p.priceToman)}`).join("، ")} تومان`
 : "قیمت به‌روز پلن‌ها در صفحهٔ قیمت‌گذاری آمده است";
 const topFields = (cityData.topIndustries || []).slice(0, 2).join(" و ");
 const fieldsClause = topFields ? `به‌ویژه برای حوزهٔ ${topFields}` : "برای همهٔ حوزه‌های اجاره";

 const supportAnswers = [
  `رنتال کاملاً ابری است و نیازی به نصب یا سرور محلی در ${cityData.name} ندارد؛ پشتیبانی تلفنی ۰۷۱-۳۲۶۲۲۴۹۳ (۹ صبح تا ۹ شب)، تیکت و چت داخل برنامه در دسترس است و مهاجرت فهرست تجهیزات، مشتریان و قیمت‌ها از اکسل رایگان انجام می‌شود.`,
  `پشتیبانی رنتال از ${cityData.province} هم تلفنی (۰۷۱-۳۲۶۲۲۴۹۳)، تیکتی و چت درون‌برنامه‌ای است؛ جلسهٔ آموزش آنلاین رایگان برای تیم شما برگزار می‌شود و داده‌های اکسلِ ${topFields || "تجهیزات و مشتریان"} بدون هزینه منتقل می‌شود.`,
  `نیازی به نمایندهٔ حضوری در ${cityData.name} نیست؛ رنتال ابری است، راه‌اندازی از راه دور انجام می‌شود، پشتیبانی ۰۷۱-۳۲۶۲۲۴۹۳ (۹ص تا ۹ش) و چت داخل برنامه پاسخ‌گوست و به‌روزرسانی‌ها خودکار و رایگان است.`,
 ];
 const doubleBookingAnswers = [
  `بله؛ تقویم اجارهٔ رنتال بازهٔ هر تجهیز را قفل می‌کند و اگر دستگاهی در بازهٔ درخواستی مشغول باشد، سیستم هشدار تعارض می‌دهد — برای شرکت‌های اجاره‌ای ${cityData.name} همانند همهٔ شهرها، بدون تفاوت فنی.`,
  `بله. همان لحظه که رزروی ثبت شود، بازهٔ آن تجهیز در تقویم قفل می‌شود و هر رزرو یا قرارداد جدیدِ هم‌زمان، هشدار تعارض می‌گیرد؛ مدیران ${cityData.name} علاوه بر آن، نمای ماهانه/هفتگی تقویم و فیلتر وضعیت (آماده/در اجاره/تعمیر) در اختیار دارند.`,
  `بله؛ موتور ضد-تعارض رنتال بازه‌های هم‌پوشان را می‌بندد و رزرو تکراری عملاً غیرممکن می‌شود. شرکت‌های ${cityData.name} ${fieldsClause} می‌توانند وضعیت لحظه‌ای ناوگان را هم روی موبایل ببینند.`,
 ];

 const cityFaqs: FaqItem[] = interpolateFaqs(
  [
   {
    question: `نرم‌افزار اجاره تجهیزات در ${cityData.name} چگونه پشتیبانی می‌شود؟`,
    answer: supportAnswers[faqVariant],
   },
   {
    question: `آیا رزرو تکراری (دوبل‌رزرو) در ${cityData.name} هم جلوگیری می‌شود؟`,
    answer: doubleBookingAnswers[faqVariant],
   },
   {
    question: `قیمت و دورهٔ آزمایشی سیستم اجاره تجهیزات چقدر است؟`,
    answer: `تریال ۷ روزهٔ رایگان بدون نیاز به کارت بانکی در دسترس است و همهٔ ماژول‌ها (رزرو، قرارداد، ودیعه، تحویل و تعمیرات) باز است. ${priceSummary} و پرداخت یک‌جا، اقساطی یا مرحله‌ای سالانه ممکن است.`,
   },
  ],
  brand
 );
 const faqSchema = generateFaqSchema(cityFaqs);

 const features = [
  "مدیریت تجهیزات و ناوگان اجاره‌ای",
  "رزرو و تقویم اجاره (بدون رزرو تکراری)",
  "قرارداد اجارهٔ چاپی و رسید ودیعه",
  "تحویل، بازگشت و چک‌لیست وضعیت",
  "تعمیرات و نگهداری (CMMS)",
  "بهره‌وری و نرخ استفادهٔ سرمایه",
  `پشتیبانی محلی در ${cityData.name}`,
 ];

 // v60: آیکون هر ویژگی — نقشهٔ ثابت سرور-رندر (بدون JS)
 const FEATURE_ICONS: LucideIcon[] = [
  Boxes, // مدیریت تجهیزات و ناوگان
  Timer, // رزرو و تقویم اجاره
  ShieldCheck, // قرارداد اجارهٔ چاپی و رسید ودیعه
  ClipboardCheck, // تحویل، بازگشت و چک‌لیست وضعیت
  Factory, // تعمیرات و نگهداری (CMMS)
  CheckCircle2, // بهره‌وری و نرخ استفادهٔ سرمایه
  Headset, // پشتیبانی محلی
 ];

 // v60: نگاشت slug صنف → آیکون واقعی (از lib/industry-data)
 const INDUSTRY_ICON_BY_SLUG = new Map(allIndustries.map((i) => [i.slug, i.icon]));

 return (
 <div className="flex min-h-screen flex-col bg-background" dir="rtl">
 <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
 <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <Link href="/cities" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" prefetch={false}><ArrowRight className="h-4 w-4" /> شهرها</Link>
 <Link href="/" className="inline-flex items-center gap-2" prefetch={false}>
 <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="h-3.5 w-3.5" /></span>
 <span className="text-sm font-bold">{brand}</span>
 </Link>
 </div>
 </header>
 <main className="flex-1">
 {/* ── v60: هیرو تیرهٔ سینمایی — گرادیان مش + گرید نقطه‌ای + شفق + الگوی آیکون ── */}
 <section className="sub-hero relative overflow-hidden">
 <div className="sub-hero-grid" aria-hidden="true">
 <div className="sub-hero-grid-move" />
 </div>
 <div className="sub-aur sub-aur-1 -top-36 right-[8%] hidden h-[22rem] w-[22rem] blur-3xl md:block" aria-hidden="true" />
 <div className="sub-aur sub-aur-2 -bottom-28 left-[5%] hidden h-[19rem] w-[19rem] blur-3xl md:block" aria-hidden="true" />
 {/* الگوی آیکون‌های بزرگ کم‌رنگ — تزئینی و سرور-رندر */}
 <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
 <Building2 className="absolute -right-6 top-16 h-44 w-44 rotate-6 text-white/[0.05]" strokeWidth={1} />
 <Factory className="absolute left-[12%] top-24 h-32 w-32 -rotate-6 text-white/[0.045]" strokeWidth={1} />
 <MapPin className="absolute right-[30%] bottom-10 h-24 w-24 text-white/[0.04]" strokeWidth={1} />
 </div>
 <div className="sub-hero-fade" aria-hidden="true" />

 <div className="relative mx-auto w-full max-w-4xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
 {/* Breadcrumb */}
 <nav aria-label="مسیر" className="flex items-center gap-1 text-xs text-slate-400">
 <Link href="/" prefetch={false} className="transition-colors hover:text-white">خانه</Link>
 <ChevronLeft className="h-3 w-3" aria-hidden="true" />
 <Link href="/cities" prefetch={false} className="transition-colors hover:text-white">شهرها</Link>
 <ChevronLeft className="h-3 w-3" aria-hidden="true" />
 <span className="font-semibold text-teal-200">{cityData.name}</span>
 </nav>

 {/* چیپ استان + شهر */}
 <div className="mt-6 flex flex-wrap items-center gap-2.5">
 <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-xs font-bold text-teal-100 backdrop-blur-md">
 <MapPin className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 استان {cityData.province}
 </span>
 <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-xs font-bold text-teal-100 backdrop-blur-md">
 <Building2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 {cityData.name}
 </span>
 </div>

 <h1 className="mt-6 max-w-3xl text-balance text-3xl font-extrabold leading-[1.25] tracking-tight text-white sm:text-4xl">
 {interpolateBrand(`نرم‌افزار اجاره تجهیزات رنتال در ${cityData.name}`, brand)}
 </h1>
 <p className="mt-5 max-w-2xl text-[15px] leading-8 text-slate-300 sm:text-lg sm:leading-9">
 رزرو و تقویم اجاره، قرارداد و ودیعه، تحویل و تعمیرات — مدیریت کامل شرکت اجاره‌ای در {cityData.name}
 </p>

 {/* آمارچه‌ها */}
 <div className="mt-8 flex flex-wrap items-center gap-2.5">
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <Boxes className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 {toPersianDigits(features.length)} ماژول کلیدی
 </span>
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <Headset className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 پشتیبانی محلی در {cityData.name}
 </span>
 <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-xs font-semibold text-emerald-100 backdrop-blur-md">
 <Timer className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
 ۷ روز آزمایش رایگان
 </span>
 </div>

 {/* دکمه‌های CTA */}
 <div className="mt-9 flex flex-col gap-2.5 sm:flex-row sm:items-center">
 <Link
 href="/"
 prefetch={false}
 className="inline-flex h-[48px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 px-7 text-[15px] font-extrabold text-white shadow-lg shadow-emerald-500/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/35 active:scale-[.98]"
 >
 شروع رایگان در {cityData.name}
 <ChevronLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 <Link
 href="/pricing"
 prefetch={false}
 className="inline-flex h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/[0.08] px-6 text-sm font-bold text-white/95 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/[0.14]"
 >
 مشاهدهٔ تعرفه‌ها
 </Link>
 </div>
 </div>
 </section>

 {/* ── v60: امکانات — شبکهٔ کارت‌های ویژگی (ریتم بخش روشن) ── */}
 <section className="py-14 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <div className="mb-8 flex items-center gap-3">
 <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary">
 <Boxes className="h-5 w-5" aria-hidden="true" />
 </span>
 <div>
 <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">{interpolateBrand(`امکانات رنتال در ${cityData.name}`, brand)}</h2>
 <p className="mt-1 text-sm leading-7 text-muted-foreground">همهٔ ماژول‌ها برای شرکت‌های اجاره‌ای {cityData.name} فعال است.</p>
 </div>
 </div>
 <ul className="grid gap-3 sm:grid-cols-2">
 {features.map((f, i) => {
 const FIcon = FEATURE_ICONS[i] || CheckCircle2;
 return (
 <li key={f} className="group flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10">
 <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105" aria-hidden="true">
 <FIcon className="h-4 w-4" />
 </span>
 <span className="text-sm font-medium leading-7 text-foreground">{f}</span>
 </li>
 );
 })}
 </ul>
 </div>
 </section>

 {/* ── v60: صنایع پشتیبانی‌شده — باند متناوب ── */}
 <section className="border-y border-border bg-muted/40 py-14 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <div className="mb-8 flex items-center gap-3">
 <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary">
 <Factory className="h-5 w-5" aria-hidden="true" />
 </span>
 <div>
 <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">{cityData.name} — صنایع پشتیبانی‌شده</h2>
 <p className="mt-1 text-sm leading-7 text-muted-foreground">برای هر حوزهٔ اجاره‌ای، قالب آماده و ماژول‌های اختصاصی.</p>
 </div>
 </div>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
 {industryInfos.map((ind) => {
 const IndIcon = INDUSTRY_ICON_BY_SLUG.get(ind.slug) || Factory;
 return (
 <Link key={ind.slug} href={`/cities/${cityData.slug}/industries/${ind.slug}`} prefetch={false} className="group flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10">
 <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary transition-transform duration-300 group-hover:scale-105" aria-hidden="true">
 <IndIcon className="h-4 w-4" />
 </span>
 <span className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">{ind.name}</span>
 <ChevronLeft className="ms-auto h-4 w-4 shrink-0 text-muted-foreground/50 transition-all group-hover:-translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
 </Link>
 );
 })}
 </div>
 </div>
 </section>

 {/* محتوای بلند سئو — ۱۵۰۰+ کلمه */}
 {cityData.longform && (
 <section className="py-14 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <article
 className="blog-content text-[15px] leading-8 text-foreground/90 sm:text-base sm:leading-9"
 dangerouslySetInnerHTML={{ __html: wrapHtmlTables(interpolateBrand(cityData.longform, brand)) }}
 />
 </div>
 </section>
 )}

 {/* R15-G (T1/ایندکس): سوالات متداول «قابل‌مشاهده» — محتوای FAQPage
 JSON-LD باید در صفحه دیده شود (راهنمای گوگل برای نتایج غنی FAQ؛
 اسکیمای بدون محتوای مرئی ریسک اسپم/حذف دارد). قبلاً فقط JSON-LD
 بدون رندر مرئی بود. */}
 <section className="border-y border-border bg-muted/40 py-14 sm:py-16" aria-labelledby="city-faq-heading">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <div className="mb-8 flex items-center gap-3">
 <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-teal-500/10 text-primary">
 <HelpCircle className="h-5 w-5" aria-hidden="true" />
 </span>
 <h2 id="city-faq-heading" className="text-xl font-extrabold text-foreground sm:text-2xl">سوالات متداول نرم‌افزار اجاره تجهیزات در {cityData.name}</h2>
 </div>
 <Accordion type="single" collapsible className="w-full">
 {cityFaqs.map((faq, index) => (
 <AccordionItem key={index} value={`city-faq-${index}`}>
 <AccordionTrigger className="text-right text-sm font-medium leading-relaxed sm:text-base">{faq.question}</AccordionTrigger>
 <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">{faq.answer}</AccordionContent>
 </AccordionItem>
 ))}
 </Accordion>
 </div>
 </section>

 {/* v60: CTA — پنل گرادیانی با هاله */}
 <section className="py-14 sm:py-16">
 <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
 <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-l from-primary/10 via-emerald-500/5 to-teal-500/10 p-6 sm:p-10">
 <div aria-hidden="true" className="pointer-events-none absolute -top-20 right-[10%] h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
 <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-[8%] h-52 w-52 rounded-full bg-teal-400/10 blur-3xl" />
 <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
 <div>
 <p className="text-lg font-extrabold text-foreground">{interpolateBrand(`شروع رایگان رنتال در ${cityData.name}`, brand)}</p>
 <p className="mt-1.5 text-sm leading-7 text-muted-foreground">۷ روز آزمایش رایگان — مهاجرت رایگان از اکسل در {cityData.name}</p>
 </div>
 <Link href="/" prefetch={false} className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/35">
 شروع رایگان
 <ChevronLeft className="h-4 w-4" aria-hidden="true" />
 </Link>
 </div>
 </div>
 </div>
 </section>

 {/* FIX(GEO-S2/Mesh): خدمات در شهرهای دیگر — ۵ شهر همسایه (هم‌استان اول) */}
 <div className="border-t border-border">
 <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
 <h2 className="text-lg font-extrabold text-foreground">خدمات در شهرهای دیگر</h2>
 <p className="mt-2 text-sm leading-7 text-muted-foreground">نرم‌افزار اجاره تجهیزات در شهرهای نزدیک {cityData.name} و شهرهای هم‌استانِ {cityData.province}:</p>
 <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
 {neighborCities.map((c) => (
 <Link key={c.slug} href={`/cities/${c.slug}`} prefetch={false} className="group flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
 <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
 {c.name}
 <ChevronLeft className="ms-auto h-3.5 w-3.5 text-muted-foreground/40 transition-all group-hover:-translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
 </Link>
 ))}
 </div>
 </div>
 </div>

 {/* FIX(v62-geo): با ۲۲۹ شهر، رندر همه به‌صورت «مزرعهٔ لینک» می‌شد —
     سقف ۳۰ شهر مرتبط (چرخشی قطعی بر اساس اندیس شهر) + لینک به هاب شهرها */}
 <div className="mx-auto w-full max-w-4xl px-4 pb-14 sm:px-6 lg:px-8">
 <h2 className="text-lg font-extrabold text-foreground">سایر شهرها</h2>
 <div className="mt-5 flex flex-wrap gap-2">
 {otherCityList.slice(cityRot, cityRot + 30).concat(otherCityList.slice(0, Math.max(0, cityRot + 30 - otherCityList.length))).map((c) => (
 <Link key={c.slug} href={`/cities/${c.slug}`} prefetch={false} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary">
 <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
 {c.name}
 </Link>
 ))}
 <Link href="/cities" prefetch={false} className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary transition-all hover:bg-primary/20">
 <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
 مشاهده همهٔ شهرها
 </Link>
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
 {/* FIX(T5-Local-SEO): ProfessionalService شهر — سرویس اجاره تجهیزات در همین شهر */}
 <JsonLd data={cityServiceSchema} />
 {/* R14-K1 (سئو): FAQPage اختصاصی هر شهر — نتایج غنی + GEO */}
 <JsonLd data={faqSchema} />
 </div>
 );
}
