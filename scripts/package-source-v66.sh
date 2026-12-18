#!/bin/bash
# رنتال v66 — بستهٔ کامل سورس
# تفاوت با v64: همهٔ فیکس‌های فاز جاری —
#  • پاپ‌آپ تکمیل هویت: رفع تداخل با ویزارد (هم‌زمانی + focus-trap) +
#    رفع P0 پارس پاسخ /api/auth/me (data نه user — علت «سیو نشد»)
#  • درون‌ریزی: SKU/دسته‌بندی اختیاری، پشتیبانی عکس آیفون (HEIC→JPEG)،
#    خلوت‌سازی مرحلهٔ ۱ ویزارد (تنظیمات پیشرفتهٔ جمع‌شونده)
#  • ویترین: تجهیزات اجاره‌ای با نرخ روزانه/ودیعه + رزرو + گارد تداخل
#  • پرفورمنس: حذف warm سنگین سوپروایزر (چرخهٔ OOM)، ساسپنس لندینگ،
#    mount-on-open دیالوگ‌های سنگین، کش health
#  • سئو: FAQ شهرها با قیمت زنده + ۳ واریانت، OG اختصاصی هر شهر (۶ پالت)،
#    ۴۸ صفحهٔ واژه‌نامه، llms-full×10، RSS×50، رفع ادعای «۴۰ شهر»
#  • باگ‌ها: ۱۹ رفع شناخته‌شده (XFF، BigInt سبد، Esc، Ctrl+S و…)
#  • امنیت: حذف کپی عمومی public/source (بایپس auth)، حذف devKey از meta
cd /home/z/my-project
OUT="download/rentalos-v66-complete-source.zip"
rm -f "$OUT"
rm -f download/.source-sha256 download/.source-expired 2>/dev/null

# چک‌پوینت تمیز از دیتابیس (بدون -shm/-wal نیمه‌نوشته — کپی امن SQLite)
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 db/custom.db ".backup db/custom-checkpoint.db" && echo "DB checkpoint created"
else
  cp -f db/custom.db db/custom-checkpoint.db 2>/dev/null && echo "DB raw copy (no sqlite3 cli)"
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
  -x "mint-sa.mjs.ts" \
  -x ".zscripts/*" \
  -x "docs/agent*" \
  -x "supervisor.log.*"

# دیتابیس با نام استاندارد (custom.db) داخل zip — از چک‌پوینت سازگار
zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
cd /home/z/my-project
python3 - << 'PYEOF'
import zipfile, os
src = "download/rentalos-v66-complete-source.zip"
tmp = "download/rentalos-v66-tmp.zip"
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

# FIX(BUGHUNT-P1#2): کپی عمومی در public/source دیگر ساخته نمی‌شود —
# دانلود فقط از مسیرهای محافظت‌شدهٔ /download (تکه‌ای ۲MB) و
# /api/download-source?key= (Range/ادامهٔ بومی) انجام می‌شود.

# نسخهٔ پوشهٔ upload — درخواست صریح مالک (هر دو پوشه)
cp -f "$OUT" upload/rentalos-v66-complete-source.zip

# SHA-256 برای صحت‌سنجی دستی + کش API
sha256sum "$OUT" | awk '{print $1}' > download/.source-sha256
python3 - << 'PYEOF'
import json, os, hashlib
# به‌روزرسانی کش SHA با فرمت جدید API (file+size+mtime)
st = os.stat("download/rentalos-v66-complete-source.zip")
sha = open("download/.source-sha256").read().strip()
json.dump({
    "file": "rentalos-v66-complete-source.zip",
    "size": st.st_size,
    "mtimeMs": int(st.st_mtime),
    "sha256": sha,
}, open("download/.source-sha256", "w"))
print("SHA cache updated:", sha)
PYEOF
echo "SHA256: $(cat download/.source-sha256)"
echo "COPIES:"
ls -la download/rentalos-v66-complete-source.zip upload/rentalos-v66-complete-source.zip
