"use client";

// app/en/services/seo/lead-form.tsx — lead form (EN, SEO)
// Shared implementation: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="en" defaultService="seo" page="/en/services/seo" />;
}
