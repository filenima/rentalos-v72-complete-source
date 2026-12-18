"use client";

import * as React from "react";
import { Search, X } from "lucide-react";

/**
 * CitiesSearch — جست‌وجوی زندهٔ گرید شهرها در هاب /cities (v62)
 * ===========================================================================
 * با ۲۲۹ شهر، پیدا کردن شهر با اسکرول سخت بود. این کامپوننت یک فیلد
 * جست‌وجو اضافه می‌کند که کارت‌ها را بر اساس data-city-name (نام شهر +
 * استان + اسلاگ لاتین) نمایش/پنهان می‌کند. «افزایش تدریجی» است:
 *  • کارت‌ها همچنان سرور-رندر می‌شوند (سئو: همهٔ لینک‌ها در HTML اولیه)
 *  • بدون JS هم صفحه کامل کار می‌کند (فقط جست‌وجو غیرفعال می‌شود)
 *  • صفر وابستگی، صفر تأخیر — فیلتر مستقیم روی DOM موجود
 */
export function CitiesSearch() {
  const [q, setQ] = React.useState("");
  const [count, setCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    const grid = document.getElementById("cities-grid");
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-city-name]"));
    const query = q.trim().toLowerCase();
    let visible = 0;
    for (const card of cards) {
      const hay = (card.dataset.cityName || "").toLowerCase();
      const show = !query || hay.includes(query);
      card.toggleAttribute("hidden", !show);
      if (show) visible++;
    }
    setCount(query ? visible : null);
  }, [q]);

  return (
    <div className="mb-6">
      <div className="relative">
        <Search className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جست‌وجوی شهر یا استان… (مثلاً تبریز یا هرمزگان)"
          aria-label="جست‌وجوی شهر"
          className="h-12 w-full rounded-xl border border-border bg-card pr-10 pl-10 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {q ? (
          <button
            type="button"
            onClick={() => setQ("")}
            aria-label="پاک کردن جست‌وجو"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {count !== null ? (
        <p className="mt-2 text-xs font-medium text-muted-foreground" aria-live="polite">
          {count > 0 ? `${count} شهر پیدا شد` : "شهری با این نام پیدا نشد"}
        </p>
      ) : null}
    </div>
  );
}

export default CitiesSearch;
