import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
  Gauge,
  Layers,
  Magnet,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  type LucideIcon,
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
  ServiceHero,
  ServicesFooter,
  ServicesHeader,
  TrialCtaBand,
} from "@/components/services/page-chrome";
import { HUB_FAQS_EN, SERVICES, SERVICE_BLOG_GUIDES, SERVICE_SLUGS, type ServiceSlug } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/en/services/page.tsx — "Growth Services" hub (English)
// ------------------------------------------------------------
// English mirror of /services for Persian-speaking rental
// business owners abroad (Toronto, London, Dubai, Los Angeles…).
// hreflang: canonical self (en), fa → /services, x-default → fa.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "Growth Services: Web Design, SEO, Google Ads, Leads";
const PAGE_DESCRIPTION =
  "Growth services from رنتال for rental businesses: web design, SEO, Google Ads and lead generation — bilingual team, free consultation, for the Persian diaspora.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    other: { "content-language": "en" },
    keywords: [
      "website designer for rental business",
      "SEO specialist rental business",
      "Google Ads specialist rentals",
      "lead generation rental business",
      "Persian website design Toronto",
      "rental business marketing",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        en: canonical,
        fa: `${siteUrl}/services`,
        "x-default": `${siteUrl}/services`,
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

const SERVICE_ICONS: Record<ServiceSlug, LucideIcon> = {
  "web-design": PenTool,
  seo: Search,
  "google-ads": Target,
  "lead-generation": Magnet,
};

export default async function EnglishServicesHubPage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services`;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Growth Services", url: canonical },
  ]);

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "رنتال Growth Services for Rental Businesses",
    numberOfItems: SERVICE_SLUGS.length,
    itemListElement: SERVICE_SLUGS.map((slug, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: SERVICES[slug].enName,
      url: `${canonical}/${slug}`,
    })),
  };

  const faqSchema = generateFaqSchema(HUB_FAQS_EN);

  const allGuides = [
    SERVICE_BLOG_GUIDES["web-design"][0],
    SERVICE_BLOG_GUIDES.seo[0],
    SERVICE_BLOG_GUIDES["google-ads"][0],
    SERVICE_BLOG_GUIDES["lead-generation"][0],
  ];

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="en" />

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Growth services by the رنتال team
            </span>
          }
          title={
            <>
              Growth services by <span className="text-emerald-400">رنتال</span> — built for rental businesses, run
              for the diaspora
            </>
          }
          description={
            <>
              We build the website, bring the SEO traffic, manage the Google Ads and wire the lead funnel through to the
              signed contract — all delivered by the same team that built the رنتال rental-management software.
              Persian-speaking rental business owners in Toronto, Vancouver, London, Los Angeles, Dubai and Sydney work
              with us in either language.
            </>
          }
          primaryCta={
            <Link
              href="/auth?start=trial"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Start the 7-day free trial
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
          secondaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 text-sm font-bold text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white/10"
            >
              Request a free consultation
            </Link>
          }
          stats={[
            { value: "4 core services", label: "From website to lead funnel — all rental-native" },
            { value: "Under 2 business hours", label: "Response to every consultation request (written SLA)" },
            { value: "CAD · USD · EUR · AED · IRR", label: "Transparent settlement in your currency" },
          ]}
        />

        {/* ===== Four services ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="Services"
              title="Four gears of your growth engine"
              description="Each service works on its own; together they form one pipeline from a customer's search to the signed contract."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {SERVICE_SLUGS.map((slug, i) => {
                const s = SERVICES[slug];
                const Icon = SERVICE_ICONS[slug];
                return (
                  <Reveal key={slug} delay={i * 70}>
                    <Link
                      href={`/en/services/${slug}`}
                      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/5 sm:p-8"
                    >
                      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/[0.07] opacity-0 blur-2xl transition-opacity group-hover:opacity-100" aria-hidden="true" />
                      <div className="flex items-center justify-between">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-600">
                          <Icon className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="rounded-full border border-border bg-muted/50 px-3 py-1 text-[11px] font-bold text-muted-foreground">
                          {`0${i + 1}`.slice(-2)}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-extrabold text-foreground transition-colors group-hover:text-teal-700">
                        {s.enName}
                      </h3>
                      <p className="mt-2 flex-1 text-[13.5px] leading-7 text-muted-foreground">{s.enOneLiner}</p>
                      <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                        Details &amp; packages
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== Why the software team ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="What makes us different"
              title="Why we are not a generic agency"
              description="We know rentals from the inside: we built the rental-management software ourselves and we know exactly how a lead becomes a contract."
            />
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: Layers,
                  title: "One pipeline, no islands",
                  desc: "The website, ads and lead funnel connect straight into the رنتال dashboard — nothing gets lost between tools.",
                },
                {
                  icon: Gauge,
                  title: "Optimized for speed & conversion",
                  desc: "Everything is built on green Core Web Vitals and a two-click path to “request a quote” — not just good looks.",
                },
                {
                  icon: ShieldCheck,
                  title: "No lock-in",
                  desc: "The code, the domain and the data are yours — the same full-data-export policy we apply to the software itself.",
                },
              ].map((c, i) => (
                <Reveal key={c.title} delay={i * 70}>
                  <div className="h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5">
                    <c.icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                    <h3 className="mt-4 text-[15px] font-extrabold text-foreground">{c.title}</h3>
                    <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{c.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={220}>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/features"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                >
                  <Workflow className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  رنتال software features
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                >
                  <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Plans &amp; pricing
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
        </section>

        {/* ===== Diaspora ===== */}
        <DiasporaSection locale="en" altPath="/services" />

        {/* ===== Guides ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="Further reading"
              title="Read our free in-depth guides"
              description="The same knowledge we implement inside the services is published free on the رنتال blog — in Persian. We walk you through the highlights in English on a call."
            />
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {allGuides.map((g, i) => (
                <Reveal key={g.href} delay={i * 70}>
                  <Link
                    href={g.href}
                    hrefLang="fa"
                    prefetch={false}
                    className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                  >
                    <h3 className="text-[14.5px] font-extrabold leading-7 text-foreground transition-colors group-hover:text-teal-700">
                      {g.enTitle}
                    </h3>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                      Read the full guide · Persian
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="FAQ" title="Frequently asked questions" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={HUB_FAQS_EN} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Trial CTA ===== */}
        <TrialCtaBand
          locale="en"
          title="Get to know the software first, choose the service after"
          description="With the 7-day free trial of رنتال you can explore the booking calendar, digital contracts and the CRM — then it becomes obvious which growth service (website, SEO, Ads or lead funnel) gives you the fastest return."
        />

        {/* ===== Lead form ===== */}
        <LeadFormSection
          locale="en"
          title="Free growth consultation — no strings attached"
          description="In a 20-minute call we review your current website, SEO and ads, and hand you a clear roadmap with budget priorities. For Persian speakers abroad, we schedule in your timezone."
          form={<LeadForm />}
        />
      </main>

      <ServicesFooter brand={brand} locale="en" />

      {/* JSON-LD: BreadcrumbList + ItemList + FAQPage */}
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />
      <JsonLd data={faqSchema} />
    </div>
  );
}
