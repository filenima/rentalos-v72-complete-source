/**
 * scripts/gen-icons.mjs — تولید کامل ست آیکون Rental OS
 * ============================================================
 * رفع باگ «لوگوی قدیمی (Z / هوش‌حساب) روی سرور و گوگل»:
 * فایل‌های استاتیک public/favicon.ico و icon-*.png و logo.svg هنوز
 * لوگوی برند قدیمی بودند. این اسکریپت کل ست را با نشان جدید
 * Rental OS (تقویم + تیک کهربایی) بازتولید می‌کند.
 *
 * اجرا: bun scripts/gen-icons.mjs
 */
import sharp from "sharp";
import { writeFileSync } from "fs";

const OUT = "public";

/* ---------- نشان پایه (512 viewBox) — تقویم + تیک، بدون فونت ---------- */
function markSVG({ safe = false } = {}) {
  // safe: نسخهٔ maskable (mark کوچک‌تر در ناحیهٔ امن 80%)
  const s = safe ? 0.66 : 1;
  const cx = 256;
  const scale = `translate(${cx} ${cx}) scale(${s}) translate(${-cx} ${-cx})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="tile" x1="0.06" y1="0.02" x2="0.94" y2="0.98">
      <stop offset="0" stop-color="#34d399"/>
      <stop offset="0.45" stop-color="#10b981"/>
      <stop offset="0.75" stop-color="#0d9488"/>
      <stop offset="1" stop-color="#115e59"/>
    </linearGradient>
    <radialGradient id="top" cx="0.3" cy="0.08" r="0.8">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.25"/>
      <stop offset="0.6" stop-color="#ffffff" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="amber" x1="0" y1="0" x2="0.9" y2="1">
      <stop offset="0" stop-color="#fde68a"/>
      <stop offset="0.5" stop-color="#fbbf24"/>
      <stop offset="1" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <g transform="${scale}">
    <rect x="26" y="26" width="460" height="460" rx="112" fill="url(#tile)"/>
    <rect x="26" y="26" width="460" height="460" rx="112" fill="url(#top)"/>
    <!-- بدنهٔ تقویم -->
    <rect x="136" y="150" width="240" height="224" rx="48" fill="none" stroke="#ffffff" stroke-width="26" stroke-linecap="round"/>
    <!-- حلقه‌های تقویم -->
    <path d="M198 118 v44" stroke="#ffffff" stroke-width="26" stroke-linecap="round"/>
    <path d="M314 118 v44" stroke="#ffffff" stroke-width="26" stroke-linecap="round"/>
    <!-- خط جداکنندهٔ سر تقویم -->
    <path d="M136 226 h240" stroke="#ffffff" stroke-width="18" stroke-linecap="round" opacity="0.85"/>
    <!-- تیک کهربایی -->
    <path d="M206 300 l44 44 l86 -92" fill="none" stroke="url(#amber)" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- ستارهٔ کوچک (اسپارک برند) -->
    <path d="M418 116 c7 17 18 28 35 35 c-17 7 -28 18 -35 35 c-7 -17 -18 -28 -35 -35 c17 -7 28 -18 35 -35 z" fill="#fbbf24" fill-opacity="0.95"/>
  </g>
</svg>`;
}

/* ---------- ICO builder: PNG-entries داخل ظرف ICO ---------- */
function buildIco(pngs /* Array<{size, buf}> */) {
  const count = pngs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(count, 4);
  const entries = [];
  let offset = 6 + 16 * count;
  for (const { size, buf } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2); // colors
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); // planes
    e.writeUInt16LE(32, 6); // bpp
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.buf)]);
}

/* ---------- اجرا ---------- */
const base = Buffer.from(markSVG());
const safe = Buffer.from(markSVG({ safe: true }));

async function png(buf, size, file) {
  const out = await sharp(buf).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(`${OUT}/${file}`, out);
  console.log(`✓ ${file} (${(out.length / 1024).toFixed(1)}KB)`);
  return { size, buf: out };
}

const p16 = await png(base, 16, "icon-16-tmp.png");
const p32 = await png(base, 32, "icon-32-tmp.png");
const p48 = await png(base, 48, "icon-48-tmp.png");
await png(base, 180, "apple-touch-icon.png");
const p192 = await png(base, 192, "icon-192.png");
await png(base, 512, "icon-512.png");
await png(safe, 192, "icon-192-maskable.png");
await png(safe, 512, "icon-512-maskable.png");

// favicon.ico: 16+32+48
const ico = buildIco([p16, p32, p48]);
writeFileSync(`${OUT}/favicon.ico`, ico);
console.log(`✓ favicon.ico (${(ico.length / 1024).toFixed(1)}KB)`);

// logo.svg — برای JSON-LD (Organization.logo)
writeFileSync(`${OUT}/logo.svg`, base);
console.log(`✓ logo.svg`);

// icon-32.svg و apple-touch-icon.svg — همان نشان
writeFileSync(`${OUT}/icon-32.svg`, base);
writeFileSync(`${OUT}/apple-touch-icon.svg`, base);
console.log("✓ icon-32.svg + apple-touch-icon.svg");

// پاک‌سازی فایل موقت
import { unlinkSync } from "fs";
for (const f of ["icon-16-tmp.png", "icon-32-tmp.png", "icon-48-tmp.png"]) {
  try { unlinkSync(`${OUT}/${f}`); } catch {}
}
console.log("\n✅ ست آیکون جدید Rental OS تولید شد.");
