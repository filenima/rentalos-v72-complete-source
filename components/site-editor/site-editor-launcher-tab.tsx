"use client";

import * as React from "react";
import { PencilRuler, ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { activateSiteEditor } from "@/hooks/use-site-content";

/**
 * SiteEditorLauncherTab — تب «ویرایش صفحه اصلی» پنل سوپرادمین
 * ============================================================================
 * ویرایشگر بصری سایت روی خود صفحهٔ فرود عمومی (/) اجرا می‌شود (سرور-رندر).
 * این تب فقط یک لانچر است: پرچم ویرایشگر + توکن را در sessionStorage می‌گذارد
 * و مرورگر را به / می‌برد؛ آنجا SiteEditorGate نوار ابزار/شیت ویرایش/مدیریت
 * بخش‌ها را فعال می‌کند.
 */
export function SiteEditorLauncherTab({ token }: { token: string }) {
  const [launching, setLaunching] = React.useState(false);

  const launch = () => {
    setLaunching(true);
    activateSiteEditor(token);
    // ناوبری کامل به صفحهٔ فرود عمومی — ویرایشگر روی همان صفحه فعال می‌شود
    window.location.assign("/");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PencilRuler className="h-4 w-4 text-primary" />
            ویرایشگر بصری صفحهٔ اصلی
          </CardTitle>
          <CardDescription className="leading-relaxed">
            متن‌ها، تصاویر، ترتیب و نمایش بخش‌های صفحهٔ اصلی سایت (لندینگ رنتال)
            را بدون کدنویسی تغییر دهید — روی خود صفحهٔ عمومی و با ذخیرهٔ زنده.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <ul className="space-y-2.5 text-[13px] leading-6 text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              ویرایش متن هر بخش: روی بخش موردنظر در صفحه کلیک کنید یا از
              «بخش‌ها» در نوار بالای ویرایشگر فهرست کامل را باز کنید.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              مخفی‌کردن/نمایش و جابه‌جایی بخش‌ها + افزودن سکشن سفارشی
              (متن، تصویر + متن، CTA، HTML امن).
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              تصاویر هیرو و کارت‌های صنایع قابل آپلود مستقیم از همین ویرایشگر هستند.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              تغییرات بعد از «ذخیره» بلافاصله برای همهٔ بازدیدکنندگان اعمال می‌شود.
            </li>
          </ul>

          <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs leading-6 text-foreground/80">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            برای بازگشت به پنل، در ویرایشگر روی «خروج» بزنید و دوباره از
            ورود سوپرادمین وارد شوید؛ حالت ویرایش فقط در همین برگهٔ مرورگر فعال است.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={launch} disabled={launching || !token}>
              {launching ? (
                <ExternalLink className="h-4 w-4" />
              ) : (
                <PencilRuler className="h-4 w-4" />
              )}
              {launching ? "در حال رفتن به صفحهٔ اصلی…" : "فعال‌سازی ویرایشگر و رفتن به صفحهٔ اصلی"}
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open("/", "_blank", "noopener,noreferrer")}
            >
              <ExternalLink className="h-4 w-4" />
              مشاهدهٔ صفحهٔ اصلی (تب جدید)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
