"use client";

import * as React from "react";
import { Upload, X, Loader2, Copy, Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { convertHeicIfNeeded, isHeicFile } from "@/lib/heic-convert";

interface ImageUploadProps {
 value?: string;
 onChange: (url: string) => void;
 className?: string;
 label?: string;
 maxSizeMB?: number;
}

export function ImageUpload({ value, onChange, className, label = "آپلود تصویر", maxSizeMB = 10 }: ImageUploadProps) {
 const { toast } = useToast();
 const inputRef = React.useRef<HTMLInputElement>(null);
 const [loading, setLoading] = React.useState(false);
 const [progress, setProgress] = React.useState(0);
 const [error, setError] = React.useState<string | null>(null);
 const [dragOver, setDragOver] = React.useState(false);
 const [copied, setCopied] = React.useState(false);
 // FIX(v54-bug): پیش‌نمایش خراب — اگر لینک ذخیره‌شده ۴۰۴ زد (فایل پاک‌شده/لینک
 // نامعتبر) قبلاً آیکون «تصویر شکسته» مرورگر دیده می‌شد؛ حالا به‌جای آن
 // همان ناحیهٔ دراپ‌زون + پیام خطا نمایش داده می‌شود تا کاربر دوباره آپلود کند.
 const [previewBroken, setPreviewBroken] = React.useState(false);

 React.useEffect(() => {
  setPreviewBroken(false);
 }, [value]);

 const upload = async (originalFile: File) => {
 if (!originalFile) return;
 setLoading(true); setError(null); setProgress(0);
 try {
 // FIX(v62 — عکس آیفون): HEIC/HEIF قبل از بررسی type به JPEG تبدیل می‌شود
 // (کروم/اندروید type عکس‌های آیفون را خالی می‌فرستاد → رد می‌شد)
 const file = await convertHeicIfNeeded(originalFile);
 const isImage =
 file.type.startsWith("image/") || isHeicFile(originalFile) || file.type === "";
 if (!isImage) { setError("فقط فایل تصویری مجاز است"); setLoading(false); return; }
 if (file.size > maxSizeMB * 1024 * 1024) { setError(`حجم فایل نباید بیش از ${maxSizeMB} مگابایت باشد`); setLoading(false); return; }

 // FIX(v36-offline): آپلود فایل صف آفلاین نمی‌شود (فایل باینری قابل بازپخش
 // نیست) — پیام شفاف «نیاز به اتصال» به‌جای خطای مبهم
 if (typeof navigator !== "undefined" && !navigator.onLine) {
 setError("آپلود تصویر نیاز به اتصال اینترنت دارد — در حالت آفلاین ذخیره نمی‌شود");
 toast({
 title: "نیاز به اتصال اینترنت",
 description: "آپلود تصویر فقط با اتصال برقرار امکان‌پذیر است؛ بقیهٔ عملیات‌ها آفلاین هم ذخیره می‌شوند.",
 variant: "destructive",
 });
 return;
 }

 const formData = new FormData();
 formData.append("file", file);

 // FIX(v36-offline): XHR → fetch — تا اینترسپتور آفلاین (window.fetch)
 // دیدنش کند و آپلود هم از همان مسیر امن درخواست‌ها برود.
 // (fetch پیشرفت آپلود بومی ندارد؛ نوار پیشرفت با تخمین سبک حرکت می‌کند)
 const progressTimer = setInterval(() => {
 setProgress((p) => (p < 90 ? p + 5 : p));
 }, 120);

 try {
 const token =
 typeof window !== "undefined"
 ? localStorage.getItem("hoshhesab_user_token") || localStorage.getItem("hoshhesab_admin_token")
 : null;
 const res = await fetch("/api/files/upload", {
 method: "POST",
 headers: token ? { Authorization: `Bearer ${token}` } : undefined,
 body: formData,
 });
 const data = await res.json().catch(() => null);
 // FIX(BH-7/F2): پاسخ سرور {success, data:{url}} است — قبلاً data.url چک می‌شد و
 // آپلودِ موفق به‌عنوان «خطا» نمایش داده می‌شد.
 const url = data?.data?.url ?? data?.url;
 if (res.ok && data?.success && url) {
 setProgress(100);
 onChange(url);
 toast({
 title: "آپلود شد",
 description: data?.data?.convertedTo === "avif" ? "تصویر به AVIF بهینه شد (سبک‌تر و سریع‌تر)" : "تصویر با موفقیت آپلود شد",
 });
 } else {
 setError(data?.error || "خطا در آپلود");
 }
 } catch {
 setError("خطا در ارتباط با سرور — اتصال اینترنت را بررسی کنید");
 } finally {
 clearInterval(progressTimer);
 setLoading(false);
 }
 } catch {
 // خطای تبدیل HEIC یا هر خطای غیرمنتظرهٔ پیش از آپلود
 setError("پردازش تصویر ناموفق بود — فرمت دیگری (JPG/PNG) را امتحان کنید");
 setLoading(false);
 }
 };

 const handleDrop = (e: React.DragEvent) => {
 e.preventDefault(); setDragOver(false);
 const file = e.dataTransfer.files[0];
 if (file) upload(file);
 };

 const copyUrl = () => {
 if (value) { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000); }
 };

 return (
 <div className={cn("space-y-2", className)}>
 <label className="text-sm font-medium">{label}</label>
 {value && !previewBroken ? (
 <div className="relative group">
 <img
 src={value}
 alt="preview"
 className="w-full max-w-xs rounded-lg border border-border object-cover"
 style={{ maxHeight: 200 }}
 onError={() => {
 // FIX(v54-bug): fallback تصویر خراب برای پیش‌نمایش (کارت محصول fallback داشت؛ اینجا نداشت)
 setPreviewBroken(true);
 setError("این تصویر قابل بارگذاری نیست (فایل حذف شده یا لینک نامعتبر) — دوباره آپلود کنید");
 }}
 />
 <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
 <button onClick={copyUrl} className="rounded-md bg-background/80 p-1.5 hover:bg-background" title="کپی URL">
 {copied? <Check className="h-4 w-4 text-green-500" />: <Copy className="h-4 w-4" />}
 </button>
 <button onClick={() => onChange("")} className="rounded-md bg-background/80 p-1.5 hover:bg-background" title="حذف">
 <X className="h-4 w-4 text-red-500" />
 </button>
 </div>
 </div>
 ): (
 <div
 onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
 onDragLeave={() => setDragOver(false)}
 onDrop={handleDrop}
 onClick={() => inputRef.current?.click()}
 className={cn(
 "flex flex-col items-center justify-center gap-2 p-6 rounded-lg border-2 border-dashed cursor-pointer transition-colors",
 dragOver? "border-primary bg-primary/5": "border-border hover:border-primary/50"
 )}
 >
 {loading? (
 <>
 <Loader2 className="h-8 w-8 animate-spin text-primary" />
 <p className="text-sm text-muted-foreground">در حال آپلود... {progress}%</p>
 <div className="w-full max-w-xs h-2 bg-muted rounded-full overflow-hidden">
 <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
 </div>
 </>
 ): (
 <>
 <Upload className="h-8 w-8 text-muted-foreground" />
 <p className="text-sm text-muted-foreground">برای آپلود، فایل را اینجا بکشید یا کلیک کنید</p>
 <p className="text-xs text-muted-foreground">PNG, JPG, WebP, GIF — حداکثر {maxSizeMB}MB — تبدیل خودکار AVIF</p>
 </>
 )}
 </div>
 )}
 {error && (
 <div className="flex items-center gap-2 text-sm text-red-500">
 <AlertCircle className="h-4 w-4" /> {error}
 </div>
 )}
 <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
 </div>
 );
}
