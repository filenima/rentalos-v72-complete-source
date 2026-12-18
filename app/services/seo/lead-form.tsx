"use client";

// app/services/seo/lead-form.tsx — فرم جذب لید صفحهٔ سئو (فارسی)
// پیاده‌سازی مشترک: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="fa" defaultService="seo" page="/services/seo" />;
}
