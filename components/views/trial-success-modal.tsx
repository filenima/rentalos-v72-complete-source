"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Copy,
  Eye,
  EyeOff,
  Check,
  User,
  Lock,
  CalendarClock,
  AlertTriangle,
  Sparkles,
  ArrowLeft,
  Download,
  Zap,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits, toJalali } from "@/lib/persian";

export interface TrialCredentials {
  username: string;
  password: string;
  trialEndsAt: string;
  companyName?: string;
}

interface TrialSuccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credentials: TrialCredentials | null;
  onEnterPanel: () => void;
}

/** ثانیه‌های شمارش معکوس ورود خودکار */
const COUNTDOWN_SECONDS = 10;

/**
 * TrialSuccessModal — نمایش مدرن اطلاعات ورود حساب تریال (RENTALOS-B)
 * =================================================================================
 * بازطراحی: کارت slate تیره با قاب گرادیانی emerald/teal، اطلاعات ورود
 * درشتِ monospace با دکمه کپی جداگانه، «کپی همه»، «دانلود اطلاعات ورود
 * (.txt)» با نام فایل ajarban-login-{username}.txt و دکمه اصلی «ورود به
 * پنل» + شمارش معکوس ظریف «ورود خودکار تا X ثانیه».
 *
 * FIX(RENTALOS-B — توقف شمارش معکوس): قبلاً ریست شمارش (setCountdown(10) و
 * setCountdownPaused(false)) داخل همان افکتِ interval بود که countdownPaused
 * در deps آن بود → با اولین تعامل کاربر (pause=true) افکت دوباره اجرا و
 * pause بلافاصله false می‌شد؛ یعنی توقف کار نمی‌کرد و شمارش از ۱۰ شروع
 * مجدد می‌شد. حالا ریست در افکتی جدا (فقط open/credentials) انجام می‌شود.
 */
export function TrialSuccessModal({
  open,
  onOpenChange,
  credentials,
  onEnterPanel,
}: TrialSuccessModalProps) {
  const { toast } = useToast();
  const [showPassword, setShowPassword] = React.useState(false);
  const [copiedField, setCopiedField] = React.useState<
    "username" | "password" | "all" | null
  >(null);
  const [countdown, setCountdown] = React.useState(COUNTDOWN_SECONDS);
  // FIX(mobile): شمارش معکوس با اولین تعامل کاربر (کپی/نمایش رمز/دانلود) متوقف می‌شود
  // تا فرصت دیدن و کپی کردن اطلاعات وجود داشته باشد
  const [countdownPaused, setCountdownPaused] = React.useState(false);
  // جلوگیری از دوبار اجرا شدن ورود خودکار (StrictMode در dev updater را دوبار صدا می‌زند)
  const autoEnterFiredRef = React.useRef(false);

  // ریست وضعیت هنگام باز شدن مودال — فقط با تغییر open/credentials
  React.useEffect(() => {
    if (!open || !credentials) return;
    setCountdown(COUNTDOWN_SECONDS);
    setCountdownPaused(false);
    autoEnterFiredRef.current = false;
  }, [open, credentials]);

  // ورود خودکار بعد از ۱۰ ثانیه — با تعامل کاربر (countdownPaused) منجمد می‌ماند
  React.useEffect(() => {
    if (!open || !credentials) return;
    const interval = setInterval(() => {
      if (countdownPaused) return;
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          if (!autoEnterFiredRef.current) {
            autoEnterFiredRef.current = true;
            onEnterPanel();
          }
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [open, credentials, onEnterPanel, countdownPaused]);

  React.useEffect(() => {
    if (!open) {
      setShowPassword(false);
      setCopiedField(null);
    }
  }, [open]);

  if (!credentials) return null;

  const trialEnd = new Date(credentials.trialEndsAt);
  const trialEndsJalali = toJalali(trialEnd);
  // روزهای باقی‌ماندهٔ واقعی (قبلاً ۱۴ هاردکد بود)
  const daysLeft = Math.max(
    0,
    Math.ceil((trialEnd.getTime() - Date.now()) / 86_400_000)
  );
  // آدرس ورود برای فایل/کپی — فقط سمت کلاینت (این کامپوننت ssr:false لود می‌شود)
  const loginUrl = typeof window !== "undefined" ? window.location.origin : "";

  const copyToClipboard = async (
    text: string,
    field: "username" | "password" | "all"
  ) => {
    setCountdownPaused(true); // تعامل کاربر — شمارش معکوس متوقف
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      // Fallback برای مرورگرهای قدیمی/WebView که clipboard API ندارند (موبایل)
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedField(field);
      toast({
        title: "کپی شد",
        description: "اطلاعات در حافظه کپی شد.",
      });
      setTimeout(() => setCopiedField(null), 2000);
    } else {
      toast({
        title: "خطا در کپی",
        description: "لطفاً به‌صورت دستی کپی کنید (متن قابل انتخاب است).",
        variant: "destructive",
      });
    }
  };

  /** متن کامل اطلاعات ورود — برای «کپی همه» (سازمان + آدرس ورود + یوزرنیم/رمز + انقضا) */
  const credentialsText = [
    ...(credentials.companyName ? [`نام سازمان: ${credentials.companyName}`] : []),
    ...(loginUrl ? [`آدرس ورود: ${loginUrl}`] : []),
    `نام کاربری: ${credentials.username}`,
    `رمز عبور: ${credentials.password}`,
    `تاریخ پایان تریال: ${trialEndsJalali}`,
  ].join("\n");

  const handleCopyAll = () => {
    copyToClipboard(credentialsText, "all");
  };

  const handleDownloadCredentials = () => {
    try {
      const lines = [
        "اطلاعات ورود رنتال — لطفاً نگه دارید",
        "===========================================",
        "",
        ...(credentials.companyName
          ? [`نام سازمان: ${credentials.companyName}`]
          : []),
        ...(loginUrl ? [`آدرس ورود: ${loginUrl}`] : []),
        `نام کاربری: ${credentials.username}`,
        `رمز عبور: ${credentials.password}`,
        `تاریخ پایان تریال: ${trialEndsJalali}`,
        "",
        "تاریخ تولید: " + new Date().toLocaleString("fa-IR"),
        "",
        "هشدار: این اطلاعات را در جای امنی ذخیره کنید.",
        "برای ورود مجدد به پنل، به «آدرس ورود» بالا بروید و نام کاربری و رمز عبور را وارد کنید.",
        "در صورت گم کردن رمز، بازیابی فقط از طریق پشتیبانی امکان‌پذیر است.",
      ];
      const fileContent = lines.join("\n") + "\n";
      const blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      // RENTALOS-B: نام فایل با برند جدید (قبلاً hoshhesab-login-… بود)
      a.download = `ajarban-login-${credentials.username}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      // آزاد کردن URL پس از مدت کوتاهی
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast({
        title: "دانلود شروع شد",
        description: "فایل اطلاعات ورود (ajarban-login) دانلود می‌شود.",
      });
    } catch {
      toast({
        title: "خطا در دانلود",
        description: "لطفاً به‌صورت دستی اطلاعات را کپی کنید.",
        variant: "destructive",
      });
    }
  };

  const handleEnterPanelNow = () => {
    // RENTALOS-B(FIX — مسابقهٔ ناوبری): قبلاً اول onOpenChange(false) صدا
    // زده می‌شد که در AuthGate به window.location.assign("/") ترجمه می‌شود؛
    // سپس onEnterPanel ناوبری به /app را شروع می‌کرد. روی سرور dev که کامپایل
    // /app کند است، ناوبری لندیننگ تقریباً همیشه زودتر commit می‌شد و کاربر
    // به‌جای پنل در صفحهٔ اصلی می‌ماند. حالا اول onEnterPanel (پرچم ورود در
    // والد ست می‌شود) و بعد بستن مودال اجرا می‌شود.
    onEnterPanel();
    onOpenChange(false);
  };

  // استایل‌های مشترک — زمینهٔ تیرهٔ ثابت (کارت slate مستقل از تم روشن/تاریک)
  const fieldShellClass =
    "flex-1 min-w-0 rounded-xl border border-teal-400/20 bg-slate-900/80 px-3 py-3 text-sm sm:text-[15px] font-mono text-emerald-100 select-all break-all leading-relaxed shadow-inner";
  const iconBtnClass =
    "h-10 w-10 sm:h-9 sm:w-9 shrink-0 border-teal-400/25 bg-slate-900/80 text-emerald-300 hover:bg-slate-800 hover:border-teal-400/45 hover:text-emerald-200";
  const secondaryBtnClass =
    "text-xs sm:text-sm border-teal-400/25 bg-teal-400/10 text-teal-100 hover:bg-teal-400/20 hover:text-teal-50 hover:border-teal-400/40";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* FIX(mobile): max-height + اسکرول عمودی — قبلاً overflow-hidden بود و در موبایل
      اطلاعات ورود بیرون از کادر می‌افتاد و نه دیده می‌شد نه قابل کپی بود.
      FIX(21-C): w-[95vw] صریح + max-h-[92dvh] — همیشه مرکز‌چین و درون viewport؛
      پهنای موبایل ۹۵٪ صفحه (الگوی سراسری globals.css هم همین را تضمین می‌کند). */}
      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-md sm:max-w-md p-0 gap-0 border-0 bg-transparent shadow-none max-h-[92dvh] overflow-y-auto overscroll-contain"
      >
        {/* قاب گرادیانی emerald/teal دور کارت slate تیره (RENTALOS-B) */}
        <div className="rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-400/60 p-[1.5px] shadow-2xl shadow-emerald-500/25">
          <div className="relative overflow-hidden rounded-[calc(1rem-1.5px)] bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
            {/* دکمه بستن — رنگ روشن برای زمینهٔ تیره (a11y: برچسب sr-only) */}
            <DialogClose
              className="absolute top-3.5 right-3.5 z-20 rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              aria-label="بستن"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogClose>

            {/* هدر — درخشش emerald/teal روی slate تیره */}
            <div className="relative overflow-hidden px-4 sm:px-6 pt-6 sm:pt-7 pb-5 shrink-0">
              <div className="absolute inset-0" aria-hidden="true">
                <div className="absolute -top-20 -right-10 h-48 w-48 rounded-full bg-emerald-400/25 blur-3xl orb-float" />
                <div
                  className="absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-teal-400/20 blur-3xl orb-float"
                  style={{ animationDelay: "5s" }}
                />
              </div>
              <DialogHeader className="relative space-y-3">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", duration: 0.7 }}
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/15 backdrop-blur-md mx-auto"
                >
                  <Sparkles className="h-7 w-7 text-emerald-300" aria-hidden="true" />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Badge className="mb-2 border-emerald-400/30 bg-emerald-400/10 text-emerald-300 backdrop-blur">
                    تریال ۷ روزه فعال شد
                  </Badge>
                  <DialogTitle className="text-2xl font-bold tracking-tight text-center text-slate-50">
                    حساب شما ساخته شد
                  </DialogTitle>
                  <DialogDescription className="text-sm text-center text-slate-400">
                    ۷ روز رایگان — بدون نیاز به کارت اعتباری
                  </DialogDescription>
                </motion.div>
              </DialogHeader>
            </div>

            {/* بدنه — اطلاعات ورود */}
            <div className="px-4 sm:px-6 pb-5 sm:pb-6 space-y-3 sm:space-y-4">
              {credentials.companyName && (
                <div className="rounded-xl border border-teal-400/15 bg-slate-900/60 px-3.5 py-2.5 text-center">
                  <p className="text-[11px] text-slate-500 mb-0.5">سازمان</p>
                  <p className="text-sm font-semibold text-slate-100">
                    {credentials.companyName}
                  </p>
                </div>
              )}

              {/* نام کاربری — درشت و monospace با کپی جداگانه */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-emerald-400/80" aria-hidden="true" />
                  نام کاربری
                </label>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className={fieldShellClass} dir="ltr">
                    {credentials.username}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className={iconBtnClass}
                    onClick={() => copyToClipboard(credentials.username, "username")}
                    aria-label="کپی نام کاربری"
                  >
                    {copiedField === "username" ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* رمز عبور — درشت و monospace با نمایش/کپی */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-emerald-400/80" aria-hidden="true" />
                  رمز عبور
                </label>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className={fieldShellClass} dir="ltr">
                    {showPassword
                      ? credentials.password
                      : "•".repeat(Math.min(credentials.password.length, 14))}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className={iconBtnClass}
                    onClick={() => {
                      setShowPassword((s) => !s);
                      setCountdownPaused(true); // تعامل کاربر — توقف شمارش معکوس
                    }}
                    aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className={iconBtnClass}
                    onClick={() => copyToClipboard(credentials.password, "password")}
                    aria-label="کپی رمز عبور"
                  >
                    {copiedField === "password" ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* تاریخ پایان تریال */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-emerald-400/80" aria-hidden="true" />
                  تاریخ پایان تریال
                </label>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border border-teal-400/15 bg-slate-900/60 px-3.5 py-2.5">
                  <span className="text-sm text-slate-100 tnum">{trialEndsJalali}</span>
                  <span className="text-[11px] text-slate-500 tnum">
                    ({toPersianDigits(daysLeft)} روز باقی‌مانده)
                  </span>
                </div>
              </div>

              {/* هشدار */}
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2.5 text-xs text-amber-100/90">
                <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <span className="font-semibold text-amber-200">این اطلاعات را ذخیره کنید</span> — برای ورود مجدد به آن نیاز دارید. در صورت گم شدن، بازیابی رمز فقط از طریق پشتیبانی امکان‌پذیر است.
                </p>
              </div>

              {/* نوار شمارش معکوس */}
              <div
                className="relative h-1 w-full overflow-hidden rounded-full bg-slate-800"
                aria-hidden="true"
              >
                <div
                  className="absolute inset-y-0 right-0 bg-gradient-to-l from-emerald-400 to-teal-400 transition-all duration-1000 ease-linear"
                  style={{ width: `${(countdown / COUNTDOWN_SECONDS) * 100}%` }}
                />
              </div>

              {/* دکمه‌های کپی همه و دانلود */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <Button
                  variant="outline"
                  className={secondaryBtnClass}
                  onClick={handleCopyAll}
                >
                  {copiedField === "all" ? (
                    <Check className="h-4 w-4 me-2 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4 me-2" />
                  )}
                  کپی همه
                </Button>
                <Button
                  variant="outline"
                  className={secondaryBtnClass}
                  onClick={() => {
                    setCountdownPaused(true);
                    handleDownloadCredentials();
                  }}
                >
                  <Download className="h-4 w-4 me-2" />
                  دانلود اطلاعات ورود (.txt)
                </Button>
              </div>

              {/* دکمه اصلی ورود به پنل — گرادیان emerald/teal تمام عرض */}
              <Button
                className="w-full relative border-0 bg-gradient-to-l from-emerald-400 to-teal-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/25 hover:from-emerald-300 hover:to-teal-300 hover:text-slate-950"
                size="lg"
                onClick={handleEnterPanelNow}
              >
                <Zap className="h-4 w-4 me-2" aria-hidden="true" />
                <span>ورود به پنل</span>
                {countdown > 0 && !countdownPaused && (
                  <span className="me-2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/20 text-[10px] tnum">
                    {toPersianDigits(countdown)}
                  </span>
                )}
                <ArrowLeft className="h-4 w-4 me-2" aria-hidden="true" />
              </Button>

              <p className="text-center text-[10.5px] text-slate-500 leading-relaxed">
                {countdownPaused
                  ? "ورود خودکار متوقف شد — وقتی آماده بودید دکمه ورود را بزنید"
                  : countdown > 0
                    ? `ورود خودکار تا ${toPersianDigits(countdown)} ثانیه دیگر`
                    : "در حال ورود به پنل…"}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
