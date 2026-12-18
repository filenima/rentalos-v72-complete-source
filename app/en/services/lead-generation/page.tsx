import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  FunnelIcon,
  Instagram,
  Magnet,
  MessagesSquare,
  MousePointerClick,
  Search,
  Target,
  Timer,
  Workflow,
  Zap,
} from "lucide-react";
import { generateBreadcrumbSchema, generateFaqSchema, getSiteUrl } from "@/lib/seo";
import { getBrandName } from "@/lib/brand-interpolate";
import { JsonLd } from "@/components/seo/structured-data";
import { FaqAccordion } from "@/components/seo/faq-accordion";
import { Reveal } from "@/components/landing-v8/reveal";
import { SectionHeader } from "@/components/landing-v8/section-header";
import {
  BlogGuidesSection,
  DiasporaSection,
  LeadFormSection,
  OtherServices,
  ServiceBreadcrumb,
  ServiceHero,
  ServicesFooter,
  ServicesHeader,
  TrialCtaBand,
} from "@/components/services/page-chrome";
import { AREA_SERVED_SCHEMA, LEAD_GEN_FAQS_EN, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/en/services/lead-generation/page.tsx — "Lead Generation" (EN)
// ------------------------------------------------------------
// English mirror of /services/lead-generation for Persian-speaking
// rental businesses abroad. hreflang: canonical self (en),
// fa → /services/lead-generation, x-default → fa.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "Lead Generation for Rental Businesses";
const PAGE_DESCRIPTION =
  "Lead generation for rental businesses: smart forms, WhatsApp funnels, automated follow-up and رنتال CRM integration — no lead left behind. Free consultation.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/lead-generation`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    other: { "content-language": "en" },
    keywords: [
      "lead generation rental business",
      "rental leads",
      "WhatsApp lead funnel",
      "rental CRM integration",
      "rental business leads Toronto",
      "lead generation Persian business",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        en: canonical,
        fa: `${siteUrl}/services/lead-generation`,
        "x-default": `${siteUrl}/services/lead-generation`,
      },
    },
    openGraph: {
      title: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: canonical,
      siteName: brand,
      locale: "en_US",
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: PAGE_TITLE, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      images: ["/og-image.png"],
    },
    robots: { index: true, follow: true },
  };
}

const CHANNELS = [
  {
    icon: Search,
    title: "Google (SEO + Ads)",
    desc: "Existing demand: the person searching “rental + equipment + city” right now — captured organically and paid.",
  },
  {
    icon: Instagram,
    title: "Instagram",
    desc: "The visual storefront of your equipment and events; DMs flow automatically into the funnel and CRM.",
  },
  {
    icon: MessagesSquare,
    title: "WhatsApp",
    desc: "The rental customer's favorite channel: fast replies, catalog sharing, instant quotes and lead capture.",
  },
  {
    icon: Target,
    title: "Referrals & partnerships",
    desc: "Venues, event planners and contractors — a systematic referral program with automatic commission tracking.",
  },
];

const FUNNEL_STEPS = [
  {
    icon: MousePointerClick,
    title: "Dedicated landing page",
    desc: "A landing page per equipment/city/event type — never a generic homepage; the right message for that exact search.",
  },
  {
    icon: Magnet,
    title: "Attractive offer",
    desc: "An instant rental price calculator, an equipment-selection checklist or a PDF catalog — something worth leaving a number for.",
  },
  {
    icon: FunnelIcon,
    title: "Short form / WhatsApp",
    desc: "Maximum 4 fields or a single WhatsApp click; every extra field kills completion rates.",
  },
  {
    icon: Zap,
    title: "Automatic qualification",
    desc: "Automated questions (date, city, event type, budget) separate serious leads from the merely curious.",
  },
  {
    icon: Workflow,
    title: "CRM in رنتال",
    desc: "Leads land directly in your dashboard marked “new”; follow-up and reminders happen right there.",
  },
  {
    icon: Timer,
    title: "Follow-up to contract",
    desc: "Timed reminders and weekly reports: which stage every lead is in and which ones have gone cold.",
  },
];

const PACKAGES = [
  {
    name: "Basic funnel",
    price: "$550 USD",
    unit: "one-time setup",
    desc: "To get started: one complete path from click to CRM-registered lead.",
    features: [
      "2 dedicated landing pages + smart form",
      "WhatsApp button with pre-written message",
      "Leads wired into رنتال",
      "First automated WhatsApp message",
      "Weekly summary report",
    ],
  },
  {
    name: "Full automation",
    price: "$1,000 USD",
    unit: "one-time setup",
    desc: "All channels and all stages — a lead system that works on its own.",
    features: [
      "4 landing pages + rental price calculator",
      "Instagram DM + WhatsApp + email integration",
      "Automatic qualification + multi-step follow-up paths",
      "Full CRM and contract integration with رنتال",
      "Sales-team training + 30 days of support",
    ],
  },
  {
    name: "Ongoing growth",
    price: "$450 USD",
    unit: "per month",
    desc: "Monthly funnel optimization: more conversions from the same traffic.",
    features: [
      "A/B testing of pages and messages",
      "Lead-to-contract report-driven optimization",
      "New landing pages every month",
      "Monthly strategy session",
      "Transparent performance dashboard",
    ],
  },
];

export default async function EnglishLeadGenerationServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/lead-generation`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "Lead Generation for Rental Businesses",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "Lead Generation Systems for Rental Businesses",
    inLanguage: "en",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "Basic funnel setup $550 USD, full automation $1,000 USD, ongoing growth $450 USD/month — with a written under-2-business-hours response SLA.",
  });

  const faqSchema = generateFaqSchema(LEAD_GEN_FAQS_EN);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Growth Services", url: `${siteUrl}/en/services` },
    { name: "Lead Generation", url: canonical },
  ]);

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="en" />

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Magnet className="h-3.5 w-3.5" aria-hidden="true" />
              Lead generation service — rental-native
            </span>
          }
          title={
            <>
              Lead generation for rental businesses — leads that <span className="text-emerald-400">never get lost</span>, all the way to contract
            </>
          }
          description={
            <>
              In the rental business a lead is someone who needs a specific piece of equipment for a specific date —
              and if they don't get an answer that same day, they go to a competitor. We build the complete capture and
              follow-up system: conversion-focused landing pages, smart forms, WhatsApp and Instagram automation, and a
              CRM that tracks everything through to the contract inside رنتال.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Plan your lead funnel for free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
          secondaryCta={
            <Link
              href="/auth?start=trial"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 text-sm font-bold text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              Start the 7-day free trial
            </Link>
          }
          stats={[
            { value: "Under 2 business hours", label: "Written SLA for responding to every new lead" },
            { value: "4 core channels", label: "Google, Instagram, WhatsApp, referrals — one funnel" },
            { value: "Zero copy-paste", label: "Leads land directly in the رنتال CRM" },
          ]}
        />

        {/* ===== Channels ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb
                locale="en"
                items={[{ label: "Growth Services", href: "/en/services" }, { label: "Lead Generation" }]}
              />
            </div>
            <SectionHeader
              eyebrow="Channels"
              title="Leads from every channel, collected into one funnel"
              description="Rental customers move between Google, Instagram and WhatsApp; your system has to see them all."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CHANNELS.map((c, i) => (
                <Reveal key={c.title} delay={i * 60}>
                  <div className="h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                      <c.icon className="h-5.5 w-5.5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-[15px] font-extrabold text-foreground">{c.title}</h3>
                    <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{c.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ===== Funnel ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="The lead funnel"
              title="Six stations from click to contract"
              description="Every station is measured — you know exactly where leads drop off, and we fix it."
            />
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FUNNEL_STEPS.map((s, i) => (
                <Reveal key={s.title} delay={i * 60} as="li">
                  <div className="relative h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                        <s.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-lg font-extrabold text-emerald-600/25">{`0${i + 1}`.slice(-2)}</span>
                    </div>
                    <h3 className="mt-4 text-[14.5px] font-extrabold text-foreground">{s.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{s.desc}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ===== Automation + CRM ===== */}
        <section className="bg-background">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <SectionHeader
                eyebrow="Automation + CRM"
                title="WhatsApp and Instagram answer themselves; your team's energy goes to serious leads"
                description="The first message, answers to common questions (price, deposit, delivery) and follow-up reminders are automated — the human conversation continues right in the same thread."
              />
              <Reveal delay={160}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/features"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    <Workflow className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    CRM features in the software
                  </Link>
                  <Link
                    href="/industries"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    Rental industries
                  </Link>
                </div>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <ul className="space-y-3">
                {[
                  "Every lead from every channel lands directly in the رنتال dashboard marked “new”",
                  "Timed follow-up reminders — a lead never goes cold, it just gets a reminder",
                  "Under-2-business-hours response (written SLA) — the metric that directly lifts conversion",
                  "Weekly report: response times, every lead's status, zero leakage",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-[13.5px] leading-7 text-foreground"
                  >
                    <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* ===== Packages ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="Packages"
              title="Three packages — from first funnel to lead machine"
              description="For رنتال customers the CRM setup cost is zero; the funnel is built directly on top of the software you already run."
            />
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {PACKAGES.map((p, i) => (
                <Reveal key={p.name} delay={i * 70}>
                  <div
                    className={`flex h-full flex-col rounded-3xl border p-7 transition-all ${
                      i === 1
                        ? "border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/10"
                        : "border-border bg-card hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                    }`}
                  >
                    <h3 className="text-lg font-extrabold text-foreground">{p.name}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{p.desc}</p>
                    <p className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">{p.price}</p>
                    <p className="mt-1 text-[11.5px] font-semibold text-emerald-600">{p.unit}</p>
                    <ul className="mt-6 flex-1 space-y-3">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-[13px] leading-6 text-muted-foreground">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="#lead-form"
                      className={`mt-7 inline-flex h-11 items-center justify-center rounded-xl text-sm font-extrabold transition-all ${
                        i === 1
                          ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:-translate-y-0.5 hover:bg-emerald-400"
                          : "border border-emerald-600/30 text-emerald-700 hover:bg-emerald-500/10"
                      }`}
                    >
                      Start with {p.name}
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-center text-[12px] leading-6 text-muted-foreground">
              Settle in USD, CAD, EUR, AED or IRR — your choice.
            </p>
          </div>
        </section>

        {/* ===== Diaspora ===== */}
        <DiasporaSection locale="en" altPath="/services/lead-generation" />

        {/* ===== Guides ===== */}
        <BlogGuidesSection locale="en" service="lead-generation" />

        {/* ===== Other services ===== */}
        <OtherServices locale="en" current="lead-generation" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="FAQ" title="Lead generation for rentals — questions we hear a lot" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={LEAD_GEN_FAQS_EN} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Trial CTA ===== */}
        <TrialCtaBand
          locale="en"
          title="Half of the lead funnel is the software itself"
          description="The booking calendar, digital contracts and CRM of رنتال are already built — your lead funnel just has to plug into them. Try it free for 7 days."
        />

        {/* ===== Lead form ===== */}
        <LeadFormSection
          locale="en"
          title="Get your lead funnel planned for free"
          description="Tell us your rental niche and current channels in the form — within 2 business hours you will receive an initial funnel plan (channels, landing pages, automation)."
          form={<LeadForm />}
        />
      </main>

      <ServicesFooter brand={brand} locale="en" />

      {/* JSON-LD: Service + FAQPage + BreadcrumbList */}
      <JsonLd data={serviceSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
    </div>
  );
}
