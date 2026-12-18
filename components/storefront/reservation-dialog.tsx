"use client";

import * as React from "react";
import { CalendarCheck, CheckCircle2, Loader2, Package, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits } from "@/lib/persian";
import { rialToTomanLabel, type StorefrontProductDTO } from "@/lib/storefront";
import { ShamsiRangePicker, type ShamsiRange } from "@/components/storefront/shamsi-range-picker";

/* ============================================================
 * ReservationDialog — رزرو تجهیز از ویترین اجاره (v59)
 * ============================================================
 * مشتری بازهٔ اجاره را با تقویم شمسی انتخاب می‌کند + تعداد و مشخصات؛
 * درخواست به مالک می‌رود و کد رهگیری می‌گیرد.
 *  POST /api/storefront/[slug]/reservations
 * ============================================================ */

/** تعداد شب/روز بازهٔ انتخابی — همان منطق ShamsiRangePicker (فقط نمایش) */
function daysBetweenISO(startISO: string | null, endISO: string | null): number {
  if (!startISO || !endISO) return 0;
  const a = new Date(`${startISO}T00:00:00`).getTime();
  const b = new Date(`${endISO}T00:00:00`).getTime();
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

export function ReservationDialog({
  open,
  onClose,
  slug,
  product,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
  product: StorefrontProductDTO | null;
}) {
  const { toast } = useToast();
  const [range, setRange] = React.useState<ShamsiRange>({ startISO: null, endISO: null });
  const [qty, setQty] = React.useState(1);
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [note, setNote] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [result, setResult] = React.useState<{ code: string } | null>(null);
  const [err, setErr] = React.useState("");

  // ریست هنگام باز شدن برای کالای جدید
  React.useEffect(() => {
    if (open) {
      setRange({ startISO: null, endISO: null });
      setQty(1);
      setErr("");
      setResult(null);
    }
  }, [open, product?.id]);

  if (!open || !product) return null;

  const nameOk = name.trim().length >= 2;
  const phoneOk = /^09\d{9}$/.test(phone.replace(/\D/g, ""));
  const canSubmit = Boolean(range.startISO && range.endISO) && nameOk && phoneOk && !sending;

  // خلاصهٔ برآورد هزینه — صرفاً نمایشی از همان فیلدهای DTO
  const days = daysBetweenISO(range.startISO, range.endISO);
  const estimateRial = days > 0 ? BigInt(product.priceRial) * BigInt(days) * BigInt(qty) : null;

  const submit = async () => {
    if (!canSubmit || !range.startISO || !range.endISO) return;
    setSending(true);
    setErr("");
    try {
      const res = await fetch(`/api/storefront/${encodeURIComponent(slug)}/reservations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          customerName: name.trim(),
          customerPhone: phone.replace(/\D/g, ""),
          startISO: range.startISO,
          endISO: range.endISO,
          qty,
          note: note.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; code?: string; error?: string };
      if (!res.ok || !data.success) throw new Error(data.error || "ثبت رزرو ناموفق بود");
      setResult({ code: data.code || "" });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "ثبت رزرو ناموفق بود");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rsv-title"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-border/60 bg-background shadow-2xl sm:rounded-3xl">
        {/* هدر */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border/60 bg-background/90 px-5 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25">
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="rsv-title" className="text-[14.5px] font-extrabold text-foreground">
                {result ? "رزرو ثبت شد" : `رزرو «${product.name}»`}
              </h2>
              <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground">
                {result ? "کد رهگیری را نگه دارید" : "بازهٔ اجاره را با تقویم شمسی انتخاب کنید"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {result ? (
          /* حالت موفقیت */
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/12 ring-8 ring-emerald-500/[0.07]">
              <CheckCircle2 className="h-9 w-9 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </span>
            <h3 className="text-base font-extrabold text-foreground">درخواست رزرو شما ثبت شد!</h3>
            <p className="mt-2 max-w-sm text-[12.5px] leading-7 text-muted-foreground">
              مالک ویترین درخواست را بررسی می‌کند و برای تأیید نهایی با شما تماس می‌گیرد.
            </p>
            <div className="mt-5 flex flex-col items-center gap-1.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.08] px-8 py-3.5">
              <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">کد رهگیری رزرو</span>
              <p className="font-mono text-xl font-black tracking-widest text-emerald-700 dark:text-emerald-300" dir="ltr">
                {result.code}
              </p>
            </div>
            <Button
              onClick={onClose}
              className="mt-7 h-11 gap-2 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-600 px-8 text-[13.5px] font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:from-emerald-400 hover:to-teal-500"
            >
              متوجه شدم
            </Button>
          </div>
        ) : (
          /* فرم رزرو */
          <div className="space-y-4 px-5 py-5">
            {/* کارت خلاصهٔ کالا — همان فیلدهای DTO */}
            <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-muted/40 p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Package className="h-5 w-5 text-muted-foreground/50" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-extrabold text-foreground">{product.name}</p>
                <p className="mt-0.5 text-[12px] font-bold text-primary">{rialToTomanLabel(product.priceRial)}</p>
              </div>
            </div>

            <ShamsiRangePicker value={range} onChange={setRange} />

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="rsv-name" className="mb-1.5 block text-[12px] font-bold">نام و نام خانوادگی *</Label>
                <Input
                  id="rsv-name"
                  className="h-11 rounded-2xl bg-background"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="رضا کریمی"
                  maxLength={60}
                />
              </div>
              <div>
                <Label htmlFor="rsv-phone" className="mb-1.5 block text-[12px] font-bold">موبایل *</Label>
                <Input
                  id="rsv-phone"
                  className="h-11 rounded-2xl bg-background text-right"
                  dir="ltr"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 11))}
                  placeholder="09123456789"
                />
              </div>
              <div>
                <Label htmlFor="rsv-qty" className="mb-1.5 block text-[12px] font-bold">تعداد</Label>
                <div className="flex h-11 items-center justify-between rounded-2xl border border-border/70 bg-background px-2">
                  <button
                    type="button"
                    aria-label="افزایش"
                    onClick={() => setQty((q) => Math.min(99, q + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[16px] font-black text-foreground/70 transition hover:bg-emerald-500/15 hover:text-emerald-700"
                  >
                    +
                  </button>
                  <span className="min-w-10 text-center text-[13.5px] font-extrabold text-foreground tabular-nums">
                    {toPersianDigits(qty)}
                  </span>
                  <button
                    type="button"
                    aria-label="کاهش"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[16px] font-black text-foreground/70 transition hover:bg-emerald-500/15 hover:text-emerald-700"
                  >
                    −
                  </button>
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="rsv-note" className="mb-1.5 block text-[12px] font-bold">توضیح (اختیاری)</Label>
              <Textarea
                id="rsv-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={400}
                placeholder="مثلاً: تحویل ساعت ۹ صبح محل پروژه"
                className="rounded-2xl bg-background"
              />
            </div>

            {/* خلاصهٔ برآورد هزینه — نمایشی (پرداخت بعد از تأیید) */}
            {estimateRial !== null ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/[0.06] px-4 py-3">
                <p className="text-[12px] font-bold text-foreground/75">
                  برآورد اجاره: {toPersianDigits(days)} روز × {toPersianDigits(qty)} عدد
                </p>
                <p className="text-[14px] font-black tabular-nums text-primary">
                  {rialToTomanLabel(estimateRial.toString())}
                </p>
              </div>
            ) : null}

            {err && (
              <p role="alert" className="rounded-2xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] font-bold text-red-600 dark:text-red-400">
                {err}
              </p>
            )}

            <Button
              onClick={submit}
              disabled={!canSubmit}
              className="h-12 w-full gap-2 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-600 text-[14px] font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:from-emerald-400 hover:to-teal-500"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                  در حال ثبت…
                </>
              ) : (
                <>
                  <CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />
                  ثبت درخواست رزرو
                </>
              )}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              ثبت رزرو رایگان است؛ پرداخت بعد از تأیید و تحویل انجام می‌شود.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
