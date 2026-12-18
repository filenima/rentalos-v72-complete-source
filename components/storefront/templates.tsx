"use client";

// ============ ویترین اجاره (R15-C) — قالب‌های صفحه عمومی ============
// ۵ قالب حرفه‌ای متمایز: modern | bazaar | minimal | luxury | retail
// هر قالب: هدر (مونوگرام + نوار جست‌وجوی چسبان) + هیرو با نشان اعتماد +
// شبکه کالا + فوتر (تماس + نقشه OSM).
// افزودن قالب جدید (roadmap تا ۵۰ قالب): یک کامپوننت در این فایل + رکورد در
// STOREFRONT_TEMPLATES در lib/storefront.ts + یک case در رندرر پایین همین فایل.

import * as React from "react";
// R15-F — حالت کارایی: روی دستگاه ضعیف/کاهش حرکت، افکت‌های hover (lift + zoom تصویر)
// خاموش می‌شوند — چیدمان/رنگ/سایه‌های ایستا دست‌نخورده می‌مانند
import { usePerfMode } from "@/lib/perf-mode";
import {
  ShoppingBag,
  Phone,
  MapPin,
  Instagram,
  Send,
  MessageCircle,
  Package,
  Star,
  ExternalLink,
  ShieldCheck,
  Store as StoreIcon,
  CalendarCheck,
  Search,
  X,
  Zap,
  BadgeCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toPersianDigits, formatJalaliDayLabel } from "@/lib/persian";
import {
  osmEmbedUrl,
  osmLinkUrl,
  rialToTomanLabel,
  type StorefrontProductDTO,
  type StorefrontShopDTO,
} from "@/lib/storefront";

/* ═══════════════ اشتراک‌ها ═══════════════ */

export interface TemplateProps {
  shop: StorefrontShopDTO;
  products: StorefrontProductDTO[];
  cartCount: number;
  qtyOf: (productId: string) => number;
  onAddToCart: (p: StorefrontProductDTO) => void;
  /** v59: رزرو تجهیز با تقویم شمسی (اگر ویترین حالت رزرو داشته باشد) */
  onReserve?: (p: StorefrontProductDTO) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  customerName: string | null;
  onOpenOrders: () => void;
  /** style object رنگ تاکیدی دلخواه مالک (اگر تنظیم کرده باشد) */
  accentBg?: React.CSSProperties;
}

/* ── جست‌وجو/فیلتر سمت کلاینت (بدون هیچ درخواست شبکه — فقط UI) ── */

type StockFilter = "all" | "in" | "out";

/** فیلتر برخط کالاها بر اساس نام/توضیح + وضعیت موجودی */
function useProductFiltering(products: StorefrontProductDTO[]) {
  const [query, setQuery] = React.useState("");
  const [stock, setStock] = React.useState<StockFilter>("all");
  const filtered = React.useMemo(() => {
    const terms = query.trim().split(/\s+/).filter(Boolean);
    if (terms.length === 0 && stock === "all") return products;
    return products.filter((p) => {
      if (stock === "in" && !p.inStock) return false;
      if (stock === "out" && p.inStock) return false;
      if (terms.length > 0) {
        const hay = `${p.name} ${p.description ?? ""}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t.toLowerCase()))) return false;
      }
      return true;
    });
  }, [products, query, stock]);
  return { query, setQuery, stock, setStock, filtered, total: products.length };
}

/** نوار جست‌وجو + چیپ‌های موجودی — چسبان داخل هدر، اسکرول افقی روی موبایل */
function SearchToolbar({
  state,
  dark,
}: {
  state: ReturnType<typeof useProductFiltering>;
  dark?: boolean;
}) {
  const chips: { id: StockFilter; label: string }[] = [
    { id: "all", label: "همه" },
    { id: "in", label: "موجود" },
    { id: "out", label: "ناموجود" },
  ];
  const hasFilter = state.query.trim() !== "" || state.stock !== "all";
  return (
    <div className="flex flex-col gap-2.5 pb-3 sm:flex-row sm:items-center sm:gap-3">
      <div className="relative min-w-0 flex-1" role="search">
        <Search
          className={cn(
            "pointer-events-none absolute top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground",
            "start-3.5"
          )}
          aria-hidden="true"
        />
        <input
          type="search"
          value={state.query}
          onChange={(e) => state.setQuery(e.target.value)}
          placeholder="جست‌وجوی سریع کالاها…"
          aria-label="جست‌وجوی کالاها"
          className={cn(
            "h-11 w-full rounded-2xl border pe-4 ps-11 text-[13.5px] font-medium text-foreground outline-none transition-all duration-200",
            "[&::-webkit-search-cancel-button]:hidden",
            dark
              ? "border-zinc-800 bg-zinc-900/80 placeholder:text-zinc-500 focus:border-amber-300/40 focus:bg-zinc-900 focus:ring-4 focus:ring-amber-300/10"
              : "border-border/70 bg-muted/50 placeholder:text-muted-foreground/70 focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10"
          )}
        />
        {state.query ? (
          <button
            type="button"
            onClick={() => state.setQuery("")}
            aria-label="پاک‌کردن جست‌وجو"
            className={cn(
              "absolute top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full transition-colors",
              "end-1.5",
              dark ? "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="hide-scrollbar flex items-center gap-1.5 overflow-x-auto sm:shrink-0" role="group" aria-label="فیلتر موجودی">
        {chips.map((c) => {
          const active = state.stock === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => state.setStock(c.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-[12.5px] font-bold transition-all duration-200",
                dark
                  ? active
                    ? "border-amber-300 bg-amber-300 text-zinc-950 shadow-sm"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-amber-300/40 hover:text-amber-200"
                  : active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/70 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {c.label}
            </button>
          );
        })}
        {hasFilter ? (
          <span
            className={cn(
              "shrink-0 self-center whitespace-nowrap pe-1 text-[11.5px] font-bold tabular-nums",
              dark ? "text-zinc-500" : "text-muted-foreground"
            )}
          >
            {toPersianDigits(state.filtered.length)} از {toPersianDigits(state.total)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** تصویر کالا — بدون عکس: جای‌نگهدار گرادیانی با آیکون */
function ProductImageFrame({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (src) {
    return (
      // آپلود کاربر با دامنه نامشخص — img ساده (rule در این پروژه خاموش است)
      <img src={src} alt={alt} loading="lazy" decoding="async" className={`h-full w-full object-cover ${className ?? ""}`} />
    );
  }
  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/[0.06] via-muted/60 to-muted ${className ?? ""}`}
      role="img"
      aria-label={alt}
    >
      <Package className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
    </div>
  );
}

/** بج موجودی — نامشخص ≠ ناموجود (کالای بدون ردیف انبار «موجود» است) */
function StockBadge({ p, dark }: { p: StorefrontProductDTO; dark?: boolean }) {
  const ok = p.inStock;
  // FIX(v63): تجهیز اجاره‌ای — برچسب متمایز «آماده اجاره»
  if (p.kind === "EQUIPMENT") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold backdrop-blur-sm"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-teal-500" aria-hidden="true" />
        {ok ? "آماده اجاره" : "در اجاره"}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold backdrop-blur-sm",
        ok
          ? dark
            ? "border-emerald-400/30 bg-emerald-950/70 text-emerald-300"
            : "border-emerald-200/80 bg-emerald-50/95 text-emerald-700"
          : dark
            ? "border-red-400/30 bg-red-950/70 text-red-300"
            : "border-red-200/80 bg-red-50/95 text-red-600"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-500" : "bg-red-500")} aria-hidden="true" />
      {ok ? "موجود" : "ناموجود"}
    </Badge>
  );
}

/* ============================================================
 * FIX(v63 — تجهیزات اجاره‌ای در ویترین):
 * قیمت/برچسب/دکمهٔ اقلام kind=EQUIPMENT با کالای فروشی تفاوت دارد —
 * نرخ «در روز» + ودیعه + دکمهٔ «رزرو اجاره» (بدون افزودن به سبد خرید).
 * ============================================================ */
function priceLabelFor(p: StorefrontProductDTO): string {
  const base = rialToTomanLabel(
    p.kind === "EQUIPMENT" ? p.dailyRateRial ?? p.priceRial : p.priceRial
  );
  return p.kind === "EQUIPMENT" ? `${base} / روز` : base;
}

function DepositLine({ p }: { p: StorefrontProductDTO }) {
  if (p.kind !== "EQUIPMENT") return null;
  const d = Number(p.depositRial ?? 0);
  if (!d) return null;
  return (
    // opacity + ارث‌بری رنگ: هم روی کارت روشن هم روی کارت تیرهٔ قالب لاکچری خوانا
    <p className="text-[10.5px] font-medium opacity-70">
      ودیعه: {rialToTomanLabel(p.depositRial ?? "0")}
    </p>
  );
}

function RentalChip({ p }: { p: StorefrontProductDTO }) {
  if (p.kind !== "EQUIPMENT") return null;
  return (
    <Badge
      variant="outline"
      className="gap-1 rounded-full border-teal-200/80 bg-teal-50/95 px-2 py-0.5 text-[10px] font-bold text-teal-700 backdrop-blur-sm"
    >
      اجاره‌ای
    </Badge>
  );
}

/** مونوگرام کسب‌وکار — حرف اول نام ویترین داخل کاشی گرادیانی (لوگوی بصری بدون فیلد داده‌ای) */
function ShopMonogram({
  title,
  accentBg,
  size = "md",
  className,
}: {
  title: string;
  accentBg?: React.CSSProperties;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const ch = React.useMemo(() => {
    const t = (title || "").trim();
    return t ? Array.from(t)[0]! : "؟";
  }, [title]);
  return (
    <span
      aria-hidden="true"
      style={accentBg}
      className={cn(
        "relative flex shrink-0 select-none items-center justify-center overflow-hidden bg-gradient-to-br from-teal-500 to-teal-700 font-black text-white shadow-sm",
        size === "sm" && "h-8 w-8 rounded-xl text-[13px]",
        size === "md" && "h-10 w-10 rounded-2xl text-base",
        size === "lg" && "h-12 w-12 rounded-2xl text-xl",
        className
      )}
    >
      {/* برق ظریف بالای کاشی — حس لوگو */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
      {ch}
    </span>
  );
}

/** نشان اعتماد هیرو (پاسخ‌گویی سریع، تأییدشده، پرداخت امن) */
function TrustPill({
  icon: Icon,
  label,
  dark,
}: {
  icon: React.ElementType;
  label: string;
  dark?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12.5px] font-bold backdrop-blur-sm",
        dark ? "border-zinc-800 bg-zinc-900/70 text-zinc-300" : "border-border/70 bg-background/85 text-foreground/80"
      )}
    >
      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      {label}
    </span>
  );
}

/** حالت خالی — بدون کالا (اولیه) یا بدون نتیجهٔ جست‌وجو (با دکمه پاک‌کردن) */
function EmptyProducts({
  total,
  onClear,
  dark,
}: {
  total: number;
  onClear: () => void;
  dark?: boolean;
}) {
  const searched = total > 0;
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center sm:py-20">
      <span
        className={cn(
          "flex h-16 w-16 items-center justify-center rounded-3xl border",
          dark ? "border-zinc-800 bg-zinc-900 text-zinc-600" : "border-border/60 bg-muted/50 text-muted-foreground/60"
        )}
        aria-hidden="true"
      >
        {searched ? <Search className="h-7 w-7" /> : <Package className="h-7 w-7" />}
      </span>
      <p className={cn("text-sm font-extrabold", dark ? "text-zinc-300" : "text-foreground")}>
        {searched ? "چیزی پیدا نشد" : "فعلاً کالایی ثبت نشده است"}
      </p>
      <p className={cn("max-w-xs text-[12.5px] leading-6", dark ? "text-zinc-500" : "text-muted-foreground")}>
        {searched
          ? "عبارت دیگری را امتحان کنید یا فیلترها را پاک کنید."
          : "کالاهای این ویترین به‌زودی اینجا نمایش داده می‌شوند."}
      </p>
      {searched ? (
        <Button type="button" variant="outline" size="sm" className="mt-1 h-9 gap-2 rounded-full" onClick={onClear}>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          پاک‌کردن جست‌وجو
        </Button>
      ) : null}
    </div>
  );
}

/** فوتر مشترک — تماس، شبکه‌های اجتماعی، آدرس + نقشه OSM تعاملی (iframe بدون پکیج) */
function ShopFooter({
  shop,
  dark,
  accentBg,
}: {
  shop: StorefrontShopDTO;
  dark?: boolean;
  accentBg?: React.CSSProperties;
}) {
  const hasGeo = typeof shop.lat === "number" && typeof shop.lng === "number";
  const socials: { label: string; href: string; icon: React.ElementType }[] = [];
  if (shop.socialInstagram)
    socials.push({
      label: `@${shop.socialInstagram}`,
      href: `https://instagram.com/${shop.socialInstagram.replace(/^@/, "")}`,
      icon: Instagram,
    });
  if (shop.socialTelegram)
    socials.push({
      label: `@${shop.socialTelegram}`,
      href: `https://t.me/${shop.socialTelegram.replace(/^@/, "")}`,
      icon: Send,
    });
  if (shop.socialWhatsapp)
    socials.push({
      label: shop.socialWhatsapp,
      href: `https://wa.me/${shop.socialWhatsapp.replace(/\D/g, "")}`,
      icon: MessageCircle,
    });

  return (
    <footer
      className={cn(
        "mt-auto border-t",
        dark ? "border-zinc-800/80 bg-zinc-950 text-zinc-300" : "border-border/60 bg-muted/30 text-foreground"
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-3">
              <ShopMonogram title={shop.title} size="md" accentBg={accentBg} />
              <div>
                <h3 className={cn("text-base font-extrabold", dark ? "text-amber-100" : "")}>{shop.title}</h3>
                <p className={cn("mt-0.5 text-[11.5px] font-medium", dark ? "text-zinc-500" : "text-muted-foreground")}>
                  ویترین اجاره {shop.tenantName}
                </p>
              </div>
            </div>
            {shop.description ? (
              <p
                className={cn(
                  "mt-4 line-clamp-3 text-[13px] leading-7",
                  dark ? "text-zinc-400" : "text-muted-foreground"
                )}
              >
                {shop.description}
              </p>
            ) : null}
            <ul className="mt-5 space-y-2.5 text-[13px]">
              {shop.phone ? (
                <li>
                  <a
                    href={`tel:${shop.phone}`}
                    className={cn(
                      "inline-flex items-center gap-2.5 rounded-2xl px-1 py-1 transition-colors",
                      dark ? "hover:text-amber-200" : "hover:text-primary"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-xl",
                        dark ? "bg-zinc-900 text-amber-300" : "bg-primary/10 text-primary"
                      )}
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span dir="ltr" className="font-bold tracking-wide">{toPersianDigits(shop.phone)}</span>
                  </a>
                </li>
              ) : null}
              {shop.address || shop.city ? (
                <li className="flex items-start gap-2.5 px-1 py-1">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                      dark ? "bg-zinc-900 text-amber-300" : "bg-primary/10 text-primary"
                    )}
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className={cn("leading-7", dark ? "text-zinc-400" : "text-muted-foreground")}>
                    {[shop.address, shop.city].filter(Boolean).join(" — ")}
                  </span>
                </li>
              ) : null}
            </ul>
            {socials.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5",
                      dark
                        ? "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-amber-300/40 hover:text-amber-200"
                        : "border-border/70 bg-background text-foreground/80 hover:border-primary/30 hover:text-primary"
                    )}
                  >
                    <s.icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {s.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
          {hasGeo ? (
            <div>
              <p className={cn("mb-3 text-[13px] font-extrabold", dark ? "text-amber-100" : "")}>موقعیت روی نقشه</p>
              <div
                className={cn(
                  "overflow-hidden rounded-3xl",
                  dark ? "ring-1 ring-zinc-800" : "border border-border/60 shadow-sm"
                )}
              >
                <iframe
                  src={osmEmbedUrl(shop.lat as number, shop.lng as number)}
                  title={`نقشه موقعیت ${shop.title}`}
                  className="h-56 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <a
                href={osmLinkUrl(shop.lat as number, shop.lng as number)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "mt-2.5 inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-[12px] font-bold transition-colors",
                  dark ? "text-amber-300 hover:text-amber-200" : "text-primary hover:underline"
                )}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                مشاهده بزرگ‌تر در نقشه
              </a>
            </div>
          ) : null}
        </div>
        <div
          className={cn(
            "mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-[11.5px]",
            dark ? "border-zinc-800 text-zinc-500" : "border-border/60 text-muted-foreground"
          )}
        >
          <span>{formatJalaliDayLabel(new Date().toISOString())} — {shop.title}</span>
          <a
            href="/"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold transition-opacity hover:opacity-80",
              dark ? "bg-zinc-900 text-zinc-400" : "bg-muted text-foreground/70"
            )}
            style={accentBg}
          >
            <StoreIcon className="h-3.5 w-3.5" aria-hidden="true" />
            قدرت‌گرفته از رنتال
          </a>
        </div>
      </div>
    </footer>
  );
}

/** دکمه سبد خرید هدر (با شمارنده) */
function HeaderCartButton({
  count,
  onOpen,
  dark,
  accentBg,
}: {
  count: number;
  onOpen: () => void;
  dark?: boolean;
  accentBg?: React.CSSProperties;
}) {
  return (
    <Button
      size="sm"
      onClick={onOpen}
      className="relative h-10 gap-2 rounded-2xl px-3.5 text-[13px] font-bold shadow-sm sm:px-4"
      style={accentBg}
      variant={dark ? "default" : "default"}
      aria-label={`سبد خرید — ${toPersianDigits(count)} قلم`}
    >
      <ShoppingBag className="h-4.5 w-4.5" aria-hidden="true" />
      <span className="hidden sm:inline">سبد خرید</span>
      <span
        className={cn(
          "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-black tabular-nums",
          accentBg ? "bg-white/25" : dark ? "bg-amber-300 text-zinc-900" : "bg-background/20"
        )}
      >
        {toPersianDigits(count)}
      </span>
    </Button>
  );
}

/** دکمه ورود/حساب مشتری */
function HeaderAccountButton({
  customerName,
  onOpenAuth,
  onOpenOrders,
  dark,
}: {
  customerName: string | null;
  onOpenAuth: () => void;
  onOpenOrders: () => void;
  dark?: boolean;
}) {
  if (customerName) {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={onOpenOrders}
        className={`h-10 rounded-2xl px-3.5 text-[13px] font-bold ${dark ? "border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-800" : ""}`}
      >
        سفارش‌های من
      </Button>
    );
  }
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={onOpenAuth}
      className={`h-10 rounded-2xl px-3.5 text-[13px] font-bold ${dark ? "border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-800" : ""}`}
    >
      ورود / ثبت‌نام
    </Button>
  );
}

/* ═══════════════ ۱) قالب مدرن بازار (modern) ═══════════════ */
export function ModernBazaarTemplate(props: TemplateProps) {
  const { shop, products, accentBg } = props;
  // R15-F — میکرو-انیمیشن hover کالاها فقط روی دستگاه‌های توانمند
  const { reducedMotion } = usePerfMode();
  // جست‌وجو/فیلتر برخط (فقط سمت کلاینت — هیچ تغییری در داده/کوئری نیست)
  const f = useProductFiltering(products);
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.18)] backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ShopMonogram title={shop.title} accentBg={accentBg} />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-extrabold leading-5 tracking-tight sm:text-base">{shop.title}</p>
                <p className="mt-0.5 hidden text-[11px] font-medium text-muted-foreground sm:block">
                  ویترین اجاره رسمی {shop.tenantName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <HeaderAccountButton
                customerName={props.customerName}
                onOpenAuth={props.onOpenAuth}
                onOpenOrders={props.onOpenOrders}
              />
              <HeaderCartButton count={props.cartCount} onOpen={props.onOpenCart} accentBg={accentBg} />
            </div>
          </div>
          <SearchToolbar state={f} />
        </div>
      </header>

      {/* هیرو — معرفی کسب‌وکار + نشان‌های اعتماد */}
      <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-primary/[0.07] via-primary/[0.03] to-transparent">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, rgba(13,148,136,0.14), transparent 42%), radial-gradient(circle at 90% 0%, rgba(13,148,136,0.1), transparent 38%)",
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <Badge variant="outline" className="gap-1.5 rounded-full border-primary/25 bg-primary/10 px-3 py-1 text-[11.5px] font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            ویترین اجاره {shop.tenantName}
          </Badge>
          <h1 className="mt-4 text-[26px] font-black leading-[1.45] tracking-tight sm:text-4xl sm:leading-[1.4]">
            {shop.title}
          </h1>
          {shop.description ? (
            <p className="mt-4 max-w-2xl text-[13.5px] leading-8 text-muted-foreground sm:text-base sm:leading-9">
              {shop.description}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-2.5">
            <TrustPill icon={Zap} label="پاسخ‌گویی سریع" />
            <TrustPill icon={BadgeCheck} label="کسب‌وکار تأییدشده" />
            <TrustPill icon={ShieldCheck} label="پرداخت امن" />
            {shop.phone ? (
              <a
                href={`tel:${shop.phone}`}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-[12.5px] font-bold text-primary-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                style={accentBg}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {toPersianDigits(shop.phone)}
              </a>
            ) : null}
          </div>
        </div>
      </section>

      {/* شبکه کالاها */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">کالاها و خدمات</h2>
            <p className="mt-1 text-[12px] font-medium text-muted-foreground">
              {toPersianDigits(f.filtered.length)} کالا برای اجاره و سفارش
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {f.filtered.map((p) => (
            <article
              key={p.id}
              className={`group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-300 hover:border-primary/25 [contain-intrinsic-size:auto_320px] [content-visibility:auto] ${
                reducedMotion ? "" : "hover:-translate-y-1 hover:shadow-[0_16px_40px_-16px_rgba(13,148,136,0.28)]"
              }`}
            >
              <div className="relative aspect-square overflow-hidden bg-muted/50">
                <ProductImageFrame
                  src={p.imageUrl}
                  alt={p.name}
                  className={reducedMotion ? "" : "transition-transform duration-500 group-hover:scale-105"}
                />
                {/* گرادیان ظریف زیر تصویر برای خوانایی بج */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/10 to-transparent" aria-hidden="true" />
                <span className="absolute end-2.5 top-2.5">
                  <StockBadge p={p} />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                <h3 className="line-clamp-2 min-h-10 text-[13px] font-bold leading-5 sm:min-h-12 sm:text-sm sm:leading-6">{p.name}</h3>
                {p.description ? (
                  <p className="line-clamp-2 hidden text-[11.5px] leading-5 text-muted-foreground sm:block">{p.description}</p>
                ) : null}
                <div className="mt-auto pt-2.5">
                  <p className="text-[15px] font-black tracking-tight text-foreground sm:text-base">
                    {priceLabelFor(p)}
                  </p>
 <DepositLine p={p} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="min-w-0 flex-1 rounded-2xl text-[12.5px] font-bold shadow-sm"
                    disabled={!p.inStock}
                    onClick={() => (p.kind === "EQUIPMENT" ? props.onReserve?.(p) : props.onAddToCart(p))}
                    style={accentBg}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">
                      {p.kind === "EQUIPMENT" ? "رزرو اجاره" : props.qtyOf(p.id) > 0 ? `در سبد (${toPersianDigits(props.qtyOf(p.id))})` : "افزودن به سبد"}
                    </span>
                  </Button>
                  {props.onReserve ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 shrink-0 gap-1.5 rounded-2xl border-primary/30 text-primary transition hover:border-primary/50 hover:bg-primary/10"
                      onClick={() => props.onReserve?.(p)}
                      title="رزرو با تقویم شمسی"
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      رزرو
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
        {f.filtered.length === 0 ? (
          <EmptyProducts
            total={f.total}
            onClear={() => {
              f.setQuery("");
              f.setStock("all");
            }}
          />
        ) : null}
      </section>

      <ShopFooter shop={shop} accentBg={accentBg} />
    </div>
  );
}

/* ═══════════════ ۲) قالب بازار سنتی (bazaar) ═══════════════ */
export function ClassicBazaarTemplate(props: TemplateProps) {
  const { shop, products } = props;
  // R15-F — افکت lift کالا فقط روی دستگاه‌های توانمند
  const { reducedMotion } = usePerfMode();
  const f = useProductFiltering(products);
  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f2] text-[#3f2d20]">
      <header className="sticky top-0 z-30 border-b border-amber-900/15 bg-[#fdf8f2]/92 shadow-[0_8px_24px_-16px_rgba(120,53,15,0.3)] backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ShopMonogram
                title={shop.title}
                accentBg={{ backgroundColor: "#92400e" }}
                className="bg-none ring-2 ring-amber-300/50"
              />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-black leading-5 text-amber-950 sm:text-base">{shop.title}</p>
                <p className="mt-0.5 hidden text-[11px] font-medium text-amber-800/70 sm:block">ویترین اجاره {shop.tenantName}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <HeaderAccountButton
                customerName={props.customerName}
                onOpenAuth={props.onOpenAuth}
                onOpenOrders={props.onOpenOrders}
                dark
              />
              <HeaderCartButton count={props.cartCount} onOpen={props.onOpenCart} accentBg={{ backgroundColor: "#92400e" }} />
            </div>
          </div>
          <SearchToolbar state={f} />
        </div>
      </header>

      <section className="relative border-b border-amber-900/15 bg-gradient-to-b from-amber-100 via-amber-50 to-[#fdf8f2]">
        {/* حاشیه تزیینی کیلیم‌گونه با CSS خالص */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
          style={{
            backgroundImage: "repeating-linear-gradient(90deg, #92400e 0 18px, #d97706 18px 36px, #fde68a 36px 54px)",
          }}
          aria-hidden="true"
        />
        <div className="mx-auto w-full max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-800/25 bg-amber-50 px-4 py-1.5 text-[12px] font-bold text-amber-800">
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            به بازار ما خوش آمدید
          </p>
          <h1 className="mt-4 text-3xl font-black leading-[1.35] text-amber-950 sm:text-5xl sm:leading-[1.3]">{shop.title}</h1>
          {shop.description ? (
            <p className="mx-auto mt-5 max-w-2xl text-[13.5px] leading-8 text-amber-900/75 sm:text-base sm:leading-9">{shop.description}</p>
          ) : null}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-[12.5px]">
            {shop.city ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-800/25 bg-amber-50 px-4 py-2 font-bold text-amber-900">
                <MapPin className="h-4 w-4 text-amber-700" aria-hidden="true" />
                {shop.city}
              </span>
            ) : null}
            {shop.phone ? (
              <a
                href={`tel:${shop.phone}`}
                className="inline-flex items-center gap-2 rounded-full border border-amber-800/25 bg-amber-50 px-4 py-2 font-extrabold text-amber-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-100"
              >
                <Phone className="h-4 w-4 text-amber-700" aria-hidden="true" />
                {toPersianDigits(shop.phone)}
              </a>
            ) : null}
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-800/25 bg-amber-50 px-4 py-2 font-bold text-amber-900">
              <BadgeCheck className="h-4 w-4 text-amber-700" aria-hidden="true" />
              جنس اصل، قیمت بازار
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-amber-800/20" aria-hidden="true" />
          <h2 className="text-xl font-black text-amber-950 sm:text-2xl">دستمزد و اجناس بازار</h2>
          <span className="h-px flex-1 bg-amber-800/20" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {f.filtered.map((p) => (
            <article
              key={p.id}
              className={`group flex flex-col overflow-hidden rounded-3xl border border-amber-900/15 bg-white shadow-[0_2px_10px_-4px_rgba(120,53,15,0.18)] [contain-intrinsic-size:auto_320px] [content-visibility:auto] ${
                reducedMotion ? "" : "transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_-14px_rgba(120,53,15,0.35)]"
              }`}
            >
              <div className="relative aspect-square overflow-hidden border-b border-amber-900/10 bg-amber-50">
                <ProductImageFrame
                  src={p.imageUrl}
                  alt={p.name}
                  className={reducedMotion ? "" : "transition-transform duration-500 group-hover:scale-105"}
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/10 to-transparent" aria-hidden="true" />
                <span className="absolute end-2.5 top-2.5">
                  <StockBadge p={p} />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
                <h3 className="line-clamp-2 min-h-10 text-[13px] font-bold leading-5 text-amber-950 sm:min-h-12 sm:text-sm sm:leading-6">{p.name}</h3>
                <div className="mt-auto">
                  <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-[13.5px] font-black text-amber-900">
                    {priceLabelFor(p)}
                  </span>
 <DepositLine p={p} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="min-w-0 flex-1 rounded-2xl bg-amber-800 text-[12.5px] font-bold text-amber-50 shadow-sm hover:bg-amber-900"
                    disabled={!p.inStock}
                    onClick={() => (p.kind === "EQUIPMENT" ? props.onReserve?.(p) : props.onAddToCart(p))}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">
                      {p.kind === "EQUIPMENT" ? "رزرو اجاره" : props.qtyOf(p.id) > 0 ? `در سبد (${toPersianDigits(props.qtyOf(p.id))})` : "سبد کنید"}
                    </span>
                  </Button>
                  {props.onReserve ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 shrink-0 gap-1.5 rounded-2xl border-amber-800/30 text-amber-900 transition hover:bg-amber-100"
                      onClick={() => props.onReserve?.(p)}
                      title="رزرو با تقویم شمسی"
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      رزرو
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
        {f.filtered.length === 0 ? (
          <EmptyProducts
            total={f.total}
            onClear={() => {
              f.setQuery("");
              f.setStock("all");
            }}
          />
        ) : null}
      </section>

      <ShopFooter shop={shop} accentBg={{ backgroundColor: "#92400e" }} />
    </div>
  );
}

/* ═══════════════ ۳) قالب مینیمال روشن (minimal) ═══════════════ */
export function MinimalCleanTemplate(props: TemplateProps) {
  const { shop, products, accentBg } = props;
  // R15-F — zoom تصویر کالا فقط روی دستگاه‌های توانمند
  const { reducedMotion } = usePerfMode();
  const f = useProductFiltering(products);
  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 shadow-[0_8px_24px_-20px_rgba(24,24,27,0.25)] backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-3 sm:py-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <ShopMonogram title={shop.title} size="sm" accentBg={accentBg} />
              <span className="truncate text-[15px] font-semibold tracking-tight sm:text-lg">{shop.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <HeaderAccountButton customerName={props.customerName} onOpenAuth={props.onOpenAuth} onOpenOrders={props.onOpenOrders} />
              <HeaderCartButton count={props.cartCount} onOpen={props.onOpenCart} accentBg={accentBg} />
            </div>
          </div>
          <SearchToolbar state={f} />
        </div>
      </header>

      <section className="border-b border-zinc-200/80">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-zinc-400">ویترین اجاره</p>
          <h1 className="mt-4 text-3xl font-medium leading-relaxed tracking-tight sm:text-5xl sm:leading-[1.25]">{shop.title}</h1>
          {shop.description ? (
            <p className="mx-auto mt-6 max-w-xl text-[13.5px] leading-8 text-zinc-500 sm:text-base sm:leading-9">{shop.description}</p>
          ) : null}
          <div className="mt-8 flex items-center justify-center gap-6 text-xs font-medium text-zinc-500">
            {shop.phone ? (
              <a href={`tel:${shop.phone}`} className="inline-flex items-center gap-1.5 transition-colors hover:text-teal-700">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {toPersianDigits(shop.phone)}
              </a>
            ) : null}
            {shop.city ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {shop.city}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 flex items-baseline justify-between">
          <h2 className="text-sm font-bold uppercase tracking-[0.25em] text-zinc-400">کالاها</h2>
          <span className="text-xs font-medium tabular-nums text-zinc-400">{toPersianDigits(f.filtered.length)} قلم</span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {f.filtered.map((p) => (
            <article key={p.id} className="group flex flex-col [contain-intrinsic-size:auto_340px] [content-visibility:auto]">
              <div className="relative aspect-square overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50">
                <ProductImageFrame
                  src={p.imageUrl}
                  alt={p.name}
                  className={reducedMotion ? "" : "transition-transform duration-500 group-hover:scale-[1.03]"}
                />
                <span className="absolute end-2 top-2">
                  <StockBadge p={p} />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-1 pt-3">
                <h3 className="line-clamp-2 text-[13.5px] font-medium leading-6">{p.name}</h3>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-sm font-bold tabular-nums">{priceLabelFor(p)}</span>
 <DepositLine p={p} />
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-w-0 flex-1 rounded-2xl border-zinc-300 font-medium hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
                    disabled={!p.inStock}
                    onClick={() => (p.kind === "EQUIPMENT" ? props.onReserve?.(p) : props.onAddToCart(p))}
                  >
                    <span className="truncate">
                      {p.kind === "EQUIPMENT" ? "رزرو اجاره" : props.qtyOf(p.id) > 0 ? `در سبد (${toPersianDigits(props.qtyOf(p.id))})` : "افزودن به سبد"}
                    </span>
                  </Button>
                  {props.onReserve ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 shrink-0 gap-1.5 rounded-2xl border-teal-600/30 font-medium text-teal-700 transition hover:bg-teal-600/10"
                      onClick={() => props.onReserve?.(p)}
                      title="رزرو با تقویم شمسی"
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      رزرو
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
        {f.filtered.length === 0 ? (
          <EmptyProducts
            total={f.total}
            onClear={() => {
              f.setQuery("");
              f.setStock("all");
            }}
          />
        ) : null}
      </section>

      <ShopFooter shop={shop} accentBg={accentBg} />
    </div>
  );
}

/* ═══════════════ ۴) قالب لاکچری تیره (luxury) ═══════════════ */
export function LuxuryDarkTemplate(props: TemplateProps) {
  const { shop, products } = props;
  // R15-F — zoom تصویر گالری فقط روی دستگاه‌های توانمند
  const { reducedMotion } = usePerfMode();
  const f = useProductFiltering(products);
  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-200">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/92 backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ShopMonogram
                title={shop.title}
                accentBg={{ backgroundColor: "#d4af37", color: "#181810" }}
                className="bg-none"
              />
              <span className="truncate text-[15px] font-semibold tracking-wide text-amber-100 sm:text-base">{shop.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <HeaderAccountButton customerName={props.customerName} onOpenAuth={props.onOpenAuth} onOpenOrders={props.onOpenOrders} dark />
              <HeaderCartButton count={props.cartCount} onOpen={props.onOpenCart} accentBg={{ backgroundColor: "#d4af37", color: "#181810" }} />
            </div>
          </div>
          <SearchToolbar state={f} dark />
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.14), transparent 55%), radial-gradient(circle at 10% 90%, rgba(212,175,55,0.07), transparent 45%)",
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <p className="text-[11px] font-medium tracking-[0.5em] text-amber-300/80">مجموعه منتخب</p>
          <h1 className="mt-4 text-3xl font-semibold leading-[1.35] tracking-wide text-amber-50 sm:text-5xl sm:leading-[1.3]">
            {shop.title}
          </h1>
          {shop.description ? (
            <p className="mx-auto mt-6 max-w-2xl text-[13.5px] leading-8 text-zinc-400 sm:text-base sm:leading-9">{shop.description}</p>
          ) : null}
          <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" aria-hidden="true" />
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            {shop.phone ? (
              <a
                href={`tel:${shop.phone}`}
                className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 px-4 py-2 font-bold text-amber-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/60"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {toPersianDigits(shop.phone)}
              </a>
            ) : null}
            {shop.city ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 font-bold text-zinc-300">
                <MapPin className="h-3.5 w-3.5 text-amber-300/80" aria-hidden="true" />
                {shop.city}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-700 px-4 py-2 font-bold text-zinc-300">
              <BadgeCheck className="h-3.5 w-3.5 text-amber-300/80" aria-hidden="true" />
              کالای اصیل و منتخب
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 text-center">
          <h2 className="inline-block border-b border-amber-300/40 pb-2 text-lg font-medium tracking-[0.2em] text-amber-100 sm:text-xl">
            گالری کالاها
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {f.filtered.map((p) => (
            <article
              key={p.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/60 [contain-intrinsic-size:auto_320px] [content-visibility:auto] transition-colors duration-300 hover:border-amber-300/35"
            >
              <div className="relative aspect-square overflow-hidden bg-zinc-900">
                <ProductImageFrame
                  src={p.imageUrl}
                  alt={p.name}
                  className={reducedMotion ? "" : "transition-transform duration-700 group-hover:scale-105"}
                />
                <span className="absolute end-2.5 top-2.5">
                  <StockBadge p={p} dark />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5 p-4">
                <h3 className="line-clamp-2 min-h-12 text-center text-[13px] font-medium leading-6 text-zinc-100">{p.name}</h3>
                <div className="mt-auto pt-1">
                  <p className="text-center text-[14.5px] font-semibold tracking-wide text-amber-300">
                    {priceLabelFor(p)}
                  </p>
                  <DepositLine p={p} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="min-w-0 flex-1 rounded-2xl border border-amber-300/30 bg-transparent text-[12.5px] font-bold text-amber-200 transition-colors hover:bg-amber-300 hover:text-zinc-900"
                    disabled={!p.inStock}
                    onClick={() => (p.kind === "EQUIPMENT" ? props.onReserve?.(p) : props.onAddToCart(p))}
                  >
                    <span className="truncate">
                      {p.kind === "EQUIPMENT" ? "رزرو اجاره" : props.qtyOf(p.id) > 0 ? `در سبد (${toPersianDigits(props.qtyOf(p.id))})` : "افزودن به سبد"}
                    </span>
                  </Button>
                  {props.onReserve ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 shrink-0 gap-1.5 rounded-2xl border border-emerald-300/25 bg-transparent text-emerald-300 transition hover:bg-emerald-400 hover:text-zinc-900"
                      onClick={() => props.onReserve?.(p)}
                      title="رزرو با تقویم شمسی"
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      رزرو
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
        {f.filtered.length === 0 ? (
          <EmptyProducts
            total={f.total}
            dark
            onClear={() => {
              f.setQuery("");
              f.setStock("all");
            }}
          />
        ) : null}
      </section>

      <ShopFooter shop={shop} dark accentBg={{ backgroundColor: "#d4af37", color: "#181810" }} />
    </div>
  );
}

/* ═══════════════ ۵) قالب خرده‌فروشی شاد (retail) ═══════════════ */
export function RetailBrightTemplate(props: TemplateProps) {
  const { shop, products, accentBg } = props;
  // R15-F — افکت lift + zoom کالا فقط روی دستگاه‌های توانمند
  const { reducedMotion } = usePerfMode();
  const f = useProductFiltering(products);
  return (
    <div className="flex min-h-screen flex-col bg-rose-50/50 text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-rose-200/70 bg-white/90 shadow-[0_8px_24px_-18px_rgba(190,24,93,0.25)] backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ShopMonogram
                title={shop.title}
                accentBg={accentBg ?? { backgroundColor: "#e11d48" }}
                className="bg-none rotate-3"
              />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-black leading-5 sm:text-base">{shop.title}</p>
                <p className="mt-0.5 hidden text-[11px] font-medium text-zinc-500 sm:block">ویترین اجاره {shop.tenantName}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <HeaderAccountButton customerName={props.customerName} onOpenAuth={props.onOpenAuth} onOpenOrders={props.onOpenOrders} />
              <HeaderCartButton count={props.cartCount} onOpen={props.onOpenCart} accentBg={accentBg ?? { backgroundColor: "#e11d48" }} />
            </div>
          </div>
          <SearchToolbar state={f} />
        </div>
      </header>

      {/* نوار پیشنهاد ویژه */}
      <div className="overflow-hidden bg-zinc-900 py-2 text-center text-[11.5px] font-bold tracking-wide text-rose-100 sm:text-[13px]">
        ارسال به سراسر کشور — سفارش‌ها سریع تأیید و ارسال می‌شوند
      </div>

      <section className="bg-gradient-to-br from-rose-100 via-orange-50 to-amber-100">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="grid items-center gap-6 md:grid-cols-2">
            <div>
              <span className="inline-block -rotate-2 rounded-xl bg-rose-500 px-3.5 py-1.5 text-xs font-black text-white shadow-md sm:text-sm">
                سفارش آنلاین با یک کلیک
              </span>
              <h1 className="mt-4 text-3xl font-black leading-[1.4] sm:text-5xl sm:leading-[1.35]">{shop.title}</h1>
              {shop.description ? (
                <p className="mt-4 max-w-xl text-[13.5px] leading-8 text-zinc-600 sm:text-base sm:leading-9">{shop.description}</p>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  size="lg"
                  className="rounded-full bg-rose-500 px-6 font-black shadow-lg shadow-rose-500/25 hover:bg-rose-600"
                  onClick={props.onOpenCart}
                >
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                  مشاهده سبد خرید
                </Button>
                {shop.phone ? (
                  <a
                    href={`tel:${shop.phone}`}
                    className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-rose-300 bg-white px-5 text-sm font-extrabold text-rose-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-50"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {toPersianDigits(shop.phone)}
                  </a>
                ) : null}
              </div>
            </div>
            <div className="relative hidden h-56 md:block" aria-hidden="true">
              <div className="absolute inset-0 rotate-2 rounded-[2rem] bg-rose-500/20" />
              <div className="absolute inset-4 -rotate-1 rounded-[2rem] bg-orange-400/20" />
              <div className="absolute inset-8 flex items-center justify-center rounded-[1.5rem] bg-white shadow-xl">
                <ShoppingBag className="h-20 w-20 text-rose-400" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex items-center gap-3">
          <h2 className="rounded-full bg-white px-4 py-1.5 text-base font-black shadow-sm sm:text-lg">همه کالاها</h2>
          <span className="rounded-full bg-rose-100 px-3 py-1 text-[11.5px] font-black text-rose-700">
            {toPersianDigits(f.filtered.length)} قلم
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {f.filtered.map((p) => (
            <article
              key={p.id}
              className={`group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_3px_rgba(190,24,93,0.06)] ring-1 ring-rose-100 [contain-intrinsic-size:auto_320px] [content-visibility:auto] ${
                reducedMotion ? "" : "transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:ring-rose-300"
              }`}
            >
              <div className="relative aspect-square overflow-hidden bg-rose-50">
                <ProductImageFrame
                  src={p.imageUrl}
                  alt={p.name}
                  className={reducedMotion ? "" : "transition-transform duration-500 group-hover:scale-105"}
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/10 to-transparent" aria-hidden="true" />
                <span className="absolute end-2.5 top-2.5">
                  <StockBadge p={p} />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                <h3 className="line-clamp-2 min-h-10 text-[13px] font-bold leading-5 sm:min-h-12 sm:text-sm sm:leading-6">{p.name}</h3>
                {p.description ? <p className="line-clamp-2 hidden text-[11.5px] leading-5 text-zinc-500 sm:block">{p.description}</p> : null}
                <div className="mt-auto pt-1">
                  <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-[13.5px] font-black text-rose-700">
                    {priceLabelFor(p)}
                  </span>
                  <DepositLine p={p} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="min-w-0 flex-1 rounded-2xl bg-rose-500 text-[12.5px] font-bold shadow-sm hover:bg-rose-600"
                    disabled={!p.inStock}
                    onClick={() => (p.kind === "EQUIPMENT" ? props.onReserve?.(p) : props.onAddToCart(p))}
                    style={accentBg}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">
                      {p.kind === "EQUIPMENT" ? "رزرو اجاره" : props.qtyOf(p.id) > 0 ? `در سبد (${toPersianDigits(props.qtyOf(p.id))})` : "افزودن به سبد"}
                    </span>
                  </Button>
                  {props.onReserve ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 shrink-0 gap-1.5 rounded-2xl border-emerald-500/40 text-emerald-700 transition hover:bg-emerald-500/10 dark:text-emerald-300"
                      onClick={() => props.onReserve?.(p)}
                      title="رزرو با تقویم شمسی"
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      رزرو
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
        {f.filtered.length === 0 ? (
          <EmptyProducts
            total={f.total}
            onClear={() => {
              f.setQuery("");
              f.setStock("all");
            }}
          />
        ) : null}
      </section>

      <ShopFooter shop={shop} accentBg={accentBg ?? { backgroundColor: "#e11d48" }} />
    </div>
  );
}

/* ═══════════════ رندرر قالب ═══════════════ */
export function StorefrontTemplateRenderer(props: TemplateProps) {
  switch (props.shop.template) {
    case "bazaar":
      return <ClassicBazaarTemplate {...props} />;
    case "minimal":
      return <MinimalCleanTemplate {...props} />;
    case "luxury":
      return <LuxuryDarkTemplate {...props} />;
    case "retail":
      return <RetailBrightTemplate {...props} />;
    case "modern":
    default:
      return <ModernBazaarTemplate {...props} />;
  }
}

/** تاریخ سفارش برای لیست‌های مشتری — برچسب شمسی خوانا */
export function orderDateLabel(iso: string): string {
  return formatJalaliDayLabel(iso);
}
