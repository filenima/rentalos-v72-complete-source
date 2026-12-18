"use client";

/**
 * CalculatorsHubGrid — شبکهٔ ابزارهای رایگان با جستجو و دسته‌بندی (Task 6)
 * ============================================================================
 * هاب تعاملی مرکز ابزارها: جستجوی زنده بین ۷ ابزار تخصصی اجاره تجهیزات،
 * چیپ‌های دسته‌بندی و کارت ابزار با آیکون و توضیح — همه در سمت کلاینت
 * و بدون هیچ ارسال داده.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calculator,
  Megaphone,
  Scale,
  Search,
  ShieldCheck,
  Tag,
  TrendingUp,
  Users,
  Wrench,
  X,
  CalendarCheck2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface HubTool {
  href: string;
  iconKey: "tag" | "megaphone" | "users" | "shield" | "trending" | "scale" | "wrench" | "calendarCheck";
  title: string;
  calculates: string;
  who: string;
  category: string;
  /** کلیدواژه‌های جستجو */
  keywords: string;
  isNew: boolean;
}

const ICONS: Record<HubTool["iconKey"], LucideIcon> = {
  tag: Tag,
  megaphone: Megaphone,
  users: Users,
  shield: ShieldCheck,
  trending: TrendingUp,
  scale: Scale,
  wrench: Wrench,
  calendarCheck: CalendarCheck2,
};

export function CalculatorsHubGrid({ tools, categories }: { tools: HubTool[]; categories: string[] }) {
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState<string>("همه");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      const inCategory = active === "همه" || t.category === active;
      if (!inCategory) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.calculates.toLowerCase().includes(q) ||
        t.who.toLowerCase().includes(q) ||
        t.keywords.toLowerCase().includes(q)
      );
    });
  }, [tools, query, active]);

  const hasQuery = query.trim().length > 0 || active !== "همه";

  return (
    <div>
      {/* جستجو + چیپ‌های دسته‌بندی */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm backdrop-blur-sm sm:p-5">
        <div className="relative">
          <Search className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو بین ابزارها… مثلاً: ودیعه، سربه‌سر، استهلاک"
            aria-label="جستجوی ابزارها"
            className="h-12 w-full rounded-xl border border-border bg-background pr-10 pl-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="پاک‌کردن جستجو"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {["همه", ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActive(cat)}
              aria-pressed={active === cat}
              className={`rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                active === cat
                  ? "border-primary/50 bg-primary/10 text-primary shadow-sm"
                  : "border-border bg-muted/40 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {cat}
              {cat !== "همه" ? (
                <span className="mr-1 text-[9px] font-normal opacity-70">
                  ({tools.filter((t) => t.category === cat).length})
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* شمار نتیجه */}
      <p className="mt-4 text-[11px] text-muted-foreground" role="status">
        {filtered.length === tools.length
          ? `${tools.length.toLocaleString("fa-IR")} ابزار تخصصی — همه رایگان و بدون ثبت‌نام`
          : `${filtered.length.toLocaleString("fa-IR")} ابزار پیدا شد`}
      </p>

      {/* کارت ابزارها */}
      {filtered.length > 0 ? (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => {
            const Icon = ICONS[tool.iconKey];
            return (
              <Link
                key={tool.href}
                href={tool.href}
                prefetch={false}
                className="group relative flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5"
              >
                {tool.isNew ? (
                  <span className="absolute left-4 top-4 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    جدید
                  </span>
                ) : null}
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-emerald-500/10 text-primary transition-transform duration-300 group-hover:scale-110">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold text-foreground transition-colors group-hover:text-primary">
                  {tool.title}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground/80">محاسبه می‌کند:</span> {tool.calculates}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Users className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  برای: {tool.who}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
                  شروع محاسبه
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 p-10 text-center">
          <Calculator className="h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-foreground">ابزاری با این عبارت پیدا نشد</p>
          <p className="mt-1 text-xs text-muted-foreground">
            عبارت دیگری امتحان کنید یا دسته‌بندی را روی «همه» بگذارید.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActive("همه");
            }}
            className="mt-4 rounded-lg border border-primary/40 bg-primary/10 px-4 py-2 text-xs font-bold text-primary transition-all hover:bg-primary/20 active:scale-95"
          >
            نمایش همهٔ ابزارها
          </button>
        </div>
      )}
    </div>
  );
}
