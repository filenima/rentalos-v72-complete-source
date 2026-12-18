"use client";

/* ============================================================
 * Task C — ویزارد درون‌ریزی پیشرفته (بازسازی کامل — نسخهٔ رنتال)
 * components/modules/import-wizard.tsx
 * ============================================================
 * خواستهٔ مالک: «کاربر فایلی می‌فرستاد؛ ستون‌هایی که درست تشخیص
 * داده نمی‌شوند را کاربر بتواند دستی انتخاب کند آن ستون برای
 * چیست، بعد درون‌ریزی شود. همهٔ فرمت‌ها و همهٔ انواع اکسل.»
 *
 * مرحله ۱ — بارگذاری: drag&drop/انتخاب فایل (XLSX/XLSM/XLS/ODS/
 *   CSV/TSV/TXT/JSON)، حجم/فرمت/انکودینگ، انتخاب شیت (اکسل چند-شیتی)،
 *   کلید «تصحیح خودکار انکودینگ فارسی»، چسباندن مستقیم از کلیپ‌بورد.
 *   پارس سمت کلاینت با SheetJS؛ اگر مرورگر نتوانست، به‌صورت خودکار
 *   فایل به POST /api/import/preview (پارس سروری) می‌رود.
 *
 * مرحله ۲ — پیش‌نمایش و نگاشت ستون‌ها (هسته): جدول ۸ ردیف اول فایل +
 *   جدول «هر ستون (حرف ستون + هدر + ۳ نمونه) → فیلد مقصد» با دراپ‌داون
 *   فارسی؛ گزینه‌های ویژهٔ «نادیده گرفتن این ستون» و «فیلد سفارشی»؛
 *   بج «پیشنهاد خودکار» برای تشخیص مطمئن و بج کهربایی برای استنتاج
 *   نامطمئن؛ شمارندهٔ زندهٔ «X از Y ستون نگاشت شده»؛ فیلد اجباری
 *   (نام کالا) بدون نگاشت، دکمهٔ بعدی را قفل می‌کند.
 *   Task 8-FIX: هشدار درون‌خطی «نگاشت تکراری» زیر هر دراپ‌داون + بج
 *   «قالب ذخیره‌شده» + کلید «ذخیرهٔ نگاشت برای دفعات بعد» (قالب امضادارِ
 *   ردیف هدر در localStorage — دفعهٔ بعد با همان ترتیب هدرها خودکار
 *   اعمال می‌شود).
 *
 * مرحله ۳ — گزینه‌ها: «ردیف اول = سرستون» (تشخیص خودکار — قابل تغییر)،
 *   استراتژی تکراری‌ها (به‌روزرسانی با کد کالا / رد کردن)،
 *   «فقط اعتبارسنجی (ذخیره نکن)» — Dry-Run، واحد پول فایل.
 *
 * مرحله ۴ — اجرا و گزارش: نوار پیشرفت + شمارندهٔ زنده، سپس خلاصهٔ
 *   ایجاد/به‌روزرسانی/ردشده + دلیل رد هر ردیف (اسکرول، حداکثر ۹۶rem)،
 *   خروجی CSV خطاها، «دانلود قالب نمونه» (Excel/CSV با هدر فارسی)،
 *   درون‌ریزی مجدد فقط ردیف‌های ناموفق.
 *
 * موجودیت‌ها: کالاها (POST /api/import/mapped — نگاشت صریح سمت سرور)،
 * تجهیزات اجاره (POST /api/import/mapped — مسیر قبلی)، مشتریان و
 * فاکتورها (POST /api/import). فیلدهای کالا: نام*، کد کالا/SKU،
 * دسته‌بندی، واحد شمارش، قیمت خرید، قیمت اجاره روزانه، قیمت اجاره
 * ساعتی، موجودی، حداقل موجودی، توضیحات، بارکد، عکس (URL)، برند و
 * فیلدهای سفارشی (به انتهای توضیحات می‌چسبند).
 * ============================================================ */

import * as React from "react";
import {
  Upload,
  FileSpreadsheet,
  FileJson,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  Package,
  Users,
  ShoppingCart,
  Wrench,
  Loader2,
  Wand2,
  SlidersHorizontal,
  Table2,
  KeyRound,
  ClipboardPaste,
  Wallet,
  BookmarkPlus,
  RefreshCw,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Download,
  ChevronDown,
  Info,
  Languages,
  Settings2,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toPersianDigits, toEnglishDigits } from "@/lib/persian";
import { authFetch } from "@/lib/auth-fetch";
import { useToast } from "@/hooks/use-toast";
import {
  decodeBuffer,
  detectDelimiter,
  parseCsvMatrix,
  normalizeDigits,
  isBlankOrNumeric,
  parseMatrixSmart,
  fixPersianMojibake,
  fixMatrixMojibake,
  IMPORT_FIELD_DEFS,
  autoDetectMappingDetailed,
  inferMappingFromData,
  guessEntityFromHeaders,
  normalizeHeaderKey,
  EXCEL_BINARY_EXTS,
  XML_TABLE_EXTS,
  FLAT_TEXT_EXTS,
} from "@/lib/import-parser";
import type { FieldDef } from "@/lib/import-parser";

/* ============================================================
 * انواع و ثابت‌ها
 * ============================================================ */

type ImportEntity = "products" | "customers" | "invoices" | "equipment";
type WizardStep = 1 | 2 | 3 | 4;
type DuplicateStrategy = "skip" | "update";
/** کلید یکتای تشخیص تکراری/به‌روزرسانی کالا — انتخاب کاربر (Task 3-a) */
type ProductMatchKey = "sku" | "name" | "barcode";
/** واحد پول فایل — DB ریال است؛ فرم‌های رنتال تومانی‌اند */
type CurrencyUnit = "toman" | "rial";

/** entityType که API انتظار دارد: customers → parties */
const apiEntity = (e: ImportEntity): "products" | "parties" | "invoices" | "equipment" =>
  e === "customers" ? "parties" : e;

const MAX_IMPORT_ROWS = 100000;
/** سقف حجم فایل — هماهنگ با MAX_FILE_BYTES در /api/import/preview (۲۵ مگابایت) */
const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** اندازهٔ چانک ارسالی به سرور — عمداً کوچک‌تر از سقف MAX_ROWS_PER_REQUEST (۵۰۰۰) در /api/import/mapped */
const IMPORT_CHUNK_SIZE = 250;
/** آستانهٔ فایل حجیم — بالاتر از این، هشدار + پیشنهاد «فقط ۵۰۰۰ ردیف اول» نمایش داده می‌شود */
const HUGE_FILE_ROWS = 20000;
/** سقف پیشنهادی برش فایل حجیم — هماهنگ با MAX_ROWS_PER_REQUEST در /api/import/mapped */
const SUGGESTED_IMPORT_ROWS = 5000;
/** سقف ردیف‌های پارس سروری (fallback) — هماهنگ با /api/import/preview */
const MAX_SERVER_ROWS = 20000;

/* گزینه‌های ویژهٔ دراپ‌داون نگاشت */
const MAP_IGNORE = "__ignore__";
const MAP_CUSTOM = "__custom__";
const CUSTOM_PREFIX = "custom:";

/* زمان‌بندی تلاش مجدد چانک (ثانیه) — پوشش چرخهٔ بازیابی سرور */
const RETRY_WAITS_SEC = [4, 12, 35, 70, 120];
const CHUNK_TIMEOUT_MS = 240_000;

const ENTITY_META: Record<
  ImportEntity,
  { label: string; icon: React.ElementType; fields: FieldDef[] }
> = {
  products: { label: "کالاها", icon: Package, fields: IMPORT_FIELD_DEFS.products },
  customers: { label: "مشتریان", icon: Users, fields: IMPORT_FIELD_DEFS.customers },
  invoices: { label: "فاکتورها", icon: ShoppingCart, fields: IMPORT_FIELD_DEFS.invoices },
  equipment: { label: "تجهیزات اجاره", icon: Wrench, fields: IMPORT_FIELD_DEFS.equipment },
};

const STEPS: { n: WizardStep; label: string; icon: React.ElementType }[] = [
  { n: 1, label: "بارگذاری فایل", icon: Upload },
  { n: 2, label: "پیش‌نمایش و نگاشت", icon: Table2 },
  { n: 3, label: "گزینه‌ها", icon: Settings2 },
  { n: 4, label: "اجرا و گزارش", icon: CheckCircle2 },
];

/* فیلدهای عددی (کالا/فاکتور) — ارقام فارسی نرمال می‌شوند */
const NUMERIC_FIELDS = new Set([
  "salePrice",
  "purchasePrice",
  "purchasePriceAvg",
  "purchasePriceLast",
  "wholesalePrice",
  "minStock",
  "total",
  "stock",
]);

/* فیلدهای پولی کالا — تومان ×۱۰ → ریال (سمت سرور) */
const PRODUCT_MONEY_FIELDS = new Set(["purchasePrice", "salePrice", "wholesalePrice"]);

/* فیلدهای پولی تجهیزات (ریال در DB) */
const EQUIPMENT_MONEY_FIELDS = new Set([
  "purchasePrice",
  "dailyRate",
  "weeklyRate",
  "monthlyRate",
  "depositAmount",
]);

/* برچسب فارسی → enum (پیش‌نمایش کلاینت؛ سرور نسخهٔ معتبر خودش را دارد) */
const STATUS_FA_PREVIEW: Record<string, string> = {
  "آزاد": "AVAILABLE", "موجود": "AVAILABLE", "آماده": "AVAILABLE", "در دسترس": "AVAILABLE",
  "اجاره داده": "RENTED", "اجاره‌داده": "RENTED", "اجاره داده شده": "RENTED", "در اجاره": "RENTED", "اجاره": "RENTED",
  "رزرو": "RESERVED", "رزروشده": "RESERVED", "رزرو شده": "RESERVED",
  "تعمیرات": "MAINTENANCE", "در تعمیر": "MAINTENANCE", "تعمیر": "MAINTENANCE", "سرویس": "MAINTENANCE",
  "آسیب دیده": "DAMAGED", "آسیب‌دیده": "DAMAGED", "خراب": "DAMAGED", "معیوب": "DAMAGED",
  "از رده خارج": "RETIRED", "غیرفعال": "RETIRED", "اسقاط": "RETIRED",
};
const STATUS_FA_LABEL: Record<string, string> = {
  AVAILABLE: "آزاد", RENTED: "اجاره‌داده", RESERVED: "رزروشده",
  MAINTENANCE: "تعمیرات", DAMAGED: "آسیب‌دیده", RETIRED: "از رده خارج",
};
const CONDITION_FA_PREVIEW: Record<string, string> = {
  "نو": "NEW", "جدید": "NEW", "صفر": "NEW",
  "خوب": "GOOD", "سالم": "GOOD", "عالی": "GOOD", "کارکرده": "GOOD",
  "قابل قبول": "FAIR", "متوسط": "FAIR",
  "فرسوده": "POOR", "ضعیف": "POOR",
};
const CONDITION_FA_LABEL: Record<string, string> = {
  NEW: "نو", GOOD: "خوب", FAIR: "قابل قبول", POOR: "فرسوده",
};

/* مقدار نمونه برای «دانلود قالب نمونه» — بر اساس کلید فیلد */
const SAMPLE_VALUE_BY_KEY: Record<string, string> = {
  name: "دوربین سونی A7 III",
  sku: "CAM-001",
  code: "C-1001",
  stock: "2",
  minStock: "1",
  unit: "عدد",
  salePrice: "1500000",
  purchasePrice: "85000000",
  wholesalePrice: "250000",
  category: "دوربین",
  barcode: "6261234567890",
  description: "بدنه + لنز ۲۸-۷۰",
  imageUrl: "https://example.com/camera.jpg",
  brand: "سونی",
  type: "مشتری",
  phone: "02188776655",
  mobile: "09121234567",
  nationalId: "0012345678",
  economicCode: "411356789012",
  taxId: "12345678901",
  email: "ali@example.com",
  address: "تهران، خیابان ولیعصر، پلاک ۱۰",
  number: "1001",
  date: "1403/05/12",
  partyCode: "C-1001",
  total: "12500000",
  serialNumber: "SN-1001",
  dailyRate: "1500000",
  weeklyRate: "9000000",
  monthlyRate: "30000000",
  depositAmount: "20000000",
  purchaseDate: "1402/03/15",
  status: "آزاد",
  condition: "نو",
  branch: "",
  quantity: "1",
};

/* قالب نمونهٔ کالاها — هدرهای استاندارد رنتال + ۳ ردیف نمونه (مبالغ تومانی) */
const PRODUCT_TEMPLATE_HEADERS = [
  "نام کالا", "کد کالا", "دسته‌بندی", "واحد", "قیمت خرید", "قیمت اجاره روزانه",
  "قیمت اجاره ساعتی", "موجودی", "حداقل موجودی", "بارکد", "برند", "توضیحات",
];
const PRODUCT_TEMPLATE_ROWS: string[][] = [
  ["دوربین سونی A7 III", "CAM-001", "دوربین", "عدد", "85000000", "1500000", "180000", "2", "1", "6261234567890", "سونی", "بدنه + لنز ۲۸-۷۰"],
  ["سه‌پایه مانفروتو", "TRI-014", "سه‌پایه", "عدد", "12000000", "350000", "50000", "5", "2", "6261234567906", "مانفروتو", "آلومینیومی، ارتفاع تا ۱۸۰ سانتی‌متر"],
  ["نور رینگ Godox", "RING-007", "نورپردازی", "عدد", "9000000", "280000", "40000", "3", "1", "6261234567913", "Godox", "۱۸ LED با شدت نور قابل تنظیم"],
];

interface RowError {
  row: number;
  message: string;
}

interface ImportSummary {
  entity: ImportEntity;
  fileName: string;
  totalRows: number;
  rowsSent: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  equipmentCreated?: number;
  /** این اجرا فقط اعتبارسنجی بود — هیچ رکوردی ذخیره نشد */
  dryRun?: boolean;
  errors: RowError[];
  skippedDetails: RowError[];
  finishedAt: string;
  duplicateStrategy: DuplicateStrategy;
}

interface SheetMeta {
  name: string;
  rowCount: number;
}

/** نتیجهٔ پارس اولیهٔ فایل — ماتریس شیت‌ها در ref نگه داشته می‌شود */
interface ParsedSource {
  format: "csv" | "xlsx" | "json";
  info: string;
  sheets: SheetMeta[];
  reassemble: boolean;
  delimiter: string;
  /** ترمیم موجیبک فارسی (UTF-8 دوباره‌کدشده) روی متن/سلول‌ها انجام شد */
  mojibakeFixed: boolean;
}

/* پسوندهای پشتیبانی‌شده — برای accept فایل‌اینپوت و پیام خطای راهنما
 * (منبع یگانه: lib/import-parser.ts — همهٔ انواع اکسل + جدول‌های متنی) */
const SUPPORTED_EXTS: readonly string[] = [
  ...FLAT_TEXT_EXTS,
  ...EXCEL_BINARY_EXTS,
  ...XML_TABLE_EXTS,
  ".json",
] as const;
const EXCEL_EXT_SET = new Set<string>(EXCEL_BINARY_EXTS);
const XML_TABLE_EXT_SET = new Set<string>(XML_TABLE_EXTS);
/** پسوندهایی که قطعاً جدول نیستند — پیام خطای واضح به‌جای پارس ناکام */
const BLOCKED_EXTS = new Set([
  ".pdf", ".doc", ".docx", ".rtf",
  ".zip", ".rar", ".7z", ".gz", ".tar",
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg",
  ".mp4", ".mp3", ".wav", ".exe", ".apk", ".db", ".sqlite",
]);

function fileExtension(lowerName: string): string {
  const dot = lowerName.lastIndexOf(".");
  return dot >= 0 ? lowerName.slice(dot) : "";
}

/** حرف ستون اکسل از اینdex صفر: 0→A، 25→Z، 26→AA */
function columnLetter(index: number): string {
  let n = index;
  let out = "";
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

/* ============================================================
 * پروفایل‌های نگاشت ذخیره‌شده (localStorage — همان کلید قبلی)
 * ============================================================ */
const MAPPING_PROFILES_KEY = "hoshhesab_import_mapping_profiles";
/** کلید ذخیرهٔ «تصحیح خودکار انکودینگ فارسی» — مقدار «0» یعنی خاموش */
const AUTO_FIX_ENCODING_KEY = "rentalos_import_autofix_encoding";

interface MappingProfile {
  entity: ImportEntity;
  mapping: Record<string, string>; // فیلد API → نام هدر فایل قبلی
  savedAt: number;
}

function loadMappingProfiles(): MappingProfile[] {
  try {
    const raw = localStorage.getItem(MAPPING_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MappingProfile[]) : [];
  } catch {
    return [];
  }
}

function saveMappingProfile(profile: MappingProfile): void {
  try {
    const profiles = loadMappingProfiles();
    const next = [...profiles.filter((p) => p.entity !== profile.entity), profile].slice(-3);
    localStorage.setItem(MAPPING_PROFILES_KEY, JSON.stringify(next));
  } catch {
    /* localStorage not available — ignore */
  }
}

/* ============================================================
 * قالب‌های نگاشت «کلید-شده با امضای ردیف هدر» (Task 8-FIX)
 * ============================================================
 * امضای فایل = موجودیت + دنبالهٔ هدرهای نرمال‌شده — هر فایلی با همین
 * ترتیب هدرها دفعهٔ بعد همان نگاشت تأییدشدهٔ کاربر را خودکار می‌گیرد.
 * ذخیره پشت کلید «ذخیرهٔ نگاشت برای دفعات بعد» است؛ اعمال خودکار هر
 * بار که امضا مطابق باشد انجام می‌شود. */
const MAPPING_SIGNATURES_KEY = "rentalos_import_mapping_by_signature_v1";
/** حداکثر تعداد امضای ذخیره‌شده (قدیمی‌ترین حذف می‌شود) */
const MAPPING_SIGNATURES_MAX = 30;
/** کلید ذخیرهٔ تنظیم «ذخیرهٔ نگاشت برای دفعات بعد» — مقدار «0» یعنی خاموش */
const AUTO_SAVE_MAPPING_KEY = "rentalos_import_autosave_mapping";

interface SignatureMappingEntry {
  entity: ImportEntity;
  /** هدر → فیلد (مثل columnMapping — مقادیر خالی حذف شده‌اند) */
  mapping: Record<string, string>;
  savedAt: number;
}

/** امضای یکتای ردیف هدر — نرمال‌سازی ی/ک عربی و نیم‌فاصله با normalizeHeaderKey */
function headerSignatureKey(entity: ImportEntity, headers: string[]): string {
  return `${entity}::${headers.map((h) => normalizeHeaderKey(h || "")).join("\u0001")}`;
}

function loadSignatureMappings(): Record<string, SignatureMappingEntry> {
  try {
    const raw = localStorage.getItem(MAPPING_SIGNATURES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, SignatureMappingEntry>;
  } catch {
    return {};
  }
}

function saveSignatureMapping(entity: ImportEntity, headers: string[], mapping: Record<string, string>): void {
  try {
    const store = loadSignatureMappings();
    const key = headerSignatureKey(entity, headers);
    store[key] = {
      entity,
      mapping: Object.fromEntries(Object.entries(mapping).filter(([, f]) => Boolean(f))),
      savedAt: Date.now(),
    };
    // سقف ذخیره — قدیمی‌ترین امضاها حذف می‌شوند
    const keys = Object.keys(store);
    if (keys.length > MAPPING_SIGNATURES_MAX) {
      keys
        .sort((a, b) => (store[a].savedAt ?? 0) - (store[b].savedAt ?? 0))
        .slice(0, keys.length - MAPPING_SIGNATURES_MAX)
        .forEach((k) => delete store[k]);
    }
    localStorage.setItem(MAPPING_SIGNATURES_KEY, JSON.stringify(store));
  } catch {
    /* localStorage not available — ignore */
  }
}

function findSignatureMapping(entity: ImportEntity, headers: string[]): SignatureMappingEntry | null {
  const store = loadSignatureMappings();
  const hit = store[headerSignatureKey(entity, headers)];
  return hit && hit.entity === entity && hit.mapping && Object.keys(hit.mapping).length > 0 ? hit : null;
}

/** حذف نگاشت تکراری از یک نگاشت ستون‌محور — هر فیلد فقط از یک ستون
 * (ستون‌های اولویت‌دار اول ثبت می‌شوند؛ بقیه آزاد می‌شوند). فیلدهای
 * سفارشی (custom:) می‌توانند تکراری باشند. */
function dedupeColumnMapping(
  mapping: Record<string, string>,
  headers: string[],
  priorityHeaders: Set<string> = new Set()
): { mapping: Record<string, string>; freed: string[] } {
  const claimed = new Set<string>();
  const freed: string[] = [];
  // ستون‌های اولویت‌دار (مثل ستون‌های قالب) اول ثبت می‌شوند؛ تکرارها حذف
  const order = Array.from(new Set([...headers.filter((h) => priorityHeaders.has(h)), ...headers]));
  for (const h of order) {
    const f = mapping[h];
    if (!f || f.startsWith(CUSTOM_PREFIX)) continue;
    if (claimed.has(f)) {
      if (mapping[h] === f) {
        mapping = { ...mapping, [h]: "" };
        freed.push(h);
      }
      continue;
    }
    claimed.add(f);
  }
  return { mapping, freed };
}

/* ============================================================
 * ابزارهای کمکی
 * ============================================================ */

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "۰ بایت";
  if (bytes < 1024) return `${toPersianDigits(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toPersianDigits((bytes / 1024).toFixed(1))} کیلوبایت`;
  return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(2))} مگابایت`;
}

function downloadBlob(content: string | Blob, mime: string, fileName: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ============================================================
 * انکودینگ — فال‌بک دفاعی windows-1256 (مأموریت C)
 * ============================================================ */

/** شمارش سلول‌های دارای کاراکتر جایگزین U+FFFD (نشانهٔ دیکد ناموفق) */
function countReplacementCells(matrix: string[][]): number {
  let n = 0;
  for (const row of matrix) {
    for (const cell of row) {
      if (cell.includes("\uFFFD")) n++;
    }
  }
  return n;
}

/** شمارش کاراکتر جایگزین U+FFFD در ابتدای متن — ۳ یا بیشتر یعنی «موجیبک» */
function countReplacementChars(text: string): number {
  const scan = text.length > 8000 ? text.slice(0, 8000) : text;
  let n = 0;
  for (let i = 0; i < scan.length; i++) if (scan.charCodeAt(i) === 0xfffd) n++;
  return n;
}

/** دیکد با TextDecoder('windows-1256') — در مرورگرهای مدرن پشتیبانی می‌شود */
function decodeWindows1256Native(buffer: ArrayBuffer): string | null {
  try {
    return new TextDecoder("windows-1256").decode(new Uint8Array(buffer));
  } catch {
    return null; // مرورگر قدیمی — جدول دستی decodeBuffer کافی است
  }
}

/* فعال‌سازی جدول کدپیج SheetJS برای XLS قدیمی (کدپیج فارسی ۱۲۵۶):
 * باندل ESM «xlsx» جدول cpexcel را خودکار ضمیمه نمی‌کند؛ فراخوانی رسمی
 * SheetJS همین است (set_cptable). یک‌بار در طول عمر صفحه کافی است. */
let xlsxCodepagePromise: Promise<void> | null = null;
function ensureXlsxCodepage(XLSX: typeof import("xlsx")): Promise<void> {
  if (!xlsxCodepagePromise) {
    xlsxCodepagePromise = (async () => {
      try {
        const cptable = await import("xlsx/dist/cpexcel.full.mjs");
        if (typeof XLSX.set_cptable === "function") XLSX.set_cptable(cptable);
      } catch {
        /* جدول در دسترس نیست — XLSX/XLSM/ODS/BIFF8 به آن نیازی ندارند */
      }
    })();
  }
  return xlsxCodepagePromise;
}

/** ۳ مقدار پر اول یک ستون — نمونهٔ نگاشت */
function sampleValues(header: string, rows: Record<string, string>[], count = 3): string[] {
  const out: string[] = [];
  for (const row of rows) {
    const v = (row[header] ?? "").trim();
    if (v !== "") out.push(v);
    if (out.length >= count) break;
  }
  return out;
}

/** آیا مقدار تاریخ، سری عددی اکسل است (۱۹۵۰ تا ۲۰۶۴) */
function isExcelSerialDate(v: string): boolean {
  return /^\d{5}$/.test(v) && Number(v) > 18000 && Number(v) < 60000;
}

/* ============================================================
 * پارس فایل — همهٔ فرمت‌ها + شیت‌های اکسل
 * ============================================================ */

async function parseFileSource(
  file: File,
  matrices: React.MutableRefObject<Record<string, string[][]>>,
  jsonTable: React.MutableRefObject<{ headers: string[]; rows: Record<string, string>[] } | null>,
  opts?: { fixEncoding?: boolean }
): Promise<ParsedSource> {
  const lowerName = file.name.toLowerCase();
  const ext = fileExtension(lowerName);
  // فرمت‌های غیرجدولی — پیام واضح به‌جای پارس ناکام/ستون‌های به‌هم‌ریخته
  if (ext && BLOCKED_EXTS.has(ext)) {
    throw new Error(
      `فرمت «${ext}» برای درون‌ریزی پشتیبانی نمی‌شود — فرمت‌های مجاز: ${SUPPORTED_EXTS.join("، ")}. ` +
        (ext === ".pdf" || ext === ".doc" || ext === ".docx"
          ? "محتوای سند را در اکسل باز کنید و به‌صورت CSV یا XLSX ذخیره کنید."
          : "")
    );
  }
  const isJson = lowerName.endsWith(".json");
  // همهٔ انواع اکسل/صفحه‌گستردهٔ باینری (XLSX/XLSM/XLSB/XLS/XLT/XLA/XLTX/XLTM/ODS)
  // با SheetJS خوانده می‌شوند (ماکروها نادیده گرفته می‌شوند)
  const isXlsx = ext !== "" && EXCEL_EXT_SET.has(ext);
  // جدول‌های متنی: SpreadsheetML 2003 (XML)، FODS، HTML، SYLK/DIF/PRN
  const isXmlTable = ext !== "" && XML_TABLE_EXT_SET.has(ext);

  /* --- JSON: آرایه‌ای از رکوردها --- */
  if (isJson) {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("فایل JSON نامعتبر است");
    }
    const arr = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as Record<string, unknown>)?.data)
        ? (parsed as Record<string, unknown>).data
        : null;
    if (!arr || !Array.isArray(arr) || arr.length === 0) {
      throw new Error("ساختار JSON پشتیبانی نمی‌شود — باید آرایه‌ای از رکوردها باشد");
    }
    const rows = (arr as Record<string, unknown>[]).map((r) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v == null ? "" : String(v)]))
    );
    const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
    jsonTable.current = { headers, rows };
    matrices.current = {};
    return {
      format: "json",
      info: "JSON",
      sheets: [{ name: "JSON", rowCount: rows.length }],
      reassemble: false,
      delimiter: ",",
      mojibakeFixed: false,
    };
  }

  /* --- XLSX/XLSM/XLSB/XLS/XLT/XLA/XLTX/XLTM/ODS — SheetJS (پشتیبانی XLS قدیمی BIFF)؛ همهٔ شیت‌ها --- */
  if (isXlsx) {
    const XLSX = await import("xlsx");
    await ensureXlsxCodepage(XLSX);
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new Error("فایل اکسل خالی است — هیچ داده‌ای برای درون‌ریزی ندارد");
    }
    const readWorkbook = (codepage: number): import("xlsx").WorkBook =>
      XLSX.read(buffer, { type: "array", codepage });
    let workbook: import("xlsx").WorkBook;
    try {
      workbook = readWorkbook(65001);
    } catch {
      throw new Error(
        `فایل اکسل (${ext || "?"}) قابل خواندن نیست — فایل را در اکسل باز کنید و «ذخیره با نام» ` +
          "با نوع XLSX یا CSV بگیرید. اگر فایل رمزدار/خراب است ابتدا آن را باز و دوباره ذخیره کنید."
      );
    }
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("فایل اکسل هیچ شیتی ندارد");
    }
    const extract = (wb: import("xlsx").WorkBook) => {
      const out: Record<string, string[][]> = {};
      const sheets: SheetMeta[] = [];
      let mojibakeFixedAny = false;
      let replacementCells = 0;
      for (const sheetName of wb.SheetNames) {
        const sheet = wb.Sheets[sheetName];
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
        replacementCells += countReplacementCells(matrix);
        // تصحیح خودکار انکودینگ فارسی — سلول‌های موجیبک (Ø/Ù) ترمیم می‌شوند
        if (opts?.fixEncoding !== false) {
          const r = fixMatrixMojibake(matrix);
          if (r.fixedCells > 0) {
            matrix = r.matrix;
            mojibakeFixedAny = true;
          }
        }
        out[sheetName] = matrix;
        sheets.push({ name: sheetName, rowCount: matrix.length });
      }
      return { out, sheets, mojibakeFixedAny, replacementCells };
    };
    let extracted = extract(workbook);
    /* فال‌بک کدپیج (مأموریت C): XLS قدیمیِ بدون رکورد کدپیج اگر با UTF-8
     * خوانده شد و متن خراب (U+FFFD مکرر) ساخت، یک‌بار دیگر با کدپیج
     * فارسی ۱۲۵۶ خوانده می‌شود و نتیجهٔ سالم‌تر (U+FFFD کمتر) برمی‌ماند. */
    if (extracted.replacementCells >= 3 && extracted.sheets.length > 0) {
      try {
        const retry = extract(readWorkbook(1256));
        if (retry.replacementCells < extracted.replacementCells) {
          extracted = retry;
        }
      } catch {
        /* خواندن مجدد ممکن نیست — همان نتیجهٔ اول استفاده می‌شود */
      }
    }
    if (extracted.sheets.length === 0) {
      throw new Error("هیچ شیت قابل خواندنی در فایل اکسل پیدا نشد");
    }
    matrices.current = extracted.out;
    jsonTable.current = null;
    return {
      format: "xlsx",
      info: ext === ".xlsm" ? "اکسل (ماکرو)" : ext === ".ods" ? "اکسل (ODS)" : "اکسل",
      sheets: extracted.sheets,
      // قیمت‌های اکسل تک‌سلولی هستند → بدون بازچینش گروه‌های هزارگان
      reassemble: false,
      delimiter: ",",
      mojibakeFixed: extracted.mojibakeFixedAny,
    };
  }

  /* --- جدول‌های متنی (SpreadsheetML/XML، FODS، HTML، SYLK/DIF/PRN) —
   *     SheetJS با رشته می‌خواند؛ انکودینگ فارسی (cp1256/موجیبک) ترمیم می‌شود --- */
  if (isXmlTable) {
    const XLSX = await import("xlsx");
    await ensureXlsxCodepage(XLSX);
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new Error("فایل خالی است — هیچ داده‌ای برای درون‌ریزی ندارد");
    }
    const decoded = decodeBuffer(new Uint8Array(buffer));
    let text = decoded.text;
    let mojibakeFixed = false;
    if (opts?.fixEncoding !== false) {
      const r = fixPersianMojibake(text);
      text = r.text;
      mojibakeFixed = r.fixed;
    }
    let workbook: import("xlsx").WorkBook;
    try {
      workbook = XLSX.read(text, { type: "string" });
    } catch {
      throw new Error(
        `فایل ${ext === ".xml" ? "XML" : ext === ".html" || ext === ".htm" ? "HTML" : "متنی"} جدول قابل‌پارسی ندارد — ` +
          "باید جدول اکسل (SpreadsheetML 2003)، HTML دارای جدول، FODS یا SYLK/DIF/PRN باشد"
      );
    }
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("هیچ جدولی در این فایل پیدا نشد");
    }
    const out: Record<string, string[][]> = {};
    const sheets: SheetMeta[] = [];
    for (const sheetName of workbook.SheetNames) {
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
      if (matrix.length === 0) continue;
      out[sheetName] = matrix;
      sheets.push({ name: sheetName, rowCount: matrix.length });
    }
    if (sheets.length === 0) {
      throw new Error("هیچ شیت قابل خواندنی در فایل پیدا نشد");
    }
    matrices.current = out;
    jsonTable.current = null;
    return {
      format: "xlsx",
      info:
        ext === ".xml" ? "اکسل (SpreadsheetML 2003)" :
        ext === ".html" || ext === ".htm" ? "جدول HTML" :
        ext === ".fods" ? "ODS مسطح (FODS)" :
        ext === ".sylk" || ext === ".slk" ? "SYLK" :
        ext === ".dif" ? "DIF" : "PRN",
      sheets,
      // قیمت‌های این قالب‌ها تک‌سلولی‌اند → بدون بازچینش گروه‌های هزارگان
      reassemble: false,
      delimiter: ",",
      mojibakeFixed,
    };
  }

  /* --- CSV / TXT / TSV — دیکود واقعی (cp1256/UTF-16/UTF-8 + BOM) --- */
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 0) {
    throw new Error("فایل خالی است — هیچ داده‌ای برای درون‌ریزی ندارد");
  }
  if (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
    throw new Error(
      "این فایل اکسل (XLSX) است اما پسوند CSV دارد — پسوند فایل را اصلاح کنید یا فایل را در اکسل باز و CSV ذخیره کنید"
    );
  }
  let decoded = decodeBuffer(bytes);
  /* فال‌بک دفاعی windows-1256 (مأموریت C): دیکد اولیه یا UTF-8 سخت‌گیر است
   * یا جدول دستی cp1256؛ اگر با وجود آن کاراکتر جایگزین U+FFFD (نشانهٔ
   * دیکد ناموفق) در متن ماند، فایل یک‌بار دیگر با TextDecoder('windows-1256')
   * دیکد و نسخهٔ سالم‌تر (تعداد U+FFFD کمتر) جایگزین می‌شود. */
  if (countReplacementChars(decoded.text) >= 3) {
    const alt = decodeWindows1256Native(buffer);
    if (alt !== null && countReplacementChars(alt) < countReplacementChars(decoded.text)) {
      decoded = { text: alt, encoding: "windows-1256" };
    }
  }
  let text = decoded.text;
  // تصحیح خودکار انکودینگ فارسی — موجیبک UTF-8 دوباره‌کدشده (Ø/Ù …)
  // روی هدرها و مقادیر اعمال می‌شود؛ متن سالم دست‌نخورده می‌ماند
  let mojibakeFixed = false;
  if (opts?.fixEncoding !== false) {
    const r = fixPersianMojibake(text);
    text = r.text;
    mojibakeFixed = r.fixed;
  }
  const encoding = decoded.encoding;
  const delimiter = detectDelimiter(text);
  const matrix = parseCsvMatrix(text, delimiter);
  if (matrix.length === 0) {
    const delimLabel =
      delimiter === "," ? "کاما" : delimiter === ";" ? "سمی‌کالن" : delimiter === "\t" ? "Tab" : "|";
    throw new Error(
      `فایل بعد از دیکد خالی ماند (انکودینگ: ${encoding}، جداکننده: ${delimLabel}). ` +
        "پیشنهاد: فایل را در اکسل/نوت‌پد باز کنید و با فرمت CSV UTF-8 دوباره ذخیره کنید."
    );
  }
  matrices.current = { "CSV": matrix };
  jsonTable.current = null;
  const encodingLabel =
    encoding === "windows-1256"
      ? "Windows-1256"
      : encoding === "utf-8"
        ? "UTF-8"
        : encoding === "utf-8bom"
          ? "UTF-8 (BOM)"
          : encoding.toUpperCase();
  return {
    format: "csv",
    info: `${encodingLabel}${mojibakeFixed ? " + تصحیح انکودینگ" : ""}`,
    sheets: [{ name: "CSV", rowCount: matrix.length }],
    reassemble: true,
    delimiter,
    mojibakeFixed,
  };
}

/* ============================================================
 * پارس سروری (fallback) — POST /api/import/preview
 * وقتی مرورگر فایل را نمی‌تواند بخواند (اکسل خراب/ناشناخته)،
 * فایل به سرور می‌رود و همان قرارداد { sheets } برمی‌گردد.
 * ============================================================ */

interface PreviewSheet {
  name: string;
  headers: string[];
  rows: Record<string, string>[];
  totalRows: number;
}

async function parseViaServer(
  file: File,
  matrices: React.MutableRefObject<Record<string, string[][]>>
): Promise<ParsedSource> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("rows", String(MAX_SERVER_ROWS));
  const res = await authFetch("/api/import/preview", { method: "POST", body: fd });
  let json: {
    success?: boolean;
    error?: string;
    format?: string;
    encoding?: string;
    sheets?: PreviewSheet[];
  } | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (!res.ok || !json?.success || !Array.isArray(json.sheets) || json.sheets.length === 0) {
    throw new Error(json?.error ?? "پارس فایل در سرور هم ناموفق بود");
  }

  // برش ناخواسته؟ بزرگ‌ترین شیت بیش از سقف ردیف سروری است
  const biggest = json.sheets.reduce((a, b) => (b.totalRows > a.totalRows ? b : a), json.sheets[0]);
  if (biggest.totalRows > biggest.rows.length) {
    throw new Error(
      `فایل برای پارس سروری بزرگ است (${toPersianDigits(biggest.totalRows)} ردیف؛ سقف ${toPersianDigits(
        MAX_SERVER_ROWS
      )}) — فایل را در اکسل باز کنید و با فرمت XLSX یا CSV UTF-8 ذخیره کنید یا به چند فایل کوچک‌تر تقسیم کنید.`
    );
  }

  const out: Record<string, string[][]> = {};
  const sheets: SheetMeta[] = [];
  for (const s of json.sheets) {
    // اگر سرور هدر عمومی تزریق کرده بود (فایل بی‌هدر)، فقط داده را نگه دار —
    // parseMatrixSmart خودش هدر عمومی را دوباره می‌سازد
    const generic = s.headers.length > 0 && s.headers.every((h) => /^ستون \d+$/.test(h));
    const toRow = (r: Record<string, string>) => s.headers.map((h) => r[h] ?? "");
    out[s.name] = generic ? s.rows.map(toRow) : [s.headers, ...s.rows.map(toRow)];
    sheets.push({ name: s.name, rowCount: Math.max(s.totalRows, s.rows.length) });
  }
  matrices.current = out;
  return {
    format: json.format === "xlsx" ? "xlsx" : json.format === "json" ? "json" : "csv",
    info: `پارس سروری${json.encoding ? ` (${json.encoding})` : ""}`,
    sheets,
    reassemble: false,
    delimiter: ",",
    mojibakeFixed: false,
  };
}

/* ============================================================
 * ساخت نگاشت ستون‌محور از فیلد‌محور + تشخیص خودکار
 * ============================================================ */

interface MappingSetup {
  columnMapping: Record<string, string>; // هدر → فیلد ("" = نادیده)
  autoColumns: string[]; // هدرهایی که با تطبیق دقیق هدر تشخیص شدند (بج سبز «پیشنهاد خودکار»)
  similarColumns: string[]; // هدرهایی با تطابق شامل/هدر ترکیبی (بج آبی «تشخیص نزدیک»)
  uncertainColumns: string[]; // هدرهایی که از الگوی داده‌ها «حدس» زده شدند (بج کهربایی)
  inferredFields: Record<string, string>; // فیلد → دلیل استنتاج هوشمند
  suggestionMap: Record<string, string>; // هدر → فیلد پیشنهادی (برای بج داخل دراپ‌داون)
  mappedCount: number;
  /** ستون‌هایی که از قالب ذخیره‌شدهٔ «امضای هدر» اعمال شدند (Task 8-FIX) */
  templateColumns: string[];
  /** قالب امضادار برای این فایل پیدا و اعمال شد */
  templateApplied: boolean;
}

function setupColumnMapping(
  headers: string[],
  rows: Record<string, string>[],
  entity: ImportEntity,
  reapplyProfile: boolean
): MappingSetup {
  const columnMapping: Record<string, string> = {};
  for (const h of headers) columnMapping[h] = "";

  /* ---- اولویت ۱ (Task 8-FIX): قالب ذخیره‌شدهٔ «امضای هدر» ----
   * فایل قبلی با همین ترتیب هدرها → همان نگاشت تأییدشدهٔ کاربر، بدون
   * تشخیص خودکار. فقط ستون‌های موجود در فایل فعلی اعمال می‌شوند. */
  let templateColumns: string[] = [];
  let templateApplied = false;
  if (reapplyProfile) {
    const sig = findSignatureMapping(entity, headers);
    if (sig) {
      const tplHeaders = Object.keys(sig.mapping).filter((h) => h in columnMapping);
      // هر فیلد فقط از یک ستون — ستون‌های قالب اولویت دارند
      const tplMap: Record<string, string> = {};
      for (const h of headers) tplMap[h] = h in sig.mapping ? sig.mapping[h] : "";
      const deduped = dedupeColumnMapping(tplMap, headers, new Set(tplHeaders));
      for (const [h, f] of Object.entries(deduped.mapping)) columnMapping[h] = f;
      templateColumns = tplHeaders.filter((h) => Boolean(columnMapping[h]));
      templateApplied = templateColumns.length > 0;
    }
  }

  const detailed = autoDetectMappingDetailed(headers, entity);
  const auto = detailed.mapping;
  // پروفایل ذخیره‌شدهٔ کاربر (نگاشت اصلاح‌شدهٔ قبلی) — ستون‌های هم‌نام
  let effective: Record<string, string> = { ...auto };
  if (reapplyProfile && !templateApplied) {
    const saved = loadMappingProfiles().find((p) => p.entity === entity);
    if (saved && Object.keys(saved.mapping).length > 0) {
      const merged: Record<string, string> = {};
      for (const [fieldKey, header] of Object.entries(saved.mapping)) {
        if (headers.includes(header)) merged[fieldKey] = header;
      }
      for (const [fieldKey, header] of Object.entries(auto)) {
        if (!(fieldKey in merged)) merged[fieldKey] = header;
      }
      effective = merged;
    }
  }
  // استنتاج از الگوی داده‌ها برای فیلدهای باقی‌مانده
  const inference = inferMappingFromData(headers, rows, entity, effective);
  if (Object.keys(inference.mapping).length > 0) {
    effective = { ...effective, ...inference.mapping };
  }

  const autoSet = new Set<string>();
  const similarSet = new Set<string>();
  const uncertainSet = new Set<string>();
  const suggestionMap: Record<string, string> = {};
  if (!templateApplied) {
    for (const [fieldKey, header] of Object.entries(effective)) {
      if (header && header in columnMapping && !columnMapping[header]) {
        columnMapping[header] = fieldKey;
        suggestionMap[header] = fieldKey;
        if (detailed.exact[fieldKey] === header) {
          // تطبیق مستقیم هدر ↔ دیکشنری مترادف‌ها → تشخیص مطمئن
          autoSet.add(header);
        } else if (detailed.similar[fieldKey] === header) {
          similarSet.add(header);
        } else if (inference.mapping[fieldKey] === header) {
          // استنتاج از الگوی مقادیر → نامطمئن؛ کاربر باید تأیید/اصلاح کند
          uncertainSet.add(header);
        }
      }
    }
  }
  let mappedCount = 0;
  for (const v of Object.values(columnMapping)) if (v) mappedCount++;
  return {
    columnMapping,
    autoColumns: Array.from(autoSet),
    similarColumns: Array.from(similarSet),
    uncertainColumns: Array.from(uncertainSet),
    inferredFields: inference.reasons,
    suggestionMap,
    mappedCount,
    templateColumns,
    templateApplied,
  };
}

/* ============================================================
 * اعتبارسنجی + ساخت ردیف‌های API
 * ============================================================ */

interface ValidationResult {
  errors: RowError[];
  warnings: RowError[];
}

function validateMappedRows(
  rows: Record<string, string>[],
  f2h: Record<string, string>, // فیلد → هدر
  entity: ImportEntity,
  currencyUnit: CurrencyUnit,
  knownBranches: Set<string>
): ValidationResult {
  const errors: RowError[] = [];
  const warnings: RowError[] = [];
  const fields = ENTITY_META[entity].fields;
  const moneyScale = currencyUnit === "toman" ? 10 : 1;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const idx = i + 1;
    for (const f of fields) {
      const header = f2h[f.key];
      if (!header) continue;
      const value = (row[header] ?? "").trim();
      if (!value) {
        if (f.required) {
          errors.push({ row: idx, message: `«${f.label}» (ستون «${header}») خالی است` });
        }
        continue;
      }
      /* --- کالا: فیلدهای پولی (تومان ×۱۰ = ریال) --- */
      if (entity === "products" && PRODUCT_MONEY_FIELDS.has(f.key)) {
        const n = Number(normalizeDigits(value));
        if (Number.isNaN(n) || n < 0) {
          errors.push({ row: idx, message: `«${f.label}» عددی نیست: «${value.slice(0, 30)}»` });
        } else if (n * moneyScale > 9_000_000_000) {
          errors.push({
            row: idx,
            message: `«${f.label}» بیش از حد بزرگ است (${value.slice(0, 30)}) — واحد پول فایل را بررسی کنید`,
          });
        }
        continue;
      }
      /* --- عددی بودن بقیهٔ فیلدهای عددی (کالا/فاکتور) --- */
      if (entity !== "equipment" && NUMERIC_FIELDS.has(f.key)) {
        const n = Number(normalizeDigits(value));
        if (Number.isNaN(n) || n < 0) {
          errors.push({ row: idx, message: `«${f.label}» عددی نیست: «${value.slice(0, 30)}»` });
        }
        continue;
      }
      /* --- تجهیزات --- */
      if (entity === "equipment") {
        if (EQUIPMENT_MONEY_FIELDS.has(f.key)) {
          const n = Number(normalizeDigits(value));
          if (Number.isNaN(n) || n < 0) {
            errors.push({ row: idx, message: `«${f.label}» عددی نیست: «${value.slice(0, 30)}»` });
          } else if (n * moneyScale > 9_000_000_000) {
            errors.push({
              row: idx,
              message: `«${f.label}» بیش از حد بزرگ است (${value.slice(0, 30)}) — واحد پول فایل را بررسی کنید`,
            });
          }
          continue;
        }
        if (f.key === "quantity") {
          const n = Number(normalizeDigits(value));
          if (Number.isNaN(n) || n < 1 || Math.trunc(n) !== n) {
            errors.push({ row: idx, message: `«تعداد» باید عدد صحیح ≥۱ باشد: «${value.slice(0, 30)}»` });
          } else if (n > 200) {
            warnings.push({ row: idx, message: `«تعداد» بیش از ۲۰۰ است — به ۲۰۰ محدود می‌شود` });
          }
          continue;
        }
        if (f.key === "purchaseDate") {
          const normalized = toEnglishDigits(value);
          if (
            !isExcelSerialDate(normalized) &&
            normalized.match(/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/) === null
          ) {
            warnings.push({
              row: idx,
              message: `«تاریخ خرید» قابل تشخیص نیست و نادیده گرفته می‌شود: «${value.slice(0, 25)}»`,
            });
          }
          continue;
        }
        if (f.key === "status") {
          const up = toEnglishDigits(value).trim().toUpperCase().replace(/\s+/g, "_");
          if (!(up in STATUS_FA_LABEL) && !STATUS_FA_PREVIEW[value.trim()]) {
            warnings.push({ row: idx, message: `وضعیت ناشناخته «${value.slice(0, 20)}» → «آزاد» ثبت می‌شود` });
          }
          continue;
        }
        if (f.key === "condition") {
          const up = toEnglishDigits(value).trim().toUpperCase();
          if (!(up in CONDITION_FA_LABEL) && !CONDITION_FA_PREVIEW[value.trim()]) {
            warnings.push({ row: idx, message: `وضعیت ظاهری ناشناخته «${value.slice(0, 20)}» → «نو» ثبت می‌شود` });
          }
          continue;
        }
        if (f.key === "branch") {
          if (knownBranches.size > 0 && !knownBranches.has(value.trim())) {
            warnings.push({
              row: idx,
              message: `شعبه «${value.slice(0, 25)}» در سیستم موجود نیست — تجهیز بدون شعبه ثبت می‌شود`,
            });
          }
          continue;
        }
      }
    }
  }
  return { errors, warnings };
}

/** مقدار پیش‌نمایش یک فیلد بعد از نگاشت/نرمال‌سازی */
function previewFieldValue(
  row: Record<string, string>,
  fieldKey: string,
  f2h: Record<string, string>,
  entity: ImportEntity,
  currencyUnit: CurrencyUnit
): string {
  const header = f2h[fieldKey];
  const value = header ? (row[header] ?? "").trim() : "";
  if (!value) return "";
  if (entity === "products" && PRODUCT_MONEY_FIELDS.has(fieldKey)) {
    const n = Number(normalizeDigits(value));
    if (Number.isNaN(n)) return value;
    return String(Math.round(n * (currencyUnit === "toman" ? 10 : 1)));
  }
  if (entity === "equipment") {
    if (EQUIPMENT_MONEY_FIELDS.has(fieldKey)) {
      const n = Number(normalizeDigits(value));
      if (Number.isNaN(n)) return value;
      return String(Math.round(n * (currencyUnit === "toman" ? 10 : 1)));
    }
    if (fieldKey === "quantity") {
      const n = Number(normalizeDigits(value));
      return Number.isNaN(n) ? value : String(Math.min(200, Math.max(1, Math.trunc(n))));
    }
    if (fieldKey === "status") {
      const up = toEnglishDigits(value).trim().toUpperCase().replace(/\s+/g, "_");
      if (up in STATUS_FA_LABEL) return `${STATUS_FA_LABEL[up]} (${up})`;
      const mapped = STATUS_FA_PREVIEW[value.trim()];
      return mapped ? `${value} → ${STATUS_FA_LABEL[mapped] ?? mapped}` : `${value} → آزاد`;
    }
    if (fieldKey === "condition") {
      const up = toEnglishDigits(value).trim().toUpperCase();
      if (up in CONDITION_FA_LABEL) return `${CONDITION_FA_LABEL[up]} (${up})`;
      const mapped = CONDITION_FA_PREVIEW[value.trim()];
      return mapped ? `${value} → ${CONDITION_FA_LABEL[mapped] ?? mapped}` : `${value} → نو`;
    }
  }
  if (NUMERIC_FIELDS.has(fieldKey)) return normalizeDigits(value);
  return value;
}

/** ساخت ردیف‌های نهایی برای API از روی نگاشت (مشتریان/فاکتورها/تجهیزات) */
function buildApiRows(
  rows: Record<string, string>[],
  f2h: Record<string, string>,
  entity: ImportEntity,
  currencyUnit: CurrencyUnit
): Record<string, unknown>[] {
  const fields = ENTITY_META[entity].fields;
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      const header = f2h[f.key];
      if (!header) continue;
      let value = (row[header] ?? "").trim();
      if (!value) continue;
      if (entity === "equipment") {
        if (EQUIPMENT_MONEY_FIELDS.has(f.key)) {
          const n = Number(normalizeDigits(value));
          if (!Number.isNaN(n)) {
            out[f.key] = Math.max(0, Math.round(n * (currencyUnit === "toman" ? 10 : 1)));
          }
          continue;
        }
        if (f.key === "quantity") {
          const n = Number(normalizeDigits(value));
          if (!Number.isNaN(n)) out.quantity = Math.min(200, Math.max(1, Math.trunc(n)));
          continue;
        }
        if (f.key === "purchaseDate") {
          out.purchaseDate = toEnglishDigits(value);
          continue;
        }
      } else if (NUMERIC_FIELDS.has(f.key)) {
        value = normalizeDigits(value);
        if (value === "") continue;
      }
      if (entity === "products" && f.key === "unit" && isBlankOrNumeric(value)) {
        // «واحد هاي کالا» در خروجی هلو عددی/خالی است → «عدد»
        value = "عدد";
      }
      out[f.key] = value;
    }
    return out;
  });
}

/* ============================================================
 * کامپوننت اصلی ویزارد
 * ============================================================ */

export interface ImportWizardProps {
  /** پس از پایان موفق هر اجرا (ایجاد/به‌روزرسانی > ۰) صدا زده می‌شود */
  onImportFinished?: () => void;
  /** موجودیت پیش‌فرض ویزارد (وقتی از ماژول کالاها/مشتریان باز می‌شود) */
  defaultEntity?: ImportEntity;
  /** قفل موجودیت — انتخاب‌گر موجودیت مخفی می‌شود و جابه‌جایی خودکار غیرفعال است */
  lockEntity?: boolean;
}

export function ImportWizard({
  onImportFinished,
  defaultEntity = "products",
  lockEntity = false,
}: ImportWizardProps) {
  const { toast } = useToast();

  /* ---- مرحله ---- */
  const [step, setStep] = React.useState<WizardStep>(1);

  /* ---- فایل ---- */
  const [entity, setEntity] = React.useState<ImportEntity>(defaultEntity);
  const [fileName, setFileName] = React.useState("");
  const [fileSize, setFileSize] = React.useState(0);
  const [fileFormat, setFileFormat] = React.useState<"csv" | "xlsx" | "json">("csv");
  const [fileInfo, setFileInfo] = React.useState("");
  const [parsing, setParsing] = React.useState(false);
  const [sheets, setSheets] = React.useState<SheetMeta[]>([]);
  const [activeSheet, setActiveSheet] = React.useState("");
  const [headerInjected, setHeaderInjected] = React.useState(false);
  const [junkRemoved, setJunkRemoved] = React.useState(0);
  const [totalsRemoved, setTotalsRemoved] = React.useState(0);
  /* تصحیح خودکار انکودینگ فارسی (موجیبک Ø/Ù) — پیش‌فرض روشن، ماندگار */
  const [autoFixEncoding, setAutoFixEncoding] = React.useState<boolean>(() => {
    try {
      return typeof window !== "undefined"
        ? localStorage.getItem(AUTO_FIX_ENCODING_KEY) !== "0"
        : true;
    } catch {
      return true;
    }
  });
  /** موجیبک فارسی در این فایل ترمیم شد (بج اطلاع‌رسانی مرحلهٔ ۱) */
  const [mojibakeFixed, setMojibakeFixed] = React.useState(false);
  /** فایل حجیم (>۲۰ هزار ردیف) — پیشنهاد «فقط ۵۰۰۰ ردیف اول» در انتظار تصمیم کاربر */
  const [hugeFilePending, setHugeFilePending] = React.useState(false);

  const matricesRef = React.useRef<Record<string, string[][]>>({});
  const jsonTableRef = React.useRef<{ headers: string[]; rows: Record<string, string>[] } | null>(null);
  const sourceRef = React.useRef<ParsedSource | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  /** فایل خام آخرین آپلود — برای پارس مجدد هنگام تغییر کلید تصحیح انکودینگ */
  const rawFileRef = React.useRef<File | null>(null);
  const [dragActive, setDragActive] = React.useState(false);

  /* ---- جدول انتخاب‌شده ---- */
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<Record<string, string>[]>([]);

  /* ---- «ردیف اول = سرستون» (مرحلهٔ گزینه‌ها) ---- */
  const [firstRowIsHeader, setFirstRowIsHeader] = React.useState(true);
  const [headerTouched, setHeaderTouched] = React.useState(false);

  /* ---- نگاشت (ستون‌محور) ---- */
  const [columnMapping, setColumnMapping] = React.useState<Record<string, string>>({});
  const [autoColumns, setAutoColumns] = React.useState<string[]>([]);
  const [similarColumns, setSimilarColumns] = React.useState<string[]>([]);
  const [uncertainColumns, setUncertainColumns] = React.useState<string[]>([]);
  const [inferredFields, setInferredFields] = React.useState<Record<string, string>>({});
  const [suggestionMap, setSuggestionMap] = React.useState<Record<string, string>>({});
  /** ستون‌هایی که از قالب ذخیره‌شدهٔ «امضای هدر» اعمال شدند (Task 8-FIX) */
  const [templateColumns, setTemplateColumns] = React.useState<string[]>([]);
  /** «ذخیرهٔ نگاشت برای دفعات بعد» — پیش‌فرض روشن، ماندگار (Task 8-FIX) */
  const [autoSaveMapping, setAutoSaveMapping] = React.useState<boolean>(() => {
    try {
      return typeof window !== "undefined"
        ? localStorage.getItem(AUTO_SAVE_MAPPING_KEY) !== "0"
        : true;
    } catch {
      return true;
    }
  });
  /** پیش‌نویس برچسب «فیلد سفارشی» به‌ازای هدرِ در حال ویرایش */
  const [customDrafts, setCustomDrafts] = React.useState<Record<string, string>>({});

  /* ---- گزینه‌ها (مرحلهٔ ۳) ---- */
  const [duplicateStrategy, setDuplicateStrategy] = React.useState<DuplicateStrategy>("skip");
  const [currencyUnit, setCurrencyUnit] = React.useState<CurrencyUnit>("toman");
  const [dryRun, setDryRun] = React.useState(false);
  /** ستون کلید یکتا برای تشخیص تکراری/به‌روزرسانی کالا (sku | name | barcode) */
  const [matchKey, setMatchKey] = React.useState<ProductMatchKey>("sku");
  const [knownBranches, setKnownBranches] = React.useState<{ id: string; name: string }[]>([]);
  const knownBranchNames = React.useMemo(
    () => new Set(knownBranches.map((b) => b.name.trim())),
    [knownBranches]
  );

  /* ---- درون‌ریزی ---- */
  const [importing, setImporting] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [progressLabel, setProgressLabel] = React.useState("");
  const [doneRows, setDoneRows] = React.useState(0);
  const [totalRows, setTotalRows] = React.useState(0);
  const [liveCreated, setLiveCreated] = React.useState(0);
  const [liveUpdated, setLiveUpdated] = React.useState(0);
  const [liveSkipped, setLiveSkipped] = React.useState(0);
  const failedRowsRef = React.useRef<{ row: number; data: Record<string, unknown> }[]>([]);
  const [failedCount, setFailedCount] = React.useState(0);

  /* ---- گزارش ---- */
  const [summary, setSummary] = React.useState<ImportSummary | null>(null);
  const [errorsExpanded, setErrorsExpanded] = React.useState(false);

  /* ---- مشتقات نگاشت ---- */
  const fields = ENTITY_META[entity].fields;
  /** فیلد → هدر (وارون نگاشت ستون‌محور — فیلدهای سفارشی کنار گذاشته می‌شوند) */
  const f2h = React.useMemo(() => {
    const out: Record<string, string> = {};
    for (const [header, fieldKey] of Object.entries(columnMapping)) {
      if (fieldKey && !fieldKey.startsWith(CUSTOM_PREFIX)) out[fieldKey] = header;
    }
    return out;
  }, [columnMapping]);

  const mappedColumnsCount = React.useMemo(
    () => Object.values(columnMapping).filter(Boolean).length,
    [columnMapping]
  );
  /** فیلد → ستون‌هایی که به همان فیلد وصل‌اند (بیش از یکی = نگاشت تکراری — Task 8-FIX) */
  const duplicateFieldColumns = React.useMemo(() => {
    const byField = new Map<string, string[]>();
    for (const h of headers) {
      const f = columnMapping[h];
      if (!f || f.startsWith(CUSTOM_PREFIX)) continue; // فیلد سفارشی می‌تواند تکراری باشد
      const list = byField.get(f) ?? [];
      list.push(h);
      byField.set(f, list);
    }
    return new Map(Array.from(byField.entries()).filter(([, hs]) => hs.length > 1));
  }, [columnMapping, headers]);
  /** هدر → فیلدی که برایش تکراری است (برای هشدار درون‌خطی زیر هر دراپ‌داون) */
  const duplicateColumnFields = React.useMemo(() => {
    const out: Record<string, string> = {};
    for (const [f, hs] of duplicateFieldColumns) {
      for (const h of hs) out[h] = f;
    }
    return out;
  }, [duplicateFieldColumns]);
  const duplicateFieldCount = duplicateFieldColumns.size;
  const missingRequired = React.useMemo(
    () => fields.filter((f) => f.required && !f2h[f.key]),
    [fields, f2h]
  );
  /** ستون بارکد نگاشت شده؟ (گزینهٔ کلید یکتای «بارکد» فقط در این حالت فعال است) */
  const barcodeMapped = Boolean(f2h.barcode);
  React.useEffect(() => {
    if (matchKey === "barcode" && !barcodeMapped) setMatchKey("sku");
  }, [matchKey, barcodeMapped]);

  const validation = React.useMemo(
    () => validateMappedRows(rows, f2h, entity, currencyUnit, knownBranchNames),
    [rows, f2h, entity, currencyUnit, knownBranchNames]
  );

  /* شیت‌های دیگر برای نمایش */
  const otherSheets = sheets.filter((s) => s.name !== activeSheet);

  /* ---- بارگذاری شعب (برای هشدار شعبهٔ ناشناخته در تجهیزات) ---- */
  React.useEffect(() => {
    if (entity !== "equipment" || knownBranches.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch("/api/rental/branches", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const json = await res.json().catch(() => null);
        if (json && Array.isArray(json.data) && !cancelled) {
          setKnownBranches(
            json.data
              .filter((b: { id?: string; name?: string }) => b && b.id && b.name)
              .map((b: { id: string; name: string }) => ({ id: b.id, name: b.name }))
          );
        }
      } catch {
        /* غیربحرانی — فقط هشدار پیش‌نمایش حذف می‌شود */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entity, knownBranches.length]);

  /* ============================================================
   * مرحله ۱ — پارس فایل و انتخاب شیت
   * ============================================================ */

  const applySheet = React.useCallback(
    (
      sheetName: string,
      guessedEntity: ImportEntity | undefined,
      headerOverride?: boolean,
      fromToggle = false
    ) => {
      const source = sourceRef.current;
      if (!source) return;
      const jsonTable = jsonTableRef.current;
      let table: { headers: string[]; rows: Record<string, string>[] };
      let injected = false;
      let junk = 0;
      let totals = 0;
      if (jsonTable) {
        table = { headers: jsonTable.headers, rows: jsonTable.rows };
      } else {
        const matrix = matricesRef.current[sheetName] ?? [];
        const smart = parseMatrixSmart(matrix, {
          delimiter: source.delimiter,
          reassemble: source.reassemble,
          ...(headerOverride !== undefined ? { firstRowIsHeader: headerOverride } : {}),
        });
        table = { headers: smart.headers, rows: smart.rows };
        injected = smart.headerInjected;
        junk = smart.junkRemoved;
        totals = smart.totalsRemoved;
      }
      if (table.rows.length === 0) {
        throw new Error(
          `شیت «${sheetName.slice(0, 20)}» بعد از پاک‌سازی هیچ ردیف داده‌ای ندارد — شیت دیگری را بررسی کنید`
        );
      }

      // حدس موجودیت از هدرها (سوئیچ خودکار)
      let target = guessedEntity ?? entity;
      const guess = guessEntityFromHeaders(table.headers);
      if (guess.entity && guess.entity !== target) {
        if (lockEntity) {
          target = entity; // قفل ماژول مبدأ — جابه‌جایی خودکار نکن
        } else {
          target = guess.entity;
          setEntity(target);
          toast({
            title: `موجودیت به «${ENTITY_META[target].label}» تغییر کرد`,
            description: "هدرهای فایل شما با فیلدهای این موجودیت مطابقت دارند — به‌صورت خودکار عوض شد.",
          });
        }
      }

      const setup = setupColumnMapping(table.headers, table.rows, target, true);
      setActiveSheet(sheetName);
      setHeaders(table.headers);
      setRows(table.rows);
      setHeaderInjected(injected);
      setJunkRemoved(junk);
      setTotalsRemoved(totals);
      if (!fromToggle) {
        setFirstRowIsHeader(!injected);
        setHeaderTouched(false);
      }
      setCustomDrafts({});
      setColumnMapping(setup.columnMapping);
      setAutoColumns(setup.autoColumns);
      setSimilarColumns(setup.similarColumns);
      setUncertainColumns(setup.uncertainColumns);
      setInferredFields(setup.inferredFields);
      setSuggestionMap(setup.suggestionMap);
      setTemplateColumns(setup.templateColumns);
      // اطلاع‌رسانی قالب امضادار — فقط بار اول (نه هنگام تغییر کلید سرستون)
      if (!fromToggle && setup.templateApplied) {
        toast({
          title: "قالب نگاشت ذخیره‌شده اعمال شد",
          description:
            "نگاشت ستون‌های این فایل قبلاً توسط شما تأیید و ذخیره شده بود — همان تنظیمات به‌صورت خودکار اعمال شد. در صورت نیاز اصلاح کنید.",
        });
      }
    },
    [entity, toast, lockEntity]
  );

  /**
   * پارس فایل (و اعمال شیت پیش‌فرض).
   * ابتدا سمت کلاینت (SheetJS)؛ در صورت شکست، fallback خودکار به
   * پارس سروری POST /api/import/preview.
   */
  const processFile = async (file: File, fixEncoding?: boolean) => {
    // سقف حجم فایل — هماهنگ با پارس سروری (/api/import/preview)
    if (file.size > MAX_FILE_BYTES) {
      toast({
        title: "حجم فایل بیش از حد مجاز است",
        description: `سقف مجاز ${toPersianDigits(MAX_FILE_BYTES / (1024 * 1024))} مگابایت است — فایل شما ${formatFileSize(file.size)} دارد. فایل را به چند بخش کوچک‌تر تقسیم کنید و هر بخش را جداگانه بارگذاری کنید.`,
        variant: "destructive",
        duration: 9000,
      });
      return;
    }
    setParsing(true);
    try {
      let source: ParsedSource;
      let viaServer = false;
      try {
        source = await parseFileSource(file, matricesRef, jsonTableRef, {
          fixEncoding: fixEncoding ?? autoFixEncoding,
        });
      } catch (clientErr) {
        // fallback سروری — فقط برای فایل‌های مجاز و زیر سقف حجمی سرور
        const ext = fileExtension(file.name.toLowerCase());
        const blocked = ext && BLOCKED_EXTS.has(ext);
        if (blocked || file.size > MAX_FILE_BYTES) throw clientErr;
        try {
          source = await parseViaServer(file, matricesRef);
          viaServer = true;
        } catch {
          throw clientErr;
        }
      }
      sourceRef.current = source;
      rawFileRef.current = file;
      setFileName(file.name);
      setFileSize(file.size);
      setFileFormat(source.format);
      setFileInfo(source.info);
      setSheets(source.sheets);
      setMojibakeFixed(source.mojibakeFixed);

      // شیت پیش‌فرض: پرردیف‌ترین شیت (معمولاً شیت دادهٔ اصلی)
      const best = source.sheets.reduce((a, b) => (b.rowCount > a.rowCount ? b : a), source.sheets[0]);
      const jsonTable = jsonTableRef.current;
      if (jsonTable) {
        applySheet("JSON", undefined);
      } else {
        applySheet(best.name, undefined);
      }

      // شمارش ردیف از منبع تازه (rows استیت هنوز commit نشده است)
      const parsedRows = jsonTable
        ? jsonTable.rows.length
        : matricesRef.current[best.name]?.length ?? 0;
      if (parsedRows > MAX_IMPORT_ROWS) {
        toast({
          title: "فایل خیلی بزرگ است",
          description: `حداکثر ${toPersianDigits(MAX_IMPORT_ROWS)} ردیف مجاز است — این فایل ${toPersianDigits(parsedRows)} ردیف دارد. فایل را به چند فایل کوچک‌تر تقسیم کنید.`,
          variant: "destructive",
        });
        // فایل غیرمجاز کلاً کنار گذاشته می‌شود — امکان ادامه باقی نمی‌ماند
        handleReset();
        return;
      }
      if (parsedRows > HUGE_FILE_ROWS) {
        // فایل حجیم: هشدار + پیشنهاد برش به ۵۰۰۰ ردیف اول (بنر مرحلهٔ ۱)
        setHugeFilePending(true);
        toast({
          title: "فایل حجیم است",
          description: `این فایل ${toPersianDigits(parsedRows)} ردیف دارد — برای پایداری، پیشنهاد می‌شود فقط ${toPersianDigits(SUGGESTED_IMPORT_ROWS)} ردیف اول درون‌ریزی شود. ادامهٔ فایل را می‌توانید بعداً جداگانه بارگذاری کنید.`,
        });
      } else {
        setHugeFilePending(false);
      }
      toast({
        title: `فایل ${source.format === "csv" ? "CSV/متن" : source.format.toUpperCase()} پارس شد`,
        description: `${toPersianDigits(parsedRows)} سطر خوانده شد • ${
          source.sheets.length > 1 ? `${toPersianDigits(source.sheets.length)} شیت` : source.info
        }${viaServer ? " • پارس سروری" : ""}`,
      });
      if (viaServer) {
        toast({
          title: "پارس در سرور انجام شد",
          description:
            "مرورگر نتوانست این فایل را بخواند — فایل در سرور با SheetJS و تشخیص انکودینگ پارس شد. پیش‌نمایش را بررسی کنید.",
        });
      }
      if (source.mojibakeFixed) {
        toast({
          title: "انکودینگ فارسی فایل اصلاح شد",
          description:
            "متن‌های به‌هم‌ریخته (Ø/Ù…) ترمیم شدند — پیش‌نمایش را بررسی کنید. با خاموش‌کردن کلید «تصحیح خودکار انکودینگ» می‌توانید متن اصلی را ببینید.",
        });
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "فایل قابل خواندن نیست.";
      const odsFailed = fileExtension(file.name.toLowerCase()) === ".ods";
      toast({
        title: odsFailed ? "خواندن فایل ODS ناموفق بود" : "خطا در خواندن فایل",
        description: odsFailed
          ? `${rawMsg} — پشتیبانی ODS محدود است — فایل را به XLSX تبدیل کنید و دوباره تلاش کنید.`
          : rawMsg,
        variant: "destructive",
        duration: 10000,
      });
    } finally {
      setParsing(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    e.target.value = "";
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  /* ---- کلید «تصحیح خودکار انکودینگ فارسی» ---- */
  const handleToggleEncodingFix = async (checked: boolean) => {
    setAutoFixEncoding(checked);
    try {
      localStorage.setItem(AUTO_FIX_ENCODING_KEY, checked ? "1" : "0");
    } catch {
      /* localStorage در دسترس نیست — نادیده */
    }
    if (rawFileRef.current && fileName && !parsing) {
      await processFile(rawFileRef.current, checked);
    }
  };

  /* ---- درون‌ریزی با چسباندن مستقیم از کلیپ‌بورد ---- */
  const [pasteMode, setPasteMode] = React.useState(false);
  const [pasteText, setPasteText] = React.useState("");
  const pasteAreaRef = React.useRef<HTMLTextAreaElement | null>(null);

  const handlePasteImport = React.useCallback(() => {
    const text = pasteText.trim();
    if (!text) {
      toast({
        title: "چیزی برای درون‌ریزی نیست",
        description: "دادهٔ جدولی را در کادر بالا بچسبانید (از اکسل: انتخاب همه + کپی).",
        variant: "destructive",
      });
      return;
    }
    try {
      setParsing(true);
      const delimiter = detectDelimiter(text);
      const matrix = parseCsvMatrix(text, delimiter);
      if (matrix.length === 0) {
        throw new Error("متن چسبانده‌شده جدول قابل‌پارسی ندارد");
      }
      if (matrix.length > MAX_IMPORT_ROWS) {
        throw new Error(
          `دادهٔ خیلی بزرگ است — حداکثر ${toPersianDigits(MAX_IMPORT_ROWS)} ردیف مجاز است (${toPersianDigits(matrix.length)} ردیف تشخیص داده شد).`
        );
      }
      matricesRef.current = { "کلیپ‌بورد": matrix };
      jsonTableRef.current = null;
      sourceRef.current = {
        format: "csv",
        info: "کلیپ‌بورد",
        sheets: [{ name: "کلیپ‌بورد", rowCount: matrix.length }],
        reassemble: true,
        delimiter,
        mojibakeFixed: false,
      };
      rawFileRef.current = null; // کلیپ‌بورد فایل خام برای پارس مجدد ندارد
      setFileName(`clipboard-${new Date().toISOString().slice(0, 10)}`);
      setFileSize(text.length);
      setFileFormat("csv");
      setFileInfo("چسبانده‌شده از کلیپ‌بورد");
      setMojibakeFixed(false);
      setSheets(sourceRef.current.sheets);
      applySheet("کلیپ‌بورد", undefined);
      if (matrix.length > HUGE_FILE_ROWS) {
        // دادهٔ حجیم: هشدار + پیشنهاد برش به ۵۰۰۰ ردیف اول (بنر مرحلهٔ ۱)
        setHugeFilePending(true);
        toast({
          title: "دادهٔ حجیم است",
          description: `${toPersianDigits(matrix.length)} ردیف تشخیص داده شد — برای پایداری، پیشنهاد می‌شود فقط ${toPersianDigits(SUGGESTED_IMPORT_ROWS)} ردیف اول درون‌ریزی شود.`,
        });
      } else {
        setHugeFilePending(false);
      }
      toast({
        title: "دادهٔ کلیپ‌بورد پارس شد",
        description: `${toPersianDigits(matrix.length)} سطر خوانده شد (جداکننده: ${delimiter === "\t" ? "Tab" : delimiter === "," ? "کاما" : delimiter}).`,
      });
    } catch (err) {
      toast({
        title: "خطا در پارس دادهٔ چسبانده‌شده",
        description: err instanceof Error ? err.message : "متن قابل پارس نیست.",
        variant: "destructive",
        duration: 10000,
      });
    } finally {
      setParsing(false);
    }
  }, [pasteText, toast, applySheet]);

  const handleSheetChange = (sheetName: string) => {
    try {
      applySheet(sheetName, undefined);
    } catch (err) {
      toast({
        title: "شیت داده‌ای ندارد",
        description: err instanceof Error ? err.message : "این شیت قابل پارس نیست.",
        variant: "destructive",
      });
    }
  };

  /* تغییر موجودیت → نگاشت مجدد برای موجودیت جدید */
  const handleEntityChange = (next: ImportEntity) => {
    if (next === entity || headers.length === 0) {
      setEntity(next);
      return;
    }
    setEntity(next);
    const setup = setupColumnMapping(headers, rows, next, true);
    setColumnMapping(setup.columnMapping);
    setAutoColumns(setup.autoColumns);
    setSimilarColumns(setup.similarColumns);
    setUncertainColumns(setup.uncertainColumns);
    setInferredFields(setup.inferredFields);
    setSuggestionMap(setup.suggestionMap);
    setTemplateColumns(setup.templateColumns);
    setCustomDrafts({});
  };

  /* تشخیص مجدد خودکار (دکمهٔ بازچینی) */
  const handleRedetect = () => {
    if (headers.length === 0) return;
    const setup = setupColumnMapping(headers, rows, entity, false);
    setColumnMapping(setup.columnMapping);
    setAutoColumns(setup.autoColumns);
    setSimilarColumns(setup.similarColumns);
    setUncertainColumns(setup.uncertainColumns);
    setInferredFields(setup.inferredFields);
    setSuggestionMap(setup.suggestionMap);
    setTemplateColumns([]);
    setCustomDrafts({});
    toast({
      title: "تشخیص خودکار مجدد انجام شد",
      description: `${toPersianDigits(setup.mappedCount)} ستون از ${toPersianDigits(headers.length)} ستون نگاشت شد.`,
    });
  };

  /* ═══ قالب‌های ذخیره‌شدهٔ نگاشت ستون‌ها ═══ */
  const TPL_KEY = "rentalos_import_templates_v1";
  const [savedTemplates, setSavedTemplates] = React.useState<Array<{ name: string; entity: ImportEntity; mapping: Record<string, string> }>>([]);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(TPL_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      // دفاعی: دادهٔ خراب localStorage نباید رندر مرحلهٔ ۲ را متوقف کند
      if (Array.isArray(parsed)) {
        setSavedTemplates(
          parsed.filter(
            (t): t is { name: string; entity: ImportEntity; mapping: Record<string, string> } =>
              !!t &&
              typeof t === "object" &&
              typeof (t as { name?: unknown }).name === "string" &&
              typeof (t as { entity?: unknown }).entity === "string" &&
              !!((t as { mapping?: unknown }).mapping && typeof (t as { mapping?: unknown }).mapping === "object")
          )
        );
      }
    } catch { /* ignore */ }
  }, []);

  const persistTemplates = React.useCallback((tpls: Array<{ name: string; entity: ImportEntity; mapping: Record<string, string> }>) => {
    setSavedTemplates(tpls);
    try {
      localStorage.setItem(TPL_KEY, JSON.stringify(tpls.slice(-20)));
    } catch { /* ignore */ }
  }, []);

  const [templateName, setTemplateName] = React.useState("");
  const handleSaveTemplate = React.useCallback(() => {
    const name = templateName.trim();
    if (!name) {
      toast({ title: "نام قالب را وارد کنید", variant: "destructive" });
      return;
    }
    const mapped: Record<string, string> = {};
    for (const [h, f] of Object.entries(columnMapping)) {
      if (f) mapped[h] = f;
    }
    if (Object.keys(mapped).length === 0) {
      toast({ title: "هیچ ستونی نگاشت نشده که ذخیره شود", variant: "destructive" });
      return;
    }
    const next = [...savedTemplates.filter((t) => !(t.name === name && t.entity === entity)), { name, entity, mapping: mapped }];
    persistTemplates(next);
    setTemplateName("");
    toast({
      title: "قالب نگاشت ذخیره شد",
      description: `«${name}» — دفعات بعد با یک کلیک اعمال می‌شود.`,
    });
  }, [templateName, columnMapping, entity, savedTemplates, persistTemplates, toast]);

  const handleApplyTemplate = React.useCallback((tpl: { name: string; entity: ImportEntity; mapping: Record<string, string> }) => {
    if (tpl.entity !== entity) {
      toast({
        title: "قالب برای موجودیت دیگری است",
        description: `این قالب برای «${ENTITY_META[tpl.entity].label}» ذخیره شده — تب موجودیت را عوض کنید.`,
        variant: "destructive",
      });
      return;
    }
    // تطبیق هدر به هدر؛ ستون‌های ناشناخته دست نخورده می‌مانند
    const next: Record<string, string> = {};
    let hit = 0;
    for (const h of headers) {
      if (tpl.mapping[h]) {
        next[h] = tpl.mapping[h];
        hit++;
      } else {
        next[h] = columnMapping[h] ?? "";
      }
    }
    // حذف نگاشت تکراری پس از اعمال قالب — ستون‌های خودِ قالب اولویت دارند
    const tplHeaders = new Set(headers.filter((h) => tpl.mapping[h]));
    const deduped = dedupeColumnMapping(next, headers, tplHeaders);
    const freedCount = deduped.freed.length;
    setColumnMapping(deduped.mapping);
    // ستون‌هایی که قالب نگاشتشان را عوض کرد — بج «پیشنهاد خودکار/نامطمئن» قدیمی دیگر معتبر نیست
    const overridden = headers.filter(
      (h) => tpl.mapping[h] && tpl.mapping[h] !== (columnMapping[h] ?? "")
    );
    if (overridden.length > 0) {
      setAutoColumns((prev) => prev.filter((h) => !overridden.includes(h)));
      setSimilarColumns((prev) => prev.filter((h) => !overridden.includes(h)));
      setUncertainColumns((prev) => prev.filter((h) => !overridden.includes(h)));
    }
    setTemplateColumns((prev) => {
      const fromTpl = headers.filter((h) => tpl.mapping[h] && deduped.mapping[h] === tpl.mapping[h]);
      return Array.from(new Set([...prev.filter((h) => !fromTpl.includes(h) && !overridden.includes(h)), ...fromTpl]));
    });
    toast({
      title: `قالب «${tpl.name}» اعمال شد`,
      description:
        `${toPersianDigits(hit)} ستون از قالب مطابقت یافت` +
        (freedCount > 0
          ? ` — ${toPersianDigits(freedCount)} ستون دیگر که فیلد تکراری می‌گرفت آزاد شد.`
          : "."),
    });
  }, [entity, headers, columnMapping, toast]);

  const handleDeleteTemplate = React.useCallback(
    (name: string) => {
      // فقط قالب همین موجودیت حذف شود — نام یکسان در موجودیت دیگر دست‌نخورده می‌ماند
      persistTemplates(savedTemplates.filter((t) => !(t.name === name && t.entity === entity)));
    },
    [savedTemplates, entity, persistTemplates]
  );

  /* ---- تغییر نگاشت یک ستون (هستهٔ ویزارد) ---- */
  const handleColumnMappingChange = (header: string, value: string) => {
    if (value === MAP_CUSTOM) {
      // شروع تعریف «فیلد سفارشی» — تا ثبت برچسب، نگاشت قبلی می‌ماند
      setCustomDrafts((prev) => ({ ...prev, [header]: "" }));
      return;
    }
    // این فیلد قبلاً به ستون دیگری وصل بود؟ بج‌های «پیشنهاد خودکار/نامطمئن» آن ستون هم پاک شود
    if (value && value !== MAP_IGNORE) {
      const prevOwner = Object.entries(columnMapping).find(([h, f]) => f === value && h !== header);
      if (prevOwner) {
        const [ph] = prevOwner;
        setAutoColumns((prev) => prev.filter((x) => x !== ph));
        setSimilarColumns((prev) => prev.filter((x) => x !== ph));
        setUncertainColumns((prev) => prev.filter((x) => x !== ph));
        // هشدار درون‌خطی نگاشت تکراری — فیلد از ستون قبلی جدا و به این ستون وصل شد
        if (!value.startsWith(CUSTOM_PREFIX)) {
          const fieldLabel = fields.find((fl) => fl.key === value)?.label ?? value;
          toast({
            title: "نگاشت تکراری اصلاح شد",
            description: `فیلد «${fieldLabel}» قبلاً از ستون «${ph.slice(0, 30) || "بی‌نام"}» تغذیه می‌شد — آن ستون آزاد شد و این ستون جای آن را گرفت.`,
          });
        }
      }
    }
    setColumnMapping((prev) => {
      const next = { ...prev };
      // یک فیلد فقط از یک ستون تغذیه می‌شود — ستون قبلیِ همین فیلد آزاد شود
      if (value) {
        for (const [h, f] of Object.entries(next)) {
          if (f === value && h !== header) next[h] = "";
        }
      }
      next[header] = value === MAP_IGNORE ? "" : value;
      return next;
    });
    // پیش‌نویس سفارشی این ستون پاک شود
    setCustomDrafts((prev) => {
      if (!(header in prev)) return prev;
      const next = { ...prev };
      delete next[header];
      return next;
    });
    // انتخاب دستی → بج‌های «خودکار» و «نامطمئن» برداشته می‌شود (بج «دستی» می‌گیرد)
    if (autoColumns.includes(header)) {
      setAutoColumns((prev) => prev.filter((h) => h !== header));
    }
    if (similarColumns.includes(header)) {
      setSimilarColumns((prev) => prev.filter((h) => h !== header));
    }
    if (uncertainColumns.includes(header)) {
      setUncertainColumns((prev) => prev.filter((h) => h !== header));
    }
    // تغییر دستی ستونی که از قالب امضادار آمده بود → بج «قالب ذخیره‌شده» هم برداشته شود
    if (templateColumns.includes(header)) {
      setTemplateColumns((prev) => prev.filter((h) => h !== header));
    }
  };

  /* ---- ثبت برچسب «فیلد سفارشی» ---- */
  const commitCustomField = (header: string) => {
    const label = (customDrafts[header] ?? "").trim();
    if (!label) {
      setCustomDrafts((prev) => {
        if (!(header in prev)) return prev;
        const next = { ...prev };
        delete next[header];
        return next;
      });
      return;
    }
    handleColumnMappingChange(header, `${CUSTOM_PREFIX}${label.slice(0, 60)}`);
  };

  /* ---- «ردیف اول = سرستون» (مرحلهٔ گزینه‌ها) ---- */
  const handleToggleHeaderRow = (checked: boolean | "indeterminate") => {
    if (typeof checked !== "boolean" || !activeSheet || jsonTableRef.current) return;
    setFirstRowIsHeader(checked);
    setHeaderTouched(true);
    try {
      applySheet(activeSheet, undefined, checked, true);
      toast({
        title: checked ? "ردیف اول به‌عنوان سرستون اعمال شد" : "ردیف اول به‌عنوان داده اعمال شد",
        description:
          "نگاشت ستون‌ها با هدرهای جدید دوباره تشخیص داده شد — جدول مرحلهٔ ۲ را بررسی کنید.",
      });
    } catch (err) {
      toast({
        title: "خطا در بازتعبیر هدر",
        description: err instanceof Error ? err.message : "این شیت قابل پارس نیست.",
        variant: "destructive",
      });
    }
  };

  /* ---- فایل حجیم: برش به ۵۰۰۰ ردیف اول (هماهنگ با سقف هر درخواست سرور) ---- */
  const handleKeepFirstRows = () => {
    try {
      const jsonTable = jsonTableRef.current;
      if (jsonTable) {
        jsonTable.rows = jsonTable.rows.slice(0, SUGGESTED_IMPORT_ROWS);
        applySheet("JSON", undefined, undefined, true);
      } else if (activeSheet) {
        const matrix = matricesRef.current[activeSheet];
        if (matrix) {
          // ردیف اول «هدر واقعی» است → +۱ تا ۵۰۰۰ ردیف «داده» باقی بماند
          const keep =
            firstRowIsHeader && !headerInjected ? SUGGESTED_IMPORT_ROWS + 1 : SUGGESTED_IMPORT_ROWS;
          matricesRef.current[activeSheet] = matrix.slice(0, keep);
          applySheet(activeSheet, undefined, firstRowIsHeader, true);
        }
      }
      setHugeFilePending(false);
      toast({
        title: `فقط ${toPersianDigits(SUGGESTED_IMPORT_ROWS)} ردیف اول نگه داشته شد`,
        description:
          "ردیف‌های بعدی این فایل نادیده گرفته می‌شوند — برای ادامه، فایل را از ردیف بعدی به‌صورت جداگانه بارگذاری کنید.",
      });
    } catch (err) {
      toast({
        title: "خطا در برش ردیف‌ها",
        description: err instanceof Error ? err.message : "برش انجام نشد.",
        variant: "destructive",
      });
    }
  };

  const handleKeepAllRows = () => {
    setHugeFilePending(false);
    toast({
      title: "ادامه با همهٔ ردیف‌ها",
      description: `داده‌ها در بخش‌های ${toPersianDigits(IMPORT_CHUNK_SIZE)} ردیفی به سرور ارسال می‌شوند — تا پایان درون‌ریزی، پنجره را نبندید.`,
    });
  };

  /* ---- دانلود قالب نمونه (Excel/CSV با هدر فارسی + ردیف‌های نمونه) ---- */
  const handleDownloadSampleTemplate = async (format: "xlsx" | "csv") => {
    // کالاها: قالب استاندارد رنتال با ۳ ردیف نمونه؛ بقیهٔ موجودیت‌ها: فیلدهای همان موجودیت + یک ردیف نمونه
    const isProducts = entity === "products";
    const header = isProducts
      ? PRODUCT_TEMPLATE_HEADERS
      : ENTITY_META[entity].fields.filter((f) => !f.hidden).map((f) => f.label);
    const sampleRows: string[][] = isProducts
      ? PRODUCT_TEMPLATE_ROWS
      : [
          ENTITY_META[entity].fields
            .filter((f) => !f.hidden)
            .map((f) => SAMPLE_VALUE_BY_KEY[f.key] ?? ""),
        ];
    try {
      if (format === "csv") {
        const csv =
          "\uFEFF" +
          [header, ...sampleRows]
            .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
            .join("\r\n");
        downloadBlob(csv, "text/csv;charset=utf-8", `قالب-نمونه-${entity}.csv`);
      } else {
        const XLSX = await import("xlsx");
        const ws = XLSX.utils.aoa_to_sheet([header, ...sampleRows]);
        // ستون‌ها به اندازهٔ محتوا باز شوند (پیش‌نمایش بهتر در اکسل)
        ws["!cols"] = header.map((h) => ({ wch: Math.max(10, Math.min(30, h.length + 6)) }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, ENTITY_META[entity].label.slice(0, 28));
        const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
        downloadBlob(
          new Blob([out], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          }),
          "",
          `قالب-نمونه-${entity}.xlsx`
        );
      }
      toast({
        title: `قالب نمونه (${format === "csv" ? "CSV" : "اکسل"}) دانلود شد`,
        description: isProducts
          ? "هدرها فارسی و دقیقاً مطابق فیلدهای سیستم‌اند و ۳ ردیف نمونه دارد — فایل را پر کنید و همین‌جا بارگذاری کنید؛ تشخیص خودکار ستون‌ها انجام می‌شود."
          : "هدرها فارسی و دقیقاً مطابق فیلدهای سیستم‌اند — فایل را پر کنید و همین‌جا بارگذاری کنید؛ تشخیص خودکار ستون‌ها را انجام می‌دهد.",
      });
    } catch (err) {
      toast({
        title: "خطا در ساخت قالب نمونه",
        description: err instanceof Error ? err.message : "ساخت فایل ناموفق بود.",
        variant: "destructive",
      });
    }
  };

  /* ============================================================
   * مرحله ۴ — ارسال چانکی + تلاش مجدد
   * ============================================================ */

  const postChunkWithRetry = async (
    chunkItems: { row: number; data: Record<string, unknown> }[],
    entityForApi: ImportEntity,
    label: string
  ): Promise<{
    created: number;
    updated: number;
    skipped: number;
    errors: RowError[];
    skippedRows: RowError[];
    equipmentCreated?: number;
    dryRun?: boolean;
  }> => {
    const url =
      entityForApi === "equipment" || entityForApi === "products"
        ? "/api/import/mapped"
        : "/api/import";
    // نگاشت نهایی ستون‌ها (هدر → فیلد) — برای کالاها «منبع حقیقت» سرور است
    const mappingPayload = Object.fromEntries(
      Object.entries(columnMapping).filter(([, f]) => Boolean(f))
    );
    const body =
      entityForApi === "products"
        ? {
            entityType: "products",
            fileName,
            mapping: mappingPayload,
            rows: chunkItems.map((c) => c.data),
            options: { duplicateStrategy, dryRun, currencyUnit, matchKey },
          }
        : {
            entityType: apiEntity(entityForApi),
            data: chunkItems.map((c) => c.data),
            fileName,
            duplicateStrategy,
            mapping: mappingPayload,
          };
    let lastErr = "خطای ناشناخته";
    for (let attempt = 0; attempt <= RETRY_WAITS_SEC.length; attempt++) {
      if (attempt > 0) {
        const waitSec = RETRY_WAITS_SEC[attempt - 1];
        for (let s = waitSec; s > 0; s -= 1) {
          setProgressLabel(
            `اتصال به سرور برقرار نشد — تلاش مجدد ${toPersianDigits(attempt)} از ${toPersianDigits(
              RETRY_WAITS_SEC.length
            )} تا ${toPersianDigits(s)} ثانیه دیگر (${label})`
          );
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CHUNK_TIMEOUT_MS);
      try {
        const res = await authFetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify(body),
        });
        clearTimeout(timer);
        const data = await res.json().catch(() => ({} as Record<string, unknown>));
        if (!res.ok || !data.success) {
          throw new Error(
            (data.error as string) || "خطای سرور در وارد کردن داده‌ها"
          );
        }
        return {
          created: Number(data.created ?? 0),
          updated: Number(data.updated ?? 0),
          skipped: Number(data.skipped ?? 0),
          errors: Array.isArray(data.errors) ? (data.errors as RowError[]) : [],
          skippedRows: Array.isArray(data.skippedRows) ? (data.skippedRows as RowError[]) : [],
          equipmentCreated: Number(data.equipmentCreated ?? 0),
          dryRun: data.dryRun === true,
        };
      } catch (err) {
        clearTimeout(timer);
        const msg = err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد";
        const isNetwork = /Failed to fetch|NetworkError|abort|aborted|ECONN|socket|connection/i.test(msg);
        if (!isNetwork) throw err;
        lastErr = /abort/i.test(msg) ? "پاسخ سرور بیش از حد طول کشید" : "ارتباط با سرور برقرار نشد";
      }
    }
    throw new Error(`${lastErr} — پس از ${toPersianDigits(RETRY_WAITS_SEC.length + 1)} تلاش`);
  };

  /** اجرای درون‌ریزی روی لیستی از ردیف‌ها (با شمارهٔ ردیف اصلی فایل) */
  const runImportRows = async (
    items: { row: number; data: Record<string, unknown> }[],
    mergeInto?: ImportSummary
  ): Promise<ImportSummary> => {
    let created = mergeInto?.created ?? 0;
    let updated = mergeInto?.updated ?? 0;
    let skipped = mergeInto?.skipped ?? 0;
    let equipmentCreated = mergeInto?.equipmentCreated ?? 0;
    const errors: RowError[] = [...(mergeInto?.errors ?? [])];
    const skippedDetails: RowError[] = [...(mergeInto?.skippedDetails ?? [])];
    let wasDryRun = mergeInto?.dryRun ?? false;
    const stillFailed: { row: number; data: Record<string, unknown> }[] = [];

    const chunks: { row: number; data: Record<string, unknown> }[][] = [];
    for (let i = 0; i < items.length; i += IMPORT_CHUNK_SIZE) {
      chunks.push(items.slice(i, i + IMPORT_CHUNK_SIZE));
    }

    for (let c = 0; c < chunks.length; c++) {
      const chunk = chunks[c];
      const label = `بخش ${toPersianDigits(c + 1)} از ${toPersianDigits(chunks.length)}`;
      setProgressLabel(
        `${label} — ردیف ${toPersianDigits(chunk[0].row)} تا ${toPersianDigits(
          chunk[chunk.length - 1].row
        )} از ${toPersianDigits(totalRows || items.length)}`
      );
      try {
        const r = await postChunkWithRetry(chunk, entity, label);
        created += r.created;
        updated += r.updated;
        skipped += r.skipped;
        equipmentCreated += r.equipmentCreated ?? 0;
        wasDryRun = wasDryRun || (r.dryRun ?? false);
        setLiveCreated(created);
        setLiveUpdated(updated);
        setLiveSkipped(skipped);
        // خطاها: row چانک-نسبی (۱..n) → شمارهٔ ردیف اصلی فایل
        for (const e of r.errors) {
          const orig = chunk[Math.max(0, Math.min(chunk.length - 1, e.row - 1))];
          const origRow = orig ? orig.row : chunk[0].row;
          errors.push({ row: origRow, message: e.message });
          const failedItem = chunk[e.row - 1];
          if (failedItem) stillFailed.push(failedItem);
        }
        for (const s of r.skippedRows) {
          const orig = chunk[Math.max(0, Math.min(chunk.length - 1, s.row - 1))];
          skippedDetails.push({ row: orig ? orig.row : chunk[0].row, message: s.message });
        }
      } catch (err) {
        // کل چانک به سرور نرسید — همهٔ ردیف‌هایش «ناموفق» و قابل تلاش مجدد
        const msg = err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد";
        for (const item of chunk) {
          errors.push({ row: item.row, message: `این ردیف به سرور نرسید — ${msg}` });
          stillFailed.push(item);
        }
      }
      setDoneRows((d) => d + chunk.length);
      setProgress(Math.round(((c + 1) / chunks.length) * 100));
    }

    failedRowsRef.current = stillFailed;
    setFailedCount(stillFailed.length);
    const failed = stillFailed.length + (mergeInto?.failed ?? 0);
    return {
      entity,
      fileName,
      totalRows: rows.length,
      rowsSent: (mergeInto?.rowsSent ?? 0) + items.length,
      created,
      updated,
      skipped,
      failed: Math.max(0, failed),
      equipmentCreated,
      dryRun: wasDryRun || dryRun,
      errors,
      skippedDetails,
      finishedAt: new Date().toISOString(),
      duplicateStrategy,
    };
  };

  /* ---- شروع درون‌ریزی (مرحلهٔ ۳ → ۴) ---- */
  const handleStartImport = async () => {
    if (rows.length === 0 || missingRequired.length > 0) return;
    setStep(4);
    setImporting(true);
    setProgress(0);
    setDoneRows(0);
    setTotalRows(rows.length);
    setLiveCreated(0);
    setLiveUpdated(0);
    setLiveSkipped(0);
    setSummary(null);
    failedRowsRef.current = [];
    setFailedCount(0);
    try {
      /* ---- Dry-Run غیرکالا: اعتبارسنجی کلاینت‌محور (بدون ارسال) ---- */
      if (dryRun && entity !== "products") {
        setProgressLabel("اعتبارسنجی کامل ردیف‌ها (بدون ذخیره)…");
        await new Promise((r) => setTimeout(r, 300)); // بازخورد UI
        const v = validateMappedRows(rows, f2h, entity, currencyUnit, knownBranchNames);
        const result: ImportSummary = {
          entity,
          fileName,
          totalRows: rows.length,
          rowsSent: rows.length,
          created: 0,
          updated: 0,
          skipped: 0,
          failed: v.errors.length,
          dryRun: true,
          errors: v.errors,
          skippedDetails: [],
          finishedAt: new Date().toISOString(),
          duplicateStrategy,
        };
        failedRowsRef.current = [];
        setFailedCount(0);
        setProgress(100);
        setDoneRows(rows.length);
        setSummary(result);
        setImporting(false);
        toast({
          title: "اعتبارسنجی انجام شد — چیزی ذخیره نشد",
          description:
            v.errors.length === 0
              ? `همهٔ ${toPersianDigits(rows.length)} ردیف سالم‌اند — می‌توانید درون‌ریزی واقعی را اجرا کنید.`
              : `${toPersianDigits(v.errors.length)} ردیف خطا دارد — لیست خطاها را در گزارش ببینید.`,
          variant: v.errors.length === 0 ? "default" : "destructive",
        });
        return;
      }

      /* ---- مسیر سروری (کالاها با نگاشت صریح + بقیهٔ موجودیت‌ها) ---- */
      setProgressLabel("بررسی اتصال به سرور…");
      try {
        await authFetch("/api/health", { method: "GET" });
      } catch {
        setProgressLabel("در انتظار بالا آمدن سرور…");
        await new Promise((r) => setTimeout(r, 3000));
      }
      setProgressLabel("آماده‌سازی داده‌ها…");
      // کالاها: ردیف‌های خام + نگاشت صریح به سرور می‌روند (منبع حقیقت سرور)؛
      // بقیه: ردیف‌های نرمال‌شدهٔ سمت کلاینت (الگوی قبلی)
      const items =
        entity === "products"
          ? rows.map((row, i) => ({ row: i + 1, data: row as Record<string, unknown> }))
          : buildApiRows(rows, f2h, entity, currencyUnit).map((data, i) => ({ row: i + 1, data }));
      const result = await runImportRows(items);
      setSummary(result);

      // ذخیرهٔ پروفایل نگاشت برای دفعهٔ بعد (Task 8-FIX: پشت کلید کاربر)
      if (mappedColumnsCount > 0 && autoSaveMapping) {
        saveMappingProfile({ entity, mapping: f2h, savedAt: Date.now() });
        // قالب «امضای هدر» — فایل بعدی با همین هدرها همین نگاشت را می‌گیرد
        saveSignatureMapping(entity, headers, columnMapping);
      }

      setImporting(false);
      onImportFinished?.();

      if (result.dryRun) {
        toast({
          title: "اعتبارسنجی سروری انجام شد — چیزی ذخیره نشد",
          description: `${toPersianDigits(result.created)} ردیف قابل ایجاد، ${toPersianDigits(
            result.updated
          )} قابل به‌روزرسانی، ${toPersianDigits(result.skipped)} تکراری و ${toPersianDigits(
            result.failed
          )} خطادار — گزینهٔ «فقط اعتبارسنجی» را خاموش کنید تا ذخیره شود.`,
        });
        return;
      }
      if (result.created + result.updated === 0) {
        toast({
          title: "هیچ ردیفی وارد نشد",
          description:
            result.errors[0]?.message ??
            result.skippedDetails[0]?.message ??
            "همهٔ ردیف‌ها خطا داشتند — نگاشت ستون‌ها را بررسی کنید.",
          variant: "destructive",
        });
      } else if (result.failed > 0) {
        toast({
          title: "واردات ناقص انجام شد",
          description: `${toPersianDigits(result.created + result.updated)} ردیف ذخیره شد، ${toPersianDigits(
            result.failed
          )} ناموفق — در مرحلهٔ گزارش، ردیف‌های ناموفق را ببینید و فقط همان‌ها را دوباره درون‌ریزی کنید.`,
        });
      } else {
        toast({
          title: "واردات با موفقیت انجام شد",
          description: `${toPersianDigits(result.created)} ایجاد، ${toPersianDigits(
            result.updated
          )} به‌روزرسانی، ${toPersianDigits(result.skipped)} ردشده.`,
        });
      }
    } catch (err) {
      setImporting(false);
      toast({
        title: "خطا در درون‌ریزی",
        description: err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد.",
        variant: "destructive",
      });
    }
  };

  /* ---- درون‌ریزی مجدد فقط ردیف‌های ناموفق ---- */
  const [retrying, setRetrying] = React.useState(false);
  const handleRetryFailed = async () => {
    const pending = failedRowsRef.current;
    if (pending.length === 0 || !summary) return;
    setRetrying(true);
    setImporting(true);
    setProgress(0);
    setDoneRows(0);
    setTotalRows(pending.length);
    setProgressLabel("آماده‌سازی تلاش مجدد…");
    try {
      // خطاهای قبلیِ همین ردیف‌ها حذف می‌شوند (نتیجهٔ تازه جایگزین می‌شود)
      const pendingRows = new Set(pending.map((p) => p.row));
      const base: ImportSummary = {
        ...summary,
        errors: summary.errors.filter((e) => !pendingRows.has(e.row)),
        failed: 0,
        rowsSent: Math.max(0, summary.rowsSent - pending.length),
      };
      const result = await runImportRows(pending, base);
      setSummary(result);
      setImporting(false);
      if (result.created + result.updated > 0) {
        toast({
          title: "ردیف‌های ناموفق دوباره ارسال شدند",
          description: `${toPersianDigits(result.created)} ایجاد و ${toPersianDigits(result.updated)} به‌روزرسانی در این تلاش.`,
        });
        onImportFinished?.();
      }
    } catch (err) {
      setImporting(false);
      toast({
        title: "خطا در تلاش مجدد",
        description: err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد.",
        variant: "destructive",
      });
    } finally {
      setRetrying(false);
    }
  };

  /* ---- دانلود گزارش خطا (CSV) ---- */
  const handleDownloadErrorReport = (s: ImportSummary) => {
    const lines = [
      "ردیف,نوع,دلیل",
      ...s.errors.map((e) => `${e.row},خطا,"${e.message.replace(/"/g, '""')}"`),
      ...s.skippedDetails.map((e) => `${e.row},ردشده,"${e.message.replace(/"/g, '""')}"`),
    ];
    downloadBlob(
      "\uFEFF" + lines.join("\r\n"),
      "text/csv;charset=utf-8",
      `گزارش_ایمپورت_${s.entity}_${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  /* ---- ریست کامل ویزارد ---- */
  const handleReset = () => {
    setStep(1);
    setFileName("");
    setFileSize(0);
    setFileFormat("csv");
    setFileInfo("");
    setSheets([]);
    setActiveSheet("");
    setHeaders([]);
    setRows([]);
    setColumnMapping({});
    setAutoColumns([]);
    setSimilarColumns([]);
    setUncertainColumns([]);
    setInferredFields({});
    setSuggestionMap({});
    setTemplateColumns([]);
    setCustomDrafts({});
    setMojibakeFixed(false);
    setHugeFilePending(false);
    setFirstRowIsHeader(true);
    setHeaderTouched(false);
    setDryRun(false);
    setMatchKey("sku");
    setSummary(null);
    setErrorsExpanded(false);
    setProgress(0);
    setDoneRows(0);
    setTotalRows(0);
    failedRowsRef.current = [];
    setFailedCount(0);
    matricesRef.current = {};
    jsonTableRef.current = null;
    sourceRef.current = null;
    rawFileRef.current = null;
  };

  /* ---- نمونه‌های پیش‌نمایش ---- */
  const previewFields = fields.filter(
    (f) => !f.hidden && (f2h[f.key] || f.key === "category")
  );
  const previewRows = rows.slice(0, 5);
  const errorRowsByIndex = React.useMemo(() => {
    const map = new Map<number, RowError[]>();
    for (const e of validation.errors) {
      const list = map.get(e.row) ?? [];
      list.push(e);
      map.set(e.row, list);
    }
    return map;
  }, [validation.errors]);
  const warnRowsByIndex = React.useMemo(() => {
    const map = new Map<number, RowError[]>();
    for (const w of validation.warnings) {
      const list = map.get(w.row) ?? [];
      list.push(w);
      map.set(w.row, list);
    }
    return map;
  }, [validation.warnings]);

  /* ============================================================
   * رندر
   * ============================================================ */
  const EntityIcon = ENTITY_META[entity].icon;

  return (
    <div className="space-y-4" dir="rtl">
      {/* ---- استپر ---- */}
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1">
        {STEPS.map((s, i) => {
          const done = step > s.n || (s.n === 4 && Boolean(summary));
          const current = step === s.n;
          const Icon = s.icon;
          return (
            <React.Fragment key={s.n}>
              {i > 0 && (
                <div
                  className={cn(
                    "h-px flex-1 min-w-3 transition-colors",
                    done || current ? "bg-primary/50" : "bg-border"
                  )}
                />
              )}
              <div
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors",
                  current
                    ? "border-primary bg-primary/10 text-primary"
                    : done
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-border bg-muted/40 text-muted-foreground"
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Icon className={cn("h-3.5 w-3.5", current && "animate-pulse")} />
                )}
                <span className="hidden sm:inline">{s.label}</span>
                <span className="sm:hidden">{toPersianDigits(s.n)}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* ============ مرحله ۱: بارگذاری ============ */}
      {step === 1 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            {/* انتخاب موجودیت + قالب نمونه — در حالت قفل، بج موجودیت ثابت نمایش داده می‌شود */}
            <div className="flex flex-col sm:flex-row gap-3">
              {lockEntity ? (
                <div
                  className="flex h-9 w-full sm:w-52 items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/[0.05] px-3 text-xs font-medium text-primary"
                  title="نوع داده از ماژول مبدأ قفل شده است"
                >
                  <span className="flex items-center gap-1.5">
                    <EntityIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {ENTITY_META[entity].label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">(قفل ماژول)</span>
                </div>
              ) : (
                <Select value={entity} onValueChange={(v) => handleEntityChange(v as ImportEntity)}>
                  <SelectTrigger className="w-full sm:w-52" aria-label="نوع داده برای درون‌ریزی">
                    <SelectValue placeholder="نوع داده" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ENTITY_META).map(([key, meta]) => {
                      const Icon = meta.icon;
                      return (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-3.5 w-3.5" />
                            {meta.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => void handleDownloadSampleTemplate("xlsx")}
                  className="gap-2 flex-1 sm:flex-none"
                >
                  <Download className="h-4 w-4" />
                  قالب نمونه {ENTITY_META[entity].label} (اکسل)
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => void handleDownloadSampleTemplate("csv")}
                  className="gap-2 flex-1 sm:flex-none"
                >
                  <Download className="h-4 w-4" />
                  CSV
                </Button>
              </div>
            </div>

            {/* ناحیهٔ آپلود */}
            <div
              className={cn(
                "group relative border-2 border-dashed rounded-2xl px-6 py-10 text-center transition-all duration-300 cursor-pointer overflow-hidden",
                dragActive
                  ? "border-primary bg-primary/10 scale-[1.01] shadow-lg shadow-primary/10"
                  : "border-border hover:border-primary/60 hover:bg-primary/[0.03] hover:shadow-md"
              )}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
              }}
              aria-label="آپلود فایل برای درون‌ریزی"
            >
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-amber-500/10 transition-opacity duration-500",
                  dragActive ? "opacity-100" : "opacity-0 group-hover:opacity-60"
                )}
              />
              <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center">
                <div
                  className={cn(
                    "absolute inset-0 rounded-2xl bg-gradient-to-br transition-transform duration-300",
                    dragActive
                      ? "from-primary/30 to-amber-500/30 scale-110 rotate-3"
                      : "from-primary/15 to-amber-500/15 group-hover:scale-105 group-hover:-rotate-3"
                  )}
                />
                {parsing ? (
                  <Loader2 className="relative h-7 w-7 animate-spin text-primary" />
                ) : (
                  <Upload
                    className={cn(
                      "relative h-7 w-7 transition-all duration-300",
                      dragActive
                        ? "text-primary scale-110 -translate-y-1"
                        : "text-primary/80 group-hover:text-primary group-hover:-translate-y-0.5"
                    )}
                  />
                )}
              </div>
              <p className="relative text-sm font-semibold text-foreground">
                {parsing
                  ? "در حال پارس فایل…"
                  : dragActive
                    ? "فایل را همین‌جا رها کنید"
                    : "فایل خود را اینجا رها کنید یا کلیک کنید"}
              </p>
              {/* FIX(v62 — «درون‌ریزی خیلی شلوغه»): متن کوتاه + ۵ فرمت اصلی؛
                  فهرست کامل فرمت‌ها به «تنظیمات پیشرفته» منتقل شد */}
              <p className="relative text-xs text-muted-foreground mt-1.5">
                فایل اکسل، CSV یا JSON — حداکثر {toPersianDigits(MAX_IMPORT_ROWS)} ردیف و{" "}
                {toPersianDigits(MAX_FILE_BYTES / (1024 * 1024))} مگابایت
              </p>
              <div className="relative mt-3 flex flex-wrap items-center justify-center gap-2">
                {[
                  { label: "اکسل", icon: FileSpreadsheet },
                  { label: "CSV", icon: FileText },
                  { label: "JSON", icon: FileJson },
                  { label: "ODS", icon: FileSpreadsheet },
                  { label: "XML", icon: FileText },
                ].map(({ label, icon: Icon }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur transition-colors group-hover:text-foreground"
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                  </span>
                ))}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={[
                  ...SUPPORTED_EXTS,
                  "text/csv", "text/plain", "text/tab-separated-values", "application/json",
                  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                  "application/vnd.ms-excel.sheet.macroEnabled.12", "application/vnd.ms-excel",
                  "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
                  "application/vnd.oasis.opendocument.spreadsheet", "text/xml", "application/xml",
                  "text/html", "application/html",
                ].join(",")}
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {/* اسکلت بارگذاری هنگام پارس فایل */}
            {parsing && (
              <div
                className="rounded-xl border bg-muted/30 p-3 space-y-2.5"
                aria-busy="true"
                aria-live="polite"
              >
                <div className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  <p className="text-xs text-muted-foreground">
                    در حال خواندن فایل، تشخیص انکودینگ و پارس جدول…
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="h-4 animate-pulse rounded-md bg-muted" style={{ width: "88%" }} />
                  <div className="h-4 animate-pulse rounded-md bg-muted" style={{ width: "72%" }} />
                  <div className="h-4 animate-pulse rounded-md bg-muted" style={{ width: "94%" }} />
                </div>
              </div>
            )}

            {/* FIX(v62 — خلوت‌سازی مرحلهٔ ۱): کلید انکودینگ + چسباندن از کلیپ‌بورد +
                نکتهٔ هلو/سپیدار داخل «تنظیمات پیشرفتهٔ» جمع‌شده جمع شدند؛ نمای پیش‌فرض
                فقط: انتخاب نوع + دراپ‌زون. کاربر عادی هیچ شلوغی نمی‌بیند. */}
            <details className="group/adv rounded-xl border bg-muted/20">
              <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-muted-foreground transition hover:text-foreground [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-1.5">
                  <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                  تنظیمات پیشرفته (انکودینگ، چسباندن از اکسل، فرمت‌های بیشتر)
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-open/adv:rotate-180" aria-hidden="true" />
              </summary>
              <div className="space-y-3 border-t px-3.5 py-3">
              <div className="flex items-start gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-[11px] leading-5 text-primary/90 dark:text-primary/80">
                <Table2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  خروجی هلو/سپیدار/محک: انکودینگ Windows-1256 و قیمت‌های شکسته خودکار اصلاح می‌شوند —
                  اگر مرورگر فایل را نخواند، پارس به‌صورت خودکار در سرور انجام می‌شود. فرمت‌های
                  پشتیبانی‌شده: XLSX، XLSM، XLSB، XLS، XLT، XLA، XLTX، XLTM، ODS، XML، HTML،
                  FODS، SYLK، DIF، PRN، CSV، TSV، TXT، JSON
                </span>
              </div>
            {/* کلید تصحیح خودکار انکودینگ فارسی */}
            <div className="flex items-start justify-between gap-3 rounded-xl border bg-muted/30 p-3">
              <div className="space-y-1">
                <label
                  htmlFor="import-autofix-encoding"
                  className="flex items-center gap-1.5 text-xs font-medium text-foreground cursor-pointer"
                >
                  <Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  تصحیح خودکار انکودینگ فارسی
                </label>
                <p className="text-[10.5px] leading-4 text-muted-foreground">
                  متن‌های فارسیِ به‌هم‌ریخته (مثل «Ø¯Ø±ÙˆÙ† Ø±ÛŒØ²ÛŒ» از CSV‌های دوباره‌ذخیره‌شده) خودکار
                  ترمیم می‌شوند؛ تشخیص انکودینگ Windows-1256 (خروجی هلو/سپیدار) همیشه فعال است.
                  {fileName ? " — با تغییر این کلید، فایل فعلی دوباره خوانده می‌شود." : ""}
                </p>
              </div>
              <Switch
                id="import-autofix-encoding"
                checked={autoFixEncoding}
                onCheckedChange={(v) => void handleToggleEncodingFix(v)}
                disabled={parsing}
                aria-label="تصحیح خودکار انکودینگ فارسی"
              />
            </div>

            {/* چسباندن مستقیم از کلیپ‌بورد */}
            <div className="mt-3 rounded-xl border border-dashed border-primary/25 bg-primary/[0.03] p-3">
              {!pasteMode ? (
                <button
                  type="button"
                  onClick={() => { setPasteMode(true); setTimeout(() => pasteAreaRef.current?.focus(), 50); }}
                  className="flex w-full items-center justify-center gap-2 text-xs font-semibold text-primary/85 transition hover:text-primary"
                >
                  <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                  چسباندن مستقیم از اکسل / گوگل‌شیت (بدون فایل)
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      جدول را در اکسل انتخاب و Copy کنید، سپس اینجا Paste بزنید:
                    </p>
                    <button
                      type="button"
                      onClick={() => { setPasteMode(false); setPasteText(""); }}
                      className="rounded-md px-2 py-1 text-[11px] text-muted-foreground transition hover:text-foreground"
                    >
                      بستن
                    </button>
                  </div>
                  <textarea
                    ref={pasteAreaRef}
                    dir="ltr"
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    rows={5}
                    placeholder={"name\tprice\tqty\nدوربین سونی\t2500000\t3"}
                    className="w-full rounded-lg border bg-background p-2.5 font-mono text-[11px] leading-5 outline-none focus:ring-2 focus:ring-primary/30"
                    aria-label="متن جدول برای درون‌ریزی"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10.5px] text-muted-foreground">
                      {pasteText.trim() ? `${toPersianDigits(pasteText.trim().split(/\r?\n/).filter(Boolean).length)} سطر تشخیص داده شد` : "در انتظار چسباندن…"}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handlePasteImport}
                      disabled={parsing || !pasteText.trim()}
                      className="h-8 gap-1.5 text-[12px]"
                    >
                      {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                      پارس و ادامه
                    </Button>
                  </div>
                </div>
              )}
            </div>

              </div>
            </details>

            {/* اطلاعات فایل پارس‌شده */}
            {fileName && headers.length > 0 && (
              <div className="rounded-xl border bg-muted/30 p-3 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    {fileFormat === "xlsx" ? (
                      <FileSpreadsheet className="h-3 w-3" />
                    ) : fileFormat === "json" ? (
                      <FileJson className="h-3 w-3" />
                    ) : (
                      <FileText className="h-3 w-3" />
                    )}
                    {fileName.slice(0, 36)}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px]">
                    {formatFileSize(fileSize)}
                  </Badge>
                  {fileInfo && (
                    <Badge variant="secondary" className="text-[10px]">
                      {fileInfo}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-[10px]">
                    {toPersianDigits(rows.length)} ردیف × {toPersianDigits(headers.length)} ستون
                  </Badge>
                  {headerInjected && (
                    <Badge className="text-[10px] border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                      بدون هدر — ستون‌ها هوشمند نام‌گذاری شدند
                    </Badge>
                  )}
                  {(junkRemoved > 0 || totalsRemoved > 0) && (
                    <Badge variant="outline" className="text-[10px]">
                      {toPersianDigits(junkRemoved + totalsRemoved)} سطر جانک/جمع حذف شد
                    </Badge>
                  )}
                  {mojibakeFixed && (
                    <Badge
                      className="text-[10px] gap-1 border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                      title="متن‌های به‌هم‌ریختهٔ فارسی (Ø/Ù…) خودکار ترمیم شدند"
                    >
                      <Languages className="h-3 w-3" />
                      انکودینگ فارسی اصلاح شد
                    </Badge>
                  )}
                </div>

                {/* انتخاب شیت (اکسل چند-شیتی) */}
                {sheets.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Info className="h-3.5 w-3.5" />
                      شیت فعال:
                    </span>
                    <Select value={activeSheet} onValueChange={handleSheetChange}>
                      <SelectTrigger className="h-8 w-56 text-xs" aria-label="انتخاب شیت اکسل">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {sheets.map((s) => (
                          <SelectItem key={s.name} value={s.name} className="text-xs">
                            {s.name} ({toPersianDigits(s.rowCount)} سطر)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {otherSheets.length > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        شیت‌های دیگر: {otherSheets.slice(0, 3).map((s) => s.name).join("، ")}
                        {otherSheets.length > 3 ? "…" : ""}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* فایل حجیم — پیشنهاد برش به ۵۰۰۰ ردیف اول (سقف هر درخواست سرور) */}
            {hugeFilePending && rows.length > HUGE_FILE_ROWS && (
              <div className="space-y-2 rounded-xl border border-amber-300/70 bg-amber-50/70 p-3 dark:border-amber-800/60 dark:bg-amber-950/25">
                <p className="flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  فایل حجیم: {toPersianDigits(rows.length)} ردیف
                </p>
                <p className="text-[10.5px] leading-4 text-muted-foreground">
                  درون‌ریزی فایل‌های بزرگ ممکن است زمان‌بر باشد. برای پایداری بیشتر پیشنهاد می‌کنیم فقط{" "}
                  {toPersianDigits(SUGGESTED_IMPORT_ROWS)} ردیف اول را درون‌ریزی کنید؛ ادامهٔ فایل را
                  می‌توانید بعداً به‌صورت جداگانه بارگذاری کنید.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={handleKeepFirstRows} className="h-8 text-[11px]">
                    فقط {toPersianDigits(SUGGESTED_IMPORT_ROWS)} ردیف اول
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleKeepAllRows}
                    className="h-8 text-[11px]"
                  >
                    ادامه با همهٔ {toPersianDigits(rows.length)} ردیف
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end">
              <Button
                onClick={() => setStep(2)}
                disabled={parsing || rows.length === 0}
                className="gap-1.5"
              >
                مرحلهٔ بعد: پیش‌نمایش و نگاشت ستون‌ها
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ============ مرحله ۲: پیش‌نمایش و نگاشت ستون‌ها (هسته) ============ */}
      {step === 2 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            {/* پیش‌نمایش ۸ ردیف اول فایل */}
            <div className="rounded-lg border bg-muted/30">
              <div className="flex items-center justify-between border-b px-3 py-2">
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  پیش‌نمایش {toPersianDigits(Math.min(8, rows.length))} ردیف اول فایل
                  {headers.length > 8 ? ` (از ${toPersianDigits(rows.length)} ردیف)` : ""}
                </p>
                <Badge variant="outline" className="text-[10px] gap-1">
                  <EntityIcon className="h-3 w-3" />
                  {ENTITY_META[entity].label}
                </Badge>
              </div>
              {/* همهٔ ستون‌ها با اسکرول افقی + ستون اول چسبان (موبایل) */}
              <ScrollArea className="max-h-56">
                <Table className="min-w-max">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="sticky right-0 z-20 w-10 border-e border-border bg-background text-center text-xs">
                        #
                      </TableHead>
                      {headers.map((h, i) => (
                        <TableHead key={`${h}-${i}`} className="min-w-[120px] max-w-[180px] text-xs">
                          <span className="flex items-center gap-1">
                            <span
                              dir="ltr"
                              className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-muted-foreground/10 px-1 font-mono text-[9px] font-bold text-muted-foreground"
                            >
                              {columnLetter(i)}
                            </span>
                            <span className="truncate" title={h}>
                              {h || "(بی‌نام)"}
                            </span>
                          </span>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, 8).map((row, ri) => (
                      <TableRow key={ri}>
                        <TableCell className="sticky right-0 z-[5] border-e border-border bg-background text-center text-xs text-muted-foreground">
                          {toPersianDigits(ri + 1)}
                        </TableCell>
                        {headers.map((h, i) => (
                          <TableCell key={`${h}-${i}`} className="max-w-[180px] truncate text-xs">
                            {(row[h] ?? "").trim() || "—"}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>

            {/* بنر خلاصهٔ نگاشت — شمارندهٔ زنده */}
            <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-3 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <Wand2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {toPersianDigits(mappedColumnsCount)} از {toPersianDigits(headers.length)} ستون نگاشت شده
                  </span>
                  {autoColumns.length > 0 && (
                    <Badge
                      className="text-[10px] gap-1 border border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                      title="این ستون‌ها با تطبیق دقیق هدر با دیکشنری مترادف‌ها تشخیص داده شدند (اطمینان بالا)"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      پیشنهاد خودکار × {toPersianDigits(autoColumns.length)}
                    </Badge>
                  )}
                  {similarColumns.length > 0 && (
                    <Badge
                      className="text-[10px] gap-1 border border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-900/40 dark:text-sky-200"
                      title="هدرهای ترکیبی (مثل «قیمت فروش (ریال)») با تطابق شامل تشخیص داده شدند — اطمینان متوسط"
                    >
                      <Info className="h-3 w-3" />
                      تشخیص نزدیک × {toPersianDigits(similarColumns.length)}
                    </Badge>
                  )}
                  {uncertainColumns.length > 0 && (
                    <Badge
                      className="text-[10px] gap-1 border border-amber-400 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
                      title={"دلایل حدس: " + Object.values(inferredFields).join("؛ ")}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      تشخیص نامطمئن × {toPersianDigits(uncertainColumns.length)}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-[11px]"
                    onClick={handleRedetect}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    تشخیص مجدد خودکار
                  </Button>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/70 transition-all"
                  style={{
                    width: `${headers.length > 0 ? Math.round((mappedColumnsCount / headers.length) * 100) : 0}%`,
                  }}
                />
              </div>
              {uncertainColumns.length > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {toPersianDigits(uncertainColumns.length)} ستون با «تشخیص خودکار نامطمئن» از روی الگوی
                  داده‌ها حدس زده شده — ستون‌های کهربایی جدول زیر را بررسی و در صورت نیاز اصلاح کنید.
                </p>
              )}
              {templateColumns.length > 0 && (
                <p className="text-[11px] text-primary/90 flex items-center gap-1.5">
                  <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
                  نگاشت این فایل از قالب ذخیره‌شدهٔ قبلی شما اعمال شد ({toPersianDigits(templateColumns.length)} ستون) —
                  ستون‌ها را بررسی کنید و در صورت نیاز اصلاح کنید؛ تغییرات با کلید «ذخیرهٔ نگاشت برای دفعات بعد» دوباره ذخیره می‌شود.
                </p>
              )}
              {duplicateFieldCount > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {toPersianDigits(duplicateFieldCount)} فیلد به بیش از یک ستون وصل شده — نگاشت تکراری!
                  برای هر فیلد فقط یک ستون انتخاب کنید (سرور آخرین مقدار غیرخالی را ملاک قرار می‌دهد).
                </p>
              )}
              {mappedColumnsCount === 0 && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  هیچ ستونی شناسایی نشد — از جدول زیر، هر ستون فایل را دستی به فیلد مقصد وصل کنید.
                </p>
              )}
              {missingRequired.length > 0 && (
                <p className="text-[11px] text-destructive flex items-center gap-1.5">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  {missingRequired.map((f) => f.label).join("، ")} اجباری است ولی ستونی برایش نگاشت
                  نشده — تا انتخاب ستون مربوطه، امکان ادامه نیست.
                </p>
              )}
            </div>

            {/* قالب‌های ذخیره‌شدهٔ نگاشت */}
            <div className="rounded-lg border border-primary/20 bg-primary/[0.03] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary/90">
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  قالب‌های نگاشت ذخیره‌شده
                </div>
                {savedTemplates.filter((t) => t.entity === entity).length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    هنوز قالبی برای «{ENTITY_META[entity].label}» ندارید — نگاشت را تنظیم و ذخیره کنید تا دفعات بعد یک‌کلیکی شود.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {savedTemplates.filter((t) => t.entity === entity).map((t) => (
                      <span
                        key={t.name}
                        className="group inline-flex items-center gap-1 rounded-full border border-primary/30 bg-background pl-1 pr-2.5 text-[11px] font-medium text-primary"
                      >
                        <button
                          type="button"
                          onClick={() => handleApplyTemplate(t)}
                          className="py-1 transition hover:underline"
                          title="اعمال این قالب"
                        >
                          {t.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(t.name)}
                          className="rounded-full p-0.5 text-muted-foreground/60 transition hover:bg-destructive/10 hover:text-destructive"
                          title="حذف قالب"
                          aria-label={`حذف قالب ${t.name}`}
                        >
                          <XCircle className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="ms-auto flex items-center gap-1.5">
                  <label
                    htmlFor="import-autosave-mapping"
                    className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-foreground/90"
                    title="نگاشت تأییدشدهٔ این فایل (به ازای همین ترتیب هدرها) ذخیره می‌شود و دفعهٔ بعد به‌صورت خودکار اعمال می‌شود"
                  >
                    <Checkbox
                      id="import-autosave-mapping"
                      checked={autoSaveMapping}
                      onCheckedChange={(v) => {
                        const checked = v === true;
                        setAutoSaveMapping(checked);
                        try {
                          localStorage.setItem(AUTO_SAVE_MAPPING_KEY, checked ? "1" : "0");
                        } catch {
                          /* localStorage در دسترس نیست — نادیده */
                        }
                      }}
                      aria-label="ذخیرهٔ نگاشت برای دفعات بعد"
                    />
                    ذخیرهٔ نگاشت برای دفعات بعد
                  </label>
                  <input
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="نام قالب جدید…"
                    className="h-8 w-36 rounded-lg border bg-background px-2.5 text-[11px] outline-none focus:ring-2 focus:ring-primary/30"
                    aria-label="نام قالب نگاشت جدید"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSaveTemplate}
                    className="h-8 gap-1 text-[11px]"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    ذخیرهٔ قالب فعلی
                  </Button>
                </div>
              </div>
            </div>

            {/* ---- جدول نگاشت ستون‌محور — خواستهٔ اصلی مالک ---- */}
            <div className="rounded-lg border bg-muted/30">
              <div className="flex items-center gap-1.5 border-b px-3 py-2 text-xs font-medium text-muted-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                هر ستون فایل چه فیلدی می‌شود؟ (سبز: پیشنهاد خودکار، کهربایی: نامطمئن/نگاشت‌نشده)
              </div>
              <ScrollArea className="max-h-[26rem]">
                <Table className="min-w-[640px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs w-[6%]">حرف</TableHead>
                      <TableHead className="text-xs w-[19%]">ستون فایل</TableHead>
                      <TableHead className="text-xs w-[30%]">نمونهٔ داده‌ها (۳ مقدار اول)</TableHead>
                      <TableHead className="text-xs w-[31%]">نگاشت به فیلد</TableHead>
                      <TableHead className="text-xs w-[14%]">وضعیت</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {headers.map((h, colIdx) => {
                      const samples = sampleValues(h, rows);
                      const mapped = columnMapping[h] ?? "";
                      const isAuto = autoColumns.includes(h);
                      const isSimilar = similarColumns.includes(h);
                      const isUncertain = uncertainColumns.includes(h);
                      const isTemplate = templateColumns.includes(h);
                      const dupField = duplicateColumnFields[h];
                      const dupFieldLabel = dupField ? fields.find((f) => f.key === dupField)?.label ?? dupField : "";
                      const isCustom = mapped.startsWith(CUSTOM_PREFIX);
                      const mappedField = mapped && !isCustom ? fields.find((f) => f.key === mapped) : null;
                      const suggestion = suggestionMap[h];
                      const drafting = h in customDrafts;
                      return (
                        <TableRow
                          key={`${h}-${colIdx}`}
                          className={cn(
                            isAuto && "bg-emerald-50/40 dark:bg-emerald-950/20",
                            isSimilar && "bg-sky-50/40 dark:bg-sky-950/20",
                            !mapped && "bg-amber-50/60 dark:bg-amber-950/20",
                            isUncertain && "bg-amber-50/60 dark:bg-amber-950/20",
                            dupField && "bg-amber-50/70 dark:bg-amber-950/30"
                          )}
                        >
                          <TableCell className="text-xs align-top">
                            <span
                              dir="ltr"
                              className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-muted-foreground/10 px-1 font-mono text-[10px] font-bold text-muted-foreground"
                              title={`ستون ${columnLetter(colIdx)} فایل`}
                            >
                              {columnLetter(colIdx)}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs font-medium align-top">
                            <span className="block max-w-[180px] truncate" title={h}>
                              {h || "(بی‌نام)"}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs align-top">
                            <div className="flex flex-wrap gap-1">
                              {samples.length === 0 ? (
                                <span className="text-muted-foreground">(همه خالی)</span>
                              ) : (
                                samples.map((s, i) => (
                                  <span
                                    key={i}
                                    className="inline-block max-w-[140px] truncate rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                                    title={s}
                                  >
                                    {s}
                                  </span>
                                ))
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="align-top">
                            <Select
                              value={mapped || MAP_IGNORE}
                              onValueChange={(v) => handleColumnMappingChange(h, v)}
                            >
                              <SelectTrigger
                                className={cn(
                                  "h-8 text-xs",
                                  mappedField?.required && "border-emerald-400/70",
                                  !mapped && "border-amber-400/70"
                                )}
                                aria-label={`نگاشت ستون ${h || columnLetter(colIdx)}`}
                              >
                                <SelectValue placeholder="نادیده گرفته می‌شود" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={MAP_IGNORE} className="text-xs text-muted-foreground">
                                  نادیده گرفتن این ستون
                                </SelectItem>
                                {fields.map((f) => (
                                  <SelectItem key={f.key} value={f.key} className="text-xs">
                                    <span className="flex items-center gap-1.5">
                                      {f.label}
                                      {f.required && <span className="text-destructive">*</span>}
                                      {f.hidden && (
                                        <span className="text-[9px] text-muted-foreground">
                                          (پیشرفته)
                                        </span>
                                      )}
                                      {suggestion === f.key && (
                                        <span className="rounded bg-emerald-100 px-1 text-[9px] font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                          پیشنهاد خودکار
                                        </span>
                                      )}
                                    </span>
                                  </SelectItem>
                                ))}
                                {/* گزینهٔ «فیلد سفارشی» — فقط کالاها */}
                                {entity === "products" && (
                                  <SelectItem value={MAP_CUSTOM} className="text-xs">
                                    <span className="flex items-center gap-1.5 text-primary/90">
                                      <Tag className="h-3 w-3" />
                                      فیلد سفارشی…
                                    </span>
                                  </SelectItem>
                                )}
                                {/* مقدار سفارشی فعلی این ستون (برای نمایش صحیح دراپ‌داون) */}
                                {isCustom && (
                                  <SelectItem value={mapped} className="text-xs">
                                    <span className="flex items-center gap-1.5 text-primary/90">
                                      <Tag className="h-3 w-3" />
                                      فیلد سفارشی: {mapped.slice(CUSTOM_PREFIX.length)}
                                    </span>
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                            {/* هشدار درون‌خطی نگاشت تکراری — این فیلد به چند ستون وصل است (Task 8-FIX) */}
                            {dupField && (
                              <p className="mt-1 flex items-start gap-1 text-[10px] leading-4 text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                                فیلد «{dupFieldLabel}» به {toPersianDigits(duplicateFieldColumns.get(dupField)?.length ?? 0)} ستون وصل شده — نگاشت تکراری؛ فقط یک ستون انتخاب کنید.
                              </p>
                            )}
                            {/* ورودی برچسب فیلد سفارشی */}
                            {drafting && (
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <Input
                                  autoFocus
                                  value={customDrafts[h] ?? ""}
                                  onChange={(e) =>
                                    setCustomDrafts((prev) => ({ ...prev, [h]: e.target.value }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitCustomField(h);
                                    if (e.key === "Escape") {
                                      setCustomDrafts((prev) => {
                                        if (!(h in prev)) return prev;
                                        const next = { ...prev };
                                        delete next[h];
                                        return next;
                                      });
                                    }
                                  }}
                                  onBlur={() => commitCustomField(h)}
                                  placeholder="برچسب فیلد (مثلاً: رنگ)"
                                  className="h-7 text-[11px]"
                                  aria-label={`برچسب فیلد سفارشی برای ستون ${h}`}
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-[10px]"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => commitCustomField(h)}
                                >
                                  ثبت
                                </Button>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="align-top">
                            <div className="flex flex-wrap gap-1">
                              {isAuto && mapped && (
                                <Badge
                                  className="text-[9px] gap-0.5 border border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                                  title="هدر این ستون دقیقاً با دیکشنری مترادف‌ها (فارسی/انگلیسی) مطابق بود — اطمینان بالا"
                                >
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  پیشنهاد خودکار
                                </Badge>
                              )}
                              {isSimilar && mapped && (
                                <Badge
                                  className="text-[9px] gap-0.5 border border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-900/40 dark:text-sky-200"
                                  title="هدر ترکیبی با تطابق شامل تشخیص داده شد (مثل «قیمت فروش (ریال)») — اطمینان متوسط"
                                >
                                  <Info className="h-2.5 w-2.5" />
                                  تشخیص نزدیک
                                </Badge>
                              )}
                              {isUncertain && mapped && (
                                <Badge
                                  className="text-[9px] gap-0.5 border border-amber-400 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
                                  title={
                                    "تشخیص خودکار نامطمئن — بررسی کنید" +
                                    (inferredFields[mapped]
                                      ? ` (حدس از روی: ${inferredFields[mapped]})`
                                      : "")
                                  }
                                >
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  تشخیص نامطمئن — بررسی کنید
                                </Badge>
                              )}
                              {isCustom && (
                                <Badge
                                  className="text-[9px] gap-0.5 border border-primary/30 bg-primary/10 text-primary"
                                  title="مقدار این ستون به‌صورت «برچسب: مقدار» به انتهای توضیحات کالا افزوده می‌شود"
                                >
                                  <Tag className="h-2.5 w-2.5" />
                                  سفارشی: {mapped.slice(CUSTOM_PREFIX.length)}
                                </Badge>
                              )}
                              {isTemplate && mapped && !isAuto && !isSimilar && !isUncertain && (
                                <Badge
                                  className="text-[9px] gap-0.5 border border-primary/40 bg-primary/10 text-primary hover:bg-primary/10"
                                  title="این نگاشت از قالب ذخیره‌شدهٔ شما (امضای همین هدرها) آمده است"
                                >
                                  <BookmarkPlus className="h-2.5 w-2.5" />
                                  قالب ذخیره‌شده
                                </Badge>
                              )}
                              {mapped && !isAuto && !isSimilar && !isUncertain && !isCustom && !isTemplate && (
                                <Badge variant="secondary" className="text-[9px] gap-0.5">
                                  <SlidersHorizontal className="h-2.5 w-2.5" />
                                  دستی
                                </Badge>
                              )}
                              {mapped && mappedField?.required && (
                                <Badge variant="outline" className="text-[9px] text-emerald-700 dark:text-emerald-300">
                                  اجباری
                                </Badge>
                              )}
                              {!mapped && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] border-amber-400/70 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                                >
                                  نگاشت نشده
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>

            {/* ---- خلاصهٔ اعتبارسنجی زنده: N سالم / M خطادار + ۲۰ نمونهٔ اول ---- */}
            {rows.length > 0 && (
              <div
                className={cn(
                  "rounded-lg border p-3 space-y-1.5",
                  validation.errors.length > 0
                    ? "border-destructive/30 bg-destructive/5"
                    : "border-emerald-300/60 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20"
                )}
              >
                <p
                  className={cn(
                    "text-xs font-medium",
                    validation.errors.length > 0 ? "text-destructive" : "text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  خلاصهٔ اعتبارسنجی ({toPersianDigits(rows.length)} ردیف):
                  {" "}{toPersianDigits(rows.length - errorRowsByIndex.size)} سالم،
                  {" "}{toPersianDigits(errorRowsByIndex.size)} دارای خطا
                  {validation.warnings.length > 0 &&
                    `، ${toPersianDigits(validation.warnings.length)} هشدار غیرمسدودکننده`}
                  {" "}— با هر تغییر نگاشت، بدون بارگذاری مجدد فایل دوباره بررسی می‌شود
                </p>
                {validation.errors.length > 0 ? (
                  <>
                    <p className="text-[11px] text-muted-foreground">
                      ردیف‌های خطادار هم ارسال می‌شوند و خطایشان در گزارش پایانی می‌آید — برای اصلاح، نگاشت
                      ستون مربوطه را در جدول بالا تغییر دهید.
                    </p>
                    <ScrollArea className="max-h-28">
                      {validation.errors.slice(0, 20).map((e, i) => (
                        <p key={i} className="text-[11px] text-destructive/80">
                          ردیف {toPersianDigits(e.row)}: {e.message}
                        </p>
                      ))}
                      {validation.errors.length > 20 && (
                        <p className="text-[11px] text-muted-foreground">
                          و {toPersianDigits(validation.errors.length - 20)} خطای دیگر — پس از اجرا،
                          فهرست کامل در گزارش و فایل CSV خطاها موجود است.
                        </p>
                      )}
                    </ScrollArea>
                  </>
                ) : (
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    هیچ خطایی در نگاشت فعلی نیست — همهٔ ردیف‌ها آمادهٔ درون‌ریزی هستند.
                  </p>
                )}
                {validation.warnings.length > 0 && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    {toPersianDigits(validation.warnings.length)} هشدار غیرمسدودکننده. نمونه: {validation.warnings[0].message}
                  </p>
                )}
              </div>
            )}

            {/* ---- پیش‌نمایش اعتبارسنجی: ۵ ردیف به‌روی نگاشت ---- */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-primary" />
                پیش‌نمایش ۵ ردیف اول بعد از نگاشت (ارقام فارسی نرمال و پول تبدیل می‌شود)
              </p>
              {previewFields.length === 0 ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  هنوز ستونی نگاشت نشده — از جدول بالا ستون هر فیلد را انتخاب کنید.
                </p>
              ) : (
                <ScrollArea className="max-h-56">
                  <Table className="min-w-max">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10 text-center text-xs">#</TableHead>
                        <TableHead className="w-8 text-center text-xs" title="خطاهای ردیف">
                          هشدار
                        </TableHead>
                        {previewFields.map((f) => (
                          <TableHead key={f.key} className="text-xs max-w-[140px]">
                            {f.label}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewRows.map((row, ri) => {
                        const rowErrors = errorRowsByIndex.get(ri + 1) ?? [];
                        const rowWarns = warnRowsByIndex.get(ri + 1) ?? [];
                        return (
                          <TableRow key={ri}>
                            <TableCell className="text-center text-xs text-muted-foreground">
                              {toPersianDigits(ri + 1)}
                            </TableCell>
                            <TableCell className="text-center">
                              {rowErrors.length > 0 ? (
                                <XCircle
                                  className="h-3.5 w-3.5 text-destructive mx-auto"
                                  aria-label={rowErrors.map((e) => e.message).join(" ، ")}
                                />
                              ) : rowWarns.length > 0 ? (
                                <AlertTriangle
                                  className="h-3.5 w-3.5 text-amber-500 mx-auto"
                                  aria-label={rowWarns.map((w) => w.message).join(" ، ")}
                                />
                              ) : (
                                <CheckCircle2
                                  className="h-3.5 w-3.5 text-emerald-600 mx-auto"
                                  aria-label="سالم"
                                />
                              )}
                            </TableCell>
                            {previewFields.map((f) => (
                              <TableCell key={f.key} className="text-xs max-w-[140px] truncate">
                                {previewFieldValue(row, f.key, f2h, entity, currencyUnit) || "—"}
                              </TableCell>
                            ))}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </div>

            {/* ---- ناوبری ---- */}
            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(1)} className="gap-1.5">
                <ArrowRight className="h-4 w-4" />
                بازگشت به فایل
              </Button>
              <div className="flex flex-col items-end gap-1">
                <Button
                  onClick={() => setStep(3)}
                  disabled={rows.length === 0 || missingRequired.length > 0}
                  className="gap-1.5"
                >
                  مرحلهٔ بعد: گزینه‌های درون‌ریزی
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                {missingRequired.length > 0 && (
                  <p className="text-[11px] text-destructive">
                    {missingRequired.map((f) => f.label).join("، ")} اجباری است — ابتدا ستون آن را در
                    جدول نگاشت انتخاب کنید.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ============ مرحله ۳: گزینه‌ها ============ */}
      {step === 3 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Settings2 className="h-4 w-4 text-primary" />
                گزینه‌های درون‌ریزی {ENTITY_META[entity].label}
              </div>
              <Badge variant="outline" className="text-[10px] gap-1 max-w-[220px] truncate">
                <EntityIcon className="h-3 w-3" />
                {fileName || "بدون نام"} — {toPersianDigits(rows.length)} ردیف ×{" "}
                {toPersianDigits(mappedColumnsCount)} ستون نگاشت‌شده
              </Badge>
            </div>

            {/* ردیف اول = سرستون */}
            <div
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border p-3",
                headerTouched ? "border-primary/40 bg-primary/[0.04]" : "bg-muted/30"
              )}
            >
              <div className="space-y-1">
                <label
                  htmlFor="import-first-row-header"
                  className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer"
                >
                  <Table2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ردیف اول = سرستون
                </label>
                <p className="text-[10.5px] leading-4 text-muted-foreground">
                  {headerTouched
                    ? "این تنظیم را شما دستی تغییر داده‌اید."
                    : firstRowIsHeader
                      ? "تشخیص خودکار: ردیف اول فایل شما سرستون است (هدرها)."
                      : "تشخیص خودکار: ردیف اول فایل شما داده است — هدرهای عمومی ساخته شد."}
                  {" — با تغییر این کلید، هدرها و نگاشت ستون‌ها از نو ساخته می‌شوند."}
                  {jsonTableRef.current ? " (برای JSON معنا ندارد)" : ""}
                </p>
              </div>
              <Checkbox
                id="import-first-row-header"
                checked={firstRowIsHeader}
                onCheckedChange={handleToggleHeaderRow}
                disabled={parsing || Boolean(jsonTableRef.current)}
                aria-label="ردیف اول فایل سرستون است"
              />
            </div>

            {/* برخورد با تکراری‌ها */}
            {(entity === "products" || entity === "equipment") && (
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <RefreshCw className="h-3.5 w-3.5 text-primary" />
                  {entity === "products"
                    ? "برخورد با کد کالای تکراری (SKU)"
                    : "برخورد با کد/سریال تجهیز تکراری"}
                </div>
                <RadioGroup
                  value={duplicateStrategy}
                  onValueChange={(v) => setDuplicateStrategy(v === "update" ? "update" : "skip")}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <label
                    className={cn(
                      "flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer transition-colors",
                      duplicateStrategy === "skip"
                        ? "border-primary/50 bg-primary/5"
                        : "border-border hover:border-primary/30"
                    )}
                  >
                    <RadioGroupItem value="skip" className="mt-0.5" />
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium">رد کردن تکراری‌ها</span>
                      <span className="block text-[10px] text-muted-foreground">
                        ردیف‌های تکراری با گزارش دلیل رد می‌شوند
                      </span>
                    </span>
                  </label>
                  <label
                    className={cn(
                      "flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer transition-colors",
                      duplicateStrategy === "update"
                        ? "border-primary/50 bg-primary/5"
                        : "border-border hover:border-primary/30"
                    )}
                  >
                    <RadioGroupItem value="update" className="mt-0.5" />
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium">
                        به‌روزرسانی موجودیت تکراری با کد کالا
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        فیلدهای موجود با مقادیر فایل به‌روزرسانی می‌شوند
                      </span>
                    </span>
                  </label>
                </RadioGroup>
                {/* ستون کلید یکتا — تشخیص «تکراری/قابل به‌روزرسانی» با کدام ستون انجام شود (Task 3-a) */}
                {entity === "products" && (
                  <div className="mt-1 space-y-1.5 border-t pt-2.5">
                    <label
                      htmlFor="import-match-key"
                      className="flex items-center gap-1.5 text-xs font-medium text-foreground"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      ستون کلید یکتا برای تشخیص تکراری/به‌روزرسانی
                    </label>
                    <Select
                      value={matchKey}
                      onValueChange={(v) => {
                        const next = v as ProductMatchKey;
                        if (next === "barcode" && !barcodeMapped) return;
                        setMatchKey(next);
                      }}
                    >
                      <SelectTrigger id="import-match-key" className="h-8 w-full sm:w-72 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sku" className="text-xs">
                          کد کالا (SKU) — پیش‌فرض
                        </SelectItem>
                        <SelectItem value="name" className="text-xs">
                          نام کالا
                        </SelectItem>
                        <SelectItem value="barcode" className="text-xs" disabled={!barcodeMapped}>
                          بارکد{!barcodeMapped ? " (ستون بارکد نگاشت نشده است)" : ""}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-[10.5px] leading-4 text-muted-foreground">
                      ردیف‌های فایل با مقدار این ستون در کالاهای موجود مقایسه می‌شوند؛ تکراری‌ها طبق
                      استراتژی بالا رد یا به‌روزرسانی می‌شوند. اگر ستونِ کلید در ردیفی خالی باشد،
                      مقایسه با ستون بعدیِ موجود (کد کالا ← نام) انجام می‌شود.
                      {matchKey === "barcode" &&
                        " هشدار: ردیف‌های بدون بارکد همیشه «جدید» در نظر گرفته می‌شوند مگر نامشان تکراری باشد."}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* واحد پول */}
            {(entity === "products" || entity === "equipment") && (
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5 text-primary" />
                  واحد پول مبالغ فایل (قیمت‌ها و اجاره‌ها)
                </div>
                <RadioGroup
                  value={currencyUnit}
                  onValueChange={(v) => setCurrencyUnit(v === "rial" ? "rial" : "toman")}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <label
                    className={cn(
                      "flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer transition-colors",
                      currencyUnit === "toman"
                        ? "border-primary/50 bg-primary/5"
                        : "border-border hover:border-primary/30"
                    )}
                  >
                    <RadioGroupItem value="toman" className="mt-0.5" />
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium">تومان (×۱۰ ← ریال)</span>
                      <span className="block text-[10px] text-muted-foreground">
                        مبالغ فایل تومان هستند و ×۱۰ به ریال ذخیره می‌شوند
                      </span>
                    </span>
                  </label>
                  <label
                    className={cn(
                      "flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer transition-colors",
                      currencyUnit === "rial"
                        ? "border-primary/50 bg-primary/5"
                        : "border-border hover:border-primary/30"
                    )}
                  >
                    <RadioGroupItem value="rial" className="mt-0.5" />
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium">ریال (بدون تبدیل)</span>
                      <span className="block text-[10px] text-muted-foreground">
                        مبالغ فایل از قبل ریالی هستند
                      </span>
                    </span>
                  </label>
                </RadioGroup>
                {entity === "equipment" && (
                  <p className="text-[10px] text-muted-foreground">
                    توجه: ستون «تعداد» هر ردیف فایل را به همان تعداد تجهیز همسان تبدیل می‌کند (کد
                    EQ-###-2، EQ-###-3 و…) — برای ثبت انبوه اقلام یکسان مثل صندلی.
                  </p>
                )}
              </div>
            )}

            {/* Dry-Run */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-300/60 bg-amber-50/50 p-3 dark:border-amber-800/60 dark:bg-amber-950/20">
              <div className="space-y-1">
                <label
                  htmlFor="import-dry-run"
                  className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  فقط اعتبارسنجی (ذخیره نکن)
                </label>
                <p className="text-[10.5px] leading-4 text-muted-foreground">
                  {entity === "products"
                    ? "کل فرایند در سرور اجرا می‌شود ولی هیچ رکوردی ذخیره نمی‌شود — گزارش نشان می‌دهد "
                    : "ردیف‌ها اعتبارسنجی می‌شوند ولی هیچ چیزی ارسال/ذخیره نمی‌شود — "}
                  چند ردیف ایجاد می‌شد، به‌روزرسانی می‌شد، تکراری بود یا خطا داشت. برای آزمایش ایمن
                  نگاشت‌ها مناسب است.
                </p>
              </div>
              <Checkbox
                id="import-dry-run"
                checked={dryRun}
                onCheckedChange={(v) => setDryRun(v === true)}
                aria-label="فقط اعتبارسنجی بدون ذخیره"
              />
            </div>

            {/* ناوبری */}
            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(2)} className="gap-1.5">
                <ArrowRight className="h-4 w-4" />
                بازگشت به نگاشت ستون‌ها
              </Button>
              <Button
                onClick={() => void handleStartImport()}
                disabled={rows.length === 0 || missingRequired.length > 0}
                className="gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4" />
                {dryRun ? "شروع اعتبارسنجی" : "شروع درون‌ریزی"} {toPersianDigits(rows.length)} ردیف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ============ مرحله ۴: اجرا و گزارش ============ */}
      {step === 4 && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            {/* ---- در حال اجرا ---- */}
            {importing && (
              <>
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  {dryRun
                    ? `اعتبارسنجی ${ENTITY_META[entity].label} از «${fileName.slice(0, 30)}»…`
                    : `در حال درون‌ریزی ${ENTITY_META[entity].label} از «${fileName.slice(0, 30)}»…`}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{progressLabel}</span>
                    <span className="font-medium">
                      {toPersianDigits(doneRows)} از {toPersianDigits(totalRows)} ردیف —{" "}
                      {toPersianDigits(progress)}٪
                    </span>
                  </div>
                  <Progress value={progress} className="h-2.5" />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30 p-3 text-center">
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                      {dryRun ? "قابل ایجاد" : "ایجادشده"}
                    </p>
                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                      {toPersianDigits(liveCreated)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-sky-200 bg-sky-50/60 dark:border-sky-900/60 dark:bg-sky-950/30 p-3 text-center">
                    <p className="text-[10px] text-sky-700 dark:text-sky-300">
                      {dryRun ? "قابل به‌روزرسانی" : "به‌روزرسانی"}
                    </p>
                    <p className="text-lg font-bold text-sky-700 dark:text-sky-300">
                      {toPersianDigits(liveUpdated)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30 p-3 text-center">
                    <p className="text-[10px] text-amber-700 dark:text-amber-300">ردشده</p>
                    <p className="text-lg font-bold text-amber-700 dark:text-amber-300">
                      {toPersianDigits(liveSkipped)}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  این پنجره را نبندید — اگر اتصال قطع شود، چانک‌ها به‌صورت خودکار تلاش مجدد می‌شوند و
                  ردیف‌های نرسیده در گزارش قابل ارسال دوباره هستند.
                </p>
              </>
            )}

            {/* ---- گزارش نهایی ---- */}
            {!importing && summary && (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  {summary.dryRun ? (
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  ) : summary.created + summary.updated === 0 ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : summary.failed > 0 ? (
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  )}
                  <span className="text-sm font-bold">
                    {summary.dryRun
                      ? `نتیجهٔ اعتبارسنجی ${ENTITY_META[summary.entity]?.label ?? ""}`
                      : `نتیجهٔ درون‌ریزی ${ENTITY_META[summary.entity]?.label ?? ""}`}
                  </span>
                  {summary.dryRun && (
                    <Badge className="text-[10px] gap-1 border border-amber-400 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200">
                      <AlertTriangle className="h-3 w-3" />
                      حالت آزمایشی — هیچ داده‌ای ذخیره نشد
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-[10px] mr-auto max-w-[160px] truncate">
                    {summary.fileName || "بدون نام"}
                  </Badge>
                </div>

                {summary.dryRun && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 rounded-lg border border-amber-300/50 bg-amber-50/60 p-2.5 dark:border-amber-800/50 dark:bg-amber-950/20">
                    این اجرا فقط اعتبارسنجی بود. اعداد زیر نشان می‌دهند «اگر ذخیره می‌کردید» چه
                    اتفاقی می‌افتاد — برای درون‌ریزی واقعی، به مرحلهٔ گزینه‌ها برگردید و گزینهٔ «فقط
                    اعتبارسنجی» را خاموش کنید.
                  </p>
                )}

                {/* آمار */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {[
                    {
                      label: summary.dryRun ? "قابل ذخیره (ایجاد + به‌روزرسانی)" : "موفق (ایجاد + به‌روزرسانی)",
                      value: summary.created + summary.updated,
                      cls: "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40",
                      txt: "text-emerald-700 dark:text-emerald-300",
                    },
                    { label: summary.dryRun ? "ایجاد می‌شد" : "ایجادشده", value: summary.created, cls: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30", txt: "text-emerald-700 dark:text-emerald-300" },
                    { label: summary.dryRun ? "به‌روزرسانی می‌شد" : "به‌روزرسانی", value: summary.updated, cls: "border-sky-200 bg-sky-50/60 dark:border-sky-900/60 dark:bg-sky-950/30", txt: "text-sky-700 dark:text-sky-300" },
                    { label: summary.dryRun ? "تکراری (رد می‌شد)" : "ردشده (تکراری)", value: summary.skipped, cls: "border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30", txt: "text-amber-700 dark:text-amber-300" },
                    {
                      label: "ناموفق",
                      value: summary.failed,
                      cls:
                        summary.failed > 0
                          ? "border-destructive/30 bg-destructive/5"
                          : "border-border bg-muted/40",
                      txt: summary.failed > 0 ? "text-destructive" : "text-foreground",
                    },
                    { label: "ردیف‌های فایل", value: summary.totalRows, cls: "border-border bg-muted/40", txt: "text-foreground" },
                  ].map((s, i) => (
                    <div key={i} className={cn("rounded-xl border p-3 text-center", s.cls)}>
                      <p className="text-[10px] text-muted-foreground">{s.label}</p>
                      <p className={cn("text-lg font-bold mt-0.5", s.txt)}>
                        {toPersianDigits(s.value)}
                      </p>
                    </div>
                  ))}
                </div>

                {summary.entity === "equipment" && summary.equipmentCreated != null && !summary.dryRun && (
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5 shrink-0" />
                    {toPersianDigits(summary.equipmentCreated)} رکورد تجهیز واقعی ساخته شد (ستون «تعداد»
                    ردیف‌ها را تکثیر می‌کند — هر ردیف ≥۱ تجهیز).
                  </p>
                )}

                {/* راستی‌آزمایی حسابداری */}
                {summary.rowsSent > 0 && (() => {
                  const accounted =
                    summary.created + summary.updated + summary.skipped + summary.failed;
                  const ok = accounted === summary.rowsSent;
                  return (
                    <div
                      className={cn(
                        "rounded-lg border p-2.5 text-[11px] flex items-center gap-2",
                        ok
                          ? "border-emerald-300/60 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300"
                          : "border-destructive/40 bg-destructive/5 text-destructive"
                      )}
                    >
                      {ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        ایجاد {toPersianDigits(summary.created)} + به‌روزرسانی{" "}
                        {toPersianDigits(summary.updated)} + ردشده {toPersianDigits(summary.skipped)} +
                        خطا {toPersianDigits(summary.failed)} = {toPersianDigits(accounted)} از{" "}
                        {toPersianDigits(summary.rowsSent)} ردیف ارسال‌شده
                        {ok ? " — هیچ ردیفی گم نشده" : " — مغایرت! گزارش خطاها را بررسی کنید"}
                      </span>
                    </div>
                  );
                })()}

                {/* نوار موفقیت */}
                {summary.rowsSent > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>نرخ موفقیت (ایجاد + به‌روزرسانی)</span>
                      <span className="font-medium">
                        {toPersianDigits(
                          Math.round(
                            ((summary.created + summary.updated) / summary.rowsSent) * 100
                          )
                        )}
                        ٪
                      </span>
                    </div>
                    <Progress
                      value={((summary.created + summary.updated) / summary.rowsSent) * 100}
                      className="h-2"
                    />
                  </div>
                )}

                {/* لیست خطاها/ردشده‌ها — اسکرول، حداکثر ۹۶rem */}
                {(summary.errors.length > 0 || summary.skippedDetails.length > 0) && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 space-y-2">
                    <button
                      type="button"
                      className="w-full flex items-center justify-between text-xs font-medium text-destructive"
                      onClick={() => setErrorsExpanded((v) => !v)}
                    >
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        ردیف‌های ناموفق ({toPersianDigits(summary.failed)} خطا،{" "}
                        {toPersianDigits(summary.skipped)} ردشده)
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform",
                          errorsExpanded && "rotate-180"
                        )}
                      />
                    </button>
                    {errorsExpanded && (
                      <ScrollArea className="max-h-96">
                        {summary.errors.map((e, i) => (
                          <p key={`e-${i}`} className="text-[11px] text-destructive/80">
                            ردیف {toPersianDigits(e.row)} (خطا): {e.message}
                          </p>
                        ))}
                        {summary.skippedDetails.map((e, i) => (
                          <p key={`s-${i}`} className="text-[11px] text-amber-700 dark:text-amber-400">
                            ردیف {toPersianDigits(e.row)} (ردشده): {e.message}
                          </p>
                        ))}
                        {summary.errors.length + summary.skippedDetails.length > 200 && (
                          <p className="text-[11px] text-muted-foreground">
                            و {toPersianDigits(summary.errors.length + summary.skippedDetails.length - 200)}{" "}
                            مورد دیگر — برای مشاهدهٔ کامل، گزارش CSV را دانلود کنید.
                          </p>
                        )}
                      </ScrollArea>
                    )}
                  </div>
                )}

                {/* اکشن‌های گزارش */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-wrap">
                  {failedCount > 0 && !summary.dryRun && (
                    <Button
                      onClick={() => void handleRetryFailed()}
                      disabled={retrying || importing}
                      className="gap-1.5 flex-1"
                    >
                      {retrying ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RotateCcw className="h-4 w-4" />
                      )}
                      درون‌ریزی مجدد {toPersianDigits(failedCount)} ردیف ناموفق
                    </Button>
                  )}
                  {(summary.errors.length > 0 || summary.skippedDetails.length > 0) && (
                    <Button
                      variant="outline"
                      onClick={() => handleDownloadErrorReport(summary)}
                      className="gap-1.5 flex-1"
                    >
                      <Download className="h-4 w-4" />
                      دانلود گزارش خطاها (CSV)
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => void handleDownloadSampleTemplate("xlsx")}
                    className="gap-1.5 flex-1"
                  >
                    <Download className="h-4 w-4" />
                    دانلود قالب نمونه (اکسل)
                  </Button>
                  <Button variant="secondary" onClick={handleReset} className="gap-1.5 flex-1">
                    <Upload className="h-4 w-4" />
                    درون‌ریزی فایل جدید
                  </Button>
                </div>
              </>
            )}

            {/* حالت خطای غیرمنتظره (بدون خلاصه) */}
            {!importing && !summary && (
              <div className="text-center space-y-3 py-6">
                <p className="text-sm text-muted-foreground">اجرایی در جریان نیست.</p>
                <Button variant="outline" onClick={() => setStep(3)} className="gap-1.5">
                  <ArrowRight className="h-4 w-4" />
                  بازگشت به گزینه‌ها
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ============================================================
 * ImportWizardDialog — ویزارد درون‌ریزی داخل دیالوگ
 * ============================================================
 * برای ماژول‌هایی که ویزارد را به‌صورت پاپ‌آپ باز می‌کنند (انبار → کالاها).
 * با بسته‌شدن دیالوگ، ویزارد unmount می‌شود تا state آن ریست شود؛
 * موجودیت پیش‌فرض قابل قفل است تا کاربر ناخواسته به موجودیت دیگری
 * نرود (مثلاً از ماژول انبار همیشه «کالاها» درون‌ریزی می‌شود).
 * ============================================================ */
export interface ImportWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** موجودیت درون‌ریزی — پیش‌فرض کالاها */
  entity?: ImportEntity;
  /** قفل موجودیت (پیش‌فرض true در دیالوگ — ماژول مبدأ تعیین‌کننده است) */
  lockEntity?: boolean;
  /** پس از پایان موفق هر اجرا (لیست ماژول مبدأ را رفرش کند) */
  onImportFinished?: () => void;
  /** عنوان دیالوگ */
  title?: string;
  /** توضیح زیر عنوان */
  description?: string;
}

export function ImportWizardDialog({
  open,
  onOpenChange,
  entity = "products",
  lockEntity = true,
  onImportFinished,
  title,
  description,
}: ImportWizardDialogProps) {
  const meta = ENTITY_META[entity];
  const HeaderIcon = meta.icon;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className="flex h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-5xl flex-col overflow-hidden p-0 sm:w-[calc(100vw-3rem)]"
      >
        <DialogHeader className="shrink-0 border-b px-4 py-3 sm:px-6">
          <DialogTitle className="flex items-center gap-2 pr-10 text-sm sm:text-base">
            <HeaderIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">
              {title ?? `درون‌ریزی هوشمند ${meta.label}`}
            </span>
            <Badge variant="outline" className="mr-auto hidden gap-1 whitespace-nowrap text-[10px] font-normal sm:inline-flex">
              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              نگاشت دستی ستون‌ها + همهٔ فرمت‌های اکسل
            </Badge>
          </DialogTitle>
          <DialogDescription className="text-[11px] leading-5 sm:text-xs">
            {description ??
              "فایل اکسل/CSV را بارگذاری کنید، ستون‌ها را بررسی و در صورت نیاز دستی نگاشت کنید و سپس درون‌ریزی را اجرا کنید — ستون‌هایی که خودکار درست تشخیص داده نمی‌شوند را می‌توانید خودتان تعیین کنید."}
          </DialogDescription>
        </DialogHeader>
        <div className="nice-scroll flex-1 overflow-y-auto px-3 py-3 sm:px-5">
          {open ? (
            <ImportWizard
              defaultEntity={entity}
              lockEntity={lockEntity}
              onImportFinished={onImportFinished}
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
