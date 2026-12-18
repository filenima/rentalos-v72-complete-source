"use client";

import * as React from "react";
import { CheckCircle2, Loader2, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/* ============================================================
 * ProfileCompletionGate — تکمیل اجباری هویت پس از ورود (v59.1)
 * ============================================================
 * طبق خواستهٔ مالک: هر کسی که حساب می‌سازد و وارد می‌شود باید
 * «نام، نام خانوادگی و شمارهٔ تماس» ثبت کند.
 *
 * FIX(v61 — تداخل پاپ‌آپ‌ها، شکایت #۱ مالک):
 *  • «دوتاش باهم باز میشه و نمیشه روی اسم/فامیل/شماره کلیک کرد» →
 *    حالا گیت رویداد onOpenChange می‌فرستد؛ AppShell تا وقتی این گیت
 *    باز است هیچ دیالوگ دیگری (ویزارد راه‌اندازی/راهنما/ایمیل) رندر
 *    نمی‌کند و باز شدن خودکار ویزارد را تا بسته‌شدن گیت عقب می‌اندازد.
 *  • «یبار پر میشه دوباره نمایش میده انگار سیو نشده» → بعد از PATCH
 *    موفق، /api/auth/me دوباره خوانده می‌شود و فقط در صورت تأیید
 *    سرورِ ذخیره‌شدن هر سه فیلد، دیالوگ بسته می‌شود (verify-after-save).
 * ============================================================ */

interface MeShape {
  // FIX(BUGHUNT-P0): /api/auth/me کاربر را در «data» برمی‌گرداند (نه user)
  // — قبلاً data?.user همیشه undefined بود → گیت برای «هر» کاربری باز می‌شد
  // و پس از ذخیره، تأیید سرور همیشه شکست می‌خورد («انگار سیو نشده»).
  success?: boolean;
  data?: { name?: string | null; family?: string | null; phone?: string | null; isDemo?: boolean };
  // سازگاری با هر پاسخ آینده که user را جدا برگرداند
  user?: { name?: string | null; family?: string | null; phone?: string | null; isDemo?: boolean };
}

function extractMeUser(payload: unknown): MeShape["data"] {
  const d = payload as MeShape;
  return d?.data ?? d?.user ?? null;
}

type Status = "checking" | "hidden" | "open" | "saving" | "error";

export function ProfileCompletionGate({
  token,
  onOpenChange,
  onChecked,
}: {
  token: string | null;
  /** هر بار گیت باز/بسته شود صدا زده می‌شود تا AppShell هم‌زمانی دیالوگ‌ها را مدیریت کند */
  onOpenChange?: (open: boolean) => void;
  /** یک‌بار پس از پایان بررسی اولیه: آیا پروفایل ناقص است؟ */
  onChecked?: (needsProfile: boolean) => void;
}) {
  const [status, setStatus] = React.useState<Status>("checking");
  const [name, setName] = React.useState("");
  const [family, setFamily] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [err, setErr] = React.useState("");

  const notifyOpen = React.useCallback(
    (open: boolean) => {
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  // بررسی یک‌باره پس از لاگین
  React.useEffect(() => {
    if (!token) {
      setStatus("hidden");
      onChecked?.(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!res.ok) {
          if (alive) {
            setStatus("hidden");
            onChecked?.(false);
          }
          return;
        }
        const data = (await res.json()) as MeShape;
        const u = extractMeUser(data);
        if (!alive) return;
        // FIX(v69 — خواستهٔ مالک): «توی دمو لازم نیست اطلاعات اسم/فامیل/
        // موبایل وارد بشه» — کاربر دمو هرگز گیت تکمیل هویت را نمی‌بیند.
        if (u?.isDemo) {
          setStatus("hidden");
          onChecked?.(false);
          return;
        }
        const missing = !u?.name?.trim() || !u?.family?.trim() || !u?.phone?.trim();
        if (!missing) {
          setStatus("hidden");
          onChecked?.(false);
          return;
        }
        setName((u?.name || "").trim());
        setFamily((u?.family || "").trim());
        setPhone((u?.phone || "").trim());
        setStatus("open");
        onChecked?.(true);
        notifyOpen(true);
      } catch {
        if (alive) {
          setStatus("hidden"); // خطای شبکه گیت را قفل نمی‌کند
          onChecked?.(false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  if (status === "checking" || status === "hidden") return null;

  const nameOk = name.trim().length >= 2;
  const familyOk = family.trim().length >= 2;
  const phoneOk = /^09\d{9}$/.test(phone.replace(/\D/g, ""));
  const canSave = nameOk && familyOk && phoneOk && status !== "saving";

  const save = async () => {
    if (!canSave) return;
    setStatus("saving");
    setErr("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          family: family.trim(),
          phone: phone.replace(/\D/g, ""),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) throw new Error(data.error || "ذخیره ناموفق بود");

      // FIX(v61 — «سیو نشد»): پس از PATCH موفق، سرور را دوباره می‌پرسیم؛
      // اگر هر سه فیلد واقعاً ذخیره شده باشند بسته می‌شود — نه زودتر.
      const verify = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (verify.ok) {
        const vd = (await verify.json().catch(() => ({}))) as MeShape;
        const vu = extractMeUser(vd);
        const stillMissing = !vu?.name?.trim() || !vu?.family?.trim() || !vu?.phone?.trim();
        if (stillMissing) {
          throw new Error("ذخیره روی سرور تأیید نشد — دوباره تلاش کنید");
        }
      }

      notifyOpen(false);
      onChecked?.(false);
      setStatus("hidden");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "ذخیره ناموفق بود — دوباره تلاش کنید");
      setStatus("error");
    }
  };

  const inputCls = "h-11 bg-background";

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pcg-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
        {/* هدر */}
        <div className="relative bg-gradient-to-l from-emerald-500/15 via-teal-500/10 to-transparent px-6 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 id="pcg-title" className="text-[15px] font-extrabold text-foreground">
                یک لحظه؛ هویت‌تان را کامل کنیم
              </h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                نام، نام خانوادگی و شمارهٔ تماس برای صدور قرارداد و پشتیبانی لازم است.
              </p>
            </div>
          </div>
        </div>

        {/* فرم */}
        <div className="space-y-4 px-6 pb-6 pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pcg-name" className="mb-1.5 block text-[12px] font-bold">نام *</Label>
              <Input
                id="pcg-name"
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثلاً: رضا"
                maxLength={40}
                autoFocus
              />
            </div>
            <div>
              <Label htmlFor="pcg-family" className="mb-1.5 block text-[12px] font-bold">نام خانوادگی *</Label>
              <Input
                id="pcg-family"
                className={inputCls}
                value={family}
                onChange={(e) => setFamily(e.target.value)}
                placeholder="مثلاً: کریمی"
                maxLength={50}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="pcg-phone" className="mb-1.5 block text-[12px] font-bold">شمارهٔ موبایل *</Label>
            <Input
              id="pcg-phone"
              className={inputCls + " text-right"}
              dir="ltr"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 11))}
              placeholder="09123456789"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              فقط برای تماس فوری پشتیبانی و اطلاع‌رسانی سررسید قراردادها استفاده می‌شود.
            </p>
          </div>

          {status === "error" && err && (
            <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-600 dark:text-red-400">
              {err}
            </p>
          )}

          <Button
            onClick={save}
            disabled={!canSave}
            className="h-12 w-full gap-2 bg-gradient-to-l from-emerald-500 to-teal-500 text-[14px] font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:from-emerald-400 hover:to-teal-400"
          >
            {status === "saving" ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                در حال ذخیره…
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
                ذخیره و ادامه
              </>
            )}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            اطلاعات شما محرمانه است و در قراردادهای اجاره‌ی شما درج می‌شود.
          </p>
        </div>
      </div>
    </div>
  );
}
