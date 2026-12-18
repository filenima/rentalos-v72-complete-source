"use client";

import * as React from "react";
import {
  MapPin,
  Star,
  Save,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Info,
  Sparkles,
  Search,
  Building2,
  ListChecks,
  Copy,
  QrCode,
  Share2,
  Clock,
  MousePointerClick,
  XCircle,
  Download,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Slider } from "@/components/ui/slider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { toPersianDigits, formatJalaliDayLabel } from "@/lib/persian";
import { QRCodeSVG } from "qrcode.react";

/* ============================================================
 * GoogleMapsTab (v39 — ADMIN-B) — نظرات و امتیاز گوگل مپ
 * ------------------------------------------------------------
 * درخواست مالک: «۳۰ ریویو در گوگل مپ دارم؛ کنار سایت در نتایج
 * جستجو ستاره نشان بده + قسمت اختصاصی در پنل با لینک گوگل‌مپ.»
 *
 * چه چیزی این تب انجام می‌دهد:
 *  ۱) لینک Google Maps Business Profile + امتیاز + تعداد نظرات
 *  ۲) فعال‌سازی aggregateRating در schema (ستارهٔ نتایج جستجو)
 *  ۳) نمایش بج امتیاز در سایت (لندینگ/فوتر) — قابل خاموش‌کردن
 *  ۴) پیش‌نمایش زندهٔ بج سایت + راهنمای گام‌به‌گام
 *
 * تازه‌های v39 (ADMIN-B — ارتقای پنل سوپرادمین):
 *  • پنل «آمادگی Rich Results»: چک‌لیست زندهٔ ۴ شرط (الف-د) با
 *    آیکون قبول/رد + بنر زمردی موفقیت با لینک تست رسمی گوگل
 *  • پیش‌نمایش بج با لوگوی «G» گوگل (SVG درون‌خطی با رنگ‌های
 *    رسمی برند) + ردیف ستارهٔ کسری + «بر اساس N نظر در Google»
 *    به‌همراه حالت پیله‌ای فوتر — هر دو زنده به‌روز می‌شوند
 *  • انتخاب‌گر امتیاز ارتقایافته: ستاره‌های درشت ۴۰px با هاور،
 *    اسلایدر ۱ تا ۵ (گام ۰٫۱) و نمایش اعشاری درشت فارسی «۴٫۶»
 *  • کارت «QR نظر دادن» ۱۶۰px + دکمهٔ دانلود PNG (Canvas بومی،
 *    بدون پکیج جدید) + دکمه‌های کپی mapsUrl و writeReviewUrl
 *  • یادداشت منطقهٔ خطر: اعداد ساختگی = حذف rich result
 *  • حالت خطا با «تلاش دوباره» (به‌جای اسکلتون بی‌پایان)
 * ============================================================ */

interface GMapsSettings {
  enabled: boolean;
  mapsUrl: string;
  ratingValue: number;
  reviewCount: number;
  showOnSite: boolean;
  embedUrl: string;
  // Trick #7 (راند ۱۲): سرویس‌های محلی دیگر — تزریق به sameAs
  bingPlacesUrl?: string;
  localDirectoryUrl?: string;
  linkedinCompanyUrl?: string;
  aparatProfileUrl?: string;
  writeReviewUrl?: string;
  sameAsUrls?: string[];
  schemaPreview?: Record<string, unknown> | null;
}

/** کلید ذخیرهٔ زمان آخرین همگام‌سازی اعداد (سمت کلاینت) */
const SYNC_REMINDER_KEY = "hoosh_gmaps_last_sync";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function apiFetch(path: string, token: string, options: RequestInit = {}) {
  return fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
}

/** ردیف ۵ ستاره با پرشدگی کسری — لایهٔ طلایی رویی با عرض درصدی */
function StarRow({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="relative inline-flex shrink-0" dir="ltr" aria-hidden="true">
      <span className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(size, "text-amber-500/30")} />
        ))}
      </span>
      <span className="absolute inset-y-0 start-0 flex gap-0.5 overflow-hidden" style={{ width: `${pct}%` }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(size, "shrink-0 fill-amber-400 text-amber-400")} />
        ))}
      </span>
    </span>
  );
}

/** لوگوی «G» گوگل — SVG درون‌خطی با رنگ‌های رسمی برند (فقط برای پیش‌نمایش بج) */
function GoogleGMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.28 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

/** دانلود SVG به‌صورت PNG — Canvas بومی مرورگر (بدون پکیج جدید) */
function downloadSvgAsPng(svg: SVGSVGElement, filename: string, size = 640): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    try {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("width", String(size));
      clone.setAttribute("height", String(size));
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      const data = new XMLSerializer().serializeToString(clone);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("canvas context unavailable"));
            return;
          }
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, 0, 0, size, size);
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error("blob unavailable"));
              return;
            }
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            resolve();
          }, "image/png");
        } catch (err) {
          reject(err instanceof Error ? err : new Error("canvas render failed"));
        }
      };
      img.onerror = () => reject(new Error("svg load failed"));
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data)}`;
    } catch (err) {
      reject(err instanceof Error ? err : new Error("serialize failed"));
    }
  });
}

/** انتخاب‌گر امتیاز تعاملی: ستاره‌های درشت قابل‌کلیک (۱-۵) + اسلایدر دقیق ۰٫۱ */
function InteractiveStarPicker({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const shown = hovered ?? value;
  const faValue = value.toLocaleString("fa-IR", { maximumFractionDigits: 1 });

  return (
    <div className="space-y-3">
      {/* ستاره‌های قابل‌کلیک با پرشدگی کسری + نمایش اعشاری فارسی */}
      <div
        className="flex flex-wrap items-center gap-3"
        role="group"
        aria-label={`امتیاز فعلی: ${faValue} از ۵ — با کلیک روی ستاره یا اسلایدر تنظیم کنید`}
      >
        <span className="flex items-center gap-1" dir="ltr">
          {[1, 2, 3, 4, 5].map((i) => {
            const fillPct = Math.max(0, Math.min(1, shown - (i - 1))) * 100;
            return (
              <button
                key={i}
                type="button"
                disabled={disabled}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                onClick={() => onChange(i)}
                className="relative block h-10 w-10 rounded-lg transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={`ثبت ${toPersianDigits(i)} ستاره`}
              >
                <Star className="h-10 w-10 text-amber-500/30" />
                <span className="absolute inset-0 overflow-hidden" style={{ width: `${fillPct}%` }} aria-hidden="true">
                  <Star className="h-10 w-10 shrink-0 fill-amber-400 text-amber-400" />
                </span>
              </button>
            );
          })}
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-2xl font-black leading-none text-amber-600 tnum dark:text-amber-400">{faValue}</span>
          <span className="text-[10px] text-muted-foreground">از ۵</span>
        </span>
      </div>

      {/* اسلایدر دقیق — گام ۰٫۱ (۱ تا ۵) */}
      <div className="flex items-center gap-3">
        <span className="w-4 text-center text-[10px] text-muted-foreground tnum">۱</span>
        <Slider
          dir="ltr"
          min={1}
          max={5}
          step={0.1}
          value={[Math.max(1, Number.isFinite(value) ? value : 1)]}
          onValueChange={(v) => onChange(Number(v[0]) || 1)}
          disabled={disabled}
          className="flex-1"
          aria-label="تنظیم دقیق امتیاز با گام یک‌دهم"
        />
        <span className="w-4 text-center text-[10px] text-muted-foreground tnum">۵</span>
      </div>
    </div>
  );
}

/** دکمهٔ کپی کوچک با بازخورد لحظه‌ای */
function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
      toast({ title: `${label} کپی شد` });
    } catch {
      toast({
        title: "کپی ناموفق بود",
        description: "لطفاً متن را دستی انتخاب و کپی کنید",
        variant: "destructive",
      });
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn("h-9 w-9 shrink-0", className)}
      onClick={() => void copy()}
      disabled={!text}
      aria-label={`کپی ${label}`}
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
}

/** گام‌های راهنمای فعال‌سازی — آکاردئون */
const GUIDE_STEPS: { title: string; body: string; tip: string }[] = [
  {
    title: "۱. دریافت لینک Place گوگل مپ",
    body:
      "در اپ نقشهٔ گوگل، پروفایل کسب‌وکار خود را باز کنید؛ از منوی «اشتراک‌گذاری» گزینهٔ «کپی لینک» را بزنید و لینک را در فیلد بالای همین صفحه جای‌گذاری کنید.",
    tip: "لینک کوتاه (maps.app.goo.gl) و لینک کامل (google.com/maps/place/…) هر دو معتبرند.",
  },
  {
    title: "۲. ثبت امتیاز و تعداد نظر از پنل گوگل",
    body:
      "در داشبورد Google Business Profile، بخش «نظرات» را باز کنید؛ عدد امتیاز (مثلاً ۴٫۸) و تعداد نظرات را دقیقاً همان‌طور که گوگل نوشته، با انتخاب‌گر ستاره و فیلد تعداد وارد کنید.",
    tip: "ناسازگاری عدد اسکیما با پروفایل واقعی، اعتبار Rich Snippet را نزد گوگل کم می‌کند.",
  },
  {
    title: "۳. فعال‌سازی نمایش در سایت",
    body:
      "کلید «نمایش ستاره‌ها در نتایج جستجو» و «نمایش بج امتیاز در سایت» را روشن کنید و ذخیره بزنید؛ aggregateRating به اسکیمای SoftwareApplication و لینک نقشه به sameAs سازمان تزریق می‌شود.",
    tip: "پیش‌نمایش زندهٔ بج در همین صفحه نشان می‌دهد بازدیدکننده دقیقاً چه چیزی خواهد دید.",
  },
  {
    title: "۴. تأیید در Rich Results Test گوگل",
    body:
      "آدرس صفحهٔ اصلی سایت را در search.google.com/test/rich-results وارد کنید و وجود AggregateRating با همان عدد و تعداد ثبت‌شده را تأیید کنید.",
    tip: "پس از ذخیره، دکمهٔ «ایندکس فوری» داشبورد (بخش سئو) خزش مجدد گوگل را سرعت می‌بخشد.",
  },
  {
    title: "۵. همگام‌سازی ماهانهٔ اعداد",
    body:
      "هر ماه — یا پس از هر موج نظر جدید — امتیاز و تعداد نظرات را از پنل گوگل بخوانید، در همین تب به‌روز کنید و ذخیره بزنید؛ چیپ «آخرین به‌روزرسانی» بالای صفحه زمان را نگه می‌دارد.",
    tip: "ستاره معمولاً بین ۱ تا ۴ هفته پس از خزش مجدد در نتایج جستجو ظاهر می‌شود.",
  },
];

export function GoogleMapsTab({ token }: { token: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [settings, setSettings] = React.useState<GMapsSettings | null>(null);
  // زمان آخرین همگام‌سازی اعداد (localStorage — سمت کلاینت)
  const [lastSync, setLastSync] = React.useState<number | null>(null);
  // ADMIN-B: رفرنس ظرف QR — برای تبدیل SVG رندرشده به PNG هنگام دانلود
  const qrWrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    try {
      const v = Number(localStorage.getItem(SYNC_REMINDER_KEY));
      setLastSync(Number.isFinite(v) && v > 0 ? v : null);
    } catch {
      setLastSync(null);
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/platform/settings/google-maps", token);
      const json = (await res.json()) as {
        success?: boolean;
        data?: GMapsSettings;
        error?: string;
      };
      if (json?.success && json.data) {
        setSettings(json.data);
      } else {
        toast({ title: json?.error || "خطا در دریافت تنظیمات گوگل مپ", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا در دریافت تنظیمات گوگل مپ", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!settings) return;
    if (settings.enabled && !settings.mapsUrl) {
      toast({
        title: "لینک گوگل‌مپ لازم است",
        description: "برای فعال‌سازی ستاره‌ها، لینک کامل Google Maps را وارد کنید",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch("/api/platform/settings/google-maps", token, {
        method: "PATCH",
        body: JSON.stringify({
          enabled: settings.enabled,
          mapsUrl: settings.mapsUrl,
          ratingValue: Number(settings.ratingValue) || 0,
          reviewCount: Number(settings.reviewCount) || 0,
          showOnSite: settings.showOnSite,
          embedUrl: settings.embedUrl,
          // Trick #7: سرویس‌های محلی دیگر — همان مکانیزم ذخیره
          bingPlacesUrl: settings.bingPlacesUrl || "",
          localDirectoryUrl: settings.localDirectoryUrl || "",
          linkedinCompanyUrl: settings.linkedinCompanyUrl || "",
          aparatProfileUrl: settings.aparatProfileUrl || "",
        }),
      });
      const json = (await res.json()) as { success?: boolean; message?: string; error?: string };
      if (json?.success) {
        toast({ title: json.message || "تنظیمات ذخیره شد", variant: "default" });
        // ثبت زمان همگام‌سازی برای چیپ یادآور
        const now = Date.now();
        try {
          localStorage.setItem(SYNC_REMINDER_KEY, String(now));
        } catch {
          /* localStorage در دسترس نیست — چیپ صرفاً این بار نمایش داده می‌شود */
        }
        setLastSync(now);
        void load();
      } else {
        toast({ title: json?.error || "خطا در ذخیره", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا در ذخیره تنظیمات", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    if (loading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      );
    }
    // ADMIN-B: بارگیری اولیه ناموفق — به‌جای اسکلتون بی‌پایان، کارت خطا + تلاش دوباره
    return (
      <Card className="rounded-2xl border-border/60 shadow-sm">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10">
            <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-bold">تنظیمات گوگل مپ بارگیری نشد</p>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              ارتباط با سرور برقرار نشد؛ اتصال شبکه یا دسترسی سوپرادمین را بررسی کنید و دوباره تلاش کنید.
            </p>
          </div>
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCw className="ml-2 h-4 w-4" />
            تلاش دوباره
          </Button>
        </CardContent>
      </Card>
    );
  }

  const schemaActive =
    settings.enabled && settings.ratingValue > 0 && settings.reviewCount >= 1 && settings.mapsUrl.length > 10;
  const badgeActive = schemaActive && settings.showOnSite;
  const faRating = (settings.ratingValue || 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 });
  const faCount = (settings.reviewCount || 0).toLocaleString("fa-IR");
  const writeReviewUrl = settings.writeReviewUrl || "";
  const shareUrl = writeReviewUrl || settings.mapsUrl;

  // ── ADMIN-B: چک‌لیست آمادگی Rich Results — با ویرایش فرم، همان لحظه به‌روز می‌شود
  const readinessItems = [
    {
      letter: "الف",
      label: "لینک گوگل مپ ثبت شده",
      ok: settings.mapsUrl.trim().length > 10,
      okDetail: "لینک Place دریافت و ثبت شده است",
      failDetail: "لینک را در فرم «تنظیمات» وارد کنید",
    },
    {
      letter: "ب",
      label: "امتیاز بین ۱ تا ۵",
      ok: settings.ratingValue >= 1 && settings.ratingValue <= 5,
      okDetail: `امتیاز فعلی: ${faRating} از ۵`,
      failDetail: "امتیاز را با انتخاب‌گر ستاره یا اسلایدر تنظیم کنید",
    },
    {
      letter: "ج",
      label: "تعداد نظر ≥ ۱",
      ok: settings.reviewCount >= 1,
      okDetail: `${faCount} نظر ثبت شده است`,
      failDetail: "تعداد نظرات را در فرم «تنظیمات» وارد کنید",
    },
    {
      letter: "د",
      label: "نمایش در سایت فعال",
      ok: settings.showOnSite,
      okDetail: "بج در فوتر لندینگ و بخش نظرات نمایش داده می‌شود",
      failDetail: "کلید «نمایش بج امتیاز در سایت» را روشن کنید",
    },
  ] as const;
  const allReady = readinessItems.every((item) => item.ok);
  const remainingCount = readinessItems.filter((item) => !item.ok).length;

  // ── ADMIN-B: دانلود QR به‌صورت PNG (Canvas بومی مرورگر — بدون پکیج جدید)
  const downloadQr = async () => {
    const svg = qrWrapRef.current?.querySelector("svg");
    if (!svg) {
      toast({ title: "QR برای دانلود در دسترس نیست", variant: "destructive" });
      return;
    }
    try {
      await downloadSvgAsPng(svg, "google-review-qr.png");
      toast({
        title: "QR با موفقیت دانلود شد",
        description: "فایل PNG با پس‌زمینهٔ سفید — آمادهٔ چاپ روی کارت ویزیت",
      });
    } catch {
      toast({ title: "دانلود QR ناموفق بود", variant: "destructive" });
    }
  };

  // وضعیت چیپ همگام‌سازی
  const syncAgeMs = lastSync != null ? Date.now() - lastSync : null;
  const syncStale = syncAgeMs != null && syncAgeMs > THIRTY_DAYS_MS;
  const syncDaysAgo = syncAgeMs != null ? Math.floor(syncAgeMs / (24 * 60 * 60 * 1000)) : null;

  return (
    <div className="space-y-6">
      {/* سرتیتر + وضعیت + چیپ همگام‌سازی */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <MapPin className="h-5 w-5 text-primary" />
            نظرات و امتیاز گوگل مپ
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            نمایش ستارهٔ امتیاز کنار سایت در نتایج جستجوی گوگل (Rich Snippet)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* چیپ یادآور همگام‌سازی */}
          {lastSync != null ? (
            <Badge
              variant="outline"
              className={cn(
                "gap-1.5 text-xs",
                syncStale
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              )}
              title={syncStale ? "بیش از ۳۰ روز از آخرین به‌روزرسانی گذشته است" : "اعداد به‌روز هستند"}
            >
              <Clock className="h-3.5 w-3.5" />
              آخرین به‌روزرسانی: {formatJalaliDayLabel(new Date(lastSync))}
              {syncDaysAgo === 0 ? "(امروز)" : `(${toPersianDigits(syncDaysAgo ?? 0)} روز پیش)`}
            </Badge>
          ) : (
            schemaActive && (
              <Badge variant="outline" className="gap-1.5 border-amber-500/50 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                زمان همگام‌سازی ثبت نشده
              </Badge>
            )
          )}
          <Badge variant={schemaActive ? "default" : "secondary"} className="gap-1.5 text-xs">
            {schemaActive ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> اسکیمای ستاره فعال
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" /> اسکیمای ستاره غیرفعال
              </>
            )}
          </Badge>
        </div>
      </div>

      {/* هشدار کهنگی اعداد (>۳۰ روز) */}
      {syncStale && (
        <Alert className="border-amber-500/40 bg-amber-500/10">
          <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-700 dark:text-amber-300">اعداد گوگل مپ ممکن کهنه باشند</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed">
            بیش از {toPersianDigits(30)} روز از آخرین به‌روزرسانی امتیاز و تعداد نظرات گذشته است — پیشنهاد می‌شود اعداد را
            با پروفایل واقعی کسب‌وکار در گوگل تطبیق دهید و دکمهٔ «ذخیره تنظیمات» را بزنید تا چیپ تازه شود.
          </AlertDescription>
        </Alert>
      )}

      {/* پنل آمادگی Rich Results — چک‌لیست زندهٔ ۴ شرط (ADMIN-B) */}
      <Card className="overflow-hidden rounded-2xl border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListChecks className="h-4 w-4 text-primary" />
            آمادگی Rich Results — چک‌لیست ستارهٔ نتایج جستجو
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            وضعیت لحظه‌ای چهار شرط لازم برای نمایش ستاره — با ویرایش فرم «تنظیمات» همان لحظه سبز/نارنجی می‌شود
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <ul className="grid gap-2 sm:grid-cols-2">
            {readinessItems.map((item) => (
              <li
                key={item.letter}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3 transition-colors",
                  item.ok ? "border-emerald-500/30 bg-emerald-500/[0.06]" : "border-amber-500/30 bg-amber-500/[0.05]"
                )}
              >
                {item.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold leading-5">
                    <span className="text-muted-foreground">({item.letter}) </span>
                    {item.label}
                  </p>
                  <p className="text-[11px] leading-4 text-muted-foreground">{item.ok ? item.okDetail : item.failDetail}</p>
                </div>
              </li>
            ))}
          </ul>

          {allReady ? (
            <a
              href="https://search.google.com/test/rich-results"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 transition-colors hover:bg-emerald-500/[0.16]"
            >
              <span className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                schema آماده است — با تست Rich Results گوگل تأیید کنید
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-background px-3 py-1.5 text-xs font-bold text-emerald-700 transition-transform group-hover:scale-[1.03] dark:text-emerald-300">
                اجرای تست گوگل
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          ) : (
            <p className="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {toPersianDigits(remainingCount)} شرط از {toPersianDigits(4)} باقی مانده — موارد نارنجی را در فرم «تنظیمات» تکمیل و ذخیره کنید.
            </p>
          )}

          {!settings.enabled && (
            <p className="flex items-start gap-1.5 rounded-xl bg-amber-500/[0.07] px-3 py-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              کلید اصلی «نمایش ستاره‌ها در نتایج جستجو» هنوز خاموش است — پس از روشن‌کردن و ذخیره، aggregateRating به صفحات تزریق می‌شود.
            </p>
          )}
        </CardContent>
      </Card>

      {/* پیش‌نمایش بج در سایت + کارت QR نظر دادن */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* پیش‌نمایش بج در سایت — دقیقاً همان چیزی که بازدیدکننده می‌بیند (ADMIN-B) */}
        <Card className="overflow-hidden rounded-2xl border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MousePointerClick className="h-4 w-4 text-primary" />
              پیش‌نمایش بج در سایت
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {badgeActive
                ? "دقیقاً همان چیزی که بازدیدکنندهٔ سایت می‌بیند — با هر تغییر امتیاز و تعداد نظر، همین لحظه به‌روز می‌شود"
                : "فعلاً بج نمایش داده نمی‌شود — با تکمیل چک‌لیست بالا و روشن‌کردن «نمایش بج امتیاز در سایت» ظاهر می‌شود"}
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex min-h-44 flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-border/70 bg-gradient-to-b from-muted/40 to-background p-6">
              {badgeActive ? (
                <>
                  {/* بج اصلی — لوگوی G گوگل + ستاره‌های کسری + «بر اساس N نظر در Google» */}
                  <a
                    href={settings.mapsUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex max-w-full items-center gap-3 rounded-2xl border border-amber-200/90 bg-card px-4 py-3 text-start shadow-sm transition-all hover:border-amber-300 hover:shadow-md dark:border-amber-900/70"
                    aria-label={`امتیاز ${faRating} از ۵ بر اساس ${faCount} نظر در گوگل`}
                  >
                    <GoogleGMark className="h-7 w-7 shrink-0" />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <StarRow value={settings.ratingValue || 0} size="h-4 w-4" />
                        <span className="text-sm font-extrabold leading-none text-foreground tnum">{faRating}</span>
                      </span>
                      <span className="text-[11px] leading-none text-muted-foreground">بر اساس {faCount} نظر در Google</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-opacity group-hover:opacity-100" />
                  </a>
                  {/* حالت پیله‌ای — همان بج فوتر لندینگ (google-reviews-badge-client) */}
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground">حالت پیله‌ای (فوتر لندینگ و بخش نظرات):</span>
                    <a
                      href={settings.mapsUrl || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50/70 px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition-all hover:border-amber-300 hover:shadow-sm dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                      aria-label={`امتیاز ${faRating} از ۵ بر اساس ${faCount} نظر در گوگل`}
                    >
                      <StarRow value={settings.ratingValue || 0} size="h-3.5 w-3.5" />
                      <span>
                        {faRating} از {faCount} نظر گوگل
                      </span>
                      <ExternalLink className="h-3 w-3 opacity-60 transition-opacity group-hover:opacity-100" />
                    </a>
                  </div>
                </>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-dashed border-border bg-muted/40 px-3.5 py-1.5 text-xs text-muted-foreground">
                  <Star className="h-3.5 w-3.5" />
                  بج امتیاز گوگل این‌جا نمایش داده می‌شود
                </span>
              )}
              <p className="max-w-xs text-center text-[10px] leading-relaxed text-muted-foreground">
                {badgeActive
                  ? "این بج به پروفایل گوگل مپ لینک می‌شود و هم‌راستای اسکیما، اعتماد کاربر و خزندهٔ گوگل را بالا می‌برد."
                  : "امتیاز و تعداد نظرات را وارد و «نمایش بج امتیاز در سایت» را روشن کنید."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* QR نظر دادن — اسکن مستقیم به صفحهٔ ثبت نظر گوگل (ADMIN-B) */}
        <Card className="overflow-hidden rounded-2xl border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <QrCode className="h-4 w-4 text-primary" />
              QR نظر دادن
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              QR را روی کاونتر، کارت ویزیت یا در پیام‌رسان‌ها نشان دهید — مشتری با یک اسکن، مستقیم به صفحهٔ ثبت نظر گوگل می‌رسد
            </p>
          </CardHeader>
          <CardContent>
            {shareUrl ? (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div ref={qrWrapRef} className="shrink-0 rounded-2xl border border-border/70 bg-white p-3 shadow-sm">
                  <QRCodeSVG
                    value={shareUrl}
                    size={160}
                    level="M"
                    marginSize={2}
                    fgColor="#134e4a"
                    bgColor="#ffffff"
                    title="لینک ثبت نظر گوگل مپ"
                  />
                </div>
                <div className="w-full min-w-0 flex-1 space-y-2">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <p className="mb-1 text-[10px] font-bold text-muted-foreground">
                      {writeReviewUrl ? "لینک ثبت نظر (Write a Review)" : "لینک نقشهٔ گوگل"}
                    </p>
                    <p dir="ltr" className="truncate font-mono text-[11px] text-foreground/80" title={shareUrl}>
                      {shareUrl}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton text={shareUrl} label="لینک ثبت نظر" className="h-9 w-9" />
                    <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl" asChild>
                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="بازکردن لینک در مرورگر"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        بازکردن لینک
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5 rounded-xl"
                      onClick={() => {
                        /* اشتراک‌گذاری بومی در صورت موجودبودن، وگرنه کپی */
                        const nav = navigator as Navigator & {
                          share?: (data: { title?: string; url?: string }) => Promise<void>;
                        };
                        if (typeof nav.share === "function") {
                          void nav
                            .share({ title: "ثبت نظر در گوگل مپ", url: shareUrl })
                            .catch(() => undefined);
                        } else {
                          void navigator.clipboard
                            .writeText(shareUrl)
                            .then(() => toast({ title: "لینک کپی شد" }))
                            .catch(() =>
                              toast({ title: "کپی ناموفق بود", variant: "destructive" })
                            );
                        }
                      }}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      اشتراک‌گذاری
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5 rounded-xl"
                      onClick={() => void downloadQr()}
                    >
                      <Download className="h-3.5 w-3.5" />
                      دانلود QR (PNG)
                    </Button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    {writeReviewUrl
                      ? "لینک ثبت نظر به‌صورت خودکار از لینک نقشه ساخته می‌شود — برای چاپ روی کارت ویزیت، دکمهٔ «دانلود QR» فایل PNG با پس‌زمینهٔ سفید ذخیره می‌کند."
                      : "پس از ثبت لینک نقشه و ذخیره، لینک اختصاصی ثبت نظر و QR آن این‌جا ساخته می‌شود."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border/70 bg-muted/20 p-6 text-center">
                <QrCode className="h-8 w-8 text-muted-foreground/40" aria-hidden="true" />
                <p className="text-xs text-muted-foreground">
                  لینک گوگل مپ را در فرم پایین وارد کنید تا QR لینک ثبت نظر ساخته شود
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* پیش‌نمایش در نتایج گوگل (11-D) — شبیه‌سازی SERP با/بدون ستاره */}
      <Card className="overflow-hidden rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Search className="h-4 w-4 text-primary" />
            پیش‌نمایش در نتایج گوگل
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {schemaActive
              ? "نمایش تقریبی نتیجهٔ سایت شما در گوگل پس از خزش مجدد — ستاره و امتیاز کنار عنوان"
              : "فعلاً بدون ستاره — پس از فعال‌سازی و خزش گوگل، ردیف امتیاز ظاهر می‌شود"}
          </p>
        </CardHeader>
        <CardContent>
          <div dir="ltr" className="mx-auto max-w-xl rounded-2xl border bg-white p-5 shadow-sm dark:bg-muted/40">
            {/* ردیف سایت */}
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                ا
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm leading-4 text-[#202124] dark:text-foreground">رنتال</p>
                <p className="truncate text-xs leading-4 text-[#4d5156] dark:text-muted-foreground">rentalos.ir</p>
              </div>
            </div>
            {/* عنوان آبی */}
            <p className="mt-1.5 text-lg leading-6 text-[#1a0dab] dark:text-sky-500 hover:underline">
              نرم‌افزار حسابداری رنتال | حسابداری آنلاین هوشمند
            </p>
            {/* ردیف امتیاز — فقط وقتی اسکیما فعال است */}
            {schemaActive ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4d5156] dark:text-muted-foreground">
                <StarRow value={settings.ratingValue || 0} size="h-3.5 w-3.5" />
                <span className="font-medium text-[#202124] dark:text-foreground">{faRating}</span>
                <span>({faCount})</span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground/70">★ ★ ★ ★ ★ — پس از فعال‌سازی این‌جا امتیاز ظاهر می‌شود</p>
            )}
            {/* توضیح */}
            <p className="mt-1 text-sm leading-5 text-[#4d5156] dark:text-muted-foreground" dir="rtl">
              نرم‌افزار حسابداری ابری رنتال با هوش مصنوعی، اتصال به سامانه مودیان، انبار، خزانه‌داری و گزارش‌های حرفه‌ای…
            </p>
          </div>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            نمایش دقیق نهایی بر عهدهٔ گوگل است؛ این پیش‌نمایش ساختار و محل ستاره را نشان می‌دهد.
          </p>
        </CardContent>
      </Card>

      {/* فرم اصلی */}
      <Card className="overflow-hidden rounded-2xl border-border/60">
        <CardHeader>
          <CardTitle className="text-base">تنظیمات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* فعال‌سازی */}
          <div className="flex items-center justify-between rounded-xl border p-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold">نمایش ستاره‌ها در نتایج جستجو</Label>
              <p className="text-xs text-muted-foreground">
                aggregateRating به اسکیمای SoftwareApplication تزریق می‌شود + لینک گوگل‌مپ به sameAs سازمان
              </p>
            </div>
            <Switch
              checked={settings.enabled}
              onCheckedChange={(v) => setSettings({ ...settings, enabled: v })}
            />
          </div>

          {/* لینک گوگل مپ + دکمهٔ کپی */}
          <div className="space-y-2">
            <Label htmlFor="maps-url">لینک Google Maps (Business Profile)</Label>
            <div className="flex gap-2">
              <Input
                id="maps-url"
                dir="ltr"
                placeholder="https://maps.app.goo.gl/..."
                value={settings.mapsUrl}
                onChange={(e) => setSettings({ ...settings, mapsUrl: e.target.value })}
              />
              <CopyButton text={settings.mapsUrl} label="لینک گوگل مپ" />
              {settings.mapsUrl && (
                <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" asChild>
                  <a href={settings.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="بازکردن لینک">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              از اپ نقشهٔ گوگل → پروفایل کسب‌وکار → «اشتراک‌گذاری» → «کپی لینک»
            </p>
          </div>

          {/* انتخاب‌گر امتیاز تعاملی + تعداد نظرات */}
          <div className="grid gap-4 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-4 sm:grid-cols-2">
            <div className="space-y-3">
              <Label className="text-sm font-semibold">امتیاز گوگل (۱ تا ۵)</Label>
              <InteractiveStarPicker
                value={settings.ratingValue || 0}
                onChange={(v) => setSettings({ ...settings, ratingValue: Math.max(0, Math.min(5, v)) })}
              />
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                عدد را دقیقاً همان پروفایل گوگل وارد کنید؛ با کلیک ستاره عدد صحیح و با اسلایدر عدد اعشاری (گام ۰٫۱) تنظیم
                می‌شود.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="count">تعداد نظرات</Label>
              <Input
                id="count"
                type="number"
                min={0}
                dir="ltr"
                value={settings.reviewCount || ""}
                onChange={(e) => setSettings({ ...settings, reviewCount: Number(e.target.value) })}
                placeholder="30"
              />
              <p className="text-[10px] text-muted-foreground">
                همان عدد «نظرات گوگل» در پروفایل کسب‌وکار — مثلاً {toPersianDigits(30)} نظر
              </p>
              {/* خلاصهٔ بصری مقدار فعلی */}
              <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-2">
                <StarRow value={settings.ratingValue || 0} size="h-3.5 w-3.5" />
                <span className="text-xs font-bold tnum">{faRating}</span>
                <span className="text-[10px] text-muted-foreground tnum">از {toPersianDigits(5)} · {faCount} نظر</span>
              </div>
            </div>
          </div>

          {/* نمایش در سایت */}
          <div className="flex items-center justify-between rounded-xl border p-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold">نمایش بج امتیاز در سایت</Label>
              <p className="text-xs text-muted-foreground">
                بج «⭐ امتیاز از N نظر در گوگل» در فوتر لندینگ و بخش نظرات
              </p>
            </div>
            <Switch
              checked={settings.showOnSite}
              onCheckedChange={(v) => setSettings({ ...settings, showOnSite: v })}
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={save} disabled={saving}>
              {saving ? <RefreshCw className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
              {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
            </Button>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className={`ml-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> بازخوانی
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* یادداشت منطقهٔ خطر — صداقت داده (ADMIN-B) */}
      <Alert className="border-amber-500/40 bg-amber-500/[0.08]">
        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-700 dark:text-amber-300">منطقهٔ خطر — اعداد باید واقعی باشند</AlertTitle>
        <AlertDescription className="text-xs leading-relaxed">
          امتیاز و تعداد نظر باید دقیقاً با پروفایل واقعی گوگل مپ همخوان باشد؛ اعداد ساختگی باعث حذف rich result می‌شود.
        </AlertDescription>
      </Alert>

      {/* راهنمای فعال‌سازی — آکاردئون ۵ گام */}
      <Card className="overflow-hidden rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListChecks className="h-4 w-4 text-primary" />
            راهنمای فعال‌سازی ستاره — از صفر تا نمایش در گوگل
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            هر گام را با فلش باز کنید؛ نکتهٔ کوچک هر گام را هم زرد‌تر از خود متن نوشته‌ایم
          </p>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {GUIDE_STEPS.map((step, idx) => (
              <AccordionItem key={step.title} value={`step-${idx + 1}`}>
                <AccordionTrigger className="text-right text-sm font-bold hover:text-primary hover:no-underline">
                  <span className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-extrabold text-primary tnum">
                      {toPersianDigits(idx + 1)}
                    </span>
                    {step.title.replace(/^[۰-۹0-9]+\. /, "")}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-2 pb-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">{step.body}</p>
                  <p className="flex items-start gap-1.5 rounded-lg bg-amber-500/[0.07] px-2.5 py-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                    <Sparkles className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="font-bold">نکته: </span>
                      {step.tip}
                    </span>
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* پیش‌نمایش schema */}
      {schemaActive && settings.schemaPreview && (
        <Card className="overflow-hidden rounded-2xl border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              اسکیمای تزریق‌شده به صفحه‌ها (AggregateRating)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre dir="ltr" className="max-h-48 overflow-auto rounded-xl bg-muted/60 p-4 text-xs leading-5">
{JSON.stringify(settings.schemaPreview, null, 2)}
            </pre>
            <p className="mt-2 text-xs text-muted-foreground">
              این داده به‌صورت خودکار در همهٔ صفحات عمومی تزریق می‌شود؛ Google Rich Results Test را برای راستی‌آزمایی اجرا کنید.
            </p>
          </CardContent>
        </Card>
      )}

      {/* ─── Trick #7 (راند ۱۲): سرویس‌های محلی دیگر (Bing Places و...) ─── */}
      <Card className="overflow-hidden rounded-2xl border-border/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-primary" />
            سرویس‌های محلی دیگر (Bing Places و...)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            پروفایل کسب‌وکار در دایرکتوری‌های محلی دیگر — هر لینک معتبر به آرایهٔ sameAs اسکیمای
            Organization/LocalBusiness اضافه می‌شود (اتصال موجودیت در Knowledge Graph و تقویت Local Pack)
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* فیلدهای URL */}
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                {
                  id: "bing-places-url",
                  label: "لینک Bing Places",
                  hint: "پروفایل کسب‌وکار در bing.com/places — برای نتایج محلی بینگ",
                  placeholder: "https://www.bing.com/places/...",
                  value: settings.bingPlacesUrl || "",
                  onChange: (v: string) => setSettings({ ...settings, bingPlacesUrl: v }),
                },
                {
                  id: "local-directory-url",
                  label: "پروفایل در دایرکتوری محلی",
                  hint: "سرویس‌های محلی ایرانی (نشان، دایرکتوری‌های اصناف و...)",
                  placeholder: "https://neshan.org/...",
                  value: settings.localDirectoryUrl || "",
                  onChange: (v: string) => setSettings({ ...settings, localDirectoryUrl: v }),
                },
                {
                  id: "linkedin-company-url",
                  label: "صفحهٔ شرکت در LinkedIn",
                  hint: "صفحهٔ شرکت — سیگنال اعتبار برای پنل دانش گوگل",
                  placeholder: "https://www.linkedin.com/company/...",
                  value: settings.linkedinCompanyUrl || "",
                  onChange: (v: string) => setSettings({ ...settings, linkedinCompanyUrl: v }),
                },
                {
                  id: "aparat-profile-url",
                  label: "پروفایل آپارات (ویدیو)",
                  hint: "کانال/پروفایل آپارات — ویدیوهای آموزشی کسب‌وکار",
                  placeholder: "https://www.aparat.com/...",
                  value: settings.aparatProfileUrl || "",
                  onChange: (v: string) => setSettings({ ...settings, aparatProfileUrl: v }),
                },
              ] as const
            ).map((f) => (
              <div key={f.id} className="space-y-2">
                <Label htmlFor={f.id}>{f.label}</Label>
                <div className="flex gap-2">
                  <Input
                    id={f.id}
                    dir="ltr"
                    placeholder={f.placeholder}
                    value={f.value}
                    onChange={(e) => f.onChange(e.target.value)}
                  />
                  {f.value && (
                    <Button variant="outline" size="icon" asChild>
                      <a href={f.value} target="_blank" rel="noopener noreferrer" aria-label="بازکردن لینک">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{f.hint}</p>
              </div>
            ))}
          </div>

          {/* چک‌لیست ثابت ثبت Bing Places — NAP یکسان با Google Business Profile */}
          <div className="rounded-xl border bg-muted/30 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ListChecks className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              چک‌لیست ثبت Bing Places (با همان NAP پروفایل گوگل)
            </p>
            <ol className="mt-3 list-inside list-decimal space-y-1.5 text-xs leading-6 text-muted-foreground">
              <li>در bing.com/places حساب بسازید و کسب‌وکار را با همان نام رسمی پروفایل گوگل ثبت کنید.</li>
              <li>نشانی را حرف‌به‌حرف همان نشانی Google Business Profile وارد کنید (ناهماهنگی NAP = سیگنال منفی).</li>
              <li>شمارهٔ تماس را دقیقاً همان شمارهٔ گوگل‌مپ (۰۷۱-۳۲۶۲۲۴۹۳) وارد کنید.</li>
              <li>دسته‌بندی فعالیت و ساعات کاری را با پروفایل گوگل یکسان تنظیم و تأیید مالکیت را کامل کنید.</li>
              <li>لینک عمومی پروفایل بینگ را کپی و در همین بخش وارد کنید تا به sameAs سازمان تزریق شود.</li>
            </ol>
          </div>

          {/* پیش‌نمایش sameAs */}
          {settings.sameAsUrls && settings.sameAsUrls.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">sameAs نهایی اسکیما (زنده)</p>
              <ul dir="ltr" className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-muted/60 p-3 text-[11px] leading-5">
                {settings.sameAsUrls.map((u) => (
                  <li key={u} className="truncate text-muted-foreground">
                    <CheckCircle2 className="ml-1 inline h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    {u}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            نکته: لینک‌های خالی نادیده گرفته می‌شوند — هر لینک فقط وقتی معتبر (http/https) باشد به اسکیما اضافه می‌شود؛
            پروفایل ساختگی طبق سیاست sameAs سیگنال منفی دارد.
          </p>
        </CardContent>
      </Card>

      {/* راهنما */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>چطور بیشترین شانس نمایش ستاره را داشته باشیم؟</AlertTitle>
        <AlertDescription>
          <ul className="list-inside list-disc space-y-1.5 text-xs leading-6">
            <li>
              عدد امتیاز و تعداد نظر را <strong>دقیقاً همان پروفایل گوگل</strong> وارد کنید — ناسازگاری دادهٔ schema با پروفایل، اعتبار را کم می‌کند.
            </li>
            <li>
              ستاره معمولاً بین <strong>۱ تا ۴ هفته</strong> پس از خزش مجدد در نتایج ظاهر می‌شود (صفحات پرخزش سریع‌تر).
            </li>
            <li>
              نظرات را در گوگل‌مپ <strong>دوره‌به‌دوره بیشتر</strong> کنید (از مشتریان راضی با لینک ثبت نظر بخواهید) — تعداد بیشتر = اعتماد بیشتر = CTR بالاتر.
            </li>
            <li>
              بعد از ذخیره، از بخش «سایت‌مپ و فایل‌های سئو» دکمهٔ <strong>ایندکس فوری</strong> را بزنید تا گوگل زودتر صفحه‌ها را با ستارهٔ جدید ببیند.
            </li>
            <li>
              نمایش ستاره برای نرم‌افزار (SoftwareApplication) رایج است؛ گوگل برای مشاغل محلی امتیاز «خوداظهاری» را نشان نمی‌دهد — به همین دلیل امتیاز روی اسکیمای محصول نرم‌افزار تزریق می‌شود و در سایت هم بج قابل‌مشاهده قرار می‌گیرد.
            </li>
          </ul>
        </AlertDescription>
      </Alert>
    </div>
  );
}

export default GoogleMapsTab;
