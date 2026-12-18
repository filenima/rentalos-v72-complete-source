import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";
import { auditLog } from "@/lib/auth";
import { rateLimitCheck, getClientIp } from "@/lib/rate-limit";
import { toEnglishDigits, parseFlexibleDate, normalizePersianText } from "@/lib/persian";
import { resolveDefaultWarehouse } from "@/lib/stock-movements";
import {
  normalizeHeaderKey,
  IMPORT_FIELD_DEFS,
  sanitizeColumnMap,
  combineCategory,
} from "@/lib/import-parser";

/* ============================================================
 * Task C — POST /api/import/mapped
 * درون‌ریزی با «نگاشت صریح ستون‌ها» (ویزارد ۴ مرحله‌ای)
 * ============================================================
 * دو موجودیت:
 *
 * ۱) equipment (قدیمی — سازگار با کلاینت‌های قبلی):
 *    { entityType: "equipment", data: [...], fileName,
 *      duplicateStrategy, mapping? (فقط AuditLog) }
 *    کلاینت ردیف‌های نرمال‌شده (کلید=فیلد) می‌فرستد.
 *
 * ۲) products (جدید — نگاشت صریح سمت سرور):
 *    {
 *      entityType: "products",
 *      fileName,
 *      mapping:  { "<هدر ستون فایل> | <اندیس ستون به‌صورت رشتهٔ عددی>":
 *                    "<فیلد مقصد>" | "custom:<برچسب>" },
 *      rows:     [ { "<هدر ستون>": "<مقدار خام>" }, ... ],
 *      options?: {
 *        duplicateStrategy?: "skip" | "update",
 *        dryRun?: boolean,          // فقط اعتبارسنجی — هیچ رکوردی ذخیره نمی‌شود
 *        currencyUnit?: "toman" | "rial"
 *      }
 *    }
 *    سرور خودش نگاشت را اعمال می‌کند (منبع حقیقت همین‌جاست) و تشخیص
 *    خودکار سرور را کلاً دور می‌زند — کلید هر مقدار «نام هدر» یا
 *    «شمارهٔ ستون» (رشتهٔ عددی مثل "0"، "1") است؛ کلید ابتدا با هدر
 *    ردیف تطبیق داده می‌شود و اگر نبود به‌عنوان اندیس ستون خوانده می‌شود.
 *    ارقام فارسی نرمال می‌شوند، اعتبارسنجی سطری می‌شود و سپس با Prisma
 *    در جدول Product (با tenant اسکوپ‌شده) درج/به‌روزرسانی می‌کند.
 *
 * فیلدهای کالا: نام*، کد کالا/SKU، دسته‌بندی، واحد شمارش، قیمت خرید،
 * قیمت اجاره روزانه (salePrice)، قیمت اجاره ساعتی (wholesalePrice)،
 * موجودی، حداقل موجودی، توضیحات، بارکد، عکس (URL)، برند + فیلدهای
 * سفارشی (custom:برچسب → به انتهای توضیحات افزوده می‌شود).
 *
 * الگوی route از app/api/import/route.ts پیروی می‌کند:
 * requireUser + rate-limit + AuditLog(BULK_IMPORT) + پاسخ ImportResponse.
 * ============================================================ */

export const runtime = "nodejs";

type DuplicateStrategy = "skip" | "update";

interface ImportError {
  row: number;
  /** فیلد مقصر خطا (اختیاری — برای نمایش ساخت‌یافته در گزارش ویزارد) */
  field?: string;
  message: string;
}

interface ImportResponse {
  success: boolean;
  created: number;
  updated: number;
  skipped: number;
  errors: ImportError[];
  skippedRows: ImportError[];
  error?: string;
  // FIX(T13): پاسخ سهمیهٔ پلن (خطای ۴۰۳ «ارتقا بده») این فیلدها را دارد
  upgrade?: boolean;
  plan?: string;
  limit?: number;
  current?: number;
}

const MAX_ROWS_PER_REQUEST = 5000;
/** سقف تکثیر هر ردیف توسط ستون «تعداد» — محافظ سوءاستفاده */
const MAX_QUANTITY_PER_ROW = 200;

/* ---------- برچسب فارسی → enum ---------- */

const STATUS_FA_MAP: Record<string, string> = {
  // از EQUIPMENT_STATUS_LABEL (lib/rental-format) + واریانت‌های رایج فایل‌ها
  "آزاد": "AVAILABLE", "موجود": "AVAILABLE", "آماده": "AVAILABLE", "در دسترس": "AVAILABLE",
  "اجاره داده": "RENTED", "اجاره‌داده": "RENTED", "اجاره داده شده": "RENTED", "در اجاره": "RENTED",
  "اجاره": "RENTED",
  "رزرو": "RESERVED", "رزروشده": "RESERVED", "رزرو شده": "RESERVED",
  "تعمیرات": "MAINTENANCE", "در تعمیر": "MAINTENANCE", "تعمیر": "MAINTENANCE", "سرویس": "MAINTENANCE",
  "آسیب دیده": "DAMAGED", "آسیب‌دیده": "DAMAGED", "خراب": "DAMAGED", "معیوب": "DAMAGED",
  "از رده خارج": "RETIRED", "غیرفعال": "RETIRED", "اسقاط": "RETIRED",
};

const CONDITION_FA_MAP: Record<string, string> = {
  "نو": "NEW", "جدید": "NEW", "صفر": "NEW", "کار ندیده": "NEW",
  "خوب": "GOOD", "سالم": "GOOD", "عالی": "GOOD", "کارکرده": "GOOD",
  "قابل قبول": "FAIR", "متوسط": "FAIR",
  "فرسوده": "POOR", "ضعیف": "POOR", "استهلاک بالا": "POOR",
};

const VALID_STATUS = new Set([
  "AVAILABLE", "RENTED", "RESERVED", "MAINTENANCE", "DAMAGED", "RETIRED",
]);
const VALID_CONDITION = new Set(["NEW", "GOOD", "FAIR", "POOR"]);

/* ---------- ابزارها ---------- */

function normFa(v: unknown): string {
  return normalizePersianText(String(v ?? "").trim());
}

/** عدد از سلول — ارقام فارسی/عربی + جداکننده‌های هزارگان حذف می‌شوند */
function toNumberLoose(value: unknown, fallback = 0): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value !== "string") return fallback;
  const s = toEnglishDigits(value)
    .replace(/[٫/]/g, ".")
    .replace(/[,،٬\s\u00A0\u200C]/g, "");
  if (s === "") return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

/** تاریخ خرید — جلالی/میلادی/ISO از طریق parseFlexibleDate + سری عددی اکسل */
function parseEquipmentDate(value: unknown): Date | null {
  if (value == null || value === "") return null;
  // سری عددی اکسل: روزهای از 1899-12-30 — بازهٔ ۱۹۵۰ تا ۲۰۶۴
  if (typeof value === "number" && value > 18000 && value < 60000) {
    return new Date(Math.round((value - 25569) * 86_400_000));
  }
  if (typeof value === "string") {
    const s = toEnglishDigits(value.trim());
    if (/^\d{5}$/.test(s) && Number(s) > 18000 && Number(s) < 60000) {
      return new Date(Math.round((Number(s) - 25569) * 86_400_000));
    }
    return parseFlexibleDate(s);
  }
  return null;
}

/**
 * نرمال‌سازی کلیدهای ردیف — همان الگوی /api/import:
 * ۱) کلیدهای فارسی (alias های دیکشنری تجهیزات) → کلید فیلد انگلیسی
 * ۲) کلیدهای فیلد معتبر → دست‌نخورده
 */
let equipmentKeyMap: Record<string, string> | null = null;
function getEquipmentKeyMap(): Record<string, string> {
  if (!equipmentKeyMap) {
    equipmentKeyMap = {};
    for (const field of IMPORT_FIELD_DEFS.equipment) {
      for (const alias of field.aliases) {
        const nk = normalizeHeaderKey(alias);
        if (nk && !(nk in equipmentKeyMap)) equipmentKeyMap[nk] = field.key;
      }
    }
  }
  return equipmentKeyMap;
}

function normalizeRowKeys(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const keyMap = getEquipmentKeyMap();
  const validKeys = new Set(IMPORT_FIELD_DEFS.equipment.map((f) => f.key));
  for (const [rawKey, value] of Object.entries(row)) {
    const key = rawKey.trim();
    if (validKeys.has(key)) {
      out[key] = value;
      continue;
    }
    const mapped = keyMap[normalizeHeaderKey(key)];
    if (mapped && !(mapped in out)) {
      out[mapped] = value;
    }
  }
  return out;
}

/* ============================================================
 * درون‌ریزی کالاها با نگاشت صریح (Task C — products)
 * ============================================================ */

/** فیلدهای مجاز کالا در نگاشت صریح (کلیدهای FieldDef محصولات) */
const PRODUCT_MAPPED_KEYS = new Set(IMPORT_FIELD_DEFS.products.map((f) => f.key));
/** فیلدهای پولی کالا — در DB به ریال ذخیره می‌شوند (تومان ×۱۰) */
const PRODUCT_MONEY_KEYS = new Set(["purchasePrice", "salePrice", "wholesalePrice"]);
/** پیشوند نگاشت «فیلد سفارشی» — مقدار به انتهای توضیحات می‌چسبد */
const CUSTOM_FIELD_PREFIX = "custom:";

/** برچسب فارسی فیلدهای عددی برای پیام خطای سطری */
const PRODUCT_LABELS: Record<string, string> = {
  purchasePrice: "قیمت خرید",
  salePrice: "قیمت اجاره روزانه",
  wholesalePrice: "قیمت اجاره ساعتی",
  stock: "موجودی",
  minStock: "حداقل موجودی",
};

interface ProductMappedOptions {
  strategy: DuplicateStrategy;
  dryRun: boolean;
  /** واحد پول فایل — پیش‌فرض تومان (×۱۰ → ریال) */
  toman: boolean;
  /** کلید یکتای تشخیص تکراری/به‌روزرسانی — انتخاب کاربر در ویزارد (Task 3-a) */
  matchKey: "sku" | "name" | "barcode";
}

/**
 * پاکسازی نگاشت صریح {هدر | اندیس ستون → فیلد | custom:برچسب} — مقادیر نامعتبر حذف می‌شوند.
 * کلید می‌تواند نام هدر ستون یا شمارهٔ ستون (رشتهٔ عددی "0"، "1"، …) باشد.
 */
function sanitizeProductMapping(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 200) break;
    if (typeof v !== "string" || v === "") continue;
    const key = k.slice(0, 200);
    const val = v.slice(0, 120);
    if (PRODUCT_MAPPED_KEYS.has(val) || (val.startsWith(CUSTOM_FIELD_PREFIX) && val.length > CUSTOM_FIELD_PREFIX.length)) {
      out[key] = val;
      count++;
    }
  }
  return count > 0 ? out : null;
}

/**
 * مقدار خام یک ستون از ردیف — کلید نگاشت می‌تواند «نام هدر» یا
 * «شمارهٔ ستون» (رشتهٔ عددی) باشد. ترتیب کلید‌های JSON حفظ می‌شود، پس
 * اندیس ستون = ترتیب ستون‌های فایل اصلی است.
 */
function resolveMappedValue(row: Record<string, unknown>, key: string): unknown {
  if (key in row) return row[key];
  if (/^\d+$/.test(key)) {
    const idx = Number(key);
    const values = Object.values(row);
    if (idx >= 0 && idx < values.length) return values[idx];
  }
  return undefined;
}

/** عدد مثبتِ صحیح از سلول پولی — ارقام فارسی/جداکننده‌ها نرمال؛ نامعتبر = null */
function parseMoneyCell(value: unknown, toman: boolean): bigint | null {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  if (s === "") return null;
  const n = toNumberLoose(s, Number.NaN);
  if (Number.isNaN(n) || n < 0) return null;
  return BigInt(Math.round(n * (toman ? 10 : 1)));
}

/** عدد عمومی (موجودی/حداقل موجودی) — نامعتبر = null */
function parseNumberCell(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  if (s === "") return null;
  const n = toNumberLoose(s, Number.NaN);
  return Number.isNaN(n) ? null : n;
}

/**
 * اعمال نگاشت صریح روی یک ردیف خام → کیسهٔ فیلد (کلید=فیلد API).
 * مقدار «فیلد سفارشی» جداگانه برمی‌گردد تا به توضیحات بچسبد.
 */
function applyProductMapping(
  row: Record<string, unknown>,
  mapping: Record<string, string>
): { bag: Record<string, string>; customs: { label: string; value: string }[] } {
  const bag: Record<string, string> = {};
  const customs: { label: string; value: string }[] = [];
  for (const [header, target] of Object.entries(mapping)) {
    const raw = resolveMappedValue(row, header);
    const value = raw === undefined || raw === null ? "" : String(raw).trim();
    if (target.startsWith(CUSTOM_FIELD_PREFIX)) {
      const label = target.slice(CUSTOM_FIELD_PREFIX.length).trim();
      if (label && value) customs.push({ label: label.slice(0, 60), value: value.slice(0, 300) });
      continue;
    }
    if (value === "" && bag[target] !== undefined) continue; // اولین مقدار پر اولویت دارد
    if (!(target in bag) || value !== "") bag[target] = value;
  }
  return { bag, customs };
}

/** ترکیب توضیحات پایه + برند + فیلدهای سفارشی (خط‌های «برچسب: مقدار») */
function composeDescription(
  base: string,
  brand: string,
  customs: { label: string; value: string }[]
): string | null {
  const parts: string[] = [];
  if (base) parts.push(base.slice(0, 900));
  if (brand) parts.push(`برند: ${brand.slice(0, 100)}`);
  for (const c of customs) parts.push(`${c.label}: ${c.value}`);
  return parts.length > 0 ? parts.slice(0, 20).join(" | ").slice(0, 1900) : null;
}

/**
 * هستهٔ درون‌ریزی کالاها با نگاشت صریح.
 * هر ردیف دقیقاً به یکی از created/updated/skipped/errors ختم می‌شود؛
 * در حالت dryRun هیچ نوشتاری انجام نمی‌شود و شمارنده‌ها «آنچه می‌شد» را می‌گویند.
 */
async function importProductsMapped(
  rowsRaw: Record<string, unknown>[],
  mapping: Record<string, string>,
  tenantId: string,
  req: NextRequest,
  fileName: string | undefined,
  opts: ProductMappedOptions
): Promise<{
  created: number;
  updated: number;
  skipped: number;
  errors: ImportError[];
  skippedRows: ImportError[];
}> {
  const errors: ImportError[] = [];
  const skippedRows: ImportError[] = [];
  let created = 0;
  let updated = 0;
  let skipped = 0;

  /* ---- ۱) پیش‌بارگذاری (بدون کوئری سطر به سطر) ---- */
  const existingProducts = await db.product.findMany({
    where: { tenantId, deletedAt: null },
    select: { id: true, sku: true, name: true, barcode: true },
  });
  const skuMap = new Map<string, string>(); // SKU → id
  for (const p of existingProducts) skuMap.set(p.sku, p.id);
  // فایل بدون کد کالا → نامِ نرمال‌شده کلید یکتای دوم است (الگوی /api/import)
  const nameMap = new Map<string, string>();
  for (const p of existingProducts) {
    const norm = normalizeHeaderKey(p.name || "");
    if (norm && !nameMap.has(norm)) nameMap.set(norm, p.id);
  }
  // کلید یکتای «بارکد» (انتخابی کاربر — Task 3-a)
  const barcodeMap = new Map<string, string>();
  for (const p of existingProducts) {
    const bc = (p.barcode ?? "").trim();
    if (bc && !barcodeMap.has(bc)) barcodeMap.set(bc, p.id);
  }
  const existingCats = await db.productCategory.findMany({
    where: { tenantId },
    select: { id: true, name: true },
  });
  const catMap = new Map<string, string>();
  for (const c of existingCats) if (!catMap.has(c.name)) catMap.set(c.name, c.id);

  /* ---- ۲) طبقه‌بندی ردیف‌ها ---- */
  interface CreateItem {
    row: number;
    sku: string;
    name: string;
    unit: string;
    barcode: string | null;
    description: string | null;
    categoryId: string | null;
    purchasePrice: bigint;
    salePrice: bigint;
    wholesalePrice: bigint | null;
    minStock: number | null;
    imageUrl: string | null;
    stock: number;
  }
  interface UpdateItem {
    row: number;
    productId: string;
    data: Record<string, unknown>;
    newStock: number | undefined;
  }
  const creates: CreateItem[] = [];
  const updates: UpdateItem[] = [];

  let autoSkuCounter = 0;
  const autoSkuStamp = Date.now().toString(36).toUpperCase().slice(-4);
  const autoSkuRand = Math.random().toString(36).toUpperCase().slice(2, 5);
  const seenSkus = new Set<string>();
  const seenNames = new Set<string>();
  const seenBarcodes = new Set<string>();
  const failedCategories = new Set<string>();

  for (let i = 0; i < rowsRaw.length; i++) {
    const idx = i + 1;
    try {
      const { bag, customs } = applyProductMapping(rowsRaw[i], mapping);
      const name = (bag.name ?? "").trim();

      /* نام خالی → سطر جمع/خالی/مزاحم (الگوی /api/import) */
      if (!name) {
        const values = Object.values(bag);
        const hasNumeric = values.some((v) => {
          const n = toEnglishDigits(String(v ?? "").trim());
          return n !== "" && /^-?[\d.,]+$/.test(n) && Number(n.replace(/[.,]/g, "")) !== 0;
        });
        const hasText = values.some(
          (v) => String(v ?? "").trim() !== "" && /[A-Za-z\u0600-\u06FF]{2,}/.test(String(v))
        );
        if (hasNumeric) {
          skipped++;
          skippedRows.push({ row: idx, message: "سطر جمع کل/بدون نام — وارد نشد" });
        } else if (!hasText) {
          skipped++;
          skippedRows.push({ row: idx, message: "سطر خالی/مزاحم — وارد نشد" });
        } else {
          errors.push({ row: idx, field: "name", message: "نام کالا الزامی است" });
        }
        continue;
      }

      /* اعتبارسنجی اعداد — خطای سطری با شمارهٔ ردیف */
      let badNumber: string | null = null;
      let badNumberField: string | null = null;
      for (const key of PRODUCT_MONEY_KEYS) {
        if (bag[key] === undefined) continue;
        if (parseMoneyCell(bag[key], false) === null) {
          badNumber = `«${PRODUCT_LABELS[key] ?? key}» عددی نیست: «${bag[key].slice(0, 30)}»`;
          badNumberField = key;
          break;
        }
      }
      if (!badNumber) {
        for (const key of ["stock", "minStock"]) {
          if (bag[key] === undefined) continue;
          if (parseNumberCell(bag[key]) === null) {
            badNumber = `«${PRODUCT_LABELS[key] ?? key}» عددی نیست: «${bag[key].slice(0, 30)}»`;
            badNumberField = key;
            break;
          }
        }
      }
      if (badNumber) {
        errors.push({ row: idx, field: badNumberField ?? undefined, message: badNumber });
        continue;
      }

      const unitRaw = (bag.unit ?? "").trim();
      const unit = unitRaw && !/^\d+$/.test(toEnglishDigits(unitRaw)) ? unitRaw.slice(0, 20) : "عدد";
      const barcode = (bag.barcode ?? "").trim() || null;
      const brand = (bag.brand ?? "").trim();
      const description = composeDescription((bag.description ?? "").trim(), brand, customs);
      const imageUrl = (bag.imageUrl ?? "").trim() || null;
      const purchasePrice = parseMoneyCell(bag.purchasePrice, opts.toman) ?? BigInt(0);
      const salePrice = parseMoneyCell(bag.salePrice, opts.toman) ?? BigInt(0);
      const wholesalePrice = parseMoneyCell(bag.wholesalePrice, opts.toman);
      const minStock = parseNumberCell(bag.minStock);
      const stock = parseNumberCell(bag.stock) ?? 0;

      /* دسته‌بندی: مقدار مستقیم یا ترکیب گروه اصلی/فرعی */
      let category = (bag.category ?? "").trim();
      if (!category) {
        category = combineCategory(bag.categoryMain ?? "", bag.categorySub ?? "");
      }

      /* SKU: خالی → تولید خودکار یکتا */
      let sku = (bag.sku ?? "").trim();
      const rawSkuEmpty = sku === "";
      if (rawSkuEmpty) {
        autoSkuCounter++;
        sku = `IMP-${autoSkuStamp}-${autoSkuRand}-${String(autoSkuCounter).padStart(4, "0")}`;
        while (seenSkus.has(sku) || skuMap.has(sku)) {
          autoSkuCounter++;
          sku = `IMP-${autoSkuStamp}-${autoSkuRand}-${String(autoSkuCounter).padStart(4, "0")}`;
        }
      }
      if (seenSkus.has(sku)) {
        errors.push({ row: idx, field: "sku", message: `کد کالا تکراری در همین فایل: ${sku.slice(0, 40)}` });
        continue;
      }
      seenSkus.add(sku);

      /* تکراری‌ها — با «کلید یکتای انتخابی کاربر» (sku | name | barcode؛ Task 3-a).
       * کلید خالی در ردیف → fallback به کلید بعدیِ موجود (بارکد←نام، نام←همیشه پر است) */
      const normName = normalizeHeaderKey(name);
      const barcodeKey = (bag.barcode ?? "").trim();
      let existingId: string | undefined;
      if (opts.matchKey === "name") {
        existingId = normName ? nameMap.get(normName) : undefined;
        if (!existingId && normName && seenNames.has(normName)) {
          skipped++;
          skippedRows.push({
            row: idx,
            message: `کالای هم‌نام تکراری در همین فایل: «${name.slice(0, 40)}»`,
          });
          continue;
        }
        if (!existingId && normName) seenNames.add(normName);
      } else if (opts.matchKey === "barcode" && barcodeKey !== "") {
        existingId = barcodeMap.get(barcodeKey);
        if (!existingId && seenBarcodes.has(barcodeKey)) {
          skipped++;
          skippedRows.push({
            row: idx,
            message: `بارکد تکراری در همین فایل: ${barcodeKey.slice(0, 40)}`,
          });
          continue;
        }
        if (!existingId) seenBarcodes.add(barcodeKey);
      } else if (opts.matchKey === "barcode") {
        // ردیف بدون بارکد → مقایسه با نام (الگوی sku خالی)
        existingId = normName ? nameMap.get(normName) : undefined;
        if (!existingId && normName && seenNames.has(normName)) {
          skipped++;
          skippedRows.push({
            row: idx,
            message: `کالای هم‌نام تکراری در همین فایل: «${name.slice(0, 40)}»`,
          });
          continue;
        }
        if (!existingId && normName) seenNames.add(normName);
      } else {
        // پیش‌فرض: SKU دقیق؛ وقتی کد نداریم نامِ نرمال‌شده (رفتار قبلی)
        existingId = skuMap.get(sku);
        if (!existingId && rawSkuEmpty && normName) {
          existingId = nameMap.get(normName);
          if (!existingId && seenNames.has(normName)) {
            skipped++;
            skippedRows.push({
              row: idx,
              message: `کالای هم‌نام تکراری در همین فایل: «${name.slice(0, 40)}»`,
            });
            continue;
          }
          if (!existingId) seenNames.add(normName);
        }
      }

      if (existingId) {
        if (opts.strategy === "update") {
          const data: Record<string, unknown> = {};
          if (bag.salePrice !== undefined) data.salePrice = salePrice;
          if (bag.purchasePrice !== undefined) data.purchasePrice = purchasePrice;
          if (wholesalePrice !== null && bag.wholesalePrice !== undefined) data.wholesalePrice = wholesalePrice;
          if (description) data.description = description;
          if (barcode) data.barcode = barcode;
          if (imageUrl) data.imageUrl = imageUrl;
          if (bag.unit !== undefined) data.unit = unit;
          if (minStock !== null && bag.minStock !== undefined) data.minStock = minStock;
          updates.push({
            row: idx,
            productId: existingId,
            data,
            newStock: bag.stock !== undefined ? Math.max(0, stock) : undefined,
          });
          skuMap.set(sku, existingId);
          if (barcodeKey) barcodeMap.set(barcodeKey, existingId);
        } else {
          skipped++;
          skippedRows.push({
            row: idx,
            message:
              opts.matchKey === "barcode" && barcodeKey
                ? `بارکد تکراری: ${barcodeKey.slice(0, 40)}`
                : opts.matchKey === "name"
                  ? `کالای هم‌نام از قبل موجود: «${name.slice(0, 40)}»`
                  : rawSkuEmpty
                    ? `کالای هم‌نام از قبل موجود: «${name.slice(0, 40)}»`
                    : `کد کالا تکراری: ${sku.slice(0, 40)}`,
          });
        }
        continue;
      }

      /* دسته‌بندی: پیدا/بساز (فقط برای ایجادها — با کش) */
      let categoryId: string | null = null;
      if (category) {
        if (failedCategories.has(category)) {
          errors.push({ row: idx, message: `دسته‌بندی ساخته نشد: ${category.slice(0, 50)}` });
          continue;
        }
        const cached = catMap.get(category);
        if (cached) {
          categoryId = cached;
        } else {
          try {
            const cat = await db.productCategory.create({
              data: { tenantId, name: category.slice(0, 100) },
            });
            catMap.set(category, cat.id);
            categoryId = cat.id;
          } catch {
            failedCategories.add(category);
            errors.push({ row: idx, message: `دسته‌بندی ساخته نشد: ${category.slice(0, 50)}` });
            continue;
          }
        }
      }

      creates.push({
        row: idx,
        sku,
        name: name.slice(0, 190),
        unit,
        barcode,
        description,
        categoryId,
        purchasePrice,
        salePrice,
        wholesalePrice,
        minStock,
        imageUrl,
        stock: Math.max(0, stock),
      });
    } catch (err) {
      errors.push({
        row: idx,
        message: err instanceof Error ? err.message.slice(0, 200) : "خطا در پردازش ردیف کالا",
      });
    }
  }

  /* ---- ۳) درج/به‌روزرسانی (در dryRun فقط شمرده می‌شوند) ---- */
  const needsStock =
    creates.some((c) => c.stock > 0) || updates.some((u) => u.newStock !== undefined);
  let warehouseId: string | null = null;
  if (needsStock && !opts.dryRun) {
    warehouseId = await resolveDefaultWarehouse(tenantId);
  }

  const createOne = async (client: typeof db, item: CreateItem): Promise<void> => {
    const productId = randomUUID();
    await client.product.create({
      data: {
        id: productId,
        tenantId,
        sku: item.sku,
        name: item.name,
        unit: item.unit,
        type: "GOODS",
        barcode: item.barcode,
        description: item.description,
        categoryId: item.categoryId,
        purchasePrice: item.purchasePrice,
        salePrice: item.salePrice,
        wholesalePrice: item.wholesalePrice ?? item.salePrice,
        minStock: item.minStock ?? 0,
        imageUrl: item.imageUrl,
      },
    });
    if (warehouseId && item.stock > 0) {
      await client.stockItem.create({
        data: { tenantId, productId, warehouseId, quantity: item.stock },
      });
      const movementCost = item.purchasePrice > 0 ? item.purchasePrice : null;
      await client.stockMovement.create({
        data: {
          tenantId,
          productId,
          type: "IN",
          quantity: item.stock,
          fromWarehouseId: null,
          toWarehouseId: warehouseId,
          referenceType: "ADJUSTMENT",
          referenceId: null,
          unitCost: movementCost,
        },
      });
    }
  };

  const BATCH = 100;
  for (let i = 0; i < creates.length; i += BATCH) {
    const batch = creates.slice(i, i + BATCH);
    if (opts.dryRun) {
      created += batch.length;
      continue;
    }
    try {
      await db.$transaction(async (tx) => {
        for (const item of batch) {
          await createOne(tx as unknown as typeof db, item);
        }
      });
      created += batch.length;
    } catch {
      // شکست دسته → درج سطری تا خطا دقیقاً به ردیف مقصر نسبت یابد
      for (const item of batch) {
        try {
          await createOne(db, item);
          created++;
        } catch (err) {
          errors.push({
            row: item.row,
            message:
              err instanceof Error && /unique/i.test(err.message)
                ? `کد کالا «${item.sku.slice(0, 40)}» تکراری است`
                : err instanceof Error
                  ? err.message.slice(0, 200)
                  : "خطا در ایجاد کالا",
          });
        }
      }
    }
  }

  const currentStock = new Map<string, number>();
  if (warehouseId && updates.some((u) => u.newStock !== undefined)) {
    const ids = updates.filter((u) => u.newStock !== undefined).map((u) => u.productId);
    const stockItems = await db.stockItem.findMany({
      where: { tenantId, warehouseId, productId: { in: ids } },
      select: { productId: true, quantity: true },
    });
    for (const s of stockItems) currentStock.set(s.productId, s.quantity);
  }

  for (const u of updates) {
    if (opts.dryRun) {
      updated++;
      continue;
    }
    try {
      if (Object.keys(u.data).length > 0) {
        await db.product.update({ where: { id: u.productId }, data: u.data });
      }
      if (warehouseId && u.newStock !== undefined) {
        const currentQty = currentStock.get(u.productId) ?? 0;
        const delta = u.newStock - currentQty;
        if (delta !== 0) {
          const existingItem = await db.stockItem.findUnique({
            where: {
              tenantId_productId_warehouseId: {
                tenantId,
                productId: u.productId,
                warehouseId,
              },
            },
            select: { id: true },
          });
          if (existingItem) {
            await db.stockItem.update({
              where: { id: existingItem.id },
              data: { quantity: u.newStock },
            });
          } else {
            await db.stockItem.create({
              data: { tenantId, productId: u.productId, warehouseId, quantity: u.newStock },
            });
          }
          await db.stockMovement.create({
            data: {
              tenantId,
              productId: u.productId,
              type: delta > 0 ? "IN" : "OUT",
              quantity: Math.abs(delta),
              fromWarehouseId: delta > 0 ? null : warehouseId,
              toWarehouseId: delta > 0 ? warehouseId : null,
              referenceType: "ADJUSTMENT",
              referenceId: null,
              unitCost: null,
            },
          });
        }
      }
      updated++;
    } catch (err) {
      errors.push({
        row: u.row,
        message: err instanceof Error ? err.message.slice(0, 200) : "خطا در به‌روزرسانی کالا",
      });
    }
  }

  await auditLog({
    tenantId,
    action: "BULK_IMPORT",
    entity: "Product",
    entityId: "bulk",
    changes: {
      count: created,
      updated,
      skipped,
      errors: errors.length,
      total: rowsRaw.length,
      strategy: opts.strategy,
      dryRun: opts.dryRun,
      fileName: fileName ?? null,
      mapping,
      matchKey: opts.matchKey,
    },
    req,
  });

  return { created, updated, skipped, errors, skippedRows };
}

/* ============================================================
 * importEquipment — هستهٔ درون‌ریزی
 * هر ردیف دقیقاً به یکی از created/updated/skipped/errors ختم می‌شود.
 * ============================================================ */
async function importEquipment(
  rowsRaw: Record<string, unknown>[],
  tenantId: string,
  req: NextRequest,
  fileName?: string,
  strategy: DuplicateStrategy = "skip",
  /** نگاشت اختیاری ستون→فیلد از ویزارد — فقط برای AuditLog (سازگار با کلاینت‌های قدیمی) */
  columnMap?: Record<string, string>
): Promise<{
  created: number;
  updated: number;
  skipped: number;
  errors: ImportError[];
  skippedRows: ImportError[];
  equipmentCreated: number;
}> {
  const errors: ImportError[] = [];
  const skippedRows: ImportError[] = [];
  let created = 0; // ردیف‌هایی که ≥۱ تجهیز جدید ساختند
  let updated = 0;
  let skipped = 0;
  let equipmentCreated = 0; // تعداد رکورد Equipment واقعی (با تکثیر تعداد)

  /* ---- ۱) پیش‌بارگذاری (بدون کوئری سطر به سطر) ---- */
  const existing = await db.equipment.findMany({
    where: { tenantId, deletedAt: null },
    select: { id: true, code: true, serialNumber: true },
  });
  const codeMap = new Map<string, string>(); // normalized code → id
  const serialMap = new Map<string, string>(); // normalized serial → id
  for (const e of existing) {
    if (e.code) codeMap.set(normFa(e.code), e.id);
    if (e.serialNumber) serialMap.set(normFa(e.serialNumber), e.id);
  }
  const branches = await db.rentalBranch.findMany({
    where: { tenantId },
    select: { id: true, name: true, code: true },
  });
  const branchByName = new Map<string, string>();
  for (const b of branches) {
    branchByName.set(normFa(b.name), b.id);
    if (b.code) branchByName.set(normFa(b.code), b.id);
  }

  /* ---- ۲) تولید کد یکتا EQ-### (ادامه از شماره‌های موجود) ---- */
  let codeCounter = 0;
  for (const c of codeMap.keys()) {
    const m = c.match(/^eq-(\d+)$/i);
    if (m) codeCounter = Math.max(codeCounter, parseInt(m[1], 10));
  }
  const nextCode = (): string => {
    for (;;) {
      codeCounter += 1;
      const candidate = `EQ-${String(codeCounter).padStart(3, "0")}`;
      if (!codeMap.has(normFa(candidate))) return candidate;
    }
  };
  const seenCodes = new Set<string>(); // کدهای دیده‌شده در همین فایل
  const seenSerials = new Set<string>();

  /* ---- ۳) طبقه‌بندی ردیف‌ها ---- */
  // FIX(T13): data از نوع دقیق Prisma تایپ شد (قبلاً Record<string,unknown>
  // بود و createMany/create تایپ‌اِرور می‌داد — رفتار یکسان، فقط تایپ دقیق).
  const creates: { row: number; data: Prisma.EquipmentUncheckedCreateInput }[] = [];
  const updates: { row: number; id: string; data: Record<string, unknown> }[] = [];

  for (let i = 0; i < rowsRaw.length; i++) {
    const row = normalizeRowKeys(rowsRaw[i]);
    const idx = i + 1;
    try {
      const name = String(row.name ?? "").trim();
      if (!name) {
        // سطر جمع/خالی/مزاحم — مثل ایمپورت کالاها رد شود، نه خطا
        const values = Object.values(row);
        const hasNumeric = values.some((v) => {
          const n = toEnglishDigits(String(v ?? "").trim());
          return n !== "" && /^-?[\d.,]+$/.test(n) && Number(n.replace(/[.,]/g, "")) !== 0;
        });
        const hasText = values.some(
          (v) => String(v ?? "").trim() !== "" && /[A-Za-z\u0600-\u06FF]{2,}/.test(String(v))
        );
        if (hasNumeric) {
          skipped++;
          skippedRows.push({ row: idx, message: "سطر جمع کل/بدون نام — وارد نشد" });
        } else if (!hasText) {
          skipped++;
          skippedRows.push({ row: idx, message: "سطر خالی/مزاحم — وارد نشد" });
        } else {
          errors.push({ row: idx, message: "نام تجهیز الزامی است" });
        }
        continue;
      }

      const category = String(row.category ?? "").trim() || "سایر";
      const serialRaw = String(row.serialNumber ?? "").trim();
      const serial = serialRaw || null;
      const brand = String(row.brand ?? "").trim() || null;
      const model = String(row.model ?? "").trim() || null;
      const description = String(row.description ?? "").trim() || null;
      const imageUrl = String(row.imageUrl ?? "").trim() || null;
      const qrToken = String(row.qrToken ?? "").trim() || null;
      const purchasePrice = Math.max(0, Math.trunc(toNumberLoose(row.purchasePrice, 0)));
      const dailyRate = Math.max(0, Math.trunc(toNumberLoose(row.dailyRate, 0)));
      const weeklyRateRaw = row.weeklyRate;
      const monthlyRateRaw = row.monthlyRate;
      const depositAmount = Math.max(0, Math.trunc(toNumberLoose(row.depositAmount, 0)));
      const purchaseDate = parseEquipmentDate(row.purchaseDate);
      const branchId = row.branch ? branchByName.get(normFa(row.branch)) ?? null : null;

      // وضعیت — برچسب فارسی یا enum انگلیسی
      const statusRaw = normFa(row.status).toUpperCase().replace(/\s+/g, "_");
      const status = VALID_STATUS.has(statusRaw)
        ? statusRaw
        : STATUS_FA_MAP[normFa(row.status)] ?? "AVAILABLE";
      const conditionRaw = normFa(row.condition).toUpperCase();
      const condition = VALID_CONDITION.has(conditionRaw)
        ? conditionRaw
        : CONDITION_FA_MAP[normFa(row.condition)] ?? "NEW";

      // تعداد (تکثیر ردیف) — سقف ۲۰۰
      const quantity = Math.min(
        MAX_QUANTITY_PER_ROW,
        Math.max(1, Math.trunc(toNumberLoose(row.quantity, 1)))
      );

      const baseData = {
        tenantId,
        name,
        category,
        serialNumber: serial,
        brand,
        model,
        description,
        imageUrl,
        purchasePrice,
        purchaseDate,
        dailyRate,
        weeklyRate:
          weeklyRateRaw == null || String(weeklyRateRaw).trim() === ""
            ? null
            : Math.max(0, Math.trunc(toNumberLoose(weeklyRateRaw, 0))),
        monthlyRate:
          monthlyRateRaw == null || String(monthlyRateRaw).trim() === ""
            ? null
            : Math.max(0, Math.trunc(toNumberLoose(monthlyRateRaw, 0))),
        depositAmount,
        status,
        condition,
        branchId,
        currentBranchId: branchId,
      };

      /* ---- تکراری‌ها: کد تجهیز یا شماره سریال ---- */
      const codeRaw = String(row.code ?? "").trim();
      const normCode = normFa(codeRaw);
      const normSerial = normFa(serialRaw);
      const existingId =
        (normCode ? codeMap.get(normCode) : undefined) ||
        (normSerial ? serialMap.get(normSerial) : undefined);
      const dupInFile =
        (normCode !== "" && seenCodes.has(normCode)) ||
        (normSerial !== "" && seenSerials.has(normSerial));
      if (normCode !== "") seenCodes.add(normCode);
      if (normSerial !== "") seenSerials.add(normSerial);

      if (existingId || dupInFile) {
        const reason =
          normCode !== "" && codeMap.get(normCode) && existingId === codeMap.get(normCode)
            ? `کد تجهیز «${codeRaw}» قبلاً ثبت شده`
            : normSerial !== "" && serialMap.get(normSerial) && existingId === serialMap.get(normSerial)
              ? `شماره سریال «${serialRaw}» قبلاً ثبت شده`
              : normCode !== "" && seenCodes.has(normCode)
                ? `کد «${codeRaw}» در همین فایل تکرار شده`
                : `شماره سریال «${serialRaw}» در همین فایل تکرار شده`;
        if (strategy === "update" && existingId) {
          updates.push({
            row: idx,
            id: existingId,
            data: {
              name: baseData.name,
              category: baseData.category,
              ...(serial ? { serialNumber: serial } : {}),
              ...(brand ? { brand } : {}),
              ...(model ? { model } : {}),
              ...(description ? { description } : {}),
              ...(imageUrl ? { imageUrl } : {}),
              purchasePrice,
              ...(purchaseDate ? { purchaseDate } : {}),
              dailyRate,
              ...(baseData.weeklyRate != null ? { weeklyRate: baseData.weeklyRate } : {}),
              ...(baseData.monthlyRate != null ? { monthlyRate: baseData.monthlyRate } : {}),
              depositAmount,
              ...(row.status ? { status } : {}),
              ...(row.condition ? { condition } : {}),
              ...(row.branch ? { branchId, currentBranchId: branchId } : {}),
            },
          });
        } else if (strategy === "update" && dupInFile) {
          // تکراری داخل فایل با استراتژی update — ردیف دوم به بعد معنا ندارد
          skipped++;
          skippedRows.push({ row: idx, message: `${reason} — رد شد` });
        } else {
          skipped++;
          skippedRows.push({ row: idx, message: reason });
        }
        continue;
      }

      /* ---- ایجاد (با تکثیر تعداد) ---- */
      const rowCode = codeRaw || nextCode();
      if (codeMap.has(normCode) && normCode !== "") {
        // کد کاربر که قبلاً در DB هست — اینجا نمی‌رسد (بالا هندل شد)، محافظ اضافی
        skipped++;
        skippedRows.push({ row: idx, message: `کد تجهیز «${codeRaw}» قبلاً ثبت شده` });
        continue;
      }
      if (normCode !== "") codeMap.set(normCode, `new:${idx}`);
      creates.push({
        row: idx,
        data: {
          ...baseData,
          code: rowCode,
          // سریال ساخت خودکار مثل POST /api/rental/equipment
          qrToken: qrToken ?? `QR-${rowCode}`,
          serialNumber: serial,
        },
      });
      // ردیف‌های تکثیرشده (تعداد > ۱) — کدهای ادامه‌دار EQ-###-2/3/...
      for (let q = 2; q <= quantity; q++) {
        const extraCode = codeRaw ? `${codeRaw}-${q}` : nextCode();
        codeMap.set(normFa(extraCode), `new:${idx}:${q}`);
        creates.push({
          row: idx,
          data: {
            ...baseData,
            code: extraCode,
            qrToken: `QR-${extraCode}`,
            // سریال یکتا برای نسخه‌های تکثیرشده
            serialNumber: serial ? `${serial} #${q}` : null,
          },
        });
      }
    } catch (err) {
      errors.push({
        row: idx,
        message: err instanceof Error ? err.message : "خطا در پردازش ردیف تجهیز",
      });
    }
  }

  /* ---- ۴) درج گروهی (چانک‌های ۲۰۰تایی) + fallback سطری ---- */
  const BATCH = 200;
  const failedRows = new Set<number>();
  for (let i = 0; i < creates.length; i += BATCH) {
    const batch = creates.slice(i, i + BATCH);
    try {
      const res = await db.equipment.createMany({ data: batch.map((b) => b.data) });
      equipmentCreated += res.count;
    } catch {
      // شکست دسته‌ای → درج سطری برای نسبت‌دادن خطا به ردیف دقیق
      for (const item of batch) {
        try {
          await db.equipment.create({ data: item.data });
          equipmentCreated += 1;
        } catch (err) {
          failedRows.add(item.row);
          errors.push({
            row: item.row,
            message:
              err instanceof Error && /unique/i.test(err.message)
                ? `کد تجهیز «${String(item.data.code ?? "")}» تکراری است`
                : err instanceof Error
                  ? err.message.slice(0, 200)
                  : "خطا در ایجاد تجهیز",
          });
        }
      }
    }
    // ردیف‌های یکتای این چانک → created (فقط اگر خطای سطری نخورده باشند)
    const rowsDone = new Set(batch.map((b) => b.row));
    for (const r of rowsDone) {
      if (!failedRows.has(r)) created++;
    }
  }

  /* ---- ۵) به‌روزرسانی‌ها ---- */
  for (const u of updates) {
    try {
      await db.equipment.update({ where: { id: u.id }, data: u.data });
      updated++;
    } catch (err) {
      errors.push({
        row: u.row,
        message: err instanceof Error ? err.message.slice(0, 200) : "خطا در به‌روزرسانی تجهیز",
      });
    }
  }

  await auditLog({
    tenantId,
    action: "BULK_IMPORT",
    entity: "Equipment",
    entityId: "bulk",
    changes: {
      count: equipmentCreated,
      updated,
      skipped,
      errors: errors.length,
      total: rowsRaw.length,
      fileName: fileName ?? null,
      columnMap: columnMap ?? null,
    },
    req,
  });

  return { created, updated, skipped, errors, skippedRows, equipmentCreated };
}

/* ============================================================
 * Route
 * ============================================================ */
export async function POST(req: NextRequest) {
  try {
    // احراز هویت — فقط کاربران واردشده (الگوی /api/import)
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;
    const tenantId = auth.user.tenantId;

    // Rate limiting (per-IP) — هم‌سطح bulk-import
    const ip = getClientIp(req);
    const rl = rateLimitCheck(`mapped-import:${ip}`, 240, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        {
          success: false,
          created: 0,
          updated: 0,
          skipped: 0,
          errors: [],
          skippedRows: [],
          error: "درخواست بیش از حد. کمی بعد تلاش کنید.",
        } satisfies ImportResponse,
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const entityType = String(body.entityType ?? "");
    if (entityType !== "equipment" && entityType !== "products") {
      return NextResponse.json(
        {
          success: false,
          created: 0,
          updated: 0,
          skipped: 0,
          errors: [],
          skippedRows: [],
          error:
            "نوع موجودیت نامعتبر است — این مسیر فقط «کالاها» و «تجهیزات اجاره» را می‌پذیرد",
        } satisfies ImportResponse,
        { status: 400 }
      );
    }

    const fileName = typeof body.fileName === "string" ? body.fileName.slice(0, 200) : undefined;

    /* ============================================================
     * مسیر جدید: کالاها با نگاشت صریح ستون‌ها (Task C)
     * { entityType: "products", mapping, rows, options }
     * ============================================================ */
    if (entityType === "products") {
      const mapping = sanitizeProductMapping(body.mapping);
      if (!mapping) {
        return NextResponse.json(
          {
            success: false,
            created: 0,
            updated: 0,
            skipped: 0,
            errors: [],
            skippedRows: [],
            error:
              "نگاشت ستون‌ها ارسال نشده یا نامعتبر است — «mapping» باید آبجکتی از {هدر ستون: فیلد مقصد} باشد",
          } satisfies ImportResponse,
          { status: 400 }
        );
      }
      if (!Object.values(mapping).includes("name")) {
        return NextResponse.json(
          {
            success: false,
            created: 0,
            updated: 0,
            skipped: 0,
            errors: [],
            skippedRows: [],
            error: "ستون «نام کالا» نگاشت نشده است — این فیلد اجباری است",
          } satisfies ImportResponse,
          { status: 400 }
        );
      }
      const rows: Record<string, unknown>[] = Array.isArray(body.rows) ? body.rows : [];
      if (rows.length === 0) {
        return NextResponse.json(
          {
            success: false,
            created: 0,
            updated: 0,
            skipped: 0,
            errors: [],
            skippedRows: [],
            error: "ردیفی برای درون‌ریزی ارسال نشده است",
          } satisfies ImportResponse,
          { status: 400 }
        );
      }
      if (rows.length > MAX_ROWS_PER_REQUEST) {
        return NextResponse.json(
          {
            success: false,
            created: 0,
            updated: 0,
            skipped: 0,
            errors: [],
            skippedRows: [],
            error: `حداکثر ${MAX_ROWS_PER_REQUEST} ردیف در هر درخواست مجاز است`,
          } satisfies ImportResponse,
          { status: 400 }
        );
      }

      const options = (body.options ?? {}) as Record<string, unknown>;
      // کلید یکتای انتخابی کاربر — «بارکد» فقط وقتی ستون بارکد نگاشت شده باشد
      const rawMatchKey = options.matchKey;
      let matchKey: ProductMappedOptions["matchKey"] =
        rawMatchKey === "name" || rawMatchKey === "barcode" ? rawMatchKey : "sku";
      if (matchKey === "barcode" && !Object.values(mapping).includes("barcode")) {
        matchKey = "sku";
      }
      const opts: ProductMappedOptions = {
        strategy: options.duplicateStrategy === "update" ? "update" : "skip",
        dryRun: options.dryRun === true,
        toman: options.currencyUnit !== "rial",
        matchKey,
      };

      const result = await importProductsMapped(rows, mapping, tenantId, req, fileName, opts);
      return NextResponse.json({
        success: true,
        created: result.created,
        updated: result.updated,
        skipped: result.skipped,
        errors: result.errors,
        skippedRows: result.skippedRows,
        dryRun: opts.dryRun,
      } satisfies ImportResponse & { dryRun: boolean });
    }

    /* ============================================================
     * مسیر قبلی: تجهیزات اجاره (سازگار با کلاینت‌های موجود)
     * ============================================================ */
    const data: Record<string, unknown>[] = Array.isArray(body.data) ? body.data : [];
    if (data.length === 0) {
      return NextResponse.json(
        {
          success: false,
          created: 0,
          updated: 0,
          skipped: 0,
          errors: [],
          skippedRows: [],
          error: "داده‌ای برای وارد کردن وجود ندارد",
        } satisfies ImportResponse,
        { status: 400 }
      );
    }
    if (data.length > MAX_ROWS_PER_REQUEST) {
      return NextResponse.json(
        {
          success: false,
          created: 0,
          updated: 0,
          skipped: 0,
          errors: [],
          skippedRows: [],
          error: `حداکثر ${MAX_ROWS_PER_REQUEST} ردیف در هر درخواست مجاز است`,
        } satisfies ImportResponse,
        { status: 400 }
      );
    }

    const strategy: DuplicateStrategy = body.duplicateStrategy === "update" ? "update" : "skip";
    // نگاشت دستی ستون‌ها (اختیاری) — فقط برای ثبت در AuditLog
    const columnMap = sanitizeColumnMap(body.mapping);

    // سهمیه تجهیز پلن — مثل POST /api/rental/equipment (منع قطعی، نه silent)
    const { checkEquipmentQuota, quotaResponse } = await import("@/lib/license-quota");
    const quota = await checkEquipmentQuota(tenantId);
    if (!quota.ok && quota.limit >= 0) {
      return quotaResponse(quota);
    }
    if (quota.limit >= 0) {
      // ردیف‌های در حال ایجاد (با تکثیر تعداد) نباید از سهمیه رد شوند
      const planned = data.reduce((sum, r) => {
        const q = Math.min(
          MAX_QUANTITY_PER_ROW,
          Math.max(1, Math.trunc(toNumberLoose(r.quantity, 1)))
        );
        return sum + q;
      }, 0);
      if (quota.current + planned > quota.limit) {
        return NextResponse.json(
          {
            success: false,
            created: 0,
            updated: 0,
            skipped: 0,
            errors: [],
            skippedRows: [],
            error:
              `سهمیه تجهیزات پلن شما کافی نیست — ${quota.limit} تجهیز مجاز، ${quota.current} ثبت شده و این فایل ${planned} تجهیز می‌سازد. ` +
              "پلن خود را ارتقا دهید یا فایل را کوچک‌تر کنید.",
            upgrade: true,
            plan: quota.plan,
            limit: quota.limit,
            current: quota.current,
          } satisfies ImportResponse,
          { status: 403 }
        );
      }
    }

    const result = await importEquipment(data, tenantId, req, fileName, strategy, columnMap);

    return NextResponse.json({
      success: true,
      created: result.created,
      updated: result.updated,
      skipped: result.skipped,
      errors: result.errors,
      skippedRows: result.skippedRows,
      equipmentCreated: result.equipmentCreated,
    } satisfies ImportResponse & { equipmentCreated: number });
  } catch (error) {
    console.error("Mapped import error:", error);
    return NextResponse.json(
      {
        success: false,
        created: 0,
        updated: 0,
        skipped: 0,
        errors: [],
        skippedRows: [],
        error: "خطا در وارد کردن داده — ساختار فایل را بررسی کنید و دوباره تلاش کنید",
      } satisfies ImportResponse,
      { status: 500 }
    );
  }
}
