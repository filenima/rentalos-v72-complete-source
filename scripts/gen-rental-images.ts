// Rental OS — تولید تصاویر اختصاصی دامنه اجاره تجهیزات ( سپس AVIF )
import ZAI from "z-ai-web-dev-sdk";
import sharp from "sharp";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const OUT = "public/images";

const IMAGES: { file: string; prompt: string; size: string }[] = [
  {
    file: "rental-hero-fleet",
    prompt: "Modern fleet management dashboard on laptop screen showing equipment rental calendar with teal green accents, construction equipment silhouettes in background, bright clean office, professional photography, light theme, high quality, detailed",
    size: "1344x768",
  },
  {
    file: "rental-equipment-yard",
    prompt: "Well-organized equipment rental yard with generators, aerial work platforms and compressors in neat rows, golden hour lighting, professional industrial photography, clean modern facility, high quality",
    size: "1344x768",
  },
  {
    file: "rental-qr-scan",
    prompt: "Close-up of worker scanning QR code sticker on industrial generator with smartphone, tablet showing equipment details, teal accent UI, bright warehouse lighting, professional photography, high quality",
    size: "1024x1024",
  },
  {
    file: "rental-contract-sign",
    prompt: "Businessman signing digital rental contract on tablet with stylus, Persian-style modern office, documents and equipment photos on screen, warm professional lighting, teal accents, high quality photography",
    size: "1344x768",
  },
  {
    file: "rental-asset-roi",
    prompt: "Financial analytics dashboard showing ROI bars and profit charts for equipment fleet, teal and amber color scheme, laptop on modern desk, bright office, professional, high quality, detailed UI",
    size: "1344x768",
  },
  {
    file: "rental-camera-gear",
    prompt: "Professional cinema camera equipment and lighting gear organized in rental cases, camera lenses, film production equipment, clean studio, professional photography, high quality",
    size: "1024x1024",
  },
  {
    file: "rental-construction",
    prompt: "Construction machinery rental site with excavator and aerial platform, workers in safety helmets, blue sky, professional industrial photography, high quality",
    size: "1344x768",
  },
  {
    file: "rental-generator",
    prompt: "Industrial diesel generator and air compressor in modern rental warehouse, clean facility with organized equipment, professional photography, high quality",
    size: "1024x1024",
  },
  {
    file: "rental-event",
    prompt: "Event equipment rental warehouse with chairs, tables, lighting trusses and sound systems organized neatly, professional event production, bright warehouse, high quality photography",
    size: "1344x768",
  },
  {
    file: "rental-medical",
    prompt: "Modern medical equipment in clean hospital storage room, hospital beds and diagnostic devices, bright sterile lighting, professional healthcare photography, high quality",
    size: "1024x1024",
  },
  {
    file: "rental-maintenance",
    prompt: "Technician repairing industrial equipment in workshop, tools and parts on workbench, mechanical maintenance, professional photography, warm lighting, high quality",
    size: "1344x768",
  },
  {
    file: "rental-delivery",
    prompt: "Delivery truck loading rental equipment with forklift, logistics yard, organized loading process, professional industrial photography, daylight, high quality",
    size: "1344x768",
  },
];

async function main() {
  const zai = await ZAI.create();
  if (!existsSync(OUT)) await mkdir(OUT, { recursive: true });

  for (const img of IMAGES) {
    const pngPath = `${OUT}/${img.file}.png`;
    const avifPath = `${OUT}/${img.file}.avif`;
    if (existsSync(avifPath)) {
      console.log("skip (exists):", img.file);
      continue;
    }
    try {
      const res = await zai.images.generations.create({ prompt: img.prompt, size: img.size as never });
      const buf = Buffer.from(res.data[0].base64, "base64");
      await writeFile(pngPath, buf);
      // AVIF — کیفیت ۵۰ مثل بقیه تصاویر پروژه
      await sharp(pngPath).avif({ quality: 50, effort: 4 }).toFile(avifPath);
      const { unlink } = await import("node:fs/promises");
      await unlink(pngPath); // PNG موقت حذف — فقط AVIF می‌ماند
      console.log("✓", img.file, ".avif");
    } catch (e) {
      console.error("✗", img.file, (e as Error).message);
    }
  }
  console.log("DONE");
}
main().catch((e) => { console.error(e); process.exit(1); });
