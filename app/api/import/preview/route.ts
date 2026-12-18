import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/user-auth";
import { rateLimitCheck, getClientIp } from "@/lib/rate-limit";
import {
  decodeBuffer,
  detectDelimiter,
  parseCsvMatrix,
  fixPersianMojibake,
  fixMatrixMojibake,
  genericHeaders,
  looksLikeHeaderRow,
  EXCEL_BINARY_EXTS,
  XML_TABLE_EXTS,
  FLAT_TEXT_EXTS,
} from "@/lib/import-parser";

/* ============================================================
 * Task C — POST /api/import/preview
 * پارس سمت سرور فایل‌های درون‌ریزی (fallback ویزارد + API عمومی)
 * ============================================================
 * ورودی (FormData):
 *   file  (required) — فایل xlsx/xlsm/xlsb/xls/xlt/xla/xltx/xltm/ods/xml/fods/
 *                       html/htm/sylk/dif/prn/csv/tsv/txt/json
 *   rows  (optional) — تعداد ردیف نمونهٔ برگشتی (پیش‌فرض ۸، سقف ۲۰٬۰۰۰)
 *
 * خروجی:
 *   {
 *     success: true,
 *     format: "xlsx" | "csv" | "json",
 *     encoding?: "utf-8" | "utf-8bom" | "utf-16le" | "utf-16be" | "windows-1256" | "iso-8859-1",
 *     sheets: [{ name, headers, rows, totalRows }]
 *   }
 *
 * - اکسل با SheetJS خوانده می‌شود (همهٔ شیت‌ها؛ XLS قدیمی BIFF + XLSB +
 *   XLSM + قالب‌های XLT/XLA/XLTX/XLTM + ODS + SpreadsheetML/XML + HTML +
 *   FODS + SYLK/DIF/PRN از مسیر متنی)
 * - CSV/TSV/TXT: تشخیص انکودینگ — UTF-8 BOM ← UTF-8 ← Windows-1256 (فارسی)
 *   ← ISO-8859-1 (fallback لاتین، فقط وقتی هیچ نویسهٔ فارسی‌ای تشخیص داده نشد)
 * - پارس کاملاً در حافظه؛ فایل ذخیره نمی‌شود و ردیف‌ها فقط «نمونه» برمی‌گردند
 *   (مگر این‌که rows بزرگ‌تری درخواست شود — سقف ۲۰٬۰۰۰ برای fallback ایمپورت)
 * ============================================================ */

export const runtime = "nodejs";

/** سقف اندازهٔ فایل قابل پارس — ۲۵ مگابایت */
const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** سقف ردیف‌های برگشتی در پاسخ */
const MAX_RETURN_ROWS = 20_000;
/** حداکثر تعداد شیت گزارش‌شده */
const MAX_SHEETS = 30;

const SUPPORTED_EXTS = new Set<string>([
  ...EXCEL_BINARY_EXTS,
  ...XML_TABLE_EXTS,
  ...FLAT_TEXT_EXTS,
  ".json",
]);

const EXCEL_EXTS = new Set<string>(EXCEL_BINARY_EXTS);
const XML_TEXT_EXTS = new Set<string>(XML_TABLE_EXTS);
const FLAT_EXTS = new Set<string>(FLAT_TEXT_EXTS);

function fileExtension(lowerName: string): string {
  const dot = lowerName.lastIndexOf(".");
  return dot >= 0 ? lowerName.slice(dot) : "";
}

/** پاسخ خطای یکسان (JSON — هرگز crash/HTML) */
function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ success: false, error: message, sheets: [] }, { status });
}

interface SheetPreview {
  name: string;
  headers: string[];
  rows: Record<string, string>[];
  totalRows: number;
}

/** هدرهای تکراری یکتا می‌شوند («قیمت»، «قیمت (۲)») تا کلید ردیف‌ها یکتا بماند */
function dedupeHeaders(headers: string[]): string[] {
  const seen = new Map<string, number>();
  return headers.map((h) => {
    const base = h && h.trim() !== "" ? h.trim() : "(بی‌نام)";
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base} (${n + 1})`;
  });
}

/** ماتریس خام (ردیف اول = سرستون؟ خودکار) → هدر + آبجکت‌های ردیف */
function matrixToPreview(
  matrix: string[][],
  sampleCount: number
): { headers: string[]; rows: Record<string, string>[]; totalRows: number } {
  const clean = matrix.filter((r) => Array.isArray(r) && r.some((c) => (c ?? "").trim() !== ""));
  if (clean.length === 0) return { headers: [], rows: [], totalRows: 0 };

  const hasHeader = looksLikeHeaderRow(clean[0], clean.slice(1));
  const width = Math.max(...clean.map((r) => r.length), 1);
  const rawHeaders = hasHeader ? clean[0] : genericHeaders(width);
  // سلول‌های خالی انتهای هدر → نام عمومی
  const filled = Array.from({ length: width }, (_, i) => {
    const v = (rawHeaders[i] ?? "").toString().trim();
    return v !== "" ? v : `ستون ${i + 1}`;
  });
  const headers = dedupeHeaders(filled);
  const dataRows = hasHeader ? clean.slice(1) : clean;

  const rows: Record<string, string>[] = [];
  for (const row of dataRows.slice(0, sampleCount)) {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] == null ? "" : String(row[i]);
    });
    rows.push(obj);
  }
  return { headers, rows, totalRows: dataRows.length };
}

export async function POST(req: NextRequest) {
  try {
    /* ---- احراز هویت (الگوی /api/import/mapped) ---- */
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;

    /* ---- Rate limit ---- */
    const ip = getClientIp(req);
    const rl = rateLimitCheck(`import-preview:${ip}`, 60, 60_000);
    if (!rl.ok) {
      return errorResponse("درخواست بیش از حد. کمی بعد تلاش کنید.", 429);
    }

    /* ---- FormData ---- */
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return errorResponse("بدنهٔ درخواست باید FormData با فیلد «file» باشد", 400);
    }
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return errorResponse("فایلی ارسال نشده است — فیلد «file» در FormData الزامی است", 400);
    }
    if (file.size > MAX_FILE_BYTES) {
      return errorResponse(
        `حجم فایل بیش از حد مجاز است (سقف ${MAX_FILE_BYTES / (1024 * 1024)} مگابایت)`,
        413
      );
    }
    const rowsParam = Number(form.get("rows") ?? 8);
    const sampleCount = Number.isFinite(rowsParam)
      ? Math.min(Math.max(1, Math.trunc(rowsParam)), MAX_RETURN_ROWS)
      : 8;

    const lowerName = file.name.toLowerCase();
    const ext = fileExtension(lowerName);
    if (ext && !SUPPORTED_EXTS.has(ext)) {
      return errorResponse(
        `فرمت «${ext}» پشتیبانی نمی‌شود — فرمت‌های مجاز: ${Array.from(SUPPORTED_EXTS).join("، ")}`,
        415
      );
    }

    const buffer = new Uint8Array(await file.arrayBuffer());

    /* ---- JSON: آرایه‌ای از رکوردها ---- */
    if (ext === ".json" || (!ext && file.type === "application/json")) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(new TextDecoder("utf-8", { fatal: false }).decode(buffer));
      } catch {
        return errorResponse("فایل JSON نامعتبر است", 422);
      }
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as Record<string, unknown>)?.data)
          ? ((parsed as Record<string, unknown>).data as unknown[]) // FIX(T13): کست تایپ — «data» به‌صورت unknown بود و .length خطای تایپ می‌داد
          : null;
      if (!arr || arr.length === 0) {
        return errorResponse("ساختار JSON پشتیبانی نمی‌شود — باید آرایه‌ای از رکوردها باشد", 422);
      }
      const records = (arr as Record<string, unknown>[]).map((r) =>
        Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v == null ? "" : String(v)]))
      );
      const headers = dedupeHeaders(
        Array.from(new Set(records.flatMap((r) => Object.keys(r)))).map((h) => h || "(بی‌نام)")
      );
      const sheet: SheetPreview = {
        name: "JSON",
        headers,
        rows: records.slice(0, sampleCount),
        totalRows: records.length,
      };
      return NextResponse.json({ success: true, format: "json", sheets: [sheet] });
    }

    /* ---- جدول‌های متنی (SpreadsheetML/XML، FODS، HTML، SYLK/DIF/PRN) ---- */
    if (XML_TEXT_EXTS.has(ext)) {
      const XLSX = await import("xlsx");
      let workbook: import("xlsx").WorkBook;
      try {
        // دیکد با تشخیص انکودینگ (HTML/XML فارسی ذخیره‌شده با cp1256 هم سالم می‌آید)
        const decoded = decodeBuffer(buffer);
        const mojibake = fixPersianMojibake(decoded.text);
        const text = mojibake.fixed ? mojibake.text : decoded.text;
        workbook = XLSX.read(text, { type: "string" });
      } catch {
        return errorResponse(
          `فایل ${ext === ".xml" ? "XML" : ext === ".html" || ext === ".htm" ? "HTML" : "متنی"} جدول قابل‌پارسی ندارد — ` +
            "باید جدول اکسل (SpreadsheetML 2003)، HTML دارای <table>، FODS یا SYLK/DIF/PRN باشد",
          422
        );
      }
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return errorResponse("هیچ جدولی در این فایل پیدا نشد", 422);
      }
      const sheets: SheetPreview[] = [];
      for (const sheetName of workbook.SheetNames.slice(0, MAX_SHEETS)) {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) continue;
        const m = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          raw: false,
          defval: "",
          blankrows: false,
        });
        const matrix = (Array.isArray(m) ? m : []).map((r) =>
          (Array.isArray(r) ? r : [r]).map((c) => (c == null ? "" : String(c)))
        );
        const preview = matrixToPreview(matrix, sampleCount);
        if (preview.totalRows === 0 && preview.headers.length === 0) continue;
        sheets.push({ name: sheetName, ...preview });
      }
      if (sheets.length === 0) {
        return errorResponse("هیچ شیت قابل خواندنی در فایل پیدا نشد", 422);
      }
      return NextResponse.json({ success: true, format: "xlsx", sheets });
    }

    /* ---- اکسل (XLSX/XLSM/XLSB/XLS/XLT/XLA/XLTX/XLTM/ODS) — SheetJS ---- */
    if (EXCEL_EXTS.has(ext) || (!ext && buffer[0] === 0x50 && buffer[1] === 0x4b)) {
      const XLSX = await import("xlsx");
      let workbook: import("xlsx").WorkBook;
      try {
        workbook = XLSX.read(buffer, { type: "array", codepage: 65001 });
      } catch {
        return errorResponse(
          "فایل اکسل قابل خواندن نیست — فایل را در اکسل باز کنید و با نوع XLSX یا CSV دوباره ذخیره کنید",
          422
        );
      }
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return errorResponse("فایل اکسل هیچ شیتی ندارد", 422);
      }
      const sheets: SheetPreview[] = [];
      for (const sheetName of workbook.SheetNames.slice(0, MAX_SHEETS)) {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) continue;
        const m = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          raw: false,
          defval: "",
          blankrows: false,
        });
        let matrix = (Array.isArray(m) ? m : []).map((r) =>
          (Array.isArray(r) ? r : [r]).map((c) => (c == null ? "" : String(c)))
        );
        // ترمیم موجیبک فارسی (اکسل دوباره‌ذخیره‌شده با انکودینگ خراب)
        const fixed = fixMatrixMojibake(matrix);
        if (fixed.fixedCells > 0) matrix = fixed.matrix;
        const preview = matrixToPreview(matrix, sampleCount);
        if (preview.totalRows === 0 && preview.headers.length === 0) continue;
        sheets.push({ name: sheetName, ...preview });
      }
      if (sheets.length === 0) {
        return errorResponse("هیچ شیت قابل خواندنی در فایل اکسل پیدا نشد", 422);
      }
      return NextResponse.json({ success: true, format: "xlsx", sheets });
    }

    /* ---- CSV / TSV / TXT — تشخیص انکودینگ ---- */
    if (FLAT_EXTS.has(ext) || ext === "") {
      // فایل اکسلی که پسوند CSV دارد؟ (خطای رایج کاربران) — پیام شفاف
      if (buffer[0] === 0x50 && buffer[1] === 0x4b) {
        return errorResponse(
          "این فایل اکسل (XLSX) است اما پسوند CSV دارد — پسوند را اصلاح کنید یا فایل را CSV ذخیره کنید",
          422
        );
      }
      // ZIP/XLS قدیمی (OLE2: D0 CF 11 E0) با پسوند csv/txt
      if (buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) {
        return errorResponse(
          "این فایل اکسل قدیمی (XLS) است اما پسوند CSV/TXT دارد — پسوند را به xls اصلاح کنید",
          422
        );
      }

      // ۱) BOM ها + UTF-8 سخت‌گیر + Windows-1256 (فارسی) — از پارسر مشترک
      let decoded = decodeBuffer(buffer);
      let encoding = decoded.encoding as string;

      // ۲) ISO-8859-1 fallback — اگر دیکد cp1256 هیچ نویسهٔ فارسی‌ای نداد،
      //    فایل لاتین است؛ latin1 تفسیر درست‌ترِ بایت‌هاست (بدون نیاز به iconv)
      if (encoding === "windows-1256" && !/[\u0600-\u06FF]/.test(decoded.text)) {
        const latin = Buffer.from(buffer).toString("latin1");
        if (latin.trim() !== "") {
          decoded = { text: latin, encoding: "utf-8" };
          encoding = "iso-8859-1";
        }
      }

      // ۳) ترمیم موجیبک UTF-8 دوباره‌کدشده (Ø¯Ø±ÙˆÙ† …)
      const mojibake = fixPersianMojibake(decoded.text);
      const text = mojibake.fixed ? mojibake.text : decoded.text;

      const delimiter = detectDelimiter(text);
      const matrix = parseCsvMatrix(text, delimiter);
      if (matrix.length === 0) {
        return errorResponse(
          `فایل بعد از دیکد خالی ماند (انکودینگ: ${encoding}) — فایل را با CSV UTF-8 دوباره ذخیره کنید`,
          422
        );
      }
      const preview = matrixToPreview(matrix, sampleCount);
      const sheet: SheetPreview = { name: "CSV", ...preview };
      return NextResponse.json({
        success: true,
        format: "csv",
        encoding,
        delimiter: delimiter === "\t" ? "tab" : delimiter,
        sheets: [sheet],
      });
    }

    return errorResponse("فرمت فایل قابل تشخیص نیست", 415);
  } catch (error) {
    console.error("Import preview error:", error);
    return errorResponse("خطا در پارس فایل — ساختار فایل را بررسی کنید", 500);
  }
}
