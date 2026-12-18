#!/bin/bash
# رنتال v64 — بستهٔ کامل سورس
# تفاوت با v63: دیتابیس (db/custom.db با تمام محتوا) بازگردانده شد —
# علت کوچک‌شدن v63 نسبت به v62 (۲۶MB→۱۹MB) حذف ناخواستهٔ دیتابیس بود؛
# کاربر گزارش داد؛ این نسخه دیتابیس را هم مثل v62 شامل می‌شود.
# همچنین: سوپروایزر خود-درمانگر (تشخیص health=404 + پاک‌سازی .next)،
# آستانهٔ بازیافت حافظهٔ ۱۹۰۰MB، و warm /app با retry.
cd /home/z/my-project
OUT="download/rentalos-v64-complete-source.zip"
rm -f "$OUT"
rm -f download/.source-sha256 download/.source-expired 2>/dev/null

# چک‌پوینت تمیز از دیتابیس (بدون -shm/-wal نیمه‌نوشته — کپی امن SQLite)
# v64-fix: قبلاً zip مستقیماً custom.db + wal را می‌گرفت؛ اگر سرور وسط
# تراکنش می‌بود، فایل ناقص در zip می‌نشست. حالا با sqlite3 .backup یک
# اسنپ‌شات سازگار ساخته و همان داخل zip می‌رود.
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 db/custom.db ".backup db/custom-checkpoint.db" && echo "DB checkpoint created"
  DB_INCLUDE="db/custom-checkpoint.db"
else
  sqlite3_bin="./node_modules/.bin/sqlite3"
  if [ -x "$sqlite3_bin" ]; then
    "$sqlite3_bin" db/custom.db ".backup db/custom-checkpoint.db" && echo "DB checkpoint created (local)"
    DB_INCLUDE="db/custom-checkpoint.db"
  else
    # بدون sqlite3 — کپی مستقیم با wal (بهتر از هیچ؛ ریسک کم چون سرور کم‌نویس است)
    cp -f db/custom.db db/custom-checkpoint.db 2>/dev/null && echo "DB raw copy (no sqlite3 cli)"
    DB_INCLUDE="db/custom-checkpoint.db"
  fi
fi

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
  -x "db/custom.db" \
  -x "db/custom.db-shm" \
  -x "db/custom.db-wal" \
  -x "db/custom-checkpoint.db" \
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
# دیتابیس با نام استاندارد (custom.db) داخل zip — از چک‌پوینت سازگار
zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
cd /home/z/my-project
# تغییر نام داخل آرشیو: db/custom-checkpoint.db → db/custom.db
# (zip -j مسطح می‌گذارد؛ برای نام درست از python استفاده می‌کنیم)
python3 - << 'PYEOF'
import zipfile, shutil, os
src = "download/rentalos-v64-complete-source.zip"
tmp = "download/rentalos-v64-tmp.zip"
with zipfile.ZipFile(src, 'r') as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "custom-checkpoint.db":
            item.filename = "db/custom.db"
        zout.writestr(item, data)
os.replace(tmp, src)
print("DB included as db/custom.db inside zip")
PYEOF
rm -f db/custom-checkpoint.db
echo "ZIP_DONE"
ls -la "$OUT"

# نسخهٔ مستقیم (لینک ایستا) — مسیر پرکاربرد دانلود
mkdir -p public/source
cp -f "$OUT" public/source/rental-v64-complete-source.zip

# نسخهٔ پوشهٔ upload — درخواست صریح مالک
cp -f "$OUT" upload/rental-v64-complete-source.zip

# SHA-256 برای صحت‌سنجی دستی
sha256sum "$OUT" | awk '{print $1}' > download/.source-sha256
echo "SHA256: $(cat download/.source-sha256)"
echo "COPIES:"
ls -la download/rentalos-v64-complete-source.zip upload/rental-v64-complete-source.zip public/source/rental-v64-complete-source.zip
unzip -l "$OUT" | tail -2
unzip -l "$OUT" | grep "db/custom.db" || echo "WARNING: db missing!"
