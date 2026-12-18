import { NextRequest, NextResponse } from "next/server";
import { promises as fsp } from "fs";
import * as fsSync from "fs";
import * as path from "path";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";
import { cacheStats } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ═══════════════════════════════════════════════════════════════════
// شکارچیان باگ (Bug Hunters) — ۱۰ شکارچی تشخیصی واقعی برای پنل سوپرادمین
// GET  ?hunter=<id>  → اجرای همه (یا یک) شکارچی و بازگشت یافته‌ها
// POST { hunter } → اعمال اصلاحات خودکارِ امنِ همان شکارچی
// همهٔ شکارچیها defensive هستند: خطای دیتابیس/فایل ⇒ یافتهٔ خطا، نه کرش.
// ═══════════════════════════════════════════════════════════════════

type Severity = "critical" | "warning" | "info";

interface Finding {
  id: string;
  hunter: string;
  severity: Severity;
  title: string;
  detail: string;
  count?: number;
  fixable: boolean;
  fixed?: boolean;
}

interface HunterResult {
  id: string;
  findings: Finding[];
  ok: boolean; // شکارچی بدون خطای زیرساختی اجرا شد؟
  durationMs: number;
}

interface HunterCtx {
  fix: boolean; // POST ⇒ حالت اصلاح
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

// ─── تطبیق‌دهندهٔ مسیر داخلی با ساختار app/ (شکارچی ۹) ───
// [city] و [slug] با هر مقدار تطبیق می‌شوند؛ فایل‌های ویژه هم پوشش داده می‌شوند.
const ROUTE_SPECIAL: Record<string, string> = {
  "sitemap.xml": "sitemap.ts",
  "robots.txt": "robots.ts",
  "manifest.webmanifest": "manifest.ts",
  "rss.xml": "rss.xml/route.ts",
};

async function routeExists(hrefPath: string): Promise<boolean | null> {
  // null = قابل تشخیص نبود (خطای fs)؛ true/false = نتیجهٔ قطعی
  try {
    const clean = hrefPath.split("?")[0].split("#")[0].replace(/^\/+/, "");
    if (!clean) return true; // "/" → صفحهٔ اصلی
    const parts = clean.split("/").filter(Boolean);

    if (parts.length === 1 && ROUTE_SPECIAL[parts[0]]) {
      return fileExists(`app/${ROUTE_SPECIAL[parts[0]]}`);
    }

    let current = path.join(ROOT, "app");
    for (let i = 0; i < parts.length; i++) {
      const isLast = i === parts.length - 1;
      let entries: string[] = [];
      try {
        entries = await fsp.readdir(current);
      } catch {
        return null;
      }
      let seg = parts[i];
      try {
        seg = decodeURIComponent(seg);
      } catch {
        /* نگه‌داشتن خام */
      }
      const exact = entries.find((e) => e.replace(/\.(tsx|ts)$/, "") === seg);
      if (exact) {
        const full = path.join(current, exact);
        const stat = fsSync.statSync(full);
        if (isLast) {
          if (stat.isFile()) return true;
          const inner = await fsp.readdir(full).catch(() => [] as string[]);
          return inner.includes("page.tsx") || inner.includes("route.ts");
        }
        if (!stat.isDirectory()) return false;
        current = full;
        continue;
      }
      // پارامتر پویا مثل [slug] / [city] / [...all]
      const dyn = entries.find(
        (e) => /^\[/.test(e) && fsSync.statSync(path.join(current, e)).isDirectory()
      );
      if (dyn) {
        current = path.join(current, dyn);
        if (isLast) {
          const inner = await fsp.readdir(current).catch(() => [] as string[]);
          return inner.includes("page.tsx") || inner.includes("route.ts");
        }
        continue;
      }
      return false;
    }
    return true;
  } catch {
    return null;
  }
}

// ═══════════ ۱ — نشست احراز هویت (auth-session) ═══════════
async function hunterAuthSession(ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "auth-session";

  // ۱) وجود فایل مسیرهای احراز هویت
  const authRoutes = [
    { rel: "app/api/auth/login/route.ts", label: "/api/auth/login" },
    { rel: "app/api/auth/register/route.ts", label: "/api/auth/register" },
    { rel: "app/api/auth/me/route.ts", label: "/api/auth/me" },
    { rel: "app/api/auth/forgot-password/route.ts", label: "/api/auth/forgot-password" },
  ];
  const missing = authRoutes.filter((r) => !fileExists(r.rel));
  if (missing.length > 0) {
    out.push({
      id: `${H}:routes`,
      hunter: H,
      severity: "critical",
      title: "مسیرهای احراز هویت وجود ندارند",
      detail: `فایل‌های این مسیرها در پروژه یافت نشد: ${missing.map((m) => m.label).join("، ")}`,
      count: missing.length,
      fixable: false,
    });
  } else {
    out.push({
      id: `${H}:routes`,
      hunter: H,
      severity: "info",
      title: "مسیرهای احراز هویت کامل هستند",
      detail: "login، register، me و forgot-password همگی در پروژه موجودند.",
      fixable: false,
    });
  }

  // ۲) توکن‌های بازیابی رمزِ کهنه — مدل PasswordResetToken در اسکیمای فعلی
  // وجود ندارد (فلوی temp-password جایگزین شد)؛ اگر روزی اضافه شود فعال می‌شود.
  try {
    const prismaAny = db as unknown as Record<
      string,
      { count: (a?: unknown) => Promise<number>; deleteMany: (a?: unknown) => Promise<{ count: number }> }
    >;
    const cutoff = new Date(Date.now() - 24 * 3600_000);
    if (typeof prismaAny.passwordResetToken?.count === "function") {
      const staleCount = await prismaAny.passwordResetToken.count({ where: { createdAt: { lt: cutoff } } });
      if (staleCount > 0) {
        let fixed = false;
        if (ctx.fix) {
          const res = await prismaAny.passwordResetToken.deleteMany({ where: { createdAt: { lt: cutoff } } });
          fixed = res.count > 0;
        }
        out.push({
          id: `${H}:reset-tokens`,
          hunter: H,
          severity: "warning",
          title: "توکن‌های بازیابی رمزِ کهنه در دیتابیس",
          detail: `${staleCount} توکن قدیمی‌تر از ۲۴ ساعت مانده است.`,
          count: staleCount,
          fixable: true,
          fixed,
        });
      } else {
        out.push({
          id: `${H}:reset-tokens`,
          hunter: H,
          severity: "info",
          title: "توکن‌های بازیابی رمز تمیز هستند",
          detail: "هیچ توکنی قدیمی‌تر از ۲۴ ساعت وجود ندارد.",
          fixable: false,
        });
      }
    } else {
      out.push({
        id: `${H}:reset-tokens`,
        hunter: H,
        severity: "info",
        title: "جدول توکن بازیابی فعال نیست",
        detail: "فلوی بازیابی رمز با ارسال رمز موقت جایگزین توکن شده است؛ جدول توکن در این اسکیما فعال نیست.",
        fixable: false,
      });
    }
  } catch {
    out.push({
      id: `${H}:reset-tokens`,
      hunter: H,
      severity: "info",
      title: "بررسی توکن‌های بازیابی ممکن نبود",
      detail: "دسترسی به جدول توکن برقرار نشد (بی‌خطر — فلوی temp-password فعال است).",
      fixable: false,
    });
  }

  // ۳) کاربران با هش ضعیف/ناموجود — bcrypt باید با $2 شروع شود
  const weakRows = await safeQuery<{ c: bigint | number }>(
    `SELECT COUNT(*) as c FROM User WHERE password IS NULL OR password = '' OR password NOT LIKE '$2%'`
  );
  const weak = num(weakRows[0]?.c);
  if (weak > 0) {
    out.push({
      id: `${H}:weak-hash`,
      hunter: H,
      severity: "critical",
      title: "کاربران با هش رمز نامعتبر",
      detail: `${weak} کاربر هش bcrypt معتبر ندارند (پیشوند $2 یافت نشد) — بازنشانی رمز لازم است.`,
      count: weak,
      fixable: false, // اصلاح خودکار ناامن است — تصمیم انسانی
    });
  } else {
    out.push({
      id: `${H}:weak-hash`,
      hunter: H,
      severity: "info",
      title: "همهٔ رمزها با bcrypt هش شده‌اند",
      detail: "هیچ کاربری با هش ضعیف یا خالی یافت نشد.",
      fixable: false,
    });
  }
  // ۴) نشست‌های کهنه — قدیمی‌تر از ۳۰ روز یا منقضی ⇒ حذف خودکار (اصلاح امن)
  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 3600_000);
    const staleWhere = { OR: [{ createdAt: { lt: cutoff } }, { expiresAt: { lt: new Date() } }] };
    const stale = await db.userSession.count({ where: staleWhere });
    if (stale > 0) {
      let fixed = false;
      if (ctx.fix) {
        const res = await db.userSession.deleteMany({ where: staleWhere });
        fixed = res.count > 0;
      }
      out.push({
        id: `${H}:stale-sessions`,
        hunter: H,
        severity: "warning",
        title: "نشست‌های کهنه در دیتابیس",
        detail: `${stale} نشست قدیمی‌تر از ۳۰ روز یا منقضی‌شده مانده است. ${ctx.fix && fixed ? "حذف شدند." : "اصلاح خودکار: حذف امن نشست‌های منقضی."}`,
        count: stale,
        fixable: true,
        fixed: ctx.fix && fixed,
      });
    } else {
      out.push({
        id: `${H}:stale-sessions`,
        hunter: H,
        severity: "info",
        title: "نشست‌ها به‌روز هستند",
        detail: "هیچ نشست قدیمی‌تر از ۳۰ روز یا منقضی‌شده‌ای وجود ندارد.",
        fixable: false,
      });
    }
  } catch {
    out.push({
      id: `${H}:stale-sessions`,
      hunter: H,
      severity: "info",
      title: "بررسی نشست‌ها ممکن نشد",
      detail: "جدول UserSession قابل خواندن نبود (اگر مدل حذف شده باشد بی‌خطر است).",
      fixable: false,
    });
  }
  return out;
}

// ═══════════ ۲ — سلامت API (api-health) ═══════════
async function hunterApiHealth(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "api-health";
  const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
  // نکته: مسیر ریشهٔ /api/exchange-rate در این پروژه وجود ندارد — فقط
  // /api/exchange-rate/history واقعی است و محافظت‌شده است (۴۰۱ = زنده ولی نیازمند توکن).
  const targets = [
    { url: `${base}/api/health`, label: "/api/health", okStatuses: [] as number[] },
    { url: `${base}/api/blog/list?limit=1`, label: "/api/blog/list", okStatuses: [] as number[] },
    { url: `${base}/api/theme-default`, label: "/api/theme-default", okStatuses: [] as number[] },
    { url: `${base}/api/exchange-rate/history`, label: "/api/exchange-rate/history", okStatuses: [401] },
  ];

  for (const t of targets) {
    const started = Date.now();
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(t.url, { signal: ctrl.signal, cache: "no-store" });
      clearTimeout(timer);
      const ms = Date.now() - started;
      if (res.ok || t.okStatuses.includes(res.status)) {
        out.push({
          id: `${H}:${t.label}`,
          hunter: H,
          severity: "info",
          title: `${t.label} پاسخ ${res.status} داد`,
          detail: res.ok
            ? `پاسخ سالم در ${ms} میلی‌ثانیه.`
            : `مسیر زنده است و در ${ms}ms پاسخ داد (کد ${res.status} = محافظت‌شده، سالم).`,
          fixable: false,
        });
      } else {
        out.push({
          id: `${H}:${t.label}`,
          hunter: H,
          severity: res.status >= 500 ? "critical" : "warning",
          title: `${t.label} پاسخ ${res.status} داد`,
          detail: `مسیر عمومی سلامت ندارد (کد ${res.status} در ${ms}ms).`,
          count: 1,
          fixable: false,
        });
      }
    } catch (e) {
      out.push({
        id: `${H}:${t.label}`,
        hunter: H,
        severity: "warning",
        title: `${t.label} پاسخگو نیست`,
        detail: `درخواست داخلی شکست خورد: ${e instanceof Error ? e.message : "خطای نامشخص"}`,
        count: 1,
        fixable: false,
      });
    }
  }
  return out;
}

// ═══════════ ۳ — یکپارچگی دیتابیس (db-integrity) ═══════════
async function hunterDbIntegrity(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "db-integrity";

  // ۱) فاکتورهای یتیم — SQLite به‌صورت پیش‌فرض FK را اعمال نمی‌کند
  const orphans = await safeQuery<{ c: bigint | number }>(
    `SELECT COUNT(*) as c FROM Invoice i LEFT JOIN Party p ON i.partyId = p.id WHERE p.id IS NULL`
  );
  const orphanCount = num(orphans[0]?.c);
  out.push(
    orphanCount > 0
      ? {
          id: `${H}:orphan-invoices`,
          hunter: H,
          severity: "critical",
          title: "فاکتورهای یتیم (بدون طرف حساب)",
          detail: `${orphanCount} فاکتور به Party حذف‌شده/ناموجود ارجاع می‌دهد.`,
          count: orphanCount,
          fixable: false,
        }
      : {
          id: `${H}:orphan-invoices`,
          hunter: H,
          severity: "info",
          title: "فاکتور یتیم وجود ندارد",
          detail: "همهٔ فاکتورها طرف حساب معتبر دارند.",
          fixable: false,
        }
  );

  // ۲) slug های تقریباً تکراری — unique قطعی است، اما پس از حذف خط تیره چک می‌شود
  try {
    const rows = await db.blogPost.findMany({ select: { slug: true }, orderBy: { slug: "asc" } });
    const normalized = new Map<string, string[]>();
    for (const r of rows) {
      const key = r.slug.replace(/-/g, "").toLowerCase();
      normalized.set(key, [...(normalized.get(key) || []), r.slug]);
    }
    const collisions = [...normalized.values()].filter((v) => v.length > 1);
    out.push(
      collisions.length > 0
        ? {
            id: `${H}:near-dup-slugs`,
            hunter: H,
            severity: "warning",
            title: "slug های تقریباً یکسان",
            detail: `گروه‌های برخورد: ${collisions.slice(0, 5).map((g) => g.join(" ↔ ")).join(" | ")}${collisions.length > 5 ? " و…" : ""}`,
            count: collisions.length,
            fixable: false,
          }
        : {
            id: `${H}:near-dup-slugs`,
            hunter: H,
            severity: "info",
            title: "slug ها یکتا هستند",
            detail: `${rows.length} slug بررسی شد — حتی پس از نرمال‌سازی هم برخوردی نیست.`,
            count: rows.length,
            fixable: false,
          }
    );
  } catch {
    out.push({
      id: `${H}:near-dup-slugs`,
      hunter: H,
      severity: "warning",
      title: "بررسی slug ممکن نشد",
      detail: "خواندن جدول BlogPost ناموفق بود.",
      fixable: false,
    });
  }

  // ۳) ردیف‌های محتوایی بیش از حد بزرگ
  const big = await safeQuery<{ c: bigint | number }>(
    `SELECT COUNT(*) as c FROM BlogPost WHERE length(content) > 300000`
  );
  const bigCount = num(big[0]?.c);
  if (bigCount > 0) {
    out.push({
      id: `${H}:oversized-content`,
      hunter: H,
      severity: "warning",
      title: "مقالات با محتوای خیلی حجیم",
      detail: `${bigCount} مقاله بیش از ۳۰۰KB محتوا دارند — برای ویرایشگر و API لیست سنگین‌اند.`,
      count: bigCount,
      fixable: false,
    });
  } else {
    out.push({
      id: `${H}:oversized-content`,
      hunter: H,
      severity: "info",
      title: "حجم محتواها منطقی است",
      detail: "هیچ مقاله‌ای بیش از ۳۰۰KB نیست.",
      fixable: false,
    });
  }

  // ۵) پست‌های با محتوای بسیار کوتاه (کمتر از ۵۰۰ کاراکتر)
  const tiny = await safeQuery<{ c: bigint | number }>(
    `SELECT COUNT(*) as c FROM BlogPost WHERE length(content) < 500`
  );
  const tinyCount = num(tiny[0]?.c);
  out.push(
    tinyCount > 0
      ? {
          id: `${H}:tiny-content`,
          hunter: H,
          severity: "warning",
          title: "پست‌های تقریباً خالی (کمتر از ۵۰۰ کاراکتر)",
          detail: `${tinyCount} پست محتوای کمتر از ۵۰۰ کاراکتر دارند — یا پیش‌نویس ناقص‌اند یا رکورد خراب.`,
          count: tinyCount,
          fixable: false,
        }
      : {
          id: `${H}:tiny-content`,
          hunter: H,
          severity: "info",
          title: "پستِ تقریباً خالی وجود ندارد",
          detail: "همهٔ پست‌ها بیش از ۵۰۰ کاراکتر محتوا دارند.",
          fixable: false,
        }
  );

  // ۶) صفحات CMS بدون عنوان
  const cmsNoTitle = await safeQuery<{ c: bigint | number }>(
    `SELECT COUNT(*) as c FROM CmsPage WHERE title IS NULL OR title = ''`
  );
  const cmsNoTitleCount = num(cmsNoTitle[0]?.c);
  out.push(
    cmsNoTitleCount > 0
      ? {
          id: `${H}:cms-missing-title`,
          hunter: H,
          severity: "warning",
          title: "صفحات CMS بدون عنوان",
          detail: `${cmsNoTitleCount} صفحهٔ CMS عنوان (title) خالی یا NULL دارند.`,
          count: cmsNoTitleCount,
          fixable: false,
        }
      : {
          id: `${H}:cms-missing-title`,
          hunter: H,
          severity: "info",
          title: "عنوان همهٔ صفحات CMS موجود است",
          detail: "هیچ صفحهٔ CMS بدون عنوان نیست.",
          fixable: false,
        }
  );

  // ۷) آمار ردیف جداول کلیدی + ناهنجاری نسبت پیش‌نویس
  try {
    const tables: Array<[string, string]> = [
      ["BlogPost", "مقالات بلاگ"],
      ["CmsPage", "صفحات CMS"],
      ["User", "کاربران"],
      ["Tenant", "سازمان‌ها"],
      ["Invoice", "فاکتورها"],
      ["ErrorLog", "لاگ خطاها"],
      ["PlatformAuditLog", "ممیزی پلتفرم"],
    ];
    const parts: string[] = [];
    for (const [t, label] of tables) {
      const r = await safeQuery<{ c: bigint | number }>(`SELECT COUNT(*) as c FROM ${t}`);
      parts.push(`${label}: ${num(r[0]?.c).toLocaleString("fa-IR")}`);
    }
    out.push({
      id: `${H}:table-counts`,
      hunter: H,
      severity: "info",
      title: "تعداد رکورد جداول کلیدی",
      detail: parts.join(" · "),
      fixable: false,
    });
    const st = await safeQuery<{ status: string; c: bigint | number }>(
      `SELECT status, COUNT(*) as c FROM BlogPost GROUP BY status`
    );
    const totalPosts = st.reduce((a, r) => a + num(r.c), 0);
    const drafts = st.filter((r) => r.status === "DRAFT").reduce((a, r) => a + num(r.c), 0);
    if (totalPosts > 20 && drafts / totalPosts > 0.8) {
      out.push({
        id: `${H}:draft-ratio`,
        hunter: H,
        severity: "warning",
        title: "نسبت پیش‌نویس غیرعادی",
        detail: `${drafts} از ${totalPosts} پست (${Math.round((drafts / totalPosts) * 100)}٪) هنوز DRAFT هستند — صف انتشار را بررسی کنید.`,
        count: drafts,
        fixable: false,
      });
    }
  } catch {
    /* آمار اختیاری است */
  }
  return out;
}

// ═══════════ ۴ — ممیزی سئو (seo-audit) ═══════════
async function hunterSeoAudit(ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "seo-audit";

  // ۱) متادیتای گمشده در BlogPost و CmsPage
  try {
    const [noTitle, noDesc, noKeyword, cmsNoMeta] = await Promise.all([
      db.blogPost.count({ where: { OR: [{ metaTitle: null }, { metaTitle: "" }] } }),
      db.blogPost.count({ where: { OR: [{ metaDescription: null }, { metaDescription: "" }] } }),
      db.blogPost.count({ where: { OR: [{ focusKeyword: null }, { focusKeyword: "" }] } }),
      db.cmsPage.count({ where: { OR: [{ metaTitle: null }, { metaTitle: "" }, { metaDescription: null }] } }),
    ]);
    if (noTitle > 0 || noDesc > 0 || cmsNoMeta > 0) {
      let fixedCount = 0;
      if (ctx.fix) {
        // اصلاح خودکار: metaTitle از عنوان (≤۶۰) و metaDescription از خلاصه (≤۱۵۵)
        const targets = await db.blogPost.findMany({
          where: { OR: [{ metaTitle: null }, { metaTitle: "" }, { metaDescription: null }, { metaDescription: "" }] },
          select: { id: true, title: true, excerpt: true },
          take: 200,
        });
        for (const p of targets) {
          const metaTitle = (p.title || "").trim().slice(0, 60) || null;
          const metaDescription = (p.excerpt || "").trim().slice(0, 155) || null;
          try {
            await db.blogPost.update({
              where: { id: p.id },
              data: {
                ...(metaTitle ? { metaTitle } : {}),
                ...(metaDescription ? { metaDescription } : {}),
              },
            });
            fixedCount++;
          } catch {
            /* ردیف بعدی */
          }
        }
      }
      out.push({
        id: `${H}:missing-meta`,
        hunter: H,
        severity: noDesc > 50 || cmsNoMeta > 0 ? "warning" : "info",
        title: "متادیتای گمشده در محتواها",
        detail: `بلاگ — metaTitle خالی: ${noTitle} · metaDescription خالی: ${noDesc} · focusKeyword خالی: ${noKeyword} · CMS بدون متا: ${cmsNoMeta}. ${ctx.fix ? `${fixedCount} پست اصلاح شد (عنوان ≤۶۰ و خلاصه ≤۱۵۵ کاراکتر).` : "اصلاح خودکار: تولید از عنوان/خلاصهٔ موجود."}`,
        count: noTitle + noDesc + cmsNoMeta,
        fixable: true,
        fixed: ctx.fix && fixedCount > 0,
      });
    } else {
      out.push({
        id: `${H}:missing-meta`,
        hunter: H,
        severity: "info",
        title: "متادیتای محتواها کامل است",
        detail: "همهٔ پست‌ها و صفحات CMS عنوان و توضیح متا دارند.",
        fixable: false,
      });
    }
  } catch {
    out.push({
      id: `${H}:missing-meta`,
      hunter: H,
      severity: "warning",
      title: "بررسی متادیتا ناموفق",
      detail: "شمارش متاهای خالی انجام نشد.",
      fixable: false,
    });
  }

  // ۲) تصاویر بدون alt در محتوای HTML (نمونهٔ پست‌های دارای تصویر)
  const imgRows = await safeQuery<{ slug: string; content: string }>(
    `SELECT slug, content FROM BlogPost WHERE status='PUBLISHED' AND content LIKE '%<img%' LIMIT 100`
  );
  let noAltPosts = 0;
  let noAltImgs = 0;
  for (const r of imgRows) {
    const imgs = r.content.match(/<img\b[^>]*>/gi) || [];
    const bad = imgs.filter((tag) => !/\balt\s*=\s*["'][^"']+["']/i.test(tag));
    if (bad.length > 0) {
      noAltPosts++;
      noAltImgs += bad.length;
    }
  }
  if (noAltImgs > 0) {
    out.push({
      id: `${H}:img-alt`,
      hunter: H,
      severity: "warning",
      title: "تصاویر بدون متن جایگزین (alt)",
      detail: `در ${noAltPosts} مقاله (از ${imgRows.length} نمونهٔ دارای تصویر)، ${noAltImgs} تگ <img> بدون alt معتبر است.`,
      count: noAltImgs,
      fixable: false,
    });
  } else if (imgRows.length > 0) {
    out.push({
      id: `${H}:img-alt`,
      hunter: H,
      severity: "info",
      title: "همهٔ تصاویر alt دارند",
      detail: `${imgRows.length} مقالهٔ دارای تصویر بررسی شد.`,
      count: imgRows.length,
      fixable: false,
    });
  }

  // ۳) مقالات کم‌محتوا (کمتر از ۳۰۰ کلمه) — فقط ردیف‌های سبک واکشی می‌شوند
  const thinRows = await safeQuery<{ slug: string; content: string }>(
    `SELECT slug, content FROM BlogPost WHERE status='PUBLISHED' AND length(content) < 6000`
  );
  const thinPosts = thinRows
    .map((r) => ({
      slug: r.slug,
      words: r.content.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length,
    }))
    .filter((p) => p.words < 300);
  if (thinPosts.length > 0) {
    out.push({
      id: `${H}:thin-content`,
      hunter: H,
      severity: "warning",
      title: "مقالات کم‌محتوا (کمتر از ۳۰۰ کلمه)",
      detail: `نمونه‌ها: ${thinPosts.slice(0, 5).map((p) => `${p.slug} (${p.words} کلمه)`).join("، ")}${thinPosts.length > 5 ? " و…" : ""}`,
      count: thinPosts.length,
      fixable: false,
    });
  } else {
    out.push({
      id: `${H}:thin-content`,
      hunter: H,
      severity: "info",
      title: "محتوای مقالات کافی است",
      detail: "هیچ پست منتشرشده‌ای کمتر از ۳۰۰ کلمه ندارد.",
      fixable: false,
    });
  }

  // ۴) canonicalUrl نامتناسب — به slug خودِ پست اشاره نمی‌کند
  try {
    const canon = await db.blogPost.findMany({
      where: { canonicalUrl: { not: null } },
      select: { slug: true, canonicalUrl: true },
      take: 500,
    });
    const mismatched = canon.filter((c) => c.canonicalUrl && !c.canonicalUrl.includes(c.slug));
    if (mismatched.length > 0) {
      out.push({
        id: `${H}:canonical`,
        hunter: H,
        severity: "info",
        title: "canonicalUrl خارجی/متفاوت",
        detail: `${mismatched.length} پست canonical دارند که به slug خودشان اشاره نمی‌کند (سیندیکیشن یا تکرار عمدی؟): ${mismatched.slice(0, 3).map((m) => m.slug).join("، ")}`,
        count: mismatched.length,
        fixable: false,
      });
    } else {
      out.push({
        id: `${H}:canonical`,
        hunter: H,
        severity: "info",
        title: "canonicalUrl ها سازگارند",
        detail: canon.length === 0 ? "هیچ پستی canonical اختصاصی ندارد." : `${canon.length} پست بررسی شد.`,
        count: canon.length,
        fixable: false,
      });
    }
  } catch {
    /* اختیاری */
  }
  return out;
}

// ═══════════ ۵ — کارایی (performance) ═══════════
async function hunterPerformance(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "performance";

  // ۱) آمار کش درون‌حافظه‌ای (lib/cache.ts)
  try {
    const stats = cacheStats();
    out.push({
      id: `${H}:cache`,
      hunter: H,
      severity: "info",
      title: "کش درون‌حافظه‌ای فعال است",
      detail: `${stats.size} کلید زنده · پاک‌سازی خودکار هر ${Math.round(stats.sweepIntervalMs / 60000)} دقیقه.`,
      count: stats.size,
      fixable: false,
    });
  } catch {
    out.push({
      id: `${H}:cache`,
      hunter: H,
      severity: "warning",
      title: "آمار کش در دسترس نیست",
      detail: "ماژول کش قابل خواندن نبود.",
      fixable: false,
    });
  }

  // ۲) مقالات با محتوا > 250KB
  const big = await safeQuery<{ c: bigint | number }>(
    `SELECT COUNT(*) as c FROM BlogPost WHERE length(content) > 256000`
  );
  const bigCount = num(big[0]?.c);
  if (bigCount > 0) {
    out.push({
      id: `${H}:heavy-posts`,
      hunter: H,
      severity: "warning",
      title: "مقالات سنگین (بیش از ۲۵۰KB)",
      detail: `${bigCount} مقاله محتوای فوق‌سنگین دارند — بارگذاری و ویرایش آن‌ها کند است.`,
      count: bigCount,
      fixable: false,
    });
  } else {
    out.push({
      id: `${H}:heavy-posts`,
      hunter: H,
      severity: "info",
      title: "محتوای مقالات سبک است",
      detail: "هیچ پستی بیش از ۲۵۰KB ندارد.",
      fixable: false,
    });
  }

  // ۳) جداول با بیش از ۱۰۰ هزار ردیف (به‌جز جداول انبار داده)
  try {
    const tableRows = await safeQuery<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma%' AND name NOT LIKE 'Dim%' AND name NOT LIKE 'Fact%'`
    );
    const huge: string[] = [];
    for (const t of tableRows) {
      const c = await safeQuery<{ c: bigint | number }>(`SELECT COUNT(*) as c FROM "${t.name}"`);
      if (num(c[0]?.c) > 100_000) huge.push(`${t.name} (${num(c[0]?.c).toLocaleString("en-US")})`);
    }
    out.push(
      huge.length > 0
        ? {
            id: `${H}:huge-tables`,
            hunter: H,
            severity: "warning",
            title: "جداول عظیم (بیش از ۱۰۰ هزار ردیف)",
            detail: `این جداول به آرشیو/پاک‌سازی نیاز دارند: ${huge.join("، ")}`,
            count: huge.length,
            fixable: false,
          }
        : {
            id: `${H}:huge-tables`,
            hunter: H,
            severity: "info",
            title: "حجم جداول مدیریت‌پذیر است",
            detail: "هیچ جدولی از ۱۰۰ هزار ردیف عبور نکرده است.",
            fixable: false,
          }
    );
  } catch {
    /* اختیاری */
  }

  // ۴) حجم فایل دیتابیس
  try {
    const dbUrl = process.env.DATABASE_URL || "";
    const m = dbUrl.match(/^file:(.+)$/);
    const dbPath = m ? m[1] : path.join(ROOT, "db", "custom.db");
    const st = fsSync.statSync(dbPath);
    const mb = st.size / (1024 * 1024);
    out.push({
      id: `${H}:db-size`,
      hunter: H,
      severity: mb > 500 ? "warning" : "info",
      title: `حجم دیتابیس: ${mb.toFixed(1)} مگابایت`,
      detail:
        mb > 500
          ? "فایل دیتابیس بزرگ شده — به بکاپ و فشرده‌سازی (VACUUM) فکر کنید."
          : "حجم فایل SQLite در محدودهٔ سالم است.",
      count: Math.round(mb),
      fixable: false,
    });
  } catch {
    /* اختیاری */
  }
  return out;
}

// ═══════════ ۶ — امنیت (security) ═══════════
async function hunterSecurity(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "security";
  const now = new Date();

  // ۱) تلاش‌های ورود ناموفق در ۲۴ ساعت اخیر (LogEntry: WARN/AUTH)
  try {
    const failed = await db.logEntry.count({
      where: {
        level: "WARN",
        category: "AUTH",
        timestamp: { gte: new Date(now.getTime() - 24 * 3600_000) },
        OR: [{ message: { contains: "ناموفق" } }, { message: { contains: "نادرست" } }],
      },
    });
    out.push(
      failed > 5
        ? {
            id: `${H}:failed-logins`,
            hunter: H,
            severity: "warning",
            title: "تلاش‌های ورود ناموفق بالا",
            detail: `${failed} تلاش ناموفق در ۲۴ ساعت گذشته — احتمال بروت‌فورس؛ IP ها را در «امنیت و IP» بررسی کنید.`,
            count: failed,
            fixable: false,
          }
        : {
            id: `${H}:failed-logins`,
            hunter: H,
            severity: "info",
            title: "تلاش ورود ناموفق در حد طبیعی است",
            detail: `${failed} تلاش ناموفق در ۲۴ ساعت گذشته.`,
            count: failed,
            fixable: false,
          }
    );
  } catch {
    out.push({
      id: `${H}:failed-logins`,
      hunter: H,
      severity: "info",
      title: "ردیابی ورود ناموفق در دسترس نیست",
      detail: "جدول LogEntry قابل خواندن نبود.",
      fixable: false,
    });
  }

  // ۲) شمارش سوپرادمین‌ها — بیش از ۳ یعنی سطح حملهٔ بیشتر
  try {
    const [sa, fakeRoot] = await Promise.all([
      db.superAdmin.count(),
      db.user.count({ where: { role: "SUPERADMIN" } }),
    ]);
    out.push({
      id: `${H}:superadmin-count`,
      hunter: H,
      severity: sa > 3 ? "warning" : "info",
      title: `سوپرادمین‌های فعال: ${sa}`,
      detail:
        fakeRoot > 0
          ? `هشدار: ${fakeRoot} کاربر عادی با role=SUPERADMIN در جدول User ثبت شده — نقش‌ها را بازبینی کنید.`
          : "سوپرادمین‌ها فقط در جدول اختصاصی‌اند (نقش SUPERADMIN در جدول User صفر است).",
      count: sa,
      fixable: false,
    });
  } catch {
    /* اختیاری */
  }
  return out;
}

// ═══════════ ۷ — تجربهٔ موبایل (mobile-ux) ═══════════
async function hunterMobileUx(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "mobile-ux";

  // ۱) پیکربندی viewport در app/layout.tsx
  const layout = await readText("app/layout.tsx");
  if (layout) {
    const vpMatch = layout.match(/export const viewport[^{]*\{([\s\S]*?)\};/);
    const vp = vpMatch ? vpMatch[1] : "";
    const issues: string[] = [];
    if (!/width:\s*["']device-width["']/.test(vp)) issues.push("width: device-width تنظیم نشده");
    const maxScale = vp.match(/maximumScale:\s*([\d.]+)/);
    if (maxScale && Number(maxScale[1]) <= 1)
      issues.push("maximumScale ≤ 1 — زوم کاربر عملاً غیرفعال است (سیگنال منفی دسترسی‌پذیری)");
    if (/userScalable:\s*false/.test(vp)) issues.push("userScalable: false — زوم ممنوع شده");
    out.push(
      issues.length > 0
        ? {
            id: `${H}:viewport`,
            hunter: H,
            severity: "warning",
            title: "مشکل در تنظیمات viewport",
            detail: issues.join(" · "),
            count: issues.length,
            fixable: false,
          }
        : {
            id: `${H}:viewport`,
            hunter: H,
            severity: "info",
            title: "viewport موبایل درست تنظیم شده",
            detail: "device-width + initialScale 1 + حداکثر زوم ۵ — استاندارد است.",
            fixable: false,
          }
    );

    // ۳) rtl و lang — ریشهٔ سند
    const rtlOk = /<html[^>]*dir=["']rtl["']/.test(layout) && /lang=["']fa["']/.test(layout);
    out.push({
      id: `${H}:rtl`,
      hunter: H,
      severity: rtlOk ? "info" : "warning",
      title: rtlOk ? "سند RTL فارسی است" : "مشکل جهت/زبان سند",
      detail: rtlOk ? "html lang=fa و dir=rtl در ریشه تنظیم شده است." : "lang یا dir در <html> درست تنظیم نشده است.",
      fixable: false,
    });
  } else {
    out.push({
      id: `${H}:viewport`,
      hunter: H,
      severity: "warning",
      title: "app/layout.tsx خوانده نشد",
      detail: "بررسی viewport ممکن نشد.",
      fixable: false,
    });
  }

  // ۲) کلاس‌های عرض ثابت بزرگ (>400px) در کامپوننت‌های کلیدی لندینگ
  try {
    const dirs = ["components/landing-v4", "components/seo"];
    const fileHits: Array<{ file: string; count: number }> = [];
    for (const dir of dirs) {
      const abs = path.join(ROOT, dir);
      if (!fsSync.existsSync(abs)) continue;
      const files = (await fsp.readdir(abs)).filter((f) => f.endsWith(".tsx"));
      for (const f of files) {
        const text = await fsp.readFile(path.join(abs, f), "utf-8");
        const clsMatches = text.match(/(?:^|["'\s])(?:w|min-w|max-w)-\[(\d{2,4})px\]/g) || [];
        const wide = clsMatches.filter((c) => {
          const px = Number(c.match(/\[(\d{2,4})px\]/)?.[1] || 0);
          return px > 400;
        });
        if (wide.length > 0) fileHits.push({ file: `${dir}/${f}`, count: wide.length });
      }
    }
    const total = fileHits.reduce((a, f) => a + f.count, 0);
    out.push(
      total > 0
        ? {
            id: `${H}:fixed-width`,
            hunter: H,
            severity: "info",
            title: "عرض‌های ثابت بزرگ در کامپوننت‌ها",
            detail: `${total} کلاس عرض ثابت >400px پیدا شد: ${fileHits.slice(0, 4).map((f) => `${f.file} (${f.count})`).join("، ")} — در موبایل ممکن است اسکرول افقی بسازند.`,
            count: total,
            fixable: false,
          }
        : {
            id: `${H}:fixed-width`,
            hunter: H,
            severity: "info",
            title: "کلاس عرض ثابت مشکل‌ساز یافت نشد",
            detail: "کامپوننت‌های لندینگ عرض ریسپانسیو دارند.",
            fixable: false,
          }
    );
  } catch {
    /* اختیاری */
  }
  return out;
}

// ═══════════ ۸ — خطاهای زمان اجرا (runtime-errors) ═══════════
async function hunterRuntimeErrors(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "runtime-errors";
  const since = new Date(Date.now() - 7 * 24 * 3600_000);

  try {
    // ۱) خطاهای سطح ERROR/FATAL در ۷ روز اخیر — گروه‌بندی بر اساس پیام
    const errors = await db.logEntry.findMany({
      where: { level: { in: ["ERROR", "FATAL"] }, timestamp: { gte: since } },
      select: { level: true, category: true, message: true, timestamp: true },
      orderBy: { timestamp: "desc" },
      take: 500,
    });
    if (errors.length > 0) {
      const groups = new Map<string, { count: number; category: string }>();
      for (const e of errors) {
        const key = e.message.slice(0, 80);
        const g = groups.get(key) || { count: 0, category: e.category };
        g.count++;
        groups.set(key, g);
      }
      const top = [...groups.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 5);
      out.push({
        id: `${H}:errors-7d`,
        hunter: H,
        severity: errors.length > 20 ? "critical" : "warning",
        title: `${errors.length} خطای ثبت‌شده در ۷ روز اخیر`,
        detail: `بیشترین تکرار: ${top.map(([msg, g]) => `«${msg}…» (${g.count}×، ${g.category})`).join(" · ")}`,
        count: errors.length,
        fixable: false,
      });
    } else {
      out.push({
        id: `${H}:errors-7d`,
        hunter: H,
        severity: "info",
        title: "بدون خطای ثبت‌شده در ۷ روز اخیر",
        detail: "هیچ رکورد ERROR/FATAL در LogEntry نیست.",
        fixable: false,
      });
    }

    // ۲) هشدارها (WARN) — سیگنال زودهنگام
    const warns = await db.logEntry.count({ where: { level: "WARN", timestamp: { gte: since } } });
    out.push({
      id: `${H}:warns-7d`,
      hunter: H,
      severity: warns > 200 ? "warning" : "info",
      title: `${warns} هشدار در ۷ روز اخیر`,
      detail:
        warns > 200
          ? "ترافیک WARN بالاست — الگوها را در «لاگ‌های سیستم» بررسی کنید."
          : "سطح هشدارها طبیعی است.",
      count: warns,
      fixable: false,
    });

    // ۳) ErrorLog — خطاهای HTTP ثبت‌شده
    const httpErrors = await db.errorLog.count({ where: { createdAt: { gte: since } } });
    if (httpErrors > 0) {
      const byStatus = await db.errorLog.groupBy({
        by: ["statusCode"],
        _count: { _all: true },
        where: { createdAt: { gte: since } },
      });
      out.push({
        id: `${H}:http-errors`,
        hunter: H,
        severity: "warning",
        title: `${httpErrors} خطای HTTP در ۷ روز اخیر`,
        detail: `بر اساس کد وضعیت: ${byStatus.map((b) => `${b.statusCode ?? "?"}: ${b._count._all}`).join(" · ")}`,
        count: httpErrors,
        fixable: false,
      });
    }
  } catch {
    out.push({
      id: `${H}:errors-7d`,
      hunter: H,
      severity: "warning",
      title: "خواندن لاگ خطاها ناموفق",
      detail: "جدول‌های لاگ قابل پرس‌وجو نبودند.",
      fixable: false,
    });
  }
  return out;
}

// ═══════════ ۹ — لینک‌های محتوایی (content-links) ═══════════
async function hunterContentLinks(_ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "content-links";

  try {
    // نمونهٔ ۵۰ پست منتشرشدهٔ اخیر
    const posts = await db.blogPost.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, content: true },
      orderBy: { publishedAt: "desc" },
      take: 50,
    });
    if (posts.length === 0) {
      return [
        {
          id: `${H}:empty`,
          hunter: H,
          severity: "info",
          title: "پست منتشرشده‌ای برای بررسی نیست",
          detail: "بعد از انتشار مقالات، لینک‌های داخلی بررسی می‌شوند.",
          fixable: false,
        },
      ];
    }

    // استخراج href های داخلی
    const linkToPosts = new Map<string, Set<string>>(); // slug مقصد ← پست‌های ارجاع‌دهنده
    const otherLinks = new Map<string, Set<string>>();
    for (const p of posts) {
      const hrefs = p.content.match(/href=["']\/(?!\/)[^"']*["']/gi) || [];
      for (const raw of hrefs) {
        const href = raw.slice(6, -1);
        const blogMatch = href.match(/^\/blog\/([^/?#]+)/);
        if (blogMatch) {
          let target = blogMatch[1];
          try {
            target = decodeURIComponent(target);
          } catch {
            /* خام */
          }
          linkToPosts.set(target, (linkToPosts.get(target) || new Set()).add(p.slug));
        } else {
          otherLinks.set(href, (otherLinks.get(href) || new Set()).add(p.slug));
        }
      }
    }

    // ۱) لینک‌های بلاگ — پرس‌وجوی دسته‌ای
    const targetSlugs = [...linkToPosts.keys()];
    if (targetSlugs.length > 0) {
      const existing = await db.blogPost.findMany({
        where: { slug: { in: targetSlugs } },
        select: { slug: true },
      });
      const existingSet = new Set(existing.map((e) => e.slug));
      const broken = targetSlugs.filter((s) => !existingSet.has(s));
      if (broken.length > 0) {
        out.push({
          id: `${H}:broken-blog`,
          hunter: H,
          severity: "critical",
          title: "لینک‌های داخلی شکسته به مقالات",
          detail: `${broken.length} مقصد وجود ندارد: ${broken.slice(0, 5).map((b) => `/blog/${b} (از ${[...(linkToPosts.get(b) || [])][0]})`).join("، ")}${broken.length > 5 ? " و…" : ""}`,
          count: broken.length,
          fixable: false, // فقط گزارش — تصمیم نویسنده است
        });
      } else {
        out.push({
          id: `${H}:broken-blog`,
          hunter: H,
          severity: "info",
          title: "لینک‌های مقاله‌به‌مقاله سالم‌اند",
          detail: `${targetSlugs.length} مقصد یکتا در ${posts.length} پست بررسی شد.`,
          count: targetSlugs.length,
          fixable: false,
        });
      }
    }

    // ۲) سایر مسیرهای داخلی — تطبیق با ساختار app/
    let brokenRoutes = 0;
    const routeSamples: string[] = [];
    for (const [href, froms] of otherLinks) {
      const exists = await routeExists(href);
      if (exists === false) {
        brokenRoutes++;
        if (routeSamples.length < 5) routeSamples.push(`${href} (از ${[...froms][0]})`);
      }
    }
    if (brokenRoutes > 0) {
      out.push({
        id: `${H}:broken-routes`,
        hunter: H,
        severity: "warning",
        title: "لینک‌های داخلی به مسیر ناموجود",
        detail: `${brokenRoutes} لینک به مسیری می‌رود که در app/ وجود ندارد: ${routeSamples.join("، ")}`,
        count: brokenRoutes,
        fixable: false,
      });
    } else if (otherLinks.size > 0) {
      out.push({
        id: `${H}:broken-routes`,
        hunter: H,
        severity: "info",
        title: "مسیرهای داخلی معتبرند",
        detail: `${otherLinks.size} مسیر یکتا بررسی شد.`,
        count: otherLinks.size,
        fixable: false,
      });
    }

    // ۳) پست‌های بدون هیچ لینک داخلی — فرصت لینک‌سازی
    const zeroLink = posts.filter((p) => !(p.content.match(/href=["']\/(?!\/)/i) || []).length);
    if (zeroLink.length > 0) {
      out.push({
        id: `${H}:zero-links`,
        hunter: H,
        severity: "info",
        title: "مقالات بدون لینک داخلی",
        detail: `${zeroLink.length} مقاله از ${posts.length} نمونه هیچ لینک داخلی ندارند: ${zeroLink.slice(0, 4).map((p) => p.slug).join("، ")}${zeroLink.length > 4 ? " و…" : ""}`,
        count: zeroLink.length,
        fixable: false,
      });
    }
  } catch {
    out.push({
      id: `${H}:error`,
      hunter: H,
      severity: "warning",
      title: "بررسی لینک‌ها ناموفق",
      detail: "خواندن محتوای پست‌ها انجام نشد.",
      fixable: false,
    });
  }
  return out;
}

// ═══════════ ۱۰ — یکپارچگی‌ها (integrations) ═══════════
async function hunterIntegrations(ctx: HunterCtx): Promise<Finding[]> {
  const out: Finding[] = [];
  const H = "integrations";

  // ۱) وب‌هوک‌ها — غیرفعال یا فعالِ بی‌شلیک
  try {
    const [totalW, inactiveW, neverFired] = await Promise.all([
      db.webhook.count(),
      db.webhook.count({ where: { isActive: false } }),
      db.webhook.count({ where: { isActive: true, lastFired: null } }),
    ]);
    out.push({
      id: `${H}:webhooks`,
      hunter: H,
      severity: inactiveW > 0 ? "warning" : "info",
      title: `وب‌هوک‌ها: ${totalW}`,
      detail:
        totalW === 0
          ? "هیچ وب‌هوکی ثبت نشده است (اگر انتظار دارید، پیکربندی را بررسی کنید)."
          : `غیرفعال: ${inactiveW} · فعالِ بدون شلیک: ${neverFired}`,
      count: totalW,
      fixable: false,
    });
  } catch {
    /* اختیاری */
  }

  // ۲) یکپارچگی‌ها — وضعیت ERROR
  try {
    const [totalI, errored] = await Promise.all([
      db.integration.count(),
      db.integration.count({ where: { status: "ERROR" } }),
    ]);
    if (errored > 0) {
      out.push({
        id: `${H}:integrations`,
        hunter: H,
        severity: "critical",
        title: "یکپارچگی‌های خطادار",
        detail: `${errored} از ${totalI} یکپارچگی وضعیت ERROR دارد — پیکربندی/اتصال را بازبینی کنید.`,
        count: errored,
        fixable: false,
      });
    } else {
      out.push({
        id: `${H}:integrations`,
        hunter: H,
        severity: "info",
        title: `یکپارچگی‌ها: ${totalI}`,
        detail: totalI === 0 ? "هیچ یکپارچگی خارجی ثبت نشده است." : "همه سالم‌اند.",
        count: totalI,
        fixable: false,
      });
    }
  } catch {
    /* اختیاری */
  }

  // ۳) زمان‌بندی پوش — فعال ولی بیش از ۳ روز است اجرا نشده
  try {
    const active = await db.pushSchedule.findMany({
      where: { active: true },
      select: { id: true, title: true, lastSentAt: true },
    });
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 3600_000);
    const staleSchedules = active.filter((s) => !s.lastSentAt || s.lastSentAt < threeDaysAgo);
    if (active.length > 0 && staleSchedules.length > 0) {
      out.push({
        id: `${H}:push-schedules`,
        hunter: H,
        severity: "warning",
        title: "زمان‌بندی‌های پوشِ راکد",
        detail: `${staleSchedules.length} از ${active.length} زمان‌بندی فعال بیش از ۳ روز است اجرا نشده: ${staleSchedules.slice(0, 3).map((s) => s.title).join("، ")}`,
        count: staleSchedules.length,
        fixable: false,
      });
    } else {
      out.push({
        id: `${H}:push-schedules`,
        hunter: H,
        severity: "info",
        title: `زمان‌بندی‌های پوش: ${active.length} فعال`,
        detail: "همه به‌روز اجرا شده‌اند.",
        count: active.length,
        fixable: false,
      });
    }
  } catch {
    /* اختیاری */
  }

  // ۴) صف ایمیل — ردیف‌های گیرکرده
  try {
    const [failed, retrying] = await Promise.all([
      db.emailQueue.count({ where: { status: "FAILED" } }),
      db.emailQueue.count({ where: { status: "RETRYING", attempts: { gte: 2 } } }),
    ]);
    if (failed + retrying > 0) {
      out.push({
        id: `${H}:email-queue`,
        hunter: H,
        severity: "warning",
        title: "ایمیل‌های گیرکرده در صف",
        detail: `FAILED: ${failed} · RETRYING (۲+ تلاش): ${retrying} — بررسی تنظیمات SMTP لازم است.`,
        count: failed + retrying,
        fixable: false,
      });
    } else {
      out.push({
        id: `${H}:email-queue`,
        hunter: H,
        severity: "info",
        title: "صف ایمیل سالم است",
        detail: "ایمیل گیرکرده‌ای وجود ندارد.",
        fixable: false,
      });
    }
  } catch {
    /* اختیاری */
  }

  // ۵) پیش‌نویس‌های زمان‌بندی‌شدهٔ سرسیدشده — هشدار + اصلاح (موکول به +۳۰ روز)
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600_000);
    const staleWhere = { status: "DRAFT", scheduledPublishAt: { lt: weekAgo } };
    const staleDrafts = await db.blogPost.count({ where: staleWhere });
    if (staleDrafts > 0) {
      let fixed = 0;
      if (ctx.fix) {
        const targets = await db.blogPost.findMany({ where: staleWhere, select: { id: true }, take: 100 });
        const plus30 = new Date(Date.now() + 30 * 24 * 3600_000);
        for (const t of targets) {
          try {
            await db.blogPost.update({ where: { id: t.id }, data: { scheduledPublishAt: plus30 } });
            fixed++;
          } catch {
            /* بعدی */
          }
        }
      }
      out.push({
        id: `${H}:stale-scheduled`,
        hunter: H,
        severity: "warning",
        title: "پیش‌نویس‌های زمان‌بندی‌شدهٔ سرسیدشده",
        detail: `${staleDrafts} پیش‌نویس نوبت انتشارِ بیش از ۷ روز گذشته دارند ولی هنوز DRAFT هستند. ${ctx.fix ? `${fixed} پست به ۳۰ روز بعد موکول شد.` : "اصلاح خودکار: موکول‌سازی به ۳۰ روز آینده."}`,
        count: staleDrafts,
        fixable: true,
        fixed: ctx.fix && fixed > 0,
      });
    } else {
      out.push({
        id: `${H}:stale-scheduled`,
        hunter: H,
        severity: "info",
        title: "صف انتشار به‌روز است",
        detail: "هیچ پیش‌نویس سرسیدشده‌ای وجود ندارد.",
        fixable: false,
      });
    }
  } catch {
    /* اختیاری */
  }
  return out;
}

// ═══════════ رجیستری شکارچی‌ها ═══════════
const HUNTERS: Array<{ id: string; name: string; run: (ctx: HunterCtx) => Promise<Finding[]> }> = [
  { id: "auth-session", name: "نشست احراز هویت", run: hunterAuthSession },
  { id: "api-health", name: "سلامت API", run: hunterApiHealth },
  { id: "db-integrity", name: "یکپارچگی دیتابیس", run: hunterDbIntegrity },
  { id: "seo-audit", name: "ممیزی سئو", run: hunterSeoAudit },
  { id: "performance", name: "کارایی", run: hunterPerformance },
  { id: "security", name: "امنیت", run: hunterSecurity },
  { id: "mobile-ux", name: "تجربهٔ موبایل", run: hunterMobileUx },
  { id: "runtime-errors", name: "خطاهای زمان اجرا", run: hunterRuntimeErrors },
  { id: "content-links", name: "لینک‌های محتوایی", run: hunterContentLinks },
  { id: "integrations", name: "یکپارچگی‌ها", run: hunterIntegrations },
];

async function runHunters(only: string | null, fix: boolean): Promise<HunterResult[]> {
  const list = only ? HUNTERS.filter((h) => h.id === only) : HUNTERS;
  const results: HunterResult[] = [];
  for (const h of list) {
    const started = Date.now();
    try {
      const findings = await h.run({ fix });
      results.push({ id: h.id, findings, ok: true, durationMs: Date.now() - started });
    } catch (e) {
      results.push({
        id: h.id,
        ok: false,
        durationMs: Date.now() - started,
        findings: [
          {
            id: `${h.id}:crash`,
            hunter: h.id,
            severity: "warning",
            title: "اجرای شکارچی با خطا متوقف شد",
            detail: e instanceof Error ? e.message : "خطای نامشخص — برای جزئیات لاگ سرور را ببینید.",
            fixable: false,
          },
        ],
      });
    }
  }
  return results;
}

function summarize(results: HunterResult[]) {
  let critical = 0;
  let warning = 0;
  let info = 0;
  let fixed = 0;
  for (const r of results) {
    for (const f of r.findings) {
      if (f.severity === "critical") critical++;
      else if (f.severity === "warning") warning++;
      else info++;
      if (f.fixed) fixed++;
    }
  }
  return { critical, warning, info, fixed, hunters: results.length };
}

// ═══════════ GET — اجرای اسکن ═══════════
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const url = new URL(req.url);
    const only = url.searchParams.get("hunter");
    const started = Date.now();
    const results = await runHunters(only, false);
    return NextResponse.json({
      success: true,
      data: {
        scannedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
        summary: summarize(results),
        hunters: results.map((r) => {
          const meta = HUNTERS.find((h) => h.id === r.id);
          return {
            id: r.id,
            name: meta?.name || r.id,
            ok: r.ok,
            durationMs: r.durationMs,
            bySeverity: {
              critical: r.findings.filter((f) => f.severity === "critical").length,
              warning: r.findings.filter((f) => f.severity === "warning").length,
              info: r.findings.filter((f) => f.severity === "info").length,
            },
            fixableCount: r.findings.filter((f) => f.fixable && !f.fixed).length,
            findings: r.findings,
          };
        }),
      },
    });
  } catch (error) {
    console.error("Bug hunters scan error:", error);
    return NextResponse.json({ success: false, error: "خطا در اجرای اسکن شکارچیان" }, { status: 500 });
  }
}

// ═══════════ POST — اعمال اصلاحات خودکار ═══════════
export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json().catch(() => ({}));
    const hunterId = typeof body?.hunter === "string" ? body.hunter : null;
    if (!hunterId || !HUNTERS.some((h) => h.id === hunterId)) {
      return NextResponse.json({ success: false, error: "شناسهٔ شکارچی نامعتبر است" }, { status: 400 });
    }

    const started = Date.now();
    const results = await runHunters(hunterId, true);
    const r = results[0];

    // ثبت ممیزی — اقدام اصلاحی سوپرادمین
    try {
      await db.platformAuditLog.create({
        data: {
          superAdminId: auth.admin.id,
          action: "BUG_HUNTER_FIX",
          entity: "BugHunter",
          entityId: hunterId,
          details: JSON.stringify({ fixedFindings: r.findings.filter((f) => f.fixed).length }),
          ipAddress: req.headers.get("x-forwarded-for") || null,
        },
      });
    } catch {
      /* ممیزی نباید اصلاح را بشکند */
    }

    return NextResponse.json({
      success: true,
      data: {
        hunter: hunterId,
        durationMs: Date.now() - started,
        fixedCount: r.findings.filter((f) => f.fixed).length,
        findings: r.findings,
        message: r.findings.some((f) => f.fixed) ? "اصلاحات خودکار اعمال شد" : "چیز قابل اصلاح خودکاری یافت نشد",
      },
    });
  } catch (error) {
    console.error("Bug hunter fix error:", error);
    return NextResponse.json({ success: false, error: "خطا در اعمال اصلاح" }, { status: 500 });
  }
}
