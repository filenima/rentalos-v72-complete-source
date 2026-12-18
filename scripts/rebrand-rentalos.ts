// Rental OS — rebrand: تنظیمات برندینگ در دیتابیس به Rental OS تغییر می‌کند
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  const keys: Record<string, string> = {
    branding_app_name: "Rental OS",
    branding_site_name: "Rental OS | سیستم‌عامل مدیریت اجاره تجهیزات",
    branding_primary_color: "#0d9488",
    branding_domain: "rentalos.ir",
    branding_footer_text: "Rental OS — سیستم‌عامل مدیریت شرکت‌های اجاره تجهیزات",
    seo_meta_title: "Rental OS | نرم‌افزار مدیریت اجاره تجهیزات در ایران",
    seo_meta_description: "مدیریت تجهیزات، رزرو، قرارداد، ودیعه، تعمیرات و سودآوری هر دستگاه در یک پلتفرم ابری. مناسب شرکت‌های اجاره ماشین‌آلات ساختمانی، دوربین، ژنراتور و تجهیزات صنعتی.",
    seo_meta_keywords: "اجاره تجهیزات, نرم افزار اجاره, مدیریت اجاره, رزرو تجهیزات, قرارداد اجاره, اجاره ژنراتور, اجاره بالابر, اجاره دوربین, Rental OS, رنتال او اس",
    seo_og_title: "Rental OS — سیستم‌عامل مدیریت اجاره تجهیزات",
    seo_og_description: "بدون اکسل و تماس تلفنی؛ تقویم موجودی، قرارداد دیجیتال و محاسبه بهره‌وری سرمایه هر دستگاه",
  };
  for (const [key, value] of Object.entries(keys)) {
    await db.systemSettings.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
    console.log("✓", key);
  }
  console.log("REBRAND DONE");
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
