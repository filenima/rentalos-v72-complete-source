#!/bin/bash
# Rental OS v59 — بستهٔ کامل سورس
# مثل v54 به‌علاوهٔ حذف پسوندی‌های اضافی v57 (نسخه‌های قدیمی zip داخل
# download/upload، backup خراب دیتابیس، اسکرین‌شات‌های موقت)
cd /home/z/my-project
OUT="download/rentalos-v59-complete-source.zip"
rm -f "$OUT"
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
  -x "scripts-tmp/*" \
  -x "*.pid" \
  -x "tool-results/*"
echo "ZIP_DONE"
ls -la "$OUT"
unzip -l "$OUT" | tail -2
