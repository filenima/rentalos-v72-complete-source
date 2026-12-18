"use client";

// ============================================================
// components/services/lead-form.tsx — فرم جذب لید صفحات خدمات (fa/en)
// ------------------------------------------------------------
// • 'use client' — تنها جزء تعاملی صفحات خدمات؛ بقیه سرور-رندرند.
// • POST به /api/leads (API موجود — فیلدها با سورس آن هم‌خوان):
//     { name, phone, message, source: "contact", page }
//     • phone: موبایل ایران (۰۹xxxxxxxxx) — سرور نرمال می‌کند
//     • سرویس/موقعیت/واتس‌اپ/پیام داخل message ترکیب می‌شوند
//     • page: مسیر صفحه برای انتساب لید (صندوق لید سوپرادمین)
// • اعتبارسنجی کلاینت + حالت موفقیت/خطا + ارقام فارسی→لاتین
// ============================================================

import * as React from "react";
import { CheckCircle2, ChevronDown, Loader2, Send, ShieldCheck, Timer } from "lucide-react";
import {
  LEAD_LOCATIONS_EN,
  LEAD_LOCATIONS_FA,
  LEAD_SERVICE_OPTIONS,
} from "@/lib/services-content";

export interface ServiceLeadFormProps {
  locale: "fa" | "en";
  /** سرویس پیش‌فرض انتخابی (صفحات سرویس) */
  defaultService?: string;
  /** مسیر صفحه برای انتساب لید — مثل "/services/web-design" */
  page: string;
}

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** موبایل ایران → 09xxxxxxxxx (همان قرارداد /api/leads) */
function normalizeIranMobile(raw: string): string | null {
  const d = normalizeDigits(raw).replace(/[\s()\-.]/g, "");
  const m = d.match(/^(?:\+?98|0)?(9\d{9})$/);
  return m ? `0${m[1]}` : null;
}

const T = {
  fa: {
    title: "درخواست مشاورهٔ رایگان",
    subtitle: "فرم را پر کنید؛ کمتر از ۲ ساعت کاری دیگر با شما تماس می‌گیریم.",
    name: "نام و نام خانوادگی",
    namePlaceholder: "مثلاً: سارا محمدی",
    phone: "شمارهٔ موبایل (ایران)",
    phonePlaceholder: "۰۹۱۲۳۴۵۶۷۸۹",
    phoneHint: "برای تماس سریع؛ با همین شماره پیگیری می‌کنیم.",
    whatsapp: "واتس‌اپ / شمارهٔ خارج از کشور (اختیاری)",
    whatsappPlaceholder: "+1 416 000 0000",
    whatsappHint: "برای ایرانیان خارج از کشور — پاسخ روی واتس‌اپ.",
    location: "کشور و شهر",
    service: "سرویس موردنظر",
    message: "توضیح کوتاه (اختیاری)",
    messagePlaceholder: "نوع کسب‌وکار اجاره، تعداد تجهیزات، هدف شما…",
    submit: "ثبت درخواست مشاوره",
    submitting: "در حال ارسال…",
    successTitle: "درخواست شما ثبت شد",
    successBody: "کارشناس ما تا ۲ ساعت کاری دیگر تماس می‌گیرد.",
    errorName: "لطفاً نام خود را وارد کنید (حداقل ۲ حرف)",
    errorPhone: "شمارهٔ موبایل معتبر وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)",
    errorMessage: "متن توضیح خیلی طولانی است (حداکثر ۶۰۰ نویسه)",
    errorGeneric: "ارسال ناموفق بود؛ چند لحظه بعد دوباره تلاش کنید یا در واتس‌اپ پیام بدهید.",
    privacy: "اطلاعات شما فقط برای تماس مشاورهٔ رشد استفاده می‌شود؛ نه خبرنامه، نه تبلیغ.",
    replyBadges: ["پاسخ زیر ۲ ساعت کاری", "مشاورهٔ اول بدون هزینه", "پشتیبانی دو‌زبانه فارسی/انگلیسی"],
    serviceTag: "سرویس",
    locationTag: "موقعیت",
    whatsappTag: "واتس‌اپ",
    messageTag: "پیام",
  },
  en: {
    title: "Request a free consultation",
    subtitle: "Fill in the form and we will reach out within 2 business hours.",
    name: "Full name",
    namePlaceholder: "e.g. Sara Mohammadi",
    phone: "Mobile number (Iranian)",
    phonePlaceholder: "09123456789",
    phoneHint: "Our fastest callback channel.",
    whatsapp: "WhatsApp / number outside Iran (optional)",
    whatsappPlaceholder: "+1 416 000 0000",
    whatsappHint: "For Persian speakers abroad — we reply on WhatsApp.",
    location: "Country and city",
    service: "Service of interest",
    message: "Short description (optional)",
    messagePlaceholder: "Your rental niche, fleet size, goals…",
    submit: "Request consultation",
    submitting: "Sending…",
    successTitle: "Your request is registered",
    successBody: "A growth specialist will reach out within 2 business hours.",
    errorName: "Please enter your name (at least 2 characters)",
    errorPhone: "Enter a valid Iranian mobile number (e.g. 09123456789)",
    errorMessage: "The description is too long (max 600 characters)",
    errorGeneric: "Sending failed — please try again shortly or message us on WhatsApp.",
    privacy: "Your details are used only for the growth consultation — no newsletters, no ads.",
    replyBadges: ["Reply within 2 business hours", "First consult free of charge", "Bilingual Persian/English support"],
    serviceTag: "Service",
    locationTag: "Location",
    whatsappTag: "WhatsApp",
    messageTag: "Message",
  },
};

export function ServiceLeadForm({ locale, defaultService, page }: ServiceLeadFormProps) {
  const t = T[locale];
  const locations = locale === "fa" ? LEAD_LOCATIONS_FA : LEAD_LOCATIONS_EN;
  const defaultLocation = locations[0]?.options[0] ?? (locale === "fa" ? "ایران" : "Iran");
  const initialService =
    defaultService && LEAD_SERVICE_OPTIONS.some((o) => o.value === defaultService)
      ? defaultService
      : "growth-consult";

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [location, setLocation] = React.useState(defaultLocation);
  const [service, setService] = React.useState(initialService);
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const [feedback, setFeedback] = React.useState("");

  const isRtl = locale === "fa";
  const inputCls =
    "w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none backdrop-blur-sm transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20";
  const labelCls = "mb-1.5 block text-[13px] font-bold text-slate-200";
  const chevronSide = isRtl ? "left-3" : "right-3";
  const selectPad = isRtl ? "pr-4 pl-10" : "pl-4 pr-10";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback("");

    // اعتبارسنجی کلاینت
    if (name.trim().length < 2) {
      setStatus("error");
      setFeedback(t.errorName);
      return;
    }
    const normalizedPhone = normalizeIranMobile(phone);
    if (!normalizedPhone) {
      setStatus("error");
      setFeedback(t.errorPhone);
      return;
    }
    const trimmedMessage = message.trim();
    if (trimmedMessage.length > 600) {
      setStatus("error");
      setFeedback(t.errorMessage);
      return;
    }

    const serviceLabel =
      LEAD_SERVICE_OPTIONS.find((o) => o.value === service)?.[isRtl ? "faLabel" : "enLabel"] ?? service;

    // ترکیب سرویس/موقعیت/واتس‌اپ/پیام در message (فیلدهای مجاز API)
    const parts = [`${t.serviceTag}: ${serviceLabel}`, `${t.locationTag}: ${location}`];
    if (whatsapp.trim()) parts.push(`${t.whatsappTag}: ${whatsapp.trim()}`);
    if (trimmedMessage) parts.push(`${t.messageTag}: ${trimmedMessage}`);
    const composed = parts.join(" | ").slice(0, 1000);

    setStatus("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim().slice(0, 80),
          phone: normalizedPhone,
          message: composed,
          source: "contact",
          page,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string; error?: string };
      if (res.ok && data.success) {
        setStatus("done");
        setFeedback(data.message ?? t.successBody);
        setName("");
        setPhone("");
        setWhatsapp("");
        setMessage("");
      } else {
        setStatus("error");
        setFeedback(isRtl ? data.error ?? t.errorGeneric : t.errorGeneric);
      }
    } catch {
      setStatus("error");
      setFeedback(t.errorGeneric);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-emerald-950/40 backdrop-blur-xl sm:p-7"
      noValidate
    >
      <h3 className="text-lg font-extrabold text-white sm:text-xl">{t.title}</h3>
      <p className="mt-1.5 text-[13px] leading-6 text-slate-300">{t.subtitle}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`lead-name-${locale}`} className={labelCls}>
            {t.name} <span className="text-emerald-400">*</span>
          </label>
          <input
            id={`lead-name-${locale}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            placeholder={t.namePlaceholder}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor={`lead-phone-${locale}`} className={labelCls}>
            {t.phone} <span className="text-emerald-400">*</span>
          </label>
          <input
            id={`lead-phone-${locale}`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
            inputMode="tel"
            autoComplete="tel"
            placeholder={t.phonePlaceholder}
            className={`${inputCls} text-left`}
          />
          <p className="mt-1 text-[11px] leading-5 text-slate-400">{t.phoneHint}</p>
        </div>
        <div>
          <label htmlFor={`lead-whatsapp-${locale}`} className={labelCls}>
            {t.whatsapp}
          </label>
          <input
            id={`lead-whatsapp-${locale}`}
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            dir="ltr"
            inputMode="tel"
            placeholder={t.whatsappPlaceholder}
            className={`${inputCls} text-left`}
          />
          <p className="mt-1 text-[11px] leading-5 text-slate-400">{t.whatsappHint}</p>
        </div>
        <div>
          <label htmlFor={`lead-location-${locale}`} className={labelCls}>
            {t.location} <span className="text-emerald-400">*</span>
          </label>
          <div className="relative">
            <select
              id={`lead-location-${locale}`}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={`${inputCls} appearance-none ${selectPad} [&>optgroup]:bg-slate-900 [&>optgroup]:text-emerald-300 [&>option]:bg-slate-900 [&>option]:text-white`}
            >
              {locations.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown
              className={`pointer-events-none absolute ${chevronSide} top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400`}
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`lead-service-${locale}`} className={labelCls}>
            {t.service} <span className="text-emerald-400">*</span>
          </label>
          <div className="relative">
            <select
              id={`lead-service-${locale}`}
              value={service}
              onChange={(e) => setService(e.target.value)}
              className={`${inputCls} appearance-none ${selectPad} [&>option]:bg-slate-900 [&>option]:text-white`}
            >
              {LEAD_SERVICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {isRtl ? o.faLabel : o.enLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              className={`pointer-events-none absolute ${chevronSide} top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400`}
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`lead-message-${locale}`} className={labelCls}>
            {t.message}
          </label>
          <textarea
            id={`lead-message-${locale}`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={600}
            placeholder={t.messagePlaceholder}
            className={`${inputCls} min-h-24 resize-y`}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-7 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-400 disabled:translate-y-0 disabled:opacity-60"
        >
          {status === "sending" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t.submitting}
            </>
          ) : (
            <>
              <Send className={isRtl ? "h-4 w-4 -scale-x-100" : "h-4 w-4"} aria-hidden="true" />
              {t.submit}
            </>
          )}
        </button>
        <p className="flex items-center gap-1.5 text-[11.5px] leading-5 text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          {t.privacy}
        </p>
      </div>

      {status === "done" && (
        <div className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4" role="status">
          <p className="flex items-center gap-2 text-sm font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t.successTitle}
          </p>
          <p className={`mt-1 text-[12.5px] leading-6 text-emerald-100/85 ${isRtl ? "pr-6" : "pl-6"}`}>{feedback}</p>
        </div>
      )}
      {status === "error" && (
        <div className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 p-4" role="alert">
          <p className="text-[12.5px] font-semibold leading-6 text-red-300">{feedback}</p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5">
        {t.replyBadges.map((b) => (
          <span
            key={b}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-300"
          >
            <Timer className="h-3 w-3 text-emerald-400" aria-hidden="true" />
            {b}
          </span>
        ))}
      </div>
    </form>
  );
}
