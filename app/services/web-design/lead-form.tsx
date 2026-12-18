"use client";

// app/services/web-design/lead-form.tsx — فرم جذب لید صفحهٔ طراحی سایت (فارسی)
// پیاده‌سازی مشترک: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="fa" defaultService="web-design" page="/services/web-design" />;
}
