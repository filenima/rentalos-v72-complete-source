"use client";

import * as React from "react";
import Script from "next/script";
import { getConsent } from "@/lib/marketing";

// ============ types ============
interface AnalyticsScriptsProps {
 /**
 * Meta Pixel ID (اختیاری — از env هم خوانده می‌شود)
 */
 metaPixelId?: string;
 /**
 * Google Ads ID (اختیاری — از env هم خوانده می‌شود)
 */
 googleAdsId?: string;
 /**
 * GA4 Measurement ID (اختیاری — از env هم خوانده می‌شود)
 */
 ga4MeasurementId?: string;
}

/**
 * AnalyticsScripts — بارگذاری اسکریپت‌های تحلیلی و ریتارگتینگ
 *
 * این کامپوننت اسکریپت‌های زیر را فقط در صورت consent کاربر بارگذاری می‌کند:
 * - Meta Pixel (Facebook Pixel) — برای ریتارگتینگ فیسبوک/اینستاگرام
 * - Google Ads (Conversion + Remarketing) — برای ریتارگتینگ گوگل
 * - GA4 (Google Analytics 4) — برای تحلیل ترافیک
 *
 * اگر کاربر consent نداده باشد، هیچ اسکریپتی بارگذاری نمی‌شود (no-op).
 * consent از localStorage (با کلید hoshhesab_consent) خوانده می‌شود.
 *
 * در محیط production:
 * - Meta Pixel ID از NEXT_PUBLIC_META_PIXEL_ID خوانده می‌شود
 * - Google Ads ID از NEXT_PUBLIC_GOOGLE_ADS_ID خوانده می‌شود
 * - GA4 Measurement ID از NEXT_PUBLIC_GA4_MEASUREMENT_ID خوانده می‌شود
 *
 * SPEED-SWEEP(F3): تزریق قبلی با document.createElement در mount (بلافاصله
 * بعد از هیدریشن) انجام می‌شد و با network فایل‌های فیس‌بوک/گوگل‌تگ‌منیجر
 * در جریان اولیهٔ صفحه رقابت می‌کرد. حالا همه با next/script با
 * strategy="lazyOnload" بارگذاری می‌شوند: بعد از window.onload + idle — یعنی
 * هیچ درخواست third-party در مسیر بحرانی لود نیست. کانستنت‌گیت و IDها
 * دست‌نخورده‌اند؛ رفتار ردیابی (trackMetaEvent و…) تغییری نکرده است.
 */
export function AnalyticsScripts({
 metaPixelId,
 googleAdsId,
 ga4MeasurementId,
}: AnalyticsScriptsProps) {
 const [ready, setReady] = React.useState(false);

 React.useEffect(() => {
 if (typeof window === "undefined") return;

 // بررسی consent
 const consent = getConsent();
 if (!consent) return; // هنوز تصمیم نگرفته — صبر کن

 // اگر analytics رد شده، چیزی بارگذاری نکن
 if (!consent.analytics) return;

 setReady(true);
 }, [metaPixelId, googleAdsId, ga4MeasurementId]);

 // خواندن IDها از props یا env
 const pixelId = metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID;
 const gAdsId = googleAdsId || process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
 const ga4Id = ga4MeasurementId || process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;

 if (!ready) return null;

 return (
 <>
 {/* بارگذاری Meta Pixel */}
 {pixelId ? (
 <Script
 id="meta-pixel-script"
 strategy="lazyOnload"
 dangerouslySetInnerHTML={{
 __html: `
!function(f,b,e,v,n,t,s)
 {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
 n.callMethod.apply(n,arguments):n.queue.push(arguments)};
 if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
 n.queue=[];t=b.createElement(e);t.async=!0;
 t.src=v;s=b.getElementsByTagName(e)[0];
 s.parentNode.insertBefore(t,s)}(window, document,'script',
 'https://connect.facebook.net/en_US/fbevents.js');
 fbq('init', '${pixelId}');
 fbq('track', 'PageView');
 `,
 }}
 />
 )
 : null}

 {/* بارگذاری Google Ads */}
 {gAdsId ? (
 <>
 <Script
 id="google-ads-script"
 strategy="lazyOnload"
 src={`https://www.googletagmanager.com/gtag/js?id=${gAdsId}`}
 />
 <Script
 id="google-ads-config"
 strategy="lazyOnload"
 dangerouslySetInnerHTML={{
 __html: `
 window.dataLayer = window.dataLayer || [];
 function gtag(){dataLayer.push(arguments);}
 gtag('js', new Date());
 gtag('config', '${gAdsId}', { anonymize_ip: true });
 `,
 }}
 />
 </>
 )
 : null}

 {/* بارگذاری GA4 (اگر قبلاً توسط initGA4 بارگذاری نشده) */}
 {ga4Id ? (
 <>
 <Script
 id="ga4-script"
 strategy="lazyOnload"
 src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
 />
 <Script
 id="ga4-config"
 strategy="lazyOnload"
 dangerouslySetInnerHTML={{
 __html: `
 window.dataLayer = window.dataLayer || [];
 function gtag(){dataLayer.push(arguments);}
 gtag('js', new Date());
 gtag('config', '${ga4Id}', { anonymize_ip: true });
 `,
 }}
 />
 </>
 )
 : null}
 </>
 );
}

// ============ helpers برای ارسال رویداد ============
/**
 * ارسال رویداد به Meta Pixel
 */
export function trackMetaEvent(
 event: string,
 params?: Record<string, unknown>
): void {
 if (typeof window === "undefined") return;
 // @ts-expect-error: fbq تزریق شده توسط Meta Pixel
 if (typeof window.fbq === "function") {
 // @ts-expect-error: fbq تزریق شده
 window.fbq("track", event, params || {});
 }
}

/**
 * ارسال conversion به Google Ads
 */
export function trackGoogleAdsConversion(
 conversionId: string,
 params?: Record<string, unknown>
): void {
 if (typeof window === "undefined") return;
 const w = window as unknown as { gtag?: (...args: unknown[]) => void };
 if (typeof w.gtag === "function") {
 w.gtag("event", "conversion", {
 send_to: conversionId,
...params,
 });
 }
}

export default AnalyticsScripts;
