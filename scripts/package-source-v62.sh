#!/bin/bash
# رنتال v62 — بستهٔ کامل سورس (برند رنتال + ۲۲۹ شهر + لودر بی‌متن + دانلودر جریانی)
cd /home/z/my-project
OUT="download/rentalos-v62-complete-source.zip"
rm -f "$OUT"
rm -f download/.source-sha256 .source-expired-marker download/.source-expired 2>/dev/null
zip -r -q "$OUT" . \
  -x "node_modules/*" \
  -x ".next/*" \
  -x ".turbo/*" \
  -x "*.log" \
  -x "download/*" \
  -x "upload/*" \
  -x "public/source/*" \
  -x "backups/*" \
  -x "public/uploads/*" \
  -x "private-uploads/*" \
  -x ".git/*" \
  -x "tool-results/*" \
  -x "agent-ctx/*" \
  -x "examples/*" \
  -x "offline-app/*" \
  -x "assets/*" \
  -x "skills/*" \
  -x ".DS_Store" \
  -x ".source-dev-key" \
  -x "*.zip" \
  -x "db/corrupt-backup-*" \
  -x "db/corrupt-backup-*/*" \
  -x "scripts/tmp/*" \
  -x ".tmp-work/*" \
  -x "tests/*" \
  -x "mini-services/*/node_modules/*" \
  -x "mini-services/*/bun.lock" \
  -x "scripts-tmp/*" \
  -x "*.pid" \
  -x ".source-sha256" \
  -x "*.webm" \
  -x "*.mp4" \
  -x "dist-*/**" \
  -x "scripts/_agent-task-*.md" \
  -x "scripts/_count-cities.ts" \
  -x "scripts/_list-cities.ts" \
  -x "scripts/_list-slugs.ts" \
  -x "mint.mjs" \
  -x "mint2.mjs" \
  -x "mint-sa.mjs.ts"
echo "ZIP_DONE"
ls -la "$OUT"

# نسخهٔ مستقیم (لینک ایستا) — پرکاربردترین مسیر دانلود؛ بدون API، بدون middleware
mkdir -p public/source
cp -f "$OUT" public/source/rental-v62-complete-source.zip

# نسخهٔ پوشهٔ upload — درخواست صریح مالک
cp -f "$OUT" upload/rental-v62-complete-source.zip

# SHA-256 برای صحت‌سنجی دستی
sha256sum "$OUT" | awk '{print $1}' > download/.source-sha256
echo "SHA256: $(cat download/.source-sha256)"
echo "COPIES:"
ls -la download/rentalos-v62-complete-source.zip upload/rental-v62-complete-source.zip public/source/rental-v62-complete-source.zip
unzip -l "$OUT" | tail -2
