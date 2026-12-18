import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Check,
  Code2,
  Gauge,
  Languages,
  LayoutGrid,
  PenTool,
  Rocket,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Workflow,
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
import { AREA_SERVED_SCHEMA, WEB_DESIGN_FAQS_EN, buildServiceSchema } from "@/lib/services-content";
import { LeadForm } from "./lead-form";

// ============================================================
// app/en/services/web-design/page.tsx — "Website Design" (EN)
// ------------------------------------------------------------
// English mirror of /services/web-design for Persian-speaking
// rental businesses abroad (Toronto, London, Dubai, LA…).
// hreflang: canonical self (en), fa → /services/web-design.
// ============================================================

export const revalidate = 3600;

const PAGE_TITLE = "Website Design for Rental Businesses";
const PAGE_DESCRIPTION =
  "Professional rental website design: equipment catalog, online booking, bilingual pages and رنتال integration — SEO-ready, fast from day one. Free consultation.";

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/web-design`;
  return {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    other: { "content-language": "en" },
    keywords: [
      "website designer for rental business",
      "rental website design",
      "equipment rental website",
      "rental booking website",
      "bilingual website design Toronto",
      "Persian website designer",
      brand,
    ],
    alternates: {
      canonical,
      languages: {
        en: canonical,
        fa: `${siteUrl}/services/web-design`,
        "x-default": `${siteUrl}/services/web-design`,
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

const PACKAGES = [
  {
    name: "Starter",
    price: "$400 USD",
    usd: "≈ 550 CAD · settlements in CAD, USD, EUR, AED or IRR",
    desc: "For small rental shops that need to be online fast.",
    features: [
      "Up to 5 pages with a professionally customized design",
      "Catalog of up to 20 equipment items with photos and starting prices",
      "Inquiry form + WhatsApp and call buttons",
      "Baseline technical SEO (speed, titles, sitemap)",
      "Admin-panel training (update prices yourself)",
    ],
    highlighted: false,
  },
  {
    name: "Professional",
    price: "$900 USD",
    usd: "≈ 1,250 CAD — the most popular package",
    desc: "The choice of most rental companies — a website that sells, with online booking.",
    features: [
      "Up to 15 pages + category and city landing pages (local SEO)",
      "Unlimited catalog with filtering and search",
      "Online booking and inquiries wired into رنتال",
      "Bilingual Persian/English with proper hreflang",
      "Core Web Vitals optimization (green target)",
      "30 days of post-launch support",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "from $2,000 USD",
    usd: "Custom platform, custom logic",
    desc: "For multi-branch brands and rental platforms.",
    features: [
      "Fully custom UI/UX design (no templates)",
      "Rental platform with online payments and customer portal",
      "Multi-branch, multi-warehouse, multi-currency",
      "Full API integration with رنتال and payment gateways",
      "Support SLA and monthly development",
    ],
    highlighted: false,
  },
];

const DELIVERABLES: { item: string; starter: string; pro: string; enterprise: string }[] = [
  { item: "Custom UI design", starter: "Personalized template", pro: "Custom", enterprise: "Custom + UX research" },
  { item: "Number of pages", starter: "Up to 5", pro: "Up to 15", enterprise: "Unlimited" },
  { item: "Equipment catalog", starter: "20 items", pro: "Unlimited", enterprise: "Unlimited + advanced filters" },
  { item: "Online booking / inquiry", starter: "Inquiry form", pro: "Booking + رنتال link", enterprise: "Full booking + payments" },
  { item: "Bilingual (fa/en)", starter: "—", pro: "Included", enterprise: "Multi-language" },
  { item: "Technical SEO", starter: "Baseline", pro: "Full + city pages", enterprise: "Full + dedicated SEO expert" },
  { item: "Post-launch support", starter: "14 days", pro: "30 days", enterprise: "Enterprise SLA" },
];

const PROCESS = [
  {
    title: "Discovery & strategy",
    desc: "Online workshop: audience, local competitors, keywords and page map — the customer journey is drawn before a single pixel.",
  },
  {
    title: "UI/UX design",
    desc: "Mobile-first custom design with a clickable prototype; coding starts only after you love the design.",
  },
  {
    title: "Build & content",
    desc: "Built with Next.js + guided equipment photography + sales-driven copy (never boilerplate) + SEO-structured pages.",
  },
  {
    title: "Test & launch",
    desc: "Mobile and speed testing, رنتال integration, domain and SSL setup, and admin-panel training for your team.",
  },
  {
    title: "Grow & support",
    desc: "30 days of free support; afterwards our SEO and Google Ads services turn the website into a lead machine.",
  },
];

const TECH_STACK = [
  { icon: Code2, label: "Next.js" },
  { icon: Code2, label: "TypeScript" },
  { icon: LayoutGrid, label: "Tailwind CSS" },
  { icon: Server, label: "Hosting near your market" },
  { icon: Gauge, label: "Green Core Web Vitals" },
  { icon: Smartphone, label: "Mobile-first + PWA" },
  { icon: Languages, label: "Bilingual fa/en" },
  { icon: ShieldCheck, label: "SSL & security" },
  { icon: Workflow, label: "رنتال API integration" },
];

export default async function EnglishWebDesignServicePage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/services/web-design`;

  const serviceSchema = buildServiceSchema({
    siteUrl,
    brand,
    name: "Website Design for Rental Businesses",
    description: PAGE_DESCRIPTION,
    url: canonical,
    serviceType: "Rental Website Design",
    inLanguage: "en",
    areaServed: AREA_SERVED_SCHEMA,
    offerDescription:
      "Starter from $400 USD, Professional from $900 USD, Enterprise from $2,000 USD — first consultation free; settlements in CAD, USD, EUR, AED or IRR.",
  });

  const faqSchema = generateFaqSchema(WEB_DESIGN_FAQS_EN);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Growth Services", url: `${siteUrl}/en/services` },
    { name: "Website Design", url: canonical },
  ]);

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      <ServicesHeader brand={brand} locale="en" />

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <ServiceHero
          badge={
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              Website design service — rental-native
            </span>
          }
          title={
            <>
              Rental website design that <span className="text-emerald-400">books</span>, not just looks good
            </>
          }
          description={
            <>
              Your rental customer Googles you before ever calling. We build your site with a real equipment catalog,
              transparent pricing, online booking connected to رنتال, and an SEO structure built for “rental +
              equipment + city” searches — delivered by the team that built the rental-management software itself.
              Persian-speaking rental businesses in Toronto, London, Dubai, Los Angeles and Sydney get a fully bilingual
              build.
            </>
          }
          primaryCta={
            <Link
              href="#lead-form"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Get a website quote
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
            { value: "2–6 weeks", label: "From kickoff to launch (depending on package)" },
            { value: "from $400 USD", label: "Starter package — pay in CAD, USD, EUR, AED or IRR" },
            { value: "Full ownership", label: "Code, domain and content are yours — no lock-in" },
          ]}
        />

        {/* ===== Benefits ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-8">
              <ServiceBreadcrumb
                locale="en"
                items={[{ label: "Growth Services", href: "/en/services" }, { label: "Website Design" }]}
              />
            </div>
            <SectionHeader
              eyebrow="Why rental-native"
              title="A rental website is not a shop template — we know the difference"
              description="A catalog synced with real availability, deposit and minimum-rent layers, a rental calendar, and a two-click path to the inquiry form."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Boxes,
                  title: "Searchable equipment catalog",
                  desc: "Every machine gets a product-style page: real photos, specs, daily/weekly rates, deposit and minimum rental period.",
                },
                {
                  icon: Rocket,
                  title: "Speed & Core Web Vitals",
                  desc: "Heavy equipment photos kill speed; with optimized formats and caching your site stays green — and so does your visitor.",
                },
                {
                  icon: Search,
                  title: "SEO from day one",
                  desc: "URLs, titles and structured data are architected around the “rental + equipment + city” search pattern.",
                },
                {
                  icon: Workflow,
                  title: "رنتال integration",
                  desc: "Inquiry forms and bookings land directly in your rental dashboard; website availability stays in sync with your real calendar.",
                },
                {
                  icon: Languages,
                  title: "Bilingual for diaspora markets",
                  desc: "Persian/English versions with standard hreflang, local-currency pricing and card payments for your market.",
                },
                {
                  icon: ShieldCheck,
                  title: "No lock-in",
                  desc: "The code, the domain and the data are yours — full handover plus admin training, the same data policy as رنتال.",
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
              eyebrow="Packages & pricing"
              title="Three transparent packages — no hidden costs"
              description="Prices in USD; settle in CAD, USD, EUR, AED or IRR. The first consultation is free and comes with a fixed, written quote."
            />
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {PACKAGES.map((p, i) => (
                <Reveal key={p.name} delay={i * 70}>
                  <div
                    className={`relative flex h-full flex-col rounded-3xl border p-7 transition-all ${
                      p.highlighted
                        ? "border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/10"
                        : "border-border bg-card hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
                    }`}
                  >
                    {p.highlighted && (
                      <span className="absolute -top-3 left-6 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-slate-950">
                        Most popular
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold text-foreground">{p.name}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{p.desc}</p>
                    <p className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">{p.price}</p>
                    <p className="mt-1 text-[11.5px] font-semibold text-emerald-600">{p.usd}</p>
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
                        p.highlighted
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
              Monthly maintenance (updates, backups, small changes): from $80 USD/month — written transparently in the
              contract.
            </p>

            {/* Deliverables table */}
            <Reveal delay={120}>
              <div className="mt-12 overflow-hidden rounded-2xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-foreground">
                        <th className="px-4 py-3.5 font-extrabold">Deliverable</th>
                        <th className="px-4 py-3.5 font-extrabold">Starter</th>
                        <th className="px-4 py-3.5 font-extrabold text-emerald-700">Professional</th>
                        <th className="px-4 py-3.5 font-extrabold">Enterprise</th>
                      </tr>
                    </thead>
                    <tbody>
                      {DELIVERABLES.map((row) => (
                        <tr key={row.item} className="border-b border-border/60 last:border-0">
                          <td className="px-4 py-3 font-bold text-foreground">{row.item}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.starter}</td>
                          <td className="bg-emerald-500/[0.04] px-4 py-3 font-semibold text-foreground">{row.pro}</td>
                          <td className="px-4 py-3 text-muted-foreground">{row.enterprise}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Process ===== */}
        <section className="bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
              eyebrow="How we work"
              title="From first call to live website — in 5 steps"
              description="Every step has a clear, reviewable output; you are never left wondering where the project stands."
            />
            <ol className="mt-10 grid gap-4 md:grid-cols-5">
              {PROCESS.map((step, i) => (
                <Reveal key={step.title} delay={i * 70} as="li">
                  <div className="relative h-full rounded-2xl border border-border bg-card p-5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-[13px] font-extrabold text-white">
                      {`0${i + 1}`.slice(-2)}
                    </span>
                    <h3 className="mt-3 text-[14px] font-extrabold text-foreground">{step.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">{step.desc}</p>
                  </div>
                </Reveal>
              ))}
            </ol>

            {/* Tech stack */}
            <Reveal delay={200}>
              <div className="mt-12 rounded-3xl border border-border bg-gradient-to-br from-emerald-500/[0.06] to-teal-500/[0.04] p-6 sm:p-8">
                <h3 className="text-base font-extrabold text-foreground">What we build with</h3>
                <p className="mt-2 text-[13px] leading-7 text-muted-foreground">
                  Modern, owner-friendly technology — not heavy, lock-in templates. Hosting and CDN near your market:
                  Iranian infrastructure for Iran, international infrastructure for diaspora businesses.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {TECH_STACK.map((t) => (
                    <span
                      key={t.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-card px-3.5 py-2 text-[12px] font-bold text-foreground"
                    >
                      <t.icon className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      {t.label}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== رنتال tie-in ===== */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <SectionHeader
                eyebrow="Website + software"
                title="Your website, with رنتال as its brain"
                description="A website without a rental system behind it is just a business card. We build both and wire them together."
              />
              <Reveal delay={160}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/features"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Software features
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-emerald-500/40 hover:text-teal-700"
                  >
                    Software pricing
                  </Link>
                </div>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <ul className="space-y-3">
                {[
                  "Website inquiry forms land directly as leads in the رنتال CRM — no lost emails",
                  "Each item's availability on the site stays synced with the real rental calendar",
                  "Digital contracts and e-signature prepare themselves right after an online booking",
                  "Reports show which page and which keyword produced the most contracts",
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

        {/* ===== Diaspora ===== */}
        <DiasporaSection locale="en" altPath="/services/web-design" />

        {/* ===== Guides ===== */}
        <BlogGuidesSection locale="en" service="web-design" />

        {/* ===== Other services ===== */}
        <OtherServices locale="en" current="web-design" />

        {/* ===== FAQ ===== */}
        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader align="center" eyebrow="FAQ" title="Rental website design — questions we hear a lot" />
            <Reveal delay={120}>
              <div className="mt-10">
                <FaqAccordion items={WEB_DESIGN_FAQS_EN} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== Trial CTA ===== */}
        <TrialCtaBand
          locale="en"
          title="See the website and the software together"
          description="Try رنتال free for 7 days and see how the online booking we build websites for flows straight into your calendar and digital contracts."
        />

        {/* ===== Lead form ===== */}
        <LeadFormSection
          locale="en"
          title="Get a quote for your rental website"
          description="Fill in the form — we will reply within 2 business hours with rental-industry portfolio examples and an exact quote (USD, CAD, EUR, AED or IRR)."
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
