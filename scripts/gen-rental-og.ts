import ZAI from "z-ai-web-dev-sdk";
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

async function main() {
  const zai = await ZAI.create();
  const res = await zai.images.generations.create({
    prompt: "Wide social media banner for 'Rental OS' equipment rental management software: modern flat illustration of dashboard with calendar, equipment icons (generator, crane, camera), teal green (#0d9488) and amber color scheme on clean white background, professional SaaS branding style, minimal, high quality",
    size: "1152x864" as never,
  });
  const buf = Buffer.from(res.data[0].base64, "base64");
  await writeFile("public/og-rental-raw.png", buf);
  // برش دقیق 1200x630 برای OG
  await sharp("public/og-rental-raw.png")
    .resize(1200, 630, { fit: "cover", position: "centre" })
    .png({ quality: 90 })
    .toFile("public/og-image.png");
  const { unlink } = await import("node:fs/promises");
  await unlink("public/og-rental-raw.png");
  console.log("OG image replaced ✓");
}
main().catch((e) => { console.error(e); process.exit(1); });
