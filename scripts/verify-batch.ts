// verification script for geo-extra city batches (temporary, not part of app)
const ALLOWED_INDUSTRIES = ["construction-machinery","events-wedding-equipment","film-photo-equipment","medical-equipment","industrial-compressors","generators-power","cctv-surveillance","tools-light-machinery","decor-exhibition","tents-containers"];
const ALLOWED_BLOGS = ["multi-branch-rental-management","rental-business-iran-market","rental-equipment-maintenance-schedule","rental-deposit-damage-management","equipment-roi-capital-efficiency","rental-contract-digital-signature","equipment-rental-calendar-reservations","rental-equipment-management-guide"];
const EXISTING_CITIES = ["tehran","mashhad","isfahan","karaj","shiraz","tabriz","qom","ahvaz","kermanshah","urmia","rasht","zahedan","kerman","bandar-abbas","hamedan","yazd","ardabil","arak","zanjan","sari","qazvin","sanandaj","gorgan","khorramabad","birjand","semnan","bojnord","yasuj","shahrekord","ilam","mahshahr","sirjan","bushehr","gonbad","kish","bandar-anzali","najafabad","kashan","qaemshahr","amol","babol","tonekabon","chalous","ramsar","shahroud","damghan","sabzevar","neyshabur","torbat-heydariyeh","gonabad","qouchan","sarakhs","kashmar","meybod","ardakan","natanzi"];
const OWN_SLUGS = ["babolsar","noushahr","noor","mahmudabad","joybar","fooman","roudbar-gilan","talesh","someh-sara","shaft","siahkal","rezvanshahr","torbat-jam","khaf","bardaskan","chenaran","dargaz","astaneh-ashrafiyeh","faruj","nahbandan","boshruyeh","garmsar","mahdishahr","bandar-turkman","aghghala","minudasht","kalaleh","golpayegan","naeen","ardestan","semirom","fereydunshahr","mobarakeh","bafq","mehriz","taft"];
const ALL_CITY_LINKS = new Set([...EXISTING_CITIES, ...OWN_SLUGS]);

const VALID_IND = ["ماشین‌آلات و تجهیزات ساختمانی","تجهیزات مجالس و رویداد","تجهیزات فیلم‌برداری و عکاسی","تجهیزات پزشکی و درمانی","کمپرسور و تجهیزات صنعتی","ژنراتور و برق اضطراری","دوربین مداربسته و نظارت تصویری","ابزار و ماشین‌آلات سبک","دکور و تجهیزات نمایشگاهی","چادر، کانکس و سازه‌های موقت"];

const files = process.argv.slice(2);
let allSlugs = [];
let fail = 0;
const counts = (s) => (String(s).match(/href="\/pricing"/g)||[]).length;

for (const f of files) {
  const mod = await import(f);
  const key = Object.keys(mod)[0];
  const arr = mod[key];
  console.log(`\n=== ${f} (${key}) — ${arr.length} cities ===`);
  for (const c of arr) {
    allSlugs.push(c.slug);
    const errs = [];
    if (!c.slug || !c.name || !c.province) errs.push("missing basic fields");
    if (!Number.isFinite(c.population)) errs.push("bad population");
    if (!Array.isArray(c.topIndustries) || c.topIndustries.length !== 4) errs.push("topIndustries != 4");
    for (const i of c.topIndustries||[]) if (!VALID_IND.includes(i)) errs.push("invalid industry: " + i);
    const lf = c.longform || "";
    // word count after stripping tags
    const text = lf.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const words = text.split(" ").filter(Boolean).length;
    if (words < 900 || words > 1400) errs.push(`word count ${words}`);
    // structure
    const h2 = (lf.match(/<h2>/g)||[]).length;
    if (h2 < 5) errs.push(`h2 count ${h2}`);
    if (/<h1/.test(lf)) errs.push("has h1");
    if (!/<table>/.test(lf) || !/<thead>/.test(lf) || !/<tbody>/.test(lf)) errs.push("missing table");
    // first paragraph + strong + img
    if (!lf.startsWith("\n<p>")) errs.push("longform must start with <p>");
    const strongOk = lf.slice(0, lf.indexOf("</p>")).includes(`<strong>«نرم‌افزار اجاره تجهیزات ${c.name}»</strong>`);
    if (!strongOk) errs.push("strong phrase missing in first p");
    const imgTag = `<img src="/images/hero-cities.avif" alt="نرم‌افزار اجاره تجهیزات ${c.name} — مدیریت رزرو و قرارداد رنتال" loading="lazy" width="1200" height="630" />`;
    if (!lf.includes(imgTag)) errs.push("img tag missing/exact mismatch");
    if (lf.indexOf(imgTag) < lf.indexOf("</p>")) errs.push("img before first p close");
    // links
    const pricing = counts(lf);
    if (pricing < 2) errs.push(`pricing links ${pricing}`);
    const feat = (lf.match(/href="\/features"/g)||[]).length;
    if (feat < 1) errs.push(`features links ${feat}`);
    const inds = [...lf.matchAll(/href="\/industries\/([a-z-]+)"/g)].map(m=>m[1]);
    if (inds.length < 2 || inds.length > 3) errs.push(`industries links ${inds.length}`);
    for (const i of inds) if (!ALLOWED_INDUSTRIES.includes(i)) errs.push("bad industry slug " + i);
    const cities = [...lf.matchAll(/href="\/cities\/([a-z-]+)"/g)].map(m=>m[1]);
    if (cities.length < 2 || cities.length > 3) errs.push(`cities links ${cities.length}`);
    for (const x of cities) if (!ALL_CITY_LINKS.has(x)) errs.push("unknown city slug " + x);
    const blogs = [...lf.matchAll(/href="\/blog\/([a-z-]+)"/g)].map(m=>m[1]);
    if (blogs.length < 1 || blogs.length > 2) errs.push(`blog links ${blogs.length}`);
    for (const x of blogs) if (!ALLOWED_BLOGS.includes(x)) errs.push("bad blog slug " + x);
    // cta
    if ((lf.match(/<div class="cta-box">/g)||[]).length !== 1) errs.push("cta-box count");
    if (!/<div class="cta-box"><p>/.test(lf)) errs.push("cta-box structure");
    // rental word 2-3 (prose only, exclude alt attr)
    const prose = lf.replace(/<img[^>]*>/g, " ");
    const noImg = lf.replace(/<img[^>]*>/g, "");
    const rentalCount = (prose.match(/رنتال/g)||[]).length;
    if (rentalCount < 2 || rentalCount > 3) errs.push(`رنتال count ${rentalCount}`);
    // forbidden
    if (/اجارستان|هوش‌حساب|Rental OS|RentalOS/i.test(lf)) errs.push("forbidden brand");
    if (/style=/.test(lf)) errs.push("inline style");
    if (/[\u{1F300}-\u{1FAFF}]/u.test(lf)) errs.push("emoji");
    const digitCheckText = noImg.replace(/<[^>]+>/g, "");
    if (/[0-9]/.test(digitCheckText)) errs.push("latin digits in text");
    if (/[\u4e00-\u9fff]/.test(lf)) errs.push("CJK");
    if (/kids/.test(lf)) errs.push("english word kids");
    const status = errs.length ? "FAIL" : "OK";
    if (errs.length) fail++;
    console.log(`${status}  ${c.slug.padEnd(18)} words=${String(words).padStart(4)} h2=${h2} pricing=${pricing} ind=${inds.length} city=${cities.length} blog=${blogs.length}${errs.length ? "  → " + errs.join(" | ") : ""}`);
  }
}
const dup = allSlugs.filter((s,i)=>allSlugs.indexOf(s)!==i);
if (dup.length) { fail++; console.log("\nDUPLICATE SLUGS: " + [...new Set(dup)].join(", ")); }
else console.log("\nNo duplicate slugs among " + allSlugs.length + " cities.");
process.exit(fail ? 1 : 0);
