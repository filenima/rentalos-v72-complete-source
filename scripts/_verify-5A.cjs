// SPEC compliance checker for geo-extra city batches (Task 5-A) — temp helper
// Usage: node scripts/_verify-5A.cjs <batchFile.ts> [more.ts ...]
const fs = require('fs');

const INDUSTRIES = [
  'ماشین‌آلات و تجهیزات ساختمانی',
  'تجهیزات مجالس و رویداد',
  'تجهیزات فیلم‌برداری و عکاسی',
  'تجهیزات پزشکی و درمانی',
  'کمپرسور و تجهیزات صنعتی',
  'ژنراتور و برق اضطراری',
  'دوربین مداربسته و نظارت تصویری',
  'ابزار و ماشین‌آلات سبک',
  'دکور و تجهیزات نمایشگاهی',
  'چادر، کانکس و سازه‌های موقت',
];
const INDUSTRY_SLUGS = new Set(['construction-machinery','events-wedding-equipment','film-photo-equipment','medical-equipment','industrial-compressors','generators-power','cctv-surveillance','tools-light-machinery','decor-exhibition','tents-containers']);
const BLOG_SLUGS = new Set(['multi-branch-rental-management','rental-business-iran-market','rental-equipment-maintenance-schedule','rental-deposit-damage-management','equipment-roi-capital-efficiency','rental-contract-digital-signature','equipment-rental-calendar-reservations','rental-equipment-management-guide']);
const ALLOWED_CITIES = new Set(('tehran,mashhad,isfahan,karaj,shiraz,tabriz,qom,ahvaz,kermanshah,urmia,rasht,zahedan,kerman,bandar-abbas,hamedan,yazd,ardabil,arak,zanjan,sari,qazvin,sanandaj,gorgan,khorramabad,birjand,semnan,bojnord,yasuj,shahrekord,ilam,mahshahr,sirjan,bushehr,gonbad,kish,bandar-anzali,najafabad,kashan,qaemshahr,miandoab,mahabad,khoy,marand,maragheh,dezful,abadan,baneh,saqqez,meyaneh,bostanabad').split(','));
// own batch slugs (13-17)
const OWN = new Set(('hashtrud,heris,bukan,sardasht,piranshahr,naghadeh,oshnavieh,salmas,takab,shahindej,' +
 'marivan,qorveh,kamyaran,divandarreh,bijar,ghasr-shirin,javanrud,paveh,sonqor,kangavar,' +
 'nahavand,tuyserkan,asadabad,bahar,kabudarahang,kohdasht,aligudarz,azna,noorabad,dehloran,' +
 'mehran,khorramdarreh,qeydar,abeyek,buyin-zahra,nazarabad,hashtgerd,namin,meshginshahr,khalkhal,' +
 'hersin,sahneh,maku,chaldoran,poldasht,shut').split(','));

function parseCities(src) {
  const m = src.match(/export const CITIES_BATCH_\d+ =\s*(\[[\s\S]*\]);?\s*$/);
  if (!m) throw new Error('no array found');
  // extract template literals FIRST so // in URLs isn't treated as a comment
  const literals = [];
  let arrSrc = m[1].replace(/`([^`]*)`/g, (_, s) => {
    literals.push(s);
    return `"@@LIT${literals.length - 1}@@"`;
  });
  arrSrc = arrSrc.replace(/\/\/[^\n]*/g, '\n'); // now safe: only real // comments remain
  const obj = eval(arrSrc);
  obj.forEach(c => { if (typeof c.longform === 'string' && c.longform.startsWith('@@LIT')) c.longform = literals[+c.longform.slice(5, -2)]; });
  return obj;
}

function stripTags(html) { return html.replace(/<[^>]+>/g, ' '); }
function words(t) { return t.split(/\s+/).filter(Boolean).length; }

const problems = [];
const allSlugs = new Map();

for (const file of process.argv.slice(2)) {
  const src = fs.readFileSync(file, 'utf8');
  let cities;
  try { cities = parseCities(src); } catch (e) { console.log(`FATAL ${file}: ${e.message}`); process.exit(1); }
  const batchName = file.match(/batch-(\d+)/)?.[1] ?? file;
  for (const c of cities) {
    const id = `${batchName}:${c.slug}`;
    if (allSlugs.has(c.slug)) problems.push(`DUP-SLUG ${c.slug} in ${id} and ${allSlugs.get(c.slug)}`);
    allSlugs.set(c.slug, id);
    const P = (msg) => problems.push(`${id}: ${msg}`);

    if (!c.slug || !c.name || !c.province) P('missing slug/name/province');
    if (!Number.isFinite(c.population) || !/^\d+$/.test(String(c.population))) P('population not latin number');
    const ti = c.topIndustries;
    if (!Array.isArray(ti) || ti.length !== 4) P(`topIndustries length=${ti?.length}`);
    else ti.forEach(s => { if (!INDUSTRIES.includes(s)) P(`industry not verbatim: "${s}"`); });
    if (Array.isArray(ti) && new Set(ti).size !== 4) P('topIndustries has duplicates');

    const lf = c.longform || '';
    if (!/^<p>/.test(lf.trim())) P('longform does not start with <p>');
    const imgAlt = `نرم‌افزار اجاره تجهیزات ${c.name} — مدیریت رزرو و قرارداد رنتال`;
    const imgTag = `<img src="/images/hero-cities.avif" alt="${imgAlt}" loading="lazy" width="1200" height="630" />`;
    const firstP = lf.slice(0, lf.indexOf('</p>'));
    const afterFirstP = lf.slice(lf.indexOf('</p>'), lf.indexOf('</p>') + 400);
    if (!firstP.includes(`<strong>«نرم‌افزار اجاره تجهیزات ${c.name}»</strong>`)) P('strong brand phrase not in FIRST <p>');
    if (!afterFirstP.includes(imgTag)) P('img tag not immediately after first <p>');

    const h2 = (lf.match(/<h2>/g) || []).length;
    if (h2 < 5) P(`h2 count=${h2} (<5)`);
    if (/<h1/.test(lf)) P('contains h1');
    if (/style=/.test(lf)) P('inline style');
    const tables = (lf.match(/<table>/g) || []).length;
    if (tables < 1) P('no table');
    if (!/<thead>/.test(lf) || !/<tbody>/.test(lf)) P('table missing thead/tbody');
    const cta = (lf.match(/<div class="cta-box">/g) || []).length;
    if (cta !== 1) P(`cta-box count=${cta}`);
    if (!lf.includes('<div class="cta-box"><p>')) P('cta-box malformed');
    if (!/<div class="cta-box">[\s\S]*<\/div>\s*$/.test(lf)) P('cta-box not at end');

    const hrefs = [...lf.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    const cnt = (pred) => hrefs.filter(pred).length;
    const pricing = cnt(h => h === '/pricing');
    if (pricing < 2) P(`pricing links=${pricing} (<2)`);
    const features = cnt(h => h === '/features');
    if (features < 1) P(`features links=${features} (<1)`);
    const inds = hrefs.filter(h => h.startsWith('/industries/'));
    if (inds.length < 2 || inds.length > 3) P(`industries links=${inds.length} (need 2-3)`);
    inds.forEach(h => { if (!INDUSTRY_SLUGS.has(h.slice(12))) P(`bad industry slug ${h}`); });
    const citiesLinks = hrefs.filter(h => h.startsWith('/cities/'));
    if (citiesLinks.length < 2 || citiesLinks.length > 3) P(`cities links=${citiesLinks.length} (need 2-3)`);
    citiesLinks.forEach(h => {
      const s = h.slice(8);
      if (!ALLOWED_CITIES.has(s) && !OWN.has(s)) P(`city link target not allowed: ${s}`);
    });
    const blogs = hrefs.filter(h => h.startsWith('/blog/'));
    if (blogs.length < 1 || blogs.length > 2) P(`blog links=${blogs.length} (need 1-2)`);
    blogs.forEach(h => { if (!BLOG_SLUGS.has(h.slice(6))) P(`bad blog slug ${h}`); });

    if (/اجارستان|هوش‌حساب|هوش حساب|Rental OS|RentalOS/i.test(lf)) P('forbidden brand name');
    const rentalCount = (stripTags(lf).match(/رنتال/g) || []).length;
    if (rentalCount < 2 || rentalCount > 3) P(`«رنتال» count=${rentalCount} in text (want 2-3)`);
    const textNoImg = lf.replace(/<img [^>]*>/g, ' ');
    if (/[0-9]/.test(stripTags(textNoImg))) P('latin digit in longform text');
    if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{4E00}-\u{9FFF}]/u.test(lf)) P('emoji/CJK present');

    const wc = words(stripTags(lf));
    if (wc < 900 || wc > 1300) P(`word count=${wc} (need 900-1300)`);
    console.log(`${id.padEnd(16)} words=${String(wc).padStart(4)} h2=${h2} cities=[${citiesLinks.map(h=>h.slice(8)).join(',')}] inds=${inds.length} blog=${blogs.length} pricing=${pricing} feat=${features} rental=${rentalCount}`);
  }
}
console.log('\n' + (problems.length ? `PROBLEMS (${problems.length}):\n` + problems.join('\n') : 'ALL CHECKS PASSED — unique slugs: ' + allSlugs.size));
process.exit(problems.length ? 2 : 0);
