"use client";

// app/en/services/lead-form.tsx — lead form for the EN services hub
// Shared implementation: components/services/lead-form.tsx (POST /api/leads)
import { ServiceLeadForm } from "@/components/services/lead-form";

export function LeadForm() {
  return <ServiceLeadForm locale="en" defaultService="growth-consult" page="/en/services" />;
}
