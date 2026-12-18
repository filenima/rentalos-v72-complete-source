#!/bin/bash
# Rental OS v50 — بستهٔ کامل سورس
# همان الگوی v48: کل پروژه بدون node_modules/.next/cache/باینری‌ها
cd /home/z/my-project
OUT="download/rentalos-v50-complete-source.zip"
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
  -x "*.zip"
echo "ZIP_DONE"
ls -la "$OUT"
unzip -l "$OUT" | tail -2
