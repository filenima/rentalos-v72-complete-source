#!/bin/bash
# ============================================================
# package-rentalos.sh — ساخت zip کامل سورس Rental OS برای تحویل
# ============================================================
# استفاده: bash scripts/package-rentalos.sh [نسخه]   (پیش‌فرض: v1)
# خروجی: download/rentalos-<نسخه>-complete-source.zip
#
# شامل: کل سورس (app/components/lib/hooks/prisma/db/mini-services/
#   scripts/public) + دیتابیس با همهٔ مقالات (۳۸۶ میراث + ۸ پیلار اجاره)
#   + پیکربندی‌ها + گزارش‌ها
# بدون: node_modules ریشه، کش‌های build، .git، لاگ‌ها، zipهای قبلی
# node_modules سرویس‌های کوچک حفظ می‌شود (الگوی zip قبلی).
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
VERSION="${1:-v1}"
OUT="download/rentalos-${VERSION}-complete-source.zip"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

echo "[package] staging source (${VERSION})..."
rsync -a \
  --exclude '/node_modules' \
  --exclude '/.next' \
  --exclude '/.turbo' \
  --exclude '/.git' \
  --exclude '/dist' \
  --exclude '/tool-results' \
  --exclude '/download' \
  --exclude '/upload' \
  --exclude '/skills' \
  --exclude '/examples' \
  --exclude '/tests' \
  --exclude '/.env.local' \
  --exclude '*.log' \
  --exclude 'check-*-tmp.cjs' \
  --exclude '.DS_Store' \
  --exclude '*.zip' \
  --exclude '/public/downloads' \
  --exclude '*.apk' \
  --exclude '.gradle' \
  --exclude 'app/build' \
  --exclude '/.tmp-*' \
  --exclude '/.tmpq' \
  --exclude '/.agent-test' \
  --exclude '/.rag-research' \
  --exclude '/.blog-tmp' \
  --exclude '/agent-ctx' \
  --exclude 'tsconfig.tsbuildinfo' \
  --exclude '/backups' \
  ./ "$STAGE/rentalos/"

# .env قابل حمل: مسیر مطلق سندباکس → مسیر نسبی
if [ -f "$STAGE/rentalos/.env" ]; then
  sed -i 's|^DATABASE_URL=.*|DATABASE_URL="file:../db/custom.db"|' "$STAGE/rentalos/.env"
fi

echo "[package] writing zip..."
mkdir -p download
rm -f "$OUT"
(cd "$STAGE" && zip -qr - rentalos) > "$OUT"

SIZE=$(du -h "$OUT" | cut -f1)
FILES=$(unzip -l "$OUT" | tail -1 | awk '{print $2}')
echo "[package] ✓ $OUT  ($SIZE, $FILES files)"
echo "[package] برای اجرا بعد از unzip: bun install && bun run db:push (در صورت نیاز) && bun run dev"
