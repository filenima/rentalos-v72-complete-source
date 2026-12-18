"use client";

/**
 * use-offline-sync — وضعیت آنلاین + صف همگام‌سازی آفلاین
 * ============================================================================
 * API (مصرف‌شده در OfflineBanner و app-providers):
 *   const { isOnline, serverOffline, pendingCount, syncing, lastSyncResult, syncNow } =
 *     useOfflineSync(token);
 *
 * - isOnline      — navigator.onLine + شنیدن online/offline
 * - serverOffline — مرورگر آنلاین است اما سرور جواب نمی‌دهد (پینگ /api/health
 *                   هر ۳۰ ثانیه؛ ۱۲۰ ثانیه در حالت بی‌تحرکِ بیش از ۵ دقیقه؛
 *                   سرویس‌ورکر در آفلاین ۵۰۳ صریح می‌دهد)
 * - pendingCount  — تعداد درخواست‌های در صف آفلاین (IndexedDB از طریق idb)
 *                   + بلافاصله روی رویدادهای hoosh:mutation-queued / hoosh:sync-flush
 * - syncNow()     — ارسال مجدد صف + بازگشت نتیجهٔ { ok, sent, failed }
 *                   (با گارد singleton — چند mount همزمان فقط یک تخلیه انجام می‌دهند)
 * - lastSyncResult — آخرین نتیجهٔ همگام‌سازی
 *
 * پروتکل SW (sw.js v3):
 *   - پیام FORCE_SYNC از سرویس‌ورکر (sync tag hoosh-bg-sync) → همین‌جا تخلیه می‌شود
 *   - پس از تخلیه، SYNC_FLUSH_RESULT به SW برمی‌گردد → SW پیام BG_SYNC_DONE را
 *     broadcast می‌کند → sw-register توست «همگام‌سازی آفلاین انجام شد» می‌دهد
 *
 * صف: درخواست‌های fetch ناموفقِ در حالت آفلاین (متدهای تغییردهنده) در
 * IndexedDB ذخیره می‌شوند و با بازگشت آنلاین دوباره ارسال می‌شوند.
 * installOfflineFetch در app-providers فعال می‌شود.
 */

import * as React from "react";
import { openDB, type IDBPDatabase } from "idb";

const DB_NAME = "hoosh-offline";
const STORE = "outbox";
const DB_VERSION = 1;
// SPEED(3-b): ۲۰ → ۳۰ ثانیه — هم‌راستا با قاعدهٔ «پولینگ ≥ ۳۰ ثانیه»؛ بنر
// «سرور پایین است» حداکثر ۱۰ ثانیه دیرتر ظاهر می‌شود (برای کاربر نامحسوس،
// چون قطعی کامل را خود رویداد offline مرورگر فوراً اعلام می‌کند).
// PERF(3-FIX/fix7): وقتی تب قابل‌مشاهده اما «بی‌تحرک» است (۵ دقیقه بدون
// pointer/keyboard)، فاصلهٔ هر دو پولینگ به ۱۲۰ ثانیه کش می‌آید؛ اولین
// pointerdown/keydown فوراً به حالت فعال برمی‌گرداند (فاصلهٔ در انتظار هم
// همان لحظه به ۳۰s بازتنظیم می‌شود). تشخیص آفلاین همچنان بی‌نقص است
// (رویدادهای online/offline مرورگر + پینگ فوری روی بازگشت به تب).
const HEALTH_INTERVAL_ACTIVE_MS = 30 * 1000;
const HEALTH_INTERVAL_IDLE_MS = 120 * 1000;
const COUNT_INTERVAL_ACTIVE_MS = 30 * 1000;
const COUNT_INTERVAL_IDLE_MS = 120 * 1000;
const USER_IDLE_AFTER_MS = 5 * 60 * 1000;

export interface OutboxItem {
  id?: number;
  url: string;
  method: string;
  body: string | null;
  contentType: string | null;
  createdAt: number;
  attempts: number;
}

export interface SyncResult {
  ok: boolean;
  sent: number;
  failed: number;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        }
      },
    }).catch(() => null as unknown as IDBPDatabase);
  }
  return dbPromise;
}

export async function enqueueRequest(item: Omit<OutboxItem, "id" | "createdAt" | "attempts">) {
  try {
    const db = await getDB();
    if (!db) return;
    await db.add(STORE, { ...item, createdAt: Date.now(), attempts: 0 });
  } catch {
    /* ignore */
  }
}

async function countPending(): Promise<number> {
  try {
    const db = await getDB();
    if (!db) return 0;
    return await db.count(STORE);
  } catch {
    return 0;
  }
}

/** توکن احراز هویت فعلی از localStorage — در هر دو نقش (کاربر/ادمین) */
function readLocalToken(): string | null {
  try {
    return (
      localStorage.getItem("hoshhesab_user_token") ||
      localStorage.getItem("hoshhesab_admin_token") ||
      null
    );
  } catch {
    return null;
  }
}

/* ─── تخلیهٔ صف: singleton سراسری — چند mount همزمان فقط یک تخلیه می‌کنند ─── */
let flushInFlight: Promise<SyncResult> | null = null;

async function flushQueueOnce(token: string | null): Promise<SyncResult> {
  if (flushInFlight) return flushInFlight;

  flushInFlight = (async () => {
    const result: SyncResult = { ok: true, sent: 0, failed: 0 };
    // توکن را «در لحظهٔ تخلیه» بخوان — mount سراسری (صفحات عمومی) هم
    // بازپخش احراز‌شده انجام دهد و ۴۰۱/حذف اشتباهی از صف رخ ندهد
    const effectiveToken = token || readLocalToken();
    try {
      const db = await getDB();
      if (!db) return result;
      const items = (await db.getAll(STORE)) as OutboxItem[];
      for (const item of items) {
        try {
          const res = await fetch(item.url, {
            method: item.method,
            headers: {
              ...(item.contentType ? { "Content-Type": item.contentType } : {}),
              ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {}),
            },
            body: item.body,
          });
          if (res.ok || (res.status >= 400 && res.status < 500)) {
            // موفق یا خطای غیرقابل‌تلاش‌مجدد → حذف از صف
            if (item.id !== undefined) await db.delete(STORE, item.id);
            result.sent++;
          } else {
            result.failed++;
          }
        } catch {
          result.failed++;
          result.ok = false;
        }
      }
      return result;
    } catch {
      return result;
    }
  })();

  try {
    return await flushInFlight;
  } finally {
    flushInFlight = null;
  }
}

/* ─── SPEED(3-b): مانیتور اشتراکی سلامت سرور + شمارش صف (singleton) ───
 * قبلاً هر mount از useOfflineSync یک interval و یک fetch مستقل داشت:
 * در /app هم GlobalOfflineSync (سطح layout) و هم OfflineBanner (داخل اپ)
 * مونت می‌شدند → «دو» پینگ /api/health هر ۲۰ ثانیه + دو شمارش IndexedDB.
 * حالا یک مانیتور ماژول-سطح بین همهٔ mountها مشترک است (رفع کامل duplicate
 * polling). تازه‌سازی هم روی visibilitychange (بازگشت به تب) و online انجام
 * می‌شود و وقتی تب مخفی است هیچ درخواستی زده نمی‌شود (توصیهٔ پرفورمنس:
 * pause هنگام hidden — قبلاً فقط mountِ gate آن را می‌بست، نه خود hook را).
 * PERF(3-FIX/fix7): زمان‌بندی به‌جای setInterval ثابت، زنجیرهٔ setTimeout
 * تطبیقی است — ۳۰s در فعالیت، ۱۲۰s پس از ۵ دقیقه بی‌تحرکی (pointer/keyboard).
 */

/* ─── PERF(3-FIX/fix7): ردیابی فعالیت کاربر (ماژول-سطح، سبک) ───
 * دو listener capture که فقط یک timestamp می‌نویسند. بازگشت از بی‌تحرکی،
 * تیکِ در انتظار (که با فاصلهٔ ۱۲۰s زمان‌بندی شده) را به فاصلهٔ فعال (۳۰s)
 * بازتنظیم می‌کند — «reset to 30s on any activity». */
let lastUserActivityAt = Date.now();
let activityListenersBound = false;

function markUserActivity() {
  const now = Date.now();
  const wasIdle = now - lastUserActivityAt >= USER_IDLE_AFTER_MS;
  lastUserActivityAt = now;
  if (!wasIdle) return;
  // تیک طولانیِ در انتظار → باززمان‌بندی با فاصلهٔ فعال (۳۰s)
  if (healthTimer) {
    clearTimeout(healthTimer);
    scheduleHealthTick();
  }
  if (countTimer) {
    clearTimeout(countTimer);
    scheduleCountTick();
  }
}

function ensureActivityTracking() {
  if (activityListenersBound || typeof window === "undefined") return;
  activityListenersBound = true;
  window.addEventListener("pointerdown", markUserActivity, true);
  window.addEventListener("keydown", markUserActivity, true);
}

function userIsIdle(): boolean {
  return Date.now() - lastUserActivityAt >= USER_IDLE_AFTER_MS;
}

type HealthListener = (serverDown: boolean) => void;
type CountListener = (count: number) => void;

const healthListeners = new Set<HealthListener>();
const countListeners = new Set<CountListener>();
let healthTimer: ReturnType<typeof setTimeout> | null = null;
let countTimer: ReturnType<typeof setTimeout> | null = null;
let healthInFlight = false;

function notifyHealth(down: boolean) {
  for (const l of healthListeners) l(down);
}

async function pingHealth() {
  // تب مخفی → هیچ درخشاست؛ وضعیت قبلی حفظ می‌شود (بازگشت به تب = پینگ فوری)
  if (typeof document !== "undefined" && document.hidden) return;
  if (!navigator.onLine) {
    // همان semantics قبلی: مرورگر آفلاین → بنر «سرور پایین» نمایش داده نمی‌شود
    notifyHealth(false);
    return;
  }
  if (healthInFlight) return; // جلوگیری از هم‌پوشانی درخواست‌ها
  healthInFlight = true;
  let down = false;
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    down = !res.ok;
  } catch {
    down = true;
  } finally {
    healthInFlight = false;
  }
  notifyHealth(down);
}

function ensureHealthMonitor() {
  if (healthTimer) return;
  ensureActivityTracking();
  void pingHealth();
  scheduleHealthTick();
  healthVisibleHandler = () => {
    if (document.visibilityState === "visible") void pingHealth();
  };
  healthOnlineHandler = () => void pingHealth();
  document.addEventListener("visibilitychange", healthVisibleHandler);
  window.addEventListener("online", healthOnlineHandler);
}

/** زنجیرهٔ تطبیقی: فعال → ۳۰s / بی‌تحرک (۵ دقیقه بدون pointer/keyboard) → ۱۲۰s */
function scheduleHealthTick() {
  const delay = userIsIdle() ? HEALTH_INTERVAL_IDLE_MS : HEALTH_INTERVAL_ACTIVE_MS;
  healthTimer = setTimeout(() => {
    void pingHealth();
    if (healthListeners.size > 0) scheduleHealthTick();
  }, delay);
}

let healthVisibleHandler: (() => void) | null = null;
let healthOnlineHandler: (() => void) | null = null;
let countOnlineHandler: (() => void) | null = null;

/** وقتی آخرین مصرف‌کننده unmount شد، مانیتور هم خاموش می‌شود (بدون پول بی‌مصرف) */
function maybeStopHealthMonitor() {
  if (healthListeners.size > 0 || !healthTimer) return;
  clearTimeout(healthTimer);
  healthTimer = null;
  if (healthVisibleHandler) {
    document.removeEventListener("visibilitychange", healthVisibleHandler);
    healthVisibleHandler = null;
  }
  if (healthOnlineHandler) {
    window.removeEventListener("online", healthOnlineHandler);
    healthOnlineHandler = null;
  }
}

async function refreshPendingCount() {
  const n = await countPending();
  for (const l of countListeners) l(n);
}

function ensureCountMonitor() {
  if (countTimer) return;
  ensureActivityTracking();
  void refreshPendingCount();
  scheduleCountTick();
  countOnlineHandler = () => void refreshPendingCount();
  window.addEventListener("online", countOnlineHandler);
}

/** زنجیرهٔ تطبیقی: فعال → ۳۰s / بی‌تحرک (۵ دقیقه بدون pointer/keyboard) → ۱۲۰s */
function scheduleCountTick() {
  const delay = userIsIdle() ? COUNT_INTERVAL_IDLE_MS : COUNT_INTERVAL_ACTIVE_MS;
  countTimer = setTimeout(() => {
    if (typeof document !== "undefined" && !document.hidden) {
      void refreshPendingCount();
    }
    if (countListeners.size > 0) scheduleCountTick();
  }, delay);
}

function maybeStopCountMonitor() {
  if (countListeners.size > 0 || !countTimer) return;
  clearTimeout(countTimer);
  countTimer = null;
  if (countOnlineHandler) {
    window.removeEventListener("online", countOnlineHandler);
    countOnlineHandler = null;
  }
}

export function useOfflineSync(token: string | null) {
  const [isOnline, setIsOnline] = React.useState(true);
  const [serverOffline, setServerOffline] = React.useState(false);
  const [pendingCount, setPendingCount] = React.useState(0);
  const [syncing, setSyncing] = React.useState(false);
  const [lastSyncResult, setLastSyncResult] = React.useState<SyncResult | null>(null);
  const tokenRef = React.useRef(token);
  tokenRef.current = token;

  // وضعیت آنلاین مرورگر
  React.useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  // پینگ دوره‌ای سلامت سرور — SPEED(3-b): singleton سراسری (بین همهٔ mountها
  // فقط یک interval و یک fetch) + توقف کامل در تب مخفی + پینگ فوری روی
  // بازگشت به تب / آنلاین‌شدن. PERF(3-FIX/fix7): فاصلهٔ تطبیقی — ۳۰s فعال،
  // ۱۲۰s پس از ۵ دقیقه بی‌تحرکی. سرویس‌ورکر در آفلاین ۵۰۳ با serverDown:true
  // می‌دهد → حالت server-down واقعی.
  React.useEffect(() => {
    let cancelled = false;
    const onHealth: HealthListener = (down) => {
      if (!cancelled) setServerOffline(down);
    };
    healthListeners.add(onHealth);
    ensureHealthMonitor();
    return () => {
      cancelled = true;
      healthListeners.delete(onHealth);
      maybeStopHealthMonitor();
    };
  }, []);

  // شمارش صف — SPEED(3-b): singleton (۳۰ ثانیه یک‌بار برای همه) + آنلاین‌شدن
  // + رویدادهای صف (hoosh:mutation-queued → جدید صف شد؛ hoosh:sync-flush →
  // تخلیه تمام شد)
  React.useEffect(() => {
    let cancelled = false;
    const onCount: CountListener = (n) => {
      if (!cancelled) setPendingCount(n);
    };
    countListeners.add(onCount);
    ensureCountMonitor();
    const onQueued = () => void refreshPendingCount();
    window.addEventListener("hoosh:mutation-queued", onQueued);
    window.addEventListener("hoosh:sync-flush", onQueued);
    return () => {
      cancelled = true;
      countListeners.delete(onCount);
      maybeStopCountMonitor();
      window.removeEventListener("hoosh:mutation-queued", onQueued);
      window.removeEventListener("hoosh:sync-flush", onQueued);
    };
  }, []);

  const syncNow = React.useCallback(async (): Promise<SyncResult> => {
    setSyncing(true);
    try {
      const result = await flushQueueOnce(tokenRef.current);
      setLastSyncResult(result);
      setPendingCount(await countPending());
      // v35 — اطلاع‌رسانی به UIها: صف تخلیه شد، داده را تازه کنید
      if (typeof window !== "undefined" && result.sent > 0) {
        try {
          window.dispatchEvent(new CustomEvent("hoosh:sync-flush", { detail: result }));
          // کش API سرویس‌ورکر را هم باطل کن تا دادهٔ تازه بیاید
          if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage("hoosh-clear-api-cache");
          }
        } catch {}
      }
      // پروتکل SW v3 — نتیجهٔ تخلیه را به سرویس‌ورکر بده تا BG_SYNC_DONE را
      // broadcast کند (توست «همگام‌سازی آفلاین انجام شد» در sw-register)
      if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
        try {
          navigator.serviceWorker.controller.postMessage({
            type: "SYNC_FLUSH_RESULT",
            sent: result.sent,
            failed: result.failed,
          });
        } catch {}
      }
      return result;
    } finally {
      setSyncing(false);
    }
  }, []);

  // همگام‌سازی خودکار هنگام بازگشت آنلاین
  const wasOnline = React.useRef(isOnline);
  React.useEffect(() => {
    if (wasOnline.current === false && isOnline) {
      void syncNow();
    }
    wasOnline.current = isOnline;
  }, [isOnline, syncNow]);

  // پیام FORCE_SYNC از سرویس‌ورکر (Background Sync tag «hoosh-bg-sync») →
  // این mount صف را تخلیه می‌کند (singleton مانع تخلیهٔ تکراری می‌شود)
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === "FORCE_SYNC") {
        void syncNow();
      }
    };
    navigator.serviceWorker.addEventListener("message", onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", onSwMessage);
    };
  }, [syncNow]);

  return { isOnline, serverOffline, pendingCount, syncing, lastSyncResult, syncNow };
}

export default useOfflineSync;
