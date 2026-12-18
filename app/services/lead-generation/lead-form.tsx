"use client";

// app/services/lead-generation/lead-form.tsx — فرم جذب لید صفحهٔ جذب لید (فارسی)
// پیاده‌سازی مشترک: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="fa" defaultService="lead-generation" page="/services/lead-generation" />;
}
