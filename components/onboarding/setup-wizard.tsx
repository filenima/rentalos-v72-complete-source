"use client";

// ============ ویزارد راه‌اندازی ۶ گامی (Task 4) ============
//
// سفر وظیفه‌محور (task-based checklist journey) برای کاربر تازه‌ثبت‌نام‌کرده:
//
//   ۱) خوش‌آمدید + نوع کسب‌وکار (کارت‌های آیکون‌دار — شخصی‌سازی)
//   ۲) اطلاعات شرکت (نام، شهر، ایمیل کاری — تنها گام غیرقابل‌ردکردن)
//   ۳) اولین تجهیزات (افزودن سریع ردیفی + درون‌ریزی اکسل + رد کردن روانی)
//   ۴) قواعد اجاره (ودیعه، جریمهٔ تأخیر، مدت قرارداد — با پیش‌فرض‌های انتخاب‌شده)
//   ۵) دعوت همکاران (اختیاری — اثبات اجتماعی)
//   ۶) جشن پایان (چک‌مارک انیمیشنی + کانفتی CSS + آمار دستاورد + ۳ اقدام اول)
//
// روان‌شناسی محصول:
//   - Default Bias: قواعد اجاره با پیش‌فرض‌های معقول از قبل انتخاب شده‌اند
//   - Endowed Progress / Goal Gradient: نوار پیشرفت RTL + نقاط گام با تیک فیروزه‌ای
//   - Social Proof: میکروکپی آماری در گام تجهیزات و دعوت همکاران
//   - Loss Aversion / FOMO: «کاربرانی که همین حالا اضافه می‌کنند ۳ برابر سریع‌تر…»
//   - Sunk-cost Celebration: جشن پایان با آمار دستاورد («۶ گام کامل شد»)
//
// قرارداد بیرونی (app-shell):
//   SetupWizard      — <SetupWizard open onClose token userName onNavigate />
//   SetupWizardPill  — دکمهٔ هدر «راه‌اندازی — X٪» (قابل ازسرگیری)
//   isSetupWizardDone — آیا کاربر ویزارد را تکمیل/رد کرده؟
//   ONBOARDING_PROGRESS_CHANGED_EVENT — رویداد تازه‌سازی Pill
//
// پشتوانهٔ ذخیره‌سازی (همان قبل + توسعه):
//   - GET  /api/onboarding/progress  ← پیشرفت واقعی (تجهیز/طرف‌حساب/رزرو)
//   - PATCH /api/user/profile        ← ذخیرهٔ نام شرکت (گام سروری سبز می‌شود)
//   - POST /api/rental/equipment     ← ثبت ردیف‌های «اولین تجهیزات» (ناوگان واقعی)
//   - localStorage: DONE/SEEN (قبل) + پیش‌نویسِ قابل‌ازسرگیری (STATE) +
//     فلش «۱۰۰٪» برای Pill در لحظهٔ پایان

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Users,
  LayoutDashboard,
  Upload,
  ClipboardList,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Download,
  RefreshCw,
  Building2,
  Info,
  Loader2,
  Rocket,
  Bot,
  Boxes,
  Check,
  Circle,
  ListChecks,
  UserPlus,
  X,
  CalendarCheck2,
  Camera,
  AudioLines,
  HardHat,
  Stethoscope,
  PartyPopper,
  Shapes,
  Plus,
  Trash2,
  MapPin,
  Mail,
  TrendingUp,
  Trophy,
  History,
  CalendarClock,
  ShieldCheck,
  AlarmClock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toEnglishDigits, toJalali, formatNumber } from "@/lib/persian";
import { markJoyrideTourDone } from "@/components/onboarding-joyride";

/* ============ تایپ‌ها (قرارداد API — بدون تغییر) ============ */

export interface OnboardingStepState {
  id: string;
  label: string;
  done: boolean;
}

export interface OnboardingProgressData {
  tenantName: string;
  userName: string;
  companyName: string | null;
  productsCount: number;
  partiesCount: number;
  invoicesCount: number;
  // RENTAL OS: شمارش تجهیزات و رزروهای اجاره
  equipmentCount?: number;
  reservationsCount?: number;
  hasWarehouse: boolean;
  hasCompanyInfo: boolean;
  isTrial: boolean;
  trialEndsAt: string | null;
  steps: OnboardingStepState[];
}

interface ProgressResponse {
  success?: boolean;
  error?: string;
  data?: OnboardingProgressData;
  completionPercent?: number;
}

/* ============ کلیدهای localStorage ============ */

/** کاربر ویزارد را تکمیل یا رد کرده — دکمهٔ شناور مخفی می‌شود */
const DONE_KEY = "hoshhesab_setup_wizard_done";
/** کاربر ویزارد را حداقل یک بار دیده — در باز شدن بعدی از همان‌جا ادامه می‌دهد */
const SEEN_KEY = "hoshhesab_setup_wizard_seen";
/** پیش‌نویس قابل‌ازسرگیری فرم‌های ویزارد (نوع کسب‌وکار، شرکت، تجهیزات، قواعد، دعوت‌ها) */
const STATE_KEY = "hoshhesab_setup_wizard_state_v1";
/** فلش «۱۰۰٪» — Pill هدر لحظه‌ای ۱۰۰٪ نشان می‌دهد و بعد مخفی می‌شود */
const FLASH_KEY = "hoshhesab_setup_wizard_flash";

/** رویداد تغییر پیشرفت — دکمهٔ شناور هدر خودش را تازه می‌کند */
export const ONBOARDING_PROGRESS_CHANGED_EVENT = "hoshhesab:onboarding-progress-changed";

export function isSetupWizardDone(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DONE_KEY) === "1";
  } catch {
    return false;
  }
}

function hasSeenWizard(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markWizardSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* ignore */
  }
}

/**
 * تکمیل/رد ویزارد:
 * ۱) فلگ مخصوص ویزارد → دکمهٔ شناور مخفی می‌شود
 * ۲) فلگ تور joyride → اجرای خودکار مجدد متوقف می‌شود
 * ۳) رویداد تغییر پیشرفت → Pill تازه می‌شود
 */
function markWizardDone() {
  try {
    window.localStorage.setItem(DONE_KEY, "1");
  } catch {
    /* ignore */
  }
  markJoyrideTourDone();
  try {
    window.dispatchEvent(new CustomEvent(ONBOARDING_PROGRESS_CHANGED_EVENT));
  } catch {
    /* ignore */
  }
}

/** ست‌کردن فلش جشن پایان — Pill بعد از آن ۱۰۰٪ نشان می‌دهد */
function setCompletionFlash() {
  try {
    window.localStorage.setItem(FLASH_KEY, "1");
  } catch {
    /* ignore */
  }
}

/** مصرف یک‌بارهٔ فلش جشن (خواندن + حذف) */
function consumeCompletionFlash(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(FLASH_KEY) === "1") {
      window.localStorage.removeItem(FLASH_KEY);
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

/* ============ ساختار ۶ گام ============ */

type Screen = 0 | 1 | 2 | 3 | 4 | 5;

const SCREEN_TITLES: string[] = [
  "خوش‌آمدید",
  "اطلاعات شرکت",
  "اولین تجهیزات",
  "قواعد اجاره",
  "دعوت همکاران",
  "جشن پایان",
];

/** نقاط گام بالای ویزارد — completed=تیک فیروزه‌ای، current=پالس، future=مات */
const WIZARD_STEPS: { id: string; icon: LucideIcon; short: string }[] = [
  { id: "welcome", icon: Sparkles, short: "شروع" },
  { id: "company", icon: Building2, short: "شرکت" },
  { id: "equipment", icon: Boxes, short: "تجهیزات" },
  { id: "rules", icon: ClipboardList, short: "قواعد" },
  { id: "team", icon: Users, short: "تیم" },
  { id: "finish", icon: Rocket, short: "پایان" },
];

/* ============ نوع کسب‌وکار (گام ۱) ============ */

type BusinessTypeId = "photo-video" | "sound-light" | "construction" | "medical" | "events" | "other";

const BUSINESS_TYPES: {
  id: BusinessTypeId;
  label: string;
  desc: string;
  icon: LucideIcon;
  category: string;
}[] = [
  {
    id: "photo-video",
    label: "فیلم‌برداری و عکاسی",
    desc: "دوربین، لنز، گیمبال، سه‌پایه",
    icon: Camera,
    category: "تجهیزات فیلم‌برداری و عکاسی",
  },
  {
    id: "sound-light",
    label: "صدا و نور و سکو",
    desc: "میکروفون، اسپیکر، لایت، سازهٔ سکو",
    icon: AudioLines,
    category: "صدا و نور و سکو",
  },
  {
    id: "construction",
    label: "ماشین‌آلات ساختمانی",
    desc: "جرثقیل، بولدوزر، داربست، میکسر",
    icon: HardHat,
    category: "ماشین‌آلات ساختمانی",
  },
  {
    id: "medical",
    label: "تجهیزات پزشکی",
    desc: "تخت بیمارستانی، مونیتورینگ، اکسیژن‌ساز",
    icon: Stethoscope,
    category: "تجهیزات پزشکی",
  },
  {
    id: "events",
    label: "مراسم و باغ‌بانی",
    desc: "چادر، صندلی، گل‌آرایی، سامانهٔ بادکنک",
    icon: PartyPopper,
    category: "تجهیزات مراسم و باغ‌بانی",
  },
  {
    id: "other",
    label: "سایر",
    desc: "ترکیبی از چند حوزه یا حوزهٔ متفاوت",
    icon: Shapes,
    category: "عمومی",
  },
];

/* ============ شهرهای ایران (گام ۲) ============ */

const IRAN_CITIES: string[] = [
  "تهران",
  "کرج",
  "مشهد",
  "اصفهان",
  "شیراز",
  "تبریز",
  "قم",
  "اهواز",
  "کرمانشاه",
  "ارومیه",
  "رشت",
  "زاهدان",
  "همدان",
  "یزد",
  "کرمان",
  "بندرعباس",
  "اراک",
  "سنندج",
  "بوشهر",
  "گرگان",
  "خرم‌آباد",
  "زنجان",
  "قزوین",
  "کاشان",
  "ساری",
  "بیرجند",
  "سمنان",
  "شهرکرد",
  "بجنورد",
  "ایلام",
  "یاسوج",
  "آبادان",
];

/* ============ پیش‌نویس قابل‌ازسرگیری (resumable draft) ============ */

interface EquipmentDraftRow {
  id: number;
  name: string;
  dailyRate: string; // تومان (رشته)
  deposit: string; // تومان (رشته)
}

interface RentalRulesDraft {
  depositType: "percent" | "fixed";
  depositValue: string;
  lateFeeType: "percent" | "fixed" | "none";
  lateFeeValue: string;
  defaultDuration: string; // روز
}

interface WizardDraft {
  v: 1;
  businessType: BusinessTypeId | null;
  companyName: string;
  city: string;
  workEmail: string;
  equipmentRows: EquipmentDraftRow[];
  rules: RentalRulesDraft;
  invites: string[];
  addedEquipmentCount: number;
  companySaved: boolean;
  lastScreen: number;
}

/** پیش‌فرض‌های قواعد اجاره — Default Bias (کاربر معمولاً فقط «بعدی» می‌زند) */
const DEFAULT_RULES: RentalRulesDraft = {
  depositType: "percent",
  depositValue: "30",
  lateFeeType: "percent",
  lateFeeValue: "2",
  defaultDuration: "3",
};

const DURATION_OPTIONS: { value: string; label: string }[] = [
  { value: "1", label: "۱ روز" },
  { value: "2", label: "۲ روز" },
  { value: "3", label: "۳ روز" },
  { value: "7", label: "۱ هفته" },
  { value: "14", label: "۲ هفته" },
  { value: "30", label: "۱ ماه" },
];

const EMPTY_DRAFT: WizardDraft = {
  v: 1,
  businessType: null,
  companyName: "",
  city: "",
  workEmail: "",
  equipmentRows: [],
  rules: { ...DEFAULT_RULES },
  invites: [],
  addedEquipmentCount: 0,
  companySaved: false,
  lastScreen: 0,
};

/** سقف افزودن سریع در ویزارد — هم‌سطح سهمیهٔ تجهیز پلن شروع (۱۰ عدد) */
const MAX_QUICK_ROWS = 10;
const MAX_INVITES = 5;

function loadDraft(): WizardDraft {
  if (typeof window === "undefined") return { ...EMPTY_DRAFT };
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return { ...EMPTY_DRAFT };
    const parsed = JSON.parse(raw) as Partial<WizardDraft>;
    if (!parsed || parsed.v !== 1) return { ...EMPTY_DRAFT };
    return {
      ...EMPTY_DRAFT,
      ...parsed,
      rules: { ...DEFAULT_RULES, ...(parsed.rules ?? {}) },
      equipmentRows: Array.isArray(parsed.equipmentRows)
        ? parsed.equipmentRows.slice(0, MAX_QUICK_ROWS).map((r, i) => ({
            id: typeof r?.id === "number" ? r.id : Date.now() + i,
            name: String(r?.name ?? ""),
            dailyRate: String(r?.dailyRate ?? ""),
            deposit: String(r?.deposit ?? ""),
          }))
        : [],
      invites: Array.isArray(parsed.invites)
        ? parsed.invites.filter((e) => typeof e === "string").slice(0, MAX_INVITES)
        : [],
      addedEquipmentCount: Number(parsed.addedEquipmentCount ?? 0) || 0,
      lastScreen: Number(parsed.lastScreen ?? 0) || 0,
    };
  } catch {
    return { ...EMPTY_DRAFT };
  }
}

function persistDraft(d: WizardDraft) {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}

function clearPersistedDraft() {
  try {
    window.localStorage.removeItem(STATE_KEY);
  } catch {
    /* ignore */
  }
}

/** شناسهٔ یکتا برای ردیف‌های تجهیز */
let equipmentRowSeq = Date.now();
function nextRowId(): number {
  equipmentRowSeq += 1;
  return equipmentRowSeq;
}

/* ============ اعتبارسنجی ============ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCompanyName(name: string): string | null {
  const t = name.trim();
  if (!t) return "نام شرکت را وارد کنید";
  if (t.length < 2) return "نام شرکت باید حداقل ۲ حرف باشد";
  return null;
}

function validateCity(city: string): string | null {
  return city.trim() ? null : "شهر فعالیت را انتخاب کنید";
}

function validateOptionalEmail(email: string): string | null {
  const t = email.trim();
  if (!t) return null; // اختیاری
  return EMAIL_RE.test(t) ? null : "قالب ایمیل درست نیست (مثلاً info@company.ir)";
}

/** تبدیل امن رشتهٔ عددی (با ارقام فارسی) به عدد */
function parseNumSafe(v: string): number {
  const n = Number(toEnglishDigits(String(v ?? "")).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** درصد معتبر: بین ۱ تا ۱۰۰ */
function isValidPercent(v: string): boolean {
  const n = parseNumSafe(v);
  return n > 0 && n <= 100;
}

/** مبلغ معتبر: نامنفی (خالی = صفر) */
function isValidAmount(v: string): boolean {
  return parseNumSafe(v) >= 0;
}

/** ورودی تومان (رشته) → ریال عددی — همان قرارداد ماژول تجهیزات */
function tomanStrToRial(v: string): number {
  const n = parseNumSafe(v);
  return n > 0 ? Math.round(n * 10) : 0;
}

/* ============ فراخوانی‌های API (همان پشتوانهٔ قبلی + ذخیرهٔ واقعی) ============ */

/** ذخیرهٔ نام شرکت روی پروفایل — گام «اطلاعات کسب‌وکار» سروری سبز می‌شود */
async function saveCompanyProfile(token: string, company: string): Promise<string | null> {
  try {
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ company }),
    });
    const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
    if (!res.ok || !json.success) return json.error || "ذخیرهٔ اطلاعات شرکت ناموفق بود";
    return null;
  } catch {
    return "ارتباط با سرور برقرار نشد";
  }
}

/** ثبت یک ردیف تجهیز در ناوگان واقعی — کد EQ-### و QR خودکار می‌گیرد */
async function saveEquipmentRow(
  token: string,
  row: EquipmentDraftRow,
  category: string
): Promise<string | null> {
  try {
    const res = await fetch("/api/rental/equipment", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: row.name.trim(),
        category,
        dailyRate: tomanStrToRial(row.dailyRate),
        depositAmount: tomanStrToRial(row.deposit),
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
    if (!res.ok || !json.success) return json.error || "ثبت تجهیز ناموفق بود";
    return null;
  } catch {
    return "ارتباط با سرور برقرار نشد";
  }
}

/* ============ ساخت فایل CSV نمونه (کاملاً کلاینت‌ساید) ============ */

/**
 * ساخت و دانلود CSV با BOM (یونیکد U+FEFF) تا اکسل فارسی را درست باز کند.
 * قیمت‌ها «ریال» هستند — همان واحدی که درون‌ریزی و DB انتظار دارند.
 */
function downloadCsv(filename: string, rows: (string | number)[][]): boolean {
  try {
    const escapeCell = (cell: string | number) => {
      const s = String(cell ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const content = "\uFEFF" + rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

/** فایل نمونهٔ اقلام — هدرها با درون‌ریزی «واردات و صادرکرد داده» مپ می‌شوند */
const PRODUCTS_SAMPLE_CSV: (string | number)[][] = [
  ["نام کالا", "کد کالا", "دسته‌بندی", "واحد شمارش", "قیمت خرید", "قیمت فروش", "موجودی اولیه", "شرح"],
  ["کابل XLR ۱۰ متری", "CBL-XLR10", "لوازم جانبی صدا", "عدد", 850000, 1100000, 20, "کابل متعادل XLR ده متری"],
  ["باتری NP-F970", "BAT-NPF970", "لوازم جانبی دوربین", "عدد", 2200000, 2900000, 8, "باتری دوربین سونی — اورجینال"],
  ["سه‌پایهٔ مانفروتو", "TRP-M504", "سه‌پایه", "عدد", 12000000, 15500000, 4, "سه‌پایهٔ حرفه‌ای مانفروتو با هد گویی"],
];

/* ============ اجزای کوچک نمایشی ============ */

/** جعبهٔ نکته/توضیح با رنگ وضعیتی */
function TipBox({
  icon: Icon,
  tone = "info",
  children,
}: {
  icon?: LucideIcon;
  tone?: "info" | "emerald" | "amber";
  children: React.ReactNode;
}) {
  const toneCls =
    tone === "emerald"
      ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
      : tone === "amber"
      ? "border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
      : "border-border bg-muted/50 text-muted-foreground";
  return (
    <div className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-6 ${toneCls}`}>
      {Icon && <Icon className="h-4 w-4 shrink-0 translate-y-1" />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** چیپ وضعیت زنده: «X تجهیز ثبت شده» + دکمهٔ تازه‌سازی */
function CountChip({
  count,
  label,
  onRefresh,
  refreshing,
}: {
  count: number | null;
  label: string;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const done = (count ?? 0) > 0;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
          done
            ? "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {done ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : (
          <Circle className="h-3.5 w-3.5" />
        )}
        {count === null ? (
          <span className="inline-block h-3 w-10 animate-pulse rounded bg-muted-foreground/20" />
        ) : (
          <>
            {formatNumber(count)} {label}
          </>
        )}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
        onClick={onRefresh}
        disabled={refreshing}
        aria-label="تازه‌سازی وضعیت"
        title="تازه‌سازی وضعیت"
      >
        {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}

/** راهنمای کوچک (tooltip) برای توضیح ارزش هر قاعده در گام ۴ */
function RuleTooltip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="راهنمای این تنظیم"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Info className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="left" className="max-w-60 text-[11px] leading-5">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

/* ============ کانفتی CSS خالص (فقط transform/opacity — GPU-friendly) ============ */

const CONFETTI_COLORS = ["#14b8a6", "#0d9488", "#f59e0b", "#f97316", "#8b5cf6", "#ec4899", "#3b82f6"];

function ConfettiBurst() {
  // الگوی قطعی (deterministic) — بدون random در render تا از ناسازگاری جلوگیری شود
  const particles = React.useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        left: 2 + ((i * 37) % 96),
        delay: 0.05 + ((i * 7) % 12) * 0.09,
        duration: 2.4 + ((i * 13) % 16) / 10,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 5 + (i % 3) * 2,
        h: 8 + (i % 4) * 2,
        round: i % 5 === 0,
        drift: Math.round(((((i * 2654435761) % 1000) / 1000) - 0.5) * 90),
        rot: 360 + (((i * 40503) % 997) % 540),
      })),
    []
  );
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`@keyframes rw-confetti{0%{transform:translate3d(0,-3vh,0) rotate(0deg);opacity:0}10%{opacity:1}80%{opacity:1}100%{transform:translate3d(var(--cxd,0px),46vh,0) rotate(var(--cxr,540deg));opacity:0}}.rw-confetti{position:absolute;top:0;animation:rw-confetti linear forwards both;will-change:transform,opacity}`}</style>
      {particles.map((p, i) => (
        <span
          key={i}
          className="rw-confetti"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              backgroundColor: p.color,
              borderRadius: p.round ? "9999px" : "2px",
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              "--cxd": `${p.drift}px`,
              "--cxr": `${p.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ============ چک‌مارک انیمیشنی (ترسیم مسیر SVG) ============ */

function AnimatedCheckBadge() {
  return (
    <motion.div
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
      className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-xl shadow-teal-500/30"
    >
      <svg viewBox="0 0 52 52" className="h-11 w-11" fill="none" aria-hidden="true">
        <motion.circle
          cx="26"
          cy="26"
          r="23"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="2.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5 }}
        />
        <motion.path
          d="M15.5 27.5l7 7 14.5-16"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.3, duration: 0.45, ease: "easeOut" }}
        />
      </svg>
    </motion.div>
  );
}

/* ============ نوار پیشرفت RTL (پرشدن از راست به چپ — فقط transform) ============ */

function RtlProgressBar({ value }: { value: number }) {
  const p = Math.max(0, Math.min(100, value)) / 100;
  return (
    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
      <motion.div
        className="absolute inset-y-0 end-0 start-0 origin-right bg-gradient-to-l from-teal-500 to-primary"
        initial={false}
        animate={{ scaleX: p }}
        transition={{ type: "spring", stiffness: 130, damping: 22 }}
      />
    </div>
  );
}

/* ============ نقاط گام (استپر ۶ گامی) ============ */

function StepDots({ current }: { current: number }) {
  return (
    <div className="flex items-start" aria-hidden="true">
      {WIZARD_STEPS.map((s, i) => {
        const done = i < current;
        const isCurrent = i === current;
        const Icon = s.icon;
        return (
          <React.Fragment key={s.id}>
            {i > 0 && (
              <div
                className={`mt-4 h-0.5 flex-1 rounded-full transition-colors duration-300 ${
                  done || isCurrent ? "bg-teal-500/60" : "bg-border"
                }`}
              />
            )}
            <div className="flex w-9 flex-col items-center gap-1 sm:w-14">
              <div
                className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300 sm:h-9 sm:w-9 ${
                  done
                    ? "border-teal-500 bg-teal-500 text-white shadow-[0_0_10px_-2px] shadow-teal-500/60"
                    : isCurrent
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_4px] shadow-primary/15"
                    : "border-border bg-muted/60 text-muted-foreground"
                }`}
              >
                {done ? (
                  <Check className="h-4 w-4" strokeWidth={3} />
                ) : isCurrent ? (
                  <Icon className="h-4 w-4" />
                ) : (
                  <span className="text-[10px] font-bold">{toPersianDigits(i + 1)}</span>
                )}
                {isCurrent && !done && (
                  <span className="absolute inset-0 animate-ping rounded-full border-2 border-primary/40" />
                )}
              </div>
              <span
                className={`text-[9px] leading-3 sm:text-[10px] sm:leading-4 ${
                  done
                    ? "font-bold text-teal-600 dark:text-teal-400"
                    : isCurrent
                    ? "font-bold text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {s.short}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

/* ============ بدنهٔ گام ۱ — خوش‌آمدگویی + نوع کسب‌وکار ============ */

function BusinessTypeCard({
  type,
  selected,
  onSelect,
}: {
  type: (typeof BUSINESS_TYPES)[number];
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = type.icon;
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileTap={{ scale: 0.95 }}
      aria-pressed={selected}
      className={`group relative flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 text-center transition-colors duration-200 ${
        selected
          ? "border-teal-500 bg-teal-50/70 shadow-sm dark:bg-teal-950/30"
          : "border-border bg-card/60 hover:border-teal-400/60 hover:bg-teal-50/30"
      }`}
    >
      <AnimatePresence>
        {selected && (
          <motion.span
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 30 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full bg-teal-500 text-white shadow"
          >
            <Check className="h-3 w-3" strokeWidth={4} />
          </motion.span>
        )}
      </AnimatePresence>
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-200 ${
          selected ? "bg-teal-500 text-white" : "bg-muted text-foreground group-hover:bg-teal-100 dark:group-hover:bg-teal-900/40"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="text-[11px] font-bold leading-4">{type.label}</span>
      <span className="text-[10px] leading-4 text-muted-foreground">{type.desc}</span>
    </motion.button>
  );
}

function WelcomeBody({
  data,
  userNameFallback,
  businessType,
  onSelectBusinessType,
  onDownloadSample,
}: {
  data: OnboardingProgressData | null;
  userNameFallback?: string | null;
  businessType: BusinessTypeId | null;
  onSelectBusinessType: (id: BusinessTypeId) => void;
  onDownloadSample: () => void;
}) {
  const name = data?.userName || userNameFallback || "کسب‌وکار عزیز";
  const trialEnds = data?.trialEndsAt ? new Date(data.trialEndsAt) : null;
  const trialDaysLeft =
    trialEnds && trialEnds.getTime() > Date.now()
      ? Math.max(1, Math.ceil((trialEnds.getTime() - Date.now()) / 86_400_000))
      : null;
  const selectedType = BUSINESS_TYPES.find((t) => t.id === businessType) ?? null;
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
          <Sparkles className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-extrabold sm:text-xl">
          {name} عزیز، به رنتال خوش آمدید
        </h3>
        <p className="max-w-md text-xs leading-6 text-muted-foreground sm:text-[13px]">
          در ۶ گام کوتاه (حدود ۱۰ دقیقه) کسب‌وکار اجارهٔ شما آمادهٔ اولین قرارداد می‌شود.
          هر گام را می‌توانید رد کنید — فقط «اطلاعات شرکت» لازم است.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {trialDaysLeft !== null && (
            <Badge className="h-6 gap-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300">
              <Rocket className="h-3.5 w-3.5" />
              ۱۴ روز پلن حرفه‌ای رایگان — {toPersianDigits(trialDaysLeft)} روز باقی‌مانده
            </Badge>
          )}
          {data?.tenantName && (
            <Badge variant="secondary" className="h-6 max-w-full truncate">
              <Building2 className="h-3.5 w-3.5" />
              {data.tenantName}
            </Badge>
          )}
          {trialEnds && (
            <Badge variant="outline" className="h-6 font-normal text-muted-foreground">
              پایان دورهٔ رایگان: {toJalali(trialEnds)}
            </Badge>
          )}
        </div>
      </div>

      {/* انتخاب نوع کسب‌وکار — شخصی‌سازی مسیر */}
      <div className="rounded-xl border border-border/70 bg-gradient-to-l from-teal-500/5 via-transparent to-teal-500/5 p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-extrabold">نوع کسب‌وکار اجارهٔ شما چیست؟</p>
          <Badge variant="secondary" className="h-6 gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-300">
            <Sparkles className="h-3 w-3" />
            تنظیمات متناسب با کسب‌وکار شما
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {BUSINESS_TYPES.map((t) => (
            <BusinessTypeCard
              key={t.id}
              type={t}
              selected={businessType === t.id}
              onSelect={() => onSelectBusinessType(t.id)}
            />
          ))}
        </div>
        <div className="mt-3 min-h-6">
          <AnimatePresence mode="wait">
            {selectedType ? (
              <motion.p
                key={selectedType.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-400"
              >
                <Sparkles className="h-3.5 w-3.5" />
                عالی! دسته‌بندی‌ها و پیش‌فرض‌های «{selectedType.label}» برای شما تنظیم می‌شود.
              </motion.p>
            ) : (
              <motion.p
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="text-center text-[11px] text-muted-foreground"
              >
                انتخاب کنید تا مسیر شما شخصی‌سازی شود (اختیاری — بعداً هم قابل تغییر است)
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <TipBox icon={Download} tone="emerald">
          اگر لیست تجهیزات را در اکسل دارید، بعداً در گام «اولین تجهیزات» می‌توانید درون‌ریزی کنید —
          فایل نمونه هم داریم:
          <button
            type="button"
            onClick={onDownloadSample}
            className="mt-1.5 inline-flex items-center gap-1 rounded-md font-bold text-primary hover:underline"
          >
            <Download className="h-3.5 w-3.5" />
            دانلود فایل نمونهٔ اقلام (CSV)
          </button>
        </TipBox>
        <TipBox icon={Bot}>
          هر جای مسیر که سوال داشتید، «دستیار هوشمند اجاره» را باز کنید و به زبان فارسی
          بپرسید — از ثبت تجهیز تا تحلیل بهره‌وری ناوگان، همراه شماست.
        </TipBox>
      </div>
    </div>
  );
}

/* ============ بدنهٔ گام ۲ — اطلاعات شرکت (تنها گام غیرقابل ردکردن) ============ */

function CompanyBody({
  data,
  draft,
  onPatch,
  triedSubmit,
  saving,
}: {
  data: OnboardingProgressData | null;
  draft: WizardDraft;
  onPatch: (patch: Partial<WizardDraft>) => void;
  triedSubmit: boolean;
  saving: boolean;
}) {
  const [touched, setTouched] = React.useState<{ name: boolean; city: boolean; email: boolean }>({
    name: false,
    city: false,
    email: false,
  });
  const nameErr = validateCompanyName(draft.companyName);
  const cityErr = validateCity(draft.city);
  const emailErr = validateOptionalEmail(draft.workEmail);
  const showNameErr = (touched.name || triedSubmit) && nameErr;
  const showCityErr = (touched.city || triedSubmit) && cityErr;
  const showEmailErr = (touched.email || triedSubmit) && emailErr;
  const serverDone = data?.hasCompanyInfo ?? false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-6 text-muted-foreground sm:text-[13px]">
          نام و اطلاعات کسب‌وکار شما روی قراردادها، صورتحساب‌ها و رسیدهای تحویل درج می‌شود —
          همین حالا یک بار کامل کنید تا اسنادتان از همان اول رسمی خارج شوند.
        </p>
        <Badge
          className={
            serverDone
              ? "h-6 shrink-0 bg-teal-100 text-teal-700 hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-300"
              : "h-6 shrink-0 bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300"
          }
        >
          {serverDone ? "روی پروفایل ثبت شده" : "تکمیل نشده"}
        </Badge>
      </div>

      <div className="space-y-3.5 rounded-xl border border-border/70 bg-card/70 p-4">
        {/* نام شرکت */}
        <div className="space-y-1.5">
          <Label htmlFor="wiz-company-name" className="text-xs font-bold">
            نام شرکت / کسب‌وکار <span className="text-destructive">*</span>
          </Label>
          <Input
            id="wiz-company-name"
            value={draft.companyName}
            onChange={(e) => onPatch({ companyName: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder="مثلاً: اجارهٔ تجهیزات آریانا"
            className="h-11"
            aria-invalid={showNameErr ? true : undefined}
            autoComplete="organization"
          />
          {showNameErr && (
            <p className="text-[11px] font-semibold text-destructive">{nameErr}</p>
          )}
        </div>

        {/* شهر */}
        <div className="space-y-1.5">
          <Label htmlFor="wiz-city" className="flex items-center gap-1.5 text-xs font-bold">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            شهر اصلی فعالیت <span className="text-destructive">*</span>
          </Label>
          <Select
            value={draft.city}
            onValueChange={(v) => {
              setTouched((t) => ({ ...t, city: true }));
              onPatch({ city: v });
            }}
          >
            <SelectTrigger
              id="wiz-city"
              className="h-11 w-full"
              aria-invalid={showCityErr ? true : undefined}
            >
              <SelectValue placeholder="انتخاب شهر" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {IRAN_CITIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {showCityErr && (
            <p className="text-[11px] font-semibold text-destructive">{cityErr}</p>
          )}
        </div>

        {/* ایمیل کاری */}
        <div className="space-y-1.5">
          <Label htmlFor="wiz-email" className="text-xs font-bold">
            ایمیل کاری <span className="font-normal text-muted-foreground">(اختیاری)</span>
          </Label>
          <Input
            id="wiz-email"
            type="email"
            dir="ltr"
            value={draft.workEmail}
            onChange={(e) => onPatch({ workEmail: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="info@company.ir"
            className="h-11 text-left"
            aria-invalid={showEmailErr ? true : undefined}
            autoComplete="email"
          />
          {showEmailErr ? (
            <p className="text-[11px] font-semibold text-destructive">{emailErr}</p>
          ) : (
            <p className="text-[10px] leading-4 text-muted-foreground">
              برای ارسال قراردادها و صورتحساب‌ها استفاده می‌شود
            </p>
          )}
        </div>
      </div>

      <TipBox icon={Building2} tone="emerald">
        {saving
          ? "در حال ذخیرهٔ اطلاعات روی پروفایل شما…"
          : "با زدن «ذخیره و ادامه»، نام شرکت روی پروفایل شما ثبت می‌شود و پیشرفت راه‌اندازی (نوار بالای صفحه) به‌روز می‌شود."}
      </TipBox>
    </div>
  );
}

/* ============ بدنهٔ گام ۳ — اولین تجهیزات ============ */

function EquipmentBody({
  data,
  rows,
  onRowsChange,
  onNavigate,
  onRefresh,
  refreshing,
  onDownloadSample,
  saving,
}: {
  data: OnboardingProgressData | null;
  rows: EquipmentDraftRow[];
  onRowsChange: (rows: EquipmentDraftRow[]) => void;
  onNavigate: (m: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
  onDownloadSample: () => void;
  saving: boolean;
}) {
  const equipmentCount = data?.equipmentCount ?? 0;
  const serverCount = equipmentCount > 0 ? equipmentCount : (data?.productsCount ?? 0);
  const serverDone = serverCount > 0;
  const validRows = rows.filter((r) => r.name.trim().length >= 2);

  const addRow = () => {
    if (rows.length >= MAX_QUICK_ROWS) return;
    onRowsChange([...rows, { id: nextRowId(), name: "", dailyRate: "", deposit: "" }]);
  };
  const updateRow = (id: number, patch: Partial<EquipmentDraftRow>) => {
    onRowsChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };
  const deleteRow = (id: number) => {
    onRowsChange(rows.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-4">
      <p className="text-xs leading-6 text-muted-foreground sm:text-[13px]">
        <strong className="text-foreground">مهم‌ترین گام راه‌اندازی:</strong> هر رزرو از این
        لیست انتخاب می‌شود و تقویم موجودی بر همین اساس ساخته می‌شود. چند تجهیز پرتکرار را
        همین حالا اضافه کنید — کد EQ و QR قابل‌چاپ خودکار می‌گیرند.
      </p>

      {/* نشان تعداد + وضعیت سرور */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="h-7 gap-1.5 bg-teal-100 px-3 text-teal-700 hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-300">
          <Boxes className="h-3.5 w-3.5" />
          {toPersianDigits(validRows.length)} تجهیز آماده ثبت
        </Badge>
        <CountChip
          count={serverDone ? serverCount : null}
          label={equipmentCount > 0 ? "تجهیز ثبت شده" : "قلم ثبت شده"}
          onRefresh={onRefresh}
          refreshing={refreshing}
        />
      </div>

      {/* ردیف‌های افزودن سریع */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {rows.map((row, i) => {
            const ok = row.name.trim().length >= 2;
            return (
              <motion.div
                key={row.id}
                layout
                initial={{ opacity: 0, y: -14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={`rounded-xl border-2 p-2.5 ${
                  ok
                    ? "border-teal-500/40 bg-teal-500/5"
                    : "border-border/70 bg-card/60"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    {ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-500" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" />
                    )}
                    تجهیز {toPersianDigits(i + 1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteRow(row.id)}
                    aria-label={`حذف ردیف تجهیز ${toPersianDigits(i + 1)}`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_150px_150px]">
                  <Input
                    value={row.name}
                    onChange={(e) => updateRow(row.id, { name: e.target.value })}
                    placeholder="نام تجهیز (مثلاً دوربین Canon R6C)"
                    aria-label={`نام تجهیز ${toPersianDigits(i + 1)}`}
                    className="col-span-2 h-11 sm:col-span-1"
                  />
                  <div className="relative">
                    <Input
                      value={row.dailyRate}
                      onChange={(e) => updateRow(row.id, { dailyRate: e.target.value })}
                      inputMode="numeric"
                      placeholder="۸۰۰٫۰۰۰"
                      aria-label={`نرخ اجارهٔ روزانهٔ تجهیز ${toPersianDigits(i + 1)} (تومان)`}
                      className="h-11 pe-12"
                    />
                    <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                      تومان/روز
                    </span>
                  </div>
                  <div className="relative">
                    <Input
                      value={row.deposit}
                      onChange={(e) => updateRow(row.id, { deposit: e.target.value })}
                      inputMode="numeric"
                      placeholder="۲٫۰۰۰٫۰۰۰"
                      aria-label={`ودیعهٔ تجهیز ${toPersianDigits(i + 1)} (تومان)`}
                      className="h-11 pe-12"
                    />
                    <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                      ودیعه
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        <Button
          type="button"
          variant="outline"
          onClick={addRow}
          disabled={rows.length >= MAX_QUICK_ROWS || saving}
          className="h-11 w-full gap-1.5 border-dashed text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-4 w-4" />
          افزودن تجهیز دیگر
        </Button>
        {rows.length >= MAX_QUICK_ROWS && (
          <p className="text-center text-[10px] leading-4 text-muted-foreground">
            سقف افزودن سریع در ویزارد {toPersianDigits(MAX_QUICK_ROWS)} تجهیز است — بقیه را از
            ماژول «تجهیزات اجاره‌ای» اضافه کنید.
          </p>
        )}
      </div>

      {/* مسیر جایگزین: درون‌ریزی از اکسل */}
      <div className="rounded-xl border-2 border-primary/30 bg-gradient-to-b from-primary/10 to-transparent p-3.5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Upload className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">لیست آماده دارید؟ درون‌ریزی از اکسل</p>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              فایل اکسل/CSV تجهیزات را وارد کنید — ستون‌ها خودکار تشخیص داده می‌شوند.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="h-10 gap-1.5"
                onClick={() => onNavigate("data-import-export")}
              >
                <Upload className="h-3.5 w-3.5" />
                شروع درون‌ریزی
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-10 gap-1.5 text-muted-foreground"
                onClick={onDownloadSample}
              >
                <Download className="h-3.5 w-3.5" />
                فایل نمونهٔ CSV
              </Button>
            </div>
          </div>
        </div>
      </div>

      {serverDone && (
        <TipBox icon={CheckCircle2} tone="emerald">
          این گام از قبل هم تکمیل است — {formatNumber(serverCount)} تجهیز/قلم در ناوگان دارید.
          می‌توانید ردیف‌های جدید اضافه کنید یا «رد کردن این گام» را بزنید.
        </TipBox>
      )}

      {/* روان‌شناسی رد کردن — شفاف ولی صادقانه به سمت اقدام */}
      <TipBox icon={TrendingUp} tone="amber">
        می‌توانید هر وقت خواستید اضافه کنید — اما کاربرانی که همین حالا تجهیزاتشان را ثبت
        می‌کنند، ۳ برابر سریع‌تر به اولین رزرو می‌رسند.
      </TipBox>
    </div>
  );
}

/* ============ بدنهٔ گام ۴ — قواعد اجاره (پیش‌فرض‌ها از قبل انتخاب‌شده) ============ */

function RuleRadio({
  value,
  label,
  desc,
  checked,
}: {
  value: string;
  label: string;
  desc?: string;
  checked: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border-2 p-2.5 transition-colors ${
        checked
          ? "border-teal-500/60 bg-teal-500/5"
          : "border-border hover:border-teal-400/40"
      }`}
    >
      <RadioGroupItem value={value} className="mt-0.5" />
      <span className="min-w-0">
        <span className="block text-xs font-bold leading-5">{label}</span>
        {desc && (
          <span className="mt-0.5 block text-[10px] leading-4 text-muted-foreground">{desc}</span>
        )}
      </span>
    </label>
  );
}

function RulesBody({
  rules,
  onRulesChange,
}: {
  rules: RentalRulesDraft;
  onRulesChange: (rules: RentalRulesDraft) => void;
}) {
  const patch = (p: Partial<RentalRulesDraft>) => onRulesChange({ ...rules, ...p });

  const depositIsPercent = rules.depositType === "percent";
  const depositErr = depositIsPercent
    ? isValidPercent(rules.depositValue)
      ? null
      : "درصد باید بین ۱ تا ۱۰۰ باشد"
    : isValidAmount(rules.depositValue)
    ? null
    : "مبلغ ودیعه معتبر نیست";
  const lateFeeDisabled = rules.lateFeeType === "none";
  const lateFeeIsPercent = rules.lateFeeType === "percent";
  const lateFeeErr = lateFeeDisabled
    ? null
    : lateFeeIsPercent
    ? isValidPercent(rules.lateFeeValue)
      ? null
      : "درصد باید بین ۱ تا ۱۰۰ باشد"
    : isValidAmount(rules.lateFeeValue)
    ? null
    : "مبلغ جریمه معتبر نیست";

  return (
    <div className="space-y-4">
      <p className="text-xs leading-6 text-muted-foreground sm:text-[13px]">
        پیش‌فرض‌های پیشنهادی ما از قبل انتخاب شده‌اند — معمولاً همین‌ها برای شروع کافی است.
        با «بعدی» ذخیره می‌شوند و در هر قرارداد قابل تغییر خواهند بود.
      </p>

      {/* سیاست ودیعه */}
      <div className="space-y-3 rounded-xl border border-border/70 bg-card/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4 text-teal-500" />
            سیاست ودیعه
          </span>
          <RuleTooltip text="ودیعه سپردنی هنگام تحویل تجهیز است و پس از بازگشت سالم برگردانده می‌شود؛ این عدد پیش‌فرض قراردادهای شما می‌شود و در هر قرارداد قابل تغییر است." />
        </div>
        <RadioGroup
          value={rules.depositType}
          onValueChange={(v) => patch({ depositType: v as RentalRulesDraft["depositType"] })}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          <RuleRadio
            value="percent"
            label="درصدی از مبلغ اجاره"
            desc="مناسب تجهیزات عمومی و سبک"
            checked={depositIsPercent}
          />
          <RuleRadio
            value="fixed"
            label="مبلغ ثابت"
            desc="مبلغ مشخص به تومان برای هر تجهیز"
            checked={!depositIsPercent}
          />
        </RadioGroup>
        <div className="space-y-1.5">
          <Label htmlFor="wiz-deposit" className="text-xs font-bold">
            {depositIsPercent ? "درصد ودیعه (پیش‌فرض: ۳۰٪)" : "مبلغ ودیعه (تومان)"}
          </Label>
          <div className="relative max-w-56">
            <Input
              id="wiz-deposit"
              value={rules.depositValue}
              onChange={(e) => patch({ depositValue: e.target.value })}
              inputMode="numeric"
              placeholder={depositIsPercent ? "۳۰" : "۲٫۰۰۰٫۰۰۰"}
              className="h-11 pe-14"
              aria-invalid={depositErr ? true : undefined}
            />
            <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
              {depositIsPercent ? "درصد" : "تومان"}
            </span>
          </div>
          {depositErr && (
            <p className="text-[11px] font-semibold text-destructive">{depositErr}</p>
          )}
        </div>
      </div>

      {/* جریمهٔ تأخیر */}
      <div className="space-y-3 rounded-xl border border-border/70 bg-card/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-bold">
            <AlarmClock className="h-4 w-4 text-amber-500" />
            جریمهٔ تأخیر بازگشت
          </span>
          <RuleTooltip text="اگر تجهیز دیرتر از موعد برگردد، این جریمه به‌صورت خودکار محاسبه و به صورتحساب اضافه می‌شود — بازدارندهٔ مؤثر تأخیر در کسب‌وکار اجاره." />
        </div>
        <RadioGroup
          value={rules.lateFeeType}
          onValueChange={(v) => patch({ lateFeeType: v as RentalRulesDraft["lateFeeType"] })}
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          <RuleRadio
            value="percent"
            label="درصد روزانه"
            desc="از نرخ اجارهٔ هر روز"
            checked={lateFeeIsPercent}
          />
          <RuleRadio
            value="fixed"
            label="مبلغ ثابت روزانه"
            desc="تومان برای هر روز تأخیر"
            checked={!lateFeeIsPercent && !lateFeeDisabled}
          />
          <RuleRadio
            value="none"
            label="بدون جریمه"
            desc="فعلاً اعمال نشود"
            checked={lateFeeDisabled}
          />
        </RadioGroup>
        {!lateFeeDisabled && (
          <div className="space-y-1.5">
            <Label htmlFor="wiz-latefee" className="text-xs font-bold">
              {lateFeeIsPercent ? "درصد جریمهٔ هر روز (پیش‌فرض: ۲٪)" : "مبلغ جریمهٔ هر روز (تومان)"}
            </Label>
            <div className="relative max-w-56">
              <Input
                id="wiz-latefee"
                value={rules.lateFeeValue}
                onChange={(e) => patch({ lateFeeValue: e.target.value })}
                inputMode="numeric"
                placeholder={lateFeeIsPercent ? "۲" : "۵۰۰٫۰۰۰"}
                className="h-11 pe-14"
                aria-invalid={lateFeeErr ? true : undefined}
              />
              <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                {lateFeeIsPercent ? "درصد" : "تومان"}
              </span>
            </div>
            {lateFeeErr && (
              <p className="text-[11px] font-semibold text-destructive">{lateFeeErr}</p>
            )}
          </div>
        )}
      </div>

      {/* مدت پیش‌فرض قرارداد */}
      <div className="space-y-3 rounded-xl border border-border/70 bg-card/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-bold">
            <CalendarClock className="h-4 w-4 text-primary" />
            مدت پیش‌فرض قرارداد
          </span>
          <RuleTooltip text="برای ثبت سریع‌تر رزرو؛ هر قرارداد با این مدت شروع می‌شود و در لحظه قابل تغییر است." />
        </div>
        <Select
          value={rules.defaultDuration}
          onValueChange={(v) => patch({ defaultDuration: v })}
        >
          <SelectTrigger className="h-11 w-full max-w-56" aria-label="مدت پیش‌فرض قرارداد">
            <SelectValue placeholder="انتخاب مدت" />
          </SelectTrigger>
          <SelectContent>
            {DURATION_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <TipBox icon={CheckCircle2} tone="emerald">
        همهٔ این‌ها فقط «پیش‌فرض» هستند — در هر قرارداد می‌توانید لحظه‌ای تغییرشان دهید.
        اگر مطمئن نیستید، همین پیش‌فرض‌ها را بپذیرید و «بعدی» را بزنید.
      </TipBox>
    </div>
  );
}

/* ============ بدنهٔ گام ۵ — دعوت همکاران (اختیاری) ============ */

/**
 * لینک mailto برای دعوت همکار — چون رنتال هنوز جریان ایمیلیِ دعوت
 * ندارد، پیام فارسیِ آماده در برنامهٔ ایمیل خودِ کاربر باز می‌شود
 * (صادقانه و بدون وعدهٔ ارسال خودکار).
 */
function inviteMailto(email: string, companyName: string): string {
  const company = companyName.trim() || "کسب‌وکار اجاره‌ای ما";
  const subject = encodeURIComponent(`دعوت به همکاری در ${company} — رنتال`);
  const body = encodeURIComponent(
    `سلام،\n\nمن حساب رنتال را برای «${company}» راه‌اندازی کرده‌ام و می‌خواهم شما هم به تیم ما اضافه شوید.\n\nبرای ورود، همین ایمیل را برای من پاسخ دهید تا حساب کاربری‌تان را با سطح دسترسی مناسب بسازم.\n\nموفق باشید.`
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

function InviteBody({
  invites,
  companyName,
  onInvitesChange,
}: {
  invites: string[];
  companyName: string;
  onInvitesChange: (invites: string[]) => void;
}) {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const addInvite = () => {
    const t = email.trim().toLowerCase();
    if (!t) {
      setError("ایمیل همکار را وارد کنید");
      return;
    }
    if (!EMAIL_RE.test(t)) {
      setError("قالب ایمیل درست نیست (مثلاً hamkar@company.ir)");
      return;
    }
    if (invites.includes(t)) {
      setError("این ایمیل قبلاً اضافه شده است");
      return;
    }
    if (invites.length >= MAX_INVITES) {
      setError(`در ویزارد حداکثر ${toPersianDigits(MAX_INVITES)} دعوت می‌توانید ثبت کنید`);
      return;
    }
    onInvitesChange([...invites, t]);
    setEmail("");
    setError(null);
  };

  const removeInvite = (e: string) => {
    onInvitesChange(invites.filter((x) => x !== e));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-6 text-muted-foreground sm:text-[13px]">
          همکارانتان (انباردار، اپراتور رزرو، حسابدار) را دعوت کنید تا کارها از همان هفتهٔ اول
          بین تیم تقسیم شود — هر کدام فقط به ماژول خودش دسترسی پیدا می‌کند.
        </p>
        <Badge variant="secondary" className="h-6 shrink-0 gap-1 text-[10px] font-bold">
          <Users className="h-3 w-3" />
          اختیاری
        </Badge>
      </div>

      {/* اثبات اجتماعی */}
      <TipBox icon={Users} tone="emerald">
        بیشترِ کسب‌وکارهای اجاره‌ای موفق، تیمشان را در همان هفتهٔ اول اضافه می‌کنند و
        ثبت رزرو و تحویل را بین همکاران تقسیم می‌کنند — شما هم می‌توانید بعداً از ماژول
        «امنیت و کاربران» با سطح دسترسی دلخواه اضافه کنید.
      </TipBox>

      <div className="space-y-2.5 rounded-xl border border-border/70 bg-card/70 p-4">
        <Label htmlFor="wiz-invite" className="text-xs font-bold">
          ایمیل همکار
        </Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="wiz-invite"
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addInvite();
              }
            }}
            placeholder="hamkar@company.ir"
            className="h-11 flex-1 text-left"
            aria-invalid={error ? true : undefined}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11 shrink-0 gap-1.5"
            onClick={addInvite}
            disabled={invites.length >= MAX_INVITES}
          >
            <UserPlus className="h-4 w-4" />
            افزودن به دعوت‌ها
          </Button>
        </div>
        {error && <p className="text-[11px] font-semibold text-destructive">{error}</p>}

        {invites.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <AnimatePresence initial={false}>
              {invites.map((e) => (
                <motion.span
                  key={e}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 py-1.5 ps-1.5 pe-1.5 text-xs font-bold text-primary"
                >
                  <a
                    href={inviteMailto(e, companyName)}
                    aria-label={`ارسال ایمیل دعوت به ${e}`}
                    title="ارسال ایمیل دعوت (برنامهٔ ایمیل شما باز می‌شود)"
                    className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-primary/20"
                  >
                    <Mail className="h-3.5 w-3.5" />
                  </a>
                  <span dir="ltr">{e}</span>
                  <button
                    type="button"
                    onClick={() => removeInvite(e)}
                    aria-label={`حذف ${e}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-primary/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        )}
        <p className="text-[10px] leading-4 text-muted-foreground">
          {invites.length > 0
            ? `${toPersianDigits(invites.length)} همکار در لیست دعوت است — با کلیک روی آیکون ایمیل هرکدام، پیام دعوت آماده ارسال می‌شود. حساب کاربری‌شان را در پایان از «امنیت و کاربران» می‌سازید.`
            : `می‌توانید این گام را رد کنید — دعوت همکاران هر زمان از ماژول «امنیت و کاربران» امکان‌پذیر است.`}
        </p>
      </div>
    </div>
  );
}

/* ============ بدنهٔ گام ۶ — جشن پایان ============ */

const FIRST_ACTIONS: { icon: LucideIcon; title: string; desc: string; moduleId: string; primary?: boolean }[] = [
  {
    icon: CalendarCheck2,
    title: "ساخت اولین رزرو",
    desc: "تقویم اجاره را باز کنید و اولین قرارداد را چند ثانیه‌ای ثبت کنید.",
    moduleId: "rental-reservations",
    primary: true,
  },
  {
    icon: UserPlus,
    title: "افزودن مشتری",
    desc: "مشتریان پرتکرار را ثبت کنید تا رزروهای بعدی سریع‌تر شوند.",
    moduleId: "crm",
  },
  {
    icon: LayoutDashboard,
    title: "مشاهده داشبورد",
    desc: "نمای کلی درآمد، ناوگان و تقویم اجارهٔ کسب‌وکارتان را ببینید.",
    moduleId: "dashboard",
  },
];

function FinishStat({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-teal-500/25 bg-teal-500/5 px-2 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-400">
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-center text-[10px] font-bold leading-4 text-foreground">{label}</span>
    </div>
  );
}

function FinishBody({
  data,
  userNameFallback,
  stats,
  onAction,
}: {
  data: OnboardingProgressData | null;
  userNameFallback?: string | null;
  stats: { equipment: number; companySaved: boolean; invites: number };
  onAction: (moduleId: string) => void;
}) {
  const name = data?.userName || userNameFallback || "کسب‌وکار عزیز";
  return (
    <div className="relative">
      <ConfettiBurst />
      <div className="relative space-y-5 text-center">
        <AnimatedCheckBadge />
        <div className="space-y-1.5">
          <h3 className="text-lg font-extrabold sm:text-xl">حساب شما آماده است!</h3>
          <p className="mx-auto max-w-md text-xs leading-6 text-muted-foreground sm:text-[13px]">
            {name} عزیز، ۶ گام راه‌اندازی را کامل کردید. ناوگان شما آمادهٔ اولین قرارداد
            اجاره است — قراردادها، صورتحساب‌ها و رسیدهای تحویل از این‌به‌ بعد خودکار آماده می‌شوند.
          </p>
        </div>

        {/* آمار دستاورد */}
        <div className="grid grid-cols-3 gap-2">
          <FinishStat icon={Trophy} label="۶ گام کامل شد" />
          <FinishStat
            icon={Boxes}
            label={
              stats.equipment > 0
                ? `${formatNumber(stats.equipment)} تجهیز ثبت شد`
                : "ناوگان آماده ثبت است"
            }
          />
          <FinishStat
            icon={Building2}
            label={stats.companySaved ? "اطلاعات شرکت ثبت شد" : "پروفایل شما آماده شد"}
          />
        </div>

        {/* دعوت‌های در انتظار — حلقهٔ بستهٔ گام ۵: حساب همکاران را از ماژول کاربران بسازید */}
        {stats.invites > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5">
            <UserPlus className="h-4 w-4 shrink-0 text-primary" />
            <span className="text-[11px] font-bold leading-5">
              {toPersianDigits(stats.invites)} همکار در لیست دعوت دارید — حساب کاربری‌شان را با
              سطح دسترسی مناسب بسازید:
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 shrink-0 gap-1.5 text-[11px]"
              onClick={() => onAction("security")}
            >
              <UserPlus className="h-3.5 w-3.5" />
              امنیت و کاربران
            </Button>
          </div>
        )}

        {/* سه اقدام پیشنهادی اول */}
        <div className="space-y-2.5 text-right">
          <p className="text-center text-[11px] font-bold text-muted-foreground">
            پیشنهاد می‌کنیم از این‌ها شروع کنید:
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {FIRST_ACTIONS.map((a) => (
              <motion.button
                key={a.moduleId}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onAction(a.moduleId)}
                className={`group flex flex-col gap-2 rounded-xl border-2 p-3.5 text-right transition-colors ${
                  a.primary
                    ? "border-teal-500/50 bg-teal-500/5 hover:bg-teal-500/10"
                    : "border-border/70 bg-card/70 hover:border-teal-500/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      a.primary
                        ? "bg-teal-500 text-white shadow-md shadow-teal-500/30"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    <a.icon className="h-5 w-5" />
                  </span>
                  <ArrowLeft className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
                </div>
                <span className="text-sm font-bold">{a.title}</span>
                <span className="text-[11px] leading-5 text-muted-foreground">{a.desc}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============ اسکلتون بارگذاری ============ */

function WizardLoadingBody() {
  return (
    <div className="space-y-3 py-2">
      {[72, 100, 88, 64].map((w, i) => (
        <div
          key={i}
          className="h-4 animate-pulse rounded bg-muted-foreground/15"
          style={{ width: `${w}%` }}
        />
      ))}
      <div className="grid gap-3 pt-2 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-xl bg-muted-foreground/10" />
        <div className="h-28 animate-pulse rounded-xl bg-muted-foreground/10" />
      </div>
    </div>
  );
}

/* ============ ویزارد اصلی ============ */

export interface SetupWizardProps {
  open: boolean;
  onClose: () => void;
  /** توکن Bearer کاربر برای API پیشرفت و ذخیرهٔ واقعی گام‌ها */
  token: string;
  /** نام کاربر (fallback تا رسیدن پاسخ API) */
  userName?: string | null;
  /** goToModule اپ‌شل — هدایت به ماژول واقعی؛ ویزارد بعد از هدایت بسته می‌شود */
  onNavigate: (moduleId: string) => void;
}

export function SetupWizard({ open, onClose, token, userName, onNavigate }: SetupWizardProps) {
  const { toast } = useToast();
  const [screen, setScreen] = React.useState<Screen>(0);
  const [data, setData] = React.useState<OnboardingProgressData | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<WizardDraft>({ ...EMPTY_DRAFT });
  const [resumed, setResumed] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [triedCompanySubmit, setTriedCompanySubmit] = React.useState(false);
  /** نسخهٔ ref از دادهٔ قبلی — بدون بازسازی useCallback در هر پاسخ API */
  const dataRef = React.useRef<OnboardingProgressData | null>(null);
  /** جهت انیمیشن جابه‌جایی گام‌ها */
  const dirRef = React.useRef<1 | -1>(1);
  /** جشن پایان برای این باز شدن اجرا شده است؟ */
  const finishedRef = React.useRef(false);

  /* ----- به‌روزرسانی پیش‌نویس + ذخیرهٔ همان لحظه (resumable) ----- */
  const updateDraft = React.useCallback((patch: Partial<WizardDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      persistDraft(next);
      return next;
    });
  }, []);

  /* ----- دریافت پیشرفت از API ----- */
  const loadProgress = React.useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!token) return;
      if (!opts?.silent) setLoading(true);
      try {
        const res = await fetch("/api/onboarding/progress", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await res.json()) as ProgressResponse;
        if (!res.ok || !json.success || !json.data) {
          setLoadError(json.error || "خطا در دریافت پیشرفت راه‌اندازی");
          return;
        }
        const prev = dataRef.current;
        dataRef.current = json.data;
        setData(json.data);
        setLoadError(null);

        // رویداد برای به‌روزرسانی دکمهٔ شناور هدر
        try {
          window.dispatchEvent(new CustomEvent(ONBOARDING_PROGRESS_CHANGED_EVENT));
        } catch {
          /* ignore */
        }

        // اگر همین حالا کاری تازه تکمیل شده، خبر بده
        if (prev) {
          const announce = (prevCount: number, nextCount: number, label: string) => {
            if (prevCount === 0 && nextCount > 0) {
              toast({
                title: "این مرحله تکمیل شد",
                description: `اولین ${label} ثبت شد و این گام از چک‌لیست سبز شد.`,
              });
            }
          };
          announce(prev.productsCount, json.data.productsCount, "کالا");
          announce(prev.partiesCount, json.data.partiesCount, "مشتری");
          announce(prev.invoicesCount, json.data.invoicesCount, "فاکتور");
          announce(prev.equipmentCount ?? 0, json.data.equipmentCount ?? 0, "تجهیز اجاره‌ای");
          announce(prev.reservationsCount ?? 0, json.data.reservationsCount ?? 0, "رزرو اجاره");
        }
      } catch {
        setLoadError("ارتباط با سرور برقرار نشد");
      } finally {
        setLoading(false);
      }
    },
    [token, toast]
  );

  /* ----- باز شدن: علامت «دیده‌شده» + بازیابی پیش‌نویس + دریافت وضعیت ----- */
  React.useEffect(() => {
    if (!open) return;
    finishedRef.current = false;
    setTriedCompanySubmit(false);
    // ترتیب مهم است: اول چک کنیم قبلاً دیده بوده، بعد علامت بزنیم
    const seen = hasSeenWizard();
    markWizardSeen();
    const saved = loadDraft();
    setDraft(saved);
    // ازسرگیری: اگر قبلاً ویزارد را دیده و پیش‌نویس معتبر است، از همان گام ادامه بده
    const savedScreen = saved.lastScreen;
    if (seen && !isSetupWizardDone() && savedScreen >= 1 && savedScreen <= 4) {
      setScreen(savedScreen as Screen);
      setResumed(true);
    } else {
      setScreen(0);
      setResumed(false);
    }
    loadProgress();
  }, [open, loadProgress]);

  /* ----- تازه‌سازی وقتی پنجره دوباره فوکوس می‌گیرد ----- */
  React.useEffect(() => {
    if (!open) return;
    const onFocus = () => loadProgress({ silent: true });
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [open, loadProgress]);

  /* ----- ریست موقع بسته شدن ----- */
  React.useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        setScreen(0);
        setResumed(false);
      }, 250);
      return () => clearTimeout(t);
    }
  }, [open]);

  /* ----- پیش‌پر کردن نام شرکت از پروفایل سرور ----- */
  React.useEffect(() => {
    const serverCompany = data?.companyName?.trim();
    if (serverCompany && !draft.companyName) {
      updateDraft({ companyName: serverCompany });
    }
  }, [data, draft.companyName, updateDraft]);

  /* ----- ذخیرهٔ گام جاری (برای ازسرگیری) + جشن پایان ----- */
  React.useEffect(() => {
    if (!open) return;
    if (screen === 5) {
      // رسیدن به جشن پایان — یک بار برای هر باز شدن:
      // ۱) پیش‌نویس پاک شود ۲) فلش ۱۰۰٪ ست شود ۳) ویزارد «تکمیل» شود
      // ۴) پیشرفت سرور تازه شود تا Pill هدر ۱۰۰٪ نشان دهد
      if (!finishedRef.current) {
        finishedRef.current = true;
        setResumed(false);
        clearPersistedDraft();
        setCompletionFlash();
        markWizardDone();
        loadProgress({ silent: true });
      }
      return;
    }
    updateDraft({ lastScreen: screen });
  }, [screen, open, updateDraft, loadProgress]);

  /* ----- اعتبارسنجی گام‌ها ----- */
  const companyNameError = validateCompanyName(draft.companyName);
  const cityError = validateCity(draft.city);
  const workEmailError = validateOptionalEmail(draft.workEmail);
  const companyStepValid = !companyNameError && !cityError && !workEmailError;
  const validEquipmentRows = draft.equipmentRows.filter((r) => r.name.trim().length >= 2);

  const rulesValid = React.useMemo(() => {
    const r = draft.rules;
    const depositOk = r.depositType === "percent" ? isValidPercent(r.depositValue) : isValidAmount(r.depositValue);
    const lateOk =
      r.lateFeeType === "none"
        ? true
        : r.lateFeeType === "percent"
        ? isValidPercent(r.lateFeeValue)
        : isValidAmount(r.lateFeeValue);
    return depositOk && lateOk;
  }, [draft.rules]);

  /* ----- ناوبری ----- */
  const goPrev = React.useCallback(() => {
    dirRef.current = -1;
    setResumed(false);
    setScreen((s) => Math.max(0, s - 1) as Screen);
  }, []);

  /** هدایت به ماژول واقعی — ویزارد بسته می‌شود تا ماژول دیده شود */
  const handleNavigate = React.useCallback(
    (moduleId: string) => {
      onNavigate(moduleId);
      onClose();
    },
    [onNavigate, onClose]
  );

  /** «رد کردن» در خوش‌آمدگویی — ویزارد دیگر خودکار باز نمی‌شود */
  const handleSkip = React.useCallback(() => {
    markWizardDone();
    onClose();
  }, [onClose]);

  /** ذخیرهٔ نام شرکت روی پروفایل کاربر (گام سروری سبز می‌شود) */
  const handleSaveCompany = React.useCallback(async (): Promise<boolean> => {
    setSaving(true);
    const errMsg = await saveCompanyProfile(token, draft.companyName.trim());
    setSaving(false);
    if (errMsg) {
      toast({
        title: "ذخیره نشد",
        description: errMsg,
        variant: "destructive",
      });
      return false;
    }
    toast({
      title: "اطلاعات شرکت ذخیره شد",
      description: "این اطلاعات روی قراردادها و صورتحساب‌های شما درج می‌شود.",
    });
    updateDraft({ companySaved: true });
    loadProgress({ silent: true });
    return true;
  }, [token, draft.companyName, toast, updateDraft, loadProgress]);

  /** ثبت ردیف‌های معتبر تجهیز در ناوگان واقعی */
  const handleSaveEquipment = React.useCallback(async (): Promise<boolean> => {
    if (validEquipmentRows.length === 0) return true;
    const category =
      BUSINESS_TYPES.find((t) => t.id === draft.businessType)?.category ?? "عمومی";
    setSaving(true);
    let ok = 0;
    let firstError: string | null = null;
    for (const row of validEquipmentRows) {
      const err = await saveEquipmentRow(token, row, category);
      if (err) {
        firstError = firstError ?? err;
      } else {
        ok += 1;
      }
    }
    setSaving(false);
    if (ok > 0) {
      updateDraft({
        equipmentRows: [],
        addedEquipmentCount: draft.addedEquipmentCount + ok,
      });
      toast({
        title: "تجهیزات ثبت شد",
        description: `${toPersianDigits(ok)} تجهیز به ناوگان شما اضافه شد — کد EQ و QR خودکار گرفتند.`,
      });
      loadProgress({ silent: true });
    }
    if (firstError) {
      toast({
        title: "برخی تجهیزات ثبت نشد",
        description: firstError,
        variant: "destructive",
      });
    }
    return ok > 0;
  }, [validEquipmentRows, draft.businessType, draft.addedEquipmentCount, token, toast, updateDraft, loadProgress]);

  /** بعدی — با دروازهٔ اعتبارسنجی و ذخیرهٔ واقعی */
  const handleNext = React.useCallback(async () => {
    dirRef.current = 1;
    setResumed(false);
    if (screen === 1) {
      // گام اطلاعات شرکت — غیرقابل ردکردن؛ اول ذخیره بعد عبور
      setTriedCompanySubmit(true);
      if (!companyStepValid) return;
      const ok = await handleSaveCompany();
      if (!ok) return;
      setScreen(2);
      return;
    }
    if (screen === 2) {
      // گام تجهیزات — ردیف‌های معتبر را در ناوگان واقعی ثبت کن
      if (validEquipmentRows.length > 0) {
        const ok = await handleSaveEquipment();
        if (!ok) return;
      }
      setScreen(3);
      return;
    }
    if (screen === 3) {
      // گام قواعد — مقادیر باید معتبر باشند (یا «رد کردن» = پیش‌فرض‌ها)
      if (!rulesValid) return;
      setScreen(4);
      return;
    }
    setScreen((s) => Math.min(5, s + 1) as Screen);
  }, [screen, companyStepValid, validEquipmentRows.length, rulesValid, handleSaveCompany, handleSaveEquipment]);

  /** رد کردن گام جاری (همهٔ گام‌ها به‌جز اطلاعات شرکت قابل ردکردن‌اند) */
  const handleSkipStep = React.useCallback(() => {
    dirRef.current = 1;
    setResumed(false);
    if (screen === 3) {
      // رد کردن قواعد = بازگشت به پیش‌فرض‌های پیشنهادی
      updateDraft({ rules: { ...DEFAULT_RULES } });
    }
    setScreen((s) => Math.min(5, s + 1) as Screen);
  }, [screen, updateDraft]);

  /* ----- دانلود فایل نمونهٔ اقلام ----- */
  const handleDownloadSample = React.useCallback(() => {
    const ok = downloadCsv("rentalos-sample-items.csv", PRODUCTS_SAMPLE_CSV);
    toast(
      ok
        ? {
            title: "فایل نمونه ساخته شد",
            description: "فایل CSV اقلام دانلود شد — بعد از تکمیل، در «درون‌ریزی هوشمند داده» وارد کنید.",
          }
        : {
            title: "خطا در ساخت فایل",
            description: "مرورگر اجازهٔ دانلود نداد — دوباره تلاش کنید.",
            variant: "destructive",
          }
    );
  }, [toast]);

  const isWelcome = screen === 0;
  const isFinish = screen === 5;
  const hasPrev = screen >= 1 && screen <= 4;
  /** درصد سفر ۶ گامی: ۰ → ۱۰۰ در پنج پرش ۲۰٪ */
  const wizardPercent = Math.round((Math.min(screen, 5) / 5) * 100);
  const nextLabel = isWelcome
    ? "شروع راه‌اندازی"
    : screen === 1
    ? saving
      ? "در حال ذخیره…"
      : "ذخیره و ادامه"
    : screen === 2
    ? saving
      ? "در حال ثبت…"
      : validEquipmentRows.length > 0
      ? `ثبت ${toPersianDigits(validEquipmentRows.length)} تجهیز و ادامه`
      : "ادامه"
    : screen === 4
    ? "پایان راه‌اندازی"
    : isFinish
    ? "مشاهده داشبورد"
    : "بعدی";

  const bodyVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir === 1 ? -28 : 28 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir === 1 ? 28 : -28 }),
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent
        className="flex h-[min(90dvh,44rem)] w-[min(94vw,48rem)] max-w-3xl flex-col gap-0 overflow-hidden overflow-y-hidden p-0 sm:rounded-2xl"
        showCloseButton={false}
      >
        {/* هدر */}
        <div className="relative shrink-0 border-b border-border/60 bg-gradient-to-l from-primary/10 via-primary/5 to-transparent px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="truncate text-sm font-extrabold sm:text-base">
                  راه‌اندازی رنتال — {SCREEN_TITLES[screen]}
                </DialogTitle>
                <DialogDescription className="truncate text-[11px] text-muted-foreground">
                  {isWelcome
                    ? "مسیر ۶ گامی تا اولین قرارداد اجاره"
                    : `گام ${toPersianDigits(screen + 1)} از ${toPersianDigits(6)}`}
                </DialogDescription>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge
                variant="secondary"
                className="h-6 gap-1 font-bold"
                title="درصد پیشرفت مسیر ۶ گامی"
              >
                <ListChecks className="h-3.5 w-3.5 text-primary" />
                {toPersianDigits(wizardPercent)}٪
              </Badge>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن ویزارد"
                title="بستن — پیشرفت شما ذخیره می‌شود"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </div>

        {/* نقاط گام + نوار پیشرفت RTL (در همهٔ گام‌ها) */}
        <div className="shrink-0 border-b border-border/60 px-4 pb-3 pt-3 sm:px-6">
          <StepDots current={screen} />
          <div className="mt-2.5 flex items-center gap-2">
            <RtlProgressBar value={wizardPercent} />
            <span className="shrink-0 text-[10px] font-bold text-muted-foreground">
              {toPersianDigits(wizardPercent)}٪ تکمیل
            </span>
          </div>
        </div>

        {/* بدنه */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {loadError && !data ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <Info className="h-8 w-8 text-amber-500" />
              <p className="text-sm font-bold">وضعیت راه‌اندازی دریافت نشد</p>
              <p className="max-w-xs text-xs text-muted-foreground">{loadError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => loadProgress()}>
                <RefreshCw className="h-3.5 w-3.5" />
                تلاش مجدد
              </Button>
            </div>
          ) : loading && !data ? (
            <WizardLoadingBody />
          ) : (
            <AnimatePresence mode="wait" custom={dirRef.current} initial={false}>
              <motion.div
                key={screen}
                custom={dirRef.current}
                variants={bodyVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                {resumed && screen >= 1 && screen <= 4 && (
                  <div className="mb-3.5 flex items-center justify-center gap-1.5 rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                    <History className="h-3.5 w-3.5" />
                    از جایی که رها کردید ادامه می‌دهید — گام {toPersianDigits(screen + 1)} از {toPersianDigits(6)}
                  </div>
                )}
                {isWelcome && (
                  <WelcomeBody
                    data={data}
                    userNameFallback={userName}
                    businessType={draft.businessType}
                    onSelectBusinessType={(id) => updateDraft({ businessType: id })}
                    onDownloadSample={handleDownloadSample}
                  />
                )}
                {screen === 1 && (
                  <CompanyBody
                    data={data}
                    draft={draft}
                    onPatch={updateDraft}
                    triedSubmit={triedCompanySubmit}
                    saving={saving}
                  />
                )}
                {screen === 2 && (
                  <EquipmentBody
                    data={data}
                    rows={draft.equipmentRows}
                    onRowsChange={(rows) => updateDraft({ equipmentRows: rows })}
                    onNavigate={handleNavigate}
                    onRefresh={() => loadProgress()}
                    refreshing={loading}
                    onDownloadSample={handleDownloadSample}
                    saving={saving}
                  />
                )}
                {screen === 3 && (
                  <RulesBody
                    rules={draft.rules}
                    onRulesChange={(rules) => updateDraft({ rules })}
                  />
                )}
                {screen === 4 && (
                  <InviteBody
                    invites={draft.invites}
                    companyName={draft.companyName}
                    onInvitesChange={(invites) => updateDraft({ invites })}
                  />
                )}
                {isFinish && (
                  <FinishBody
                    data={data}
                    userNameFallback={userName}
                    stats={{
                      equipment: draft.addedEquipmentCount,
                      companySaved: draft.companySaved || (data?.hasCompanyInfo ?? false),
                      invites: draft.invites.length,
                    }}
                    onAction={handleNavigate}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* فوتر — ناوبری چسبان پایین (موبایل: دو دکمهٔ بزرگ ≥ ۴۴px) */}
        <div className="shrink-0 border-t border-border/60 bg-card/80 px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-3">
          {/* لینک‌های کمکی */}
          <div className="mb-2 flex min-h-6 flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {isWelcome && (
              <button
                type="button"
                onClick={handleSkip}
                title="ویزارد بسته می‌شود و دیگر خودکار نمایش داده نمی‌شود"
                className="rounded-lg px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                رد کردن ویزارد
              </button>
            )}
            {screen >= 2 && screen <= 4 && (
              <>
                <button
                  type="button"
                  onClick={handleSkipStep}
                  className="rounded-lg px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  رد کردن این گام
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="ویزارد بسته می‌شود اما پیشرفت شما ذخیره می‌ماند"
                  className="rounded-lg px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  بعداً ادامه می‌دهم
                </button>
              </>
            )}
            {screen === 1 && triedCompanySubmit && !companyStepValid && (
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                برای ادامه، اطلاعات شرکت را کامل کنید
              </span>
            )}
            {screen === 3 && !rulesValid && (
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                مقادیر قواعد را اصلاح کنید یا «رد کردن این گام» را بزنید
              </span>
            )}
          </div>
          {/* دکمه‌های ناوبری */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-between sm:gap-3">
            {hasPrev ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-1.5 text-sm"
                onClick={goPrev}
                disabled={saving}
              >
                <ArrowRight className="h-4 w-4" />
                قبلی
              </Button>
            ) : (
              <div className="hidden sm:block" aria-hidden="true" />
            )}
            <Button
              type="button"
              className={`h-11 gap-1.5 text-sm font-bold ${
                hasPrev ? "" : "col-span-2 sm:col-span-1"
              }`}
              disabled={
                saving ||
                (screen === 1 && triedCompanySubmit && !companyStepValid) ||
                (screen === 3 && !rulesValid)
              }
              onClick={() => {
                if (isFinish) {
                  handleNavigate("dashboard");
                  return;
                }
                void handleNext();
              }}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {nextLabel}
              {!saving && !isFinish && <ArrowLeft className="h-4 w-4" />}
              {isFinish && <LayoutDashboard className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default SetupWizard;

/* ============ دکمهٔ شناور «راه‌اندازی — X٪» (هدر) ============ */

/**
 * دکمهٔ جمع‌وجمرو همیشگی در هدر — راه‌اندازی را همیشه قابل ازسرگیری می‌کند.
 * فقط وقتی دیده می‌شود که: کاربر وارد شده باشد + پیشرفت < ۱۰۰٪ + ویزارد
 * رد/تکمیل نشده باشد. خودش پیشرفت را می‌گیرد (در فوکوس پنجره + رویداد
 * تغییر پیشرفت از ویزارد) تا اپ‌شل هیچ state اضافه‌ای لازم نداشته باشد.
 *
 * جشن پایان: وقتی ویزارد تازه تکمیل شده (فلش ۱۰۰٪)، این دکمه چند ثانیه
 * به‌صورت سبز «راه‌اندازی کامل شد — ۱۰۰٪» نشان داده می‌شود و بعد مخفی می‌شود.
 */
export function SetupWizardPill({ token, onOpen }: { token: string; onOpen: () => void }) {
  const [percent, setPercent] = React.useState<number | null>(null);
  const [visible, setVisible] = React.useState(false);
  const [celebrating, setCelebrating] = React.useState(false);
  const celebratingRef = React.useRef(false);
  const celebrateTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = React.useCallback(async () => {
    if (!token) return;
    // در حال نمایش جشن ۱۰۰٪؟ — تازه‌سازی‌های پیاپی نادیده گرفته می‌شوند
    if (celebratingRef.current) return;
    // جشن تازه‌تکمیل‌سازی → ۱۰۰٪ نمایش بده و بعد مخفی شو
    if (consumeCompletionFlash()) {
      celebratingRef.current = true;
      setPercent(100);
      setCelebrating(true);
      setVisible(true);
      if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = setTimeout(() => {
        celebratingRef.current = false;
        setCelebrating(false);
        setVisible(false);
      }, 6000);
      return;
    }
    setCelebrating(false);
    try {
      const res = await fetch("/api/onboarding/progress", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setVisible(false);
        return;
      }
      const json = (await res.json()) as ProgressResponse;
      if (!json.success || !json.data) {
        setVisible(false);
        return;
      }
      const pct = Math.min(100, Math.max(0, json.completionPercent ?? 0));
      setPercent(pct);
      setVisible(pct < 100 && !isSetupWizardDone());
    } catch {
      /* آفلاین/خطا → دکمه را نشان نده */
      setVisible(false);
    }
  }, [token]);

  React.useEffect(() => {
    load();
  }, [load]);

  React.useEffect(() => {
    const onChange = () => load();
    window.addEventListener(ONBOARDING_PROGRESS_CHANGED_EVENT, onChange as EventListener);
    window.addEventListener("focus", onChange);
    return () => {
      window.removeEventListener(ONBOARDING_PROGRESS_CHANGED_EVENT, onChange as EventListener);
      window.removeEventListener("focus", onChange);
      if (celebrateTimerRef.current) clearTimeout(celebrateTimerRef.current);
    };
  }, [load]);

  if (!visible || percent === null) return null;

  if (celebrating) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="راه‌اندازی کسب‌وکار کامل شد — ۱۰۰ درصد"
        title="راه‌اندازی کامل شد"
        className="inline-flex h-9 animate-bounce items-center gap-1.5 rounded-full border border-emerald-600/40 bg-emerald-500 px-3 text-xs font-bold text-white shadow-md shadow-emerald-500/30 transition-all hover:bg-emerald-600"
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">راه‌اندازی کامل شد</span>
        <span className="font-extrabold">{toPersianDigits(100)}٪</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`راه‌اندازی کسب‌وکار — ${toPersianDigits(percent)} درصد تکمیل`}
      title="راهنمای گام‌به‌گام راه‌اندازی کسب‌وکار"
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 text-xs font-bold text-primary shadow-sm transition-all hover:bg-primary/20 hover:shadow-md"
    >
      <Rocket className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">راه‌اندازی</span>
      <span className="font-extrabold">{toPersianDigits(percent)}٪</span>
    </button>
  );
}
