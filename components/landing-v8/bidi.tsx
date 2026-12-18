import type { ReactNode } from "react";

/**
 * bidi (v8) — ایزوله‌سازی توکن‌های لاتین داخل جملهٔ فارسی
 * ===========================================================================
 * «رنتال»، «QR»، «UPS 30kVA» و… داخل متن راست‌به‌چپ، گاهی ترتیب خواندن
 * را به‌هم می‌ریزند (مخصوصاً کنار علائم فارسی). این تابع هر ران لاتین را
 * در <bdi dir="ltr"> می‌پیچد تا مرورگر جهتش را جدا نگه دارد.
 * سرور-ساید و سبک است (regex + split)؛ برای JSON-LD از متن خام استفاده شود.
 */

const LATIN_RUN = /([A-Za-z](?:[A-Za-z0-9+./&-]|\s(?=[A-Za-z0-9+./&-]))*)/;

export function bidi(text: string): ReactNode {
  return text
    .split(LATIN_RUN)
    .map((part, i) =>
      /^[A-Za-z]/.test(part) ? (
        <bdi key={i} dir="ltr">
          {part}
        </bdi>
      ) : (
        part
      )
    );
}
