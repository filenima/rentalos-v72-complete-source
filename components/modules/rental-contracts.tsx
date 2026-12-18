"use client";

import * as React from "react";
import {
  FileText,
  Plus,
  Loader2,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  PenLine,
  Printer,
  Undo2,
  CheckCircle2,
  Eye,
  Coins,
  Eraser,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { toPersianDigits } from "@/lib/persian";
import { authFetch } from "@/lib/auth-fetch";
import {
  CONTRACT_STATUS_BADGE,
  CONTRACT_STATUS_LABEL,
  formatToman,
  formatTomanFull,
  jalaliShort,
} from "@/lib/rental-format";

/* ============ انواع ============ */
interface ContractEquipment {
  id: string;
  code: string;
  name: string;
  category: string;
  serialNumber?: string | null;
  brand?: string | null;
  model?: string | null;
  condition?: string | null;
}

interface ContractReservation {
  id: string;
  code: string;
  customerName: string;
  customerPhone?: string | null;
  startDate: string;
  endDate: string;
  days: number;
  dailyRate: number;
  subtotal: number;
  discount: number;
  depositAmount: number;
  lateFee: number;
  damageFee: number;
  totalAmount: number;
  status: string;
  equipment: ContractEquipment | null;
}

interface RentalContract {
  id: string;
  reservationId: string;
  contractNumber: string;
  terms?: string | null;
  depositAmount: number;
  depositReturned: boolean;
  depositReturnDate?: string | null;
  customerSignature?: string | null;
  signedAt?: string | null;
  signedByName?: string | null;
  status: string;
  createdAt: string;
  reservation?: ContractReservation | null;
}

/* ============ پد امضا (کانواس) ============ */
function SignaturePad({
  onChange,
}: {
  onChange: (dataUrl: string | null) => void;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const drawingRef = React.useRef(false);
  const hasInkRef = React.useRef(false);

  const setupCanvas = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * 2));
    canvas.height = Math.max(1, Math.round(rect.height * 2));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(2, 2);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f766e";
  }, []);

  React.useEffect(() => {
    setupCanvas();
    const onResize = () => {
      const hadInk = hasInkRef.current;
      setupCanvas();
      if (hadInk) onChange(canvasRef.current?.toDataURL("image/png") ?? null);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [setupCanvas, onChange]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasInkRef.current) {
      hasInkRef.current = true;
      onChange("INKED"); // علامت اینکه امضا وجود دارد
    }
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (hasInkRef.current) {
      onChange(canvasRef.current?.toDataURL("image/png") ?? null);
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    hasInkRef.current = false;
    onChange(null);
  };

  return (
    <div className="space-y-1.5">
      <div className="rounded-xl border-2 border-dashed border-primary/30 bg-primary/[0.03] p-1">
        <canvas
          ref={canvasRef}
          className="w-full h-[150px] touch-none cursor-crosshair rounded-lg bg-white"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          aria-label="پد امضای مشتری"
          role="img"
        />
        <div className="flex items-center justify-between px-3 pb-1.5 pt-1">
          <span className="text-[10px] text-muted-foreground select-none">
            امضای مشتری در این کادر انجام شود
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-xs text-muted-foreground"
            onClick={clear}
          >
            <Eraser className="h-3 w-3" />
            پاک کردن
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ============ کامپوننت اصلی ============ */
export function RentalContracts() {
  const { toast } = useToast();

  const [contracts, setContracts] = React.useState<RentalContract[]>([]);
  const [reservations, setReservations] = React.useState<ContractReservation[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshKey((k) => k + 1), []);

  const [statusFilter, setStatusFilter] = React.useState("ALL");

  // دیالوگ ایجاد
  const [createOpen, setCreateOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [selectedReservationId, setSelectedReservationId] = React.useState("");
  const [termsText, setTermsText] = React.useState("");

  // پیش‌نمایش/چاپ
  const [previewContract, setPreviewContract] = React.useState<RentalContract | null>(null);

  // امضا
  const [signTarget, setSignTarget] = React.useState<RentalContract | null>(null);
  const [signatureData, setSignatureData] = React.useState<string | null>(null);
  const [signedByName, setSignedByName] = React.useState("");
  const [actionId, setActionId] = React.useState<string | null>(null);

  const fetchAll = React.useCallback(
    async (silent = false) => {
      try {
        if (silent) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const [ctRes, resRes] = await Promise.all([
          authFetch(
            `/api/rental/contracts${statusFilter !== "ALL" ? `?status=${statusFilter}` : ""}`,
            { cache: "no-store" }
          ),
          authFetch("/api/rental/reservations", { cache: "no-store" }),
        ]);

        if (!ctRes.ok) {
          const j = await ctRes.json().catch(() => ({}));
          throw new Error(j?.error || "خطا در دریافت قراردادها");
        }
        const ctJson = await ctRes.json().catch(() => ({}));
        const resJson = await resRes.json().catch(() => ({}));

        setContracts(Array.isArray(ctJson?.data) ? ctJson.data : []);
        setReservations(Array.isArray(resJson?.data) ? resJson.data : []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll, refreshKey]);

  // رزروهای قابل صدور قرارداد (تأییدشده/فعال و بدون قرارداد)
  const contractReservationIds = React.useMemo(
    () => new Set(contracts.map((c) => c.reservationId)),
    [contracts]
  );
  const eligibleReservations = React.useMemo(
    () =>
      reservations.filter(
        (r) =>
          ["CONFIRMED", "ACTIVE"].includes(r.status) &&
          !contractReservationIds.has(r.id)
      ),
    [reservations, contractReservationIds]
  );

  /* ---- ایجاد قرارداد ---- */
  const handleCreate = async () => {
    if (!selectedReservationId) {
      toast({
        title: "اطلاعات ناقص است",
        description: "یک رزرو تأییدشده انتخاب کنید.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSubmitting(true);
      const res = await authFetch("/api/rental/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId: selectedReservationId,
          terms: termsText.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در صدور قرارداد");
      }
      toast({
        title: "قرارداد صادر شد",
        description: `شماره قرارداد: ${json?.data?.contractNumber ?? "—"}`,
      });
      setCreateOpen(false);
      setSelectedReservationId("");
      setTermsText("");
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  /* ---- امضا ---- */
  const handleSign = async () => {
    if (!signTarget) return;
    // FIX(HUNTER-3): اعتبارسنجی هم‌راستا با سرور — امضا باید dataURL تصویر (data:image/) باشد
    if (
      !signatureData ||
      signatureData === "INKED" ||
      !signatureData.startsWith("data:image/")
    ) {
      toast({
        title: "امضا ناقص است",
        description: "امضای مشتری را در کادر بکشید.",
        variant: "destructive",
      });
      return;
    }
    if (!signedByName.trim()) {
      toast({
        title: "اطلاعات ناقص است",
        description: "نام امضاکننده الزامی است.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSubmitting(true);
      const res = await authFetch(`/api/rental/contracts/${signTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SIGN",
          customerSignature: signatureData,
          signedByName: signedByName.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در ثبت امضا");
      }
      toast({ title: "قرارداد امضا شد", description: signTarget.contractNumber });
      setSignTarget(null);
      setSignatureData(null);
      setSignedByName("");
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  /* ---- اکشن عمومی ---- */
  const handleContractAction = async (
    c: RentalContract,
    action: "RETURN_DEPOSIT" | "SET_STATUS",
    status?: string
  ) => {
    try {
      setActionId(c.id);
      const res = await authFetch(`/api/rental/contracts/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(status ? { status } : {}) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "خطا در اجرای عملیات");
      }
      toast({ title: "انجام شد", description: json?.message ?? "" });
      refresh();
    } catch (e) {
      toast({
        title: "خطا",
        description: e instanceof Error ? e.message : "خطای ناشناخته",
        variant: "destructive",
      });
    } finally {
      setActionId(null);
    }
  };

  /* ---- رندر ---- */
  if (loading && contracts.length === 0 && !error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">در حال بارگذاری قراردادها…</span>
      </div>
    );
  }

  if (error && contracts.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">دریافت قراردادها ناموفق بود</p>
          <p className="text-xs text-muted-foreground mt-1">{error}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => {
            setError(null);
            refresh();
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          تلاش مجدد
        </Button>
      </div>
    );
  }

  const pendingCount = contracts.filter((c) => c.status === "PENDING").length;
  const signedCount = contracts.filter((c) => c.status === "SIGNED").length;
  const settledCount = contracts.filter((c) => c.status === "SETTLED").length;
  const pendingDeposits = contracts
    .filter((c) => !c.depositReturned && c.depositAmount > 0)
    .reduce((s, c) => s + c.depositAmount, 0);

  const stats = [
    {
      icon: FileText,
      label: "کل قراردادها",
      value: toPersianDigits(contracts.length),
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: PenLine,
      label: "در انتظار امضا",
      value: toPersianDigits(pendingCount),
      accent: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    },
    {
      icon: CheckCircle2,
      label: "امضا/تسویه‌شده",
      value: toPersianDigits(signedCount + settledCount),
      accent: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    },
    {
      icon: Coins,
      label: "ودیعه در انتظار بازگشت",
      value: formatToman(pendingDeposits),
      accent: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* CSS چاپ — فقط ناحیهٔ قرارداد چاپ می‌شود */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .rental-print-area, .rental-print-area * { visibility: visible !important; }
          .rental-print-area {
            position: absolute !important;
            top: 0 !important;
            inset-inline-start: 0 !important;
            width: 100% !important;
            max-width: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            padding: 0 !important;
          }
          @page { size: A4; margin: 14mm; }
        }
      `}</style>

      {/* هدر */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">اجاره تجهیزات</p>
          <h2 className="text-xl font-bold text-foreground">قرارداد اجاره</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-11"
            onClick={refresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            به‌روزرسانی
          </Button>
          <Button
            size="sm"
            className="gap-1.5 h-11"
            onClick={() => {
              setSelectedReservationId("");
              setTermsText("");
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            صدور قرارداد
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>به‌روزرسانی ناموفق بود: {error}</span>
        </div>
      )}

      {/* آمار */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="card-hover">
              <CardContent className="p-4">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg mb-2 ${s.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-lg font-bold text-foreground tnum leading-tight mt-0.5">
                  {s.value}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* فیلتر + لیست */}
      <Card className="card-hover">
        <CardHeader className="pb-3 flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base">قراردادها</CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {toPersianDigits(contracts.length)} قرارداد
              </p>
            </div>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px] h-9" aria-label="فیلتر وضعیت قرارداد">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
              {Object.entries(CONTRACT_STATUS_LABEL).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start">شماره</TableHead>
                  <TableHead className="text-start">مشتری / تجهیز</TableHead>
                  <TableHead className="text-start">مبلغ / ودیعه</TableHead>
                  <TableHead className="text-start">وضعیت</TableHead>
                  <TableHead className="text-start w-[260px]">اقدامات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contracts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12">
                      <div className="flex flex-col items-center justify-center text-center">
                        <FileText className="h-9 w-9 text-muted-foreground/50 mb-2" />
                        <p className="text-sm text-muted-foreground">قراردادی صادر نشده است</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          از رزروهای تأییدشده قرارداد رسمی صادر کنید.
                        </p>
                        {/* RENTAL OS(W1-a): دکمهٔ اقدام سریع — هماهنگ با سایر ماژول‌های اجاره */}
                        <Button
                          size="sm"
                          className="mt-3 gap-1.5"
                          onClick={() => {
                            setSelectedReservationId("");
                            setTermsText("");
                            setCreateOpen(true);
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          صدور اولین قرارداد
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  contracts.map((c) => (
                    <TableRow key={c.id} className="hover:bg-muted/40">
                      <TableCell>
                        <p className="text-sm font-medium tnum">{c.contractNumber}</p>
                        <p className="text-[10px] text-muted-foreground tnum">
                          {jalaliShort(c.createdAt)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{c.reservation?.customerName ?? "—"}</p>
                        <p className="text-[10px] text-muted-foreground truncate max-w-[160px]">
                          {c.reservation?.equipment?.name ?? "—"}
                        </p>
                      </TableCell>
                      <TableCell className="tnum text-xs">
                        <p>{formatToman(c.reservation?.totalAmount ?? 0)}</p>
                        <p
                          className={`text-[10px] mt-0.5 ${
                            c.depositReturned ? "text-emerald-600" : "text-muted-foreground"
                          }`}
                        >
                          ودیعه: {formatToman(c.depositAmount)}
                          {c.depositReturned ? " ✓" : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${CONTRACT_STATUS_BADGE[c.status] ?? ""}`}
                        >
                          {CONTRACT_STATUS_LABEL[c.status] ?? c.status}
                        </Badge>
                        {c.signedAt && (
                          <p className="text-[9px] text-muted-foreground tnum mt-1">
                            امضا: {jalaliShort(c.signedAt)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 gap-1"
                            onClick={() => setPreviewContract(c)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            پیش‌نمایش
                          </Button>
                          {c.status === "PENDING" && (
                            <Button
                              size="sm"
                              className="h-9 gap-1 bg-teal-600 hover:bg-teal-700 text-white"
                              onClick={() => {
                                setSignatureData(null);
                                setSignedByName("");
                                setSignTarget(c);
                              }}
                            >
                              <PenLine className="h-3.5 w-3.5" />
                              امضا
                            </Button>
                          )}
                          {!c.depositReturned && c.depositAmount > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 gap-1 text-amber-700 dark:text-amber-400"
                              disabled={actionId === c.id}
                              onClick={() => handleContractAction(c, "RETURN_DEPOSIT")}
                            >
                              {actionId === c.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Undo2 className="h-3.5 w-3.5" />
                              )}
                              بازگشت ودیعه
                            </Button>
                          )}
                          {c.status === "SIGNED" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-9 gap-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                              disabled={actionId === c.id}
                              onClick={() => handleContractAction(c, "SET_STATUS", "SETTLED")}
                            >
                              {actionId === c.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              تسویه
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* دیالوگ: صدور قرارداد */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>صدور قرارداد اجاره</DialogTitle>
            <DialogDescription>
              قرارداد برای رزروهای «تأییدشده» یا «در حال اجاره» که هنوز قرارداد ندارند.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>انتخاب رزرو *</Label>
              <Select
                value={selectedReservationId || undefined}
                onValueChange={setSelectedReservationId}
              >
                <SelectTrigger className="w-full h-11" aria-label="انتخاب رزرو">
                  <SelectValue placeholder="رزروهای قابل صدور…" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleReservations.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-muted-foreground text-center">
                      رزرو قابل صدوری وجود ندارد
                    </div>
                  ) : (
                    eligibleReservations.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.code} — {r.customerName} · {r.equipment?.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {selectedReservationId && (() => {
              const r = eligibleReservations.find((x) => x.id === selectedReservationId);
              if (!r) return null;
              return (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs space-y-1 tnum">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">مدت</span>
                    <span>{toPersianDigits(r.days)} روز</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">مبلغ کل</span>
                    <span>{formatToman(r.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ودیعه</span>
                    <span>{formatToman(r.depositAmount)}</span>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-1.5">
              <Label htmlFor="ct-terms">شرایط خاص (اختیاری)</Label>
              <Input
                id="ct-terms"
                value={termsText}
                onChange={(e) => setTermsText(e.target.value)}
                placeholder="مثلاً: حمل با مسئولیت مشتری"
                className="h-11"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setCreateOpen(false)} disabled={submitting}>
              انصراف
            </Button>
            <Button onClick={handleCreate} disabled={submitting} className="gap-1.5 h-11">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              صدور قرارداد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* دیالوگ: امضا */}
      <Dialog
        open={!!signTarget}
        onOpenChange={(open) => {
          if (!open) {
            setSignTarget(null);
            setSignatureData(null);
            setSignedByName("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenLine className="h-4 w-4" />
              امضای قرارداد — {signTarget?.contractNumber ?? ""}
            </DialogTitle>
            <DialogDescription>
              امضای مشتری را با موس یا لمس در کادر زیر بکشید.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="signer-name">نام امضاکننده *</Label>
              <Input
                id="signer-name"
                value={signedByName}
                onChange={(e) => setSignedByName(e.target.value)}
                placeholder="نام و نام خانوادگی مشتری"
                className="h-11"
              />
            </div>
            <SignaturePad onChange={setSignatureData} />
          </div>

          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setSignTarget(null)} disabled={submitting}>
              انصراف
            </Button>
            <Button onClick={handleSign} disabled={submitting} className="gap-1.5 h-11">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PenLine className="h-4 w-4" />
              )}
              ثبت امضا
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* پیش‌نمایش / چاپ قرارداد */}
      {previewContract && (
        <div className="fixed inset-0 z-50 bg-black/60 overflow-y-auto p-4">
          <div className="mx-auto max-w-[820px] print:max-w-none">
            <div className="flex items-center justify-between gap-2 mb-4 print:hidden">
              <Button onClick={() => window.print()} className="gap-1.5 h-11 bg-teal-600 hover:bg-teal-700 text-white">
                <Printer className="h-4 w-4" />
                چاپ قرارداد
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 h-11 bg-white text-black border-neutral-300 hover:bg-neutral-100"
                onClick={() => setPreviewContract(null)}
              >
                <X className="h-4 w-4" />
                بستن
              </Button>
            </div>

            <div
              className="rental-print-area bg-white text-black rounded-xl shadow-xl p-8 print:shadow-none print:rounded-none print:p-0"
              style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
              dir="rtl"
            >
              <ContractPrintTemplate contract={previewContract} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============ قالب چاپی قرارداد ============ */
function ContractPrintTemplate({ contract }: { contract: RentalContract }) {
  const r = contract.reservation;
  const eq = r?.equipment;
  const lateFee = r?.lateFee ?? 0;
  const damageFee = r?.damageFee ?? 0;
  const finalTotal = (r?.totalAmount ?? 0);

  return (
    <div className="font-sans text-[13px] leading-relaxed text-black">
      {/* سربرگ */}
      <div className="flex items-start justify-between border-b-2 border-teal-700 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-teal-800">قرارداد اجاره تجهیزات</h1>
          <p className="text-xs text-neutral-500 mt-1">
            شماره قرارداد: <span className="font-bold tnum">{contract.contractNumber}</span> ·
            کد رزرو: <span className="tnum">{r?.code ?? "—"}</span>
          </p>
        </div>
        <div className="text-left text-xs text-neutral-600">
          <p className="tnum">تاریخ صدور: {jalaliShort(contract.createdAt)}</p>
          {contract.signedAt && (
            <p className="tnum">تاریخ امضا: {jalaliShort(contract.signedAt)}</p>
          )}
        </div>
      </div>

      {/* طرفین */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-neutral-300 rounded-lg p-3">
          <p className="text-[11px] font-bold text-teal-800 mb-1.5">موجر (شرکت اجاره‌دهنده)</p>
          <p className="text-xs text-neutral-700">شرکت اجاره تجهیزات</p>
          <p className="text-xs text-neutral-500 mt-1">امضا و مهر:</p>
          <div className="h-12" />
        </div>
        <div className="border border-neutral-300 rounded-lg p-3">
          <p className="text-[11px] font-bold text-teal-800 mb-1.5">مستأجر (مشتری)</p>
          <p className="text-xs text-neutral-700">{r?.customerName ?? "—"}</p>
          <p className="text-xs text-neutral-500 tnum mt-1" dir="ltr">
            {r?.customerPhone ? toPersianDigits(r.customerPhone) : "—"}
          </p>
        </div>
      </div>

      {/* مشخصات تجهیز */}
      <h2 className="text-sm font-bold text-teal-800 border-b border-neutral-300 pb-1 mb-3">
        موضوع قرارداد (مشخصات تجهیز)
      </h2>
      <table className="w-full text-xs mb-6 border-collapse">
        <tbody>
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500 w-[130px]">نام تجهیز</td>
            <td className="py-1.5 font-medium">{eq?.name ?? "—"}</td>
            <td className="py-1.5 text-neutral-500 w-[110px]">کد</td>
            <td className="py-1.5 tnum">{eq?.code ?? "—"}</td>
          </tr>
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500">دسته‌بندی</td>
            <td className="py-1.5">{eq?.category ?? "—"}</td>
            <td className="py-1.5 text-neutral-500">برند / مدل</td>
            <td className="py-1.5">
              {eq?.brand ?? "—"} {eq?.model ? `/ ${eq.model}` : ""}
            </td>
          </tr>
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500">شماره سریال</td>
            <td className="py-1.5 tnum">{eq?.serialNumber ?? "—"}</td>
            <td className="py-1.5 text-neutral-500">مدت اجاره</td>
            <td className="py-1.5 tnum">
              {toPersianDigits(r?.days ?? 0)} روز
            </td>
          </tr>
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500">از تاریخ</td>
            <td className="py-1.5 tnum">{jalaliShort(r?.startDate)}</td>
            <td className="py-1.5 text-neutral-500">تا تاریخ</td>
            <td className="py-1.5 tnum">{jalaliShort(r?.endDate)}</td>
          </tr>
        </tbody>
      </table>

      {/* مالی */}
      <h2 className="text-sm font-bold text-teal-800 border-b border-neutral-300 pb-1 mb-3">
        مبالغ قرارداد
      </h2>
      <table className="w-full text-xs mb-6 border-collapse">
        <tbody>
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500 w-[180px]">نرخ اجاره روزانه</td>
            <td className="py-1.5 tnum">{formatTomanFull(r?.dailyRate ?? 0)}</td>
          </tr>
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500">
              مبلغ اجاره ({toPersianDigits(r?.days ?? 0)} روز)
            </td>
            <td className="py-1.5 tnum">{formatTomanFull(r?.subtotal ?? 0)}</td>
          </tr>
          {(r?.discount ?? 0) > 0 && (
            <tr className="border-b border-neutral-200">
              <td className="py-1.5 text-neutral-500">تخفیف</td>
              <td className="py-1.5 tnum text-neutral-600">
                {formatTomanFull(r?.discount ?? 0)}−
              </td>
            </tr>
          )}
          {lateFee > 0 && (
            <tr className="border-b border-neutral-200">
              <td className="py-1.5 text-neutral-500">دیرکرد</td>
              <td className="py-1.5 tnum">{formatTomanFull(lateFee)}</td>
            </tr>
          )}
          {damageFee > 0 && (
            <tr className="border-b border-neutral-200">
              <td className="py-1.5 text-neutral-500">خسارت قطعی‌شده</td>
              <td className="py-1.5 tnum">{formatTomanFull(damageFee)}</td>
            </tr>
          )}
          <tr className="border-b border-neutral-200">
            <td className="py-1.5 text-neutral-500">ودیعه (قابل بازگشت)</td>
            <td className="py-1.5 tnum">{formatTomanFull(contract.depositAmount)}</td>
          </tr>
          <tr className="bg-teal-50">
            <td className="py-2 font-bold">مبلغ نهایی قابل پرداخت</td>
            <td className="py-2 font-bold tnum text-teal-800">{formatTomanFull(finalTotal)}</td>
          </tr>
        </tbody>
      </table>

      {/* شرایط */}
      <h2 className="text-sm font-bold text-teal-800 border-b border-neutral-300 pb-1 mb-3">
        شرایط و مفاد قرارداد
      </h2>
      <ol className="list-decimal pe-5 text-xs text-neutral-700 space-y-2 mb-6">
        <li>
          مستأجر متعهد می‌شود تجهیز فوق را صرفاً برای مصرف مورد توافق استفاده نماید و هرگونه
          انتقال به غیر، خلاف مفاد این قرارداد بوده و منجر به فسخ فوری آن می‌گردد.
        </li>
        <li>
          مدت اجاره از{" "}
          <span className="tnum font-medium">{jalaliShort(r?.startDate)}</span> تا{" "}
          <span className="tnum font-medium">{jalaliShort(r?.endDate)}</span> به مدت{" "}
          <span className="tnum font-medium">{toPersianDigits(r?.days ?? 0)}</span> روز می‌باشد.
          تمدید مدت نیازمند توافق کتبی طرفین است.
        </li>
        <li>
          اجاره‌بها به مبلغ{" "}
          <span className="tnum font-medium">{formatTomanFull(finalTotal)}</span> است که بابت
          دوره اجاره پرداخت می‌شود. ودیعه به مبلغ{" "}
          <span className="tnum font-medium">{formatTomanFull(contract.depositAmount)}</span> پس
          از بازگشت سالم تجهیز مسترد می‌گردد.
        </li>
        <li>
          مستأجر متعهد می‌شود در نگهداری تجهیز نهایت دقت را به‌عمل آورد؛ استفاده در شرایط
          جوی نامناسب، بارگذاری بیش از ظرفیت و دست‌کاری قطعات ممنوع است. لوازم همراه باید
          کامل و بدون نقص بازگردانده شود.
        </li>
        <li>
          مسئولیت هرگونه خسارت وارده به تجهیز در دوره اجاره (از لحظه تحویل تا بازگشت) بر عهده
          مستأجر است. هزینه تعمیر یا جایگزینی قطعات معیوب بر اساس نظر کارشناس فنی از مستأجر
          دریافت می‌شود.
        </li>
        <li>
          در صورت تأخیر در بازگشت تجهیز، به‌ازای هر روز تأخیر،{" "}
          <span className="font-medium">۱٫۵ برابر نرخ روزانه</span> به‌عنوان وجه دیرکرد از
          مستأجر دریافت می‌شود.
        </li>
        <li>
          تحویل و بازگشت تجهیز با ثبت سند تحویل و امضای طرفین انجام می‌شود و وضعیت ظاهری
          تجهیز در هر دو مرحله مستند می‌گردد.
        </li>
        {contract.terms && <li>شرایط خاص: {contract.terms}</li>}
        <li>
          این قرارداد در ۲ نسخه تنظیم و پس از امضای طرفین معتبر می‌باشد. حل اختلاف در مراجع
          قضایی تهران خواهد بود.
        </li>
      </ol>

      {/* امضاها */}
      <div className="grid grid-cols-2 gap-8 mt-8">
        <div className="text-center">
          <div className="h-24 border-b border-dashed border-neutral-400 mb-2 flex items-center justify-center">
            <span className="text-[10px] text-neutral-400">محل امضا و مهر موجر</span>
          </div>
          <p className="text-[11px] text-neutral-600 font-medium">موجر — شرکت اجاره‌دهنده</p>
        </div>
        <div className="text-center">
          <div className="h-24 border-b border-dashed border-neutral-400 mb-2 flex items-center justify-center">
            {contract.customerSignature ? (
              <img
                src={contract.customerSignature}
                alt="امضای مشتری"
                className="max-h-24 object-contain"
              />
            ) : (
              <span className="text-[10px] text-neutral-400">محل امضای مستأجر</span>
            )}
          </div>
          <p className="text-[11px] text-neutral-600 font-medium">
            مستأجر{contract.signedByName ? ` — ${contract.signedByName}` : ""}
          </p>
        </div>
      </div>

      <p className="text-[10px] text-neutral-400 text-center mt-6">
        این سند توسط سیستم مدیریت اجاره تجهیزات (رنتال) صادر شده است ·{" "}
        <span className="tnum">{contract.contractNumber}</span>
      </p>
    </div>
  );
}
