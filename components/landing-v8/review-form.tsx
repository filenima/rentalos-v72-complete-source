"use client";

import * as React from "react";
import { CheckCircle2, Loader2, MessageSquarePlus, Send, Star } from "lucide-react";
import { toPersianDigits } from "@/lib/persian";

/* ============================================================
 * ReviewForm — «نظر خودتان را بنویسید» (v53)
 * ============================================================
 *  • ستارهٔ پیش‌فرض ۵ (طبق خواستهٔ مالک) — کاربر می‌تواند کم/زیاد کند
 *  • نام (لازم) + شغل/شهر (اختیاری) + متن نظر (لازم)
 *  • POST /api/reviews → PENDING → بعد از تأیید ادمین نمایش داده می‌شود
 *  • حالت موفقیت/خطا/ارسال — بدون toast خارجی (self-contained)
 * ============================================================ */

type Status = "idle" | "sending" | "done" | "error";

export function ReviewForm() {
  const [rating, setRating] = React.useState(5);
  const [hoverRating, setHoverRating] = React.useState(0);
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [content, setContent] = React.useState("");
  const [status, setStatus] = React.useState<Status>("idle");
  const [msg, setMsg] = React.useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setMsg("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role: role || undefined, content, rating }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string; error?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.error || "خطا در ثبت نظر");
      }
      setStatus("done");
      setMsg(data.message || "نظر شما ثبت شد.");
      setName("");
      setRole("");
      setContent("");
      setRating(5);
    } catch (err) {
      setStatus("error");
      setMsg(err instanceof Error ? err.message : "خطا در ثبت نظر — دوباره تلاش کنید.");
    }
  };

  if (status === "done") {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-500/25 bg-emerald-500/[.06] p-7 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
          <CheckCircle2 className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        </div>
        <h3 className="text-base font-extrabold text-foreground">از همراهی شما ممنونیم!</h3>
        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{msg}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 text-[13px] font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
        >
          ثبت نظر دیگر
        </button>
      </div>
    );
  }

  const inputCls =
    "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] text-foreground placeholder:text-muted-foreground/60 outline-none transition focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15";

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7"
      aria-label="فرم ثبت نظر"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <MessageSquarePlus className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-[15px] font-extrabold text-foreground">نظر شما دربارهٔ رنتال</h3>
          <p className="text-[11.5px] text-muted-foreground">تجربه‌تان را بنویسید تا دیگران در انتخابش مطمئن‌تر شوند.</p>
        </div>
      </div>

      {/* ستاره‌ها — پیش‌فرض ۵؛ m-fix: دکمه‌های ۴۴px لمسی + شکست ردیف در موبایل.
          m-fix(320px): جعبه در موبایل px-2 می‌گیرد و ستاره‌ها shrink-0 هستند تا
          پنج دکمهٔ ۴۴px در عرض ۳۲۰ له نشوند (قبلاً ۳۹px می‌شدند) */}
      <div className="mt-5 flex flex-col gap-2 rounded-xl border border-border bg-background/60 px-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <span className="text-[13px] font-semibold text-foreground/80">امتیاز شما:</span>
        <div className="flex items-center justify-center gap-0 sm:gap-0.5 sm:justify-end" role="radiogroup" aria-label="انتخاب امتیاز">
          {[1, 2, 3, 4, 5].map((n) => {
            const filled = (hoverRating || rating) >= n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${toPersianDigits(n)} ستاره`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition hover:bg-emerald-500/10 active:scale-90"
              >
                <Star
                  className={`h-6 w-6 transition-all duration-150 ${
                    filled ? "fill-emerald-400 text-emerald-400 scale-110" : "fill-transparent text-stone-300 dark:text-stone-600"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="rv-name" className="mb-1.5 block text-[12px] font-semibold text-foreground/70">نام شما *</label>
          <input
            id="rv-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={60}
            placeholder="مثلاً: رضا ک."
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="rv-role" className="mb-1.5 block text-[12px] font-semibold text-foreground/70">شغل / شهر (اختیاری)</label>
          <input
            id="rv-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            maxLength={80}
            placeholder="مثلاً: اجاره ژنراتور — شیراز"
            className={inputCls}
          />
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="rv-content" className="mb-1.5 block text-[12px] font-semibold text-foreground/70">نظر شما *</label>
        <textarea
          id="rv-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          minLength={10}
          maxLength={600}
          rows={4}
          placeholder="تجربه‌تان از کار با رنتال را بنویسید… (حداقل ۱۰ حرف)"
          className="w-full resize-y rounded-xl border border-border bg-background px-3.5 py-3 text-[13.5px] leading-7 text-foreground placeholder:text-muted-foreground/60 outline-none transition focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15"
        />
        <p className="mt-1 text-left text-[11px] text-muted-foreground" dir="rtl">
          {toPersianDigits(content.length)}/۶۰۰
        </p>
      </div>

      {status === "error" && (
        <p className="mt-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-600 dark:text-red-400">
          {msg}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending" || name.trim().length < 2 || content.trim().length < 10}
        className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-500 text-[14px] font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:from-emerald-400 hover:to-teal-400 active:scale-[.98] disabled:opacity-50"
      >
        {status === "sending" ? (
          <>
            <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
            در حال ثبت نظر…
          </>
        ) : (
          <>
            <Send className="h-4.5 w-4.5" aria-hidden="true" />
            ثبت نظر
          </>
        )}
      </button>
      <p className="mt-2.5 text-center text-[11px] leading-5 text-muted-foreground">
        نظر شما بعد از بررسی تیم ما (معمولاً چند ساعت) در سایت منتشر می‌شود.
      </p>
    </form>
  );
}
