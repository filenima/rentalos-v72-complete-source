"use client";

// ============ ویترین اجاره (R15-C) — کامپوننت اصلی صفحه عمومی ============
// سبد خرید (باتم‌شیت موبایل / دراور دسکتاپ) + تسویه + پرداخت کارت‌به‌کارت +
// آپلود رسید + حساب مشتری و سفارش‌های من. رندر قالب بر اساس انتخاب مالک.

import * as React from "react";
import {
  ShoppingBag,
  Loader2,
  Trash2,
  Minus,
  Plus,
  Copy,
  Check,
  CreditCard,
  Upload,
  FileImage,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { toPersianDigits, formatJalaliDayLabel } from "@/lib/persian";
import {
  rialToTomanLabel,
  STOREFRONT_ORDER_STATUS_FA,
  storefrontOrderStatusColor,
  normalizeCardNumber,
  type StorefrontProductDTO,
  type StorefrontShopDTO,
} from "@/lib/storefront";
import { StorefrontTemplateRenderer } from "@/components/storefront/templates";
import {
  CustomerAuthDialog,
  type SfCustomerSession,
} from "@/components/storefront/customer-auth-dialog";
import { OrdersHistoryDialog } from "@/components/storefront/orders-history-dialog";
import { ReservationDialog } from "@/components/storefront/reservation-dialog";

interface ShopPageProps {
  slug: string;
  initialShop: StorefrontShopDTO;
  initialProducts: StorefrontProductDTO[];
}

interface CartItem {
  productId: string;
  name: string;
  priceRial: string;
  imageUrl: string | null;
  qty: number;
}

type CheckoutStep = "cart" | "form" | "payment" | "done";

interface CreatedOrder {
  id: string;
  totalRial: string;
  status: string;
  payment: {
    cardNumber: string | null;
    cardHolderName: string | null;
    cardImage: string | null;
    sheba: string | null;
  };
}

/** نشانگر مراحل تسویه — سبد ← اطلاعات ← پرداخت (فقط بصری، بدون منطق) */
function CheckoutStepper({ step }: { step: CheckoutStep }) {
  const items = [
    { id: "cart", label: "سبد" },
    { id: "form", label: "اطلاعات" },
    { id: "payment", label: "پرداخت" },
  ];
  const activeIdx = step === "done" ? items.length - 1 : Math.max(0, items.findIndex((i) => i.id === step));
  return (
    <ol className="mb-4 flex items-center gap-1.5" aria-label="مراحل ثبت سفارش">
      {items.map((it, i) => {
        const done = i < activeIdx || step === "done";
        const active = i === activeIdx && step !== "done";
        return (
          <li key={it.id} className="flex flex-1 items-center gap-1.5">
            <span
              className={`flex h-6.5 items-center gap-1 rounded-full px-2.5 text-[11px] font-extrabold transition-colors ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : done
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
              }`}
              aria-current={active ? "step" : undefined}
            >
              {done ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <span className="tabular-nums">{toPersianDigits(i + 1)}</span>
              )}
              {it.label}
            </span>
            {i < items.length - 1 ? (
              <span className={`h-0.5 flex-1 rounded-full ${done ? "bg-primary/40" : "bg-border"}`} aria-hidden="true" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function ShopPage({ slug, initialShop, initialProducts }: ShopPageProps) {
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [products] = React.useState<StorefrontProductDTO[]>(initialProducts);
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = React.useState(false);
  const [step, setStep] = React.useState<CheckoutStep>("cart");

  // فرم تسویه
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  // سفارش ساخته‌شده + رسید
  const [createdOrder, setCreatedOrder] = React.useState<CreatedOrder | null>(null);
  const [receiptFile, setReceiptFile] = React.useState<File | null>(null);
  const [receiptNote, setReceiptNote] = React.useState("");
  const [uploading, setUploading] = React.useState(false);

  // v59: رزرو تجهیز (تقویم شمسی)
  const [reserveProduct, setReserveProduct] = React.useState<StorefrontProductDTO | null>(null);
  const [reserveOpen, setReserveOpen] = React.useState(false);

  // حساب مشتری
  const [authOpen, setAuthOpen] = React.useState(false);
  const [ordersOpen, setOrdersOpen] = React.useState(false);
  const [customer, setCustomer] = React.useState<SfCustomerSession | null>(null);

  const [copied, setCopied] = React.useState(false);
  const [shebaCopied, setShebaCopied] = React.useState(false);

  // بازیابی سبد از localStorage (per-slug) + بررسی نشست مشتری
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`sf_cart_${slug}`);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed.filter((i) => i && i.productId && i.qty > 0).slice(0, 50));
      }
    } catch {
      /* ignore */
    }
  }, [slug]);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(`sf_cart_${slug}`, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart, slug]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/storefront/${encodeURIComponent(slug)}/customer/me`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          if (!cancelled && json?.success && json.customer) {
            setCustomer(json.customer as SfCustomerSession);
          }
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // مشتری واردشده → پیش‌پر شدن فرم تسویه
  React.useEffect(() => {
    if (customer) {
      setName((prev) => prev || customer.name);
      setEmail((prev) => prev || customer.email);
    }
  }, [customer]);

  const accentBg = React.useMemo<React.CSSProperties | undefined>(() => {
    return initialShop.accentColor
      ? { backgroundColor: initialShop.accentColor, color: "#ffffff" }
      : undefined;
  }, [initialShop.accentColor]);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  // FIX(BUGHUNT-P3#15): ردیف خرابِ سبدِ بازیابی‌شده (بدون priceRial عددی)
// کل صفحهٔ عمومی را با TypeError می‌کشت — sanitize در restore انجام شد
const cartTotalRial = cart.reduce((s, i) => {
 const pr = String(i.priceRial ?? "0");
 return s + BigInt(/^\d+$/.test(pr) ? pr : "0") * BigInt(i.qty || 1);
}, 0n);
  const qtyOf = React.useCallback((productId: string) => cart.find((i) => i.productId === productId)?.qty ?? 0, [cart]);

  function addToCart(p: StorefrontProductDTO) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === p.id);
      if (existing) {
        if (existing.qty >= 99) return prev;
        return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId: p.id, name: p.name, priceRial: p.priceRial, imageUrl: p.imageUrl, qty: 1 }];
    });
    toast({ title: "به سبد اضافه شد", description: p.name, duration: 1500 });
  }

  function changeQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function removeItem(productId: string) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  function openCart() {
    // اگر جریان قبلی تمام شده، از سبد خالی شروع می‌کنیم
    setStep((s) => (s === "done" ? "cart" : s));
    setCartOpen(true);
  }

  function resetCheckout() {
    setStep("cart");
    setCreatedOrder(null);
    setReceiptFile(null);
    setReceiptNote("");
  }

  function closeCart() {
    setCartOpen(false);
    // اگر سفارش تمام شده، در باز شدن بعدی از سبد خالی شروع شود
    setTimeout(() => {
      if (step === "done") resetCheckout();
    }, 300);
  }

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/storefront/${encodeURIComponent(slug)}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone || undefined,
          customerEmail: email,
          note: note || undefined,
          items: cart.map((i) => ({ productId: i.productId, qty: i.qty })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast({ title: "ثبت سفارش ناموفق", description: json?.error || "اطلاعات فرم را بررسی کنید", variant: "destructive" });
        return;
      }
      setCreatedOrder({
        id: json.orderId,
        totalRial: json.totalRial,
        status: json.status,
        payment: json.payment ?? { cardNumber: null, cardHolderName: null, cardImage: null, sheba: null },
      });
      setStep("payment");
      toast({ title: "سفارش ثبت شد", description: "اکنون مبلغ را کارت‌به‌کارت واریز و رسید را ارسال کنید" });
    } catch {
      toast({ title: "خطای شبکه", description: "اتصال اینترنت را بررسی کنید", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  async function uploadReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!createdOrder) return;
    if (!receiptFile) {
      toast({ title: "تصویر رسید لازم است", description: "اسکرین‌شات یا عکس رسید واریزی را انتخاب کنید", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("orderId", createdOrder.id);
      fd.set("receipt", receiptFile);
      if (receiptNote.trim()) fd.set("note", receiptNote.trim());
      const res = await fetch(`/api/storefront/${encodeURIComponent(slug)}/receipt`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast({ title: "ارسال رسید ناموفق", description: json?.error || "دوباره تلاش کنید", variant: "destructive" });
        return;
      }
      setStep("done");
      setCart([]); // سبد پاک شود — سفارش ثبت نهایی است
      toast({ title: "رسید شما ارسال شد", description: "سفارش در انتظار تأیید مالک ویترین است" });
    } catch {
      toast({ title: "خطای شبکه", description: "اتصال اینترنت را بررسی کنید", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  async function copyCardNumber() {
    const digits = normalizeCardNumber(createdOrder?.payment.cardNumber ?? initialShop.cardNumber ?? "");
    if (!digits) return;
    try {
      await navigator.clipboard.writeText(digits);
    } catch {
      // fallback مرورگرهای قدیمی
      try {
        const ta = document.createElement("textarea");
        ta.value = digits;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        toast({ title: "کپی نشد", description: "شماره کارت را دستی یادداشت کنید", variant: "destructive" });
        return;
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "شماره کارت کپی شد", description: "مبلغ را واریز و رسید را ارسال کنید" });
  }

  // v61: کپی شبا — واریز ساتنا/پایا
  async function copySheba() {
    const raw = (createdOrder?.payment.sheba ?? initialShop.sheba ?? "").replace(/\s/g, "");
    if (!raw) return;
    try {
      await navigator.clipboard.writeText(raw);
    } catch {
      toast({ title: "کپی نشد", description: "شماره شبا را دستی یادداشت کنید", variant: "destructive" });
      return;
    }
    setShebaCopied(true);
    setTimeout(() => setShebaCopied(false), 2000);
    toast({ title: "شماره شبا کپی شد", description: "واریز ساتنا/پایا و سپس ارسال رسید" });
  }

  const sheetSide: "bottom" | "left" = isMobile ? "bottom" : "left";

  /* ───────── رندر محتوای دراور سبد ───────── */
  function renderCartContent() {
    if (step === "cart") {
      return (
        <div className="flex flex-col gap-3">
          <CheckoutStepper step={step} />
          {cart.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-muted/60" aria-hidden="true">
                <ShoppingBag className="h-7 w-7 text-muted-foreground/60" />
              </span>
              <p className="text-sm font-extrabold">سبد خرید شما خالی است</p>
              <p className="max-w-[250px] text-xs leading-6 text-muted-foreground">
                از کالاهای ویترین انتخاب کنید و اینجا برگردید تا سفارش را نهایی کنید.
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-2" role="list">
                {cart.map((item) => (
                  <li key={item.productId} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {item.imageUrl ? (
                        // آپلود کاربر
                        <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ShoppingBag className="h-5 w-5 text-muted-foreground/60" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{rialToTomanLabel(item.priceRial)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-xl"
                        onClick={() => changeQty(item.productId, -1)}
                        aria-label={`کاهش ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <span className="w-7 text-center text-sm font-black tabular-nums">{toPersianDigits(item.qty)}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-xl"
                        onClick={() => changeQty(item.productId, 1)}
                        aria-label={`افزایش ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-xl text-red-500 hover:text-red-600"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`حذف ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <Separator />
              <div className="flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/[0.06] px-4 py-3.5 text-sm font-bold">
                <span className="text-foreground/80">جمع کل ({toPersianDigits(cartCount)} قلم)</span>
                <span className="text-base font-black tabular-nums text-primary">{rialToTomanLabel(cartTotalRial.toString())}</span>
              </div>
              <Button
                className="h-12 w-full gap-2 rounded-2xl text-[14px] font-extrabold shadow-lg"
                size="lg"
                style={accentBg}
                onClick={() => setStep("form")}
              >
                ادامه و ثبت سفارش
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      );
    }

    if (step === "form") {
      return (
        <form onSubmit={submitOrder} className="flex flex-col gap-4">
          <CheckoutStepper step={step} />
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep("cart")} className="gap-1.5 rounded-full">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              بازگشت به سبد
            </Button>
          </div>
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.06] p-3.5 text-sm">
            <p className="font-extrabold">
              جمع سفارش: <span className="tabular-nums text-primary">{rialToTomanLabel(cartTotalRial.toString())}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {toPersianDigits(cartCount)} قلم از {toPersianDigits(cart.length)} کالا
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sf-co-name">نام و نام خانوادگی *</Label>
            <Input id="sf-co-name" className="h-11 rounded-2xl" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} placeholder="مثلاً: مریم احمدی" autoComplete="name" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sf-co-phone">شماره تماس (اختیاری)</Label>
            <Input id="sf-co-phone" type="tel" inputMode="tel" dir="ltr" className="h-11 rounded-2xl text-right" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09123456789" autoComplete="tel" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sf-co-email">ایمیل *</Label>
            <Input id="sf-co-email" type="email" inputMode="email" dir="ltr" className="h-11 rounded-2xl text-right" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" autoComplete="email" />
            {!customer ? (
              <p className="text-xs leading-5 text-muted-foreground">
                برای پیگیری سفارش‌های بعدی می‌توانید{" "}
                <button type="button" className="font-medium text-primary hover:underline" onClick={() => setAuthOpen(true)}>
                  حساب مشتری بسازید
                </button>
                .
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="sf-co-note">یادداشت سفارش (اختیاری)</Label>
            <Textarea id="sf-co-note" className="rounded-2xl" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder="مثلاً: آدرس یا توضیح ارسال" />
          </div>
          <Button type="submit" className="h-12 w-full gap-2 rounded-2xl text-[14px] font-extrabold" size="lg" style={accentBg} disabled={submitting || cart.length === 0}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CreditCard className="h-4 w-4" aria-hidden="true" />}
            ثبت سفارش و مشاهده اطلاعات پرداخت
          </Button>
        </form>
      );
    }

    if (step === "payment" && createdOrder) {
      return (
        <div className="flex flex-col gap-4">
          <CheckoutStepper step={step} />
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep("form")} className="gap-1.5 rounded-full" disabled={submitting}>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              بازگشت به فرم
            </Button>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl bg-primary/[0.07] px-3.5 py-2.5 text-xs leading-6">
            <Info className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            سفارش شما با کد <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-black tabular-nums text-primary">{toPersianDigits(createdOrder.id.slice(-6).toUpperCase())}</span> ثبت شد — مبلغ را کارت‌به‌کارت واریز کنید:
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.09] via-primary/[0.05] to-transparent p-4 text-center">
            <p className="flex items-center justify-center gap-2 text-[12.5px] font-bold text-muted-foreground">
              <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
              مبلغ قابل پرداخت
            </p>
            <p className="mt-1.5 text-[26px] font-black leading-10 tabular-nums text-primary">
              {rialToTomanLabel(createdOrder.totalRial)}
            </p>
          </div>

          {createdOrder.payment.cardNumber || createdOrder.payment.sheba ? (
            <div className="rounded-3xl border border-border/60 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
              {createdOrder.payment.cardNumber ? (
                <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold">شماره کارت ویترین</p>
                <Button variant="outline" size="sm" className="gap-1.5 rounded-full" onClick={copyCardNumber}>
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      کپی شد
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      کپی شماره کارت
                    </>
                  )}
                </Button>
              </div>
              <p dir="ltr" className="mt-3 select-all rounded-2xl bg-muted/50 py-3 text-center text-xl font-black tracking-[0.14em] tabular-nums sm:text-2xl">
                {toPersianDigits(createdOrder.payment.cardNumber)}
              </p>
              {createdOrder.payment.cardHolderName ? (
                <p className="mt-2 text-center text-sm font-medium text-muted-foreground">
                  به نام: <span className="font-bold text-foreground">{createdOrder.payment.cardHolderName}</span>
                </p>
              ) : null}
              {createdOrder.payment.cardImage ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-border/60">
                  {/* تصویر کارت آپلودی مالک */}
                  <img
                    src={createdOrder.payment.cardImage}
                    alt="تصویر کارت بانکی ویترین"
                    loading="lazy"
                    className="max-h-48 w-full object-contain bg-muted"
                  />
                </div>
              ) : null}
                </>
              ) : null}
              {createdOrder.payment.sheba ? (
                <div className="rounded-2xl border border-border/60 bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold">شماره شبا (ساتنا/پایا)</p>
                    <Button variant="outline" size="sm" className="gap-1.5 rounded-full" onClick={copySheba}>
                      {shebaCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          کپی شد
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          کپی شبا
                        </>
                      )}
                    </Button>
                  </div>
                  <p dir="ltr" className="mt-2 select-all rounded-xl bg-muted/50 py-2.5 text-center text-base font-black tracking-[0.08em] tabular-nums">
                    {toPersianDigits(createdOrder.payment.sheba)}
                  </p>
                  <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
                    واریز بانکی (ساتنا/پایا) — سپس رسید را ارسال کنید
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-300">
              ویترین هنوز اطلاعات پرداخت (کارت/شبا) ثبت نکرده است. لطفاً
              {initialShop.phone ? ` با شماره ${toPersianDigits(initialShop.phone)} ` : " با پشتیبانی "}
              هماهنگ کنید.
            </div>
          )}

          <Separator />

          <form onSubmit={uploadReceipt} className="flex flex-col gap-3">
            <Label className="flex items-center gap-2 text-sm font-semibold">
              <Upload className="h-4 w-4 text-primary" aria-hidden="true" />
              ارسال رسید پرداخت
            </Label>
            <label
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-border/70 p-6 text-center transition-colors hover:border-primary/60 hover:bg-primary/5"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10" aria-hidden="true">
                <FileImage className="h-6 w-6 text-primary" />
              </span>
              {receiptFile ? (
                <span className="text-sm font-medium">
                  {receiptFile.name}
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    {toPersianDigits(Math.round(receiptFile.size / 1024))} کیلوبایت — برای تغییر دوباره انتخاب کنید
                  </span>
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  اسکرین‌شات یا عکس رسید واریزی را اینجا بگذارید (PNG، JPG، WebP — حداکثر ۸ مگابایت)
                </span>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                aria-label="انتخاب تصویر رسید"
              />
            </label>
            <Textarea
              value={receiptNote}
              onChange={(e) => setReceiptNote(e.target.value)}
              rows={2}
              maxLength={500}
              className="rounded-2xl"
              placeholder="یادداشت برای ویترین (اختیاری) — مثلاً: ساعت واریز یا شماره پیگیری"
              aria-label="یادداشت رسید"
            />
            <Button type="submit" className="h-12 w-full gap-2 rounded-2xl text-[14px] font-extrabold" size="lg" style={accentBg} disabled={uploading || !receiptFile}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
              ارسال رسید و تکمیل سفارش
            </Button>
          </form>
        </div>
      );
    }

    // step === "done"
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
        </span>
        <h3 className="text-lg font-bold">سفارش شما ثبت نهایی شد</h3>
        <p className="text-sm leading-7 text-muted-foreground">
          کد سفارش: <span className="font-bold tabular-nums">{toPersianDigits(createdOrder?.id.slice(-6).toUpperCase() ?? "")}</span>
          <br />
          {createdOrder ? formatJalaliDayLabel(new Date().toISOString()) : null}
        </p>
        {createdOrder ? (
          <Badge variant="outline" className={storefrontOrderStatusColor(createdOrder.status)}>
            {STOREFRONT_ORDER_STATUS_FA[createdOrder.status] ?? createdOrder.status}
          </Badge>
        ) : null}
        <p className="text-xs leading-6 text-muted-foreground">
          پس از بررسی رسید توسط مالک ویترین، وضعیت سفارش به «تأیید شده» تغییر می‌کند. برای پیگیری، وارد حساب مشتری شوید.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!customer ? (
            <Button variant="outline" className="gap-2 rounded-full" onClick={() => setAuthOpen(true)}>
              ساخت حساب برای پیگیری
            </Button>
          ) : (
            <Button variant="outline" className="gap-2 rounded-full" onClick={() => setOrdersOpen(true)}>
              مشاهده سفارش‌های من
            </Button>
          )}
          <Button
            className="gap-2 rounded-full"
            style={accentBg}
            onClick={() => {
              resetCheckout();
              setCartOpen(false);
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            بستن
          </Button>
        </div>
      </div>
    );
  }

  const sheetTitle =
    step === "cart"
      ? "سبد خرید"
      : step === "form"
        ? "ثبت سفارش"
        : step === "payment"
          ? "پرداخت کارت‌به‌کارت"
          : "سفارش ثبت شد";

  return (
    <div
      style={initialShop.accentColor ? ({ ["--sf-accent" as string]: initialShop.accentColor } as React.CSSProperties) : undefined}
    >
      <StorefrontTemplateRenderer
        shop={initialShop}
        products={products}
        cartCount={cartCount}
        qtyOf={qtyOf}
        onAddToCart={addToCart}
        onReserve={(p) => {
          setReserveProduct(p);
          setReserveOpen(true);
        }}
        onOpenCart={openCart}
        onOpenAuth={() => setAuthOpen(true)}
        customerName={customer?.name ?? null}
        onOpenOrders={() => setOrdersOpen(true)}
        accentBg={accentBg}
      />

      {/* نوار سبد موبایل — باتم‌بار ثابت با رعایت safe-area */}
      {cartCount > 0 && step !== "done" ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/90 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
          <Button
            className="h-12 w-full gap-2 rounded-2xl text-[14px] font-extrabold shadow-[0_12px_32px_-12px_rgba(13,148,136,0.5)]"
            size="lg"
            style={accentBg}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span>مشاهده سبد ({toPersianDigits(cartCount)} قلم)</span>
            <span className="mr-auto tabular-nums font-black">{rialToTomanLabel(cartTotalRial.toString())}</span>
          </Button>
        </div>
      ) : null}

      <Sheet open={cartOpen} onOpenChange={(o) => (o ? setCartOpen(true) : closeCart())}>
        <SheetContent side={sheetSide} className="flex w-full flex-col gap-0 sm:max-w-md" dir="rtl">
          <SheetHeader className="pb-3">
            <SheetTitle className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" aria-hidden="true" />
              {sheetTitle}
            </SheetTitle>
            <SheetDescription>
              {step === "payment"
                ? "مبلغ را به کارت ویترین واریز و تصویر رسید را ارسال کنید"
                : step === "done"
                  ? "وضعیت سفارش را در «سفارش‌های من» پیگیری کنید"
                  : `${toPersianDigits(cartCount)} قلم در سبد — ${toPersianDigits(products.length)} کالا موجود در ویترین`}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-6">{renderCartContent()}</div>
        </SheetContent>
      </Sheet>

      <CustomerAuthDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        slug={slug}
        onLoggedIn={(c) => setCustomer(c)}
        prefill={{ name, email, phone }}
      />
      <OrdersHistoryDialog open={ordersOpen} onOpenChange={setOrdersOpen} slug={slug} />

      {/* v59: دیالوگ رزرو با تقویم شمسی */}
      <ReservationDialog
        open={reserveOpen}
        onClose={() => setReserveOpen(false)}
        slug={slug}
        product={reserveProduct}
      />
    </div>
  );
}
