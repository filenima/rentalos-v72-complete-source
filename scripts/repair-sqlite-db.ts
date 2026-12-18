// ============================================================
// scripts/repair-sqlite-db.ts — بازسازی پایگاه دادهٔ SQLite خراب (7-FIX)
// ============================================================
// زمینه: فایل db/custom.db دچار خرابی بایت‌لایه شده بود (احتمالاً پس از
// OOM/کرش حین checkpoint): درخت-B جدول BlogPost به صفحات overflow ناموجود
// (شماره صفحه > تعداد صفحات فایل) ارجاع می‌داد و ۶ ایندکس (از جمله
// BlogPost_slug_key) تعداد اتصال اشتباه داشتند. نتیجه:
//  - هر کوئری که ستون‌های انتهایی ردیف‌های بلند BlogPost را بخواند
//    (مثل ogImage/updatedAt) با «database disk image is malformed» می‌افتاد؛
//  - sitemap.xml بی‌صدا کل مقالات فارسی بلاگ را از دست داده بود (try/catch
//    داخل app/sitemap.ts خطای Prisma را می‌بلعید) — از ~۵۴۰۰ به ۵۳۷ URL.
//
// راهبرد (بدون ری‌استارت سرورِ در حال اجرا — fdهای باز روی inode قدیمی
// معتبر می‌مانند و پس از تعویض فایل، اتصال‌های جدید فایل سالم را می‌گیرند):
//  ۱) نجات (salvage) تک‌تک ردیف‌های همهٔ جدول‌ها از نمای زندهٔ DB
//     (main+WAL) — ردیف‌های ناخوانا ستون‌به‌ستون نجات داده می‌شوند.
//  ۲) ۱۶ ردیف خراب BlogPost: ۱۲ ردیف با نسخهٔ کامل و سالمِ ۲۲ مگابایتی
//     backups/custom-before-longform-v4.db (تطبیق id+slug) بازگردانی
//     می‌شوند؛ ۴ ردیف بدون منبع، به‌صورت پیش‌نویسِ حداقلی (DRAFT) با
//     متادیتای نجات‌یافته حفظ می‌شوند تا اسلاگ/شناسه از دست نرود.
//  ۳) ساخت db/custom-repaired.db با همان اسکیما (از sqlite_master)،
//     درج ردیف‌ها با همان rowid و بازسازی sqlite_sequence.
//  ۴) تعویض اتمیک: جابجایی سه‌گانهٔ فایل خراب به db/corrupt-backup-<ts>/
//     و گذاشتن فایل سالم در مسیر اصلی.
//
// اجرا:
//   bun scripts/repair-sqlite-db.ts            # dry-run (پیش‌فرض)
//   bun scripts/repair-sqlite-db.ts --apply    # تعویض واقعی فایل
import { Database } from "bun:sqlite";
import { chmodSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const LIVE = join(ROOT, "db", "custom.db");
const OUT = join(ROOT, "db", "custom-repaired.db");
const OLD_BACKUP = join(ROOT, "backups", "custom-before-longform-v4.db");
const APPLY = process.argv.includes("--apply");

/** متادیتای استاب برای ردیف‌های بدون منبع بازیابی (از topic-bank v5) */
const STUB_META: Record<string, { category: string; focusKeyword: string }> = {
  "generator-rental-complete-guide-1404": { category: "اجاره تجهیزات", focusKeyword: "اجاره ژنراتور" },
  "event-tent-rental-guide": { category: "اجاره تجهیزات", focusKeyword: "اجاره چادر رویدادی" },
  "crane-rental-guide-iran": { category: "اجاره تجهیزات", focusKeyword: "اجاره جرثقیل" },
  "mashhad-rental-market-guide": { category: "بازاریابی و رشد", focusKeyword: "اجاره تجهیزات مشهد" },
};

type Row = Record<string, unknown>;

interface TablePlan {
  name: string;
  cols: string[];
  hasIntPkAlias: boolean; // ستون INTEGER PRIMARY KEY → همان rowid است
  rows: Row[]; // ردیف‌های سالم + کلید __rowid
  lostRowids: number[]; // اصلاً خوانده نشدند
  partialRowids: number[]; // ستون‌به‌ستون نجات داده شدند
}

function main() {
  if (!existsSync(LIVE)) throw new Error(`DB اصلی پیدا نشد: ${LIVE}`);
  if (existsSync(OUT)) {
    rmSync(OUT);
    for (const ext of ["-wal", "-shm"]) if (existsSync(OUT + ext)) rmSync(OUT + ext);
  }

  const live = new Database(LIVE); // read-write تا WAL به‌درستی merge شود (فقط می‌خوانیم)
  const report: Record<string, unknown> = { startedAt: new Date().toISOString() };

  try {
    // ── اسنپ‌شات پایدار برای کل عملیات نجات ──
    live.run("BEGIN");

    const master = live
      .query("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rootpage")
      .all() as Array<{ type: string; name: string; sql: string }>;
    const tables = master.filter((m) => m.type === "table");
    const others = master.filter((m) => m.type !== "table");

    // پراگماهای فایل اصلی
    const pragmas = {
      page_size: (live.query("PRAGMA page_size;").get() as Row)["page_size"] as number,
      auto_vacuum: (live.query("PRAGMA auto_vacuum;").get() as Row)["auto_vacuum"] as number,
      user_version: (live.query("PRAGMA user_version;").get() as Row)["user_version"] as number,
      encoding: (live.query("PRAGMA encoding;").get() as Row)["encoding"] as string,
    };

    // ── نجات جدول‌به‌جدول ──
    const plans: TablePlan[] = [];
    for (const t of tables) {
      const info = live.query(`PRAGMA table_info("${t.name}")`).all() as Array<{
        name: string; type: string; pk: number;
      }>;
      const cols = info.map((c) => c.name);
      const pkCols = info.filter((c) => c.pk > 0);
      const hasIntPkAlias =
        pkCols.length === 1 && pkCols[0].pk === 1 && pkCols[0].type.toUpperCase() === "INTEGER" && !cols.includes("rowid");
      const selCols = [...(hasIntPkAlias ? [] : ["rowid"]), ...cols.map((c) => `"${c}"`)];

      let rowids: number[] = [];
      try {
        rowids = (live.query(`SELECT rowid FROM "${t.name}"`).all() as Array<Row>).map((r) => Number(r.rowid));
      } catch {
        rowids = [];
      }

      const fullStmt = live.query(`SELECT ${selCols.join(", ")} FROM "${t.name}" WHERE rowid=?`);
      const rows: Row[] = [];
      const lostRowids: number[] = [];
      const partialRowids: number[] = [];

      for (const rid of rowids) {
        try {
          const r = fullStmt.get(rid) as Row | null;
          if (r) rows.push({ ...r, __rowid: rid });
        } catch {
          // ستون‌به‌ستون نجات
          const salvaged: Row = { __rowid: rid };
          let anyOk = false;
          for (const c of cols) {
            try {
              (salvaged as Record<string, unknown>)[c] = (
                live.query(`SELECT "${c}" v FROM "${t.name}" WHERE rowid=?`).get(rid) as Row
              )?.v ?? null;
              anyOk = true;
            } catch {
              (salvaged as Record<string, unknown>)[c] = null;
            }
          }
          if (anyOk) {
            rows.push(salvaged);
            partialRowids.push(rid);
          } else {
            lostRowids.push(rid);
          }
        }
      }
      plans.push({ name: t.name, cols, hasIntPkAlias, rows, lostRowids, partialRowids });
    }

    // نکته: تراکنش فقط-خواندنی است؛ ROLLBACK بدون تلاش برای checkpoint تمام
    // می‌شود (COMMIT در WAL هنگام خروج آخرین خواننده checkpoint می‌زند و روی
    // صفحات خراب با SQLITE_CORRUPT می‌افتد).
    live.run("ROLLBACK");

    // ── گزارش نجات ──
    const blogPlan = plans.find((p) => p.name === "BlogPost")!;
    console.log(`جدول‌ها: ${plans.length} | ردیف‌های BlogPost: ${blogPlan.rows.length} سالم + ${blogPlan.partialRowids.length} ناقص + ${blogPlan.lostRowids.length} ازدست‌رفته`);
    for (const p of plans) {
      if (p.lostRowids.length || p.partialRowids.length) {
        console.log(`  ⚠ ${p.name}: ناقص=${p.partialRowids.length} ازدست‌رفته=${p.lostRowids.length}`);
      }
    }

    // ── بازگردانی/استاب کردن ردیف‌های ناقص BlogPost ──
    const restoredFromBackup: string[] = [];
    const stubbed: string[] = [];
    let oldBackup: Database | null = null;
    if (blogPlan.partialRowids.length && existsSync(OLD_BACKUP)) oldBackup = new Database(OLD_BACKUP, { readonly: true });
    const nowMs = Date.now();
    for (const row of blogPlan.rows) {
      if (!blogPlan.partialRowids.includes(row.__rowid as number)) continue;
      const slug = String(row.slug ?? "");
      let restored = false;
      if (oldBackup) {
        const src = oldBackup
          .query(
            `SELECT ${blogPlan.cols.map((c) => `"${c}"`).join(", ")} FROM BlogPost WHERE slug=? AND id=?`
          )
          .get(slug, row.id) as Row | null;
        if (src) {
          for (const c of blogPlan.cols) row[c] = src[c];
          row.updatedAt = nowMs; // نشانهٔ تعمیر + سیگنال تازگی
          restored = true;
          restoredFromBackup.push(slug);
        }
      }
      if (!restored) {
        // استاب حداقلی — محتوا بازگشت‌ناپذیر است؛ DRAFT تا بازتولید توسط تیم محتوا
        row.content = "";
        row.status = "DRAFT";
        row.readingTime = 5;
        row.createdAt = nowMs;
        row.updatedAt = nowMs;
        row.publishedAt = null;
        row.coverImage = row.coverImage ?? null;
        row.category = STUB_META[slug]?.category ?? "TUTORIAL";
        row.focusKeyword = STUB_META[slug]?.focusKeyword ?? null;
        row.metaTitle = null;
        row.metaDescription = row.excerpt ?? null;
        row.ogImage = null;
        row.canonicalUrl = null;
        row.authorId = null;
        row.tags = null;
        row.scheduleOrder = null;
        row.scheduledPublishAt = null;
        stubbed.push(slug);
      }
    }
    oldBackup?.close();
    console.log(`بازگردانی از بکاپ ۱۸ آبان: ${restoredFromBackup.length} → ${restoredFromBackup.join(", ") || "-"}`);
    console.log(`استاب DRAFT (بدون منبع): ${stubbed.length} → ${stubbed.join(", ") || "-"}`);

    // ── ساخت فایل سالم ──
    const out = new Database(OUT);
    try {
      out.run(`PRAGMA page_size=${pragmas.page_size};`);
      out.run(`PRAGMA auto_vacuum=${pragmas.auto_vacuum};`);
      out.run(`PRAGMA encoding='${pragmas.encoding}';`);
      out.run(`PRAGMA user_version=${pragmas.user_version};`);
      out.run("PRAGMA journal_mode=WAL;");
      out.run("PRAGMA foreign_keys=OFF;");
      out.run("BEGIN");
      for (const m of [...tables, ...others]) out.run(m.sql + ";");
      for (const p of plans) {
        if (p.rows.length === 0) continue;
        const colList = [...(p.hasIntPkAlias ? [] : ["rowid"]), ...p.cols.map((c) => `"${c}"`)].join(", ");
        const holders = [...(p.hasIntPkAlias ? [] : ["rowid"]), ...p.cols].map(() => "?").join(", ");
        const stmt = out.prepare(`INSERT INTO "${p.name}" (${colList}) VALUES (${holders})`);
        for (const r of p.rows) {
          const vals = [
            ...(p.hasIntPkAlias ? [] : [r.__rowid]),
            ...p.cols.map((c) => {
              const v = r[c];
              return v instanceof Uint8Array ? v : v;
            }),
          ];
          stmt.run(...vals);
        }
      }
      // sqlite_sequence — دقیقاً مطابق منبع
      try {
        const seqs = live.query("SELECT name, seq FROM sqlite_sequence").all() as Array<Row>;
        for (const s of seqs) {
          out.run("INSERT INTO sqlite_sequence(name, seq) VALUES (?, ?)", [s.name, Number(s.seq)]);
        }
      } catch {
        /* بدون جدول AUTOINCREMENT */
      }
      out.run("COMMIT");
    } finally {
      out.close();
    }

    // ── اعتبارسنجی فایل جدید ──
    const verify = new Database(OUT);
    try {
      const qc = (verify.query("PRAGMA quick_check;").all() as Array<Row>).filter(
        (r) => Object.values(r)[0] !== "ok"
      );
      if (qc.length) throw new Error(`فایل تعمیرشده هم چنان مشکل دارد: ${JSON.stringify(qc).slice(0, 300)}`);
      const pub = (verify.query("SELECT COUNT(*) c FROM BlogPost WHERE status='PUBLISHED'").get() as Row).c;
      const emptyOg = (
        verify.query("SELECT COUNT(*) c FROM BlogPost WHERE status='PUBLISHED' AND (ogImage IS NULL OR ogImage='')").get() as Row
      ).c;
      console.log(`✅ quick_check سالم | BlogPost منتشرشده: ${pub} | بدون ogImage: ${emptyOg}`);
      report.verify = { quickCheck: "ok", published: pub, emptyOgImage: emptyOg };

      // مقایسهٔ تعداد ردیف‌ها
      const mismatches: string[] = [];
      for (const p of plans) {
        const n = (verify.query(`SELECT COUNT(*) c FROM "${p.name}"`).get() as Row).c;
        if (n !== p.rows.length) mismatches.push(`${p.name}: ${p.rows.length}→${n}`);
      }
      console.log(mismatches.length ? `⚠ اختلاف تعداد: ${mismatches.join(", ")}` : "✅ تعداد ردیف همهٔ جدول‌ها یکسان");
    } finally {
      verify.close();
    }

    report.tables = plans.map((p) => ({ name: p.name, rows: p.rows.length, lost: p.lostRowids, partial: p.partialRowids }));
    report.restoredFromBackup = restoredFromBackup;
    report.stubbed = stubbed;
    writeFileSync(join(ROOT, "db", `repair-report-${Date.now()}.json`), JSON.stringify(report, null, 1));

    // ── تعویض ──
    if (!APPLY) {
      console.log("\n(dry-run — فایل سالم در db/custom-repaired.db آماده است؛ برای تعویض: --apply)");
      return;
    }
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    const bakDir = join(ROOT, "db", `corrupt-backup-${ts}`);
    mkdirSync(bakDir, { recursive: true });
    renameSync(LIVE, join(bakDir, "custom.db"));
    for (const ext of ["-wal", "-shm"]) if (existsSync(LIVE + ext)) renameSync(LIVE + ext, join(bakDir, `custom.db${ext}`));
    renameSync(OUT, LIVE);
    chmodSync(LIVE, 0o755);
    console.log(`\n✅ تعویض انجام شد — فایل خراب: ${bakDir}`);

    // بررسی نهایی روی مسیر اصلی
    const final = new Database(LIVE);
    try {
      const qc = (final.query("PRAGMA quick_check;").all() as Array<Row>).filter((r) => Object.values(r)[0] !== "ok");
      console.log(`بررسی نهایی db/custom.db: ${qc.length === 0 ? "سالم ✅" : JSON.stringify(qc).slice(0, 200)}`);
    } finally {
      final.close();
    }
  } finally {
    live.close();
  }
}

main();
