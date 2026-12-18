// Verification script for the EN diaspora cities section (task 2-B).
// Checks: 16 slugs in canonical order, unique content fields (no duplicates),
// metaDescription lengths (150–160), full title lengths (≤65 with brand),
// Persian keyword presence, and rendered word counts per city page (≥800).
// Run: bun scripts/verify-en-cities.ts
import {
  EN_CITIES,
  EN_CITY_SLUGS,
  getEnCityBySlug,
  getEnCitySiblings,
} from "../lib/seo/en-cities";

const EXPECTED_SLUGS = [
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
];

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.error("FAIL:", msg);
};

// 1) Slugs & order
if (EN_CITIES.length !== 16) fail(`expected 16 cities, got ${EN_CITIES.length}`);
if (JSON.stringify(EN_CITY_SLUGS) !== JSON.stringify(EXPECTED_SLUGS)) {
  fail(`slug order mismatch: ${EN_CITY_SLUGS.join(",")}`);
}

// 2) Uniqueness of per-city unique fields
const fields = ["heroSub", "marketIntro", "eventsIntro", "persianSearchNote", "competitorsNote", "opsPainPoint", "pricingIntro", "metaDescription"] as const;
for (const f of fields) {
  const seen = new Set<string>();
  for (const c of EN_CITIES) {
    const v = (c as unknown as Record<string, string>)[f];
    if (seen.has(v)) fail(`duplicate ${f} (${c.slug})`);
    seen.add(v);
  }
}

// Vertical details must be unique across all cities
const verticalDetails = new Set<string>();
for (const c of EN_CITIES)
  for (const v of c.verticals)
    if (verticalDetails.has(v.detail)) fail(`duplicate vertical detail (${c.slug}: ${v.name})`);
    else verticalDetails.add(v.detail);

// 3) metaDescription 150–160 chars; title ≤65 chars incl. " | Rental OS"
for (const c of EN_CITIES) {
  const len = c.metaDescription.length;
  if (len < 150 || len > 160) fail(`${c.slug} metaDescription length ${len}`);
  const fullTitle = `Persian Rental Business Software in ${c.name} | Rental OS`;
  if (fullTitle.length > 65) fail(`${c.slug} full title too long: ${fullTitle.length}`);
  if (!c.persianSearchNote.includes("اجاره تجهیزات"))
    fail(`${c.slug} missing Persian keyword`);
  if (c.faqs.length !== 2) fail(`${c.slug} expected 2 unique FAQs`);
  if (c.verticals.length < 5) fail(`${c.slug} expected ≥5 verticals`);
  if (c.priceRows.length < 5) fail(`${c.slug} expected ≥5 price rows`);
  if (!c.heroSub.includes(`Persian event equipment rental in ${c.name}`))
    fail(`${c.slug} heroSub missing city keyword`);
}

// 4) Lookup helpers work
if (getEnCityBySlug("toronto")?.name !== "Toronto") fail("getEnCityBySlug broken");
if (getEnCityBySlug("nope") !== undefined) fail("getEnCityBySlug should be undefined");
const sib = getEnCitySiblings("toronto", 2);
if (sib.length !== 2) fail("getEnCitySiblings count");

// 5) Word counts — replicate the page's fixed copy + shared FAQ, add city data
const sharedFaqWords = (name: string) =>
  [
    `Is there rental management software for Iranian businesses in ${name}?`,
    `Yes — Rental OS is rental management software built for Iranian businesses in ${name} and anywhere else your team works. The interface, contracts and customer records work in Persian, while quotes and invoices can be issued in English and your local currency — so a Persian-speaking crew and local venues both get what they need.`,
    `How do I start using this software for my ${name} rental business?`,
    `Start with the free 7-day trial from Rental OS — no credit card required. Import your inventory and client list from a spreadsheet, issue your first quote and contract the same day, and run your ${name} deliveries from the shared calendar. It is cloud-based, so nothing is installed and your team can work from any device.`,
  ]
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;

const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Fixed copy that appears on every city page (main content only — conservative,
// excludes header/footer chrome and buttons).
const FIXED_COPY = [
  "For Persian rental businesses in",
  "Persian Rental Business Software in",
  "The Persian community in",
  "Rental verticals in demand in",
  "These are the categories Persian event businesses in rent most — and where organised operators win the busy weekends.",
  "Rental item Typical market range",
  "Indicative market ranges for planning purposes, gathered from public listings and typical community quotes — actual prices vary by vendor, season, venue and scope. Ranges shown in",
  "The local competition in",
  "How Rental OS helps rental businesses in",
  "A shared rental calendar",
  "Every item — from the sofreh mirrors to the last uplight — on one calendar that blocks conflicting reservations before you confirm a date.",
  "Contracts in Persian",
  "Print-ready rental contracts and deposit receipts in Persian or English, with your terms and logo, generated straight from the reservation.",
  "WhatsApp-first customers",
  "Log conversations, attach quotes and keep every promise with the right client — so a WhatsApp yes never becomes two events on one truck.",
  "Multi-currency pricing",
  "Quote in dollars, euros, pounds, dirhams or krona; deposits stay in the currency you took them in, and your reporting stays clean.",
  "Inventory checklists",
  "Know where every fixture is — out for delivery, in the warehouse, or in repair — with pickup and return checklists that catch damage early.",
  "Run sheets deliveries",
  "Delivery windows, venue contacts and access notes on every reservation, visible to your whole team on desktop and mobile.",
  "Beyond the software, the team grows your presence online: web design for rental businesses, SEO for the searches your community actually makes — see the full services overview, or read the English guides for rental operations.",
  "FAQ — Persian rental business software in",
  "Run your rental business in Persian",
  "Start the free 7-day trial — no credit card — import your inventory from a spreadsheet, and issue your first Persian contract the same day. Built for Persian teams, priced for growing businesses, at home in",
  "More Persian community guides Previous city Next city All 16 cities",
].join(" ");
const FIXED_WORDS = countWords(FIXED_COPY);

console.log(`Fixed main-content copy words (conservative): ${FIXED_WORDS}\n`);

let minTotal = Infinity;
for (const c of EN_CITIES) {
  const dataText = [
    c.heroSub,
    c.communitySize,
    c.marketIntro,
    c.eventsIntro,
    ...c.eventSeasons,
    c.persianSearchNote,
    ...c.verticals.flatMap((v) => [v.name, v.detail]),
    c.pricingIntro,
    ...c.priceRows.flatMap((r) => [r.item, r.range]),
    c.currencyLabel,
    c.competitorsNote,
    c.opsPainPoint,
    ...c.faqs.flatMap((f) => [f.question, f.answer]),
    c.name,
    c.country,
    c.timezone,
  ].join(" ");
  const dataWords = countWords(dataText);
  const shared = sharedFaqWords(c.name);
  const total = dataWords + shared + FIXED_WORDS;
  minTotal = Math.min(minTotal, total);
  const flag = total >= 800 ? "OK " : "LOW";
  console.log(`${flag} ${c.slug.padEnd(14)} data=${String(dataWords).padStart(4)} + sharedFAQ=${String(shared).padStart(3)} + fixed=${FIXED_WORDS}  →  total ≈ ${total} words`);
}

if (minTotal < 800) fail(`minimum city word count ${minTotal} < 800`);

console.log(
  failures === 0
    ? "\nALL CHECKS PASSED ✓"
    : `\n${failures} check(s) FAILED`
);
process.exit(failures === 0 ? 0 : 1);
