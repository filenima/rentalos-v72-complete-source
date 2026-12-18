#!/bin/bash
# dev-services.sh — اطمینان از بالابودن سرویس‌های جانبی قبل از next dev
# WHY: سندباکس پروسه‌های spawn شدهٔ مستقیم توسط هر فراخوانی Bash ابزار را
# در پایان همان فراخوانی SIGKILL می‌کند؛ اما درخت فرزندانِ watchdog زنده می‌مانند.
# پس mini-services را از دلِ همین درخت (dev script) بالا می‌آوریم.
# Idempotent: اگر پورت گوش دهد، دوباره start نمی‌کند.
#
# FIX(v46-race): flock اضافه شد — در بوت سندباکس، چندین نمونهٔ همزمان از این
# اسکریپت اجرا می‌شد؛ همه می‌دیدند پورت پایین است و همه سرویس را استارت
# می‌زدند → ۸+ پروسهٔ زامبیِ bun (--hot) هر کدام ۱۰-۳۰MB RAM می‌خوردند و
# در کنار کامپایل /app باعث OOM-kill سرور می‌شدند (ریشهٔ «در حال آماده‌سازی
# Rental OS» ابدی). حالا فقط یک نمونه در هر لحظه اجرا می‌شود.

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

LOCK_FILE="/tmp/rentalos-dev-services.lock"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  # نمونهٔ دیگری در حال اجراست — خروج بی‌صدا (سرویس‌ها توسط آن بالا می‌آیند)
  exit 0
fi

up() { # up <port> <path> — true اگر HTTP پاسخ دهد
  curl -s -o /dev/null -m 2 "http://127.0.0.1:$1/" 2>/dev/null && return 0
  # socket.io polling endpoint هم امتحان شود (chat-service روی / جواب نمی‌دهد)
  curl -s -o /dev/null -m 2 "http://127.0.0.1:$1/socket.io/?EIO=4&transport=polling" 2>/dev/null && return 0
  return 1
}

start() { # start <dir> <log>
  (cd "$1" && setsid nohup bun run dev > "$2" 2>&1 < /dev/null &)
}

# seo-worker — موتور مستقل تولید مقالهٔ سئو روی 3035 (v31)
if ! up 3035; then
  start "$ROOT/mini-services/seo-worker" "$ROOT/seo-worker.log"
fi

# chat-service — socket.io روی 3032 (چت زندهٔ پشتیبانی)
if ! up 3032; then
  start "$ROOT/mini-services/chat-service" "$ROOT/chat-service.log"
fi

# modian-mock — شبیه‌ساز سامانه مودیان روی 3031
if ! up 3031; then
  start "$ROOT/mini-services/modian-mock" "$ROOT/modian-mock.log"
fi

# audit-stream-service — پخش زندهٔ لاگ ممیزی روی 3034 (FIX 0-5)
if ! up 3034; then
  start "$ROOT/mini-services/audit-stream-service" "$ROOT/audit-stream-service.log"
fi
