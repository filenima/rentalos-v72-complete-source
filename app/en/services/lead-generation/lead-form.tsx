"use client";

// app/en/services/lead-generation/lead-form.tsx — lead form (EN, lead generation)
// Shared implementation: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="en" defaultService="lead-generation" page="/en/services/lead-generation" />;
}
