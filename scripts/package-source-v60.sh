#!/bin/bash
# اجاره‌بان v60 — بستهٔ کامل سورس (رنگ‌ها/تم‌ها/لودر/ورود/ویترین + برند جدید)
cd /home/z/my-project
OUT="download/rentalos-v60-complete-source.zip"
rm -f "$OUT"
rm -f download/.source-sha256 .source-expired-marker download/.source-expired 2>/dev/null
zip -r -q "$OUT" . \
  -x "node_modules/*" \
  -x ".next/*" \
  -x ".turbo/*" \
  -x "*.log" \
  -x "download/*" \
  -x "upload/*" \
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
  -x "dist-*/**"
echo "ZIP_DONE"
ls -la "$OUT"
unzip -l "$OUT" | tail -2
