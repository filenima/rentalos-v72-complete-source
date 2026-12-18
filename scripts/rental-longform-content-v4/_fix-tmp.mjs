// One-off fix script for typos in batch-4.ts
import fs from "fs";

const FILE = "/home/z/my-project/scripts/rental-longform-content-v4/batch-4.ts";
let src = fs.readFileSync(FILE, "utf8");
const lines = src.split("\n");

// Fix line with mixed-script garbage (Cyrillic mn) — replace whole line
const idx = lines.findIndex((l) => l.includes("فرسودگی و عیب فنی تدریجی"));
if (idx >= 0 && !lines[idx].includes("پوشش‌پذیر نیست")) {
  lines[idx] =
    "<tr><td>فرسودگی و عیب فنی تدریجی</td><td>خارج از پوشش</td><td>پوشش‌پذیر نیست؛ نگهداری پیشگیرانه</td></tr>";
}
src = lines.join("\n");

const fixes = [
  ["خسارت ناشی از بی‌محلی در انبارداری", "خسارت ناشی از بی‌توجهی در انبارداری"],
  ["خسارت‌ای که قلم قابل شناسایی نداشته باشد", "خسارتی که قلم قابل شناسایی نداشته باشد"],
  ["ودیعه_partial", "ودیعه جزئی"],
  ["تایید حساب باناری سازمانی", "تایید حساب بانکی سازمانی"],
  ["برای هر چشمه، کد رهگیری", "برای هر برگ چک، کد رهگیری"],
  ["به‌ندت با ابزار و چهره خشن", "به‌ندرت با ابزار و چهره خشن"],
  ["کلاهبرداری به‌ندت ناگهانی", "کلاهبرداری به‌ندرت ناگهانی"],
  ["اثبات موجودیت و وضعت<", "اثبات موجودیت و وضعیت<"],
  ["با این جدید بسنجید", "با این جدول بسنجید"],
  ["بای‌پس فرآیند توسط کارشناس آشنا", "دور زدن فرآیند توسط کارشناس آشنا"],
  ["روایت اول، شرکتی اجاره ابزار", "روایت اول، از یک شرکت اجاره ابزار"],
  ["سفارش شانزده‌م‌شبه شما را غافلگیر نکند", "سفارش لحظه آخری شما را غافلگیر نکند"],
];

let applied = 0;
for (const [from, to] of fixes) {
  if (src.includes(from)) {
    src = src.split(from).join(to);
    applied++;
  } else {
    console.log("NOT FOUND:", from);
  }
}
fs.writeFileSync(FILE, src, "utf8");
console.log("fixes applied:", applied);
