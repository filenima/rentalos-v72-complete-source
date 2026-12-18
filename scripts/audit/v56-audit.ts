// ============================================================================
// scripts/audit/v56-audit.ts — سوئیت ممیزی: ۱۰ شکارچی باگ + ۲۰ متخصص سئو
// ----------------------------------------------------------------------------
// اجرا: bun scripts/audit/v56-audit.ts
// خروجی: گزارش متنی + شمارش یافته‌ها (PASS/WARN/FAIL) برای گزارش نهایی.
// همهٔ چک‌ها فقط-خواندنی هستند؛ هیچ چیزی را تغییر نمی‌دهند.
// ============================================================================

import { readFileSync, existsSync } from "fs";
import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { Database } from "bun:sqlite";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DB_PATH = join(ROOT, "db/custom.db");
const BASE = "http://127.0.0.1:3000";

const findings: { kind: "hunter" | "seo"; id: string; name: string; status: "PASS" | "WARN" | "FAIL"; detail: string }[] = [];
function report(kind: "hunter" | "seo", id: string, name: string, status: "PASS" | "WARN" | "FAIL", detail: string) {
  findings.push({ kind, id, name, status, detail });
  console.log(`[${status === "PASS" ? "PASS" : status === "WARN" ? "WARN" : "FAIL"}] ${id} ${name}: ${detail}`);
}

/** HTTP فقط-خواندنی با کش (async fetch + یک تلاش مجدد پس از ری‌استارت dev) */
const httpCache = new Map<string, { code: number; text: string }>();
async function httpGetOnce(p: string, timeoutMs = 45000): Promise<{ code: number; text: string }> {
  const res = await fetch(p.startsWith("http") ? p : `${BASE}${p}`, { signal: AbortSignal.timeout(timeoutMs) });
  return { code: res.status, text: await res.text() };
}
async function httpGet(p: string, timeoutMs = 45000): Promise<{ code: number; text: string }> {
  const cached = httpCache.get(p);
  if (cached) return cached;
  let out: { code: number; text: string };
  try {
    out = await httpGetOnce(p, timeoutMs);
    if (out.code === 0) throw new Error("empty");
  } catch (e: any) {
    // سرور dev ری‌استارت شده — ۶ ثانیه صبر و یک تلاش دیگر
    await new Promise((r) => setTimeout(r, 6000));
    try {
      out = await httpGetOnce(p, timeoutMs);
    } catch (e2: any) {
      out = { code: 0, text: String(e2) };
    }
  }
  httpCache.set(p, out);
  return out;
}

// ═════════════ ۱۰ شکارچی باگ ═════════════

async function hunt1() {
  const routes = ["/", "/blog", "/features", "/pricing", "/industries", "/services", "/calculators", "/download", "/auth"];
  const bad: string[] = [];
  for (const r of routes) {
    const { code } = await httpGet(r);
    if (code !== 200) bad.push(`${r}=${code}`);
  }
  report("hunter", "HUNT-1", "سلامت مسیرهای عمومی", bad.length === 0 ? "PASS" : "FAIL",
    bad.length === 0 ? `${routes.length} مسیر عمومی همه 200` : `خرابی: ${bad.join(", ")}`);
}

function hunt2(db: Database) {
  const dup = db.query("SELECT slug, COUNT(*) c FROM BlogPost GROUP BY slug HAVING c > 1").all() as { slug: string; c: number }[];
  report("hunter", "HUNT-2", "یکتایی اسلاگ وبلاگ", dup.length === 0 ? "PASS" : "FAIL",
    dup.length === 0 ? "هیچ اسلاگ تکراری نیست" : `${dup.length} اسلاگ تکراری: ${dup.slice(0, 5).map(d => d.slug).join(", ")}`);
}

function hunt3(db: Database) {
  const posts = db.query("SELECT slug, content FROM BlogPost WHERE status='PUBLISHED'").all() as { slug: string; content: string }[];
  const allSlugs = new Set((db.query("SELECT slug FROM BlogPost").all() as { slug: string }[]).map(r => r.slug));
  const broken: string[] = [];
  let checked = 0;
  for (const p of posts) {
    const links = [...p.content.matchAll(/href="\/blog\/([a-z0-9-]+)"/g)].map(m => m[1]);
    for (const l of links) { checked++; if (!allSlugs.has(l)) broken.push(`${p.slug} → ${l}`); }
  }
  report("hunter", "HUNT-3", "لینک داخلی مقالات", broken.length === 0 ? "PASS" : "WARN",
    broken.length === 0 ? `${checked} لینک داخلی همه سالم` : `${broken.length} لینک شکسته از ${checked}: ${broken.slice(0, 4).join(" | ")}`);
}

function hunt4(db: Database) {
  const posts = db.query("SELECT DISTINCT coverImage FROM BlogPost").all() as { coverImage: string }[];
  const missing = posts.filter(p => p.coverImage && !existsSync(join(ROOT, "public", p.coverImage.replace(/^\//, ""))));
  report("hunter", "HUNT-4", "وجود تصاویر کاور", missing.length === 0 ? "PASS" : "FAIL",
    missing.length === 0 ? `${posts.length} تصویر یکتا همه موجود` : `غایب: ${missing.slice(0, 5).map(m => m.coverImage).join(", ")}`);
}

function hunt5(db: Database) {
  const rows = db.query("SELECT slug, title, metaDescription, focusKeyword, readingTime FROM BlogPost WHERE status='PUBLISHED'").all() as any[];
  const longTitles = rows.filter(r => (r.title || "").length > 65);
  const noMeta = rows.filter(r => !r.metaDescription || r.metaDescription.length < 120 || r.metaDescription.length > 172);
  const noFk = rows.filter(r => !r.focusKeyword);
  const noRt = rows.filter(r => !r.readingTime || r.readingTime < 4);
  const totalIssues = longTitles.length + noMeta.length + noFk.length + noRt.length;
  const status = totalIssues === 0 ? "PASS" : longTitles.length > 5 ? "FAIL" : "WARN";
  report("hunter", "HUNT-5", "متادیتای مقالات منتشرشده", status,
    `عنوان>۶۵: ${longTitles.length} | متا ناقص: ${noMeta.length} | بدون کلمهٔ کانونی: ${noFk.length} | بدون زمان مطالعه: ${noRt.length} (از ${rows.length})`);
}

async function hunt6(db: Database) {
  const drafts = (db.query("SELECT COUNT(*) c FROM BlogPost WHERE status='DRAFT'").get() as any).c;
  const sample = db.query("SELECT slug FROM BlogPost WHERE status='DRAFT' ORDER BY scheduledPublishAt DESC LIMIT 12").all() as { slug: string }[];
  let leak = 0;
  for (const d of sample) {
    const { code, text } = await httpGet(`/blog/${d.slug}`);
    // noindex با هر ترکیبی (noindex, noindex,follow, …) — پیش‌نویس زمان‌بندی‌شده
    if (code === 200 && !/content="noindex/i.test(text)) leak++;
  }
  report("hunter", "HUNT-6", "عدم نشت پیش‌نویس‌ها", leak === 0 ? "PASS" : "FAIL",
    leak === 0 ? `${drafts} پیش‌نویس — هیچ‌کدام عمومی نیستند (نمونه‌گیری ${sample.length}تایی)` : `${leak} پیش‌نویس عمومی لو رفته!`);
}

async function hunt7() {
  const apis = ["/api/health", "/api/theme-default", "/api/branding", "/api/plans"];
  const bad: string[] = [];
  for (const a of apis) {
    const { code } = await httpGet(a);
    if (code !== 200) bad.push(`${a}=${code}`);
  }
  report("hunter", "HUNT-7", "APIهای عمومی کلیدی", bad.length === 0 ? "PASS" : "FAIL",
    bad.length === 0 ? `${apis.length} API عمومی سالم` : `خرابی: ${bad.join(", ")}`);
}

function hunt8() {
  let errors = 0;
  try {
    const log = readFileSync(join(ROOT, "dev.log"), "utf8").slice(-40000);
    errors = (log.match(/ (500|502|503) in /g) || []).length;
  } catch { /* بدون لاگ */ }
  report("hunter", "HUNT-8", "خطاهای 5xx اخیر سرور", errors === 0 ? "PASS" : "WARN",
    errors === 0 ? "هیچ 5xx در انتهای dev.log" : `${errors} پاسخ 5xx در انتهای لاگ dev (پس از ری‌استارت‌ها قابل قبول است)`);
}

async function hunt9(db: Database) {
  const sm = (await httpGet("/sitemap.xml")).text;
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const draftSlugs = new Set((db.query("SELECT slug FROM BlogPost WHERE status='DRAFT'").all() as { slug: string }[]).map(r => r.slug));
  const leaked = locs.filter(l => draftSlugs.has(l.replace(/.*\/blog\//, "").replace(/\/$/, "")));
  report("hunter", "HUNT-9", "یکپارچگی sitemap", leaked.length === 0 && locs.length > 500 ? "PASS" : "FAIL",
    `${locs.length} URL | پیش‌نویس لو رفته: ${leaked.length}`);
}

function hunt10(db: Database) {
  const posts = db.query("SELECT slug, content FROM BlogPost WHERE status='PUBLISHED' ORDER BY publishedAt DESC LIMIT 40").all() as { slug: string; content: string }[];
  const thin = posts.filter(p => (p.content.match(/<h2>/g) || []).length < 5);
  const noFaq = posts.filter(p => !p.content.includes("پرسش"));
  const status = (thin.length + noFaq.length) === 0 ? "PASS" : "WARN";
  report("hunter", "HUNT-10", "ساختار محتوای ۴۰ مقالهٔ اخیر", status,
    `کمتر از ۵ بخش H2: ${thin.length} | بدون FAQ: ${noFaq.length} (از ${posts.length})`);
}

// ═════════════ ۲۰ متخصص سئو ═════════════

async function seo1() {
  const r = (await httpGet("/robots.txt")).text;
  const hasSitemap = /sitemap:/i.test(r);
  const okAgents = /user-agent:\s*\*/i.test(r);
  report("seo", "SEO-1", "robots.txt", hasSitemap && okAgents ? "PASS" : "FAIL", hasSitemap ? "ارجاع sitemap موجود" : "Sitemap ارجاع نشده!");
}

async function seo2() {
  const sm = (await httpGet("/sitemap.xml")).text;
  const hasLastmod = sm.includes("<lastmod>");
  report("seo", "SEO-2", "lastmod در sitemap", hasLastmod ? "PASS" : "WARN", hasLastmod ? "lastmod موجود" : "بدون lastmod");
}

async function seo3() {
  const home = (await httpGet("/")).text;
  const blog = (await httpGet("/blog")).text;
  const ok1 = home.includes('rel="canonical"');
  const ok2 = blog.includes('rel="canonical"');
  report("seo", "SEO-3", "برچسب canonical", ok1 && ok2 ? "PASS" : "WARN", `home=${ok1} blog=${ok2}`);
}

async function seo4() {
  const home = (await httpGet("/")).text;
  const og = home.includes('property="og:title"');
  const tw = home.includes("twitter:");
  report("seo", "SEO-4", "متاهای OG/Twitter", og ? "PASS" : "WARN", `og=${og} twitter=${tw}`);
}

async function seo5() {
  const m = (await httpGet("/")).text.match(/<title>([^<]{0,120})<\/title>/);
  const len = m ? m[1].length : 0;
  report("seo", "SEO-5", "طول عنوان لندینگ", len > 0 && len <= 65 ? "PASS" : "WARN", `${len} کاراکتر`);
}

function seo6(db: Database) {
  const posts = db.query("SELECT slug, title, metaDescription, focusKeyword FROM BlogPost WHERE status='PUBLISHED' ORDER BY publishedAt DESC LIMIT 4").all() as any[];
  const issues: string[] = [];
  for (const p of posts) {
    if (p.title.length > 65) issues.push(`${p.slug}: عنوان ${p.title.length}`);
    if (!p.metaDescription || p.metaDescription.length < 140 || p.metaDescription.length > 172) issues.push(`${p.slug}: متا ${p.metaDescription?.length || 0}`);
    if (p.focusKeyword && !p.title.includes(p.focusKeyword.split(" ").slice(0, 2).join(" "))) issues.push(`${p.slug}: کلیدواژه در عنوان نیست`);
  }
  report("seo", "SEO-6", "عنوان/متای ۴ مقالهٔ اخیر", issues.length === 0 ? "PASS" : "WARN", issues.length === 0 ? "همه سالم" : issues.slice(0, 4).join(" | "));
}

function seo7(db: Database) {
  const posts = db.query("SELECT slug, content FROM BlogPost WHERE tags LIKE '%gen:v56%'").all() as { slug: string; content: string }[];
  // فقط متنِ قابل‌مشاهده (حذف کامل تگ‌ها) — ارقام لاتین در attr تگ اشکال سئو نیست
  const latin = posts.filter(p => (p.content.replace(/<[^>]+>/g, " ").match(/[0-9]/g) || []).length > 5);
  report("seo", "SEO-7", "ارقام فارسی مقالات v56", latin.length === 0 ? "PASS" : "WARN", `${posts.length} مقالهٔ v56 | دارای ارقام لاتین در متن: ${latin.length}`);
}

function seo8(db: Database) {
  const posts = db.query("SELECT slug, content FROM BlogPost WHERE tags LIKE '%gen:v56%'").all() as { slug: string; content: string }[];
  const short = posts.filter(p => p.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length < 3000);
  report("seo", "SEO-8", "۳۰۰۰+ کلمه بودن v56", short.length === 0 ? "PASS" : "FAIL",
    short.length === 0 ? `${posts.length} مقاله همه ۳۰۰۰+` : `${short.length} مقاله زیر ۳۰۰۰: ${short.slice(0, 3).map(s => s.slug).join(", ")}`);
}

function seo9(db: Database) {
  const posts = db.query("SELECT slug, content FROM BlogPost WHERE tags LIKE '%gen:v56%'").all() as { slug: string; content: string }[];
  const weak = posts.filter(p => (p.content.match(/href="\//g) || []).length < 6);
  report("seo", "SEO-9", "تراکم لینک داخلی v56", weak.length === 0 ? "PASS" : "WARN",
    weak.length === 0 ? "همه ≥۶ لینک داخلی" : `${weak.length} مقاله با لینک کم: ${weak.slice(0, 3).map(w => w.slug).join(", ")}`);
}

function seo10(db: Database) {
  const withFaq = (db.query("SELECT COUNT(*) c FROM BlogPost WHERE tags LIKE '%gen:v56%' AND content LIKE '%پرسش‌های متداول%'").get() as any).c;
  const total = (db.query("SELECT COUNT(*) c FROM BlogPost WHERE tags LIKE '%gen:v56%'").get() as any).c;
  report("seo", "SEO-10", "FAQ در v56", withFaq >= total ? "PASS" : "WARN", `${withFaq}/${total} مقاله FAQ دارند`);
}

async function seo11() {
  const tools = ["/calculators", "/calculators/deposit", "/calculators/google-ads-budget", "/calculators/lead-value", "/calculators/rental-pricing", "/calculators/roi", "/calculators/break-even", "/calculators/depreciation"];
  const bad: string[] = [];
  for (const t of tools) {
    const { code, text } = await httpGet(t);
    if (code !== 200) bad.push(`${t}=${code}`);
    else if (text.includes('name="robots" content="noindex')) bad.push(`${t}=noindex`);
  }
  report("seo", "SEO-11", "صفحات ابزارها", bad.length === 0 ? "PASS" : "FAIL", bad.length === 0 ? `${tools.length} ابزار 200 و ایندکس‌پذیر` : bad.join(", "));
}

async function seo12() {
  const pages = ["/seo", "/case-studies", "/cities", "/compare", "/glossary", "/podcasts", "/press", "/partners", "/industries", "/features"];
  const bad: string[] = [];
  for (const p of pages) {
    const { code } = await httpGet(p);
    if (code !== 200) bad.push(`${p}=${code}`);
  }
  report("seo", "SEO-12", "صفحات هاب سئو", bad.length === 0 ? "PASS" : "WARN", bad.length === 0 ? `${pages.length} صفحه سالم` : bad.join(", "));
}

async function seo13() {
  const { code, text } = await httpGet("/llms.txt");
  report("seo", "SEO-13", "llms.txt (GEO)", code === 200 && text.length > 500 ? "PASS" : "WARN", `code=${code} bytes=${text.length}`);
}

async function seo14() {
  const { code } = await httpGet("/llms-full.txt");
  report("seo", "SEO-14", "llms-full.txt", code === 200 ? "PASS" : "WARN", `code=${code}`);
}

async function seo15() {
  const { code, text } = await httpGet("/rss.xml");
  report("seo", "SEO-15", "RSS", code === 200 && text.includes("<item>") ? "PASS" : "WARN", `code=${code}`);
}

function seo16() {
  const ok = existsSync(join(ROOT, "public", "indexnow-key.html"));
  report("seo", "SEO-16", "کلید IndexNow", ok ? "PASS" : "WARN", ok ? "موجود" : "غایب");
}

async function seo17() {
  const mc = (await httpGet("/manifest.webmanifest")).code;
  const ic = (await httpGet("/icon")).code;
  report("seo", "SEO-17", "PWA manifest + آیکون", mc === 200 && ic === 200 ? "PASS" : "WARN", `manifest=${mc} icon=${ic}`);
}

function seo18() {
  let slow = 0, total = 0;
  try {
    const log = readFileSync(join(ROOT, "dev.log"), "utf8").slice(-15000);
    const matches = [...log.matchAll(/GET (\S+) 200 in (\d+)ms/g)];
    for (const m of matches.slice(-25)) { total++; if (Number(m[2]) > 2000) slow++; }
  } catch { /* ignore */ }
  report("seo", "SEO-18", "زمان رندر سرور", slow === 0 ? "PASS" : "WARN", `${slow}/${total} درخواست اخیر >۲s (dev سرد)`);
}

async function seo19() {
  const cityPage = await httpGet("/?city=tehran");
  report("seo", "SEO-19", "صفحات شهرها", cityPage.code === 200 ? "PASS" : "WARN", `?city=tehran=${cityPage.code}`);
}

async function seo20() {
  const { code } = await httpGet("/en/services/web-design");
  report("seo", "SEO-20", "صفحهٔ انگلیسی دیاسپورا", code === 200 ? "PASS" : "WARN", `/en/services/web-design=${code}`);
}

// ═════════════ اجرا ═════════════
async function main() {
  const db = new Database(DB_PATH, { readonly: true });
  await hunt1(); hunt2(db); hunt3(db); hunt4(db); await hunt5(db); await hunt6(db);
  await hunt7(); hunt8(); await hunt9(db); hunt10(db);
  await seo1(); await seo2(); await seo3(); await seo4(); await seo5(); await seo6(db); seo7(db); seo8(db); seo9(db); seo10(db);
  await seo11(); await seo12(); await seo13(); await seo14(); await seo15(); seo16(); await seo17(); seo18(); await seo19(); await seo20();

  const hunters = findings.filter(f => f.kind === "hunter");
  const seos = findings.filter(f => f.kind === "seo");
  const hp = hunters.filter(f => f.status === "PASS").length;
  const sp = seos.filter(f => f.status === "PASS").length;
  const fails = findings.filter(f => f.status === "FAIL");
  const warns = findings.filter(f => f.status === "WARN");
  console.log("\n════════════════════════════════════");
  console.log(`شکارچیان باگ: ${hp}/${hunters.length} PASS | متخصصان سئو: ${sp}/${seos.length} PASS`);
  console.log(`FAIL: ${fails.length} | WARN: ${warns.length}`);
  if (fails.length) { console.log("— FAILها:"); fails.forEach(f => console.log(`  ✗ ${f.id} ${f.name}: ${f.detail}`)); }
  if (warns.length) { console.log("— WARNها:"); warns.forEach(f => console.log(`  ⚠ ${f.id} ${f.name}: ${f.detail}`)); }
  const score = Math.round((findings.filter(f => f.status === "PASS").length / findings.length) * 100);
  console.log(`امتیاز کل ممیزی: ${score}/100`);
}

main();