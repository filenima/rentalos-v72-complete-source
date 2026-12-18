// توجه: این فایل عمداً «use client» ندارد — ماژول دو-حالته (shared) است:
// ثابت‌ها و توابع خالص (THEMES، DEFAULT_THEME_ID، THEME_IDS...) در مسیرهای
// سروری مثل app/api/*/theme-default هم قابل import هستند؛ هوک‌ها و اثرات
// DOM فقط در کامپوننت‌های «use client» فراخوانی می‌شوند (هر importer
// کلاینت خودش Directive دارد، پس مرز کلاینت حفظ می‌شود).
// FIX(v16): با «use client»، import این ماژول در Route Handler سروری
// client-reference می‌شد و DEFAULT_THEME_ID/THEME_IDS روی سرور undefined
// بود → API تم پیش‌فرض themeId برنمی‌گرداند.

/**
 * theme-registry — رجیستری «برترین تم‌های سال» (v18 / Theme System v2)
 *
 * ۱۰ پالت برگزیدهٔ ۲۰۲۵ — روان‌شناسی رنگ × ترندهای پنتون/WGSN × مناسب
 * نرم‌افزار اجارهٔ تجهیزات: هر تم = یک پالت کامل ۴۱-متغیره (روشن/تاریک)
 * که «کل» برنامه را دگرگون می‌کند: پس‌زمینهٔ ته‌رنگ‌دار، کارت‌ها، سایدبار،
 * نمودارها، دکمه‌ها و رینگ فوکوس — نه فقط تعویض یک رنگ!
 *
 * تعریف رنگ‌ها فقط و فقط در app/globals.css است (بلوک‌های
 * [data-theme="x"] و .dark[data-theme="x"]). این فایل فقط متادیتا،
 * آیکون‌ست و سازوکار اعمال را نگه می‌دارد؛ پیش‌نمایش زندهٔ کارت‌ها
 * در ThemePicker و LandingThemeLauncher با ایزوله‌کردن data-theme روی
 * همان کارت انجام می‌شود — یعنی همیشه با رنگ واقعی تم، بدون تکرار داده.
 *
 * تم پیش‌فرض: «فیروزهٔ برند» (teal) — هویت رنتال با کهربای گرم
 * به‌عنوان اکسنت؛ طبق خواستهٔ مالک تم پیش‌فرض آبی/ایندیگو نیست.
 *
 * دسته‌بندی مود (THEME_CATEGORIES):
 * - flagship «برترین‌های سال»: teal (برند) + mocha (پنتون ۲۰۲۵)
 * - earth «گرم و زمینی»: copper · clay · olive
 * - minimal «خنک و مینیمال»: sage · graphite
 * - bold «جسورانه»: emerald · plum · ember
 *
 * سازوکار اعمال:
 * - انتخاب کاربر در localStorage (کلید hoosh_theme) ذخیره می‌شود.
 * - روی <html> ویژگی data-theme="{id}" نوشته می‌شود.
 * - حالت روشن/تاریک (class="dark" از next-themes) کاملاً جدا و
 *   مستقل از تم رنگی است.
 * - سازگاری با گذشته: شناسهٔ تم ذخیره‌شدهٔ قدیمی (v16/v17) با
 *   LEGACY_THEME_MIGRATION به نزدیک‌ترین تم v18 مهاجرت می‌کند؛
 *   نامشناخته‌ها → teal پیش‌فرض.
 *
 * آیکون‌ها:
 * - iconSet هر تم برای کلیدهای ماژول (dashboard، invoices، wallet و...)
 *   نام آیکون lucide مخصوص همان شخصیت تم را می‌دهد.
 * - useThemeIcon(moduleId, fallback) در سایدبار استفاده می‌شود.
 */

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import {
  // آیکون‌های مرتبط با زمینه — هر آیکون «دقیقاً» معرف همان بخش است
  // (داشبورد=صفحه‌داشبورد، فاکتور=رسید، انبار=بسته، خزانه=کیف پول و...)
  // سه واریانت مرتبط برای چرخش بین تم‌ها — بدون هیچ آیکون متفرقه‌ای.
  LayoutDashboard,
  Gauge,
  LayoutGrid,
  ReceiptText,
  FileText,
  ScrollText,
  Zap,
  FilePlus2,
  FileSignature,
  Package,
  Boxes,
  PackageSearch,
  Wallet,
  PiggyBank,
  Banknote,
  Users,
  UsersRound,
  Handshake,
  Sparkles,
  Brain,
  Bot,
  ShoppingCart,
  ScanLine,
  Store,
  BarChart3,
  ChartColumn,
  FileBarChart,
  UserPlus,
  Share2,
  Gift,
} from "lucide-react";

/* ============================================================
 * انواع داده
 * ============================================================ */

/**
 * دستهٔ مود تم (برای فیلتر انتخابگر تم)
 * v18: چهار دستهٔ گروه‌بندی جدید — flagship (برترین‌های سال)،
 * earth (گرم و زمینی)، minimal (خنک و مینیمال)، bold (جسورانه)؛
 * دسته‌های قدیمی فقط برای سازگاری نوعی نگه داشته شده‌اند.
 */
export type ThemeCategory =
  | "flagship"
  | "earth"
  | "minimal"
  | "bold"
  | "trending"
  | "trust"
  | "tech"
  | "premium"
  | "classic";

export interface AppTheme {
  id: string;
  /** نام فارسی تم */
  nameFa: string;
  /** یک‌خطی معرفی */
  tagline: string;
  /** توضیح روان‌شناسی رنگ — چرا این تم این حس را می‌دهد */
  psychology: string;
  /** دستهٔ مود */
  category: ThemeCategory;
  /** آیکون lucide هر ماژول بر اساس شخصیت تم */
  iconSet: Record<string, string>;
}

/** کلیدهای ماژول که آیکونشان با تم عوض می‌شود */
export type ThemeModuleId =
  | "dashboard"
  | "invoices"
  | "quick-invoice"
  | "inventory"
  | "wallet"
  | "crm"
  | "ai"
  | "pos"
  | "reports-builder"
  | "referral";

/** برچسب فارسی دسته‌ها — برای UI انتخابگر */
export const THEME_CATEGORIES: { id: ThemeCategory | "all"; label: string }[] = [
  { id: "all", label: "همهٔ تم‌ها" },
  { id: "flagship", label: "برترین‌های سال" },
  { id: "earth", label: "گرم و زمینی" },
  { id: "minimal", label: "خنک و مینیمال" },
  { id: "bold", label: "جسورانه" },
];

/* ============================================================
 * رجیستری «برترین تم‌های سال» (v18) — پالت‌ها در globals.css تعریف شده‌اند
 * ============================================================ */

export const THEMES: AppTheme[] = [
  {
    id: "teal",
    nameFa: "فیروزهٔ برند",
    tagline: "هویت رنتال — فیروزه‌ای عمیق و سبز یشمی (تم پیش‌فرض)",
    psychology:
      "فیروزه‌ای، پیوند آرامشِ سبز و اعتمادِ آبی است؛ در روان‌شناسی رنگ نماد شفافیت، تعادل و اطمینان مالی. اکسنت سبز یشمی انرژی و رشد می‌افزاید و در فرهنگ ایرانی، فیروزه نماد خوش‌یمنی و کمال است — پالت برندهایی که به مشتری حس «همه‌چیز زیر کنترل است» می‌دهند.",
    category: "flagship",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "FileText",
      "quick-invoice": "FilePlus2",
      "inventory": "Boxes",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Brain",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "Share2",
    },
  },
  {
    id: "mocha",
    nameFa: "مُخمل موکا",
    tagline: "موكای پنتون ۲۰۲۵ + سبز جنگلی — گرمی، اصالت و آرامش لوکس",
    psychology:
      "موكای مخملی (Mocha Mousse، رنگ سال ۲۰۲۵ پنتون) گرمی شکلات و لطافت پارچهٔ مخمل را دارد؛ روان‌شناسی رنگ آن را با اصالت، آرامش لوکس و لذتِ آرام پیوند می‌زند. اکسنت سبزِ جنگلی، تعادل و پایداری زمینی می‌آورد — انتخاب برندهایی که می‌خواهند صمیمی و در عین‌حال ممتاز دیده شوند.",
    category: "flagship",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Package",
      "wallet": "PiggyBank",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ShoppingCart",
      "reports-builder": "BarChart3",
      "referral": "Gift",
    },
  },
  {
    id: "copper",
    nameFa: "مسِ كوره‌دار",
    tagline: "مس سوخته + زغالِ سنگی — صنعت، پختگی و انرژی زمین",
    psychology:
      "مسِ كوره‌دار، رنگ فلز گداخته و كارگاه‌های واقعی است؛ پختگی، صنعت و انرژی زمین را القا می‌کند — هم‌خانوادهٔ تجهیزاتی که اجاره می‌دهید. اكسنت زغالیِ خنثی، تمرکز و جدیت مهندسی می‌آورد تا گرمای مس، شلوغ نشود.",
    category: "earth",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ReceiptText",
      "quick-invoice": "FilePlus2",
      "inventory": "Package",
      "wallet": "Banknote",
      "crm": "Users",
      "ai": "Sparkles",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  {
    id: "clay",
    nameFa: "رسِ گِل",
    tagline: "خاك رس پخته + شنیِ گرم — اصالت صنعتگرانه و گرمای انسانی",
    psychology:
      "خاك رس، رنگ دستِ صنعتگر و كورهٔ سفال است؛ اصالت، صداقت زمینی و گرمای انسانی دارد. اكسنت شنیِ گرم، آرامش بیابان و تعادل می‌آورد — برای برندهایی که می‌خواهند «دوستِ قابل‌اعتمادِ زمینی» باشند، نه شرکت سرد و دور.",
    category: "earth",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "PiggyBank",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "olive",
    nameFa: "زیتونِ مدیترانه",
    tagline: "سبز زیتونی + عاجِ گرم — سكوت، پایداری و طبیعت",
    psychology:
      "سبز زیتونی، رنگ باغ‌های مدیترانه و سبکِ زندگی آهسته است؛ سكوت، پایداری و طبیعت را می‌آورد و برای کار طولانی، چشم را كمتر از هر رنگ سردی خسته می‌کند. اكسنت عاجیِ گرم، اصالت و كرمِ خورشید جنوب است — انتخاب تیم‌هایی که ساعت‌ها پشت صفحه‌اند.",
    category: "earth",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "Banknote",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "sage",
    nameFa: "سروِ یخی",
    tagline: "سبز-خاكستریِ سرد + مهِ نرم — دقت و خلوتِ اسكاندیناویایی",
    psychology:
      "سروِ یخی، میراث طراحی اسكاندیناویایی است؛ سبزِ خاكستریِ سرد و كم‌گوی، دقت، نظم و خلوت می‌بخشد. اكسنت مهِ نرم، شفافیت هوای شمال را می‌آورد — برای ذهن‌هایی که سادگی یعنی آرامش.",
    category: "minimal",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "UsersRound",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "BarChart3",
      "referral": "UserPlus",
    },
  },
  {
    id: "graphite",
    nameFa: "گرافیتیِ ولت",
    tagline: "گرافیتیِ مینیمال + ولتِ الکتریکی — تمرکز، سرعت و مدرنِ مینیمال",
    psychology:
      "گرافیتیِ خنثی، زبان مشترک ابزارهای حرفه‌ای مدرن (Linear، Vercel) است: هیچ حاشیه‌ای ندارد تا تمرکز روی داده باشد. اكسنت ولتِ الكتریکی مثل نور اتاق تاریك عكاسی، دقیقاً همان‌جا كه مهم است می‌درخشد — انتخاب ذهن‌های تحلیل‌گر و تیم‌های سرعت‌بالا.",
    category: "minimal",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  {
    id: "emerald",
    nameFa: "جنگل زمرد",
    tagline: "زمرد عمیق + طلای شامپاینی — رشد، پایداری و فراوانی",
    psychology:
      "زمردِ عمیق، رنگ رشد، پایداری و فراوانی است؛ همان حس‌وحال بانک‌های سبز و برندهای مسئولیت‌پذیر. طلای شامپاینی، موفقیت و ارزش‌آفرینی را القا می‌کند و برای كار طولانی، چشم را كمتر از هر رنگ سردی خسته می‌كند.",
    category: "bold",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "PiggyBank",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "plum",
    nameFa: "آلوی دودی",
    tagline: "آلوی شرابیِ دودی + كوارتز رزی — خلاقیت، تشخیص و اشرافِ بالغ",
    psychology:
      "آلوی دودی، روایتِ بالغِ بنفش است؛ بدون جلوه‌های نمایشی، خلاقیت، تشخیص و اشراف را القا می‌کند — میراث رنگ دانش و دربار، در لباس مدرن. اكسنت كوارتز رزی، لطافت انسانی به پالت می‌دهد — انتخاب برندهایی که می‌خواهند «متفاوت و خاص» دیده شوند.",
    category: "bold",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ReceiptText",
      "quick-invoice": "FilePlus2",
      "inventory": "Package",
      "wallet": "Banknote",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ShoppingCart",
      "reports-builder": "BarChart3",
      "referral": "UserPlus",
    },
  },
  {
    id: "ember",
    nameFa: "کهربای آتشین",
    tagline: "کهربای آتشین روی زغالِ عمیق — حرکت، شوق و جسارت",
    psychology:
      "كهربای آتشین روی زمینهٔ زغالی، حرارتِ تصمیم‌گیری و شوقِ پیشرفت است؛ رنگ تیم‌های سرعت‌بالا و جسور (پالت محبوب ابزارهای DevOps). زمینهٔ كرمی در حالت روشن، گرمای انسانی حفظ می‌کند تا جسارت، هراس نیاورد.",
    category: "bold",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
];

/** شناسهٔ تم پیش‌فرض — «فیروزهٔ برند» هویت رنتال (teal) */
export const DEFAULT_THEME_ID = "teal";

/**
 * مهاجرت تم‌های حذف‌شده → نزدیک‌ترین تم v18 (تا کاربرانِ قدیمی روی پالت
 * بی‌آنکه بخواهند عوض نشوند). نسل v17: forest/plum/terracotta/graphite/
 * rosewood/cypress/copper/nordic/obsidian؛ نسل v16: peach/lavender/...
 * (شناسه‌های mocha و emerald اكنون تم واقعی‌اند و از نقشه حذف شدند.)
 */
export const LEGACY_THEME_MIGRATION: Record<string, string> = {
  // v17 → v18
  forest: "emerald",
  terracotta: "clay",
  rosewood: "clay",
  cypress: "olive",
  nordic: "sage",
  obsidian: "ember",
  // v16 → v18
  peach: "plum",
  lavender: "plum",
  magenta: "plum",
  aurora: "emerald",
  coral: "clay",
  sandstone: "olive",
  midnight: "ember",
};

/** کلید localStorage */
export const THEME_STORAGE_KEY = "hoosh_theme";

/** رویداد سفارشی تغییر تم (برای همگام‌سازی چند نمونه از هوک) */
const THEME_CHANGE_EVENT = "hoosh-theme-change";

export const THEME_IDS = THEMES.map((t) => t.id);

/* ============================================================
 * نقشهٔ نام آیکون → کامپوننت lucide (tree-shakeable)
 * ============================================================ */

export const THEME_ICON_COMPONENTS: Record<string, LucideIcon> = {
  // سه‌گانه‌های مرتبط با زمینه (هر ماژول سه واریانت دقیق دارد)
  LayoutDashboard,
  Gauge,
  LayoutGrid,
  ReceiptText,
  FileText,
  ScrollText,
  Zap,
  FilePlus2,
  FileSignature,
  Package,
  Boxes,
  PackageSearch,
  Wallet,
  PiggyBank,
  Banknote,
  Users,
  UsersRound,
  Handshake,
  Sparkles,
  Brain,
  Bot,
  ShoppingCart,
  ScanLine,
  Store,
  BarChart3,
  ChartColumn,
  FileBarChart,
  UserPlus,
  Share2,
  Gift,
};

/* ============================================================
 * توابع خالص
 * ============================================================ */

export function getTheme(id: string | null | undefined): AppTheme {
  const found = THEMES.find((t) => t.id === id);
  return found ?? THEMES[0]; // fallback = teal (اولین تم = پیش‌فرض)
}

/** آیکون ماژول برای تم مشخص — با fallback */
export function getThemeIcon(
  themeId: string | null | undefined,
  moduleId: string,
  fallback: LucideIcon
): LucideIcon {
  const name = getThemeIconName(themeId, moduleId, "");
  const component = name ? THEME_ICON_COMPONENTS[name] : undefined;
  return component ?? fallback;
}

/** نام آیکون (رشته‌ای) ماژول برای تم مشخص — با fallback رشته‌ای */
export function getThemeIconName(
  themeId: string | null | undefined,
  moduleId: string,
  fallback: string
): string {
  const theme = getTheme(themeId);
  return theme.iconSet[moduleId] ?? fallback;
}

/* ============================================================
 * اعمال تم روی DOM + localStorage
 * ============================================================ */

export function applyThemeToDom(id: string | null | undefined) {
  if (typeof document === "undefined") return;
  // v60: تم سفارشی (custom-*) مستقیم اعمال می‌شود — CSS آن در root layout تزریق شده
  if (typeof id === "string" && /^custom-[a-z0-9-]{1,40}$/.test(id)) {
    document.documentElement.dataset.theme = id;
    return;
  }
  const theme = getTheme(id);
  document.documentElement.dataset.theme = theme.id;
}

export function getStoredThemeId(): string {
  if (typeof window === "undefined") return DEFAULT_THEME_ID;
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (value && THEME_IDS.includes(value)) return value;
    // v60: تم سفارشی مدیر — معتبر و قابل بازیابی
    if (value && /^custom-[a-z0-9-]{1,40}$/.test(value)) return value;
    // تم قدیمی v16/v17 → نزدیک‌ترین تم v18 (مهاجرت بی‌صدا)
    if (value && LEGACY_THEME_MIGRATION[value]) {
      const migrated = LEGACY_THEME_MIGRATION[value];
      window.localStorage.setItem(THEME_STORAGE_KEY, migrated);
      return migrated;
    }
  } catch {
    /* private mode */
  }
  return DEFAULT_THEME_ID;
}

/** نام مستعار قدیمی برای سازگاری داخلی */
export const readStoredThemeId = getStoredThemeId;

export function storeThemeId(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
    // انتخاب صریح کاربر — مهاجرت خودکار دیگر اجرا نمی‌شود
    window.localStorage.setItem("hoosh_theme_explicit", "1");
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new CustomEvent<string>(THEME_CHANGE_EVENT, { detail: id }));
}

/* اعمال اولیه هنگام import ماژول در مرورگر (الگوی settings-dialog)
   — تم پیش از paint روی <html> می‌نشیند */
if (typeof window !== "undefined") {
  applyThemeToDom(getStoredThemeId());
}

/* ============================================================
 * هوک‌های کلاینت
 * ============================================================ */

/**
 * useAppTheme — خواندن/نوشتن تم انتخاب‌شده.
 * تغییر تم بلافاصله روی document اعمال و در localStorage ذخیره می‌شود
 * و همهٔ نمونه‌های دیگر هوک (و تب‌های دیگر) همگام می‌شوند.
 */
export function useAppTheme() {
  const [themeId, setThemeId] = React.useState<string>(DEFAULT_THEME_ID);

  React.useEffect(() => {
    const stored = getStoredThemeId();
    setThemeId(stored);
    applyThemeToDom(stored);

    const sync = (nextId: string | null | undefined) => {
      // v60: تم سفارشی مدیر — مستقیم اعمال (CSS در root layout تزریق شده)
      const raw = nextId ?? getStoredThemeId();
      if (/^custom-[a-z0-9-]{1,40}$/.test(raw)) {
        setThemeId(raw);
        applyThemeToDom(raw);
        return;
      }
      const theme = getTheme(raw);
      setThemeId(theme.id);
      applyThemeToDom(theme.id);
    };

    const onCustomChange = (event: Event) => {
      sync((event as CustomEvent<string>).detail);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync(getStoredThemeId());
    };

    window.addEventListener(THEME_CHANGE_EVENT, onCustomChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onCustomChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setAppTheme = React.useCallback((id: string) => {
    // v60: تم سفارشی مدیر — مستقیم ذخیره/اعمال
    if (/^custom-[a-z0-9-]{1,40}$/.test(id)) {
      storeThemeId(id);
      setThemeId(id);
      applyThemeToDom(id);
      return;
    }
    const theme = getTheme(id);
    storeThemeId(theme.id);
    setThemeId(theme.id);
    applyThemeToDom(theme.id);
  }, []);

  return {
    themeId,
    theme: getTheme(themeId),
    setAppTheme,
    isDefault: themeId === DEFAULT_THEME_ID,
  };
}

/**
 * useThemeIcon — آیکون ماژول مطابق تم فعال.
 * نمونه: const WalletIcon = useThemeIcon("wallet", Wallet);
 */
export function useThemeIcon(moduleId: string, fallback: LucideIcon): LucideIcon {
  const { themeId } = useAppTheme();
  return React.useMemo(
    () => getThemeIcon(themeId, moduleId, fallback),
    [themeId, moduleId, fallback]
  );
}

/* ============================================================
 * v16 — تم پیش‌فرض پلتفرم (کنترل سوپرادمین)
 * ============================================================
 * applyPlatformTheme: اعمال تمِ انتخاب‌شدهٔ سوپرادمین برای کاربرِ بدونِ
 * انتخاب شخصی. برخلاف setAppTheme، پرچم «انتخاب صریح کاربر» را نمی‌نویسد
 * تا بعدها اگر کاربر شخصاً تمی برگزید، اولویتش محفوظ بماند.
 * شناسهٔ قدیمی/نامعتبر به‌صورت خودکار به تم پیش‌فرض برمی‌گردد (getTheme → teal).
 */
export function applyPlatformTheme(id: string): void {
  if (typeof window === "undefined") return;
  const theme = getTheme(id);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    /* private mode */
  }
  applyThemeToDom(theme.id);
  window.dispatchEvent(new CustomEvent<string>(THEME_CHANGE_EVENT, { detail: theme.id }));
}
