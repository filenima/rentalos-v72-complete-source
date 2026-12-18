import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  FileText,
  Gauge,
  Link2,
  MapPin,
  Search,
  Sparkles,
  TrendingUp,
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
import { AREA_SERVED_SCHEMA, SEO_FAQS_EN, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/en/services/seo/page.tsx — "Rental Business SEO" (EN)
// ------------------------------------------------------------
// English mirror of /services/seo for Persian-speaking rental
// businesses abroad. hreflang: canonical self (en),
// fa → /services/seo, x-default → fa.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "Rental Business SEO Specialist";
const PAGE_DESCRIPTION =
  "Specialist SEO for rental businesses: technical audit, local SEO, Google Business Profile, content and links — clear monthly reports and a free first audit.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/seo`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    other: { "content-language": "en" },
    keywords: [
      "SEO specialist rental business",
      "rental business SEO services",
      "local SEO equipment rental",
      "Google Business Profile rental",
      "SEO Toronto Persian",
      "rental company SEO agency",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        en: canonical,
        fa: `${siteUrl}/services/seo`,
        "x-default": `${siteUrl}/services/seo`,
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

const SEO_PACKAGES = [
  {
    name: "Audit & Setup",
    price: "$280 USD",
    unit: "one-time",
    desc: "The starting point for every rental business: a complete map of problems and opportunities.",
    features: [
      "Full technical audit (speed, indexing, structured data)",
      "“rental + equipment + city” keyword research",
      "Page map and target copy plan",
      "On-page optimization of 10 key pages",
      "Google Search Console + Analytics setup",
    ],
  },
  {
    name: "Growth Monthly",
    price: "$370 USD",
    unit: "per month",
    desc: "The choice of most rental companies — steady ranking and traffic growth.",
    features: [
      "Everything in the audit (implemented in month one)",
      "2 expert rental articles per month",
      "Local SEO: Google Business Profile + new city pages",
      "Ongoing safe link building",
      "Monthly report: rankings, traffic, leads",
    ],
  },
  {
    name: "Advanced Monthly",
    price: "$700 USD",
    unit: "per month",
    desc: "For competitive, multi-city markets — the fastest sustainable growth.",
    features: [
      "4 expert articles + optimization of existing pages",
      "Faster (still safe and natural) link building",
      "Lead-to-contract tracking inside رنتال",
      "Monthly strategy session with your team",
      "Priority support (under 2-hour replies)",
    ],
  },
];

const DELIVERABLES = [
  { item: "Full technical audit", audit: "Included", growth: "Month one", pro: "Month one" },
  { item: "Rental keyword research", audit: "Included", growth: "Monthly refresh", pro: "Extensive" },
  { item: "On-page optimization", audit: "10 pages", growth: "15 pages", pro: "Unlimited" },
  { item: "Google Business Profile & Maps", audit: "Setup", growth: "Ongoing management", pro: "Multi-branch" },
  { item: "Expert rental content", audit: "—", growth: "2 / month", pro: "4 / month" },
  { item: "Safe link building", audit: "Roadmap", growth: "Ongoing", pro: "Fast-track" },
  { item: "Transparent monthly report", audit: "Included", growth: "Included", pro: "Included + session" },
];

const TIMELINE = [
  {
    title: "Month 1 — Audit & fixes",
    desc: "Full technical audit, keyword research, fixing speed and indexing issues, on-page optimization of key pages and measurement setup.",
  },
  {
    title: "Months 2–3 — Content & local",
    desc: "Publishing targeted content, setting up and optimizing the Google Business Profile, city pages for local searches and the start of link building.",
  },
  {
    title: "Month 4+ — Consolidation & growth",
    desc: "Stabilizing rankings, expanding target keywords, continuous links and turning traffic into leads — with a monthly report that keeps everything transparent.",
  },
];

export default async function EnglishSeoServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/seo`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "Rental Business SEO Specialist",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "SEO Services for Rental Businesses",
    inLanguage: "en",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "Audit & Setup $280 USD one-time, Growth $370 USD/month, Advanced $700 USD/month — first consultation and initial audit free.",
  });

  const faqSchema = generateFaqSchema(SEO_FAQS_EN);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Growth Services", url: `${siteUrl}/en/services` },
    { name: "SEO", url: canonical },
  ]);

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="en" />

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              SEO service — rental-native
            </span>
          }
          title={
            <>
              Rental business SEO specialist — so when customers search, <span className="text-emerald-400">they find you</span>
            </>
          }
          description={
            <>
              Rental searches follow a clear pattern: “rental + equipment + city”. We build your SEO exactly on that
              pattern, using your real business data — from technical audits and local SEO (Google Business Profile and
              Maps) to expert content and safe links, with a monthly report that contains no vague numbers. Persian-
              speaking rental businesses in Toronto, Vancouver, London, Dubai and Los Angeles rank with us in either
              language.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Request a free initial audit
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
            { value: "3–6 months", label: "Realistic first-page movement for mid-competition keywords" },
            { value: "Monthly reports", label: "Rankings, traffic and leads — no vague numbers" },
            { value: "Local SEO", label: "Google Business Profile & Maps for city searches" },
          ]}
        />

        {/* ===== What we do ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb
                locale="en"
                items={[{ label: "Growth Services", href: "/en/services" }, { label: "SEO" }]}
              />
            </div>
            <SectionHeader
              eyebrow="What we do"
              title="Six layers of SEO that build rankings together"
              description="Real SEO is a complete stack; removing any one layer threatens the stability of your rankings."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Gauge,
                  title: "Full technical audit",
                  desc: "Speed, indexability, structured data, Core Web Vitals and URL architecture — the foundation nothing else works without.",
                },
                {
                  icon: Search,
                  title: "Rental keyword research",
                  desc: "The complete map of your niche's searches — generator, scaffolding, camera, event equipment… prioritized by competition.",
                },
                {
                  icon: FileText,
                  title: "On-page SEO",
                  desc: "Titles, meta descriptions, heading structure, sales-driven copy and internal linking — page by page.",
                },
                {
                  icon: MapPin,
                  title: "Local SEO & Google Maps",
                  desc: "Google Business Profile, systematic reviews and city pages — where the rental money actually flows.",
                },
                {
                  icon: TrendingUp,
                  title: "Expert rental content",
                  desc: "Selection and cost guides that customers read and Google loves — written by a team that knows the industry.",
                },
                {
                  icon: Link2,
                  title: "Safe link building",
                  desc: "Natural, relevant links — not risky spammy packages that burn your site.",
                },
              ].map((c, i) => (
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

        {/* ===== Packages ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="Packages"
              title="Three SEO packages — transparent, no forced long contracts"
              description="Start with the audit, see the report, then choose a monthly plan. Cancel anytime without penalty."
            />
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {SEO_PACKAGES.map((p, i) => (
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
              Settle monthly in USD, CAD, EUR, AED or IRR — your choice.
            </p>

            {/* Deliverables table */}
            <Reveal delay={120}>
              <div className="mt-12 overflow-hidden rounded-2xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-foreground">
                        <th className="px-4 py-3.5 font-extrabold">Deliverable</th>
                        <th className="px-4 py-3.5 font-extrabold">Audit (one-time)</th>
                        <th className="px-4 py-3.5 font-extrabold text-emerald-700">Growth monthly</th>
                        <th className="px-4 py-3.5 font-extrabold">Advanced monthly</th>
                      </tr>
                    </thead>
                    <tbody>
                      {DELIVERABLES.map((row) => (
                        <tr key={row.item} className="border-b border-border/60 last:border-0">
                          <td className="px-4 py-3 font-bold text-foreground">{row.item}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.audit}</td>
                          <td className="bg-emerald-500/[0.04] px-4 py-3 font-semibold text-foreground">{row.growth}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.pro}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Timeline ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="Realistic timeline"
              title="SEO is a path, not a promise — the first three stations"
              description="No honest specialist can promise “#1 in one month”; this is your realistic growth path."
            />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {TIMELINE.map((t, i) => (
                <Reveal key={t.title} delay={i * 80}>
                  <div className="relative h-full rounded-2xl border border-border bg-card p-6">
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11.5px] font-extrabold text-teal-800 dark:text-emerald-300">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.title}
                    </span>
                    <p className="mt-3 text-[13px] leading-7 text-muted-foreground">{t.desc}</p>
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
                  <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  The software that counts your SEO leads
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
        <DiasporaSection locale="en" altPath="/services/seo" />

        {/* ===== Guides ===== */}
        <BlogGuidesSection locale="en" service="seo" />

        {/* ===== Other services ===== */}
        <OtherServices locale="en" current="seo" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="FAQ" title="Rental SEO — questions we hear a lot" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={SEO_FAQS_EN} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Trial CTA ===== */}
        <TrialCtaBand
          locale="en"
          title="SEO traffic should end in contracts, not reports"
          description="Count your SEO leads inside رنتال: booking calendar, digital contracts and profit-per-equipment reports — free for 7 days, no credit card."
        />

        {/* ===== Lead form ===== */}
        <LeadFormSection
          locale="en"
          title="Request your free initial SEO audit"
          description="Drop your website URL in the form — within 2 business hours you will receive a free initial review (technical notes + 3 quick-win opportunities)."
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
