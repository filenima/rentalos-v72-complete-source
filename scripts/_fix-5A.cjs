// Task 5-A repair script: fixes SPEC violations found by _verify-5A.cjs in batches 13-16
// - /cities/hamadan -> /cities/hamedan (wrong slug, 404)
// - removes excess /blog links (limit 1-2 per city)
// - batch-16: abhar/takestan city links -> own-batch slugs; رنتال count 4->3; adds ~120-word h2 sections (word count >=900)
const fs = require('fs');
const ROOT = '/home/z/my-project/lib/geo-extra/';
let totalEdits = 0;

function replaceInFile(file, from, to, expect = 1) {
  const p = ROOT + file;
  let src = fs.readFileSync(p, 'utf8');
  const n = src.split(from).length - 1;
  if (n !== expect) { console.log(`!! ${file}: expected ${expect} occurrence(s) of "${from.slice(0, 60)}..." found ${n} — SKIPPED`); return false; }
  src = src.replace(from, to);
  fs.writeFileSync(p, src);
  totalEdits++;
  console.log(`ok ${file}: ${from.slice(0, 50).replace(/\n/g, ' ')}...`);
  return true;
}

// --- 1) hamadan slug fix (real 404 links) ---
replaceInFile('cities-batch-14.ts', '"/cities/hamadan"', '"/cities/hamedan"', 3);
replaceInFile('cities-batch-15.ts', '"/cities/hamadan"', '"/cities/hamedan"', 5);

// --- 2) excess blog-link removal (keep 2 per city) ---
const B = (href, text) => `<a href="/blog/${href}">${text}</a>`;
const blogFixes = [
  // batch-13 piranshahr: drop both multi-branch trailing clauses
  ['cities-batch-13.ts', ` و برای مدیریت هم‌زمان چند شعبه در غرب استان، ${B('multi-branch-rental-management', 'مدیریت چند شعبهٔ اجارهٔ تجهیزات')} را هم از دست ندهید.`, '.'],
  ['cities-batch-13.ts', ` و برای چیدن چند شعبه در غرب استان، ${B('multi-branch-rental-management', 'مدیریت چند شعبهٔ اجارهٔ تجهیزات')} را هم از دست ندهید.`, '.'],
  // batch-14 marivan: drop calendar+deposit sentence
  ['cities-batch-14.ts', ` برای مدیریت همین چرخه، ${B('equipment-rental-calendar-reservations', 'تقویم رزرو تجهیزات اجاره‌ای')} را بخوانید و برای اینکه با خسارت و ودیعه درست برخورد کنید، ${B('rental-deposit-damage-management', 'مدیریت ودیعه و خسارت تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  // batch-14 kamyaran: drop maintenance#2 + deposit
  ['cities-batch-14.ts', ` و برای نگه داشتن ناوگان پرمصرفِ این محور، ${B('rental-equipment-maintenance-schedule', 'برنامه‌ریزی سرویس دوره‌ای تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  ['cities-batch-14.ts', ` و برای عمق برخورد با ودیعه و خسارت، ${B('rental-deposit-damage-management', 'مدیریت ودیعه و خسارت تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  // batch-14 bijar: drop roi#2 + guide
  ['cities-batch-14.ts', ` و برای اینکه بدانید در شهری با فصل کارِ کوتاه، چند دستگاه منطقی است، ${B('equipment-roi-capital-efficiency', 'بازگشت سرمایهٔ تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  ['cities-batch-14.ts', ` و برای دیدن همهٔ اهرم‌های این کسب‌وکار، ${B('rental-equipment-management-guide', 'راهنمای مدیریت تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  // batch-14 ghasr-shirin: drop 2nd digital-signature + multi-branch sentence
  ['cities-batch-14.ts', ` برای همین چرخه، ${B('rental-contract-digital-signature', 'امضای دیجیتال قرارداد اجاره')} را بخوانید و برای مدیریت چند شعبه در کرمانشاه و ایلام، ${B('multi-branch-rental-management', 'مدیریت چند شعبهٔ اجارهٔ تجهیزات')} را هم از دست ندهید.`, '.'],
  // batch-14 javanrud: drop maintenance+market sentence
  ['cities-batch-14.ts', ` برای چیدن این چرخه، ${B('rental-equipment-maintenance-schedule', 'برنامه‌ریزی سرویس دوره‌ای تجهیزات اجاره‌ای')} را بخوانید و برای دیدن اینکه اجاره در پهنه‌های ییلاقی چه شکلی سود می‌دهد، ${B('rental-business-iran-market', 'کسب‌وکار اجاره در بازار ایران')} را هم از دست ندهید.`, '.'],
  // batch-14 paveh: drop deposit+market sentence
  ['cities-batch-14.ts', ` برای عمق این چرخه، ${B('rental-deposit-damage-management', 'مدیریت ودیعه و خسارت تجهیزات اجاره‌ای')} را بخوانید و برای دیدن اینکه اجاره در مناطق گردشگری چه شکلی سود می‌دهد، ${B('rental-business-iran-market', 'کسب‌وکار اجاره در بازار ایران')} را هم از دست ندهید.`, '.'],
  // batch-14 sonqor: drop roi+calendar#2 sentence
  ['cities-batch-14.ts', ` برای همین حساب، ${B('equipment-roi-capital-efficiency', 'بازگشت سرمایهٔ تجهیزات اجاره‌ای')} را بخوانید و برای چیدن نوبت‌های موج درو، ${B('equipment-rental-calendar-reservations', 'تقویم رزرو تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  // batch-14 kangavar: drop deposit+market sentence
  ['cities-batch-14.ts', ` برای عمق این چرخه، ${B('rental-deposit-damage-management', 'مدیریت ودیعه و خسارت تجهیزات اجاره‌ای')} را بخوانید و برای دیدن اینکه اجاره در شهرهای محوری چه شکلی سود می‌دهد، ${B('rental-business-iran-market', 'کسب‌وکار اجاره در بازار ایران')} را هم از دست ندهید.`, '.'],
  // batch-15 tuyserkan: drop deposit+market sentence
  ['cities-batch-15.ts', ` برای عمق این چرخه، ${B('rental-deposit-damage-management', 'مدیریت ودیعه و خسارت تجهیزات اجاره‌ای')} را بخوانید و برای دیدن اینکه اجاره در شهرهای باغ‌خیز چه شکلی سود می‌دهد، ${B('rental-business-iran-market', 'کسب‌وکار اجاره در بازار ایران')} را هم از دست ندهید.`, '.'],
  // batch-15 asadabad: drop digital-signature+roi#2 sentence
  ['cities-batch-15.ts', ` برای همین چرخه، ${B('rental-contract-digital-signature', 'امضای دیجیتال قرارداد اجاره')} را بخوانید و برای اینکه بدانید چند دستگاه برای این محور منطقی است، ${B('equipment-roi-capital-efficiency', 'بازگشت سرمایهٔ تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
  // batch-16 mehran / khorramdarreh: drop market / roi
  ['cities-batch-16.ts', ` و برای چیدن قیمتِ اوجِ زیارتی، ${B('rental-business-iran-market', 'کسب‌وکار اجاره در بازار ایران')} را هم از دست ندهید.`, '.'],
  ['cities-batch-16.ts', ` و برای دیدن اینکه ناوگانِ فصلی چگونه محاسبه می‌شود، ${B('equipment-roi-capital-efficiency', 'بازگشت سرمایهٔ تجهیزات اجاره‌ای')} را هم از دست ندهید.`, '.'],
];
for (const [f, from, to] of blogFixes) replaceInFile(f, from, to, 1);

// batch-16 qeydar: remove roi lead-anchor (keep maintenance + calendar)
replaceInFile('cities-batch-16.ts',
  `برای همین محاسبه، ${B('equipment-roi-capital-efficiency', 'بازگشت سرمایهٔ تجهیزات اجاره‌ای')} را بخوانید و برای چیدن نوبتِ مزرعه‌ها، ${B('equipment-rental-calendar-reservations', 'مدیریت تقویم رزرو تجهیزات')}`,
  `برای همین محاسبه و برای چیدن نوبتِ مزرعه‌ها، ${B('equipment-rental-calendar-reservations', 'مدیریت تقویم رزرو تجهیزات')}`, 1);

// --- 3) batch-16 link swaps to allowed/own slugs ---
replaceInFile('cities-batch-16.ts', '<a href="/cities/abhar">ابهر</a>', '<a href="/cities/qeydar">قیدار</a>', 1);
replaceInFile('cities-batch-16.ts', '<a href="/cities/takestan">تاکستان</a>', '<a href="/cities/hashtgerd">هشتگرد</a>', 1);

// --- 4) batch-16 رنتال count 4 -> 3 ---
replaceInFile('cities-batch-16.ts',
  'و رنتال ساعت کارکرد و تاریخِ سرویس هر دستگاه را در پروندهٔ اش نگه می‌دارد.',
  'و ساعت کارکرد و تاریخِ سرویس هر دستگاه در پرونده‌اش ثبت و به‌موقع یادآوری می‌شود.', 1);
replaceInFile('cities-batch-16.ts',
  'رنتال هر پروژه را در پروندهٔ جدا نگه می‌دارد و سررسیدِ تحویل و برگشت را یادآوری می‌کند؛',
  'هر پروژه در پروندهٔ جدا نگه داشته و سررسیدِ تحویل و برگشتش یادآوری می‌شود؛', 1);

// --- 5) batch-16 word-count expansion: new h2 sections before final section ---
const sections = {
  'شروع در مهران': `<h2>چشمی که مرز را می‌بیند</h2>
<p>انبارهای گمرک و پارکینگ‌های کامیونِ مهران، شب‌ها پُر از بارِ گران‌بها می‌شوند و بیمه‌گذار، پیش از صدیدهٔ پوشش، نصبِ دوربینِ نظارتی را شرط کرده است؛ برای شرکت اجاره‌ای، این یعنی راسته‌ای از مشتریِ نهادی با قراردادِ نگهداریِ بلندمدت: نصبِ مرحله‌ای، سرویسِ دوره‌ای و تسویهٔ ماهانه. جادهٔ ایلام–مهران هم که آرام نمی‌گیرد؛ پمپ‌بنزین و رستوران و زائرسرا، هر کدام چند دوربین برای پارکینگ و سالن و انبار می‌خواهند و سفارش‌ها ریز اما بی‌وقفه‌اند. تقویمی که نصب و سرویس و قراردادِ هر مجموعه را کنار هم نشان دهد، فرقِ شرکتِ منظم و شرکتِ شلوغ است؛ گردشِ نقدِ ماهانه از همین راستهٔ به‌ظاهر کوچک، زمستانِ آرامِ مهران را پر نگه می‌دارد.</p>

`,
  'شروع در خرمدره': `<h2>سردابه‌هایی که دشت را تازه نگه می‌دارند</h2>
<p>سیب‌زمینیِ پاییزِ دشت، تا بهار باید جایی سرد و مطمئن بخوابد؛ سردابه‌های خرمدره و آبگیرهای روستاهای اطراف، فصلِ بی‌کاری نمی‌شناسند و همهٔ آن‌ها یک نگرانیِ مشترک دارند: قطعیِ برق. یک ساعتِ بی‌برقی در سردابهٔ پُر، یعنی خسارتی که با سودِ یک فصل جبران نمی‌شود؛ از همین‌جا، ژنراتورِ اضطراری با قراردادِ ماهانه و تستِ هفتگی، به بیمهٔ زندگیِ همین راسته بدل شده است. اجاره‌دهندهٔ هوشمند، ژنراتورها را با ثبتِ کارکرد و یادآوریِ خودکارِ سرویس مدیریت می‌کند و برای هر سردابه، پرونده‌ای با تاریخِ تست و تعویضِ فیلتر نگه می‌دارد؛ نتیجه، راسته‌ای است که قراردادش سالِ بعد هم بی‌چانه تمدید می‌شود.</p>

`,
  'شروع در قیدار': `<h2>زمستانی که ناوگان را می‌سنجد</h2>
<p>زمستانِ قیدار، از آبان با اولین برف شروع می‌شود و جادهٔ بیجار را تا اوایل فروردین گاه بسته می‌کند؛ دستگاهی که بی‌آماده‌سازی وارد این فصل شود، تا بهار در تعمیرگاه می‌ماند و بهار، دقیقاً همان فصلی است که همه‌چیز باید در دشت باشد. آماده‌سازیِ زمستانی یعنی ضدیخ و باتری و روغنِ مناسبِ سرما و بستنِ نوبتِ سرویس در مهر و آبان، پیش از آن‌که جاده سرد شود. شرکتی که این چرخه را با یادآوریِ خودکار و تاریخِ دقیق در پروندهٔ هر دستگاه اجرا کند، زمستان را با ناوگانِ سالم عبور می‌کند و اولین سفارشِ بهار را بی‌رقیب تحویل می‌گیرد؛ در بازاری که فصلِ کاری کوتاه است، همین دو هفته اختلاف، مرزِ سود و ضرر است.</p>

`,
  'شروع در آبیک': `<h2>صیفی‌ای که نباید گرم شود</h2>
<p>صیفی‌جاتِ دشتِ آبیک، تابستان به کرج و قزوین و تهران می‌رود و تا رسیدن به بازار باید در سردابه و کامیونِ سرد بماند؛ خنک‌کردنی که یک ساعت از دست بدهد، قیمتِ کل بار را می‌گیرد. از همین‌جا، برقِ پشتیبان برای سردابه‌های کوچک و بزرگِ حاشیهٔ شهر، کالای همیشگیِ شرکت‌های اجاره‌ای است؛ قراردادِ ماهانه، تستِ هفتگی و ثبتِ کارکرد، سه ستونِ همین راسته است. انبارهای آجر هم داستان تازه‌ای دارند؛ بیمه‌گذارِ این‌روزها نظارتِ تصویری را در پوشش شرط کرده و صاحبان کوره، به‌جای خریدِ دوربین برای هر انبار، اجارهٔ آن را با قراردادِ نگهداری ترجیح می‌دهند؛ سفارشِ ریز اما بی‌وقفه، همان چیزی است که زمستانِ شرکت را گرم نگه می‌دارد.</p>

`,
};
for (const [anchor, section] of Object.entries(sections)) {
  replaceInFile('cities-batch-16.ts', `<h2>${anchor}`, section + `<h2>${anchor}`, 1);
}

console.log(`\nDONE — ${totalEdits} edits applied`);
