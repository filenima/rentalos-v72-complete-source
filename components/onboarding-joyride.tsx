"use client";

import * as React from "react";
import { Joyride, type Step, type Styles, type Locale, type EventData, type PartialDeep } from "react-joyride";
import { Sparkles } from "lucide-react";
import { toPersianDigits } from "@/lib/persian";

interface OnboardingJoyrideProps {
 run: boolean;
 onComplete: () => void;
 /**
 * Callback اختیاری برای واکنش به تغییر مرحله‌ی تور.
 * فراخوانی می‌شود با (stepIndex, type) که type می‌تواند "step:before" یا "tour:end" باشد.
 * برای مثال: باز کردن فرم فاکتور پیش از نمایش مرحله‌ی ۳ (اندیس ۲).
 */
 onStep?: (stepIndex: number, type: string) => void;
}

const STORAGE_KEY = "hoshhesab_tour_done";
// اگر تور قدیمی هم قبلاً تکمیل شده باشد، تور جدید را نمایش نده
const LEGACY_STORAGE_KEY = "hoshhesab.tour.completed.v1";

/** آیا تور joyride قبلاً تکمیل/رد شده است؟ */
export function isJoyrideTourDone(): boolean {
 if (typeof window === "undefined") return false;
 try {
 if (localStorage.getItem(STORAGE_KEY) === "1") return true;
 if (localStorage.getItem(LEGACY_STORAGE_KEY) === "1") return true;
 } catch {
 /* ignore */
 }
 return false;
}

/** ثبت وضعیت تکمیل تور در localStorage */
function markTourDone() {
 try {
 localStorage.setItem(STORAGE_KEY, "1");
 } catch {
 /* ignore */
 }
}

/**
 * ثبت تکمیل/رد تور از بیرون (R13-2-a) — ویزارد راه‌اندازی (SetupWizard)
 * جایگزین اجرای خودکار تور شده است؛ بعد از تکمیل یا ردِ ویزارد، همین فلگ
 * را هم می‌گذارد تا منطق‌های وابسته به تور (مانند پاپ‌آپ «ایمیل‌تان را
 * امن کنید») به‌درستی فعال شوند و ویزارد در ورود بعدی دوباره باز نشود.
 */
export function markJoyrideTourDone() {
 markTourDone();
}

/**
 * پاک‌سازی وضعیت تکمیل تور — برای شروع مجدد تور از منوی کاربری.
 */
export function resetJoyrideTour() {
 try {
 localStorage.removeItem(STORAGE_KEY);
 localStorage.removeItem(LEGACY_STORAGE_KEY);
 } catch {
 /* ignore */
 }
}

// ============ Locale فارسی ============
const PERSIAN_LOCALE: Locale = {
 back: "قبلی",
 close: "بستن",
 last: "پایان",
 next: "بعدی",
 skip: "رد کردن",
};

// ============ مراحل تور ============
// توجه: در react-joyride v3، ویژگی صحیح برای غیرفعال‌کردن beacon ابتدایی
// «skipBeacon» است (نه «disableBeacon» قدیمی).
const TOUR_STEPS: Step[] = [
 {
 target: "[data-tour='sidebar']",
 placement: "left-start",
 title: "منوی اصلی",
 content:
 "از این منو به تمام بخش‌های رنتال دسترسی دارید. بخش‌ها مرتب شده‌اند: اجاره و عملیات (رزرو، قرارداد، تجهیزات، تحویل، تعمیرات)، مالی و بانک، هوشمند و سیستم.",
 isFixed: true,
 skipBeacon: true,
 },
 {
 target: "[data-tour='quick-create']",
 placement: "bottom",
 title: "ثبت سریع رزرو",
 content:
 "با این دکمه به ماژول رزرو و تقویم اجاره می‌روید و می‌توانید رزرو جدید ثبت کنید — تجهیز، مشتری و بازهٔ اجاره را در چند ثانیه انتخاب می‌کنید.",
 isFixed: true,
 skipBeacon: true,
 },
 {
 target: "[data-tour='ai-assistant']",
 placement: "top",
 title: "دستیار هوشمند اجاره",
 content:
 "با کلیک روی این دکمه، دستیار هوشمند اجاره باز می‌شود. می‌توانید به زبان فارسی سوال بپرسید، گزارش بهره‌وری ناوگان بخواهید یا تحلیل درآمد اجاره دریافت کنید.",
 isFixed: true,
 skipBeacon: true,
 },
 {
 target: "[data-tour='cmd-k']",
 placement: "bottom",
 title: "جستجوی پیشرفته (Ctrl+K)",
 content:
 "با کلیک روی این دکمه یا فشردن Ctrl+K، پنل جستجوی پیشرفته باز می‌شود. می‌توانید رزرو، تجهیز، مشتری یا فاکتور را به‌سرعت پیدا کنید.",
 isFixed: true,
 skipBeacon: true,
 },
 {
 target: "[data-tour='settings']",
 placement: "bottom",
 title: "تنظیمات حساب کاربری",
 content:
 "با کلیک روی آواتار خود و سپس «تنظیمات حساب»، می‌توانید پروفایل، امنیت، اعلان‌ها، قالب برنامه، میانبرها و انتقال داده از نرم‌افزار دیگر را مدیریت کنید.",
 isFixed: true,
 skipBeacon: true,
 },
];

// ============ Override استایل‌ها (تم teal رنتال + Vazirmatn) ============
// RENTAL OS: رنگ تور از indigo به teal (هم‌خانوادهٔ رنگ اصلی محصول) تغییر کرد
const TOUR_PRIMARY = "#0D9488"; // teal-600
const TOUR_PRIMARY_DARK = "#0F766E"; // teal-700

const TOUR_STYLES: PartialDeep<Styles> = {
 beacon: {
 backgroundColor: TOUR_PRIMARY,
 borderRadius: "50%",
 },
 beaconInner: {
 backgroundColor: "#14B8A6",
 },
 beaconOuter: {
 backgroundColor: TOUR_PRIMARY,
 },
 tooltip: {
 borderRadius: "0.75rem",
 boxShadow: "0 10px 40px -10px rgba(13, 148, 136, 0.4)",
 fontFamily:
 "var(--font-vazirmatn), ui-sans-serif, system-ui, -apple-system, sans-serif",
 padding: "0",
 textAlign: "right",
 },
 tooltipContainer: {
 textAlign: "right",
 },
 tooltipContent: {
 padding: "12px 16px 16px",
 fontSize: "13px",
 lineHeight: 1.7,
 },
 tooltipTitle: {
 fontSize: "14px",
 fontWeight: 700,
 color: "#0f172a",
 padding: "14px 16px 0",
 display: "flex",
 alignItems: "center",
 gap: "8px",
 },
 tooltipFooter: {
 padding: "8px 12px",
 borderTop: "1px solid #e2e8f0",
 marginTop: "0",
 flexDirection: "row-reverse", // RTL: دکمه بعدی در سمت چپ
 gap: "6px",
 },
 buttonBack: {
 backgroundColor: "transparent",
 color: "#64748b",
 border: "1px solid #e2e8f0",
 borderRadius: "0.5rem",
 padding: "6px 14px",
 fontSize: "12px",
 fontWeight: 500,
 fontFamily:
 "var(--font-vazirmatn), ui-sans-serif, system-ui, -apple-system, sans-serif",
 },
 buttonClose: {
 backgroundColor: "transparent",
 color: "#94a3b8",
 width: "28px",
 height: "28px",
 padding: 0,
 },
 buttonPrimary: {
 backgroundColor: TOUR_PRIMARY,
 color: "#ffffff",
 borderRadius: "0.5rem",
 padding: "6px 16px",
 fontSize: "12px",
 fontWeight: 600,
 boxShadow: "0 2px 8px -2px rgba(13, 148, 136, 0.5)",
 fontFamily:
 "var(--font-vazirmatn), ui-sans-serif, system-ui, -apple-system, sans-serif",
 },
 buttonSkip: {
 backgroundColor: "transparent",
 color: "#94a3b8",
 fontSize: "12px",
 fontWeight: 500,
 padding: "6px 10px",
 fontFamily:
 "var(--font-vazirmatn), ui-sans-serif, system-ui, -apple-system, sans-serif",
 },
 overlay: {
 backdropFilter: "blur(2px)",
 },
};

/**
 * OnboardingJoyride — تور معرفی محصول مبتنی بر react-joyride
 *
 * - ۵ گام: سایدبار، ثبت سریع رزرو، دستیار هوشمند، جستجو، تنظیمات
 * - تم teal و فونت Vazirmatn
 * - دکمه‌های فارسی: بعدی، قبلی، پایان، رد کردن
 * - continuous: true (پخش متوالی با Next)
 * - spotlightClicks: false (تعامل با المان روشن شده مسدود است)
 * - ذخیره تکمیل در localStorage "hoshhesab_tour_done"
 * - onStep: امکان باز/بستن فرم فاکتور بر اساس مرحله‌ی فعلی
 */
export function OnboardingJoyride({ run, onComplete, onStep }: OnboardingJoyrideProps) {
 const completedRef = React.useRef(false);

 const handleEvent = React.useCallback(
 (data: EventData) => {
 // واکنش به تغییر مرحله — باز/بستن فرم فاکتور
 if (data.type === "step:before") {
 onStep?.(data.index, "step:before");
 }
 // در پایان تور یا رد کردن آن، ثبت و فراخوانی onComplete
 if (data.type === "tour:end") {
 if (completedRef.current) return;
 completedRef.current = true;
 markTourDone();
 onStep?.(-1, "tour:end");
 onComplete();
 }
 },
 [onComplete, onStep]
 );

 // ریست فلگ تکمیل وقتی run دوباره true شد
 React.useEffect(() => {
 if (run) {
 completedRef.current = false;
 }
 }, [run]);

 if (!run) return null;

 return (
 <Joyride
 run={run}
 steps={TOUR_STEPS}
 continuous={true}
 scrollToFirstStep={true}
 locale={PERSIAN_LOCALE}
 styles={TOUR_STYLES}
 onEvent={handleEvent}
 options={{
 // نمایش پیشرفت (۱ از ۵) روی دکمه Next
 showProgress: true,
 // ترتیب دکمه‌ها برای نمایش دکمه رد کردن
 buttons: ["skip", "back", "close", "primary"],
 // معادل spotlightClicks: false تعامل با المان هدف مسدود
 blockTargetInteraction: true,
 // تم teal رنتال
 primaryColor: TOUR_PRIMARY_DARK,
 backgroundColor: "#ffffff",
 arrowColor: "#ffffff",
 textColor: "#0f172a",
 overlayColor: "rgba(15, 23, 42, 0.65)",
 beaconSize: 36,
 width: 360,
 zIndex: 1000,
 spotlightRadius: 8,
 }}
 />
 );
}

/**
 * عنوان سفارشی برای تولتیپ‌ها با آیکون Sparkles
 * (در صورت نیاز برای توسعه آینده)
 */
export function TourTitle({ children }: { children: React.ReactNode }) {
 return (
 <span className="inline-flex items-center gap-2">
 <Sparkles className="h-4 w-4 text-teal-600" />
 {children}
 </span>
 );
}

/** شمارش مراحل تور به فارسی */
export const TOUR_STEPS_COUNT = toPersianDigits(TOUR_STEPS.length);
