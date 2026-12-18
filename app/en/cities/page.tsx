import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Coins,
  Languages,
  MapPin,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { getSiteUrl, generateBreadcrumbSchema } from "@/lib/seo";
import { getBrandName } from "@/lib/brand-interpolate";
import { EN_CITIES } from "@/lib/seo/en-cities";
import { JsonLd } from "@/components/seo/structured-data";
import { Badge } from "@/components/ui/badge";

// ============================================================
// app/en/cities/page.tsx — English "cities" hub for the Iranian diaspora
// ------------------------------------------------------------
// Index of 16 city landing pages (/en/cities/<city>) targeting Persian-
// speaking rental-business owners abroad (event / AV / decor / photobooth
// businesses serving the Persian community: weddings, Nowruz, Yalda...).
//
// Primary keyword: "Persian rental business software for Iranians abroad".
// JSON-LD: BreadcrumbList + ItemList (16 cities, stable order).
// Internal links: /en/services, /en/services/web-design, /en/services/seo,
// /en/blog, /auth?start=trial + all 16 city pages.
// ============================================================

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/cities`;
  // NOTE: root layout appends " | <brand>" — title stays ≤ 65 chars with it.
  const title = "Persian Rental Business Software for Iranians Abroad";
  const description =
    "Persian rental business software for Iranians abroad: manage event rentals, Persian contracts, deposits and deliveries in 16 diaspora cities. Free 7-day trial.";

  return {
    title,
    description,
    other: { "content-language": "en" },
    keywords: [
      "Persian rental business software",
      "rental software for Iranians abroad",
      "Persian event equipment rental",
      "rental management software for Iranian businesses",
      "Iranian diaspora rental software",
      brand,
    ],
    alternates: {
      // Self-canonical only — the Persian /cities pages target Iranian
      // cities, not equivalents of this diaspora section.
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: brand,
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

const REGIONS: Array<{
  name: string;
  blurb: string;
}> = [
  {
    name: "North America",
    blurb:
      "The largest Iranian communities outside Iran — from Tehrangeles to Toronto's banquet corridor.",
  },
  {
    name: "Europe",
    blurb:
      "Long-established communities with formal, paperwork-driven event industries.",
  },
  {
    name: "Middle East",
    blurb:
      "Hub cities for Iranian entrepreneurs, traders and destination weddings.",
  },
  {
    name: "Oceania",
    blurb: "Outdoor seasons, park celebrations and a long wedding calendar.",
  },
];

const WHY_PERSIAN_CARDS = [
  {
    icon: Languages,
    title: "Persian, not a translation",
    body: "Your drivers, your warehouse crew and your family all work in Persian. Contracts, deposit receipts and customer records are designed for Persian-first businesses — not an English tool with a language toggle bolted on.",
  },
  {
    icon: CalendarDays,
    title: "Built for event economies",
    body: "Peak Saturdays, Nowruz in March, Yalda in December — the shared calendar knows what a double-booked sofreh costs you. Reservations, conflict warnings and delivery windows live in one place.",
  },
  {
    icon: MessageCircle,
    title: "Customers on WhatsApp",
    body: "Persian families plan weddings, galas and picnics over WhatsApp. Keep every message, quote and promise attached to the right reservation so nothing is agreed twice or forgotten.",
  },
  {
    icon: Coins,
    title: "Multi-currency by design",
    body: "Quote in dollars, euros, dirhams, pounds or krona — deposits stay in the currency you took them in, and your records stay honest across borders.",
  },
];

export default async function EnglishCitiesHubPage() {
  const [siteUrl, brand] = await Promise.all([getSiteUrl(), getBrandName()]);
  const canonical = `${siteUrl}/en/cities`;

  // JSON-LD — ItemList of all 16 city pages (stable canonical order)
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Persian Rental Business Software — Diaspora City Guides",
    numberOfItems: EN_CITIES.length,
    itemListElement: EN_CITIES.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `Persian Rental Business Software in ${c.name}`,
      url: `${canonical}/${c.slug}`,
    })),
  };
  const breadcrumbJsonLd = generateBreadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Persian Cities", url: canonical },
  ]);

  return (
    <div lang="en" dir="ltr" className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/en/blog"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> English guides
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
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-1 text-xs text-muted-foreground"
          >
            <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="text-foreground">Persian cities</span>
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
              <Badge variant="secondary" className="mb-4 gap-1.5 border-primary/20 bg-primary/10 text-primary">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                For the Iranian diaspora — 16 city guides
              </Badge>
              <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Persian Rental Business Software for Iranians Abroad
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
                You run the events the Persian community abroad is built on — weddings with full
                sofrehs, Nowruz galas, Yalda nights, concerts and Charshanbe-soori celebrations.
                {` `}
                {brand} is the rental management platform that works the way your team does: in
                Persian, across currencies, from the first WhatsApp message to the signed contract
                and the returned deposit.
              </p>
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
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Badge variant="outline" className="gap-1 border-border text-xs text-muted-foreground">
                  <Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Persian-language contracts
                </Badge>
                <Badge variant="outline" className="gap-1 border-border text-xs text-muted-foreground">
                  <Coins className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Multi-currency quotes
                </Badge>
                <Badge variant="outline" className="gap-1 border-border text-xs text-muted-foreground">
                  <MessageCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  WhatsApp-first workflows
                </Badge>
              </div>
            </div>
          </section>

          {/* ─── City grid by region ─── */}
          <section className="mt-12" aria-labelledby="cities-heading">
            <h2 id="cities-heading" className="text-2xl font-bold tracking-tight text-foreground">
              Choose your city
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              Each guide covers the local Persian community calendar, the rental verticals in
              demand, indicative market rates in the local currency, and how a rental business in
              that city runs on {brand}.
            </p>

            {REGIONS.map((region) => {
              const regionCities = EN_CITIES.filter((c) => c.region === region.name);
              if (regionCities.length === 0) return null;
              return (
                <div key={region.name} className="mt-10">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-lg font-bold text-foreground">{region.name}</h3>
                    <p className="text-xs text-muted-foreground sm:text-sm">{region.blurb}</p>
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {regionCities.map((city) => (
                      <Link
                        key={city.slug}
                        href={`/en/cities/${city.slug}`}
                        prefetch={false}
                        className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <MapPin className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <Badge variant="outline" className="gap-1 border-border text-[11px] text-muted-foreground">
                            <Users className="h-3 w-3" aria-hidden="true" />
                            {city.country}
                          </Badge>
                        </div>
                        <h4 className="mt-3 text-base font-bold text-foreground transition-colors group-hover:text-primary">
                          {city.name}
                        </h4>
                        <p className="mt-1 text-xs font-medium text-primary/90">{city.communitySize}</p>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">
                          {city.verticals.slice(0, 3).map((v) => v.name).join(" · ")}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {city.eventSeasons.slice(0, 2).map((season) => (
                            <Badge
                              key={season}
                              variant="secondary"
                              className="bg-muted text-[10px] font-normal text-muted-foreground"
                            >
                              {season}
                            </Badge>
                          ))}
                        </div>
                        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-primary">
                          Read the {city.name} guide
                          <ChevronRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>

          {/* ─── Why Persian software ─── */}
          <section className="mt-14" aria-labelledby="why-heading">
            <h2 id="why-heading" className="text-2xl font-bold tracking-tight text-foreground">
              Why Persian-made software, not just any rental tool?
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              Generic rental platforms are built for tool-hire depots and party-rental warehouses in
              English-speaking markets. A Persian rental business abroad lives between two worlds —
              Persian families on WhatsApp, local venues asking for formal quotes in English or the
              local language.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {WHY_PERSIAN_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <card.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-foreground">{card.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.body}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-3xl text-sm leading-7 text-muted-foreground">
              Alongside the software, the {brand} team builds your storefront:{" "}
              <Link
                href="/en/services/web-design"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Persian-first web design for rental businesses
              </Link>
              ,{" "}
              <Link
                href="/en/services/seo"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                SEO that puts you in front of the community when they search
              </Link>
              , and a full{" "}
              <Link
                href="/en/services"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                services overview
              </Link>
              . For market context, the{" "}
              <Link
                href="/en/blog"
                prefetch={false}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                English guides
              </Link>{" "}
              cover rental operations in depth.
            </p>
          </section>

          {/* ─── CTA ─── */}
          <section className="mt-14 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary to-teal-600 p-6 sm:p-10">
            <h2 className="max-w-2xl text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Start free — your team works in Persian from day one
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/85 sm:text-base">
              7-day free trial, no credit card. Import your inventory and clients from a
              spreadsheet, send your first quote the same day, and keep every deposit accounted for —
              in the currency you took it in.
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
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>{brand} — All rights reserved.</p>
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

      {/* JSON-LD — BreadcrumbList + ItemList */}
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={itemListJsonLd} />
    </div>
  );
}
