"use client";

import * as React from "react";
import {
  BadgeCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Megaphone,
  RotateCcw,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

/* ============================================================
 * LandingPromoTab — مدیریت تبلیغ محصول هم‌گروه در لندینگ (v59)
 * ============================================================
 *  • بنر مینیمال/مدرن داخل صفحهٔ اصلی (مثلاً افق پلاس — ofoghplus.ir)
 *  • فعال/غیرفعال + ویرایش عنوان/توضیح/دکمه/لینک/بج
 *  • پیش‌نمایش زنده همان بنری که در لندینگ دیده می‌شود
 *  • GET/POST /api/platform/settings/landing-promo
 * ============================================================ */

interface Promo {
  enabled: boolean;
  title: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  badge: string;
}

const EMPTY: Promo = {
  enabled: false,
  title: "",
  subtitle: "",
  description: "",
  ctaLabel: "",
  ctaUrl: "",
  badge: "",
};

export function LandingPromoTab({ token }: { token?: string }) {
  const [promo, setPromo] = React.useState<Promo | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/platform/settings/landing-promo", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data?.success) setPromo(data.data as Promo);
      else setMsg({ ok: false, text: data?.error || "خطا در دریافت تنظیمات" });
    } catch {
      setMsg({ ok: false, text: "خطا در ارتباط با سرور" });
    }
  }, [token]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof Promo>(k: K, v: Promo[K]) =>
    setPromo((p) => (p ? { ...p, [k]: v } : p));

  const save = async () => {
    if (!promo) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/platform/settings/landing-promo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(promo),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setPromo(data.data as Promo);
        setMsg({ ok: true, text: "تبلیغ لندینگ ذخیره شد — در صفحهٔ اصلی بلافاصله اعمال می‌شود." });
      } else {
        setMsg({ ok: false, text: data?.error || "ذخیره ناموفق بود" });
      }
    } catch {
      setMsg({ ok: false, text: "خطا در ارتباط با سرور" });
    } finally {
      setSaving(false);
    }
  };

  if (!promo) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <span className="text-sm font-semibold">در حال دریافت تنظیمات تبلیغ…</span>
      </div>
    );
  }

  const inputCls = "h-10 bg-background";

  return (
    <div className="space-y-6" dir="rtl">
      {/* هدر + کلید فعال/غیرفعال */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Megaphone className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h3 className="text-[14px] font-extrabold">تبلیغ محصول هم‌گروه در لندینگ</h3>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              بنر مینیمال در صفحهٔ اصلی سایت — پیش‌فرض: نرم‌افزار حسابداری افق پلاس (ofoghplus.ir)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Label htmlFor="promo-enabled" className="text-[12px] font-bold">
            {promo.enabled ? "فعال" : "غیرفعال"}
          </Label>
          <Switch
            id="promo-enabled"
            checked={promo.enabled}
            onCheckedChange={(v) => set("enabled", v)}
            aria-label="فعال یا غیرفعال کردن تبلیغ لندینگ"
          />
        </div>
      </div>

      {/* فرم ویرایش */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <div>
            <Label htmlFor="promo-title" className="text-[12.5px]">عنوان محصول</Label>
            <Input
              id="promo-title"
              className={inputCls}
              value={promo.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={90}
              placeholder="نرم‌افزار حسابداری افق پلاس"
            />
          </div>
          <div>
            <Label htmlFor="promo-subtitle" className="text-[12.5px]">زیرعنوان</Label>
            <Input
              id="promo-subtitle"
              className={inputCls}
              value={promo.subtitle}
              onChange={(e) => set("subtitle", e.target.value)}
              maxLength={120}
              placeholder="از همان تیم، برای حسابداری فروشگاه و شرکت شما"
            />
          </div>
          <div>
            <Label htmlFor="promo-desc" className="text-[12.5px]">توضیح کوتاه</Label>
            <Textarea
              id="promo-desc"
              value={promo.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={400}
              rows={4}
              placeholder="اگر علاوه بر اجارهٔ تجهیزات، حسابداری فروشگاه‌تان را هم دیجیتالی می‌خواهید…"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="promo-cta" className="text-[12.5px]">متن دکمه</Label>
              <Input
                id="promo-cta"
                className={inputCls}
                value={promo.ctaLabel}
                onChange={(e) => set("ctaLabel", e.target.value)}
                maxLength={40}
                placeholder="مشاهدهٔ افق پلاس"
              />
            </div>
            <div>
              <Label htmlFor="promo-url" className="text-[12.5px]">لینک دکمه</Label>
              <Input
                id="promo-url"
                className={inputCls}
                dir="ltr"
                value={promo.ctaUrl}
                onChange={(e) => set("ctaUrl", e.target.value)}
                maxLength={300}
                placeholder="https://ofoghplus.ir"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="promo-badge" className="text-[12.5px]">بج کوچک (اختیاری)</Label>
            <Input
              id="promo-badge"
              className={inputCls}
              value={promo.badge}
              onChange={(e) => set("badge", e.target.value)}
              maxLength={30}
              placeholder="محصول خواهری"
            />
          </div>

          {/* دکمه‌ها */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button onClick={save} disabled={saving} className="h-10 gap-2 font-bold">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
              ذخیرهٔ تبلیغ
            </Button>
            <Button
              variant="outline"
              className="h-10 gap-2 font-bold"
              onClick={() => void load()}
              disabled={saving}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              بازخوانی
            </Button>
          </div>
          {msg && (
            <p
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-[12.5px] font-semibold ${
                msg.ok
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400"
              }`}
            >
              {msg.text}
            </p>
          )}
        </div>

        {/* پیش‌نمایش زنده — همان بنر لندینگ */}
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-muted-foreground">
            <Eye className="h-4 w-4" aria-hidden />
            پیش‌نمایش زنده (دقیقاً مثل لندینگ)
          </p>
          <div className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-l from-emerald-500/[.07] via-card to-teal-500/[.05] p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              {promo.badge && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                  <BadgeCheck className="h-3 w-3" aria-hidden />
                  {promo.badge}
                </span>
              )}
              <span className="text-[11px] font-bold text-muted-foreground">معرفی محصول هم‌گروه</span>
            </div>
            <h3 className="mt-3 text-lg font-black tracking-tight text-foreground sm:text-xl">{promo.title}</h3>
            <p className="mt-1 text-[13px] font-bold text-emerald-700 dark:text-emerald-300">{promo.subtitle}</p>
            <p className="mt-3 max-w-xl text-[12.5px] leading-7 text-muted-foreground">{promo.description}</p>
            <a
              href={promo.ctaUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.preventDefault()}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 text-[13px] font-extrabold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              {promo.ctaLabel}
              <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
            {!promo.enabled && (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                <EyeOff className="h-3.5 w-3.5" aria-hidden />
                این بنر الان غیرفعال است و در لندینگ نمایش داده نمی‌شود
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
