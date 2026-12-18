"use client";

// app/services/lead-form.tsx — فرم جذب لید صفحهٔ هاب خدمات (فارسی)
// پیاده‌سازی مشترک: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="fa" defaultService="growth-consult" page="/services" />;
}
