"use client";

// app/en/services/web-design/lead-form.tsx — lead form (EN, web design)
// Shared implementation: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="en" defaultService="web-design" page="/en/services/web-design" />;
}
