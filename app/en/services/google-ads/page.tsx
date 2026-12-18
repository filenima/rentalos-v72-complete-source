import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CircleDollarSign,
  Crosshair,
  Gauge,
  LineChart,
  Megaphone,
  Search,
  ShieldCheck,
  Target,
  Youtube,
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
import { AREA_SERVED_SCHEMA, GOOGLE_ADS_FAQS_EN, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/en/services/google-ads/page.tsx — "Google Ads" (EN)
// ------------------------------------------------------------
// English mirror of /services/google-ads for Persian-speaking
// rental businesses abroad. hreflang: canonical self (en),
// fa → /services/google-ads, x-default → fa.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "Google Ads Management for Rental Businesses";
const PAGE_DESCRIPTION =
  "Google Ads management for rental companies: Search, Performance Max, YouTube and remarketing — budget optimization, transparent reporting, no wasted spend.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/google-ads`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    other: { "content-language": "en" },
    keywords: [
      "Google Ads specialist rentals",
      "Google Ads management rental business",
      "equipment rental advertising",
      "PPC for rental companies",
      "Google Ads Toronto Persian business",
      "Performance Max rental",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        en: canonical,
        fa: `${siteUrl}/services/google-ads`,
        "x-default": `${siteUrl}/services/google-ads`,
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

const CAMPAIGN_TYPES = [
  {
    icon: Search,
    title: "Search campaigns",
    desc: "Capturing existing demand: the person searching “generator rental Toronto” or “scaffolding hire London” right now — with negative keywords that stop your budget burning on the wrong searches.",
  },
  {
    icon: Megaphone,
    title: "Display & branding",
    desc: "Being seen on relevant event and construction sites; for when the market needs to know your name before the busy season.",
  },
  {
    icon: Youtube,
    title: "YouTube",
    desc: "Equipment videos and project showcases; essential in diaspora markets where YouTube is the first place customers look for references.",
  },
  {
    icon: Gauge,
    title: "Performance Max",
    desc: "Intelligent coverage across all Google networks with one campaign — fed by real conversion signals from رنتال that make Google's targeting sharper.",
  },
  {
    icon: Crosshair,
    title: "Remarketing",
    desc: "Bringing back the visitor who browsed the catalog, read the prices but didn't book — with the right message at the right moment.",
  },
  {
    icon: LineChart,
    title: "Tracking & reporting",
    desc: "From click to contract: conversions wired into رنتال so you know exactly how much rental revenue each advertising dollar brought in.",
  },
];

const INCLUDED = [
  "Full ad account and tracking-pixel setup",
  "Keyword research + a rental-industry negative keyword list",
  "Writing responsive ads (sales-driven headlines and descriptions)",
  "Matching landing pages for the ads (when needed)",
  "Ongoing A/B testing of ads and pages",
  "Monthly report: spend, clicks, leads, cost per contract",
];

const PRICING_MODELS = [
  {
    icon: CircleDollarSign,
    name: "Percentage of spend",
    price: "15% of monthly ad spend",
    note: "Minimum $120 USD/month equivalent — as your budget grows, your effective management rate goes down.",
    best: "For businesses that want to scale fast",
  },
  {
    icon: ShieldCheck,
    name: "Flat monthly fee",
    price: "from $230 USD / month",
    note: "Independent of budget size — small, predictable spend? This model saves you money.",
    best: "For defined, predictable budgets",
  },
];

const BUDGET_EXAMPLES = [
  { spend: "$100 / month", mgmt: "$120 USD", suitable: "Cautious start — keyword testing", leads: "≈ 5–15 leads" },
  { spend: "$300 / month", mgmt: "$120 USD", suitable: "Steady growth — the most common range", leads: "≈ 20–45 leads" },
  { spend: "$500 / month", mgmt: "$120 USD", suitable: "Busy season and competitive city markets", leads: "≈ 35–75 leads" },
];

export default async function EnglishGoogleAdsServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/google-ads`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "Google Ads Management for Rental Businesses",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "Google Ads Management for Rental Businesses",
    inLanguage: "en",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "Two management models: 15% of monthly ad spend (minimum $120 USD) or a flat fee from $230 USD/month — ad budget is separate and always paid directly to Google.",
  });

  const faqSchema = generateFaqSchema(GOOGLE_ADS_FAQS_EN);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Growth Services", url: `${siteUrl}/en/services` },
    { name: "Google Ads", url: canonical },
  ]);

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="en" />

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              Google Ads service — rental-native
            </span>
          }
          title={
            <>
              Google Ads for rental businesses — every ad dollar becomes a <span className="text-emerald-400">rental contract</span>
            </>
          }
          description={
            <>
              Google Ads in the rental industry has straightforward math: the customer searches at the moment of need
              and takes the first credible answer. We build campaigns that don't burn money on the wrong searches —
              with rental-industry negative keywords, matching landing pages and click-to-contract tracking inside
              رنتال. Ideal for Persian-speaking rental businesses registered in Canada, the UK, the UAE, Australia
              and the USA.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Get a free ad plan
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
            { value: "from $100 / month", label: "Realistic minimum ad budget" },
            { value: "15% or flat", label: "Two transparent management models" },
            { value: "4–8 weeks", label: "Until cost-per-lead stabilizes" },
          ]}
        />

        {/* ===== Campaign types ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb
                locale="en"
                items={[{ label: "Growth Services", href: "/en/services" }, { label: "Google Ads" }]}
              />
            </div>
            <SectionHeader
              eyebrow="Campaign types"
              title="Six Google tools — matched to your growth stage"
              description="Never all at once; the right mix for your market and budget is decided in the free consultation."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAMPAIGN_TYPES.map((c, i) => (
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

        {/* ===== What's included ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <SectionHeader
                eyebrow="Inside the package"
                title="What exactly do you get?"
                description="Managing ads is not just “switching campaigns on” — this is our work, every month."
              />
              <Reveal delay={160}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/features"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Lead tracking in رنتال
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    Software plans
                  </Link>
                </div>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <ul className="space-y-3">
                {INCLUDED.map((item) => (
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

        {/* ===== Pricing models + budget table ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="Pricing models"
              title="Management fees — two transparent models"
              description="Ad spend always goes directly to Google and stays visible in your own account; we only charge the management fee."
            />
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {PRICING_MODELS.map((m, i) => (
                <Reveal key={m.name} delay={i * 70}>
                  <div
                    className={`h-full rounded-3xl border p-7 ${
                      i === 0
                        ? "border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/10"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                        <m.icon className="h-5.5 w-5.5" aria-hidden="true" />
                      </span>
                      <h3 className="text-lg font-extrabold text-foreground">{m.name}</h3>
                    </div>
                    <p className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">{m.price}</p>
                    <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{m.note}</p>
                    <p className="mt-3 text-[12px] font-bold text-emerald-600">{m.best}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={140}>
              <div className="mt-12">
                <h3 className="text-base font-extrabold text-foreground">Example budget table — for quick estimating</h3>
                <p className="mt-2 text-[12.5px] leading-6 text-muted-foreground">
                  Figures are approximate, based on common rental-industry rates; the exact number of leads depends on
                  your city, equipment and landing-page quality. Management shown for the 15% model with the minimum
                  fee applied.
                </p>
                <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-border bg-muted/60 text-foreground">
                          <th className="px-4 py-3.5 font-extrabold">Monthly ad spend</th>
                          <th className="px-4 py-3.5 font-extrabold">Management fee</th>
                          <th className="px-4 py-3.5 font-extrabold text-emerald-700">Best for</th>
                          <th className="px-4 py-3.5 font-extrabold">Approx. leads/month</th>
                        </tr>
                      </thead>
                      <tbody>
                        {BUDGET_EXAMPLES.map((row) => (
                          <tr key={row.spend} className="border-b border-border/60 last:border-0">
                            <td className="px-4 py-3 font-bold text-foreground">{row.spend}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.mgmt}</td>
                            <td className="bg-emerald-500/[0.04] px-4 py-3 font-semibold text-foreground">{row.suitable}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.leads}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Diaspora ===== */}
        <DiasporaSection locale="en" altPath="/services/google-ads" />

        {/* ===== Guides ===== */}
        <BlogGuidesSection locale="en" service="google-ads" />

        {/* ===== Other services ===== */}
        <OtherServices locale="en" current="google-ads" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="FAQ" title="Google Ads for rentals — questions we hear a lot" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={GOOGLE_ADS_FAQS_EN} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Trial CTA ===== */}
        <TrialCtaBand
          locale="en"
          title="Ads without software behind them are half wasted"
          description="See your Google Ads leads directly inside the رنتال CRM: who clicked, what they wanted and which campaign produced the contract — free for 7 days."
        />

        {/* ===== Lead form ===== */}
        <LeadFormSection
          locale="en"
          title="Get your free ad plan"
          description="Tell us your equipment type and target city in the form — within 2 business hours you will receive an initial campaign plan (keywords, suggested budget, lead forecast)."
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
