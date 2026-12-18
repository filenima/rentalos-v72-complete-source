"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  History,
  Loader2,
  Network,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { authFetch } from "@/lib/auth-fetch";
import { toPersianDigits } from "@/lib/persian";

/* ============================================================
 * CustomerScreeningModule — شبکهٔ اعتماد: استعلام کد ملی مشتری (v59)
 * ============================================================
 * «لیست سیاه متقلبین بین مغازه‌های عضو» — شبکه‌ای از اعتماد.
 *
 *  ۱) استعلام: کد ملی + چک‌سام رسمی + سابقهٔ فروشگاه شما + گزارش‌های
 *     تقلب از فروشگاه‌های دیگرِ عضو شبکه (ناشناس)
 *  ۲) گزارش تقلب: مشتری بدکرد → به شبکه اضافه می‌شود → بقیه اعضا
 *     هشدارش را می‌بینند (قابل پس‌گرفتن)
 *  ۳) استعلام‌ها و گزارش‌های من — شفاف و قابل مدیریت
 * ============================================================ */

interface ScreenResult {
  valid: boolean;
  result: "CLEAN" | "RISKY" | "INVALID";
  customerName: string | null;
  maskedId: string;
  network: {
    storeCount: number;
    reports: Array<{
      reason: string;
      equipmentName: string | null;
      amountToman: number | null;
      daysAgo: number;
    }>;
  };
  ownHistory: number;
  advice: string;
}

interface MyReport {
  id: string;
  nationalId: string;
  customerName: string;
  reason: string;
  equipmentName: string | null;
  amountToman: number | null;
  status: string;
  createdAt: string;
}

interface MyScreening {
  id: string;
  nationalId: string;
  customerName: string | null;
  result: string;
  networkReports: number;
  createdAt: string;
}

export function CustomerScreeningModule() {
  const [tab, setTab] = React.useState<"screen" | "report" | "mine">("screen");

  // استعلام
  const [nid, setNid] = React.useState("");
  const [cname, setCname] = React.useState("");
  const [checking, setChecking] = React.useState(false);
  const [result, setResult] = React.useState<ScreenResult | null>(null);
  const [err, setErr] = React.useState("");

  // گزارش
  const [rNid, setRNid] = React.useState("");
  const [rName, setRName] = React.useState("");
  const [rReason, setRReason] = React.useState("");
  const [rEquip, setREquip] = React.useState("");
  const [rAmount, setRAmount] = React.useState("");
  const [reporting, setReporting] = React.useState(false);
  const [reportMsg, setReportMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  // من
  const [myReports, setMyReports] = React.useState<MyReport[] | null>(null);
  const [myScreenings, setMyScreenings] = React.useState<MyScreening[] | null>(null);

  const loadMine = React.useCallback(async () => {
    try {
      const res = await authFetch("/api/rental/national-id", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setMyReports(json.myReports || []);
        setMyScreenings(json.myScreenings || []);
      }
    } catch {
      /* ignore */
    }
  }, []);

  React.useEffect(() => {
    if (tab === "mine" && myReports === null) void loadMine();
  }, [tab, myReports, loadMine]);

  const screen = async () => {
    const code = nid.replace(/\D/g, "").slice(0, 10);
    if (code.length !== 10) {
      setErr("کد ملی باید ۱۰ رقم باشد");
      setResult(null);
      return;
    }
    setChecking(true);
    setErr("");
    setResult(null);
    try {
      const res = await authFetch("/api/rental/national-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nationalId: code, customerName: cname || undefined }),
      });
      const json = await res.json();
      if (res.ok && json?.success) setResult(json as ScreenResult);
      else setErr(json?.error || "استعلام ناموفق بود");
    } catch {
      setErr("خطا در ارتباط با سرور");
    } finally {
      setChecking(false);
    }
  };

  const sendReport = async () => {
    const code = rNid.replace(/\D/g, "").slice(0, 10);
    if (code.length !== 10 || rReason.trim().length < 5) {
      setReportMsg({ ok: false, text: "کد ملی ۱۰ رقمی و شرح دقیق تقلب (حداقل ۵ حرف) لازم است" });
      return;
    }
    setReporting(true);
    setReportMsg(null);
    try {
      const res = await authFetch("/api/rental/national-id?action=report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nationalId: code,
          customerName: rName || undefined,
          reason: rReason.trim(),
          equipmentName: rEquip || undefined,
          amountToman: rAmount ? Number(rAmount.replace(/\D/g, "")) : undefined,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setReportMsg({ ok: true, text: json.message || "گزارش ثبت شد" });
        setRNid("");
        setRName("");
        setRReason("");
        setREquip("");
        setRAmount("");
        setMyReports(null);
      } else {
        setReportMsg({ ok: false, text: json?.error || "ثبت گزارش ناموفق بود" });
      }
    } catch {
      setReportMsg({ ok: false, text: "خطا در ارتباط با سرور" });
    } finally {
      setReporting(false);
    }
  };

  const retract = async (id: string) => {
    try {
      await authFetch(`/api/rental/national-id?retract=${encodeURIComponent(id)}`, { method: "GET" });
      await loadMine();
    } catch {
      /* ignore */
    }
  };

  const nidOk = nid.replace(/\D/g, "").length === 10;

  return (
    <div dir="rtl" className="space-y-5">
      {/* هدر شبکهٔ اعتماد */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-l from-emerald-500/10 via-card to-teal-500/5 p-5 sm:p-6">
        <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25">
              <Network className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-black tracking-tight text-foreground">شبکهٔ اعتماد اجاره‌دهندگان</h2>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                استعلام کد ملی مشتری قبل از قرارداد + لیست سیاه مشترک متقلبین بین همهٔ فروشگاه‌های عضو
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            اعتبارسنجی رسمی کد ملی
          </Badge>
        </div>
      </div>

      {/* تب‌ها */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "screen", label: "استعلام مشتری", icon: ScanSearch },
            { id: "report", label: "گزارش متقلب", icon: UserPlus },
            { id: "mine", label: "استعلام‌ها و گزارش‌های من", icon: History },
          ] as const
        ).map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? "default" : "outline"}
            className={`gap-1.5 rounded-full ${tab === t.id ? "bg-gradient-to-l from-emerald-500 to-teal-500 text-white" : ""}`}
            onClick={() => setTab(t.id)}
          >
            <t.icon className="h-4 w-4" aria-hidden="true" />
            {t.label}
          </Button>
        ))}
      </div>

      {/* ===== تب استعلام ===== */}
      {tab === "screen" && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <Label htmlFor="scr-nid" className="mb-1.5 block text-[12px] font-bold">کد ملی مشتری *</Label>
                <Input
                  id="scr-nid"
                  dir="ltr"
                  inputMode="numeric"
                  className="h-11 bg-background text-right"
                  value={nid}
                  onChange={(e) => setNid(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
                  placeholder="0012345678"
                />
              </div>
              <div>
                <Label htmlFor="scr-name" className="mb-1.5 block text-[12px] font-bold">نام مشتری (اختیاری)</Label>
                <Input
                  id="scr-name"
                  className="h-11 bg-background"
                  value={cname}
                  onChange={(e) => setCname(e.target.value)}
                  placeholder="مثلاً: رضا کریمی"
                  maxLength={60}
                />
              </div>
              <div className="flex items-end">
                <Button
                  onClick={screen}
                  disabled={checking || !nidOk}
                  className="h-11 w-full gap-2 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-500 font-extrabold text-white sm:w-auto sm:px-6"
                >
                  {checking ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ScanSearch className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                  استعلام
                </Button>
              </div>
            </div>
            {err && (
              <p role="alert" className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-600 dark:text-red-400">
                {err}
              </p>
            )}
          </div>

          {/* نتیجهٔ استعلام */}
          {result && (
            <div
              className={`overflow-hidden rounded-2xl border-2 p-5 ${
                result.result === "CLEAN"
                  ? "border-emerald-500/30 bg-emerald-500/[.06]"
                  : result.result === "RISKY"
                    ? "border-red-500/30 bg-red-500/[.06]"
                    : "border-amber-500/30 bg-amber-500/[.06]"
              }`}
              role="status"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${
                      result.result === "CLEAN"
                        ? "bg-gradient-to-br from-emerald-500 to-teal-500"
                        : result.result === "RISKY"
                          ? "bg-gradient-to-br from-red-500 to-rose-600"
                          : "bg-gradient-to-br from-amber-500 to-orange-500"
                    }`}
                  >
                    {result.result === "CLEAN" ? (
                      <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                    ) : result.result === "RISKY" ? (
                      <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-6 w-6" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className="text-[15px] font-black text-foreground">
                      {result.result === "CLEAN"
                        ? "مشخصات معتبر — سابقهٔ تقلبی ثبت نشده"
                        : result.result === "RISKY"
                          ? `هشدار قرمز: تقلب در ${toPersianDigits(result.network.storeCount)} فروشگاه دیگر`
                          : "کد ملی نامعتبر است"}
                    </p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      {result.customerName ? `${result.customerName} — ` : ""}کد {result.maskedId}
                    </p>
                  </div>
                </div>
                {result.ownHistory > 0 && (
                  <Badge variant="outline" className="bg-muted">
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    {toPersianDigits(result.ownHistory)} استعلام قبلی در فروشگاه شما
                  </Badge>
                )}
              </div>

              <p className={`mt-4 rounded-xl px-3.5 py-2.5 text-[12.5px] font-bold leading-6 ${
                result.result === "RISKY" ? "bg-red-500/10 text-red-700 dark:text-red-300" : "bg-background/70 text-foreground/80"
              }`}>
                {result.advice}
              </p>

              {/* گزارش‌های شبکه */}
              {result.network.reports.length > 0 && (
                <ul className="mt-4 space-y-2" role="list">
                  {result.network.reports.map((r, i) => (
                    <li key={i} className="flex flex-wrap items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/[.05] px-3.5 py-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold text-foreground">{r.reason}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {r.equipmentName ? `تجهیز: ${r.equipmentName} — ` : ""}
                          {toPersianDigits(r.daysAgo)} روز پیش
                          {r.amountToman
                            ? ` — خسارت حدود ${toPersianDigits(r.amountToman.toLocaleString("fa-IR"))} تومان`
                            : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===== تب گزارش ===== */}
      {tab === "report" && (
        <div className="rounded-2xl border bg-card p-5">
          <p className="mb-4 text-[12.5px] leading-6 text-muted-foreground">
            مشتری تجهیز شما را برنگرداند یا چکش برگشت؟ گزارشش کنید تا بقیهٔ اجاره‌دهندگان عضو شبکه با دید باز قرارداد ببندند.
            گزارش‌ها مسئولانه ثبت می‌شوند و از تب «من» قابل پس‌گرفتن‌اند.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="rep-nid" className="mb-1.5 block text-[12px] font-bold">کد ملی متقلب *</Label>
              <Input
                id="rep-nid"
                dir="ltr"
                inputMode="numeric"
                className="h-11 bg-background text-right"
                value={rNid}
                onChange={(e) => setRNid(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
                placeholder="0012345678"
              />
            </div>
            <div>
              <Label htmlFor="rep-name" className="mb-1.5 block text-[12px] font-bold">نام مشتری</Label>
              <Input
                id="rep-name"
                className="h-11 bg-background"
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                placeholder="مثلاً: رضا ک."
                maxLength={60}
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="rep-reason" className="mb-1.5 block text-[12px] font-bold">شرح تقلب *</Label>
              <Textarea
                id="rep-reason"
                value={rReason}
                onChange={(e) => setRReason(e.target.value)}
                rows={2}
                maxLength={200}
                placeholder="مثلاً: ژنراتور را ۲۰ روز نگه داشت و بعد از پیگیری‌های مکرر ناقص برگرداند"
                className="bg-background"
              />
            </div>
            <div>
              <Label htmlFor="rep-equip" className="mb-1.5 block text-[12px] font-bold">تجهیز درگیر (اختیاری)</Label>
              <Input
                id="rep-equip"
                className="h-11 bg-background"
                value={rEquip}
                onChange={(e) => setREquip(e.target.value)}
                placeholder="ژنراتور ۵۰۰ کاوا"
                maxLength={80}
              />
            </div>
            <div>
              <Label htmlFor="rep-amount" className="mb-1.5 block text-[12px] font-bold">خسارت (تومان، اختیاری)</Label>
              <Input
                id="rep-amount"
                dir="ltr"
                inputMode="numeric"
                className="h-11 bg-background text-right"
                value={rAmount}
                onChange={(e) => setRAmount(e.target.value.replace(/[^\d]/g, "").slice(0, 12))}
                placeholder="15000000"
              />
            </div>
          </div>
          {reportMsg && (
            <p
              role="status"
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-semibold ${
                reportMsg.ok
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400"
              }`}
            >
              {reportMsg.text}
            </p>
          )}
          <Button
            onClick={sendReport}
            disabled={reporting}
            className="mt-4 h-11 gap-2 rounded-xl bg-gradient-to-l from-red-500 to-rose-500 px-6 font-extrabold text-white shadow-lg shadow-red-600/20"
          >
            {reporting ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
            )}
            ثبت در شبکهٔ اعتماد
          </Button>
        </div>
      )}

      {/* ===== تب من ===== */}
      {tab === "mine" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* گزارش‌های من */}
          <div className="rounded-2xl border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-1.5 text-[13.5px] font-extrabold text-foreground">
              <ShieldAlert className="h-4.5 w-4.5 text-red-500" aria-hidden="true" />
              گزارش‌های تقلب من
            </h3>
            {myReports === null ? (
              <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" /></div>
            ) : myReports.length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-muted-foreground">هنوز گزارشی ثبت نکرده‌اید — دمتان گرم!</p>
            ) : (
              <ul className="max-h-96 space-y-2 overflow-y-auto" role="list">
                {myReports.map((r) => (
                  <li key={r.id} className="rounded-xl border bg-background/60 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[12.5px] font-bold">{r.customerName} <span dir="ltr" className="font-mono text-[11px] text-muted-foreground">{r.nationalId.slice(0, 3)}***{r.nationalId.slice(7)}</span></p>
                      <Badge
                        variant="outline"
                        className={r.status === "ACTIVE" ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-muted text-muted-foreground"}
                      >
                        {r.status === "ACTIVE" ? "فعال در شبکه" : "پس‌گرفته‌شده"}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-5 text-muted-foreground">{r.reason}</p>
                    {r.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => void retract(r.id)}
                        className="mt-1.5 text-[11px] font-bold text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                      >
                        پس‌گرفتن گزارش (مثلاً اگر تسویه شد)
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* استعلام‌های من */}
          <div className="rounded-2xl border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-1.5 text-[13.5px] font-extrabold text-foreground">
              <History className="h-4.5 w-4.5 text-emerald-500" aria-hidden="true" />
              آخرین استعلام‌های من
            </h3>
            {myScreenings === null ? (
              <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" /></div>
            ) : myScreenings.length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-muted-foreground">هنوز استعلامی انجام نداده‌اید.</p>
            ) : (
              <ul className="max-h-96 space-y-2 overflow-y-auto" role="list">
                {myScreenings.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 rounded-xl border bg-background/60 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-bold">
                        {s.customerName || "بدون نام"} <span dir="ltr" className="font-mono text-[11px] text-muted-foreground">{s.nationalId.slice(0, 3)}***{s.nationalId.slice(7)}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Intl.DateTimeFormat("fa-IR", { dateStyle: "short" }).format(new Date(s.createdAt))}
                      </p>
                    </div>
                    {s.result === "CLEAN" ? (
                      <Badge variant="outline" className="shrink-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        سالم
                      </Badge>
                    ) : s.result === "RISKY" ? (
                      <Badge variant="outline" className="shrink-0 bg-red-500/10 text-red-600 dark:text-red-400">
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        پرخطر
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        نامعتبر
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
