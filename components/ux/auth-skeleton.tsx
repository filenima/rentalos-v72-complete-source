"use client";

import { MinimalLoader } from "@/components/ux/minimal-loader";

/**
 * AuthSkeleton — حالت انتظار فرم ورود (v62 — بی‌متن)
 * ============================================================================
 * طبق خواستهٔ مالک: هیچ متنی داخل لودینگ نیست — فقط نشان + نوار پیشرفت.
 * لحظه‌ای بعد فرم ورود جای آن را می‌گیرد.
 */
export function AuthSkeleton() {
  return (
    <MinimalLoader
      variant="card"
      size="md"
      ariaLabel="در حال بارگذاری فرم ورود"
    />
  );
}

export default AuthSkeleton;
