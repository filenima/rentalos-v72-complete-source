"use client";

// app/en/services/google-ads/lead-form.tsx — lead form (EN, Google Ads)
// Shared implementation: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="en" defaultService="google-ads" page="/en/services/google-ads" />;
}
