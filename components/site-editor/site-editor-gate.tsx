"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { isSiteEditorFlagActive } from "@/hooks/use-site-content";
import { SiteEditorProvider } from "@/components/site-editor/site-editor-context";

/* ============================================================
 * PERF(2-c) — UI ویرایشگر از باندل اولیهٔ لندینگ خارج شد
 * ============================================================
 * نوار ابزار + شیت ویرایش + دیالوگ مدیریت بخش‌ها (~۱۰۰۰ خط + وابستگی‌های
 * Sheet/Dialog/Select/Switch رادیکس) فقط برای سوپرادمینی که ویرایشگر را
 * فعال کند لازم است — اما استاتیک بودنِ ایمپورت یعنی هر بازدیدکنندهٔ
 * لندینگ آن‌ها را دانلود/پارس می‌کرد (طبق شکایت مالک از سرعت روی
 * لپ‌تاپ‌های ضعیف). حالا با next/dynamic در چانک جدا هستند و فقط
 * «لحظهٔ فعال‌سازی» بارگذاری می‌شوند؛ رفتار ویرایشگر هیچ تغییری نکرده.
 * Provider استاتیک می‌ماند (ماژول context به‌هرحال با editable-section
 * در باندل است و باید بلافاصله پس از فعال‌سازی children را بپوشاند). */

const SiteEditorBar = dynamic(
  () =>
    import("@/components/site-editor/site-editor-bar").then((m) => ({
      default: m.SiteEditorBar,
    })),
  { ssr: false }
);

const SectionEditSheet = dynamic(
  () =>
    import("@/components/site-editor/section-edit-sheet").then((m) => ({
      default: m.SectionEditSheet,
    })),
  { ssr: false }
);

const SectionsManagerDialog = dynamic(
  () =>
    import("@/components/site-editor/sections-manager-dialog").then((m) => ({
      default: m.SectionsManagerDialog,
    })),
  { ssr: false }
);

/**
 * SiteEditorGate — دروازهٔ حالت ویرایش برای صفحهٔ فرود سرور-رندر (/)
 * ============================================================================
 * • پرچم hoosh_site_editor (sessionStorage) فقط بعد از mount چک می‌شود؛
 *   رندر اول همیشه بدون Provider است → SSR/هیدریشن ۱:۱ با حالت عمومی.
 * • وقتی سوپرادمین از پنل «ویرایشگر سایت» را فعال کند (activateSiteEditor +
 *   ناوبری به /)، این دروازه کل صفحه را داخل SiteEditorProvider می‌پوشاند:
 *   نوار ابزار + شیت ویرایش + دیالوگ مدیریت بخش‌ها + EditorSection های
 *   داخل صفحه به context دسترسی دارند.
 * • خروج (exit در provider): پرچم پاک می‌شود و رویداد toggle دوباره رندر
 *   عادی را برمی‌گرداند.
 */
export function SiteEditorGate({ children }: { children: React.ReactNode }) {
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    const sync = () => setActive(isSiteEditorFlagActive());
    sync();
    window.addEventListener("rental:site-editor-toggle", sync);
    return () => window.removeEventListener("rental:site-editor-toggle", sync);
  }, []);

  if (!active) return <>{children}</>;

  return (
    <SiteEditorProvider
      onExit={() => {
        // پرچم توسط exit() داخل provider پاک شده — فقط رندر را sync کن
        window.dispatchEvent(new Event("rental:site-editor-toggle"));
      }}
    >
      {/* نوار ابزار ثابت بالای صفحه + فاصلهٔ هم‌ارتفاع تا نوبار زیر آن نرود */}
      <SiteEditorBar />
      <div className="h-11" aria-hidden="true" />
      <SectionEditSheet />
      <SectionsManagerDialog />
      {children}
    </SiteEditorProvider>
  );
}
