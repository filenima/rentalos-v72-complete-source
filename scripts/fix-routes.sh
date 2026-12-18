#!/bin/bash
# fix-routes.sh — رفع خرابی manifest مسیرهای Turbopack پس از ری‌استارت OOM
# علامت: همهٔ /api/* یا مسیرهای داینامیک 404 می‌دهند در حالی که / رندر می‌شود.
# علت: پس از کرش/ری‌استارت حافظه، درخت مسیر کهنه می‌ماند.
# رفع: mtime همهٔ route/page ها بازنویسی می‌شود تا Turbopack دوباره ثبتشان کند.
# فقط برای dev — در production (build واقعی) این مشکل وجود ندارد.
cd /home/z/my-project
echo "[fix-routes] touching route + page files..."
find app/api -name "route.ts" -exec touch {} +
find app -maxdepth 6 -name "page.tsx" -exec touch {} + 2>/dev/null
# صبر تا سرور دوباره کامپایل کند
for i in $(seq 1 20); do
  sleep 3
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/health --max-time 8)
  if [ "$code" = "200" ]; then
    echo "[fix-routes] OK — /api/health = 200 (try $i)"
    exit 0
  fi
done
echo "[fix-routes] WARNING: /api/health هنوز 200 نیست — dev.log را ببینید"
exit 1
