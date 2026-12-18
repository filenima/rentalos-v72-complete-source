// Rental OS v3 — تولید ۱۰ تصویر اختصاصی جدید برای مقالات بلند (سپس AVIF)
// اجرا: bun scripts/gen-rental-images-v3.ts
import ZAI from "z-ai-web-dev-sdk";
import sharp from "sharp";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const OUT = "public/images";

const IMAGES: { file: string; prompt: string; size: string }[] = [
  {
    file: "rental-crane-truck",
    prompt: "Yellow truck-mounted crane (kamyon-dra) lifting industrial equipment at a construction site in Iran, operator in safety vest guiding load, bright daylight, professional industrial photography, clean modern composition, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-excavator",
    prompt: "Modern crawler excavator digging at urban construction site, dust in golden hour light, wheel loader in background, professional heavy machinery photography, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-led-screen",
    prompt: "Large outdoor LED screen displaying vibrant abstract teal and amber graphics at evening event venue, stage truss and lighting around, crowd silhouettes, professional event photography, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-conference",
    prompt: "Professional conference hall with AV setup: projector screen, speaker podium with microphones, ambient stage lighting in teal tones, rows of empty chairs, professional event photography, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-laptops",
    prompt: "Row of modern laptops neatly arranged on desks in bright office, clean corporate IT equipment rental inventory, soft daylight, shallow depth of field, professional photography, high quality",
    size: "1344x768",
  },
  {
    file: "rental-coffee",
    prompt: "Professional two-group espresso coffee machine on wooden cafe counter, barista hands preparing latte art, warm ambient lighting, steam rising, professional cafe photography, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-medical-home",
    prompt: "Bright home care bedroom setup: hospital bed with clean white linens, oxygen concentrator machine beside, wheelchair folded in corner, soft daylight through window, caring atmosphere, professional medical photography, high quality",
    size: "1344x768",
  },
  {
    file: "rental-toilet-trailer",
    prompt: "Clean modern mobile toilet and shower trailer unit parked at outdoor event site, blue sky, temporary fencing, professional portable sanitation photography, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-drone",
    prompt: "Professional camera drone quadcopter hovering at golden hour over agricultural fields, pilot with remote controller in foreground silhouette, cinematic photography, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-agriculture",
    prompt: "Modern tractor with farm implements working in golden wheat field at sunset, dust trail, wide agricultural landscape, professional farming photography, high quality, detailed",
    size: "1344x768",
  },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  const zai = await ZAI.create();
  let done = 0;
  for (const img of IMAGES) {
    const avifPath = `${OUT}/${img.file}.avif`;
    if (existsSync(avifPath)) {
      console.log(`↷ exists, skip: ${img.file}`);
      done++;
      continue;
    }
    try {
      const res = await zai.images.generations.create({ prompt: img.prompt, size: img.size });
      const b64 = res?.data?.[0]?.base64;
      if (!b64) throw new Error("empty base64");
      const pngBuf = Buffer.from(b64, "base64");
      const avifBuf = await sharp(pngBuf).avif({ quality: 62, effort: 4 }).toBuffer();
      await writeFile(avifPath, avifBuf);
      done++;
      console.log(`✓ ${img.file}.avif (${Math.round(avifBuf.length / 1024)}KB)`);
    } catch (e) {
      console.error(`✗ ${img.file}: ${(e as Error).message}`);
    }
  }
  console.log(`\n${done}/${IMAGES.length} images ready.`);
}

main();
