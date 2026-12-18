// ============================================================
// lib/seo/en-cities.ts — English "cities" section for the Iranian diaspora
// ------------------------------------------------------------
// Data for /en/cities (hub) and /en/cities/[city] (16 landing pages)
// targeting Persian-speaking rental-business owners abroad who run
// event / AV / decor / photobooth rental businesses for the Persian
// community (weddings, Nowruz, Yalda, concerts, Mehregan...).
//
// Target keywords per city:
//  - "Persian rental business software {city}"        → hero H1
//  - "Persian event equipment rental {city}"          → hero subtitle
//  - "rental management software for Iranian businesses {city}" → shared FAQ
//  - "اجاره تجهیزات {persian city}"                    → persianSearchNote
//
// Honesty policy (project rule):
//  - No invented exact statistics or community census numbers — only
//    qualitative descriptors and honest ranges.
//  - No fake reviews/testimonials anywhere.
//  - Price tables are indicative market ranges (clearly labelled),
//    in local currencies (USD / CAD / EUR / AED / GBP / AUD).
// ============================================================

/** Icon key for a rental vertical (mapped to a lucide icon in the page). */
export type EnCityVerticalIcon =
  | "speaker"
  | "camera"
  | "lightbulb"
  | "sofa"
  | "cooking"
  | "stage"
  | "floral"
  | "tent"
  | "floor";

export interface EnCityVertical {
  /** lucide icon key */
  icon: EnCityVerticalIcon;
  /** Vertical name, e.g. "Sofreh aghd & decor" */
  name: string;
  /** Unique 1–2 sentence local detail */
  detail: string;
}

export interface EnCityPriceRow {
  /** Rental item, e.g. "Open-air photobooth (per event)" */
  item: string;
  /** Honest indicative market range, e.g. "C$500 – C$1,000" */
  range: string;
}

export interface EnCityFaqPair {
  question: string;
  answer: string;
}

export interface EnCity {
  slug: string;
  /** English city name */
  name: string;
  /** Persian city name (used inside the Persian keyword) */
  persianName: string;
  country: string;
  /** Broad region heading on the hub page */
  region: "North America" | "Europe" | "Middle East" | "Oceania";
  /** Human-readable timezone label */
  timezone: string;
  /** Honest community-size descriptor — no invented census numbers */
  communitySize: string;
  /** Hero subtitle (unique per city; contains "Persian event equipment rental in {city}") */
  heroSub: string;
  /** Unique 3-sentence local market intro — no shared template sentences */
  marketIntro: string;
  /** Unique 2-sentence community-events intro */
  eventsIntro: string;
  /** Main Persian event corridors (chips) */
  eventSeasons: string[];
  /** Unique sentence that includes the Persian keyword «اجاره تجهیزات …» */
  persianSearchNote: string;
  /** Top rental verticals in this city (unique details) */
  verticals: EnCityVertical[];
  /** Currency label used in the price table */
  currencyLabel: string;
  /** Unique 1–2 sentence intro above the price table */
  pricingIntro: string;
  /** Indicative local market ranges */
  priceRows: EnCityPriceRow[];
  /** Local competitors note — generic categories only, no named defamation */
  competitorsNote: string;
  /** Unique paragraph describing the local operational reality */
  opsPainPoint: string;
  /** 2 unique FAQs per city (page adds 2 shared ones → 4 total) */
  faqs: EnCityFaqPair[];
  /** Unique meta description, 150–160 chars */
  metaDescription: string;
}

/**
 * Raw data — written grouped by region for readability. The canonical
 * public order (EN_CITIES) follows the documented city list below.
 */
const EN_CITY_DATA: EnCity[] = [
  // ─────────────────────────── Canada ───────────────────────────
  {
    slug: "toronto",
    name: "Toronto",
    persianName: "تورنتو",
    country: "Canada",
    region: "North America",
    timezone: "America/Toronto (ET)",
    communitySize: "Largest Iranian community in Canada",
    heroSub:
      "Run Persian event equipment rental in Toronto like a professional company — reservations, deposits, contracts and delivery runs across the GTA in one Persian-first rental platform.",
    marketIntro:
      "Toronto is home to Canada's largest Iranian community, anchored around North York, Richmond Hill and Thornhill, where Persian bakeries, florists and banquet halls line the main corridors. Weddings here commonly run 200 to 400 guests, which makes decor, staging and AV contracts substantial, multi-day jobs. Between the spring wedding season and the Nowruz rush in March, rental businesses in this corridor stay booked most of the year.",
    eventsIntro:
      "The community calendar revolves around Nowruz in March, Charshanbe-soori bonfire gatherings the week before, and Yalda in late December, alongside a long wedding season that runs from May to September. Persian concerts touring North America almost always stop in Toronto, creating steady demand for backline and staging.",
    eventSeasons: [
      "Nowruz (March)",
      "Charshanbe-soori (March)",
      "Wedding season (May–September)",
      "Yalda (December)",
      "Mehregan (October)",
      "Sizdah Bedar (April)",
    ],
    persianSearchNote:
      "When Toronto families search for vendors in Persian — «اجاره تجهیزات تورنتو» — they find only a handful of studios; being the business that answers professionally is how a hall's calendar fills up.",
    verticals: [
      {
        icon: "speaker",
        name: "Wedding AV & sound",
        detail:
          "Banquet-hall packages for 200+ guests need wireless microphones for the aghd ceremony, dinner music and DJ changeovers.",
      },
      {
        icon: "floral",
        name: "Sofreh aghd & decor",
        detail:
          "The ceremonial sofreh is the centrepiece of a Toronto Persian wedding; most decor studios also rent mirrors, candelabras and gold accents.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Open-air booths with Persian props and instant prints are now expected at most large Persian weddings in the city.",
      },
      {
        icon: "lightbulb",
        name: "Uplighting & monograms",
        detail:
          "Hall uplighting packages usually include the couple's names in Persian calligraphy projected onto the dance floor.",
      },
      {
        icon: "floor",
        name: "Dance floors & staging",
        detail:
          "LED dance floors and risers for the knife dance and cake cutting are rented by the event, not by the day.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Persian caterers rent warming tables, rice warmers and samovars for on-site jelo-kabab service.",
      },
    ],
    currencyLabel: "Canadian dollars (C$)",
    pricingIntro:
      "Most Toronto vendors quote per event rather than per day, with delivery, setup and teardown bundled into the price. The ranges below reflect typical market quotes across the Greater Toronto Area.",
    priceRows: [
      { item: "Open-air photobooth (per event)", range: "C$500 – C$1,000" },
      { item: "Uplighting package (20–40 fixtures)", range: "C$600 – C$1,800" },
      { item: "LED dance floor", range: "C$1,500 – C$3,500" },
      { item: "Sofreh aghd setup (rented items + styling)", range: "C$1,200 – C$4,000" },
      { item: "PA system with wireless mics (per day)", range: "C$300 – C$900" },
      { item: "Stage & riser sections (per event)", range: "C$400 – C$1,200" },
    ],
    competitorsNote:
      "Toronto's Persian rental market includes established banquet-focused decor studios, general event-rental companies serving the broader wedding industry, and Instagram-based decorators who rent part-time. Competing on reliability — confirmed delivery windows and a clean paper trail — matters more here than undercutting prices.",
    opsPainPoint:
      "Toronto operators juggle halls across the GTA — a Saturday in Richmond Hill, a Sunday in North York — using the same decor inventory. A double-booked sofreh or a misrouted uplighting kit on a wedding day is the kind of mistake that ends a vendor relationship with the hall permanently.",
    faqs: [
      {
        question: "How much does Persian event equipment rental cost in Toronto?",
        answer:
          "Persian event equipment rental in Toronto is usually quoted per event: photobooths commonly run C$500 to C$1,000, uplighting packages C$600 to C$1,800, and rented sofreh aghd setups C$1,200 to C$4,000 depending on styling. Most quotes bundle delivery, setup and teardown within the Greater Toronto Area.",
      },
      {
        question: "When should Toronto rental businesses prepare for the Nowruz rush?",
        answer:
          "Nowruz falls on March 20 or 21, but Persian families in Toronto start booking venues and vendors in January and February. Gear reserved for Nowruz parties must be checked against early wedding-season bookings, so a shared calendar that blocks conflicting reservations before you confirm is essential.",
      },
    ],
    metaDescription:
      "Persian rental business software in Toronto — manage event rentals, Persian contracts, deposits and GTA delivery runs. Free 7-day trial, no card needed.",
  },
  {
    slug: "vancouver",
    name: "Vancouver",
    persianName: "ونکوور",
    country: "Canada",
    region: "North America",
    timezone: "America/Vancouver (PT)",
    communitySize: "One of Canada's largest Iranian communities",
    heroSub:
      "Rain plans and long outdoor seasons are the reality of Persian event equipment rental in Vancouver — manage festoon lighting, tents, sofreh sets and deposits from one shared calendar.",
    marketIntro:
      "Vancouver's Iranian community is one of the largest in Canada, heavily concentrated on the North Shore and across the Lower Mainland. Weekend weddings and community picnics stretch through a long, mild season, so inventory rarely sits idle between June and September. Rental demand leans toward weatherproof, outdoor-capable gear because rain is part of almost every delivery plan.",
    eventsIntro:
      "Nowruz and Yalda anchor the community calendar, while Sizdah Bedar in April moves families into the region's parks for open-air gatherings. Persian weddings across the Lower Mainland keep decor, lighting and photobooth vendors working well into autumn.",
    eventSeasons: [
      "Nowruz (March)",
      "Sizdah Bedar park days (April)",
      "Wedding season (June–September)",
      "Yalda (December)",
      "Mehregan (October)",
    ],
    persianSearchNote:
      "Vancouver families searching «اجاره تجهیزات ونکوور» expect a quick WhatsApp reply and a clear quote; the vendors who confirm fastest usually take the date.",
    verticals: [
      {
        icon: "tent",
        name: "Tents & canopies",
        detail:
          "Outdoor Persian gatherings in the Lower Mainland plan for rain, so tents, sidewalls and patio heaters are rented in pairs.",
      },
      {
        icon: "speaker",
        name: "Ceremony & party AV",
        detail:
          "Sound packages covering both the aghd ceremony and the dance party that follows — often across two rooms, or a hall and a garden.",
      },
      {
        icon: "lightbulb",
        name: "Festoon & uplighting",
        detail:
          "Festoon lighting dominates outdoor Persian receptions, paired with warm uplighting behind the sofreh.",
      },
      {
        icon: "floral",
        name: "Sofreh & backdrop decor",
        detail:
          "Studios rent mirrors, candelabras, tapestries and greenery walls sized for hotel ballrooms and community halls alike.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Instant-print booths are popular for Yalda parties and Sizdah Bedar events as well as weddings.",
      },
      {
        icon: "cooking",
        name: "Catering & tea service",
        detail:
          "Samovars, chafing dishes and rice warmers for on-site Persian catering.",
      },
    ],
    currencyLabel: "Canadian dollars (C$)",
    pricingIntro:
      "Quotes in Vancouver usually include the rain plan — sidewalls, heaters and sometimes a second delivery visit. Expect weekend minimums during peak wedding months.",
    priceRows: [
      { item: "Festoon lighting setup", range: "C$500 – C$1,400" },
      { item: "Tent 20×40 ft with sidewalls", range: "C$1,200 – C$2,800" },
      { item: "Photobooth (per event)", range: "C$450 – C$900" },
      { item: "Uplighting package", range: "C$500 – C$1,500" },
      { item: "PA & wireless mics (per day)", range: "C$300 – C$800" },
      { item: "Sofreh rented decor set", range: "C$900 – C$3,200" },
    ],
    competitorsNote:
      "Vancouver's market mixes full-service event-rental companies, Persian decor studios working out of the North Shore, and general wedding vendors who also serve Persian clients. Clear deposit and damage terms are a genuine differentiator when halls compare suppliers.",
    opsPainPoint:
      "Delivery windows in Vancouver are dictated by the weather forecast, not just the calendar — the same tent booked for Saturday may need sidewalls added on Friday night. Operators here adjust pick lists and delivery routes late in the week without ever losing track of what is on each truck.",
    faqs: [
      {
        question: "Can رنتال handle the rain-plan changes common in Vancouver?",
        answer:
          "Yes. Inventory, pick lists and reservations can be edited up to delivery, and every change is logged, so your team knows exactly which sidewalls, heaters or covers were added to which order. Because the calendar updates in real time, the same item can never be promised to two Vancouver events at once.",
      },
      {
        question: "What should a new Persian rental business in Vancouver charge?",
        answer:
          "Most new vendors in the Lower Mainland start near the middle of the local ranges — for example C$500 to C$1,500 for an uplighting or festoon package — then adjust after a full wedding season. Tracking utilization per item shows which equipment earns its storage space and what to discount in the off-season.",
      },
    ],
    metaDescription:
      "Rental software for Vancouver's Persian event businesses — tents, festoon lighting and sofreh sets with Persian contracts and CAD quotes. 7-day free trial.",
  },
  {
    slug: "montreal",
    name: "Montreal",
    persianName: "مونترال",
    country: "Canada",
    region: "North America",
    timezone: "America/Toronto (ET)",
    communitySize: "Large, long-established Iranian community",
    heroSub:
      "From Côte-des-Neiges community halls to Laval banquets, Persian event equipment rental in Montreal deserves software that works in Persian — contracts, deposits and delivery notes included.",
    marketIntro:
      "Montreal's Iranian community is one of the oldest in North America, spread across Côte-des-Neiges, the West Island and Laval, with a strong student presence around the universities. Persian weddings here often run bilingually — the aghd in Persian, toasts in French — which shapes how contracts and signage are prepared. Long winters push the community's indoor celebrations, especially Yalda, into banquet halls and community centres.",
    eventsIntro:
      "Nowruz and Yalda are the cornerstones, with Charshanbe-soori gatherings in the week before the New Year. The wedding season is shorter than in Toronto or Vancouver, so May-to-September weekends are booked solid months ahead.",
    eventSeasons: [
      "Nowruz (March)",
      "Charshanbe-soori (March)",
      "Yalda (December)",
      "Wedding season (May–September)",
      "Mehregan (October)",
    ],
    persianSearchNote:
      "Persian families in Montreal searching «اجاره تجهیزات مونترال» often compare two or three studios before committing; a professional quote decides it.",
    verticals: [
      {
        icon: "speaker",
        name: "Bilingual ceremony AV",
        detail:
          "Systems that carry Persian music for the aghd and French or English announcements at dinner.",
      },
      {
        icon: "floral",
        name: "Sofreh aghd decor",
        detail:
          "Mirror-and-candelabra sets sized for the community halls and restaurants used across the city.",
      },
      {
        icon: "lightbulb",
        name: "Uplighting & monograms",
        detail:
          "Warm gold palettes remain the default for Persian receptions in Montreal's ballrooms.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths with Persian props appear at university Iranian-student galas as well as weddings.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Warming stations and tea service for catered receptions.",
      },
      {
        icon: "floor",
        name: "Dance floors",
        detail:
          "Interlocking floors that cope with the uneven surfaces of the city's older halls.",
      },
    ],
    currencyLabel: "Canadian dollars (C$)",
    pricingIntro:
      "Montreal quotes are commonly issued in English or French, priced in Canadian dollars with taxes added at invoicing. Off-season Yalda and Nowruz parties are usually quoted as shorter evening events.",
    priceRows: [
      { item: "Photobooth (per event)", range: "C$450 – C$900" },
      { item: "Uplighting package", range: "C$450 – C$1,300" },
      { item: "Sofreh rented decor set", range: "C$1,000 – C$3,500" },
      { item: "PA system (per day)", range: "C$280 – C$700" },
      { item: "Dance floor rental", range: "C$700 – C$2,000" },
      { item: "Chafing & tea service kit", range: "C$200 – C$600" },
    ],
    competitorsNote:
      "The competitive set includes Quebec event-rental companies, Persian decor studios serving the community's halls, and part-time decorators found through word of mouth. Being the vendor with on-time, documented deliveries is a defensible position in a community where reputation travels fast.",
    opsPainPoint:
      "Montreal operators often serve Laval, the South Shore and downtown halls in a single weekend while juggling invoices that must be presentable in English or French and understandable to Persian-speaking staff. Keeping contract versions consistent across languages and venues is a daily friction point.",
    faqs: [
      {
        question: "Are رنتال contracts usable for bilingual Montreal weddings?",
        answer:
          "رنتال generates contracts in Persian and English, and Montreal operators commonly attach the English version alongside a French clause for Quebec venues. Contract templates are reusable, so a bilingual addendum only has to be written once and can be attached to any Montreal reservation.",
      },
      {
        question: "How does Persian event rental in Montreal differ from Toronto?",
        answer:
          "The wedding season is shorter, Yalda season is proportionally larger, and halls are smaller on average — which shifts demand toward compact decor sets and mid-size sound systems. Montreal vendors price in Canadian dollars like Toronto, but should expect more requests for bilingual documentation.",
      },
    ],
    metaDescription:
      "Montreal rental management software for Iranian businesses — bilingual weddings, Yalda galas and community events with Persian contracts. Try free for 7 days.",
  },
  // ─────────────────────────── United States ───────────────────────────
  {
    slug: "los-angeles",
    name: "Los Angeles",
    persianName: "لس‌آنجلس",
    country: "United States",
    region: "North America",
    timezone: "America/Los_Angeles (PT)",
    communitySize: "Largest Iranian community outside Iran",
    heroSub:
      "Tehrangeles runs on referrals and Saturdays: Persian event equipment rental in Los Angeles needs sub-rental tracking, Persian contracts and a calendar that never double-books a ballroom.",
    marketIntro:
      "Los Angeles is home to the largest Iranian community outside Iran — the heart of Tehrangeles, centred on Persian Square in Westwood. Persian weddings here are among the most elaborate in the diaspora, with the largest events filling hotel ballrooms behind full production teams. The sheer density of Persian vendors means most rental businesses specialise deeply rather than generalise.",
    eventsIntro:
      "The event calendar is relentless: Nowruz galas, Yalda nights, Mehregan fundraisers and a wedding season that stretches from spring through autumn. Persian singers touring from Los Angeles feed constant demand for backline and production equipment.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (April–October)",
      "Mehregan (October)",
      "Concert & gala season (year-round)",
    ],
    persianSearchNote:
      "Families in Tehrangeles searching «اجاره تجهیزات لس‌آنجلس» expect portfolio-level service and formal contracts; this is a market where paperwork is part of the product.",
    verticals: [
      {
        icon: "floral",
        name: "Sofreh & full decor",
        detail:
          "Wedding decor in Los Angeles is a design service — rented inventories of mirrors, crystals and florals are styled per event.",
      },
      {
        icon: "speaker",
        name: "Concert & event AV",
        detail:
          "Line arrays, monitors and backline packages for the Persian concerts that tour through the city.",
      },
      {
        icon: "lightbulb",
        name: "Lighting production",
        detail:
          "Moving heads and custom monograms for ballrooms from Westwood to Beverly Hills.",
      },
      {
        icon: "camera",
        name: "Photobooths & 360 rigs",
        detail:
          "360-degree video booths have become a requested upgrade alongside classic instant-print booths.",
      },
      {
        icon: "floor",
        name: "LED dance floors",
        detail:
          "Custom floors specified to match each wedding's colour palette.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "High-volume warming and serving equipment for the city's established Persian caterers.",
      },
    ],
    currencyLabel: "US dollars (US$)",
    pricingIntro:
      "Quotes in Los Angeles scale with production value rather than hours, and top weddings are multi-vendor packages. Persian families here expect itemised proposals and formal contracts.",
    priceRows: [
      { item: "Sofreh aghd design & rental", range: "US$2,000 – US$8,000" },
      { item: "Photobooth or 360 booth (per event)", range: "US$600 – US$1,500" },
      { item: "Lighting package", range: "US$900 – US$3,000" },
      { item: "LED dance floor", range: "US$2,000 – US$6,000" },
      { item: "Concert backline & PA", range: "US$1,500 – US$5,000" },
      { item: "Lounge furniture set", range: "US$600 – US$1,800" },
    ],
    competitorsNote:
      "Competition ranges from high-end wedding production houses to family-run decor studios around Persian Square and individual Instagram-based decorators. In a market this dense, consistent availability over peak Saturdays is worth more than any discount.",
    opsPainPoint:
      "Tehrangeles operators warehouse in the San Fernando Valley or on the Westside and deliver across a metropolis where one Saturday can mean Palm Springs at noon and Santa Monica at six. Sub-rentals between vendors are constant, so tracking whose inventory is on which truck is the core operational discipline.",
    faqs: [
      {
        question: "Why is Persian wedding decor more expensive in Los Angeles?",
        answer:
          "Los Angeles Persian weddings are production-level events: sofreh aghd design and rentals commonly reach US$2,000 to US$8,000, and lighting packages US$900 to US$3,000. The price reflects styling labour, premium inventory and delivery across a sprawling metro area — not just the rented items themselves.",
      },
      {
        question: "How does رنتال help LA vendors manage sub-rentals?",
        answer:
          "Every item can be tagged as owned or sub-rented, and sub-rental orders appear on the same calendar as your own inventory, so conflicts surface before you confirm. Los Angeles operators use this to coordinate multi-vendor weddings without losing track of which supplier's gear goes to which hall.",
      },
    ],
    metaDescription:
      "Rental software for Tehrangeles — Persian event rental software for Los Angeles: decor, concert AV and photobooths with Persian contracts. Free 7-day trial.",
  },
  {
    slug: "new-york",
    name: "New York",
    persianName: "نیویورک",
    country: "United States",
    region: "North America",
    timezone: "America/New_York (ET)",
    communitySize: "Large Iranian community",
    heroSub:
      "Elevator slots, rooftop receptions, Jersey banquet halls — Persian event equipment rental in New York lives on logistics, and your software should turn them into run sheets, not chaos.",
    marketIntro:
      "New York's Iranian community spans the city and its New Jersey suburbs, tied together by Persian restaurants, cultural organisations and a busy wedding circuit. Events in Manhattan come with service elevators and tight load-in windows, while banquet halls in New Jersey give vendors more room and time. Rental businesses that operate smoothly across both worlds keep the community's business.",
    eventsIntro:
      "Nowruz and Yalda bookend the year, and the community's density keeps concerts, comedy nights and galas on the calendar in every season. The wedding season concentrates from late spring to early autumn.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (May–September)",
      "Mehregan (October)",
      "Community galas (year-round)",
    ],
    persianSearchNote:
      "When New York families search «اجاره تجهیزات نیویورک», they expect a fast answer that already accounts for their building's elevator restrictions.",
    verticals: [
      {
        icon: "speaker",
        name: "Compact AV systems",
        detail:
          "Apartment- and rooftop-friendly sound setups that fit in elevators and sedans.",
      },
      {
        icon: "floral",
        name: "Modular sofreh decor",
        detail:
          "Sofreh sets that can be assembled in small venues or grand ballrooms alike.",
      },
      {
        icon: "lightbulb",
        name: "Lighting",
        detail:
          "Monogram projections and pin spotting designed around venue restrictions and city curfews.",
      },
      {
        icon: "camera",
        name: "Slim photobooths",
        detail:
          "Booths with a small footprint, made for tight city venues.",
      },
      {
        icon: "sofa",
        name: "Lounge furniture",
        detail:
          "Lounge groupings for cocktail hours and rooftop receptions.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Equipment sized for kitchens without loading docks.",
      },
    ],
    currencyLabel: "US dollars (US$)",
    pricingIntro:
      "New York quotes reflect logistics as much as equipment — late-night labour and parking can cost more than the rental itself. Vendors who itemise these clearly win repeat clients.",
    priceRows: [
      { item: "Photobooth (per event)", range: "US$500 – US$1,200" },
      { item: "Sofreh rented set & styling", range: "US$1,800 – US$6,000" },
      { item: "Uplighting package", range: "US$600 – US$1,800" },
      { item: "Compact PA & mics (per day)", range: "US$350 – US$900" },
      { item: "Lounge furniture set", range: "US$500 – US$1,500" },
      { item: "Dance floor", range: "US$1,200 – US$3,500" },
    ],
    competitorsNote:
      "The market includes Manhattan event-production firms, New Jersey banquet-oriented rental companies, and Persian decorators serving both. Reliability across boroughs and suburbs — on time, documented, no surprises — is the currency of reputation.",
    opsPainPoint:
      "A single Manhattan Saturday can involve three elevators, two parking garages and a venue that only allows load-in after six. New York operators live and die by run sheets, so reservations need to carry exact timings, contacts and access notes — not just dates.",
    faqs: [
      {
        question: "Is Persian event rental in Manhattan pricier than the New Jersey halls?",
        answer:
          "Often, yes — not because of the equipment but the logistics. Manhattan deliveries include parking, service lifts and late-night labour, which is why per-event quotes in the city typically run higher than equivalent New Jersey banquet-hall work with the same inventory.",
      },
      {
        question: "Can رنتال store elevator slots and venue contacts?",
        answer:
          "Yes. Every reservation carries delivery notes, venue contacts and access instructions, visible to your whole team on desktop and mobile. That is how New York operators keep Saturday run sheets accurate when three events overlap.",
      },
    ],
    metaDescription:
      "New York rental software for Persian event businesses — run sheets, contracts and deposits for Persian weddings across the city. Free 7-day trial, no card.",
  },
  {
    slug: "san-francisco",
    name: "San Francisco",
    persianName: "سان‌فرانسیسکو",
    country: "United States",
    region: "North America",
    timezone: "America/Los_Angeles (PT)",
    communitySize: "Large Iranian community",
    heroSub:
      "Nowruz galas, vineyard ceremonies, university cultural nights — Persian event equipment rental in San Francisco and the Bay Area needs purchase-order-ready quotes and one honest calendar.",
    marketIntro:
      "The San Francisco Bay Area holds one of the most educated Iranian communities in the diaspora, concentrated around tech employers and the region's universities. Persian community events — from Nowruz galas to Yalda nights — are frequently organised by student associations and cultural non-profits, which means purchase orders and invoice-ready paperwork. Rental demand skews toward elegant, modern setups rather than maximal decor.",
    eventsIntro:
      "Nowruz, Mehregan and Yalda events fill the calendar, often hosted by student groups with tight approval processes. The wedding season follows the region's dry summers, with outdoor ceremonies common from June through September.",
    eventSeasons: [
      "Nowruz (March)",
      "Mehregan (October)",
      "Yalda (December)",
      "Wedding & outdoor season (June–September)",
      "University cultural events (autumn & spring)",
    ],
    persianSearchNote:
      "Bay Area families searching «اجاره تجهیزات سان‌فرانسیسکو» often plan around university calendars and venue approvals; patience and clean paperwork win the booking.",
    verticals: [
      {
        icon: "speaker",
        name: "AV & projection",
        detail:
          "Presentation-grade AV for cultural events, keynote-style galas and film screenings.",
      },
      {
        icon: "floral",
        name: "Minimal sofreh design",
        detail:
          "Clean, modern sofreh sets that match Bay Area aesthetic preferences.",
      },
      {
        icon: "tent",
        name: "Outdoor ceremony setups",
        detail:
          "Canopies for vineyard and garden ceremonies in Napa, Sonoma and down the peninsula.",
      },
      {
        icon: "lightbulb",
        name: "Lighting",
        detail:
          "String-light and uplighting packages for outdoor and industrial venues.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths popular at university galas, where instant prints are shared on the spot.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Warming and tea equipment for Persian caterers serving tech-campus events.",
      },
    ],
    currencyLabel: "US dollars (US$)",
    pricingIntro:
      "Expect formal invoicing requirements from non-profits and student groups — purchase orders, W-9 forms and net-30 terms are common. Build those payment cycles into your pricing.",
    priceRows: [
      { item: "Photobooth (per event)", range: "US$500 – US$1,100" },
      { item: "Sofreh set & styling", range: "US$1,800 – US$5,500" },
      { item: "Uplighting & string lights", range: "US$500 – US$1,600" },
      { item: "Ceremony canopy & setup", range: "US$600 – US$1,800" },
      { item: "AV package with projection", range: "US$400 – US$1,200" },
      { item: "Dance floor", range: "US$1,200 – US$3,200" },
    ],
    competitorsNote:
      "The competitive set includes Bay Area event-rental companies focused on tech-industry parties, boutique wedding designers, and Persian decor studios serving the community. Being the vendor that handles institutional paperwork smoothly is a genuine edge here.",
    opsPainPoint:
      "Bay Area vendors serve San Francisco, the South Bay and wine country within the same week, often for clients who need formal invoices rather than cash quotes. Managing purchase orders, deposit schedules and inventory across three sub-markets without dropping anything is the real operational challenge.",
    faqs: [
      {
        question: "Can رنتال handle purchase orders from Bay Area organisations?",
        answer:
          "Yes. رنتال supports deposit tracking, payment schedules and formal invoicing, which covers the purchase-order workflows that Bay Area universities and non-profits require. You can attach reference numbers to each reservation and export clean records for your accountant.",
      },
      {
        question: "What is the busy season for Persian rentals in the Bay Area?",
        answer:
          "Outdoor wedding season runs roughly June through September, while Nowruz in March and Yalda in December drive the community-event peaks. Mehregan in October and university cultural events in spring fill the gaps between the main seasons.",
      },
    ],
    metaDescription:
      "Bay Area rental software for Persian events — Nowruz galas, vineyard ceremonies and cultural nights with PO-ready quotes in Persian. Free 7-day trial.",
  },
  // ─────────────────────────── United Kingdom ───────────────────────────
  {
    slug: "london",
    name: "London",
    persianName: "لندن",
    country: "United Kingdom",
    region: "Europe",
    timezone: "Europe/London (GMT/BST)",
    communitySize: "Large Iranian community",
    heroSub:
      "Persian event equipment rental in London means hotel load-ins, planner deadlines and sofreh styling at scale — software that keeps quotes, contracts and deposits in order.",
    marketIntro:
      "London hosts one of Europe's longest-standing Iranian communities, historically rooted in the northwest of the city, with Persian businesses now operating across the capital. Persian weddings in London are grand affairs, often in hotels or dedicated banqueting suites, with guests frequently flying in from mainland Europe. Between the wedding season, Nowruz and an academic diaspora that fills cultural evenings, the rental market runs year-round.",
    eventsIntro:
      "Nowruz celebrations in London range from family dinners to large community events, while Charshanbe-soori and Yalda fill December and March with parties. Persian concerts touring Europe reliably add London dates, pulling in sound and staging suppliers.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (May–September)",
      "Mehregan (October)",
      "Persian concert tours (year-round)",
    ],
    persianSearchNote:
      "London families searching «اجاره تجهیزات لندن» book months ahead of Nowruz weddings; availability on the requested Saturday is the deciding factor.",
    verticals: [
      {
        icon: "floral",
        name: "Sofreh aghd & styling",
        detail:
          "Elaborate ceremonial spreads with mirrors, candles and calligraphy remain the visual core of London Persian weddings.",
      },
      {
        icon: "speaker",
        name: "Wedding AV",
        detail:
          "Systems for the aghd ceremony, speeches and a DJ-driven dance floor — all in the same evening.",
      },
      {
        icon: "lightbulb",
        name: "Lighting design",
        detail:
          "Intelligent lighting and monogram projections are frequently specified by London wedding planners in advance.",
      },
      {
        icon: "sofa",
        name: "Lounge furniture",
        detail:
          "Velvet lounge sets for cocktail hours have become standard at hotel-based receptions.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths with roaming attendants for multi-room celebrations.",
      },
      {
        icon: "stage",
        name: "Staging & dance floors",
        detail:
          "Raised floors and stages for bands at larger banqueting events.",
      },
    ],
    currencyLabel: "pounds sterling (£)",
    pricingIntro:
      "London suppliers quote in pounds with VAT on top, and hotel load-ins often involve strict time windows and service lifts. Confirm what the venue's rigging and power rules allow before quoting lighting.",
    priceRows: [
      { item: "Sofreh aghd styling & rented items", range: "£1,500 – £5,000" },
      { item: "Full wedding lighting package", range: "£800 – £2,500" },
      { item: "Photobooth (per event)", range: "£400 – £900" },
      { item: "PA & DJ support (per day)", range: "£350 – £1,000" },
      { item: "Lounge furniture set", range: "£500 – £1,500" },
      { item: "Dance floor & stage", range: "£900 – £3,000" },
    ],
    competitorsNote:
      "London's Persian rental market sits inside one of the world's largest wedding industries, so competition comes from established event-production companies, boutique decor studios, and planners with in-house inventory. Precise schedules and paperwork that satisfies hotel logistics teams is what keeps vendors on planners' shortlists.",
    opsPainPoint:
      "Central London deliveries mean parking permits, service lifts and thirty-minute load-in slots — and one weekend can pair a hotel Saturday with a suburban community hall Sunday. Operators need tight run sheets and a calendar that reflects real transport time, not just event time.",
    faqs: [
      {
        question: "What does Persian wedding decor rental cost in London?",
        answer:
          "Renting a sofreh aghd setup with styling typically runs £1,500 to £5,000 in London, while full lighting packages range from £800 to £2,500 depending on fixtures and rigging. Most suppliers quote exclusive of VAT and include load-in within a stated time window.",
      },
      {
        question: "Does رنتال price in pounds and handle London logistics?",
        answer:
          "رنتال supports multi-currency pricing, so London businesses can quote in pounds while keeping supplier costs in another currency. Reservations include delivery windows and notes, which is how experienced operators track service-lift slots and parking restrictions for each venue.",
      },
    ],
    metaDescription:
      "Persian rental business software in London — sofreh styling, AV and lounge inventory with quotes, contracts and deposits. 7-day free trial, no card needed.",
  },
  // ─────────────────────────── Europe ───────────────────────────
  {
    slug: "berlin",
    name: "Berlin",
    persianName: "برلین",
    country: "Germany",
    region: "Europe",
    timezone: "Europe/Berlin (CET/CEST)",
    communitySize: "Large, growing Iranian community",
    heroSub:
      "Concert AV, club lighting, sofreh decor — Persian event equipment rental in Berlin serves an international crowd and needs quotes, contracts and logistics that pass any venue's review.",
    marketIntro:
      "Berlin has become one of Europe's most dynamic Iranian diaspora hubs, drawing artists, students and founders into a genuinely multicultural event economy. Persian events in Berlin range from intimate Nowruz dinners to large concerts and club-style celebrations, split between German-language venues and the community's own spaces. Rental businesses here serve an internationally mixed clientele, not only Persians.",
    eventsIntro:
      "Nowruz gatherings, Yalda parties and Persian concerts fill the calendar, and Berlin's venue density keeps year-round demand surprisingly stable. Weddings often blend Persian and European traditions across a single weekend.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (May–September)",
      "Mehregan (October)",
      "Concerts & club events (year-round)",
    ],
    persianSearchNote:
      "Berlin families searching «اجاره تجهیزات برلین» mix Persian and German expectations; the vendor who handles both documentation styles keeps the booking.",
    verticals: [
      {
        icon: "speaker",
        name: "Concert & club AV",
        detail:
          "Compact PA setups for Berlin's mid-size venues hosting Persian concerts.",
      },
      {
        icon: "lightbulb",
        name: "Event lighting",
        detail:
          "Uplighting and pin spotting for the city's industrial-chic venues.",
      },
      {
        icon: "floral",
        name: "Sofreh aghd decor",
        detail:
          "Softened traditional sofrehs that complement Berlin's raw-venue aesthetic.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths popular across mixed Persian-German weddings.",
      },
      {
        icon: "sofa",
        name: "Lounge furniture",
        detail:
          "Modular lounge sets for club-venue after-parties.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Warming equipment for caterers merging Persian and European menus.",
      },
    ],
    currencyLabel: "euros (€)",
    pricingIntro:
      "German clients expect formal quotes with clearly separated VAT, and many venues require compliance certificates for electrical equipment. Build administration time into your Berlin quotes.",
    priceRows: [
      { item: "Photobooth (per event)", range: "€400 – €900" },
      { item: "Uplighting package", range: "€450 – €1,400" },
      { item: "Sofreh rented set & styling", range: "€1,200 – €4,000" },
      { item: "PA system (per day)", range: "€300 – €900" },
      { item: "Lounge furniture set", range: "€450 – €1,300" },
      { item: "Dance floor", range: "€900 – €2,500" },
    ],
    competitorsNote:
      "Competition includes Berlin's established event-technology companies, Persian decor studios, and DJs who own their own gear. Given Germany's paperwork culture, being the supplier whose contracts and compliance documents are always in order wins institutional venues.",
    opsPainPoint:
      "Berlin operators face formal quotation workflows, VAT handling across borders and compliance documentation per venue — all while serving clients in three languages. The businesses that scale are the ones that standardise contracts and quotes once, then reuse them everywhere.",
    faqs: [
      {
        question: "Can رنتال produce formal quotes for German venues?",
        answer:
          "Yes. رنتال generates structured, itemised quotes and contracts in English and Persian, which Berlin operators combine with German-language venue terms. Quotes, deposits and balances are tracked per reservation, so the paper trail for each venue stays complete.",
      },
      {
        question: "What does Persian event equipment rental cost in Berlin?",
        answer:
          "Typical ranges: photobooths €400 to €900 per event, uplighting €450 to €1,400, and sofreh aghd sets with styling €1,200 to €4,000. VAT is usually quoted separately on top of these figures.",
      },
    ],
    metaDescription:
      "Berlin rental management software for Persian event businesses — concert AV, club lighting and sofreh decor with formal quotes. Free 7-day trial, no card.",
  },
  {
    slug: "hamburg",
    name: "Hamburg",
    persianName: "هامبورگ",
    country: "Germany",
    region: "Europe",
    timezone: "Europe/Berlin (CET/CEST)",
    communitySize: "One of Germany's oldest Iranian communities",
    heroSub:
      "Family weddings, repeat clients, north-German halls — Persian event equipment rental in Hamburg is built on relationships that reward vendors with impeccable records.",
    marketIntro:
      "Hamburg has one of Germany's oldest Iranian communities, rooted in the trading relationship between the port city and Iran that goes back generations. Persian businesses here are family-run and relationship-driven, from importers to restaurants and event services. The community's events feel more tightly knit than Berlin's — repeat clients and long-standing venue relationships dominate.",
    eventsIntro:
      "Nowruz and Yalda fill the community calendar alongside a classic north-German wedding season from May to September. Persian families in Hamburg often host single-day weddings that are large, traditional and catered in-house.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (May–September)",
      "Mehregan (October)",
      "Family & community celebrations (year-round)",
    ],
    persianSearchNote:
      "In Hamburg, word of mouth replaces search — «اجاره تجهیزات هامبورگ» may start the query, but one family's recommendation closes it.",
    verticals: [
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "High-volume warming, chafing and tea service for family-run catering at large single-day weddings.",
      },
      {
        icon: "floral",
        name: "Sofreh aghd decor",
        detail:
          "Traditional mirror-and-candelabra sofrehs, often the emotional centre of Hamburg weddings.",
      },
      {
        icon: "speaker",
        name: "Wedding AV",
        detail:
          "Sound for the aghd ceremony and the dance floor that follows it.",
      },
      {
        icon: "lightbulb",
        name: "Uplighting",
        detail:
          "Warm uplighting for ballrooms and community halls.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Classic instant-print booths remain the standard request.",
      },
      {
        icon: "sofa",
        name: "Reception furniture",
        detail:
          "Seating sets for long, dinner-focused celebrations.",
      },
    ],
    currencyLabel: "euros (€)",
    pricingIntro:
      "Hamburg's Persian market values long-term relationships, and many vendors hold prices steady for repeat families. Formal quotes with a VAT breakdown remain the norm.",
    priceRows: [
      { item: "Chafing & warming package", range: "€250 – €700" },
      { item: "Sofreh rented set", range: "€1,000 – €3,500" },
      { item: "PA & wireless mics (per day)", range: "€280 – €700" },
      { item: "Uplighting package", range: "€400 – €1,200" },
      { item: "Photobooth (per event)", range: "€400 – €850" },
      { item: "Reception furniture set", range: "€400 – €1,200" },
    ],
    competitorsNote:
      "The competitive set includes north-German party-rental companies, community-connected Persian decorators, and caterers who own their equipment. Word of mouth travels quickly in a close community, which rewards consistent, documented service.",
    opsPainPoint:
      "Hamburg vendors often serve the same families repeatedly — a wedding this year, a graduation next year — so losing track of a client's history or a deposit is felt personally. Repeat business depends on records that are as reliable as the relationships.",
    faqs: [
      {
        question: "Is Persian event rental in Hamburg cheaper than Berlin?",
        answer:
          "Somewhat, on average — Hamburg's Persian weddings are frequently single-day, family-catered events, so sofreh sets around €1,000 to €3,500 and photobooths around €400 to €850 are typical. Berlin's club-style and concert demand pushes AV pricing higher than Hamburg's.",
      },
      {
        question: "How does رنتال support repeat clients in a close community?",
        answer:
          "Every client keeps a complete history — reservations, contracts, deposits and notes — so when a family returns for the next celebration you quote from their real record. In a relationship-driven market like Hamburg's, that continuity is what turns one wedding into a decade of family events.",
      },
    ],
    metaDescription:
      "Hamburg rental management software for Iranian family businesses — sofreh sets, catering gear and wedding AV with Persian contracts. 7-day free trial.",
  },
  {
    slug: "amsterdam",
    name: "Amsterdam",
    persianName: "آمستردام",
    country: "Netherlands",
    region: "Europe",
    timezone: "Europe/Amsterdam (CET/CEST)",
    communitySize: "Growing Iranian community",
    heroSub:
      "Canal-house staircases and half-hour delivery windows — Persian event equipment rental in Amsterdam succeeds on precision, with contracts, deposits and run sheets in one place.",
    marketIntro:
      "Amsterdam's Iranian community is growing quickly, powered by the city's international workforce and its universities. Venues are compact and the logistics are famous — canal-house doors, narrow staircases and delivery windows that must be planned to the minute. Persian events here are stylish and modern, favouring minimalist decor and excellent lighting over sheer scale.",
    eventsIntro:
      "Nowruz dinners, Yalda parties and Mehregan events fill the community calendar, with the wedding season running through the warmer months. Persian concerts touring the Netherlands add occasional large-format demand.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Mehregan (October)",
      "Wedding season (May–September)",
      "Touring Persian concerts (occasional)",
    ],
    persianSearchNote:
      "Families searching «اجاره تجهیزات آمستردام» expect the vendor to already know their venue's staircase and time-slot constraints.",
    verticals: [
      {
        icon: "lightbulb",
        name: "Lighting design",
        detail:
          "Lighting does the heavy lifting in plain, industrial Amsterdam venues.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Compact booths that fit the city's narrow venues.",
      },
      {
        icon: "floral",
        name: "Modern sofreh sets",
        detail:
          "Minimalist sofrehs suited to contemporary Dutch venues.",
      },
      {
        icon: "speaker",
        name: "Compact AV",
        detail:
          "Systems sized for canal-side venues and roof terraces.",
      },
      {
        icon: "sofa",
        name: "Lounge furniture",
        detail:
          "Modular sets configured for small, multi-level spaces.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Compact warming and tea equipment for in-house catering.",
      },
    ],
    currencyLabel: "euros (€)",
    pricingIntro:
      "Dutch clients expect clear, itemised quotes including VAT, and Amsterdam delivery windows are often the hardest constraint in the whole job. Charge for the logistics, not just the gear.",
    priceRows: [
      { item: "Uplighting package", range: "€400 – €1,200" },
      { item: "Photobooth (per event)", range: "€400 – €800" },
      { item: "Sofreh rented set", range: "€900 – €3,000" },
      { item: "Compact PA & mics (per day)", range: "€250 – €650" },
      { item: "Lounge set", range: "€400 – €1,100" },
      { item: "Ceremony backdrop & lighting", range: "€500 – €1,500" },
    ],
    competitorsNote:
      "Competition includes Dutch event-rental firms, boutique styling studios and Persian decorators serving the community. In a city where logistics can sink an event, suppliers who communicate precisely and arrive on schedule keep their reputation.",
    opsPainPoint:
      "Amsterdam deliveries are measured in staircases and time slots — a job that looks simple on the calendar can take twice as long on the street. Operators need delivery notes as detailed as their inventory lists, and scheduling buffers that reflect reality.",
    faqs: [
      {
        question: "How do Amsterdam's logistics affect Persian event rental pricing?",
        answer:
          "Considerably — canal-side venues with narrow access mean manual carries and longer setup windows, so many Amsterdam suppliers add a logistics line-item rather than raising the equipment rate. A photobooth at €400 to €800 per event might carry an additional delivery charge for hard-to-access venues.",
      },
      {
        question: "Can رنتال capture delivery windows and access notes per venue?",
        answer:
          "Yes. Every reservation stores delivery and access notes — staircases, time slots, contacts — visible to your whole team on any device. Amsterdam operators use these fields to plan realistic routes instead of optimistic ones.",
      },
    ],
    metaDescription:
      "Amsterdam rental management software for Persian event businesses — compact lighting packages and photobooths with canal-city logistics. Free 7-day trial.",
  },
  {
    slug: "stockholm",
    name: "Stockholm",
    persianName: "استکهلم",
    country: "Sweden",
    region: "Europe",
    timezone: "Europe/Stockholm (CET/CEST)",
    communitySize: "Growing Iranian community",
    heroSub:
      "Midsummer weddings and winter Yalda dinners — Persian event equipment rental in Stockholm concentrates a year of demand into seasons your calendar has to survive.",
    marketIntro:
      "Stockholm's Iranian community has grown steadily over decades, and its events calendar balances community traditions with the city's design-led culture. Venues range from cultural-centre halls to archipelago-adjacent hotels, and the short summer pulls celebrations outdoors under near-endless daylight. Persian rental businesses in Stockholm compete on aesthetics and punctuality more than price.",
    eventsIntro:
      "Nowruz in March and Yalda in December are the community's anchors, with a wedding season concentrated into the short, bright summer. Mehregan gatherings and student events round out the autumn calendar.",
    eventSeasons: [
      "Nowruz (March)",
      "Midsummer & wedding season (June–August)",
      "Yalda (December)",
      "Mehregan (October)",
    ],
    persianSearchNote:
      "Stockholm families searching «اجاره تجهیزات استکهلم» plan around the summer rush; a vendor with a clear calendar wins the short season.",
    verticals: [
      {
        icon: "lightbulb",
        name: "Lighting",
        detail:
          "Uplighting and candles for venues that go dark by mid-afternoon in winter and stay light all night in summer.",
      },
      {
        icon: "floral",
        name: "Sofreh decor",
        detail:
          "Elegant, restrained sofreh sets aligned with Scandinavian taste.",
      },
      {
        icon: "tent",
        name: "Outdoor setups",
        detail:
          "Canopies for garden ceremonies during the brief but intense summer season.",
      },
      {
        icon: "speaker",
        name: "AV systems",
        detail:
          "Sound for ceremonies and dancing, sized to smaller, design-focused venues.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Popular at community Yalda and Nowruz gatherings.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Warming and tea equipment for Persian catering through the cold months.",
      },
    ],
    currencyLabel: "euros (€) — many Stockholm vendors also quote in Swedish krona",
    pricingIntro:
      "Quotes are commonly issued in Swedish krona or euros depending on the client, and summer Saturdays book far in advance. Off-season indoor events provide steadier, smaller bookings through winter.",
    priceRows: [
      { item: "Photobooth (per event)", range: "€400 – €850" },
      { item: "Uplighting package", range: "€400 – €1,200" },
      { item: "Sofreh rented set", range: "€1,000 – €3,500" },
      { item: "Ceremony canopy & setup", range: "€550 – €1,600" },
      { item: "PA & microphones (per day)", range: "€280 – €700" },
      { item: "Lounge furniture set", range: "€400 – €1,200" },
    ],
    competitorsNote:
      "The competitive set includes Swedish event-rental companies, boutique wedding stylists and the community's own decor providers. Given high local labour costs, a clear scope in quotes — what setup and teardown include — prevents margin erosion.",
    opsPainPoint:
      "Stockholm's compressed summer concentrates months of revenue into a few weekends, and winter community events fill the gaps with smaller jobs. Operators need pricing and inventory strategies that shift between high-season weddings and off-season cultural events without over-committing gear.",
    faqs: [
      {
        question: "Does رنتال support quoting in Swedish krona and euros?",
        answer:
          "Yes. رنتال handles multi-currency pricing, so Stockholm operators can quote in Swedish krona for local clients and euros for cross-border events while keeping a single system of record. Deposits and balances are tracked in the currency of the reservation.",
      },
      {
        question: "When is Persian wedding season in Stockholm?",
        answer:
          "Concentrated between June and August, when Swedish weather and the midsummer light make outdoor ceremonies possible. Nowruz in March and Yalda in December carry the community calendar outside the wedding window, so most Stockholm vendors plan inventory around three distinct peaks.",
      },
    ],
    metaDescription:
      "Stockholm rental management software for Persian event businesses — midsummer weddings and Yalda dinners with multi-currency quotes. Free 7-day trial.",
  },
  {
    slug: "paris",
    name: "Paris",
    persianName: "پاریس",
    country: "France",
    region: "Europe",
    timezone: "Europe/Paris (CET/CEST)",
    communitySize: "Long-established Iranian community",
    heroSub:
      "Salon receptions and seated galas — Persian event equipment rental in Paris demands refined inventory, devis-ready paperwork and logistics worthy of the venues.",
    marketIntro:
      "Paris is home to one of the oldest Iranian communities in Europe, shaped by waves of arrival going back decades and a cultural scene that bridges Persian art, cinema and food. Persian events in Paris carry a certain formality — elegant venues, seated dinners and style-conscious families. Rental demand leans toward refined decor, quality table settings and lighting rather than large-scale production.",
    eventsIntro:
      "Nowruz galas, Yalda dinners and Mehregan soirées structure the year, alongside a wedding season from late spring to early autumn. Persian concerts touring France regularly include Paris dates.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (May–September)",
      "Mehregan (October)",
      "Concerts & cultural evenings (year-round)",
    ],
    persianSearchNote:
      "Paris families searching «اجاره تجهیزات پاریس» expect elegance from the first message to the final receipt.",
    verticals: [
      {
        icon: "floral",
        name: "Sofreh & table decor",
        detail:
          "Refined sofrehs and tablescapes, in a market where the aesthetic bar is set by Paris itself.",
      },
      {
        icon: "lightbulb",
        name: "Ambient lighting",
        detail:
          "Warm, discreet lighting for salons, hotels and restaurant privés.",
      },
      {
        icon: "cooking",
        name: "Reception equipment",
        detail:
          "Chafing, warming and tea service for seated Persian dinners.",
      },
      {
        icon: "speaker",
        name: "Ceremony AV",
        detail:
          "Discreet sound for ceremonies and speeches in acoustically sensitive venues.",
      },
      {
        icon: "camera",
        name: "Styled photobooths",
        detail:
          "Booths designed to match the event's design language.",
      },
      {
        icon: "sofa",
        name: "Lounge furniture",
        detail:
          "Elegant seating for cocktail hours.",
      },
    ],
    currencyLabel: "euros (€)",
    pricingIntro:
      "French clients expect detailed, written devis (quotes) with clear VAT treatment, and delivery into central Paris requires the same logistical care as any major capital. Elegance in the paperwork should match elegance at the event.",
    priceRows: [
      { item: "Sofreh & table styling (rented items)", range: "€1,200 – €4,000" },
      { item: "Uplighting & candlescapes", range: "€450 – €1,400" },
      { item: "Styled photobooth (per event)", range: "€400 – €900" },
      { item: "Chafing & tea service", range: "€250 – €700" },
      { item: "Ceremony sound (per day)", range: "€280 – €750" },
      { item: "Lounge set", range: "€450 – €1,300" },
    ],
    competitorsNote:
      "Competition comes from Parisian event-rental maisons, wedding planners with preferred suppliers, and Persian decorators serving the community. In a market of connoisseurs, the condition of your inventory — spotless, well-maintained — is as visible as its style.",
    opsPainPoint:
      "Parisian operators deliver into buildings with freight elevators booked by the half-hour, for clients who expect a devis before any deposit. Squeezing creativity into administrative formality — quotes, contracts, deposit records — is the daily balancing act.",
    faqs: [
      {
        question: "Can رنتال generate the formal quotes French clients expect?",
        answer:
          "Yes. رنتال produces itemised quotes and contracts that Paris operators use as the basis for their devis, with deposit schedules and balances tracked per reservation. English and Persian templates cover most venue requirements, and Persian-speaking staff work in the same system.",
      },
      {
        question: "What does Persian event equipment rental cost in Paris?",
        answer:
          "Refined sofreh and table styling with rented items typically runs €1,200 to €4,000, uplighting €450 to €1,400, and styled photobooths €400 to €900 per event. Central-Paris delivery and building access are usually quoted separately.",
      },
    ],
    metaDescription:
      "Paris rental management software for Persian event businesses — refined sofreh styling and lighting with devis-ready quotes. Free 7-day trial, no card.",
  },
  // ─────────────────────────── Middle East ───────────────────────────
  {
    slug: "dubai",
    name: "Dubai",
    persianName: "دبی",
    country: "United Arab Emirates",
    region: "Middle East",
    timezone: "Asia/Dubai (GST)",
    communitySize: "Large Iranian business community",
    heroSub:
      "Five-star ballrooms and destination weddings — Persian event equipment rental in Dubai means hotel-grade documentation, permits and multi-currency deposits, all in one system.",
    marketIntro:
      "Dubai hosts one of the largest Iranian business communities abroad, with trading roots going back generations and a constant flow of families and entrepreneurs. The event economy is luxury-grade: Persian weddings in Dubai often take place in five-star ballrooms with full production, and destination weddings bring families in from multiple countries. The heat defines the season — outdoor events dominate from October to April.",
    eventsIntro:
      "The wedding season runs from autumn through spring, avoiding the summer heat, with Nowruz and Yalda as the community's fixed points. Sharjah and Abu Dhabi are natural extensions of the Dubai market.",
    eventSeasons: [
      "Wedding season (October–April)",
      "Nowruz (March)",
      "Yalda (December)",
      "Mehregan (October)",
      "Destination weddings (year-round)",
    ],
    persianSearchNote:
      "Dubai families searching «اجاره تجهیزات دبی» expect hotel-grade professionalism and a quote that survives procurement review.",
    verticals: [
      {
        icon: "floral",
        name: "Luxury sofreh & decor",
        detail:
          "Large-scale, floral-heavy sofrehs and stage designs suited to hotel ballrooms.",
      },
      {
        icon: "lightbulb",
        name: "Production lighting",
        detail:
          "Full lighting production for weddings designed to fill five-star ballroom spaces.",
      },
      {
        icon: "speaker",
        name: "Wedding AV",
        detail:
          "Line-array-grade sound for ceremonies and international DJ sets.",
      },
      {
        icon: "floor",
        name: "Staging & LED floors",
        detail:
          "Elevated stages and LED elements for grand-entrance moments.",
      },
      {
        icon: "camera",
        name: "Premium photobooths",
        detail:
          "Booths with branded print designs for destination weddings.",
      },
      {
        icon: "cooking",
        name: "Banqueting equipment",
        detail:
          "High-volume warming and serving equipment for banquets at scale.",
      },
    ],
    currencyLabel: "UAE dirhams (AED)",
    pricingIntro:
      "Dubai quotes are commonly issued in dirhams, with hotel vendor-list requirements, municipality permits and freight logistics shaping the final number. Destination weddings are quoted per project, not per item.",
    priceRows: [
      { item: "Luxury sofreh & stage design", range: "AED 8,000 – AED 30,000" },
      { item: "Wedding lighting production", range: "AED 3,000 – AED 12,000" },
      { item: "LED dance floor", range: "AED 7,000 – AED 20,000" },
      { item: "Premium photobooth (per event)", range: "AED 1,500 – AED 4,000" },
      { item: "Staging & rigging package", range: "AED 4,000 – AED 15,000" },
      { item: "Banqueting equipment package", range: "AED 1,500 – AED 5,000" },
    ],
    competitorsNote:
      "Competition comes from Dubai's large event-production houses, hotel in-house AV suppliers, and Iranian decor studios serving the community. Being on multiple hotels' approved-vendor lists, with paperwork that passes procurement review, is the real barrier to entry.",
    opsPainPoint:
      "Dubai events involve hotel approvals, permit paperwork and cross-border freight — often with the same inventory committed to a marina hotel on Friday and a Sharjah hall on Saturday. Documentation discipline is not optional here; it is the entry ticket to every five-star venue.",
    faqs: [
      {
        question: "How much does it cost to equip a Persian wedding in Dubai?",
        answer:
          "Rented luxury sofreh and stage designs commonly range from AED 8,000 to AED 30,000, wedding lighting production AED 3,000 to AED 12,000, and LED dance floors AED 7,000 to AED 20,000. Hotel requirements and permits are typically additional line items on the project quote.",
      },
      {
        question: "Can رنتال track hotel requirements and permits for Dubai venues?",
        answer:
          "Yes. Every reservation carries its own delivery notes, document checklists and venue requirements, which Dubai operators use to manage hotel vendor rules and permit records per event. Multi-day destination weddings are handled as single contracts spanning all setup, event and teardown dates.",
      },
    ],
    metaDescription:
      "Dubai rental management software for Persian event businesses — luxury sofreh designs and ballroom production with AED quotes. Free 7-day trial, no card.",
  },
  {
    slug: "istanbul",
    name: "Istanbul",
    persianName: "استانبول",
    country: "Türkiye",
    region: "Middle East",
    timezone: "Europe/Istanbul (TRT)",
    communitySize: "Large, fast-growing Iranian business community",
    heroSub:
      "Bilingual weddings and cross-border families — Persian event equipment rental in Istanbul runs on cultural fluency, stable-currency pricing and one shared calendar.",
    marketIntro:
      "Istanbul has become a hub for Iranian entrepreneurs and families relocating their businesses, and the Persian event economy has grown alongside them. Weddings often draw guests from both Iran and Europe, which pushes vendors toward bilingual, multi-currency operations. The city's own event industry is enormous, so Persian rental businesses carve out their niche through cultural fluency — sofrehs, Persian music and bilingual hosts.",
    eventsIntro:
      "Nowruz and Yalda have become visible on Istanbul's community calendar, and the wedding season stretches across the Turkish summer. Persian concerts and pop-up events add demand spikes throughout the year.",
    eventSeasons: [
      "Nowruz (March)",
      "Wedding season (May–September)",
      "Yalda (December)",
      "Mehregan (October)",
      "Persian concerts & pop-ups (year-round)",
    ],
    persianSearchNote:
      "Istanbul families searching «اجاره تجهیزات استانبول» compare vendors on both sides of the city; clear pricing in a stable currency earns trust.",
    verticals: [
      {
        icon: "floral",
        name: "Sofreh aghd decor",
        detail:
          "Sofreh sets for families who often ship or source specialty items across the border.",
      },
      {
        icon: "speaker",
        name: "Wedding AV",
        detail:
          "Sound systems for bilingual ceremonies spanning Persian and Turkish programming.",
      },
      {
        icon: "lightbulb",
        name: "Ballroom lighting",
        detail:
          "Uplighting and monograms for the city's large banquet halls.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths with bilingual print designs and Persian props.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Warming and tea equipment for Persian-Turkish fusion catering.",
      },
      {
        icon: "sofa",
        name: "Reception furniture",
        detail:
          "Seating and lounge sets for large banquet-hall receptions.",
      },
    ],
    currencyLabel: "US dollars (US$) — many Istanbul vendors quote in USD or EUR",
    pricingIntro:
      "Given volatility in the Turkish lira, Persian vendors in Istanbul commonly quote in dollars or euros with payment terms matched to the currency. Cross-border families expect clarity on which currency the deposit is held in.",
    priceRows: [
      { item: "Sofreh rented set & styling", range: "US$1,500 – US$5,000" },
      { item: "Photobooth (per event)", range: "US$450 – US$1,000" },
      { item: "Uplighting package", range: "US$500 – US$1,500" },
      { item: "PA & wireless mics (per day)", range: "US$300 – US$800" },
      { item: "Lounge furniture set", range: "US$450 – US$1,300" },
      { item: "Banquet furniture package", range: "US$600 – US$1,800" },
    ],
    competitorsNote:
      "The market includes Türkiye's huge event-rental sector, hotel banquet suppliers, and a growing number of Iranian-owned studios serving diaspora clients. Cultural fluency — the details only a Persian wedding vendor knows — is the differentiator local competitors cannot easily copy.",
    opsPainPoint:
      "Istanbul vendors operate across currencies, borders and languages at once — a deposit in euros, a hall contract in Turkish, a sofreh design in Persian. Keeping financial records straight while the lira moves is a bookkeeping challenge, not just a calendar one.",
    faqs: [
      {
        question: "Why do Istanbul Persian vendors quote in dollars or euros?",
        answer:
          "Volatility in the Turkish lira makes multi-month wedding planning difficult to price in local currency, so many Istanbul vendors quote equipment in US dollars or euros — for example sofreh sets from US$1,500 to US$5,000 — and state the deposit currency explicitly.",
      },
      {
        question: "Can رنتال track a deposit taken in euros for a lira-based business?",
        answer:
          "Yes. رنتال supports multi-currency reservations, so you can quote and take deposits in euros or dollars while reporting in your base currency. Every contract, deposit and balance keeps its original currency on record.",
      },
    ],
    metaDescription:
      "Istanbul rental management software for Persian event businesses — sofreh aghd decor and banquet hall AV with USD/EUR quotes. Free 7-day trial, no card.",
  },
  // ─────────────────────────── Oceania ───────────────────────────
  {
    slug: "sydney",
    name: "Sydney",
    persianName: "سیدنی",
    country: "Australia",
    region: "Oceania",
    timezone: "Australia/Sydney (AEST/AEDT)",
    communitySize: "Large Iranian community",
    heroSub:
      "Harbour weddings and Sizdah Bedar picnics — Persian event equipment rental in Sydney spans marquees, festoon lighting and sofreh sets across the long October-to-April season.",
    marketIntro:
      "Sydney's Iranian community is well established, with family businesses concentrated around the North Shore and the city's inner west. Persian weddings in Sydney take advantage of harbour views and long summers, which pushes demand toward outdoor-capable equipment and stylish lighting. The community's Nowruz celebrations move from halls in March to parks for Sizdah Bedar in April.",
    eventsIntro:
      "Nowruz, Sizdah Bedar picnics and Yalda structure the year, with a wedding season that comfortably spans October to April thanks to the climate. Persian concerts and comedy tours visiting from Los Angeles or Europe add one-off demand spikes.",
    eventSeasons: [
      "Nowruz (March)",
      "Sizdah Bedar (April)",
      "Wedding season (October–April)",
      "Yalda (December)",
      "Touring Persian shows (year-round)",
    ],
    persianSearchNote:
      "Sydney families searching «اجاره تجهیزات سیدنی» plan around the outdoor season; vendors who offer a weather plan in the first reply stand out.",
    verticals: [
      {
        icon: "tent",
        name: "Marquees & shade",
        detail:
          "Marquees and pagodas essential for outdoor ceremonies and park gatherings.",
      },
      {
        icon: "speaker",
        name: "Wedding AV",
        detail:
          "Sound systems spanning the aghd ceremony and an outdoor dance floor.",
      },
      {
        icon: "lightbulb",
        name: "Festoon & lighting",
        detail:
          "Festoon canopies over garden receptions are a signature request in Sydney.",
      },
      {
        icon: "floral",
        name: "Sofreh decor",
        detail:
          "Sofreh sets designed to survive outdoor setups near the harbour.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths in demand for both weddings and community Yalda parties.",
      },
      {
        icon: "cooking",
        name: "Catering equipment",
        detail:
          "Warming and tea equipment for mixed Persian-Australian catering.",
      },
    ],
    currencyLabel: "Australian dollars (A$)",
    pricingIntro:
      "Sydney suppliers quote in Australian dollars, usually per event with metro delivery included; public-holiday weekend rates apply around Persian New Year. GST is typically added at invoicing.",
    priceRows: [
      { item: "Photobooth (per event)", range: "A$500 – A$1,000" },
      { item: "Marquee or pagoda package", range: "A$800 – A$2,500" },
      { item: "Festoon lighting setup", range: "A$500 – A$1,400" },
      { item: "Sofreh rented set", range: "A$1,000 – A$3,500" },
      { item: "PA & microphones (per day)", range: "A$350 – A$900" },
      { item: "Uplighting package", range: "A$500 – A$1,400" },
    ],
    competitorsNote:
      "Competition comes from established Australian hire companies, boutique wedding stylists, and Persian decorators serving the community's halls. Because Persian weddings in Sydney skew outdoors, suppliers who can also cover weather contingencies stand out.",
    opsPainPoint:
      "Sydney's wedding season overlaps with outdoor community events, so the same shade structures and festoon lighting are contested between wedding clients and Nowruz gatherings. With public-holiday rates and weekend penalties in play, quoting mistakes eat margins quickly.",
    faqs: [
      {
        question: "How much does Persian event equipment rental cost in Sydney?",
        answer:
          "Typical Sydney quotes: photobooths A$500 to A$1,000 per event, festoon or uplighting packages A$500 to A$1,400, and rented sofreh sets A$1,000 to A$3,500. Marquee packages for outdoor weddings run A$800 to A$2,500 depending on size and flooring.",
      },
      {
        question: "When do Sydney Persian rental businesses get busiest?",
        answer:
          "The wedding season runs from October into April, with Nowruz in March and Sizdah Bedar park events in April stacking on top of it. December is double-booked between Yalda parties and holiday weddings, so most Sydney vendors lock that stretch of the calendar months in advance.",
      },
    ],
    metaDescription:
      "Sydney rental management software for Persian event businesses — marquees, festoon lighting and sofreh sets with AUD quotes. Free 7-day trial, no card.",
  },
  {
    slug: "melbourne",
    name: "Melbourne",
    persianName: "ملبورن",
    country: "Australia",
    region: "Oceania",
    timezone: "Australia/Melbourne (AEST/AEDT)",
    communitySize: "Large Iranian community",
    heroSub:
      "Festivals, Yalda nights and summer weddings — Persian event equipment rental in Melbourne runs on a steady cultural calendar that rewards vendors who never miss a beat.",
    marketIntro:
      "Melbourne's Iranian community is culturally active year-round — film nights, poetry evenings and Nowruz festivals give the rental market a steadier rhythm than wedding seasons alone. Events cluster around the inner north and east, in halls, galleries and laneway venues. Cool winters move celebrations indoors, favouring lighting-heavy setups that transform plain rooms.",
    eventsIntro:
      "Nowruz festivals and Yalda nights anchor the calendar, with Mehregan and Shab-e-Sheri cultural events filling the quieter months. The wedding season runs through the southern-hemisphere summer, from November to March.",
    eventSeasons: [
      "Nowruz (March)",
      "Yalda (December)",
      "Wedding season (November–March)",
      "Mehregan (October)",
      "Cultural & film events (year-round)",
    ],
    persianSearchNote:
      "Melbourne families searching «اجاره تجهیزات ملبورن» often start with a festival or Yalda event before a wedding; early reliability builds the relationship.",
    verticals: [
      {
        icon: "lightbulb",
        name: "Ambient lighting",
        detail:
          "Transforming plain halls with uplighting and festoon is the most requested service in Melbourne's indoor venues.",
      },
      {
        icon: "speaker",
        name: "Cultural event AV",
        detail:
          "Systems for poetry nights, film screenings and concerts with clean, simple operation.",
      },
      {
        icon: "floral",
        name: "Sofreh aghd decor",
        detail:
          "Indoor-friendly sofreh sets reflecting the community's classic aesthetic.",
      },
      {
        icon: "camera",
        name: "Photobooths",
        detail:
          "Booths popular at festivals as well as weddings.",
      },
      {
        icon: "sofa",
        name: "Lounge sets",
        detail:
          "Vintage and velvet lounge groupings that complement Melbourne's styling-led weddings.",
      },
      {
        icon: "floor",
        name: "Dance floors",
        detail:
          "Interlocking floors for the dance-focused second half of Persian weddings.",
      },
    ],
    currencyLabel: "Australian dollars (A$)",
    pricingIntro:
      "Melbourne quotes usually distinguish weekday cultural events from weekend weddings, with pricing to match. Multi-day festival hires are commonly discounted per day.",
    priceRows: [
      { item: "Uplighting package", range: "A$450 – A$1,300" },
      { item: "Photobooth (per event)", range: "A$450 – A$950" },
      { item: "Sofreh rented set & styling", range: "A$1,000 – A$3,200" },
      { item: "Lounge furniture set", range: "A$500 – A$1,400" },
      { item: "Dance floor", range: "A$900 – A$2,500" },
      { item: "AV for cultural events (per day)", range: "A$300 – A$800" },
    ],
    competitorsNote:
      "The market includes Melbourne's styling-focused hire companies, Persian decor studios, and AV providers serving the broader events industry. Cultural organisations tend to rebook suppliers who make invoicing and bond paperwork painless.",
    opsPainPoint:
      "Melbourne vendors juggle weekday cultural events, weekend weddings and multi-day festivals with the same staff and vehicles. The operational challenge is calendar realism — recognising that a Sunday-night festival pack-down affects Monday's deliveries before you confirm the next booking.",
    faqs: [
      {
        question: "Do Melbourne cultural events and weddings pay different rates?",
        answer:
          "Generally yes. Weekday cultural events are typically quoted lower per day than Saturday weddings, and multi-day festival hires are discounted per day. A photobooth renting at A$450 to A$950 per event might sit inside a discounted multi-day package for a Nowruz festival.",
      },
      {
        question: "How does رنتال help Melbourne vendors track multi-day festivals?",
        answer:
          "Reservations can span multiple days under a single contract, and the calendar blocks the entire window for every item in the package. That prevents the classic Melbourne scheduling error — confirming a Saturday wedding with gear that is still packed for a Sunday festival.",
      },
    ],
    metaDescription:
      "Melbourne rental management software for Persian event businesses — festivals, Yalda nights and weddings with Persian contracts. Free 7-day trial, no card.",
  },
];

/**
 * Canonical order of the diaspora city pages (drives prev/next navigation
 * and the hub grid): toronto, vancouver, montreal, london, los-angeles,
 * new-york, san-francisco, sydney, melbourne, berlin, hamburg, amsterdam,
 * stockholm, paris, dubai, istanbul.
 */
const EN_CITY_ORDER = [
  "toronto",
  "vancouver",
  "montreal",
  "london",
  "los-angeles",
  "new-york",
  "san-francisco",
  "sydney",
  "melbourne",
  "berlin",
  "hamburg",
  "amsterdam",
  "stockholm",
  "paris",
  "dubai",
  "istanbul",
] as const;

/** All diaspora city entries, in canonical order. */
export const EN_CITIES: EnCity[] = EN_CITY_ORDER.map(
  (slug) => EN_CITY_DATA.find((c) => c.slug === slug)
).filter((c): c is EnCity => c !== undefined);

/** Look up a diaspora city by its URL slug. */
export function getEnCityBySlug(slug: string): EnCity | undefined {
  return EN_CITIES.find((c) => c.slug === slug);
}

/**
 * Sibling cities for cross-linking: the next `count` cities in list order
 * (cyclic). Used for "more Persian communities" links at the bottom of each
 * city page; the page separately renders previous/next neighbours.
 */
export function getEnCitySiblings(slug: string, count = 2): EnCity[] {
  const n = EN_CITIES.length;
  const idx = EN_CITIES.findIndex((c) => c.slug === slug);
  if (idx === -1 || n < 2) return EN_CITIES.slice(0, count);
  const siblings: EnCity[] = [];
  for (let k = 1; k <= Math.min(count, n - 1); k++) {
    siblings.push(EN_CITIES[(idx + k) % n]);
  }
  return siblings;
}

/** All city slugs in order (for sitemaps / checks). */
export const EN_CITY_SLUGS: string[] = EN_CITIES.map((c) => c.slug);
