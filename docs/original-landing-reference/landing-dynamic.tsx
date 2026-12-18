"use client";

/**
 * LandingDynamic — صفحه فرود Rental OS (طراحی جدید «میز عملیات»)
 * ============================================================
 * سیستم‌عامل مدیریت شرکت‌های اجاره تجهیزات.
 *
 * زبان بصری این نسخه (متفاوت از لندینگ قبلی):
 *  - تم روشنِ ثابت (سفید / slate-50) با ریتم سفید↔خاکستری بین سکشن‌ها
 *  - رنگ امضا: teal-600 (#0d9488) + لهجه amber-500 + خنثی‌های slate
 *  - تیترهای ادیتوریالی (eyebrow + عنوان در یک ستون، توضیح در ستون دیگر)
 *  - هیرو با مش گرادیانتِ متحرکِ CSS (بدون هیچ تصویر) + ماکاپ CSS
 *  - نوار آمار تیره (slate-900) با شمارنده‌های متحرک
 *  - نمایش تعاملیِ «سودآوری هر دستگاه» به شکل کنسول داشبورد تیره
 *  - انیمیشن‌های Framer Motion فقط transform/opacity، حداکثر ۰٫۴ ثانیه،
 *    viewport={{ once: true, margin: "-80px" }}
 *
 * نکته یکپارچگی: سکشن هیرو id="hero" دارد — SeoHeroGate با دیدن همین
 * id، محتوای SEO سرور-رندرشده را از دید کاربر پنهان می‌کند.
 */

import * as React from "react";
import Image from "next/image";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  ArrowLeft,
  Play,
  ShieldCheck,
  Timer,
  Headset,
  LogIn,
  Menu,
  X,
  Loader2,
  TrendingUp,
  CalendarX2,
  FileSearch,
  AlarmClockOff,
  Banknote,
  QrCode,
  CalendarRange,
  FileSignature,
  Wallet,
  Camera,
  Wrench,
  Users,
  Network,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  HardHat,
  Clapperboard,
  Tent,
  Stethoscope,
  Plug,
  Quote,
  Star,
  Sparkles,
  ChevronLeft,
  Check,
  Boxes,
  Gauge,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toPersianDigits, getCurrentJalaliYear } from "@/lib/persian";
import { AnimatedCounter } from "@/components/ux/motion-primitives";
import { BrandMark } from "@/components/brand/brand-mark";
import { useBranding } from "@/hooks/use-branding";
// FIX(v3-audit#5): بج امتیاز گوگل مپ — قبلاً هیچ‌جا رندر نمی‌شد (کامپوننت یتیم).
// حالا در فوتر لندینگ + سرتیتر بخش نظرات مشتریان نمایش داده می‌شود تا
// «امتیاز قابل‌مشاهده در صفحه» برای ستارهٔ نتایج گوگل فراهم شود.
import { GoogleReviewsBadgeClient } from "@/components/google-reviews-badge-client";
import type { ViewType } from "./_marketing-shell";

/* ============================================================
 * رابط عمومی — همان امضای قبلی (app-shell همین را رندر می‌کند)
 * ============================================================ */

export interface LandingDynamicProps {
  onTrialCreate: () => void | Promise<void>;
  onDemoAccess: () => void | Promise<void>;
  onLogin: () => void;
  onNavigate?: (v: ViewType) => void;
  loadingTrial?: boolean;
  loadingDemo?: boolean;
  isLoggedIn?: boolean;
}

/* ============================================================
 * ابزارک‌های مشترک
 * ============================================================ */

/** تبدیل عدد/رشته به رقم فارسی */
const fa = (n: number | string): string => toPersianDigits(n);

/** اعشار فارسی (۱٫۲ به‌جای 1.2) */
const faDecimal = (n: number, digits = 1): string =>
  fa(n.toFixed(digits)).replace(".", "٫");

const EASE: [number, number, number, number] = [0.21, 0.7, 0.35, 1];

/** ظاهرشدن هنگام اسکرول — فقط transform/opacity، ≤۰٫۴s، یک‌بار */
function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.4, delay, ease: EASE }} className={className} >
      {children}
    </motion.div>
  );
}

/** ظاهرشدن زنجیره‌ای فرزندان */
function Stagger({
  children,
  className,
  stagger = 0.07,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }} variants={{ hidden: {}, show: { transition: { staggerChildren: stagger } } }} >
      {children}
    </motion.div>
  );
}

function StaggerItem({
  children,
  className,
  y = 22,
}: {
  children: React.ReactNode;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y },
        show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** تیتر ادیتوریالی بخش — عنوان در یک سو، توضیح در سوی دیگر */
function SectionHeader({
  eyebrow,
  title,
  description,
  align = "split",
  dark = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "split" | "center";
  dark?: boolean;
}) {
  if (align === "center") {
    return (
      <div className="mx-auto max-w-3xl text-center">
        <Reveal>
          <span
            className={`inline-flex items-center gap-2 text-xs font-bold tracking-wide ${
              dark ? "text-amber-400" : "text-teal-600"
            }`}
          >
            <span className={`h-1 w-6 rounded-full ${dark ? "bg-amber-400" : "bg-amber-500"}`} aria-hidden="true" />
            {eyebrow}
          </span>
        </Reveal>
        <Reveal delay={0.06}>
          <h2
            className={`mt-4 text-3xl font-extrabold leading-[1.25] tracking-tight sm:text-4xl ${
              dark ? "text-white" : "text-slate-900"
            }`}
          >
            {title}
          </h2>
        </Reveal>
        {description && (
          <Reveal delay={0.12}>
            <p
              className={`mt-4 text-base leading-relaxed sm:text-lg ${
                dark ? "text-teal-50/75" : "text-slate-600"
              }`}
            >
              {description}
            </p>
          </Reveal>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <Reveal>
          <span
            className={`inline-flex items-center gap-2 text-xs font-bold tracking-wide ${
              dark ? "text-amber-400" : "text-teal-600"
            }`}
          >
            <span className={`h-1 w-6 rounded-full ${dark ? "bg-amber-400" : "bg-amber-500"}`} aria-hidden="true" />
            {eyebrow}
          </span>
        </Reveal>
        <Reveal delay={0.06}>
          <h2
            className={`mt-4 text-3xl font-extrabold leading-[1.25] tracking-tight sm:text-4xl ${
              dark ? "text-white" : "text-slate-900"
            }`}
          >
            {title}
          </h2>
        </Reveal>
      </div>
      {description && (
        <Reveal delay={0.12} className="lg:pb-1.5">
          <p
            className={`max-w-md text-sm leading-relaxed sm:text-base ${
              dark ? "text-teal-50/70" : "text-slate-600"
            } lg:text-left`}
          >
            {description}
          </p>
        </Reveal>
      )}
    </div>
  );
}

/* ============================================================
 * داده‌های ثابت صفحه — دامنه اجاره تجهیزات
 * ============================================================ */

const HERO_TRUST: { icon: LucideIcon; label: string }[] = [
  { icon: ShieldCheck, label: "بدون نیاز به کارت بانکی" },
  { icon: Timer, label: "راه‌اندازی ۱۰ دقیقه‌ای" },
  { icon: Headset, label: "پشتیبانی فارسی" },
];

const LANDING_STATS: {
  value: number;
  suffix: string;
  label: string;
  format: (n: number) => string;
}[] = [
  {
    value: 500,
    suffix: "+",
    label: "تجهیز تحت مدیریت",
    format: (n) => fa(n),
  },
  {
    value: 98,
    suffix: "٪",
    label: "تمدید اشتراک",
    format: (n) => fa(n),
  },
  {
    value: 40,
    suffix: "٪",
    label: "کاهش دیرکرد بازگشت تجهیزات",
    format: (n) => fa(n),
  },
];

const PAIN_POINTS: {
  icon: LucideIcon;
  num: string;
  title: string;
  desc: string;
  tag: string;
}[] = [
  {
    icon: CalendarX2,
    num: "۰۱",
    title: "رزرو تکراری و تداخل",
    desc: "دو مشتری برای یک دستگاه در یک تاریخ رزرو می‌کنند؛ اعتبار شما مقابل هر دو می‌سوزد و یکی از دست می‌رود.",
    tag: "بدون تقویم موجودی",
  },
  {
    icon: FileSearch,
    num: "۰۲",
    title: "قراردادهای گم‌شده",
    desc: "قرارداد کاغذی در کابینت و عکس‌های تحویل در گوشی یکی از کارمندان؛ سررسید ودیعه و چک دیگر خبری از کسی نمی‌دهد.",
    tag: "بدون آرشیو دیجیتال",
  },
  {
    icon: AlarmClockOff,
    num: "۰۳",
    title: "دیرکرد بدون پیگیری",
    desc: "مشتری پنج روز دیرتر تحویل می‌دهد؛ دیرکرد محاسبه نمی‌شود، پیگیری یاد کسی نمی‌افتد و درآمد همان‌جا می‌ماند.",
    tag: "درآمد از دست رفته",
  },
  {
    icon: Banknote,
    num: "۰۴",
    title: "سرمایه‌ی خوابیده",
    desc: "نیمی از تجهیزات شما بی‌کار مانده و شما خبر ندارید؛ چون گزارش سودآوری هر دستگاه وجود ندارد.",
    tag: "بازگشت سرمایه نامعلوم",
  },
];

const MODULES: {
  icon: LucideIcon;
  title: string;
  desc: string;
  chips: string[];
  featured?: boolean;
}[] = [
  {
    icon: QrCode,
    title: "مدیریت تجهیزات",
    desc: "ثبت هر دستگاه با QR، شماره سریال، تصویر و مشخصات فنی؛ موقعیت و وضعیت لحظه‌ای هر تجهیز همیشه مشخص است.",
    chips: ["QR", "سریال", "تصویر", "انبار"],
    featured: true,
  },
  {
    icon: CalendarRange,
    title: "رزرو و تقویم موجودی",
    desc: "تقویم یکپارچه موجودی؛ رزرو تکراری عملاً غیرممکن می‌شود و تاریخ‌های آزاد برای فروش بیشتر دیده می‌شوند.",
    chips: ["تقویم", "ضدتداخل"],
  },
  {
    icon: FileSignature,
    title: "قرارداد دیجیتال",
    desc: "قرارداد استاندارد اجاره با امضای دیجیتال، ثبت ودیعه، تعهدات و سررسیدها — همه‌چیز آرشیو و قابل جستجو.",
    chips: ["امضا", "ودیعه", "تعهدات"],
  },
  {
    icon: Wallet,
    title: "مالی و تسویه",
    desc: "اجاره‌بها، دیرکرد، خسارت و کسری به‌صورت خودکار محاسبه و در تسویه‌حساب همان قرارداد اعمال می‌شود.",
    chips: ["اجاره‌بها", "دیرکرد", "خسارت"],
  },
  {
    icon: Camera,
    title: "تحویل و بازگشت",
    desc: "چک‌لیست تحویل با ثبت عکس قبل و بعد؛ گزارش آسیب شفاف و بدون اختلاف با مشتری، از همان لحظه اول.",
    chips: ["ثبت عکس", "گزارش آسیب"],
  },
  {
    icon: Wrench,
    title: "تعمیرات و سرویس دوره‌ای",
    desc: "یادآوری سرویس‌های دوره‌ای، ثبت هزینه تعمیرات و دیدن اثر واقعی‌شان بر سود هر دستگاه.",
    chips: ["یادآوری", "هزینه‌ها"],
  },
  {
    icon: Users,
    title: "مشتریان و اعتبار",
    desc: "پروفایل هر مشتری با سابقه اجاره، سابقه خسارت و امتیاز اعتبار؛ تصمیم‌های آگاهانه‌تر برای ودیعه.",
    chips: ["سابقه", "امتیاز اعتبار"],
  },
  {
    icon: TrendingUp,
    title: "سودآوری هر دستگاه",
    desc: "درآمد، هزینه و بازگشت سرمایه هر دستگاه جداگانه؛ بفهمید کدام تجهیز آب می‌خورد و کدام فقط جا گرفته است.",
    chips: ["ROI", "بازگشت سرمایه"],
    featured: true,
  },
  {
    icon: Network,
    title: "چند شعبه و انتقال تجهیزات",
    desc: "موجودی مشترک بین شعب، انتقال بین‌شعبه با تاریخ و مقصد، و گزارش تفکیکی هر شعبه — همه در یک حساب.",
    chips: ["انتقال", "گزارش شعبه"],
  },
];

/* ============================================================
 * ⭐ داده‌های بخش سودآوری هر دستگاه (ویترین قاتل)
 * ============================================================ */

interface RoiAsset {
  id: string;
  name: string;
  serial: string;
  purchase: string;
  monthly: string;
  roi: number; // درصد بازگشت سرمایه سالانه
  payback: string; // تخمین بازگشت سرمایه
  paybackProgress: number; // درصد بازگشت تا امروز (برای میله)
  utilization: number; // درصد اشغال ماه
  status: "فعال" | "کم‌بازده";
  insight: string;
  action: string;
}

const ROI_ASSETS: RoiAsset[] = [
  {
    id: "gen",
    name: "ژنراتور ۱",
    serial: "G-1001",
    purchase: "۸۰۰ میلیون تومان",
    monthly: "۷۰ میلیون تومان",
    roi: 105,
    payback: "حدود ۱۱ ماه",
    paybackProgress: 78,
    utilization: 86,
    status: "فعال",
    insight:
      "۸۶٪ روزهای ماه در اجاره است و با همین روند، کل ارزش خریدش در کمتر از یک سال برمی‌گردد — ستون درآمدی ناوگان شما.",
    action: "ظرفیت اجاره را همین‌جا نگه دارید؛ این دستگاه پول‌ساز است.",
  },
  {
    id: "lift",
    name: "بالابر ۲",
    serial: "L-1802",
    purchase: "۱٫۲ میلیارد تومان",
    monthly: "۱۵ میلیون تومان",
    roi: 15,
    payback: "۶٫۷ سال",
    paybackProgress: 12,
    utilization: 28,
    status: "کم‌بازده",
    insight:
      "فقط ۲۸٪ ماه کار می‌کند و بازگشت سرمایه‌اش ۶٫۷ سال طول می‌کشد — بیشترین سرمایه‌ی خوابیده‌ی ناوگان شما همین‌جاست.",
    action: "نرخ اجاره را اصلاح، به شعبه پرتقاضاتر منتقل یا بفروشید.",
  },
  {
    id: "comp",
    name: "کمپرسور ۳",
    serial: "C-5003",
    purchase: "۵۰۰ میلیون تومان",
    monthly: "۵۵ میلیون تومان",
    roi: 132,
    payback: "حدود ۹ ماه",
    paybackProgress: 85,
    utilization: 91,
    status: "فعال",
    insight:
      "بازگشت سرمایه ۱۳۲٪ در سال؛ تقاضا بیش از عرضه است و صف مشتری دارند — اینجا جای خرید دستگاه دوم است.",
    action: "دستگاه دوم همین مدل را به ناوگان اضافه کنید.",
  },
];

const TARGET_CUSTOMERS: {
  icon: LucideIcon;
  title: string;
  items: string;
}[] = [
  {
    icon: HardHat,
    title: "ماشین‌آلات ساختمانی و صنعتی",
    items: "بیل مکانیکی، لیفتراک، بوم بتنی، داربست و کلایمر",
  },
  {
    icon: Clapperboard,
    title: "دوربین و نورپردازی فیلم‌برداری",
    items: "دوربین سینمایی، لنز، نور، گیمبال و سیستم صدا",
  },
  {
    icon: Tent,
    title: "تجهیزات مجالس و نمایشگاه",
    items: "ست صندلی، بوفه، سرپوش، سیستم صوتی و دکور",
  },
  {
    icon: Stethoscope,
    title: "تجهیزات پزشکی",
    items: "تخت بیمارستان، مونیتور علائم حیاتی، اکسیژن‌ساز",
  },
  {
    icon: Plug,
    title: "ژنراتور و کمپرسور",
    items: "ژنراتور صنعتی و ساختمانی، کمپرسور باد و دیزل",
  },
];

const PRICING_TEASER: {
  name: string;
  price: string;
  note: string;
  desc: string;
  features: string[];
  popular?: boolean;
}[] = [
  {
    name: "شروع",
    price: "۱٫۹",
    note: "میلیون تومان / ماه",
    desc: "برای دیجیتال‌کردن ناوگان کوچک",
    // FIX(HUNTER-4): تعداد تجهیز با منبع واحد plans.ts هم‌راستا شد — پلن شروع
    // maxEquipment=۵۰ است؛ قبلاً «تا ۳۰ دستگاه» وعده داده می‌شد (کم‌فروشی).
    features: ["تا ۵۰ دستگاه و ۲ کاربر", "رزرو، قرارداد و مالی", "پشتیبانی ایمیلی"],
  },
  {
    name: "رشد",
    price: "۳٫۹",
    note: "میلیون تومان / ماه",
    desc: "انتخاب اکثر شرکت‌های اجاره‌ای",
    features: [
      // FIX(HUNTER-4): هم‌راستا با plans.ts — پلن رشد maxEquipment=۲۵۰ و maxUsers=۵
      // است؛ قبلاً «۱۵۰ دستگاه و ۸ کاربر» بود (تجهیز کم‌فروشی، کاربر بیش‌ازحد وعده).
      "تا ۲۵۰ دستگاه و ۵ کاربر",
      "همه ۹ ماژول + قرارداد دیجیتال",
      "گزارش سودآوری هر دستگاه",
    ],
    popular: true,
  },
  {
    name: "سازمانی",
    price: "۷٫۹",
    note: "میلیون تومان / ماه",
    desc: "برای ناوگان بزرگ و چند شعبه",
    features: [
      // FIX(HUNTER-4): ادعای «نامحدود» نادرست بود — plans.ts: سازمانی =
      // ۱٬۰۰۰ تجهیز + ۱۵ کاربر (+۳ شعبه). بیش‌فروشی در صفحه عمومی لندینگ.
      "تا ۱٬۰۰۰ دستگاه و ۱۵ کاربر",
      "چند شعبه و انتقال تجهیزات",
      "گزارش‌های پیشرفته و API",
    ],
  },
  {
    name: "اختصاصی",
    price: "از ۱۴٫۹",
    note: "میلیون تومان / ماه",
    desc: "استقرار و ماژول اختصاصی",
    features: ["استقرار و SLA اختصاصی", "ماژول سفارشی برای گردش‌کار شما", "مدیر موفقیت اختصاصی"],
  },
];

const TESTIMONIALS: {
  quote: string;
  name: string;
  role: string;
  org: string;
  initials: string;
  avatarClass: string;
  meta: string;
}[] = [
  {
    quote:
      "قبلاً تداخل رزروها را با تماس تلفنی و اسم‌نویسی حل می‌کردیم و هر ماه یک سوءتفاهم داشتیم. حالا تقویم موجودی همه‌چیز را جلوی چشم همه است؛ تداخل رزرو عملاً صفر شده و دیرکرد ماهانه حدود ۴۰٪ افت کرده.",
    name: "رضا کاظمی",
    role: "مدیرعامل",
    org: "شرکت اجاره ماشین‌آلات ساختمانی — تهران",
    initials: "رک",
    avatarClass: "bg-teal-600 text-white",
    meta: "۴۸ دستگاه · ۳ شعبه",
  },
  {
    quote:
      "چک‌لیست عکس قبل و بعد از تحویل، اختلاف‌های همیشگی ما با تیم‌های تولید را تمام کرد. قرارداد دیجیتال با امضای همان‌جا روی موبایل بسته می‌شود و آرشیو پیداکردن هر قرارداد چند ثانیه طول می‌کشد، نه چند ساعت.",
    name: "سارا محمدی",
    role: "مدیر عملیات",
    org: "مجموعه اجاره تجهیزات فیلم‌برداری",
    initials: "سم",
    avatarClass: "bg-amber-500 text-white",
    meta: "۳۲۰ قلم تجهیز تصویری",
  },
  {
    quote:
      "گزارش سودآوری هر دستگاه چشمم را باز کرد؛ فهمیدم دو کمپرسور فقط جا زده‌اند و ژنراتورها صف مشتری دارند. همان دو تا را فروختم و به‌جایش ژنراتور گرفتم — این تصمیم، هزینه اشتراک چند ساله را یک‌شب برگرداند.",
    name: "قاسم نعمتی",
    role: "مالک",
    org: "اجاره ژنراتور و کمپرسور — اصفهان",
    initials: "قن",
    avatarClass: "bg-slate-800 text-white",
    meta: "۱۹ ژنراتور و کمپرسور",
  },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "چطور شروع کنم؟",
    a: "با شماره موبایل ثبت‌نام کنید — بدون کارت بانکی. اولین دستگاه و اولین رزرو را در حدود ۱۰ دقیقه ثبت می‌کنید و ۷ روز اول به‌صورت کامل رایگان است. اگر داده‌های اکسل دارید، تیم پشتیبانی منتقل‌کردن آن را رایگان انجام می‌دهد.",
  },
  {
    q: "تداخل رزرو چطور جلوگیری می‌شود؟",
    a: "موقع ثبت هر رزرو، بازه تاریخ با همه رزروهای فعال همان تجهیز مقایسه می‌شود؛ اگر هم‌پوشانی وجود داشته باشد اجازه ثبت داده نمی‌شود و تاریخ‌های آزاد پیشنهاد می‌شود. تقویم موجودی هم وضعیت هر دستگاه در هر روز را با رنگ نشان می‌دهد.",
  },
  {
    q: "قرارداد چاپی می‌خواهم، چه می‌شود؟",
    a: "قرارداد استاندارد اجاره با مشخصات طرفین، تجهیز، مبالغ و مواد تعهد، به‌صورت PDF آماده چاپ دانلود می‌شود. می‌توانید امضای دیجیتال روی سیستم بگیرید یا نسخه چاپی امضاشده را ضمیمه همان قرارداد کنید — هر دو در آرشیو با شناسه یکتا می‌مانند.",
  },
  {
    q: "داده‌های اکسل من چه می‌شود؟",
    a: "لیست تجهیزات و مشتریان را با ورود دسته‌ای از اکسل بالا می‌آورید. خروجی کامل داده‌ها (اکسل و PDF) هم بدون محدودیت و در هر لحظه در دسترس شماست — داده‌های شما متعلق به شماست.",
  },
  {
    q: "چند شعبه داریم، پشتیبانی می‌شود؟",
    a: "بله؛ موجودی بین شعب مشترک است، انتقال تجهیزات با تاریخ و مقصد ثبت می‌شود و گزارش هر شعبه به‌صورت تفکیکی دیده می‌شود. این بخش در پلن سازمانی فعال است.",
  },
  {
    q: "پشتیبانی چگونه است؟",
    a: "پشتیبانی فارسی از طریق چت و تلفن، ۲۴ ساعته و ۷ روز هفته. راهنمای گام‌به‌گام و آموزش تیم‌تان هم بخشی از استقرار است و منتقل‌کردن داده‌های اولیه را رایگان انجام می‌دهیم.",
  },
];

/* ============================================================
 * استایل‌های محلی — انیمیشن‌های CSS فقط transform
 * ============================================================ */

const LANDING_CSS = `
@keyframes ros-mesh-a { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(-48px,36px,0) scale(1.1); } }
@keyframes ros-mesh-b { 0%,100% { transform: translate3d(0,0,0) scale(1.05); } 50% { transform: translate3d(42px,-30px,0) scale(0.95); } }
@keyframes ros-mesh-c { 0%,100% { transform: translate3d(0,0,0) scale(0.95); } 50% { transform: translate3d(-30px,-42px,0) scale(1.12); } }
@keyframes ros-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
@keyframes ros-float-late { 0%,100% { transform: translateY(0); } 50% { transform: translateY(7px); } }
.ros-blob-a { animation: ros-mesh-a 16s ease-in-out infinite; will-change: transform; }
.ros-blob-b { animation: ros-mesh-b 19s ease-in-out infinite; will-change: transform; }
.ros-blob-c { animation: ros-mesh-c 22s ease-in-out infinite; will-change: transform; }
.ros-float { animation: ros-float 7s ease-in-out infinite; }
.ros-float-late { animation: ros-float-late 8.5s ease-in-out 0.8s infinite; }
@media (prefers-reduced-motion: reduce) {
  .ros-blob-a, .ros-blob-b, .ros-blob-c, .ros-float, .ros-float-late { animation: none; }
}
`;

/* ============================================================
 * نوبار
 * ============================================================ */

function LandingNavbar({
  onTrialCreate,
  onLogin,
  onNavigate,
  isLoggedIn,
}: LandingDynamicProps) {
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { branding } = useBranding();

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const navLinkClass = scrolled
    ? "rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700"
    : "rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white";

  const links = (
    <>
      <button onClick={() => scrollTo("modules")} className={navLinkClass}>
        امکانات
      </button>
      <button onClick={() => scrollTo("roi")} className={navLinkClass}>
        سودآوری دستگاه‌ها
      </button>
      <button
        onClick={() => {
          setMenuOpen(false);
          onNavigate?.("pricing");
        }}
        className={navLinkClass}
      >
        قیمت‌گذاری
      </button>
      <button
        onClick={() => {
          setMenuOpen(false);
          onNavigate?.("blog");
        }}
        className={`${navLinkClass} hidden lg:inline-flex`}
      >
        وبلاگ
      </button>
      <button
        onClick={() => {
          setMenuOpen(false);
          onNavigate?.("support");
        }}
        className={`${navLinkClass} hidden lg:inline-flex`}
      >
        پشتیبانی
      </button>
    </>
  );

  const actions = (
    <>
      {isLoggedIn ? (
        <Button size="sm" className="bg-teal-600 text-white shadow-sm shadow-teal-600/30 hover:bg-teal-700" onClick={() => onNavigate?.("app")} >
          ورود به پنل
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
      ) : (
        <>
          <Button
            variant="ghost"
            size="sm"
            className={scrolled ? "text-slate-600 hover:bg-teal-50 hover:text-teal-700" : "text-slate-200 hover:bg-white/10 hover:text-white"}
            onClick={() => {
              setMenuOpen(false);
              onLogin?.();
            }}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            ورود کاربران
          </Button>
          <Button
            size="sm"
            className="bg-teal-600 text-white shadow-sm shadow-teal-600/30 hover:bg-teal-700"
            onClick={() => {
              setMenuOpen(false);
              onTrialCreate?.();
            }}
          >
            شروع رایگان
          </Button>
        </>
      )}
    </>
  );

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? "border-b border-slate-200/80 bg-white/90 shadow-sm shadow-slate-900/[0.03] backdrop-blur-md"
          : "border-b border-white/10 bg-slate-950/35 backdrop-blur-md"
      }`}
    >
      <div className={`mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 ${scrolled ? "" : "lg:px-8"}`}>
        {/* برند */}
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="group flex shrink-0 items-center gap-2.5" aria-label={`${branding.appName} — بازگشت به بالای صفحه`} >
          <span className="transition-transform duration-300 group-hover:scale-105">
            <BrandMark className="h-9 w-9 rounded-xl shadow-md shadow-black/30 ring-1 ring-white/20" logoUrl={branding.logoUrl} appName={branding.appName} />
          </span>
          <span className="flex flex-col items-start leading-tight">
            <span className={`text-base font-extrabold tracking-tight ${scrolled ? "text-slate-900" : "text-white"}`}>
              {branding.appName}
            </span>
            <span className={`hidden text-[10px] font-medium sm:block ${scrolled ? "text-slate-500" : "text-slate-300"}`}>
              سیستم‌عامل اجاره تجهیزات
            </span>
          </span>
        </button>

        {/* لینک‌های دسکتاپ */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="ناوبری اصلی">
          {links}
        </nav>

        {/* اکشن‌های دسکتاپ */}
        <div className="hidden items-center gap-2 md:flex">{actions}</div>

        {/* دکمه منوی موبایل */}
        <button className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors md:hidden ${scrolled ? "border-slate-200 text-slate-700 hover:bg-teal-50" : "border-white/25 text-white hover:bg-white/10"}`} onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-label={menuOpen ? "بستن منو" : "بازکردن منو"}>
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* منوی موبایل */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav key="mobile-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }} className="border-t border-white/10 bg-slate-950/95 px-4 pb-4 pt-2 shadow-lg shadow-black/20 backdrop-blur-md md:hidden" aria-label="ناوبری موبایل">
            <div className="flex flex-col items-stretch gap-1">
              {links}
              <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                {actions}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ============================================================
 * هیرو — مش گرادیانت متحرک + ماکاپ CSS (بدون تصویر)
 * ============================================================ */

/** سلول‌های تقویم موجودی ماکاپ: r=رزرو f=آزاد m=تعمیر */
const CAL_CELLS: ("r" | "f" | "m")[] = [
  "f", "f", "r", "r", "r", "f", "m",
  "r", "r", "f", "f", "r", "r", "r",
];

/* ============================================================
 * هیرو سینمایی — تصویر تمام‌صفحه + پوشش تیره + کارت‌های شیشه‌ای
 * FIX(v4-hero): درخواست مالک — هیرو باید «عکس جذاب» داشته باشد؛
 * تصویر سینمایی دکل تجهیزات (شفق ماهی/آمبر) + دکمه ورود کنار CTAها.
 * ============================================================ */

function HeroSection({
  onTrialCreate,
  onDemoAccess,
  onLogin,
  loadingTrial,
  loadingDemo,
  isLoggedIn,
  onNavigate,
}: LandingDynamicProps) {
  return (
    <section id="hero" aria-labelledby="hero-title" className="relative overflow-hidden bg-slate-950">
      {/* تصویر سینمایی تمام‌صفحه */}
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src="/images/landing-hero-cinematic.avif"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* پوشش‌های لایه‌لایه: تیره‌تر سمت متن (راست در RTL) */}
        <div className="absolute inset-0 bg-gradient-to-l from-slate-950/95 via-slate-950/60 to-slate-950/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/45" />
        {/* شبکه ظریف روشن */}
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(to_left,rgba(255,255,255,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,black,transparent)]" />
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-24 pt-16 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24">
        {/* متن هیرو (راست در RTL) */}
        <div className="max-w-2xl">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-teal-100 shadow-sm backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              برای شرکت‌های اجاره تجهیزات ایران
            </span>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 id="hero-title" className="mt-6 text-4xl font-extrabold leading-[1.18] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
              سیستم‌عامل مدیریت
              <br />
              <span className="relative inline-block bg-gradient-to-l from-teal-300 via-teal-400 to-amber-400 bg-clip-text text-transparent">
                اجاره تجهیزات
                <span aria-hidden="true" className="absolute -bottom-1.5 right-0 h-1.5 w-full rounded-full bg-gradient-to-l from-amber-400/80 to-teal-400/50" />
              </span>
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              جایگزین اکسل، تماس‌های تلفنی و قراردادهای چاپی — رزرو، قرارداد
              دیجیتال، تحویل، تسویه و گزارش سودآوری همه‌ی دستگاه‌هایتان در یک
              سیستم‌عامل واحد؛ قابل استفاده از موبایل و دسکتاپ.
            </p>
          </Reveal>

          {/* بج امتیاز گوگل — اثبات اجتماعی زیر تیتر (اگر فعال باشد) */}
          <Reveal delay={0.2}>
            <div className="mt-6">
              <GoogleReviewsBadgeClient variant="hero" />
            </div>
          </Reveal>

          <Reveal delay={0.26}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
              {/* CTA اصلی */}
              <Button
                size="lg"
                disabled={loadingTrial}
                onClick={() =>
                  isLoggedIn ? onNavigate?.("app") : onTrialCreate?.()
                }
                className="h-12 rounded-xl bg-gradient-to-l from-teal-500 to-teal-600 px-7 text-base font-bold text-white shadow-xl shadow-teal-500/30 ring-1 ring-white/20 transition-all hover:-translate-y-0.5 hover:from-teal-400 hover:to-teal-500 hover:shadow-2xl hover:shadow-teal-400/40 sm:px-8"
              >
                {loadingTrial && (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                )}
                {isLoggedIn ? "ورود به پنل کاربری" : "شروع ۷ روز تست رایگان"}
                {!loadingTrial && (
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                )}
              </Button>
              {/* دمو */}
              <Button size="lg" variant="ghost" disabled={loadingDemo} onClick={() => onDemoAccess?.()} className="h-12 rounded-xl border border-white/25 bg-white/10 px-7 text-base font-bold text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/20 sm:px-8">
                {loadingDemo ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-5 w-5" aria-hidden="true" />
                )}
                مشاهده دمو
              </Button>
              {/* FIX(v4-hero): دکمه ورود — مثل نرم‌افزار حسابداری، کنار دکمه‌های هیرو */}
              {isLoggedIn ? null : (
                <Button
                  size="lg"
                  variant="ghost"
                  onClick={() => onLogin?.()}
                  className="h-12 rounded-xl px-6 text-base font-bold text-teal-200 transition-all hover:-translate-y-0.5 hover:bg-teal-400/10 hover:text-teal-100"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  ورود به حساب
                </Button>
              )}
            </div>
          </Reveal>

          <Reveal delay={0.34}>
            <ul className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2.5">
              {HERO_TRUST.map((t) => (
                <li key={t.label} className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <t.icon className="h-4 w-4 text-teal-400" aria-hidden="true" />
                  {t.label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* کارت‌های شیشه‌ای شناور روی تصویر */}
        <HeroGlassCards />
      </div>
    </section>
  );
}

/** کارت‌های شیشه‌ای تیره — روی تصویر سینمایی (تقویم + اعلان‌ها) */
function HeroGlassCards() {
  return (
    <div className="relative mx-auto hidden w-full max-w-md sm:block lg:max-w-none" dir="rtl">
      {/* پنل اصلی: تقویم موجودی — شیشه تیره */}
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.3, ease: EASE }} className="relative rounded-2xl border border-white/15 bg-slate-900/55 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-5" role="img" aria-label="نمای تقویم موجودی Rental OS — وضعیت رزرو دو دستگاه در دو هفته">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-white">تقویم موجودی</p>
          <div className="flex items-center gap-3 text-[10px] font-medium text-slate-300">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-[4px] bg-teal-400" aria-hidden="true" />
              رزرو شده
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-[4px] bg-amber-400" aria-hidden="true" />
              تعمیرات
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-[4px] bg-white/25" aria-hidden="true" />
              آزاد
            </span>
          </div>
        </div>

        {[
          { name: "ژنراتور ۱۰۰ کاوا", code: "EQ-1042" },
          { name: "بالابر ۱۸ متری", code: "EQ-1087" },
        ].map((eq, rowIdx) => (
          <div key={eq.code} className={rowIdx === 0 ? "mt-4" : "mt-3"}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-100">{eq.name}</span>
              <span className="font-mono text-[10px] text-slate-400">{eq.code}</span>
            </div>
            <div className="mt-1.5 grid grid-cols-7 gap-1">
              {CAL_CELLS.slice(rowIdx * 7, rowIdx * 7 + 7).map((c, i) => (
                <span key={i} aria-hidden="true" className={`flex h-6 items-center justify-center rounded-md text-[9px] font-bold ${
                  c === "r"
                    ? "bg-teal-500 text-white shadow-sm shadow-teal-500/40"
                    : c === "m"
                      ? "bg-amber-400 text-amber-950 shadow-sm shadow-amber-400/40"
                      : "bg-white/10 text-slate-500"
                }`}>
                  {fa(i + 3)}
                </span>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-4 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2.5">
          <span className="text-[11px] font-medium text-slate-300">
            اشغال این ماه
          </span>
          <span className="text-xs font-extrabold text-teal-300">
            {fa(86)}٪
            <span className="ms-1.5 font-medium text-slate-400">از ظرفیت</span>
          </span>
        </div>
      </motion.div>

      {/* کارت شناور: قرارداد امضاشده */}
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.55, ease: EASE }} className="ros-float absolute -top-9 -left-3 w-52 rounded-xl border border-white/15 bg-slate-900/70 p-3 shadow-xl shadow-black/40 backdrop-blur-xl sm:-left-7 sm:w-56" role="img" aria-label="اعلان امضای قرارداد دیجیتال در Rental OS">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-500 text-white shadow-lg shadow-teal-500/40">
            <FileSignature className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-white">
              قرارداد CT-{fa(1024)} امضا شد
            </p>
            <p className="text-[10px] text-slate-300">
              ودیعه {fa(50)} میلیون ثبت شد
            </p>
          </div>
        </div>
      </motion.div>

      {/* کارت شناور: سود دستگاه */}
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.7, ease: EASE }} className="ros-float-late absolute -bottom-8 -right-2 w-56 rounded-xl border border-white/15 bg-slate-900/70 p-3 shadow-xl shadow-black/40 backdrop-blur-xl sm:-right-6" role="img" aria-label="گزارش سودآوری هر دستگاه در Rental OS">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-amber-950 shadow-lg shadow-amber-400/40">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-white">
              سود ژنراتر این ماه
            </p>
            <p className="text-[10px] font-bold text-teal-300">
              {fa(42)} میلیون تومان — بازده {fa(31)}٪
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================
 * نوار آمار — باند تیره با شمارنده‌های متحرک
 * ============================================================ */

function StatsBar() {
  return (
    <section aria-label="آمار Rental OS" className="relative overflow-hidden bg-slate-900">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-[12%] h-64 w-64 rounded-full bg-teal-500/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-[8%] h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-2 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:py-14 lg:px-8">
        {LANDING_STATS.map((s, i) => (
          <Reveal
            key={s.label}
            delay={i * 0.08}
            className={`text-center ${
              i > 0 ? "lg:border-r lg:border-white/10" : ""
            }`}
          >
            <p className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              <AnimatedCounter value={s.value} duration={1.8} format={s.format} />
              <span className="text-teal-400">{s.suffix}</span>
            </p>
            <p className="mt-2 text-xs font-medium text-slate-400 sm:text-sm">
              {s.label}
            </p>
          </Reveal>
        ))}

        {/* پشتیبانی ۲۴/۷ — ثابت */}
        <Reveal delay={0.24} className="text-center lg:border-r lg:border-white/10">
          <p className="flex items-center justify-center gap-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            <Headset className="h-7 w-7 text-teal-400 sm:h-8 sm:w-8" aria-hidden="true" />
            {fa(24)}/{fa(7)}
          </p>
          <p className="mt-2 text-xs font-medium text-slate-400 sm:text-sm">
            پشتیبانی فارسی
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
 * بخش مسئله — «هر روز بدون Rental OS»
 * ============================================================ */

function ProblemSection() {
  return (
    <section id="problems" aria-labelledby="problems-title" className="bg-white py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="وضعیت موجود"
          title={
            <>
              هر روز بدون <span className="text-teal-600">Rental OS</span>
            </>
          }
          description="مدیریت اجاره با اکسل و دفتر و تماس تلفنی، روزی چند هزینه‌ی پنهان به شما می‌دهد؛ هزینه‌ای که در هیچ گزارشی دیده نمی‌شود."
        />

        <Stagger className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
          {PAIN_POINTS.map((p) => (
            <StaggerItem key={p.num}>
              <article className="group relative h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-900/5">
                {/* عدد شبح */}
                <span aria-hidden="true" className="absolute left-5 top-4 select-none text-5xl font-extrabold leading-none text-slate-100 transition-colors duration-300 group-hover:text-teal-50">
                  {p.num}
                </span>

                <div className="relative">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                    <p.icon className="h-5.5 w-5.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {p.title}
                  </h3>
                  <p className="mt-2.5 min-h-[3.5rem] text-sm leading-relaxed text-slate-600">
                    {p.desc}
                  </p>
                  <Badge variant="outline" className="mt-4 border-amber-200 bg-amber-50 text-[11px] text-amber-700">
                    {p.tag}
                  </Badge>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ============================================================
 * شبکه ماژول‌ها — ۹ ماژول
 * ============================================================ */

function ModulesSection() {
  return (
    <section id="modules" aria-labelledby="modules-title" className="bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="۹ ماژول یکپارچه" title="از رزرو اول تا گزارش سود — همه در یک سیستم" description="ثبت یک رزرو به‌صورت خودکار در تقویم موجودی، قرارداد، مالی و گزارش‌ها اعمال می‌شود؛ هیچ ورودی دوباره‌ای لازم نیست." />

        <Stagger className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {MODULES.map((m, i) => (
            <StaggerItem key={m.title}>
              <article
                className={`group flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/5 ${
                  m.featured
                    ? "border-teal-200 bg-gradient-to-br from-teal-50/80 to-white"
                    : "border-slate-200/80 bg-white hover:border-teal-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${
                      m.featured
                        ? "bg-teal-600 text-white shadow-md shadow-teal-600/25"
                        : "bg-teal-50 text-teal-600"
                    }`}
                  >
                    <m.icon className="h-5.5 w-5.5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-300">
                    {fa(String(i + 1).padStart(2, "0"))}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {m.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                  {m.desc}
                </p>

                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="ویژگی‌های کلیدی">
                  {m.chips.map((c) => (
                    <li
                      key={c}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        m.featured
                          ? "bg-teal-100/80 text-teal-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ============================================================
 * ⭐ نمایش تعاملی سودآوری هر دستگاه — ویترین قاتل
 * ============================================================ */

function RoiProgressBar({
  value,
  tone,
  label,
}: {
  value: number;
  tone: "teal" | "amber";
  label: string;
}) {
  const barClass =
    tone === "teal"
      ? "bg-gradient-to-l from-teal-400 to-teal-300"
      : "bg-gradient-to-l from-amber-500 to-amber-400";
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <span className="text-teal-50/70">{label}</span>
        <span className="text-white">{fa(value)}٪</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label} >
        <motion.div className={`h-full rounded-full ${barClass}`} style={{ width: `${value}%`, transformOrigin: "100% 50%" }} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.4, ease: EASE }} />
      </div>
    </div>
  );
}

function AssetRoiSection() {
  const [selectedId, setSelectedId] = React.useState<string>("lift");
  const selected = ROI_ASSETS.find((a) => a.id === selectedId) ?? ROI_ASSETS[0];

  return (
    <section id="roi" aria-labelledby="roi-title" className="bg-white py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* کنسول تیره سودآوری */}
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-800 via-teal-700 to-slate-900 shadow-2xl shadow-teal-900/25">
            {/* بافت نقطه‌ای + هاله‌ها */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:26px_26px]" />
            <div aria-hidden="true" className="pointer-events-none absolute -top-32 right-[18%] h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 left-[10%] h-80 w-80 rounded-full bg-amber-500/15 blur-3xl" />

            <div className="relative p-6 sm:p-10 lg:p-12">
              {/* سربرگ کنسول */}
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-400">
                    <span className="h-1 w-6 rounded-full bg-amber-400" aria-hidden="true" />
                    گزارش سودآوری هر دستگاه
                  </span>
                  <h2 id="roi-title" className="mt-4 text-3xl font-extrabold leading-[1.25] tracking-tight text-white sm:text-4xl">
                    سیستم به شما می‌گوید کدام دستگاه
                    <span className="text-amber-400"> سرمایه‌تان را خوابانده است</span>
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-teal-50/75 sm:text-base">
                    هر دستگاه جداگانه دیده می‌شود: ارزش خرید، درآمد ماهانه،
                    درصد اشغال و بازگشت سرمایه. روی هر ردیف بزنید تا جزئیاتش
                    را ببینید — این‌ها داده‌های نمونه‌اند، در پنل شما با
                    دستگاه‌های خودتان پر می‌شود.
                  </p>
                </div>

                {/* KPI های کوچک */}
                <div className="grid grid-cols-3 gap-3 text-center lg:pb-1">
                  {[
                    { label: "سرمایه ثبت‌شده", value: "۲٫۵ میلیارد" },
                    { label: "درآمد ماهانه", value: "۱۴۰ میلیون" },
                    { label: "دستگاه کم‌بازده", value: "۱ دستگاه" },
                  ].map((k) => (
                    <div key={k.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur-sm">
                      <p className="text-sm font-extrabold text-white sm:text-base">
                        {k.value}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-teal-50/60">
                        {k.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-10 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
                {/* جدول تعاملی */}
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm">
                  {/* سربرگ ستون‌ها (دسکتاپ) */}
                  <div className="hidden grid-cols-[1.5fr_1fr_1fr_8.5rem] gap-3 border-b border-white/10 px-5 py-3 text-[11px] font-bold text-teal-50/50 sm:grid">
                    <span>دستگاه</span>
                    <span>ارزش خرید</span>
                    <span>درآمد ماهانه</span>
                    <span className="text-center">وضعیت</span>
                  </div>

                  <ul role="list" className="divide-y divide-white/10">
                    {ROI_ASSETS.map((a) => {
                      const isActive = a.id === selectedId;
                      const lowPerf = a.status === "کم‌بازده";
                      return (
                        <li key={a.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(a.id)}
                            aria-pressed={isActive}
                            className={`grid w-full grid-cols-2 gap-x-3 gap-y-2 px-5 py-4 text-right transition-colors duration-200 sm:grid-cols-[1.5fr_1fr_1fr_8.5rem] sm:items-center ${
                              isActive ? "bg-white/10" : "hover:bg-white/5"
                            }`}
                          >
                            {/* دستگاه */}
                            <span className="flex items-center gap-3">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                  lowPerf
                                    ? "bg-amber-500/20 text-amber-400"
                                    : "bg-teal-400/20 text-teal-300"
                                }`}
                              >
                                <Boxes className="h-4.5 w-4.5" aria-hidden="true" />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-bold text-white">
                                  {a.name}
                                </span>
                                <span className="block font-mono text-[10px] text-teal-50/40">
                                  {a.serial}
                                </span>
                              </span>
                            </span>

                            {/* ارزش خرید */}
                            <span className="flex flex-col sm:block">
                              <span className="text-[10px] font-medium text-teal-50/40 sm:hidden">
                                ارزش خرید
                              </span>
                              <span className="text-sm font-semibold text-teal-50/90">
                                {a.purchase}
                              </span>
                            </span>

                            {/* درآمد ماهانه */}
                            <span className="flex flex-col sm:block">
                              <span className="text-[10px] font-medium text-teal-50/40 sm:hidden">
                                درآمد ماهانه
                              </span>
                              <span
                                className={`text-sm font-bold ${
                                  lowPerf ? "text-amber-400" : "text-teal-300"
                                }`}
                              >
                                {a.monthly}
                              </span>
                            </span>

                            {/* وضعیت */}
                            <span className="flex justify-start sm:justify-center">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                  lowPerf
                                    ? "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/40"
                                    : "bg-teal-400/15 text-teal-300 ring-1 ring-inset ring-teal-300/40"
                                }`}
                              >
                                {lowPerf ? (
                                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {a.status}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <p className="border-t border-white/10 px-5 py-3 text-[11px] leading-relaxed text-teal-50/50">
                    بازگشت سرمایه سالانه = (درآمد ماهانه × {fa(12)}) ÷ ارزش خرید
                    · با احتساب هزینه تعمیرات و سرویس، عدد واقعی دقیق‌تر می‌شود.
                  </p>
                </div>

                {/* پنل جزئیات دستگاه انتخابی */}
                <div className="relative min-h-[20rem] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm">
                  <AnimatePresence mode="wait">
                    <motion.div key={selected.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease: EASE }} className="flex h-full flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold tracking-wide text-teal-50/50">
                            جزئیات دستگاه
                          </p>
                          <h3 className="mt-1 text-xl font-extrabold text-white">
                            {selected.name}
                          </h3>
                        </div>
                        {/* نشان ROI */}
                        <span
                          className={`flex shrink-0 flex-col items-center rounded-xl px-3 py-2 ${
                            selected.status === "کم‌بازده"
                              ? "bg-amber-500/15 ring-1 ring-inset ring-amber-400/40"
                              : "bg-teal-400/15 ring-1 ring-inset ring-teal-300/40"
                          }`}
                        >
                          <span
                            className={`text-lg font-extrabold leading-none ${
                              selected.status === "کم‌بازده"
                                ? "text-amber-300"
                                : "text-teal-300"
                            }`}
                          >
                            {fa(selected.roi)}٪
                          </span>
                          <span className="mt-1 text-[9px] font-bold text-teal-50/60">
                            بازگشت سرمایه سالانه
                          </span>
                        </span>
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-teal-50/85">
                        {selected.insight}
                      </p>

                      <div className="mt-6 space-y-5">
                        <RoiProgressBar value={selected.paybackProgress} tone={selected.status === "کم‌بازده" ? "amber" : "teal"} label="بازگشت سرمایه تا امروز" />
                        <RoiProgressBar value={selected.utilization} tone={selected.status === "کم‌بازده" ? "amber" : "teal"} label="اشغال در ماه جاری" />
                        <p className="text-xs font-semibold text-teal-50/70">
                          تخمین بازگشت کامل سرمایه:{" "}
                          <span className="font-extrabold text-white">
                            {selected.payback}
                          </span>
                        </p>
                      </div>

                      <div className="mt-auto pt-6">
                        <div
                          className={`flex items-start gap-3 rounded-xl p-4 ${
                            selected.status === "کم‌بازده"
                              ? "bg-amber-500/10 ring-1 ring-inset ring-amber-400/30"
                              : "bg-teal-400/10 ring-1 ring-inset ring-teal-300/30"
                          }`}
                        >
                          <Lightbulb
                            className={`mt-0.5 h-5 w-5 shrink-0 ${
                              selected.status === "کم‌بازده"
                                ? "text-amber-400"
                                : "text-teal-300"
                            }`}
                            aria-hidden="true"
                          />
                          <p className="text-xs font-bold leading-relaxed text-white">
                            {selected.action}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <p className="mt-8 text-center text-sm font-semibold text-teal-50/70">
                گزارش سودآوری، ماژول {fa(8)} از {fa(9)} ماژول Rental OS است — و
                همین یک گزارش، تصمیم خرید بعدی شما را عوض می‌کند.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
 * نوار مشتریان هدف
 * ============================================================ */

function CustomersSection() {
  return (
    <section aria-labelledby="customers-title" className="bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader align="center" eyebrow="ساخته‌شده برای حوزه شما" title="هر حوزه اجاره تجهیزات، با گردش‌کار خودش" description="از کارگاه ساختمانی تا ست فیلم‌برداری؛ Rental OS برای همه‌ی این ناوگان‌ها طراحی شده است." />

        <Stagger className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {TARGET_CUSTOMERS.map((c) => (
            <StaggerItem key={c.title}>
              <article className="group h-full rounded-2xl border border-slate-200/80 bg-white p-4 text-center transition-all duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-900/5 sm:p-5">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 transition-colors duration-300 group-hover:bg-teal-600 group-hover:text-white">
                  <c.icon className="h-5.5 w-5.5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                  {c.title}
                </h3>
                <p className="mt-1.5 hidden text-[11px] leading-relaxed text-slate-500 sm:block">
                  {c.items}
                </p>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ============================================================
 * تیزر قیمت‌گذاری — ۴ پلن فشرده
 * ============================================================ */

function PricingTeaserSection({ onNavigate }: LandingDynamicProps) {
  return (
    <section id="pricing" aria-labelledby="pricing-teaser-title" className="bg-white py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="تعرفه شفاف" title="بدون هزینه راه‌اندازی، بدون قرارداد بلندمدت" description="هر زمان خواستید ارتقا بگیرید یا پلن را تغییر دهید. جزئیات کامل و مقایسه پلن‌ها در صفحه قیمت‌گذاری." />

        <Stagger className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {PRICING_TEASER.map((p) => (
            <StaggerItem key={p.name} className="h-full">
              <article
                className={`relative flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${
                  p.popular
                    ? "border-teal-500 bg-white shadow-xl shadow-teal-600/10 ring-2 ring-teal-600/20"
                    : "border-slate-200/80 bg-white hover:border-teal-200 hover:shadow-lg hover:shadow-teal-900/5"
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-extrabold text-white shadow-md shadow-amber-500/30">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    پیشنهاد ویژه
                  </span>
                )}

                <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                <p className="mt-1 min-h-[2.5rem] text-xs leading-relaxed text-slate-500">
                  {p.desc}
                </p>

                <p className="mt-5 flex items-baseline gap-1.5">
                  <span
                    className={`text-3xl font-extrabold tracking-tight ${
                      p.popular ? "text-teal-600" : "text-slate-900"
                    }`}
                  >
                    {p.price}
                  </span>
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {p.note}
                </p>

                <ul className="mt-5 flex-1 space-y-2" aria-label="خلاصه پلن">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </article>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.1}>
          <div className="mt-10 flex justify-center">
            <Button size="lg" variant="outline" onClick={() => onNavigate?.("pricing")} className="h-12 rounded-xl border-teal-300 bg-white px-8 text-base font-bold text-teal-700 transition-all hover:-translate-y-0.5 hover:bg-teal-50">
              مشاهده تعرفه کامل
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
 * نظرات مشتریان
 * ============================================================ */

function TestimonialsSection() {
  return (
    <section aria-labelledby="testimonials-title" className="bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader align="center" eyebrow="از زبان مشتریان" title="شرکت‌هایی که ناوگان‌شان را Rental OS سپردند" />

        {/* FIX(v3-audit#5): بج امتیاز گوگل مپ کنار نظرات — امتیاز واقعی و قابل‌مشاهده
            در همان صفحه‌ای که schema آن را اعلام می‌کند (شرط ستارهٔ SERP) */}
        <div className="mt-4 flex justify-center">
          <GoogleReviewsBadgeClient />
        </div>

        <Stagger className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-5">
          {TESTIMONIALS.map((t) => (
            <StaggerItem key={t.name} className="h-full">
              <figure className="relative flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/5">
                <Quote className="absolute left-5 top-5 h-8 w-8 text-teal-100" aria-hidden="true" />

                <div className="flex items-center gap-1" aria-label={`امتیاز ${fa(5)} از ${fa(5)}`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  ))}
                </div>

                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">
                  «{t.quote}»
                </blockquote>

                <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${t.avatarClass}`} aria-hidden="true">
                    {t.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {t.name}
                      <span className="ms-1.5 text-[11px] font-medium text-slate-500">
                        {t.role}
                      </span>
                    </p>
                    <p className="truncate text-xs text-slate-500">{t.org}</p>
                  </div>
                </figcaption>

                <Badge variant="outline" className="mt-4 w-fit border-teal-200 bg-teal-50 text-[10px] text-teal-700">
                  {t.meta}
                </Badge>
              </figure>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ============================================================
 * پرسش‌های پرتکرار
 * ============================================================ */

function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-white py-20 sm:py-24">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader align="center" eyebrow="پرسش‌های پرتکرار" title="هر چه قبل از شروع باید بدانید" description="پاسخ سؤال‌تان را پیدا نکردید؟ تیم پشتیبانی فارسی ما ۲۴/۷ پاسخگوی شماست." />

        <Reveal delay={0.08} className="mx-auto mt-10 max-w-3xl">
          <Accordion type="single" collapsible className="rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]">
            {FAQS.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`} className="border-b border-slate-100 last:border-b-0">
                <AccordionTrigger className="px-5 py-4 text-right text-sm font-bold text-slate-800 transition-colors hover:text-teal-700 hover:no-underline [&>svg]:ms-auto">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="px-5 pb-5 text-sm leading-relaxed text-slate-600">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
 * CTA پایانی
 * ============================================================ */

function FinalCtaSection({
  onTrialCreate,
  onDemoAccess,
  onNavigate,
  loadingTrial,
  loadingDemo,
  isLoggedIn,
}: LandingDynamicProps) {
  return (
    <section aria-labelledby="final-cta-title" className="relative overflow-hidden bg-slate-50 py-20 sm:py-24">
      {/* هاله‌های ملایم پس‌زمینه */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-[20%] h-72 w-72 rounded-full bg-teal-200/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-[15%] h-72 w-72 rounded-full bg-amber-200/40 blur-3xl" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] px-6 py-14 text-center shadow-2xl shadow-slate-900/40 ring-1 ring-slate-900/10 sm:px-12 lg:py-16">
            {/* تصویر سینمایی انبار تجهیزات — پس‌زمینه CTA (v4) */}
            <div aria-hidden="true" className="absolute inset-0">
              <Image
                src="/images/cta-warehouse.avif"
                alt=""
                fill
                loading="lazy"
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-teal-950/95 via-teal-900/85 to-slate-950/90" />
            </div>

            {/* بافت نقطه‌ای */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:24px_24px]" />
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-[12%] h-64 w-64 rounded-full bg-teal-400/25 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-[10%] h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-bold text-teal-50 backdrop-blur-sm">
                <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                راه‌اندازی ۱۰ دقیقه‌ای
              </span>

              <h2 id="final-cta-title" className="mx-auto mt-6 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                ۷ روز رایگان، بدون کارت بانکی
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-teal-50/85 sm:text-lg">
                همین امروز اولین دستگاه را ثبت کنید و فردا قرارداد دیجیتال
                اول را امضا کنید. ناوگان شما بعد از این، همان‌جا می‌ماند —
                با خروجی کامل داده در هر لحظه.
              </p>

              <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <Button
                  size="lg"
                  disabled={loadingTrial}
                  onClick={() =>
                    isLoggedIn ? onNavigate?.("app") : onTrialCreate?.()
                  }
                  className="h-12 rounded-xl bg-white px-8 text-base font-bold text-teal-700 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-teal-50"
                >
                  {loadingTrial && (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  )}
                  {isLoggedIn ? "ورود به پنل" : "شروع ۷ روز تست رایگان"}
                  {!loadingTrial && (
                    <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                  )}
                </Button>
                <Button size="lg" variant="ghost" disabled={loadingDemo} onClick={() => onDemoAccess?.()} className="h-12 rounded-xl border border-white/30 px-8 text-base font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-white/10">
                  {loadingDemo ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5" aria-hidden="true" />
                  )}
                  مشاهده دمو
                </Button>
              </div>

              <p className="mt-6 text-xs text-teal-50/70">
                بدون نیاز به کارت بانکی · پشتیبانی فارسی ۲۴/۷ · خروجی داده
                همیشه در دسترس شما
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
 * فوتر مینیمال
 * ============================================================ */

function LandingFooter({ onNavigate }: { onNavigate?: (v: ViewType) => void }) {
  const { branding } = useBranding();
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" logoUrl={branding.logoUrl} appName={branding.appName} />
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-extrabold text-slate-900">
                {branding.appName}
              </span>
              <span className="text-[11px] text-slate-500">
                سیستم‌عامل مدیریت شرکت‌های اجاره تجهیزات
              </span>
            </div>
          </div>

          {/* FIX(v3-audit#5): بج امتیاز گوگل مپ در فوتر — اثبات اجتماعی + شرط
              نمایش امتیاز قابل‌مشاهده برای ستارهٔ نتایج گوگل */}
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
            <GoogleReviewsBadgeClient />
            <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2" aria-label="فوتر">
              <button onClick={() => onNavigate?.("pricing")} className="text-xs font-medium text-slate-500 transition-colors hover:text-teal-700">
                قیمت‌گذاری
              </button>
              <button onClick={() => onNavigate?.("blog")} className="text-xs font-medium text-slate-500 transition-colors hover:text-teal-700">
                وبلاگ
              </button>
              <button onClick={() => onNavigate?.("support")} className="text-xs font-medium text-slate-500 transition-colors hover:text-teal-700">
                پشتیبانی
              </button>
              <button onClick={() => onNavigate?.("legal")} className="text-xs font-medium text-slate-500 transition-colors hover:text-teal-700">
                قوانین و مقررات
              </button>
            </nav>
          </div>
        </div>

        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-[11px] text-slate-400">
          {branding.appName} {fa(getCurrentJalaliYear())} — تمامی حقوق محفوظ است.
        </p>
      </div>
    </footer>
  );
}

/* ============================================================
 * کامپوننت اصلی صفحه فرود
 * ============================================================ */

export function LandingDynamic(props: LandingDynamicProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" lang="fa" style={{ colorScheme: "light" }} className="flex min-h-screen flex-col bg-white font-sans text-slate-900 antialiased">
        {/* انیمیشن‌های CSS محلی (فقط transform) */}
        <style>{LANDING_CSS}</style>

        {/* FIX(v3-audit#9): JSON-LD سمت کلاینت حذف شد — نسخهٔ سرورِ کامل
            (structured-data.tsx با AggregateOffer و aggregateRating) فقط و فقط
            یک‌بار در HTML اولیه تزریق می‌شود؛ نسخهٔ تکراری باعث دو موجودیت
            متناقض SoftwareApplication بعد از هیدریشن می‌شد. */}

        <LandingNavbar {...props} />

        <main className="flex-1">
          <HeroSection {...props} />
          <StatsBar />
          <ProblemSection />
          <ModulesSection />
          <AssetRoiSection />
          <CustomersSection />
          <PricingTeaserSection {...props} />
          <TestimonialsSection />
          <FaqSection />
          <FinalCtaSection {...props} />
        </main>

        <LandingFooter onNavigate={props.onNavigate} />
      </div>
    </MotionConfig>
  );
}
