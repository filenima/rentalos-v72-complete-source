/**
 * convert-landing-avif — نگهبان AVIF لندینگ (W1-c)
 * ===========================================================================
 * مالک خواسته همهٔ تصاویر سایت AVIF باشند. این اسکریپت idempotent است:
 * برای هر تصویر لندینگ در public/images که نسخهٔ .avif ندارد، از روی
 * .webp می‌سازد (sharp، کیفیت 62، تلاش 5). اگر .avif موجود باشد فقط
 * گزارش می‌دهد. اجرا:  bun scripts/convert-landing-avif.ts
 */
import sharp from "sharp";
import { existsSync, statSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";

const IMAGES_DIR = path.join(process.cwd(), "public", "images");

/** تصاویر کلیدی لندینگ v6 — بقیهٔ پوشه هم بررسی می‌شوند */
const LANDING_KEYS = [
  "landing-hero-v4",
  "landing-hero-tablet-v4",
  "landing-hero-cinematic",
  "cta-events-v4",
  "cta-warehouse",
];

async function main() {
  const files = (await readdir(IMAGES_DIR)).filter(
    (f) => /\.(webp|png|jpe?g)$/i.test(f)
  );
  const report: { name: string; status: "already-avif" | "converted" | "skipped" }[] = [];

  for (const file of files) {
    const ext = path.extname(file);
    const base = path.join(IMAGES_DIR, path.basename(file, ext));
    const avif = `${base}.avif`;

    if (existsSync(avif) && statSync(avif).size > 0) {
      report.push({ name: path.basename(avif), status: "already-avif" });
      continue;
    }
    // فقط تصاویر مرتبط به لندینگ را تبدیل کن (کلیدواژه‌ها) — بقیه گزارش شوند
    const isLanding =
      LANDING_KEYS.some((k) => file.startsWith(k)) ||
      /^(hero-|cta-|rental-|landing-)/i.test(file);
    if (!isLanding) {
      report.push({ name: file, status: "skipped" });
      continue;
    }
    try {
      await sharp(path.join(IMAGES_DIR, file))
        .avif({ quality: 62, effort: 5 })
        .toFile(avif);
      report.push({ name: `${path.basename(avif)} ← ${file}`, status: "converted" });
    } catch (err) {
      console.error(`✗ ${file}:`, (err as Error).message);
    }
  }

  const converted = report.filter((r) => r.status === "converted");
  const already = report.filter((r) => r.status === "already-avif");
  console.log(`AVIF report: ${already.length} already present, ${converted.length} converted.`);
  if (converted.length) converted.forEach((r) => console.log("  +", r.name));
  const landingMissing = LANDING_KEYS.filter(
    (k) => !existsSync(path.join(IMAGES_DIR, `${k}.avif`))
  );
  if (landingMissing.length) {
    console.error("MISSING landing AVIF:", landingMissing);
    process.exit(1);
  }
  console.log("All landing-critical images are AVIF ✔");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
