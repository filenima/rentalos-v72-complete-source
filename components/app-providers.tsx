"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { SentryProvider } from "@/components/sentry-provider";
import { SentryErrorBoundary } from "@/components/sentry-error-boundary";
import { ThemeApplier } from "@/components/theme-applier";
// v35 — interceptor آفلاین: صف‌کردن خودکار موتاسیون‌ها هنگام قطع اینترنت
import { installOfflineFetch } from "@/lib/offline-fetch";
// v36 — تخلیهٔ صف آفلاین سراسری: از هر صفحه‌ای (بلاگ، پادکست، مستندات و…)
import { useOfflineSync } from "@/hooks/use-offline-sync";

// ============ Dynamic import برای کاهش مصرف حافظه کامپایل ============
// مهم (سئو): فقط ServiceWorkerRegister به‌صورت ssr:false بارگذاری می‌شود.
// SentryProvider و SentryErrorBoundary import استاتیک دارند — هر دو کامپوننت
// سبک کلاینت هستند (init داخل useEffect انجام می‌شود) و برای SSR ایمن‌اند.
// با این تغییر، {children} سرور-رندر می‌ماند و HTML اولیه برای کرالرها کامل است.
// FIX(v10-bughunt — بحرانی): این dynamic بدون .catch بود؛ وقتی سرور dev در
// حال ری‌استارت (OOM حین کامپایل مسیرهای سنگین) است و چانک SW بارگذاری
// نمی‌شود، ChunkLoadError تا SentryErrorBoundary بالا می‌آمد و «کل صفحه»
// (حتی صفحهٔ سبک ورود) به پیام «خطایی رخ داد» می‌افتاد. SW اختیاری است —
// شکست بارگذاری‌اش باید بی‌صدا بی‌اثر باشد.
const ServiceWorkerRegister = dynamic(
 () => import("@/components/sw-register").then((m) => ({ default: m.ServiceWorkerRegister })).catch(() => ({ default: () => null })),
 { ssr: false, loading: () => <span className="sr-only">در حال بارگذاری...</span> }
);

// SPEED-SWEEP(F3): دو Toaster همزمان مونت بودند (Radix + Sonner). یکی نمی‌شود
// حذف کرد — ۱۷۹ فایل از useToast (Radix) و ۲ ماژول سنگینِ lazy (ai-module و
// smart-document) از toast() سونر استفاده می‌کنند؛ حذف هرکدام = از دست رفتن
// نمایش toast = رگرسیون بصری. اما SonnerToaster از مسیر bundle اولیهٔ «همهٔ»
// صفحات (SSR + eager JS) خارج شد: dynamic ssr:false یعنی لایبرری sonner فقط
// پس از هیدریشن در کلاینت لود می‌شود. فراخوانی‌های toast() سونر در جریان‌های
// کاربری عمیق (آپلود فایل، دمو) رخ می‌دهند — خیلی بعد از هیدریشن — پس هیچ
// toast گم نمی‌شود و ظاهر دقیقاً همان است.
const SonnerToaster = dynamic(
 () => import("@/components/ui/sonner").then((m) => ({ default: m.Toaster })).catch(() => ({ default: () => null })),
 { ssr: false }
);

/**
 * GlobalOfflineSync — v36: تخلیهٔ صف آفلاین در «همهٔ» صفحات
 * ============================================================================
 * قبلاً syncNow فقط داخل اپ لاگین‌شده (app-shell/داشبورد) مونت بود و اگر کاربر
 * مثلاً روی /blog یا /api-docs اینترنتش برمی‌گشت، صف تخلیه نمی‌شد. این
 * کامپوننت در سطح layout سراسری است و:
 *  - با رویداد online (خودکار داخل useOfflineSync) صف را تخلیه می‌کند
 *  - هر ۵ دقیقه یک‌بار (وقتی آنلاین است) دوباره می‌کوشد
 *  - به پیام FORCE_SYNC سرویس‌ورکر (Background Sync tag hoosh-bg-sync) پاسخ می‌دهد
 *  - گارد singleton داخل flushQueueOnce تضمین می‌کند چند mount همزمان
 *    فقط «یک» تخلیهٔ واقعی انجام دهند
 * توکن از localStorage خوانده می‌شود (مثل هر درخواست احراز‌شدهٔ دیگر) تا
 * بازپخش صف در صفحات عمومی هم Authorization داشته باشد.
 *
 * SPEED-SWEEP(F3): interval با گارد document.hidden و navigator.onLine هم
 * پوش داده شده (لایهٔ دوم دفاع؛ خود Gate هم کامپوننت را unmount می‌کند).
 */
function GlobalOfflineSync({ flushOnMount = false }: { flushOnMount?: boolean }) {
 const { syncNow } = useOfflineSync(null);
 const flushedRef = React.useRef(false);

 React.useEffect(() => {
  // برگشت اینترنت (offline→online) در حالی که Gate کامپوننت را unmount کرده
  // بود: یک flush فوری بلافاصله بعد از mount — همان رفتار قبلی «آنلاین شد →
  // تخلیهٔ صف» بدون افت قابلیت.
  if (flushOnMount && !flushedRef.current && navigator.onLine) {
   flushedRef.current = true;
   void syncNow();
  }
 }, [flushOnMount, syncNow]);

 React.useEffect(() => {
  const iv = setInterval(() => {
   // فقط وقتی تب فعال و آنلاین است — وقتی hidden است هیچ کاری نکن
   if (document.visibilityState === "visible" && navigator.onLine) {
    void syncNow();
   }
  }, 5 * 60 * 1000);
  return () => clearInterval(iv);
 }, [syncNow]);

 return null;
}

/**
 * GlobalOfflineSyncGate — SPEED-SWEEP(F3): سوزاندن منابع پس‌زمینه فقط وقتی
 * «لازم» است.
 * ============================================================================
 * قبل از این گیت، useOfflineSync(null) در همهٔ صفحات (لندینگ، بلاگ، …) همیشه
 * مونت بود و این‌ها را حتی وقتی تب hidden یا مرورگر آفلاین بود اجرا می‌کرد:
 *  - fetch پینگ /api/health هر ۲۰ ثانیه
 *  - شمارش صف در IndexedDB هر ۳۰ ثانیه
 *  - interval تخلیهٔ ۵ دقیقه‌ای syncNow
 * حالا: اگر موقع لود مرورگر offline باشد کاملاً skip می‌شود و وقتی تب hidden
 * است با unmount شدن، همهٔ polling/interval/listenerها متوقف می‌شوند (pause
 * واقعی، نه فقط فلگ). با بازگشت تب/آنلاین شدن دوباره mount می‌شود و اگر
 * گذار offline→online رخ داده باشد، یک flush فوری انجام می‌دهد (پاریتی
 * رفتار «تخلیهٔ خودکار هنگام بازگشت اینترنت»).
 */
function GlobalOfflineSyncGate() {
 const [active, setActive] = React.useState(false);
 // SPEED-SWEEP: مقدار flushOnMount به‌صورت state (نه ref در رندر) — eslint react-hooks/refs
 const [flushOnMount, setFlushOnMount] = React.useState(false);
 const wasOnlineRef = React.useRef<boolean | null>(null);

 React.useEffect(() => {
  const evaluate = () => {
   const online = navigator.onLine;
   const visible = document.visibilityState === "visible";
   const wasOnline = wasOnlineRef.current;
   wasOnlineRef.current = online;
   // گذار offline→online وقتی کامپوننت مونت نبود → flush فوری پس از mount
   if (wasOnline === false && online) setFlushOnMount(true);
   setActive(online && visible);
  };
  evaluate();
  window.addEventListener("online", evaluate);
  window.addEventListener("offline", evaluate);
  document.addEventListener("visibilitychange", evaluate);
  return () => {
   window.removeEventListener("online", evaluate);
   window.removeEventListener("offline", evaluate);
   document.removeEventListener("visibilitychange", evaluate);
  };
 }, []);

 if (!active) return null;
 return <GlobalOfflineSync flushOnMount={flushOnMount} />;
}

/**
 * SyncFlushRefresher — v36: listener سراسری رویداد hoosh:sync-flush
 * ============================================================================
 * بعد از تخلیهٔ موفق صف (بازگشت اینترنت):
 *  ۱) کش API سرویس‌ورکر باطل می‌شود (پیام hoosh-clear-api-cache)
 *  ۲) router.refresh() — دادهٔ سرور-رندرِ صفحهٔ فعلی دوباره fetch می‌شود
 *     (کش‌های client مثل TanStack Query هم خودشان روی همین رویداد تازه می‌شوند)
 * نتیجه: UI خودش تازه می‌شود — بدون رفرش دستی. صفحات فقط «fetch خودشان» را
 * دوباره اجرا می‌کنند و هیچ navigate سخت‌گیرانه‌ای اتفاق نمی‌افتد.
 */
function SyncFlushRefresher() {
 const router = useRouter();

 React.useEffect(() => {
  const onFlush = () => {
   try {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
     navigator.serviceWorker.controller.postMessage("hoosh-clear-api-cache");
    }
   } catch {}
   // تازه‌سازی نرمِ دادهٔ صفحهٔ فعلی (بدون reload کامل مرورگر)
   try {
    router.refresh();
   } catch {}
  };
  window.addEventListener("hoosh:sync-flush", onFlush);
  return () => window.removeEventListener("hoosh:sync-flush", onFlush);
 }, [router]);

 return null;
}

/**
 * AppProviders — wrapper اصلی برای تمام providerهای application
 * شامل: Sentry ErrorBoundary، ThemeProvider، Sentry، ServiceWorker،
 * همگام‌سازی آفلاین سراسری (v36)
 *
 * ساختار: children بیرون از هر dynamic ssr:false قرار دارد تا
 * محتوای SSR صفحات (H1، متن، لینک‌ها) در HTML اولیه حفظ شود.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
 // نصب interceptor آفلاین — یک‌بار در عمر اپ (ساید-افکت ماژول-لِوُل ایمن نیست، پس در رندر اول)
 React.useEffect(() => {
  installOfflineFetch();
 }, []);
 return (
 <SentryErrorBoundary>
 <NextThemesProvider attribute="class" defaultTheme="light" enableSystem>
 {/* اعمال تم ظاهری ذخیره‌شده (hoosh_theme) روی <html data-theme> */}
 <ThemeApplier />
 {children}
 <GlobalOfflineSyncGate />
 <SyncFlushRefresher />
 <ServiceWorkerRegister />
 <SentryProvider>
 <Toaster />
 <SonnerToaster richColors position="top-center" dir="rtl" />
 </SentryProvider>
 </NextThemesProvider>
 </SentryErrorBoundary>
 );
}
