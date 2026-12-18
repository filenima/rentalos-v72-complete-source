#!/bin/bash
# رنتال v71 — بستهٔ کامل سورس (دور ششم ۱۷ دسامبر)
# تفاوت با v70 — همهٔ اصلاحات این دور:
#  • SEO/GEO(P0): پوشش کامل شهرهای ایران — ۹۳ شهر جدید (بچ ۲۵ تا ۳۱)
#    → جمعاً ۳۸۵ شهر با صفحهٔ اختصاصی؛ sitemap از ۲۹۹۰ به ۴۰۱۳ URL رسید
#  • FIX(P0): schema.postgres.prisma همگام کامل با schema.prisma شد
#    (۱۷۳ مدل + canonicalUrl؛ provider=postgresql؛ validate پاس) — ریشهٔ
#    خطاهای generate ناقص در استقرار PostgreSQL برطرف شد
#  • BRAND(v71): آیکون‌های رز سکشن «درد» کهربایی شدند (هم‌خانوادهٔ
#    پالت زمرد/تیل برند) + آواتار پنجم اثبات اجتماعی که خالی دیده
#    می‌شد با تینت زمردی مرئی شد
#  • FIX(P0): رمز سوپرادمین به مقدار مستند (superadmin / Rental@1404)
#    بازنشانی و با API تأیید شد
#  • تأیید زندهٔ این دور: دانلود تکه‌تکه ۲MB (SHA-256 یکسان)، UI دانلود
#    مرورگری «کامل + چک‌سام تأیید شد»، دمو بدون گیت هویت، پنل دمو با
#    همهٔ ماژول‌ها، صفر خطای کنسول، صفر long-task در اسکرول لندینگ
cd /home/z/my-project
OUT="download/rentalos-v71-complete-source.zip"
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
  -x "scripts/validate-batches.js" \
  -x "mint.mjs" \
  -x "mint2.mjs" \
  -x "mint-sa.mjs.ts" \
  -x ".zscripts/*" \
  -x "docs/agent*" \
  -x "supervisor.log.*" \
  -x "tsconfig.w1a-*.json" \
  -x "tsconfig.v4check.json" \
  -x "tsconfig.task8-*.json" \
  -x "tsconfig.rental-scope.json" \
  -x "skills/*"

# دیتابیس با نام استاندارد (custom.db) داخل zip — از چک‌پوینت سازگار
zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
cd /home/z/my-project
python3 - << 'PYEOF'
import zipfile, os
src = "download/rentalos-v71-complete-source.zip"
tmp = "download/rentalos-v71-tmp.zip"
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
cp -f "$OUT" upload/rentalos-v71-complete-source.zip
echo "UPLOAD_COPY_DONE"
ls -la upload/rentalos-v71-complete-source.zip
