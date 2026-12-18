"use client";

// ============ رنتال — خدمات جانبی + بنر مشتریان اولیه ============
// Task 2-c: جدول «خدمات جانبی» (خدمات تکمیلی جدا از پلن‌های اشتراک) و بنر
// «پیشنهاد مشتریان اولیه» (early adopter) — در دو جا استفاده می‌شود:
//  ۱) بخش قیمت‌گذاری صفحات سئو (components/seo/pricing-plans.tsx)
//  ۲) صفحه قیمت داخل اپ (components/views/pricing-view.tsx)
// طراحی: پالت teal (#0d9488) — بدون آبی/ایندیگو؛ RTL؛ اعداد فارسی.

import * as React from "react";
import {
  Sparkles,
  Wrench,
  FileSpreadsheet,
  GraduationCap,
  Plug,
  Blocks,
  Info,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/* ------------------------------------------------------------------ */
/* بنر پیشنهاد مشتریان اولیه (Early Adopter) — گرادیان teal-600 → amber */
/* قابل بستن — وضعیت در localStorage (rentalos_early_adopter_dismissed) */
/* ------------------------------------------------------------------ */

/** کلید localStorage وضعیت بسته‌شدن بنر مشتریان اولیه */
const EARLY_ADOPTER_DISMISS_KEY = "rentalos_early_adopter_dismissed";

export function EarlyAdopterBanner({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  // پیش‌فرض نمایش (محتوا در SSR حاضر است)؛ اگر کاربر قبلاً بسته باشد،
  // بلافاصله پس از mount مخفی می‌شود.
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    try {
      if (localStorage.getItem(EARLY_ADOPTER_DISMISS_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      /* حالت خصوصی مرورگر — بنر نمایش داده می‌ماند */
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(EARLY_ADOPTER_DISMISS_KEY, "1");
    } catch {
      /* حالت خصوصی مرورگر — فقط همین نشست بسته می‌شود */
    }
  };

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="پیشنهاد ویژه مشتریان اولیه رنتال"
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-l from-teal-600 via-teal-500 to-amber-500 shadow-md dark:from-teal-800 dark:via-teal-700 dark:to-amber-600 ${className}`}
    >
      {/* درخشش تزئینی گوشه */}
      <div
        className="pointer-events-none absolute -left-10 -top-12 h-36 w-36 rounded-full bg-white/15 blur-2xl"
        aria-hidden="true"
      />
      <div
        className={`relative flex flex-col items-center gap-3 text-center sm:flex-row sm:text-right ${
          compact ? "p-4" : "p-4 sm:p-5"
        }`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-relaxed text-white">
            ۳۰٪ تخفیف سال اول برای ۱۰ مشتری اول + راه‌اندازی، انتقال اطلاعات و
            آموزش رایگان — در ازای بازخورد واقعی
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/85">
            ظرفیت محدود — به‌عنوان مشتری اول، مسیر رنتال را با تجربهٔ واقعی
            ناوگان خودتان شکل می‌دهید و در تمدید سال دوم، تخفیف به‌صورت اعتبار
            لحاظ می‌شود.
          </p>
        </div>
        <Badge className="shrink-0 border border-amber-200/50 bg-amber-400 text-amber-950">
          فرصت محدود
        </Badge>
        <button
          type="button"
          onClick={dismiss}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          aria-label="بستن پیشنهاد مشتریان اولیه"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* جدول خدمات جانبی                                                    */
/* ------------------------------------------------------------------ */

interface SideService {
  icon: React.ComponentType<{ className?: string }>;
  name: string;
  desc: string;
  price: string;
  note?: string;
}

const SIDE_SERVICES: SideService[] = [
  {
    icon: Wrench,
    name: "راه‌اندازی اولیه",
    desc: "راه‌اندازی کامل سیستم، تعریف تجهیزات و شعب و آموزش تیم اولیه",
    price: "۳ تا ۷ میلیون تومان",
  },
  {
    icon: FileSpreadsheet,
    name: "انتقال اطلاعات از اکسل",
    desc: "ورود داده‌های تجهیزات، مشتریان و قراردادهای موجود از فایل اکسل",
    price: "۲ تا ۵ میلیون تومان",
  },
  {
    icon: GraduationCap,
    name: "آموزش اختصاصی",
    desc: "آموزش حضوری یا آنلاین تیم شما بر اساس فرآیند واقعی کسب‌وکارتان",
    price: "۱ تا ۳ میلیون تومان",
  },
  {
    icon: Plug,
    name: "اتصال اختصاصی API",
    desc: "یکپارچه‌سازی رنتال با نرم‌افزارها و سرویس‌های موجود شما",
    price: "توافقی",
  },
  {
    icon: Blocks,
    name: "توسعه ماژول سفارشی",
    desc: "ساخت ماژول اختصاصی متناسب با نیاز ناوگان و فرآیند اجارهٔ شما",
    price: "پروژه‌ای",
  },
];

export function RentalSideServices({ className = "" }: { className?: string }) {
  return (
    <section
      aria-label="خدمات جانبی رنتال"
      className={`mt-16 ${className}`}
    >
      <div className="mb-6 text-center">
        <Badge variant="secondary" className="mb-3 border border-teal-300/40 bg-teal-600/10 text-teal-700 dark:border-teal-800/60 dark:bg-teal-500/10 dark:text-teal-400">
          <Wrench className="h-3 w-3" />
          خدمات تکمیلی
        </Badge>
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
          خدمات جانبی
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          خدمات تکمیلی رنتال برای شروع سریع‌تر و عمیق‌تر — جدا از پلن‌های
          اشتراک و بر اساس پروژه قیمت‌گذاری می‌شوند.
        </p>
      </div>

      <Card className="overflow-hidden border-border/60 shadow-sm">
        <div className="overflow-x-auto">
          <Table className="min-w-[560px]">
            <TableHeader>
              <TableRow className="bg-teal-600/[0.06] dark:bg-teal-500/[0.08]">
                <TableHead className="w-[26%] text-right font-bold text-foreground">خدمت</TableHead>
                <TableHead className="text-right font-bold text-foreground">شرح</TableHead>
                <TableHead className="w-[22%] text-center font-bold text-foreground">تعرفه</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SIDE_SERVICES.map((s) => {
                const Icon = s.icon;
                return (
                  <TableRow key={s.name} className="transition-colors hover:bg-muted/30">
                    <TableCell className="text-right">
                      <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600/10 text-teal-600 dark:text-teal-400">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        {s.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm leading-relaxed text-muted-foreground">
                      {s.desc}
                    </TableCell>
                    <TableCell className="text-center text-sm font-semibold text-foreground">
                      {s.price}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <p className="flex items-start gap-2 border-t border-border bg-muted/20 p-3.5 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          خدمات جانبی اشتراک نیستند و جدا از پلن‌ها خریداری می‌شوند — هزینهٔ دقیق هر
          مورد پس از بررسی نیاز شما (تعداد تجهیزات، شعب و پیچیدگی داده‌ها) اعلام
          می‌شود. برای شروع، با تیم فروش تماس بگیرید.
        </p>
      </Card>
    </section>
  );
}
