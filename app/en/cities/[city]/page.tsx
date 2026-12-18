import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  CalendarCheck,
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coins,
  FileText,
  Flower2,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  MapPin,
  MessageCircle,
  PackageCheck,
  Sparkles,
  Sofa,
  Speaker,
  Tent,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  getSiteUrl,
  type FaqItem,
} from "@/lib/seo";
import { getBrandName } from "@/lib/brand-interpolate";
import { EN_CITIES, getEnCityBySlug, type EnCity, type EnCityVerticalIcon } from "@/lib/seo/en-cities";
import { JsonLd } from "@/components/seo/structured-data";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// ============================================================
// app/en/cities/[city]/page.tsx — diaspora city landing pages (EN)
// ------------------------------------------------------------
// 16 static pages (generateStaticParams) targeting Persian-speaking
// rental-business owners abroad: "Persian rental business software
// in {city}", "Persian event equipment rental {city}", "rental
// management software for Iranian businesses {city}" and the Persian
// keyword «اجاره تجهیزات {city}» (once, naturally, in content).
//
// SEO:
//  - unique title ≤ 65 chars with the city name (brand appended by layout)
//  - unique metaDescription 150–160 chars with city + keyword
//  - canonical self; NO hreflang → Persian /cities/[city] pages are
//    Iranian-city pages, not equivalents of this diaspora page
//  - JSON-LD: Service + BreadcrumbList + FAQPage (visible FAQ content)
//  - ISR: revalidate 3600, dynamicParams=false (16 pages only)
//
// Honesty policy: no invented statistics, no fake reviews — honest
// community descriptors and clearly-labelled indicative price ranges.
// ============================================================

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return EN_CITIES.map((c) => ({ city: c.slug }));
}

/** White-label: data strings say "رنتال" — swap in the live brand. */
function withBrand(text: string, brand: string): string {
  return brand === "رنتال" ? text : text.replace(/رنتال/g, brand);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const [{ city: slug }, siteUrl] = await Promise.all([params, getSiteUrl()]);
  const city = getEnCityBySlug(slug);
  if (!city) {
    return {
      title: "City not found",
      description: "The requested diaspora city page does not exist.",
      robots: { index: false, follow: false },
    };
  }
  const canonical = `${siteUrl}/en/cities/${city.slug}`;
  // Root layout appends " | <brand>" — full title stays ≤ 65 chars.
  const title = `Persian Rental Business Software in ${city.name}`;
  const description = city.metaDescription;

  return {
    title,
    description,
    other: { "content-language": "en" },
    keywords: [
      `Persian rental business software ${city.name}`,
      `Persian event equipment rental ${city.name}`,
      `rental management software for Iranian businesses ${city.name}`,
      `اجاره تجهیزات ${city.persianName}`,
      city.name,
      "رنتال",
    ],
    alternates: {
      // Self-canonical only. Deliberately NO hreflang to /cities/<city> —
      // those Persian pages cover Iranian cities, not translations of this.
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      locale: "en_US",
      images: [
        {
          url: `${siteUrl}/api/og?title=${encodeURIComponent(title)}&type=city`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl}/api/og?title=${encodeURIComponent(title)}&type=city`],
    },
    robots: { index: true, follow: true },
  };
}

const VERTICAL_ICONS: Record<EnCityVerticalIcon, LucideIcon> = {
  speaker: Speaker,
  camera: Camera,
  lightbulb: Lightbulb,
  sofa: Sofa,
  cooking: UtensilsCrossed,
  stage: Boxes,
  floral: Flower2,
  tent: Tent,
  floor: LayoutGrid,
};

const FEATURE_CARDS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: CalendarCheck,
    title: "A shared rental calendar",
    body: "Every item — from the sofreh mirrors to the last uplight — on one calendar that blocks conflicting reservations before you confirm a date.",
  },
  {
    icon: FileText,
    title: "Contracts in Persian",
    body: "Print-ready rental contracts and deposit receipts in Persian or English, with your terms and logo, generated straight from the reservation.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp-first customers",
    body: "Log conversations, attach quotes and keep every promise with the right client — so a WhatsApp yes never becomes two events on one truck.",
  },
  {
    icon: Coins,
    title: "Multi-currency pricing",
    body: "Quote in dollars, euros, pounds, dirhams or krona; deposits stay in the currency you took them in, and your reporting stays clean.",
  },
  {
    icon: PackageCheck,
    title: "Inventory & checklists",
    body: "Know where every fixture is — out for delivery, in the warehouse, or in repair — with pickup and return checklists that catch damage early.",
  },
  {
    icon: ClipboardList,
    title: "Run sheets & deliveries",
    body: "Delivery windows, venue contacts and access notes on every reservation, visible to your whole team on desktop and mobile.",
  },
];

function SectionHeading({
  icon: Icon,
  title,
  sub,
}: {
  icon: LucideIcon;
  title: string;
  sub?: string;
}) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h2>
      </div>
      {sub ? <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export default async function EnglishCityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const [{ city: slug }, siteUrl, brand] = await Promise.all([
    params,
    getSiteUrl(),
    getBrandName(),
  ]);
  const city: EnCity | undefined = getEnCityBySlug(slug);
  if (!city) notFound();

  const canonical = `${siteUrl}/en/cities/${city.slug}`;

  // ─── JSON-LD: Service ───
  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${canonical}#service`,
    name: `Persian Rental Business Software in ${city.name}`,
    serviceType: "Rental management software",
    description: city.metaDescription,
    url: canonical,
    inLanguage: "en",
    provider: {
      "@type": "Organization",
      name: brand,
      url: siteUrl,
    },
    areaServed: {
      "@type": "City",
      name: city.name,
      containedInPlace: { "@type": "Country", name: city.country },
    },
    audience: {
      "@type": "BusinessAudience",
      audienceType: "Persian-speaking event equipment rental businesses",
    },
    availableLanguage: ["fa", "en"],
  };

  // ─── JSON-LD: BreadcrumbList ───
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Persian Cities", url: `${siteUrl}/en/cities` },
    { name: city.name, url: canonical },
  ]);

  // ─── FAQ: 2 shared + 2 city-unique = 4 per page ───
  const cityFaqs: FaqItem[] = [
    {
      question: `Is there rental management software for Iranian businesses in ${city.name}?`,
      answer: `Yes — ${withBrand(
        "رنتال is rental management software built for Iranian businesses",
        brand
      )} in ${city.name} and anywhere else your team works. The interface, contracts and customer records work in Persian, while quotes and invoices can be issued in English and your local currency — so a Persian-speaking crew and local venues both get what they need.`,
    },
    {
      question: `How do I start using this software for my ${city.name} rental business?`,
      answer: `${withBrand(
        "Start with the free 7-day trial from رنتال",
        brand
      )} — no credit card required. Import your inventory and client list from a spreadsheet, issue your first quote and contract the same day, and run your ${city.name} deliveries from the shared calendar. It is cloud-based, so nothing is installed and your team can work from any device.`,
    },
    ...city.faqs.map((f) => ({
      question: withBrand(f.question, brand),
      answer: withBrand(f.answer, brand),
    })),
  ];
  const faqSchema = generateFaqSchema(cityFaqs);

  // ─── Sibling cities: prev/next + 2 more (cyclic canonical order) ───
  const n = EN_CITIES.length;
  const idx = Math.max(
    0,
    EN_CITIES.findIndex((c) => c.slug === city.slug)
  );
  const prevCity = EN_CITIES[(idx - 1 + n) % n];
  const nextCity = EN_CITIES[(idx + 1) % n];
  const moreCities = [2, 3]
    .map((k) => EN_CITIES[(idx + k) % n])
    .filter((c) => c.slug !== prevCity.slug && c.slug !== nextCity.slug);

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/en/cities"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> All cities
          </Link>
          <Link href="/" prefetch={false} className="inline-flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-bold">{brand}</span>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-1 text-xs text-muted-foreground"
          >
            <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <Link
              href="/en/cities"
              prefetch={false}
              className="transition-colors hover:text-foreground"
            >
              Persian cities
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="text-foreground">{city.name}</span>
          </nav>

          {/* ─── Hero ─── */}
          <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-emerald-500/5 to-teal-500/10 p-6 sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 20%, rgba(16,185,129,0.18) 0, transparent 45%), radial-gradient(circle at 85% 60%, rgba(13,148,136,0.16) 0, transparent 40%)",
              }}
            />
            <div className="relative">
              <Badge
                variant="secondary"
                className="mb-4 gap-1.5 border-primary/20 bg-primary/10 text-primary"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                For Persian rental businesses in {city.name}
              </Badge>
              <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Persian Rental Business Software in {city.name}
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
                {withBrand(city.heroSub, brand)}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Badge variant="outline" className="gap-1 border-border text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {city.communitySize}
                </Badge>
                <Badge variant="outline" className="gap-1 border-border text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {city.country}
                </Badge>
                <Badge variant="outline" className="gap-1 border-border text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {city.timezone}
                </Badge>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/auth?start=trial"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-md"
                >
                  Start your free 7-day trial
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/en/services"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                >
                  Explore services
                </Link>
              </div>
            </div>
          </section>

          {/* ─── The Persian community & event calendar ─── */}
          <section className="mt-12" aria-labelledby="community-heading">
            <SectionHeading
              icon={Users}
              title={`The Persian community in ${city.name}`}
            />
            <div className="space-y-4 text-[15px] leading-7 text-foreground/90 sm:text-base sm:leading-8">
              <p>{withBrand(city.marketIntro, brand)}</p>
              <p>{withBrand(city.eventsIntro, brand)}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {city.eventSeasons.map((season) => (
                <Badge
                  key={season}
                  variant="secondary"
                  className="gap-1 bg-primary/5 text-xs font-medium text-foreground"
                >
                  <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {season}
                </Badge>
              ))}
            </div>
            <blockquote className="mt-6 rounded-r-xl border-l-4 border-primary/50 bg-muted/40 p-4 text-sm leading-7 text-foreground/90 sm:text-[15px]">
              {withBrand(city.persianSearchNote, brand)}
            </blockquote>
          </section>

          {/* ─── Rental verticals ─── */}
          <section className="mt-12" aria-labelledby="verticals-heading">
            <SectionHeading
              icon={Boxes}
              title={`Rental verticals in demand in ${city.name}`}
              sub={`These are the categories Persian event businesses in ${city.name} rent most — and where organised operators win the busy weekends.`}
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {city.verticals.map((vertical) => {
                const Icon = VERTICAL_ICONS[vertical.icon];
                return (
                  <div
                    key={vertical.name}
                    className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-foreground sm:text-base">
                      {vertical.name}
                    </h3>
                    <p className="mt-2 text-xs leading-6 text-muted-foreground sm:text-sm sm:leading-6">
                      {vertical.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ─── Indicative rental rates ─── */}
          <section className="mt-12" aria-labelledby="pricing-heading">
            <SectionHeading
              icon={Coins}
              title={`Indicative rental rates in ${city.name}`}
              sub={withBrand(city.pricingIntro, brand)}
            />
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Rental item</TableHead>
                      <TableHead className="text-left">Typical market range</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {city.priceRows.map((row) => (
                      <TableRow key={row.item}>
                        <TableCell className="max-w-[70%] whitespace-normal text-sm font-medium text-foreground">
                          {row.item}
                        </TableCell>
                        <TableCell className="whitespace-normal text-sm font-semibold text-primary">
                          {row.range}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="mt-4 text-xs leading-6 text-muted-foreground">
                  Indicative market ranges for planning purposes, gathered from public listings and
                  typical community quotes — actual prices vary by vendor, season, venue and scope.
                  Ranges shown in {city.currencyLabel}.
                </p>
              </CardContent>
            </Card>
          </section>

          {/* ─── Local competition ─── */}
          <section className="mt-12" aria-labelledby="competition-heading">
            <SectionHeading
              icon={LayoutGrid}
              title={`The local competition in ${city.name}`}
            />
            <p className="text-[15px] leading-7 text-foreground/90 sm:text-base sm:leading-8">
              {withBrand(city.competitorsNote, brand)}
            </p>
          </section>

          {/* ─── How رنتال helps ─── */}
          <section className="mt-12" aria-labelledby="how-heading">
            <SectionHeading
              icon={CalendarCheck}
              title={`How ${brand} helps rental businesses in ${city.name}`}
            />
            <p className="mb-6 text-[15px] leading-7 text-foreground/90 sm:text-base sm:leading-8">
              {withBrand(city.opsPainPoint, brand)}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURE_CARDS.map((feature) => (
                <div
                  key={feature.title}
                  className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-foreground sm:text-base">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-muted-foreground sm:text-sm sm:leading-6">
                    {feature.body}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-3xl text-sm leading-7 text-muted-foreground">
              Beyond the software, the {brand} team grows your presence online:{" "}
              <Link
                href="/en/services/web-design"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                web design for rental businesses
              </Link>
              ,{" "}
              <Link
                href="/en/services/seo"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                SEO for the searches your community actually makes
              </Link>{" "}
              — see the full{" "}
              <Link
                href="/en/services"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                services overview
              </Link>
              , or read the{" "}
              <Link
                href="/en/blog"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                English guides
              </Link>{" "}
              for rental operations.
            </p>
          </section>

          {/* ─── FAQ ─── */}
          <section className="mt-12" aria-labelledby="faq-heading">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <CardTitle id="faq-heading" className="text-base font-bold">
                    FAQ — Persian rental business software in {city.name}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {cityFaqs.map((faq, index) => (
                    <AccordionItem key={index} value={`city-faq-${index}`}>
                      <AccordionTrigger className="text-left text-sm font-medium leading-relaxed sm:text-base">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </section>

          {/* ─── CTA ─── */}
          <section className="mt-12 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary to-teal-600 p-6 sm:p-10">
            <h2 className="max-w-2xl text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Run your {city.name} rental business in Persian
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/85 sm:text-base">
              Start the free 7-day trial — no credit card — import your inventory from a
              spreadsheet, and issue your first Persian contract the same day. Built for Persian
              teams, priced for growing businesses, at home in {city.country}.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/auth?start=trial"
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                Start your free 7-day trial
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/en/services"
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-white/10"
              >
                Explore services
              </Link>
            </div>
          </section>

          {/* ─── Prev / next / more city guides ─── */}
          <section className="mt-12 border-t border-border pt-8" aria-labelledby="more-cities-heading">
            <h2 id="more-cities-heading" className="text-lg font-bold text-foreground">
              More Persian community guides
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Link
                href={`/en/cities/${prevCity.slug}`}
                prefetch={false}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <span className="flex items-center gap-2">
                  <ChevronLeft
                    className="h-4 w-4 text-primary transition-transform group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-xs text-muted-foreground">Previous city</span>
                    <span className="text-sm font-bold text-foreground">{prevCity.name}</span>
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">{prevCity.country}</span>
              </Link>
              <Link
                href={`/en/cities/${nextCity.slug}`}
                prefetch={false}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <span className="flex items-center gap-2">
                  <span>
                    <span className="block text-xs text-muted-foreground">Next city</span>
                    <span className="text-sm font-bold text-foreground">{nextCity.name}</span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="text-xs text-muted-foreground">{nextCity.country}</span>
              </Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {moreCities.map((c) => (
                <Link
                  key={c.slug}
                  href={`/en/cities/${c.slug}`}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {c.name}
                </Link>
              ))}
              <Link
                href="/en/cities"
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary transition-all hover:bg-primary/10"
              >
                All 16 cities
              </Link>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>
            {brand} — {city.name}, {city.country} ({city.timezone})
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link
              href="/en/cities"
              prefetch={false}
              className="font-medium text-primary transition-colors hover:text-primary/80"
            >
              Persian cities
            </Link>
            <Link href="/en/services" prefetch={false} className="transition-colors hover:text-foreground">
              Services
            </Link>
            <Link
              href="/en/services/web-design"
              prefetch={false}
              className="transition-colors hover:text-foreground"
            >
              Web design
            </Link>
            <Link href="/en/services/seo" prefetch={false} className="transition-colors hover:text-foreground">
              SEO
            </Link>
            <Link href="/en/blog" prefetch={false} className="transition-colors hover:text-foreground">
              English guides
            </Link>
            <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
              Home
            </Link>
          </nav>
        </div>
      </footer>

      {/* JSON-LD — Service + BreadcrumbList + FAQPage */}
      <JsonLd data={serviceSchema} />
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={faqSchema} />
    </div>
  );
}
