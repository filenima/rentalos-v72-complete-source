#!/bin/bash
# رنتال v70 — بستهٔ کامل سورس (دور ششم ۱۷ دسامبر — بعد از ممیزی باگ/سئو/CMS)
# تفاوت با v69 — همهٔ اصلاحات این دور:
#  • FIX(P0): سوپروایزر v66 — ROUTE_TREE_OK پس از هر ری‌استارت ریست می‌شود؛
#    درخت مسیرهای خراب (۴۰۴های /api/*) خودکار wipe + clean boot می‌شوند
#  • FIX(P0): کش Turbopack خراب پاک‌سازی شد + گرم‌سازی مجدد مسیرهای حیاتی
#  • برندینگ: بازگشت نشان «تقویم + تیک کهربایی» به‌جای کلید (خواستهٔ مالک)
#  • ریسپانسیو: صفر overflow در 320-1440px، فیکس دارک‌مود نوار CTA موبایل،
#    هدف‌های لمسی 44px، گرادیان‌های برند (زمرد/تیل + کهربایی) — بدون حذف انیمیشن
#  • سئو (Task 5-c): ناسازگاری دامنهٔ canonical رفع شد — همهٔ اسکیماهای
#    JSON-LD (Organization/WebSite/Article/LocalBusiness/…) روی ren.ofoghplus.ir
#    + env NEXT_PUBLIC_CANONICAL_SITE_URL؛ 2,989 URL در sitemap؛ llms.txt به‌روز
#  • CMS (Task 5-b): فوتر لندینگ از برندینگ پنل خوانده می‌شود + فیلد ایمیل
#    پشتیبانی + ساخت نظر توسط ادمین (لندینگ + صفحه قیمت)؛ ~۱۵۰ فیلد قابل ویرایش
#  • زرین‌پال: merchant واقعی 4d87be01-… + callback https://ren.ofoghplus.ir
cd /home/z/my-project
OUT="download/rentalos-v70-complete-source.zip"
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
src = "download/rentalos-v70-complete-source.zip"
tmp = "download/rentalos-v70-tmp.zip"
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
cp -f "$OUT" upload/rentalos-v70-complete-source.zip

# SHA-256 برای صحت‌سنجی دستی + کش API (فرمت file+size+mtime)
sha256sum "$OUT" | awk '{print $1}' > download/.source-sha256.raw
python3 - << 'PYEOF'
import json, os
st = os.stat("download/rentalos-v70-complete-source.zip")
sha = open("download/.source-sha256.raw").read().strip()
json.dump({
    "file": "rentalos-v70-complete-source.zip",
    "size": st.st_size,
    "mtimeMs": int(st.st_mtime),
    "sha256": sha,
}, open("download/.source-sha256", "w"))
print("SHA cache updated:", sha)
PYEOF
rm -f download/.source-sha256.raw
echo "SHA256: $(python3 -c "import json; print(json.load(open('download/.source-sha256'))['sha256'])")"
echo "COPIES:"
ls -la download/rentalos-v70-complete-source.zip upload/rentalos-v70-complete-source.zip
unzip -l "$OUT" | tail -2
unzip -l "$OUT" | grep "db/custom.db" || echo "WARNING: db missing!"
