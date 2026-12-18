"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

/* ============================================================
 * NewsletterForm — فرم خبرنامهٔ فوتر (v8 + TASK-3 دو-تم)
 * ============================================================
 * POST به /api/newsletter/subscribe — اندپوینت عمومیِ موجود با
 * اعتبارسنجی ایمیل + rate-limit + idempotent. بدون کتابخانه؛ فقط state.
 * (توجه: /api/leads برای شمارهٔ موبایل است و ایمیل نمی‌پذیرد.)
 * TASK-3: سطح/متن‌ها از --lnd-* تغذیه می‌شوند تا در فوترِ روشن، سبکِ روشن
 * و در فوتر تیره، سبکِ تیره بومی باشد (پراپ tone برای سازگاری نگه داشته
 * شده اما استایل از CSS تعیین می‌شود).
 */

type Status = "idle" | "sending" | "done" | "error";

/* tone — نگه داشته‌شده برای سازگاری API؛ استایل واقعی از --lnd-* (مُد-آگاه) */
export function NewsletterForm({ tone = "light" }: { tone?: "light" | "dark" }) {
  void tone; // استایل از CSS می‌آید — هر دو مُد خودکار درست‌اند
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<Status>("idle");
  const [message, setMessage] = React.useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "landing" }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setStatus("done");
        setMessage(data.message || "عضویت شما ثبت شد.");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data?.message || "خطا در ثبت — لطفاً دوباره تلاش کنید.");
      }
    } catch {
      setStatus("error");
      setMessage("خطای شبکه — لطفاً دوباره تلاش کنید.");
    }
  };

  return (
    <form onSubmit={submit} className="mt-3">
      <div className="flex gap-2">
        <label htmlFor="footer-newsletter-email" className="sr-only">
          ایمیل شما
        </label>
        <input
          id="footer-newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ایمیل شما"
          dir="ltr"
          autoComplete="email"
          className="lnd-input h-11 min-w-0 flex-1 rounded-xl px-3.5 text-[13px] font-semibold outline-none transition focus:border-primary/60 focus:ring-4 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-l from-teal-600 to-teal-500 px-4 text-[13px] font-extrabold text-white shadow-[0_6px_18px_rgba(13,148,136,.3)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "sending" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          عضویت
        </button>
      </div>
      <p
        role={status === "error" ? "alert" : undefined}
        className={`mt-2 flex items-start gap-1.5 text-[11px] font-bold leading-5 ${
          status === "error"
            ? "text-rose-600 dark:text-rose-300"
            : status === "done"
              ? "text-primary dark:text-teal-300"
              : "lnd-muted"
        }`}
      >
        {status === "done" && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        {status === "done" || status === "error"
          ? message
          : "بدون اسپم — لغو عضویت یک‌کلیکی در هر ایمیل."}
      </p>
    </form>
  );
}
