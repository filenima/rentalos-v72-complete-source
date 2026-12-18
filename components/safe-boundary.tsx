"use client";

import * as React from "react";

interface ErrorBoundaryProps {
 children: React.ReactNode;
 fallback?: React.ReactNode;
 /**
 * وقتی این مقدار تغییر کند، حالت خطای مرز پاک می‌شود تا children دوباره
 * رندر شوند. برای پیاده‌سازی «تلاش مجدد» در fallback استفاده می‌شود.
 */
 resetKey?: unknown;
}

interface ErrorBoundaryState {
 hasError: boolean;
 error?: Error;
}

/** خطاهای chunk قدیمی (پس از ری‌استارت سرور dev) — فقط با reload سالم می‌شوند */
const CHUNK_ERR_RE =
  /ChunkLoadError|Failed to load chunk|Loading chunk|Loading CSS chunk|dynamically imported module|Importing a module script failed/i;

export class SafeBoundary extends React.Component<
 ErrorBoundaryProps,
 ErrorBoundaryState
> {
 private chunkReloadTried = false;

 constructor(props: ErrorBoundaryProps) {
 super(props);
 this.state = { hasError: false };
 }

 static getDerivedStateFromError(error: Error): ErrorBoundaryState {
 return { hasError: true, error };
 }

 componentDidCatch(error: Error) {
 console.warn("SafeBoundary caught:", error.message);
 // FIX(v5-stability): خطای chunk کهنه بعد از ری‌استارت سرور dev، با
 // remount حل نمی‌شود — مرجع chunk در حافظهٔ مرورگر مرده است. یک‌بار
 // (و فقط با گارد session تا حداکثر ۲ بار) صفحه reload می‌شود؛ این
 // یکی از ریشه‌های «اپ بالا نمی‌آید / خطای تلاش مجدد» بود.
 if (CHUNK_ERR_RE.test(error?.message || "") && !this.chunkReloadTried) {
 try {
 const KEY = "hoshhesab_safe_reload";
 const n = parseInt(sessionStorage.getItem(KEY) || "0", 10) || 0;
 if (n < 2) {
 sessionStorage.setItem(KEY, String(n + 1));
 this.chunkReloadTried = true;
 window.location.reload();
 }
 } catch {
 /* private mode — به fallback عادی برمی‌گردیم */
 }
 }
 }

 componentDidUpdate(prevProps: ErrorBoundaryProps) {
 // ریست حالت خطا هنگام تغییر resetKey (دکمه‌ی «تلاش مجدد»)
 if (
 this.state.hasError &&
 prevProps.resetKey!== this.props.resetKey
 ) {
 this.setState({ hasError: false, error: undefined });
 }
 }

 render() {
 if (this.state.hasError) {
 return this.props.fallback?? null;
 }
 return this.props.children;
 }
}
