"use client";

// app/services/google-ads/lead-form.tsx — فرم جذب لید صفحهٔ گوگل ادز (فارسی)
// پیاده‌سازی مشترک: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="fa" defaultService="google-ads" page="/services/google-ads" />;
}
