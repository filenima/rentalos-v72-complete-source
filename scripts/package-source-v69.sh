#!/bin/bash
# رنتال v69 — بستهٔ کامل سورس (دور پنجم ۱۷ دسامبر)
# تفاوت با v68 — همهٔ اصلاحات این دور:
#  • FIX(P0): Prisma Client با schema.prisma اصلی (SQLite، ۱۷۳ مدل) دوباره
#    generate شد — ریشهٔ خطاهای undefined findMany/count (client قبلاً از
#    schema.postgres.prisma ناقص ۷۷-مدلی ساخته شده بود)
#  • FIX(P0): پاپ‌آپ تکمیل هویت در دمو حذف شد — کاربر دمو family/phone
#    از پیش پرشده + گیت برای isDemo مستقیماً skip (تأیید شده در مرورگر)
#  • FIX(P0): زرین‌پال — کد پذیرندهٔ واقعی 4d87be01-15c1-4f06-8af1-2b3f30457228
#    + دامنهٔ ren.ofoghplus.ir در SystemSettings و lib/domains.ts
#  • UX: لندینگ کاملاً موبایل-فرندلی (۰px overflow در 360/390/768/1440)،
#    برندینگ جدید (لوگوی کلید + وردمارک گرادیانی)، بهینه‌سازی paint
#    موبایل (blur سبک‌تر + content-visibility) بدون حذف هیچ انیمیشنی
#  • CMS: صفحهٔ فرود حالا واقعاً از getSiteContent() می‌خواند — ویرایش
#    متن/تصویر هر سکشن، مخفی‌کردن، ترتیب و سکشن‌های سفارشی از پنل سوپرادمین
#  • دانلود: ?part=NN برای IDM + متادیتای امن (بدون لو رفتن کلید)
cd /home/z/my-project
OUT="download/rentalos-v69-complete-source.zip"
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
  -x "supervisor.log.*" \
  -x "tsconfig.w1a-*.json" \
  -x "tsconfig.v4check.json" \
  -x "tsconfig.task8-*.json" \
  -x "tsconfig.rental-scope.json"

# دیتابیس با نام استاندارد (custom.db) داخل zip — از چک‌پوینت سازگار
zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
cd /home/z/my-project
python3 - << 'PYEOF'
import zipfile, os
src = "download/rentalos-v69-complete-source.zip"
tmp = "download/rentalos-v69-tmp.zip"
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

# نسخهٔ پوشهٔ upload — درخواست صریح مالک (هر دو پوشه)
cp -f "$OUT" upload/rentalos-v69-complete-source.zip

# SHA-256 برای صحت‌سنجی دستی + کش API (فرمت file+size+mtime)
sha256sum "$OUT" | awk '{print $1}' > download/.source-sha256.raw
python3 - << 'PYEOF'
import json, os
st = os.stat("download/rentalos-v69-complete-source.zip")
sha = open("download/.source-sha256.raw").read().strip()
json.dump({
    "file": "rentalos-v69-complete-source.zip",
    "size": st.st_size,
    "mtimeMs": int(st.st_mtime),
    "sha256": sha,
}, open("download/.source-sha256", "w"))
print("SHA cache updated:", sha)
PYEOF
rm -f download/.source-sha256.raw
echo "SHA256: $(python3 -c "import json; print(json.load(open('download/.source-sha256'))['sha256'])")"
echo "COPIES:"
ls -la download/rentalos-v69-complete-source.zip upload/rentalos-v69-complete-source.zip
unzip -l "$OUT" | tail -2
unzip -l "$OUT" | grep "db/custom.db" || echo "WARNING: db missing!"
