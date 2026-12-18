#!/bin/bash
# dev-watchdog-v40 — نگه‌دارندهٔ سرور dev «Rental OS» در سندباکس ۴GB
# WHY: کرنل سرور next را هنگام کامپایل صفحات سنگین OOM-kill می‌کند؛ بدون
# watchdog سرور مرده می‌ماند و کاربر «خطا در ساخت حساب» می‌بیند (ریشهٔ
# بازخورد v4). این نگه‌بان هر ۵ ثانیه سلامت را چک می‌کند و بلافاصله
# سرور را بالا می‌آورد (کش دیسک Turbopack کامپایلِ مجدد را سریع می‌کند).
ROOT="/home/z/my-project"
LOG="$ROOT/watchdog-v40.log"
log() { echo "[$(date '+%F %H:%M:%S')] $*" >> "$LOG"; }

ensure_mini_services() {
  # mini-services هم اگر مردند دوباره بالا بیایند (idempotent)
  bash "$ROOT/scripts/dev-services.sh" >> "$LOG" 2>&1
}

start_server() {
  log "starting dev server (orphan double-setsid)"
  cd "$ROOT" || return 1
  # FIX(v40-pipe-deadlock): خروجی مستقیم به فایل — pipe/tee نزنیم!
  # اگر tee بمیرد، بافر ۶۴KB پر می‌شود و next-server برای همیشه روی
  # write() بلاک می‌شود (event-loop فریز → همهٔ requestها hang → دقیقاً
  # همان «خطا در ساخت حساب» که کاربر دیده بود).
  : > "$ROOT/dev.log"
  setsid bash -c "setsid nohup env NODE_OPTIONS='--max-old-space-size=1024' TURBOPACK_MAX_WORKERS=1 NEXT_TELEMETRY_DISABLED=1 bunx next dev -p 3000 -H 0.0.0.0 >> $ROOT/dev.log 2>&1 < /dev/null &" > /dev/null 2>&1 < /dev/null &
}

# از اجرای دوبارهٔ خود watchdog جلوگیری می‌کند
LOCK=/tmp/rentalos-watchdog-v40.lock
if [ -f "$LOCK" ] && kill -0 "$(cat $LOCK)" 2>/dev/null; then
  exit 0
fi
echo $$ > "$LOCK"

log "=== watchdog v40 started (pid $$) ==="
LAST_MINI_CHECK=0

while true; do
  code=$(curl -s -o /dev/null -w "%{http_code}" -m 6 http://127.0.0.1:3000/api/health 2>/dev/null)
  if [ "$code" != "200" ]; then
    if ! pgrep -f "next dev -p 3000" > /dev/null 2>&1; then
      log "server dead (code=$code) — restarting"
      ensure_mini_services
      start_server
      for i in $(seq 1 30); do
        sleep 4
        c=$(curl -s -o /dev/null -w "%{http_code}" -m 6 http://127.0.0.1:3000/api/health 2>/dev/null)
        if [ "$c" = "200" ]; then log "server back up"; break; fi
      done
    fi
  fi
  # هر ۵ دقیقه mini-services هم چک شوند
  now=$(date +%s)
  if [ $((now - LAST_MINI_CHECK)) -gt 300 ]; then
    ensure_mini_services
    LAST_MINI_CHECK=$now
  fi
  sleep 5
done
