import fs from "fs";
const src = fs.readFileSync("/home/z/my-project/scripts/new-blogs-content/v55-batch-6.ts", "utf8");
const js = src
  .replace('import type { NewBlogSpec } from "./types";', "")
  .replace("export const V55_6: NewBlogSpec[] = [", "export const V55_6 = [");
const tmp = "/home/z/my-project/scripts/new-blogs-content/.tmp-v55-6.mjs";
fs.writeFileSync(tmp, js);
const { V55_6 } = await import(tmp);

const allowedCovers = ["/images/mobile-app.avif","/images/rental-delivery.avif","/images/rental-logistics.avif","/images/rental-qr-scan.avif","/images/rental-tools.avif","/images/inventory-warehouse.avif","/images/cta-warehouse.avif","/images/crm-customers.avif","/images/hero-dashboard.avif","/images/rental-equipment-yard.avif"];
const allowedRelated = new Set(["rental-equipment-management-guide","rental-software-selection-guide","rental-management-mistakes","rental-kpi-metrics-guide","rental-accounting-guide","rental-management-reports","rental-calendar-overbooking","equipment-rental-calendar-reservations","rental-contract-digital-signature","equipment-roi-capital-efficiency","buy-vs-rent-equipment","start-rental-business-iran","rental-business-scaling-guide","preventive-maintenance-rental","equipment-warehouse-management","customer-portal-rental-business","rental-crm-guide","tehran-rental-market-guide","mashhad-event-rental-guide","shiraz-rental-market-guide","karaj-construction-rental-guide","last-minute-booking-management","warehouse-staff-training-rental","car-rental-fleet-management","event-furniture-rental-guide","festival-stage-production-rental"]);
const allowedLinkPaths = new Set(["/features","/pricing","/industries","/compare","/roi-calculator","/calculators","/shop"]);

const faRe = /[\u0600-\u06FF]/;
const stripHtml = (h) => h.replace(/<[^>]+>/g, " ");
const countFaWords = (h) => stripHtml(h).split(/\s+/).filter(w => faRe.test(w)).length;

let problems = [];
for (const p of V55_6) {
  const total = countFaWords(p.intro.join(" ")) + countFaWords(p.sections.join(" ")) + countFaWords(p.faq.map(f => f.q + " " + f.a).join(" ")) + countFaWords(p.conclusion.join(" "));
  const introW = countFaWords(p.intro.join(" "));
  const secW = p.sections.map(countFaWords);
  const faqW = p.faq.map(f => countFaWords(f.a));
  const links = [...p.sections.join(" ").matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  const badLinks = links.filter(l => {
    if (allowedLinkPaths.has(l)) return false;
    if (l.startsWith("/blog/")) return !p.relatedSlugs.includes(l.slice("/blog/".length));
    return true;
  });
  const nTables = (p.sections.join("").match(/<table>/g) || []).length;
  const persianDigitTables = p.sections.filter(s => s.includes("<table>") && /[۰-۹]/.test(s) && s.includes("<tbody>") && s.includes("<tr><td>")).length;
  console.log("=".repeat(70));
  console.log("slug:", p.slug);
  console.log("words TOTAL:", total, "| intro:", introW, "| sections:", secW.join(","), "| faq answers:", faqW.join(","));
  console.log("title len:", p.title.length, JSON.stringify(p.title));
  console.log("excerpt len:", p.excerpt.length, "| meta len:", p.metaDescription.length);
  console.log("keywords:", p.keywords.length, "| includes FK:", p.keywords.includes(p.focusKeyword));
  console.log("intro paras:", p.intro.length, "| sections:", p.sections.length, "| h2 starts:", p.sections.every(s => s.startsWith("<h2>")), "| faq items:", p.faq.length, "| conclusion paras:", p.conclusion.length);
  console.log("tables:", nTables, "| numeric td tables:", persianDigitTables);
  console.log("links in sections:", links.length, JSON.stringify(links), "| bad:", badLinks.length ? badLinks : "none");
  console.log("cover ok:", allowedCovers.includes(p.coverImage), p.coverImage);
  console.log("relatedSlugs:", p.relatedSlugs.length, JSON.stringify(p.relatedSlugs), "| all allowed:", p.relatedSlugs.every(s => allowedRelated.has(s)));
  if (total < 3200) problems.push(`${p.slug}: total words ${total} < 3200`);
  if (p.title.length > 65) problems.push(`${p.slug}: title ${p.title.length} > 65`);
  if (p.excerpt.length < 150 || p.excerpt.length > 160) problems.push(`${p.slug}: excerpt len ${p.excerpt.length} not 150-160`);
  if (p.metaDescription.length < 150 || p.metaDescription.length > 165) problems.push(`${p.slug}: meta len ${p.metaDescription.length} not 150-165`);
  if (p.keywords.length < 9 || p.keywords.length > 12) problems.push(`${p.slug}: keywords ${p.keywords.length} not 9-12`);
  if (!p.keywords.includes(p.focusKeyword)) problems.push(`${p.slug}: FK not in keywords`);
  if (p.sections.length < 10 || p.sections.length > 11) problems.push(`${p.slug}: sections ${p.sections.length}`);
  if (!p.sections.every(s => s.startsWith("<h2>"))) problems.push(`${p.slug}: section not starting with h2`);
  if (nTables < 3) problems.push(`${p.slug}: tables ${nTables} < 3`);
  if (persianDigitTables < 3) problems.push(`${p.slug}: numeric tbody/td tables ${persianDigitTables} < 3`);
  if (p.faq.length !== 7) problems.push(`${p.slug}: faq ${p.faq.length} != 7`);
  faqW.forEach((w, i) => { if (w < 45 || w > 80) problems.push(`${p.slug}: faq ${i + 1} answer ${w} words not 45-80`); });
  if (p.conclusion.length !== 2) problems.push(`${p.slug}: conclusion ${p.conclusion.length} != 2`);
  if (badLinks.length) problems.push(`${p.slug}: bad links ${badLinks}`);
  if (links.length < 2 || links.length > 4) problems.push(`${p.slug}: links in sections ${links.length} not 2-4`);
  if (p.relatedSlugs.length !== 3 || !p.relatedSlugs.every(s => allowedRelated.has(s))) problems.push(`${p.slug}: relatedSlugs problem`);
  if (!allowedCovers.includes(p.coverImage)) problems.push(`${p.slug}: cover not allowed`);
  if (/href="https?:/.test(p.sections.join(""))) problems.push(`${p.slug}: external link found`);
}
console.log("=".repeat(70));
console.log("POSTS:", V55_6.length);
console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "ALL CHECKS PASSED");
