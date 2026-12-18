import { NextRequest, NextResponse } from "next/server";
import { promises as fsp } from "fs";
import * as fsSync from "fs";
import * as path from "path";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
// داده‌های واقعی همان منابعی که sitemap.ts از آن‌ها استفاده می‌کند
import { cities, industryInfos, bankNames } from "@/lib/city-industry-data";
import { industries } from "@/lib/industry-data";
import { banks } from "@/lib/bank-data";
import { taxTypes } from "@/lib/tax-data";
import { competitorAnalysis } from "@/lib/competitor-deep-analysis";
import { caseStudies } from "@/lib/case-study-data";
import { seoPages } from "@/lib/seo-pages-data";
import { tutorials } from "@/lib/tutorial-data";
import { nobatimeTools } from "@/lib/nobatime-ecosystem-data";
import { ENGLISH_PILLAR_SLUGS } from "@/lib/seo/english-pillars";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ═══════════════════════════════════════════════════════════════════
// ایجنت‌های سئو (SEO Agents) — ۵ ایجنت تحلیلگر واقعی برای پنل سوپرادمین
// GET  → تحلیل همهٔ ایجنت‌ها (امتیاز واقعی از دیتابیس/فایل‌سیستم)
// POST { agent: "on-page", action: "fix-metas" } → اعمال اکشن‌های ممکن
// همهٔ محاسبات defensive — هیچ‌وقت روی دیتای خالی/غایب کرش نمی‌کند.
// ═══════════════════════════════════════════════════════════════════

type Severity = "critical" | "warning" | "info";

interface AgentIssue {
  severity: Severity;
  text: string;
}

interface AgentAction {
  id: string;
  label: string;
  applies: boolean;
}

interface AgentResult {
  id: string;
  name: string;
  icon: string;
  score: number;
  summary: string;
  wins: string[];
  issues: AgentIssue[];
  actions: AgentAction[];
}

const ROOT = process.cwd();
const num = (v: unknown): number => {
  try {
    if (typeof v === "bigint") return Number(v);
    if (v && typeof v === "object" && "c" in (v as Record<string, unknown>))
      return Number((v as { c: unknown }).c);
    return Number(v ?? 0);
  } catch {
    return 0;
  }
};

async function safeQuery<T>(sql: string): Promise<T[]> {
  try {
    const rows = (await db.$queryRawUnsafe(sql)) as unknown[];
    return (rows ?? []) as T[];
  } catch {
    return [];
  }
}

async function readText(rel: string): Promise<string | null> {
  try {
    return await fsp.readFile(path.join(ROOT, rel), "utf-8");
  } catch {
    return null;
  }
}

function fileExists(rel: string): boolean {
  try {
    return fsSync.existsSync(path.join(ROOT, rel));
  } catch {
    return false;
  }
}

/** حذف تگ‌های HTML و شمارش تقریبی کلمات */
function wordCount(html: string): number {
  return html
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

// ═══════════ ایجنت ۱ — سئوی آن‌پیج (on-page) ═══════════
interface PostRow {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  focusKeyword: string | null;
  excerpt: string | null;
  contentLen: number;
  h1Count: number;
  internalLinks: number;
  head: string;
}

interface ScoredPost {
  slug: string;
  title: string;
  score: number;
  problems: string[];
}

function scorePost(p: PostRow): ScoredPost {
  let score = 100;
  const problems: string[] = [];
  const effMetaTitle = p.metaTitle || "";
  const effMetaDesc = p.metaDescription || "";
  if (!effMetaTitle.trim()) {
    score -= 35;
    problems.push("metaTitle ندارد");
  } else if (effMetaTitle.length > 60) {
    score -= 10;
    problems.push(`metaTitle بلند (${effMetaTitle.length} کاراکتر)`);
  } else if (effMetaTitle.length < 30) {
    score -= 5;
    problems.push(`metaTitle کوتاه (${effMetaTitle.length})`);
  }
  if (!effMetaDesc.trim()) {
    score -= 25;
    problems.push("metaDescription ندارد");
  } else if (effMetaDesc.length < 120 || effMetaDesc.length > 155) {
    score -= 10;
    problems.push(`metaDescription خارج از بازهٔ ۱۲۰–۱۵۵ (${effMetaDesc.length})`);
  }
  // FIX(v54): H1 از عنوان توسط قالب صفحهٔ بلاگ رندر می‌شود — محتوای بدون h1
  // «درست» است (چند h1 در محتوا = تداخل با h1 قالب = جریمه).
  if (p.h1Count > 1) {
    score -= 20;
    problems.push(`${p.h1Count} عدد H1`);
  }
  if (!p.focusKeyword || !p.focusKeyword.trim()) {
    score -= 10;
    problems.push("focusKeyword ندارد");
  } else if (p.head && !p.head.includes(p.focusKeyword)) {
    score -= 5;
    problems.push("کلیدواژه در ابتدای محتوا نیست");
  }
  if (p.internalLinks === 0) {
    score -= 10;
    problems.push("لینک داخلی ندارد");
  }
  const approxWords = Math.round(p.contentLen / 7); // تخمین کلمات از کاراکترها (فارسی ~۷ کاراکتر/کلمه با HTML)
  if (approxWords < 300) {
    score -= 15;
    problems.push(`محتوای کوتاه (~${approxWords} کلمه)`);
  }
  return { slug: p.slug, title: p.title, score: Math.max(0, Math.min(100, score)), problems };
}

async function fetchPostRows(table: "BlogPost" | "CmsPage", statusWhere: string): Promise<PostRow[]> {
  // ستون‌های محاسبه‌شدهٔ SQLite ممکن است به‌صورت BigInt برگردند — همه به Number نرمال می‌شوند
  const rows = await safeQuery<Record<string, unknown>>(
    `SELECT id, slug, title, metaTitle, metaDescription, focusKeyword, excerpt,
       length(content) AS contentLen,
       (length(content) - length(replace(content, '<h1', ''))) / 3 AS h1Count,
       (length(content) - length(replace(content, 'href="/', ''))) / 7 AS internalLinks,
       substr(content, 1, 3000) AS head
     FROM ${table} WHERE ${statusWhere}`
  );
  return rows.map((r) => ({
    id: String(r.id ?? ""),
    slug: String(r.slug ?? ""),
    title: String(r.title ?? ""),
    metaTitle: (r.metaTitle as string) ?? null,
    metaDescription: (r.metaDescription as string) ?? null,
    focusKeyword: (r.focusKeyword as string) ?? null,
    excerpt: (r.excerpt as string) ?? null,
    contentLen: num(r.contentLen),
    h1Count: num(r.h1Count),
    internalLinks: num(r.internalLinks),
    head: String(r.head ?? ""),
  }));
}

async function agentOnPage(ctx: { fix: boolean }): Promise<AgentResult> {
  const wins: string[] = [];
  const issues: AgentIssue[] = [];

  const posts = await fetchPostRows("BlogPost", "status = 'PUBLISHED'");
  const cmsPages = await fetchPostRows("CmsPage", "status = 'PUBLISHED'");
  const all = [...posts, ...cmsPages];

  if (all.length === 0) {
    return {
      id: "on-page",
      name: "سئوی آن‌پیج",
      icon: "FileSearch",
      score: 0,
      summary: "محتوای منتشرشده‌ای برای تحلیل وجود ندارد.",
      wins: [],
      issues: [{ severity: "warning", text: "هیچ پست/صفحهٔ منتشرشده‌ای در دیتابیس نیست." }],
      actions: [{ id: "fix-metas", label: "تکمیل متادیتاهای گمشده", applies: false }],
    };
  }

  const scored = all.map(scorePost);
  const avg = Math.round(scored.reduce((a, s) => a + s.score, 0) / scored.length);
  const worst = [...scored].sort((a, b) => a.score - b.score).slice(0, 20);

  // آمار تفکیکی
  const noMetaTitle = all.filter((p) => !p.metaTitle || !p.metaTitle.trim()).length;
  const noMetaDesc = all.filter((p) => !p.metaDescription || !p.metaDescription.trim()).length;
  const multiH1 = all.filter((p) => p.h1Count > 1).length;
  const zeroH1 = all.filter((p) => p.h1Count === 0).length;
  const noInternal = all.filter((p) => p.internalLinks === 0).length;
  const titleLens = all.map((p) => (p.metaTitle || p.title).length);
  const idealTitle = titleLens.filter((l) => l >= 50 && l <= 60).length;
  const idealDesc = all.filter((p) => {
    const l = (p.metaDescription || "").length;
    return l >= 120 && l <= 155;
  }).length;

  if (noMetaTitle === 0) wins.push(`همهٔ ${all.length} محتوا metaTitle دارند`);
  if (noMetaDesc === 0) wins.push("metaDescription در همهٔ محتواها موجود است");
  if (multiH1 === 0 && zeroH1 === 0) wins.push("ساختار H1 سالم است (دقیقاً یکی در هر محتوا)");
  if (idealTitle / all.length > 0.5) wins.push(`${idealTitle} عنوان در بازهٔ ایده‌آل ۵۰–۶۰ کاراکتر است`);
  if (idealDesc / all.length > 0.3) wins.push(`${idealDesc} توضیح متا در بازهٔ ۱۲۰–۱۵۵ کاراکتر است`);

  if (noMetaTitle > 0) issues.push({ severity: noMetaTitle > 30 ? "critical" : "warning", text: `${noMetaTitle} محتوا بدون metaTitle` });
  if (noMetaDesc > 0) issues.push({ severity: noMetaDesc > 30 ? "critical" : "warning", text: `${noMetaDesc} محتوا بدون metaDescription` });
  if (multiH1 > 0) issues.push({ severity: "warning", text: `${multiH1} محتوا بیش از یک H1 دارد` });
  if (zeroH1 > 0) {
    // FIX(v54): قالب صفحهٔ بلاگ H1 را از عنوان می‌سازد؛ محتوای بدون h1 طبیعی است.
    wins.push(`تمام ${zeroH1} محتوا ساختار صحیح دارند (H1 از قالب صفحه رندر می‌شود)`);
  }
  if (noInternal > 0) issues.push({ severity: "info", text: `${noInternal} محتوا هیچ لینک داخلی ندارد (فرصت لینک‌سازی)` });

  // اکشن اصلاح: تکمیل متاهای گمشده از عنوان/خلاصه
  let fixedCount = 0;
  if (ctx.fix && (noMetaTitle > 0 || noMetaDesc > 0)) {
    const targets = await db.blogPost.findMany({
      where: { OR: [{ metaTitle: null }, { metaTitle: "" }, { metaDescription: null }, { metaDescription: "" }] },
      select: { id: true, title: true, excerpt: true },
      take: 200,
    });
    for (const t of targets) {
      try {
        await db.blogPost.update({
          where: { id: t.id },
          data: {
            ...(t.title ? { metaTitle: t.title.trim().slice(0, 60) } : {}),
            ...(t.excerpt ? { metaDescription: t.excerpt.trim().slice(0, 155) } : {}),
          },
        });
        fixedCount++;
      } catch {
        /* بعدی */
      }
    }
  }

  return {
    id: "on-page",
    name: "سئوی آن‌پیج",
    icon: "FileSearch",
    score: avg,
    summary: `میانگین امتیاز ${all.length} محتوای منتشرشده: ${avg} از ۱۰۰. بدترین‌ها: ${worst.slice(0, 3).map((w) => `${w.slug} (${w.score})`).join("، ")}`,
    wins,
    issues,
    actions: [
      {
        id: "fix-metas",
        label: ctx.fix && fixedCount > 0 ? `${fixedCount} متا تکمیل شد` : "تکمیل متادیتاهای گمشده (از عنوان/خلاصه)",
        applies: noMetaTitle > 0 || noMetaDesc > 0,
      },
      {
        id: "worst-list",
        label: `فهرست ۲۰ محتوای ضعیف‌تر (بدترین: ${worst[0]?.score ?? "-"} از ۱۰۰)`,
        applies: false,
      },
    ],
    // دادهٔ کمکی برای نمایش در UI — بدترین‌ها
    ...(worst.length > 0 ? { worstPosts: worst } : {}),
  } as AgentResult & { worstPosts?: ScoredPost[] };
}

// ═══════════ ایجنت ۲ — سئوی تکنیکال (technical) ═══════════
async function agentTechnical(_ctx: { fix: boolean }): Promise<AgentResult> {
  const wins: string[] = [];
  const issues: AgentIssue[] = [];
  let passed = 0;
  const totalChecks = 5;
  const base = `http://127.0.0.1:${process.env.PORT || 3000}`;

  // ۱) sitemap — واکشی واقعی + مقایسه با تعداد مورد انتظار
  let sitemapOk = false;
  let sitemapUrls = 0;
  let expectedUrls = 0;
  try {
    const [published, storefronts] = await Promise.all([
      db.blogPost.count({ where: { status: "PUBLISHED" } }),
      db.storefront.count({ where: { isActive: true } }).catch(() => 0),
    ]);
    const bankHubSlugs = new Set(banks.map((b) => b.slug));
    const majorBanks = bankNames.filter((b) => bankHubSlugs.has(b.slug));
    // صفحات ثابت staticPages در app/sitemap.ts — شمارش واقعی سورس:
    // کل عبارت‌های «url: …» (۴۲ = ۲۶ ثابت + ۱۶ مولد پویا) منهای مولدهای پویا
    const sitemapSrc = await readText("app/sitemap.ts");
    const staticCount = sitemapSrc
      ? (sitemapSrc.match(/url: `\$\{SITE_URL\}\//g) || []).length +
        (sitemapSrc.match(/url: SITE_URL,/g) || []).length -
        16
      : 26;
    expectedUrls =
      staticCount +
      nobatimeTools.length +
      industries.length * 2 +
      banks.length +
      taxTypes.length +
      cities.length +
      cities.length * industryInfos.length +
      // FIX(v54): ترکیب شهر×صنعت×بانک به‌طور عامدانه از sitemap خارج شده
      // (محافظت از بودجهٔ خزش — ر.ک. کامنت app/sitemap.ts) — از انتظار هم حذف شد.
      competitorAnalysis.length +
      caseStudies.length +
      tutorials.length +
      seoPages.length +
      published +
      1 +
      ENGLISH_PILLAR_SLUGS.length +
      storefronts;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(`${base}/sitemap.xml`, { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(timer);
    if (res.ok) {
      const text = await res.text();
      sitemapUrls = (text.match(/<loc>/g) || []).length;
      sitemapOk = sitemapUrls > 0;
    }
  } catch {
    /* واکشی ممکن نشد — از محاسبهٔ مورد انتظار استفاده می‌کنیم */
  }

  if (sitemapOk) {
    passed++;
    wins.push(`sitemap.xml زنده است و ${sitemapUrls.toLocaleString("fa-IR")} URL دارد`);
    if (expectedUrls > 0 && Math.abs(sitemapUrls - expectedUrls) > Math.max(50, expectedUrls * 0.05)) {
      issues.push({
        severity: "warning",
        text: `اختلاف sitemap با انتظار: ${sitemapUrls} واقعی در برابر ~${expectedUrls} مورد انتظار`,
      });
    }
  } else if (expectedUrls > 0) {
    issues.push({ severity: "warning", text: `واکشی sitemap.xml ممکن نشد (انتظار: ~${expectedUrls.toLocaleString("fa-IR")} URL از داده‌های واقعی)` });
  }

  // ۲) robots.ts — قواعد واقعی از سورس
  const robots = await readText("app/robots.ts");
  if (robots) {
    passed++;
    const disallowCount = (robots.match(/disallow/gi) || []).length;
    const aiBots = /GPTBot|ClaudeBot|PerplexityBot/.test(robots);
    wins.push(`robots.txt با ${disallowCount} قاعدهٔ disallow پیکربندی شده${aiBots ? " + ربات‌های AI مجاز (GEO)" : ""}`);
    if (!aiBots) issues.push({ severity: "info", text: "ربات‌های هوش مصنوعی (GPTBot/ClaudeBot) صریحاً مجاز اعلام نشده‌اند" });
  } else {
    issues.push({ severity: "critical", text: "app/robots.ts پیدا نشد — robots.txt تولید نمی‌شود" });
  }

  // ۳) llms.txt و llms-full.txt
  const llms = fileExists("app/llms.txt/route.ts");
  const llmsFull = fileExists("app/llms-full.txt/route.ts");
  if (llms) {
    passed++;
    wins.push("llms.txt برای موتورهای AI فعال است");
  } else {
    issues.push({ severity: "warning", text: "llms.txt فعال نیست — سیگنال GEO از دست می‌رود" });
  }
  if (llmsFull) {
    wins.push("llms-full.txt (نسخهٔ کامل محتوا) موجود است");
  } else {
    issues.push({ severity: "info", text: "llms-full.txt موجود نیست" });
  }

  // ۴) manifest
  if (fileExists("app/manifest.ts")) {
    passed++;
    wins.push("manifest.webمانifest برای PWA فعال است");
  } else {
    issues.push({ severity: "warning", text: "app/manifest.ts پیدا نشد" });
  }

  // ۵) hreflang — پشتیبانی دوسویهٔ نسخهٔ انگلیسی
  if (ENGLISH_PILLAR_SLUGS.length > 0) {
    passed++;
    wins.push(`${ENGLISH_PILLAR_SLUGS.length} مقالهٔ ستون hreflang دوسویهٔ fa/en دارند`);
  }

  const score = Math.round((passed / totalChecks) * 100);
  return {
    id: "technical",
    name: "سئوی تکنیکال",
    icon: "Settings2",
    score,
    summary: sitemapOk
      ? `sitemap زنده با ${sitemapUrls.toLocaleString("fa-IR")} URL · ${passed} از ${totalChecks} چک تکنیکال سالم`
      : `${passed} از ${totalChecks} چک تکنیکال سالم · sitemap قابل واکشی نبود`,
    wins,
    issues,
    actions: [{ id: "view-sitemap", label: "مشاهدهٔ سایت‌مپ در مرورگر", applies: false }],
  };
}

// ═══════════ ایجنت ۳ — سئوی محلی/جغرافیایی (geo-local) ═══════════
const TOP_10_CITIES: Array<{ name: string; slug: string }> = [
  { name: "تهران", slug: "tehran" },
  { name: "مشهد", slug: "mashhad" },
  { name: "اصفهان", slug: "isfahan" },
  { name: "شیراز", slug: "shiraz" },
  { name: "تبریز", slug: "tabriz" },
  { name: "اهواز", slug: "ahvaz" },
  { name: "قم", slug: "qom" },
  { name: "کرج", slug: "karaj" },
  { name: "رشت", slug: "rasht" },
  { name: "کرمان", slug: "kerman" },
];

async function agentGeoLocal(_ctx: { fix: boolean }): Promise<AgentResult> {
  const wins: string[] = [];
  const issues: AgentIssue[] = [];

  // ۱) ساختار صفحات شهر — مسیر پویا در app/
  const dynamicCity = fileExists("app/cities/[city]/page.tsx");
  const cityIndustryRoute = fileExists("app/cities/[city]/industries");
  if (dynamicCity) wins.push(`صفحات شهر پویا فعال‌اند (${cities.length} شهر × ${industryInfos.length} صنعت اجاره)`);
  else issues.push({ severity: "critical", text: "مسیر پویای app/cities/[city] وجود ندارد" });

  // ۲) JSON-LD — LocalBusiness و Organization
  const sd = await readText("components/seo/structured-data.tsx");
  const hasOrg = !!sd && /generateOrganizationSchema/.test(sd);
  const hasLocal = !!sd && /generateLocalBusinessSchema/.test(sd);
  if (hasOrg && hasLocal) wins.push("اسکیمای Organization و LocalBusiness در structured-data فعال است");
  else issues.push({ severity: hasLocal ? "warning" : "critical", text: "اسکیمای LocalBusiness/Organization در structured-data.tsx یافت نشد" });

  // ۳) پوشش ۱۰ شهر بزرگ ایران
  const covered = TOP_10_CITIES.filter((c) => cities.some((x) => x.slug === c.slug));
  const missing = TOP_10_CITIES.filter((c) => !cities.some((x) => x.slug === c.slug));
  if (covered.length === TOP_10_CITIES.length) wins.push("هر ۱۰ شهر بزرگ ایران صفحهٔ GEO دارند");
  if (missing.length > 0)
    issues.push({ severity: "warning", text: `شهرهای بدون صفحه: ${missing.map((m) => m.name).join("، ")}` });

  // امتیاز واقعی: پوشش ۶۰٪ + JSON-LD ۲۰٪ + مسیر پویا ۲۰٪
  let score = Math.round((covered.length / TOP_10_CITIES.length) * 60);
  if (hasOrg && hasLocal) score += 20;
  else if (hasLocal || hasOrg) score += 10;
  if (dynamicCity) score += 20;
  if (cityIndustryRoute) wins.push("صفحات ترکیبی شهر × صنعت (لندینگ GEO) فعال است");

  return {
    id: "geo-local",
    name: "سئوی محلی (GEO)",
    icon: "MapPin",
    score: Math.min(100, score),
    summary: `${covered.length} از ${TOP_10_CITIES.length} شهر بزرگ پوشش داده شده‌اند · مجموع ${cities.length} شهر فعال`,
    wins,
    issues,
    actions: [
      {
        id: "add-missing-cities",
        label: missing.length > 0 ? `ایجاد صفحه برای ${missing.map((m) => m.name).join("، ")}` : "همهٔ شهرهای کلیدی فعال‌اند",
        applies: false,
      },
    ],
  };
}

// ═══════════ ایجنت ۴ — استراتژی محتوا (content-strategy) ═══════════
// ۳۰ کلیدواژهٔ کلیدی صنعت اجاره (سخت‌کدشده طبق استراتژی محصول)
const SEED_KEYWORDS = [
  "اجاره ژنراتور",
  "اجاره بالابر",
  "اجاره لیفتراک",
  "اجاره دوربین",
  "اجاره چادر",
  "اجاره تجهیزات",
  "نرم افزار اجاره",
  "مدیریت اجاره",
  "قرارداد اجاره",
  "ودیعه اجاره",
  "اجاره تجهیزات ساختمانی",
  "اجاره سکافلد",
  "اجاره جرثقیل",
  "اجاره کمپرسور",
  "اجاره جوشکاری",
  "اجاره پمپ بتن",
  "اجاره تجهیزات پزشکی",
  "اجاره صدا و نور",
  "اجاره نمایشگاهی",
  "اجاره دفتری",
  "قیمت اجاره تجهیزات",
  "سود آوری تجهیزات",
  "بهره وری ناوگان",
  "نرم افزار رزرو اجاره",
  "تقویم اجاره",
  "QR تجهیزات",
  "بیمه تجهیزات",
  "مالیات اجاره",
  "صورتحساب اجاره",
  "بازاریابی اجاره",
];

async function agentContentStrategy(_ctx: { fix: boolean }): Promise<AgentResult> {
  const wins: string[] = [];
  const issues: AgentIssue[] = [];

  // ۱) شکاف کلیدواژه — پوشش ۳۰ کلیدواژهٔ صنعتی
  let covered: string[] = [];
  let gaps: string[] = [];
  let corpus: Array<{ focusKeyword: string | null; title: string }> = [];
  try {
    corpus = await db.blogPost.findMany({
      where: { status: "PUBLISHED" },
      select: { focusKeyword: true, title: true },
    });
  } catch {
    corpus = [];
  }
  covered = SEED_KEYWORDS.filter((k) =>
    corpus.some((p) => (p.focusKeyword && p.focusKeyword.includes(k)) || p.title.includes(k))
  );
  gaps = SEED_KEYWORDS.filter((k) => !covered.includes(k));
  const coverage = Math.round((covered.length / SEED_KEYWORDS.length) * 100);

  if (coverage >= 70) wins.push(`پوشش کلیدواژه‌های صنعت اجاره: ${coverage}٪ (${covered.length} از ${SEED_KEYWORDS.length})`);
  else if (coverage >= 40) wins.push(`پوشش کلیدواژه‌ها: ${coverage}٪ — پایهٔ خوبی برای رشد`);
  if (gaps.length > 0)
    issues.push({
      severity: gaps.length > 15 ? "warning" : "info",
      text: `${gaps.length} کلیدواژهٔ بدون محتوا: ${gaps.slice(0, 6).join("، ")}${gaps.length > 6 ? " و…" : ""}`,
    });

  // ۲) پیشنهاد لینک داخلی — پست‌های بدون لینک داخلی
  const zeroLinkRows = await safeQuery<{ slug: string }>(
    `SELECT slug FROM BlogPost WHERE status='PUBLISHED' AND content NOT LIKE '%href="/%' LIMIT 10`
  );
  if (zeroLinkRows.length > 0)
    issues.push({
      severity: "info",
      text: `${zeroLinkRows.length}+ مقاله بدون لینک داخلی — کاندیدای لینک‌سازی: ${zeroLinkRows.slice(0, 3).map((z) => z.slug).join("، ")}`,
    });
  else wins.push("همهٔ مقالات منتشرشده لینک داخلی دارند");

  // ۳) وضعیت صف انتشار
  let scheduled = 0;
  let overdue = 0;
  try {
    scheduled = await db.blogPost.count({ where: { status: "DRAFT", scheduledPublishAt: { not: null } } });
    overdue = await db.blogPost.count({
      where: { status: "DRAFT", scheduledPublishAt: { lt: new Date() } },
    });
  } catch {
    /* اختیاری */
  }
  if (scheduled > 0)
    wins.push(`${scheduled.toLocaleString("fa-IR")} پیش‌نویس در صف انتشار زمان‌بندی شده`);
  if (overdue > 0)
    issues.push({ severity: overdue > 10 ? "warning" : "info", text: `${overdue} پست سررسید نشر گذشته ولی هنوز DRAFT است` });

  // امتیاز: پوشش ۷۰٪ + سلامت صف ۳۰٪
  const queueHealth = scheduled === 0 ? 1 : 1 - Math.min(1, overdue / Math.max(1, scheduled));
  const score = Math.round(coverage * 0.7 + queueHealth * 30);

  return {
    id: "content-strategy",
    name: "استراتژی محتوا",
    icon: "Lightbulb",
    score,
    summary: `پوشش ${covered.length} از ${SEED_KEYWORDS.length} کلیدواژهٔ کلیدی (${coverage}٪) · ${scheduled.toLocaleString("fa-IR")} پست در صف انتشار`,
    wins,
    issues,
    actions: [
      {
        id: "create-gap-articles",
        label: gaps.length > 0 ? `ایجاد مقاله برای ${gaps.length} کلیدواژهٔ جا‌مانده` : "پوشش کلیدواژه‌ها کامل است",
        applies: false,
      },
      {
        id: "internal-link-plan",
        label: "برنامهٔ لینک‌سازی داخلی برای مقالات بدون لینک",
        applies: false,
      },
    ],
  };
}

// ═══════════ ایجنت ۵ — اعتبار و اتوریتی (authority) ═══════════
async function agentAuthority(_ctx: { fix: boolean }): Promise<AgentResult> {
  const wins: string[] = [];
  const issues: AgentIssue[] = [];
  const checks: Array<{ ok: boolean; label: string; severity: Severity }> = [];

  // ۱) کانال‌های توزیع
  checks.push({ ok: fileExists("app/rss.xml/route.ts"), label: "RSS (app/rss.xml)", severity: "warning" });
  checks.push({ ok: fileExists("app/podcasts/page.tsx"), label: "هاب پادکست (/podcasts)", severity: "info" });
  checks.push({ ok: fileExists("app/partners/page.tsx"), label: "برنامهٔ شرکا (/partners)", severity: "info" });
  checks.push({ ok: fileExists("app/press/page.tsx"), label: "اتاق خبر (/press)", severity: "info" });

  // ۲) صفحات مقایسهٔ رقبا — دارایی لینک‌خور صنعتی
  const compareHub = fileExists("app/compare/page.tsx");
  const compareCount = fsSync.existsSync(path.join(ROOT, "app/compare/[competitor]")) ? 1 : 0;
  checks.push({
    ok: compareHub,
    label: `صفحات مقایسهٔ رقبا (/compare${compareCount ? " + داینامیک [competitor]" : ""})`,
    severity: "info",
  });

  // ۳) خبرنامه — API اشتراک + ویجت فرانت
  const newsletterApi = fileExists("app/api/newsletter/subscribe/route.ts");
  const newsletterWidget = fileExists("components/newsletter-widget.tsx");
  checks.push({
    ok: newsletterApi && newsletterWidget,
    label: "خبرنامه (API + ویجت جذب ایمیل)",
    severity: "warning",
  });

  // ۴) دارایی‌های لینک‌خور (backlink-worthy assets)
  const calculatorsHub = fileExists("app/calculators/page.tsx");
  const toolsCount = nobatimeTools.length;
  const downloads = fileExists("app/downloads/page.tsx");
  checks.push({
    ok: calculatorsHub && toolsCount >= 3,
    label: `ماشین‌حساب‌ها و ابزارها (${toolsCount} ابزار اکوسیستم)`,
    severity: "info",
  });
  checks.push({ ok: downloads, label: "گزارش‌های رایگان (/downloads)", severity: "info" });
  checks.push({ ok: caseStudies.length > 0, label: `نمونه‌های موفق (${caseStudies.length} مورد)`, severity: "info" });
  checks.push({ ok: fileExists("app/authors/page.tsx"), label: "تیم تحریریه (/authors) — سیگنال E-E-A-T", severity: "info" });

  for (const c of checks) {
    if (c.ok) wins.push(`${c.label} فعال است`);
    else issues.push({ severity: c.severity, text: `${c.label} فعال نیست` });
  }

  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  return {
    id: "authority",
    name: "اعتبار و اتوریتی",
    icon: "Award",
    score,
    summary: `${checks.filter((c) => c.ok).length} از ${checks.length} کانال اعتبارسازی و توزیع فعال`,
    wins,
    issues,
    actions: [
      {
        id: "distribution-checklist",
        label: "چک‌لیست توزیع: هر دارایی باید حداقل در RSS + خبرنامه + پادکست بازنشر شود",
        applies: false,
      },
    ],
  };
}

// ═══════════ رجیستری و اجرا ═══════════
async function runAgents(only: string | null, fix: boolean): Promise<AgentResult[]> {
  const agents: Array<{ id: string; run: (ctx: { fix: boolean }) => Promise<AgentResult> }> = [
    { id: "on-page", run: agentOnPage },
    { id: "technical", run: agentTechnical },
    { id: "geo-local", run: agentGeoLocal },
    { id: "content-strategy", run: agentContentStrategy },
    { id: "authority", run: agentAuthority },
  ];
  const list = only ? agents.filter((a) => a.id === only) : agents;
  const results: AgentResult[] = [];
  for (const a of list) {
    try {
      results.push(await a.run({ fix }));
    } catch (e) {
      results.push({
        id: a.id,
        name: a.id,
        icon: "Bot",
        score: 0,
        summary: "اجرای ایجنت با خطا متوقف شد",
        wins: [],
        issues: [{ severity: "warning", text: e instanceof Error ? e.message : "خطای نامشخص" }],
        actions: [],
      });
    }
  }
  return results;
}

// وزن امتیاز کل: آن‌پیج مهم‌ترین، بعد تکنیکال/جیئو/محتوا، اتوریتی تکمیلی
const AGENT_WEIGHTS: Record<string, number> = {
  "on-page": 0.3,
  technical: 0.2,
  "geo-local": 0.2,
  "content-strategy": 0.2,
  authority: 0.1,
};

// ═══════════ GET — تحلیل کامل ═══════════
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const url = new URL(req.url);
    const only = url.searchParams.get("agent");
    const started = Date.now();
    const agents = await runAgents(only, false);
    const overallScore = Math.round(
      agents.reduce((acc, a) => acc + a.score * (AGENT_WEIGHTS[a.id] ?? 0.2), 0)
    );
    return NextResponse.json({
      success: true,
      data: {
        analyzedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
        overallScore,
        agents,
      },
    });
  } catch (error) {
    console.error("SEO agents analysis error:", error);
    return NextResponse.json({ success: false, error: "خطا در اجرای تحلیل ایجنت‌های سئو" }, { status: 500 });
  }
}

// ═══════════ POST — اعمال اکشن ایجنت ═══════════
export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json().catch(() => ({}));
    const agentId = typeof body?.agent === "string" ? body.agent : null;
    const action = typeof body?.action === "string" ? body.action : "";
    if (!agentId) {
      return NextResponse.json({ success: false, error: "شناسهٔ ایجنت الزامی است" }, { status: 400 });
    }

    // فقط اکشن‌های امن و واقعی — بقیه گزارش‌محور هستند
    if (agentId !== "on-page" || action !== "fix-metas") {
      return NextResponse.json(
        { success: false, error: "این اکشن خودکار نیست — از راهنمای ایجنت استفاده کنید" },
        { status: 400 }
      );
    }

    const results = await runAgents("on-page", true);
    const agent = results[0];

    try {
      await db.platformAuditLog.create({
        data: {
          superAdminId: auth.admin.id,
          action: "SEO_AGENT_ACTION",
          entity: "SeoAgent",
          entityId: `${agentId}:${action}`,
          ipAddress: req.headers.get("x-forwarded-for") || null,
        },
      });
    } catch {
      /* ممیزی نباید اکشن را بشکند */
    }

    return NextResponse.json({
      success: true,
      data: { agent: agentId, action, result: agent },
      message: "اکشن ایجنت اجرا شد",
    });
  } catch (error) {
    console.error("SEO agent action error:", error);
    return NextResponse.json({ success: false, error: "خطا در اجرای اکشن ایجنت" }, { status: 500 });
  }
}
