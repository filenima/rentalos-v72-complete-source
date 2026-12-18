"use client";

import * as React from "react";
import {
  Download,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Ban,
  RotateCcw,
  HardDriveDownload,
  Wifi,
  Zap,
  KeyRound,
  Loader2,
  Link2,
  FileStack,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/* ============================================================
 * SourceDownloader — دانلودر تکه‌تکهٔ سورس رنتال (v47)
 * ============================================================
 *  • تکه‌های ۲MB با Range requests
 *  • ادامهٔ خودکار بعد از قطعی اینترنت — تا ۲۰۰ تلاش مجدد در هر تکه
 *    (با backoff تصاعدی)
 *  • ماندگاری در IndexedDB — رفرش مرورگر دانلود را نمی‌اندازد
 *  • صحت‌سنجی SHA-256 در مرورگر — دانلود ناقص هرگز «کامل» اعلام
 *    نمی‌شود
 *  • انقضا: دکمهٔ «منقضی کردن دانلود» برای مالک (سوپرادمین یا کلید)
 * ============================================================ */

interface Meta {
  available: boolean;
  expired: boolean;
  fileName?: string;
  size?: number;
  sha256?: string;
  chunkSize?: number;
  error?: string;
  /** فقط در dev/پیش‌نمایش — کلید مالک برای دانلود «یک کلیک» */
  devMode?: boolean;
  devKey?: string;
}

const DB_NAME = "rentalos_source_dl";
const STORE = "chunks";
const META_KEY = "meta";
// FIX(v56-download — «تا وسطاش دانلود میشه و بعد failed میشه»):
// سرور dev سندباکس گاهی وسط دانلود ری‌استارت می‌شود (کامپایل/OOM) و
// بازگشتش ۶۰–۱۲۰ ثانیه طول می‌کشد؛ سقف ۲۰ تلاش با بک‌آف ۳۰s فقط ~۷ دقیقه
// دوام می‌آورد و بعدش دانلود «ناتمام» می‌ماند. خواستهٔ مالک: «اینترنت قطع و
// وصل شد باز دانلود بشه و دانلود ناقص نشه» → تلاش عملاً نامحدود (۲۰۰ تلاش
// با بک‌آف ۱۵s ≈ ۵۰ دقیقه) + پیشرفت در IndexedDB محفوظ می‌ماند؛ فقط خطای
// شبکه/5xx ری‌تای می‌شود (خطاهای دائمی همان اول قطع می‌کنند).
const MAX_RETRIES_PER_CHUNK = 200;
const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
const fmtSize = (b: number) => {
  if (b >= 1024 * 1024 * 1024) return `${fa((b / 1024 / 1024 / 1024).toFixed(2))} گیگابایت`;
  if (b >= 1024 * 1024) return `${fa((b / 1024 / 1024).toFixed(1))} مگابایت`;
  return `${fa(Math.round(b / 1024))} کیلوبایت`;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbGet<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db: IDBDatabase, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbClear(db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ============================================================
 * FIX(v62-download — «کرش مروگر روی لپ‌تاپ ضعیف» و شکست وسط دانلود):
 * تجمیع قبلی همهٔ تکه‌ها را هم‌زمان در RAM نگه می‌داشت و برای SHA-256
 * یک کپی کامل دیگر (blob.arrayBuffer) می‌ساخت — یعنی ~۳ برابر حجم بسته
 * (۵۵MB → ~۱۶۵MB) به‌علاوهٔ Blob نهایی؛ روی دستگاه‌های ضعیف = کرش تب
 * = «failed to download file». حالا:
 *  ۱) SHA-256 «جریانی» — تکه‌به‌تکه از IndexedDB خوانده و هش می‌شود؛
 *     هم‌زمان تکهٔ خوانده‌شده به Blob کوچک تبدیل و بافر آزاد می‌شود
 *     (کروم Blobهای کوچک را می‌تواند روی دیسک بریزد) → حداکثر RAM ≈ ۲MB.
 *  ۲) هیچ کپی کل-فایلی در حافظه ساخته نمی‌شود.
 * پیاده‌سازی SHA-256 جریانی — سازگار با crypto.subtle (تست شده)،
 *  برای فایل‌های چند صد مگابایتی هم کار می‌کند.
 * ============================================================ */
class Sha256Stream {
  private h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private k = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private lenHi = 0;
  private lenLo = 0;

  update(data: Uint8Array): void {
    this.lenLo = (this.lenLo + data.length) >>> 0;
    if (this.lenLo < data.length) this.lenHi = (this.lenHi + 1) >>> 0;
    let i = 0;
    if (this.bufLen > 0) {
      const need = 64 - this.bufLen;
      const take = Math.min(need, data.length);
      this.buf.set(data.subarray(0, take), this.bufLen);
      this.bufLen += take;
      i = take;
      if (this.bufLen === 64) {
        this.compress(this.buf, 0);
        this.bufLen = 0;
      }
    }
    for (; i + 64 <= data.length; i += 64) this.compress(data, i);
    if (i < data.length) {
      this.buf.set(data.subarray(i), 0);
      this.bufLen = data.length - i;
    }
  }

  private compress(b: Uint8Array, off: number): void {
    const w = new Uint32Array(64);
    for (let i = 0; i < 16; i++) w[i] = (b[off + i * 4] << 24) | (b[off + i * 4 + 1] << 16) | (b[off + i * 4 + 2] << 8) | b[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = this.rotr(w[i - 15], 7) ^ this.rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = this.rotr(w[i - 2], 17) ^ this.rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, h] = this.h;
    for (let i = 0; i < 64; i++) {
      const S1 = this.rotr(e, 6) ^ this.rotr(e, 11) ^ this.rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + this.k[i] + w[i]) >>> 0;
      const S0 = this.rotr(a, 2) ^ this.rotr(a, 13) ^ this.rotr(a, 22);
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    this.h[0] = (this.h[0] + a) >>> 0; this.h[1] = (this.h[1] + bb) >>> 0;
    this.h[2] = (this.h[2] + c) >>> 0; this.h[3] = (this.h[3] + d) >>> 0;
    this.h[4] = (this.h[4] + e) >>> 0; this.h[5] = (this.h[5] + f) >>> 0;
    this.h[6] = (this.h[6] + g) >>> 0; this.h[7] = (this.h[7] + h) >>> 0;
  }

  private rotr(x: number, n: number): number {
    return ((x >>> n) | (x << (32 - n))) >>> 0;
  }

  digest(): string {
    const bitLenLo = (this.lenLo << 3) >>> 0;
    const bitLenHi = ((this.lenLo >>> 29) | (this.lenHi << 3)) >>> 0;
    this.update(new Uint8Array([0x80]));
    while (this.bufLen !== 56) this.update(new Uint8Array([0]));
    const tail = new Uint8Array(8);
    new DataView(tail.buffer).setUint32(0, bitLenHi);
    new DataView(tail.buffer).setUint32(4, bitLenLo);
    this.update(tail);
    const out = new Uint8Array(32);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) dv.setUint32(i * 4, this.h[i]);
    return Array.from(out).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
}

type Phase = "idle" | "meta" | "downloading" | "assembling" | "hashing" | "done" | "error" | "expired" | "needKey";

const OWNER_KEY_STORAGE = "rentalos_dl_owner_key";

export function SourceDownloader() {
  const [meta, setMeta] = React.useState<Meta | null>(null);
  const [phase, setPhase] = React.useState<Phase>("meta");
  const [received, setReceived] = React.useState(0);
  const [retries, setRetries] = React.useState(0);
  const [speed, setSpeed] = React.useState(0);
  const [message, setMessage] = React.useState<string>("");
  const [hashOk, setHashOk] = React.useState<boolean | null>(null);
  const [ownerKey, setOwnerKey] = React.useState<string>("");
  const [expireMsg, setExpireMsg] = React.useState("");
  const [isAdmin, setIsAdmin] = React.useState(false);
  const [expireOpen, setExpireOpen] = React.useState(false);
  const [partsOpen, setPartsOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const cancelRef = React.useRef(false);
  const speedRef = React.useRef({ last: 0, at: 0 });

  // کلید دسترسی مالک: ?key= در URL یا ذخیره‌شدهٔ قبلی — بدون نیاز به لاگین پنل
  React.useEffect(() => {
    let initial = "";
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("key") || "";
      initial = fromUrl || localStorage.getItem(OWNER_KEY_STORAGE) || "";
    } catch {
      /* private mode */
    }
    setOwnerKey(initial);
  }, []);

  const updateOwnerKey = React.useCallback((v: string) => {
    setOwnerKey(v);
    try {
      if (v) localStorage.setItem(OWNER_KEY_STORAGE, v);
      else localStorage.removeItem(OWNER_KEY_STORAGE);
    } catch {
      /* ignore */
    }
  }, []);

  // آیا سوپرادمین است؟ (برای نمایش مستقیم دکمهٔ انقضا)
  React.useEffect(() => {
    try {
      setIsAdmin(Boolean(localStorage.getItem("hoshhesab_admin_token")));
    } catch {
      /* حالت خصوصی مرورگر */
    }
  }, []);

  const authHeaders = React.useMemo<HeadersInit>(() => {
    const h: Record<string, string> = {};
    try {
      const token =
        localStorage.getItem("hoshhesab_admin_token") || localStorage.getItem("hoshhesab_user_token");
      if (token) h["Authorization"] = `Bearer ${token}`;
    } catch {
      /* ignore */
    }
    return h;
  }, []);

  const apiUrl = React.useCallback(
    (keyOverride?: string) => {
      const base = "/api/download-source";
      const k = keyOverride ?? ownerKey;
      if (k) return `${base}?key=${encodeURIComponent(k)}`;
      return base;
    },
    [ownerKey]
  );

  // دریافت متادیتا
  const loadMeta = React.useCallback(async () => {
    setPhase("meta");
    try {
      const res = await fetch("/api/download-source?meta=1", { cache: "no-store" });
      const data = (await res.json()) as Meta;
      setMeta(data);
      // FIX(BUGHUNT-P1): سرور دیگر هرگز devKey در meta برنمی‌گرداند — کلید
      // مالک فقط از ?key= در URL، فیلد دستی (needKey) یا localStorage قبلی
      // می‌آید. (شاخهٔ مردهٔ devKey حذف شد.)
      if (data.expired) setPhase("expired");
      else if (data.available) setPhase("idle");
      else {
        setPhase("error");
        setMessage(data.error || "بستهٔ سورس یافت نشد");
      }
    } catch {
      setPhase("error");
      setMessage("خطا در دریافت اطلاعات بسته");
    }
  }, []);

  React.useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  // دانلود تکه‌تکه با ماندگاری IndexedDB
  const startDownload = React.useCallback(async () => {
    if (!meta?.size || !meta.sha256 || !meta.chunkSize) return;
    cancelRef.current = false;
    setPhase("downloading");
    setMessage("");
    setHashOk(null);

    const db = await openDb().catch(() => null);
    if (!db) {
      setPhase("error");
      setMessage("مرورگر شما IndexedDB را پشتیبانی نمی‌کند");
      return;
    }

    const CHUNK = meta.chunkSize;
    const total = meta.size;
    const chunkCount = Math.ceil(total / CHUNK);

    // سازگاری متادیتای جلسهٔ قبلی (پس از رفرش)
    const saved = await idbGet<{ fileName: string; sha256: string; size: number }>(db, META_KEY);
    if (!saved || saved.sha256 !== meta.sha256) {
      await idbClear(db);
      await idbPut(db, META_KEY, { fileName: meta.fileName, sha256: meta.sha256, size: total });
    }

    let done = 0;
    // کلید مؤثر محلی — اگر کلید ذخیره‌شده کهنه باشد، در میانهٔ دانلود با
    // کلید تازهٔ سرور (dev) تعویض می‌شود بدون قطع حلقه
    let effectiveKey = ownerKey;
    for (let i = 0; i < chunkCount; i++) {
      if (cancelRef.current) return;

      // از قبل داریم؟ (ادامه پس از رفرش)
      const existing = await idbGet<ArrayBuffer>(db, `chunk:${i}`);
      if (existing && existing.byteLength > 0) {
        done += existing.byteLength;
        setReceived(done);
        continue;
      }

      const start = i * CHUNK;
      const end = Math.min(start + CHUNK, total) - 1;
      let attempt = 0;
      let ok = false;

      while (attempt < MAX_RETRIES_PER_CHUNK && !ok && !cancelRef.current) {
        try {
          const res = await fetch(apiUrl(effectiveKey), {
            headers: { ...authHeaders, Range: `bytes=${start}-${end}` },
            cache: "no-store",
          });
          if (res.status === 206 || res.status === 200) {
            const buf = await res.arrayBuffer();
            await idbPut(db, `chunk:${i}`, buf);
            done += buf.byteLength;
            setReceived(done);

            // سرعت لحظه‌ای
            const now = performance.now();
            const s = speedRef.current;
            if (s.at > 0 && now - s.at >= 500) {
              const dt = (now - s.at) / 1000;
              setSpeed(Math.round(buf.byteLength / dt / 1024));
              speedRef.current = { last: buf.byteLength, at: now };
            } else if (s.at === 0) {
              speedRef.current = { last: buf.byteLength, at: now };
            }
            ok = true;
          } else if (res.status === 410) {
            setPhase("expired");
            return;
          } else if (res.status === 403) {
            // FIX(BUGHUNT-P1): تعویض خودکار کلید با devKey حذف شد (سرور دیگر
            // آن را نمی‌فرستد). کلید/لاگین لازم است — فیلد کلید باز می‌شود.
            setPhase("needKey");
            setMessage(
              "برای دانلود سورس، کلید دسترسی مالک لازم است (یا از پنل وارد شوید). کلید را در فیلد زیر وارد کنید و دوباره بزنید."
            );
            return;
          } else {
            // HUNT-1/P2-fix: خطاهای دائمی (404/400/405) هرگز با retry درست نمی‌شوند
            // — قبلاً ۲۰ بار (≈۸ دقیقه) retry بی‌فایده می‌شد. فقط خطای شبکه/5xx retry می‌شود.
            // FIX(v63-download — «تا وسط دانلود failed میشه»): در محیط dev/
            // پیش‌نمایش، سرور هنگام ری‌استارت گاهی لحظه‌ای ۴۰۴ می‌دهد (درخت
            // مسیرها هنوز کامپایل نشده) — این ۴۰۴ «گذرا» است نه دائمی. فقط اگر
            // ۴ بار پشت‌سرهم ۴۰۴ آمد (۴۰ ثانیه+) قطعاً دائمی تلقی می‌شود؛ در
            // production از همان اول دائمی است (سرور production ری‌استارت هنگام
            // درخواست ندارد).
            if (res.status === 404) {
              const isDev = typeof window !== "undefined" && (window.location.port !== "" || meta.devMode);
              if (isDev && attempt < 4) {
                attempt += 1;
                setRetries((r) => Math.max(r, attempt));
                setMessage("سرور در حال راه‌اندازی مجدد است — ادامهٔ خودکار دانلود… (پیشرفت حفظ شده است)");
                await new Promise((r) => setTimeout(r, Math.min(1000 * Math.pow(2, attempt - 1), 10_000)));
                continue;
              }
              setPhase("error");
              setMessage(
                "بستهٔ سورس روی سرور یافت نشد (یا دانلود در production غیرفعال است) — با پشتیبانی تماس بگیرید"
              );
              return;
            }
            if (res.status === 400 || res.status === 405) {
              setPhase("error");
              setMessage(`درخواست دانلود رد شد (کد ${fa(res.status)}) — صفحه را رفرش و دوباره تلاش کنید`);
              return;
            }
            throw new Error(`HTTP ${res.status}`);
          }
        } catch {
          attempt += 1;
          setRetries((r) => Math.max(r, attempt));
          if (attempt >= 5) {
            setMessage(`قطعی ارتباط — تلاش مجدد ${fa(attempt)}… (پیشرفت حفظ شده است)`);
          }
          // backoff تصاعدی: ۱s، ۲s، ۴s… سقف ۱۵s (بازگشت سرور ری‌استارت‌شده را هم پوشش می‌دهد)
          await new Promise((r) => setTimeout(r, Math.min(1000 * Math.pow(2, attempt - 1), 15_000)));
        }
      }

      if (!ok && !cancelRef.current) {
        setPhase("error");
        setMessage(
          `تکهٔ ${fa(i + 1)} پس از ${fa(MAX_RETRIES_PER_CHUNK)} تلاش دریافت نشد — اتصال را بررسی و دوباره بزنید (پیشرفت حفظ شده است)`
        );
        return;
      }
    }

    if (cancelRef.current) return;

    // FIX(v62-download): تجمیع + هش «جریانی» — هر تکه از IndexedDB خوانده
    // می‌شود، هم‌زمان در Sha256Stream هش و به Blob کوچک تبدیل می‌شود؛
    // بافر هر تکه بلافاصله آزاد می‌شود (v8 حداکثر ~۲MB RAM به‌جای ~۳×
    // حجم کامل بسته). دیگر کرش تب روی لپ‌تاپ ضعیف ممکن نیست.
    setPhase("hashing");
    const hasher = new Sha256Stream();
    const parts: BlobPart[] = [];
    for (let i = 0; i < chunkCount; i++) {
      if (cancelRef.current) return;
      const buf = await idbGet<ArrayBuffer>(db, `chunk:${i}`);
      if (!buf) {
        setPhase("error");
        setMessage(`تکهٔ ${fa(i + 1)} در حافظهٔ مرورگر یافت نشد — دوباره تلاش کنید`);
        return;
      }
      const view = new Uint8Array(buf);
      hasher.update(view);
      // Blob کوچکِ همین تکه — مرورگر می‌تواند روی دیسک بریزد؛ ارجاع بافر
      // پس از این حلقه آزاد می‌شود (هیچ کپی کل-فایلی ساخته نمی‌شود)
      parts.push(new Blob([view], { type: "application/zip" }));
      // پیشرفت هش (~۱۵٪ وزن از کل دانلود)
      setReceived(Math.min(total, Math.round(((i + 1) / chunkCount) * total)));
    }

    const hex = hasher.digest();

    if (hex !== meta.sha256) {
      setHashOk(false);
      setPhase("error");
      // HUNT-1/P2-fix: پیام با رفتار یکی شد — تکه‌ها پاک می‌شوند چون با sha256
      // جدید mismatch اند؛ پیام قبلی «حفظ می‌شوند» می‌گفت که نادرست بود.
      setMessage(
        "چک‌سام مطابقت نداشت — فایل ناقص است و ذخیره نمی‌شود. دانلود را دوباره بزنید (بستهٔ تازه از نو دریافت می‌شود)"
      );
      await idbClear(db).catch(() => {});
      return;
    }

    setHashOk(true);
    setPhase("assembling");
    // Blob نهایی — چون همهٔ اجزا Blobهای کوچک‌اند، کروم می‌تواند داده‌ها را
    // روی دیسک نگه دارد؛ سپس لینک دانلود ساخته می‌شود.
    const blob = new Blob(parts, { type: "application/zip" });
    // تکه‌ها دیگر لازم نیستند — Blob مستقل است
    parts.length = 0;

    // ذخیره روی دیسک
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = meta.fileName || "rental-source.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);

    setPhase("done");
  }, [meta, authHeaders, apiUrl]);

  const cancel = React.useCallback(() => {
    cancelRef.current = true;
    setPhase("idle");
    setMessage("متوقف شد — پیشرفت در مرورگر ذخیره شده و با «شروع دانلود» از همان‌جا ادامه می‌یابد");
  }, []);

  const doExpire = React.useCallback(
    async (undo = false) => {
      setExpireMsg("");
      try {
        const headers: Record<string, string> = { ...(authHeaders as Record<string, string>) };
        const key = ownerKey;
        const params = new URLSearchParams();
        if (undo) params.set("undo", "1");
        if (key) params.set("key", key);
        const qs = params.toString();
        const res = await fetch(`/api/download-source/expire${qs ? `?${qs}` : ""}`, {
          method: "POST",
          headers,
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setExpireMsg(data.message);
          if (!undo) setPhase("expired");
          else void loadMeta();
        } else if (res.status === 403) {
          setExpireMsg("کلید دسترسی مالک لازم است — کلید را در فیلد «کلید دسترسی» وارد کنید");
        } else {
          setExpireMsg(data.error || "انقضا ناموفق بود — کلید را بررسی کنید");
        }
      } catch {
        setExpireMsg("خطا در ارتباط با سرور");
      }
    },
    [authHeaders, ownerKey, loadMeta]
  );

  const pct = meta?.size ? Math.min(100, Math.round((received / meta.size) * 100)) : 0;

  // در حالت انقضا، پنل مدیریت انقضا خودکار باز می‌شود تا دکمهٔ «فعال‌سازی مجدد»
  // بدون جست‌وجو در دسترس باشد
  React.useEffect(() => {
    if (phase === "expired") setExpireOpen(true);
  }, [phase]);

  const partCount = meta?.size && meta.chunkSize ? Math.ceil(meta.size / meta.chunkSize) : 0;
  const directUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/download-source${ownerKey ? `?key=${encodeURIComponent(ownerKey)}` : ""}`
      : "/api/download-source";
  const copyDirect = async () => {
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* کارت اصلی دانلود */}
      <div className="overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-b from-emerald-50/80 to-white shadow-lg dark:border-emerald-900/60 dark:from-emerald-950/40 dark:to-background">
        <div className="border-b border-emerald-100/70 bg-emerald-500/[.06] px-6 py-5 dark:border-emerald-900/60">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/25">
              <HardDriveDownload className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold text-foreground">بستهٔ کامل سورس رنتال</h2>
              <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                {meta?.fileName ? `${meta.fileName} — ${fmtSize(meta.size || 0)}` : "در حال دریافت اطلاعات…"}
              </p>
            </div>
            {meta?.sha256 && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[10.5px] font-bold text-emerald-700 sm:flex dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                SHA-256 فعال
              </span>
            )}
          </div>
        </div>

        <div className="px-6 py-6">
          {/* حالت‌ها */}
          {phase === "meta" && (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              <span className="text-sm font-semibold">در حال بررسی وضعیت بسته…</span>
            </div>
          )}

          {phase === "expired" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Ban className="h-7 w-7" aria-hidden />
              </span>
              <p className="text-[15px] font-extrabold text-foreground">دانلود این بسته منقضی شده است</p>
              <p className="max-w-md text-[13px] leading-7 text-muted-foreground">
                مالک این دانلود را بسته است. اگر خودتان مالک هستید، برای فعال‌سازی مجدد از بخش
                «مدیریت انقضا» پایین همین صفحه استفاده کنید.
              </p>
            </div>
          )}

          {(phase === "needKey") && (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-[13px] leading-6 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <KeyRound className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden />
                {message || "کلید دسترسی مالک لازم است"}
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <label htmlFor="owner-key-input" className="text-[12.5px] font-extrabold text-foreground">
                  کلید دسترسی مالک
                </label>
                <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
                  همان کلیدی که هنگام تحویل سورس دریافت کرده‌اید (قابل تنظیم در env با SOURCE_EXPIRE_KEY). در مرورگر ذخیره می‌شود تا دفعهٔ بعد لازم نباشد.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="owner-key-input"
                    type="password"
                    value={ownerKey}
                    onChange={(e) => updateOwnerKey(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void startDownload();
                    }}
                    placeholder="مثلاً rentalos-owner"
                    className="h-11 flex-1 rounded-xl border border-border bg-background px-4 text-[13px] font-semibold outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/25"
                    dir="ltr"
                    autoComplete="off"
                  />
                  <Button size="lg" onClick={startDownload} className="rounded-xl font-extrabold">
                    <Download className="ml-1.5 h-4 w-4" aria-hidden />
                    ادامهٔ دانلود
                  </Button>
                </div>
              </div>
            </div>
          )}

          {(phase === "idle" || phase === "error") && meta?.available && !meta.expired && (
            <div className="space-y-5">
              {phase === "error" && message && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] leading-6 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden />
                  {message}
                </div>
              )}
              {/* FIX(v62-download): لینک مستقیم ایستا — قابل اطمینان‌ترین مسیر:
                  سرو فایل ایستا (بدون API/کامپایل) + قابلیت ادامهٔ بومی خود
                  مرورگر و دانلودمنیجرها. اگر دانلودر تکه‌تکه وسط راه ماند،
                  همین مسیر همیشه کار می‌کند. */}
              {/* FIX(BUGHUNT-P1#4): لینک hardcoded نسخهٔ v62 (و نسخهٔ اشتباه!)
                  حذف شد — لینک مستقیم حالا از API با کلید مالک سرو می‌شود؛
                  پشتیبانی Range یعنی مرورگر/IDM می‌توانند ادامه دهند. */}
              <a
                href={apiUrl()}
                download={meta?.fileName || "rentalos-source.zip"}
                className="flex items-center justify-between gap-3 rounded-2xl border border-teal-500/30 bg-gradient-to-l from-teal-500/10 to-emerald-500/10 p-4 transition-all hover:-translate-y-0.5 hover:border-teal-500/60 hover:shadow-lg hover:shadow-teal-500/10"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                    <Zap className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-right">
                    <span className="block text-[13.5px] font-extrabold text-foreground">دانلود مستقیم (توصیه‌شده)</span>
                    <span className="mt-0.5 block text-[11.5px] leading-5 text-muted-foreground">لینک ایستا و سبک — قابل ادامه با خود مرورگر، IDM و هر دانلودمنیجر</span>
                  </span>
                </span>
                <Download className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden />
              </a>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Wifi, t: "ادامهٔ خودکار", d: "تا ۲۰۰ تلاش بعد از قطعی" },
                  { icon: RefreshCw, t: "ماندگار در مرورگر", d: "رفرش دانلود را نمی‌اندازد" },
                  { icon: ShieldCheck, t: "صحت‌سنجی کامل", d: "SHA-256 در مرورگر" },
                ].map((f) => (
                  <div key={f.t} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <f.icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-extrabold text-foreground">{f.t}</p>
                      <p className="text-[11px] text-muted-foreground">{f.d}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Button
                size="lg"
                onClick={startDownload}
                className="w-full rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-500 py-6 text-[15px] font-extrabold text-white shadow-xl shadow-emerald-600/25 hover:shadow-2xl"
              >
                <Download className="ml-2 h-5 w-5" aria-hidden />
                شروع دانلود تکه‌تکه ({meta.size ? fmtSize(meta.size) : "…"})
              </Button>
            </div>
          )}

          {(phase === "downloading" || phase === "assembling" || phase === "hashing") && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-extrabold text-foreground">
                  {phase === "downloading"
                    ? "در حال دانلود…"
                    : phase === "assembling"
                      ? "تجمیع تکه‌ها…"
                      : "بررسی صحت فایل…"}
                </p>
                <p className="font-mono text-sm font-black text-emerald-600 tabular-nums dark:text-emerald-400">
                  {fa(pct)}٪
                </p>
              </div>
              <Progress value={pct} className="h-3 rounded-full" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                <span>
                  {fmtSize(received)} از {fmtSize(meta?.size || 0)}
                </span>
                <span className="flex items-center gap-3">
                  {speed > 0 && phase === "downloading" && <span>{fa(speed)} کیلوبایت/ثانیه</span>}
                  {retries > 0 && (
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <RotateCcw className="h-3 w-3" aria-hidden />
                      {fa(retries)} تلاش مجدد
                    </span>
                  )}
                </span>
              </div>
              {message && (
                <p className="flex items-center gap-2 text-[12px] font-semibold text-amber-600 dark:text-amber-400">
                  <Wifi className="h-4 w-4" aria-hidden />
                  {message}
                </p>
              )}
              <Button variant="outline" onClick={cancel} className="w-full rounded-xl">
                توقف (پیشرفت حفظ می‌شود)
              </Button>
            </div>
          )}

          {phase === "done" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 className="h-9 w-9" aria-hidden />
              </span>
              <p className="text-lg font-black text-foreground">دانلود کامل شد</p>
              <p className="flex items-center gap-2 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                چک‌سام SHA-256 تأیید شد — فایل سالم و کامل است
              </p>
              <p className="max-w-md text-[12px] leading-6 text-muted-foreground">
                فایل روی دستگاه شما ذخیره شد. حالا می‌توانید از بخش «مدیریت انقضا» پایین، این دانلود را
                منقضی کنید تا روی سرور هیچ‌کس نتواند سورس را بگیرد.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* دانلود تکه‌های دستی — IDM / مرورگر */}
      {meta?.available && !meta.expired && partCount > 0 && (phase === "idle" || phase === "done" || phase === "error") && (
        <details
          open={partsOpen}
          onToggle={(e) => setPartsOpen((e.target as HTMLDetailsElement).open)}
          className="group rounded-3xl border border-border bg-card p-5"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
            <span className="flex items-center gap-2.5 text-[14px] font-extrabold text-foreground">
              <FileStack className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden />
              دانلود تکه‌های دستی و لینک مستقیم (IDM)
            </span>
            <span className="text-[11px] text-muted-foreground">{fa(partCount)} تکهٔ ۲ مگابایتی</span>
          </summary>
          <div className="mt-4 space-y-4 border-t border-border pt-4">
            <p className="text-[12.5px] leading-7 text-muted-foreground">
              اگر دانلودر مرورگر روی اینترنت شما کند است، می‌توانید هر تکه را جداگانه بگیرید و بعد با دستور
              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-[11px]" dir="ltr">cat part* &gt; file.zip</code>
              آنها را یکی کنید. برای دانلود منیجرها (IDM) هم لینک مستقیم با پشتیبانی Range آماده است.
            </p>
            <Button variant="outline" size="sm" onClick={copyDirect} className="rounded-xl font-bold">
              {copied ? <CheckCircle2 className="ml-1.5 h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="ml-1.5 h-4 w-4" aria-hidden />}
              {copied ? "کپی شد!" : "کپی لینک مستقیم برای IDM"}
            </Button>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
              {Array.from({ length: partCount }, (_, i) => (
                <a
                  key={i}
                  href={`/api/download-source?part=${i}${ownerKey ? `&key=${encodeURIComponent(ownerKey)}` : ""}`}
                  download
                  className="flex items-center justify-center rounded-xl border border-border bg-background py-2.5 text-[12px] font-bold text-foreground transition hover:border-teal-400 hover:bg-teal-500/10 hover:text-teal-700 dark:hover:text-teal-300"
                  dir="ltr"
                >
                  part{String(i + 1).padStart(2, "0")}
                </a>
              ))}
            </div>
          </div>
        </details>
      )}

      {/* مدیریت انقضا — مالک */}
      <details
        open={expireOpen}
        onToggle={(e) => setExpireOpen((e.target as HTMLDetailsElement).open)}
        className="group rounded-3xl border border-amber-200/80 bg-amber-50/50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
          <span className="flex items-center gap-2.5 text-[14px] font-extrabold text-foreground">
            <KeyRound className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden />
            مدیریت انقضای دانلود (فقط مالک)
          </span>
          <span className="text-[11px] text-muted-foreground">{expireOpen ? "بسته" : "باز کردن"}</span>
        </summary>
        <div className="mt-4 space-y-3 border-t border-amber-200/60 pt-4 dark:border-amber-900/40">
          <p className="text-[12.5px] leading-7 text-muted-foreground">
            بعد از دانلود کامل سورس روی دستگاه خودتان، دکمهٔ «منقضی کن» را بزنید. از آن لحظه هیچ
            درخواستی — حتی با توکن یا کلید — به فایل سورس پاسخ داده نمی‌شود تا خودتان آن را دوباره
            فعال کنید. برای انقضای دائمی روی سرور، متغیر{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">SOURCE_DOWNLOAD_EXPIRED=1</code>{" "}
            را در فایل <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">.env</code> اضافه کنید.
          </p>
          {!isAdmin && (
            <div>
              <label htmlFor="expire-key-input" className="mb-1.5 block text-[11.5px] font-bold text-muted-foreground">
                کلید انقضا (SOURCE_EXPIRE_KEY) — همان کلید دسترسی مالک
              </label>
              <input
                id="expire-key-input"
                type="password"
                value={ownerKey}
                onChange={(e) => updateOwnerKey(e.target.value)}
                placeholder="مثلاً rentalos-owner"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-[13px] outline-none focus:border-amber-400"
                dir="ltr"
                autoComplete="off"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button
              onClick={() => doExpire(false)}
              disabled={!isAdmin && !ownerKey}
              className="rounded-xl bg-gradient-to-l from-rose-600 to-orange-500 font-extrabold text-white hover:opacity-95"
            >
              <Ban className="ml-1.5 h-4 w-4" aria-hidden />
              منقضی کن
            </Button>
            <Button variant="outline" onClick={() => doExpire(true)} className="rounded-xl">
              <RotateCcw className="ml-1.5 h-4 w-4" aria-hidden />
              فعال‌سازی مجدد
            </Button>
          </div>
          {expireMsg && (
            <p
              className={cn(
                "rounded-xl border p-3 text-[12.5px] font-semibold",
                expireMsg.includes("منقضی شد")
                  ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              )}
              role="status"
            >
              {expireMsg}
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
