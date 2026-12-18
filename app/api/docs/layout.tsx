import type { Metadata } from "next";

// ============================================================
// HUNTER-1 (SEO): صفحهٔ میراثی /api/docs (برند قدیمی «هوش») هیچ
// متادیتایی نداشت → canonical ارثی «/» از root layout می‌گرفت و
// ریسک ادغام ایندکس با صفحهٔ اصلی را داشت. نسخهٔ رسمی و ایندکس‌پذیر
// مستندات API همان /api-docs است (در sitemap) — این مسیر قدیمی با
// الگوی noindex + canonical خودش ساکت می‌شود (مطابق reset-password).
// پیشنهاد بلندمدت (خارج از فیکس جراحی): ریدایرکت ۳۰۸ به /api-docs.
// ============================================================
export const metadata: Metadata = {
  title: "مستندات API (نسخهٔ قدیمی)",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  alternates: {
    canonical: "/api/docs",
  },
};

export default function ApiDocsLegacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
