// ADMIN-1 FIX (10-FIX): پس از «prisma generate» جدید در حین اجرای سرور dev،
// Turbopack ماژول '@prisma/client' را از کشِ قدیمی خودش سرو می‌کند (node_modules
// واچ نمی‌شود) و کلاینتِ بدون مدل‌های جدید (SiteLead و …) می‌ماند؛ حتی
// import از 'module' هم به شیمِ توربوپک برمی‌گردد. برای گرفتن نسخهٔ واقعیِ
// روی دیسک از process.getBuiltinModule استفاده می‌کنیم (شیم ندارد) و
// کلاینت را با require واقعی Node بارگذاری می‌کنیم.
import { PrismaClient as PrismaClientFallback } from '@prisma/client'
import { recordSlowQuery } from '@/lib/slow-query-tracker'

type PrismaClientLike = import('@prisma/client').PrismaClient
type PrismaClientCtor = new (opts: unknown) => PrismaClientLike

function loadFreshPrismaClientCtor(): PrismaClientCtor {
  try {
    const nodeModule = (
      process as unknown as {
        getBuiltinModule?: (id: string) => typeof import('module') | undefined
      }
    ).getBuiltinModule?.('module')
    if (nodeModule?.createRequire) {
      const runtimeRequire = nodeModule.createRequire(process.cwd() + '/package.json')
      // کشِ require نود ممکن است نسخهٔ قدیمیِ (پیش از prisma generate)
      // کلاینت را نگه داشته باشد — ورودی‌های مربوط به prisma را حذف می‌کنیم
      // تا نسخهٔ تازهٔ روی دیسک خوانده شود.
      try {
        for (const key of Object.keys(runtimeRequire.cache)) {
          if (key.includes('.prisma') || key.includes('@prisma')) {
            delete runtimeRequire.cache[key]
          }
        }
      } catch {
        /* cache not accessible — ignore */
      }
      const mod = runtimeRequire('.prisma/client') as {
        PrismaClient?: PrismaClientCtor
      }
      if (typeof mod?.PrismaClient === 'function') return mod.PrismaClient
    }
  } catch {
    /* fall through */
  }
  // fallback: کلاینت استاتیک (در سرورِ تازه‌بوت‌شده همان نسخهٔ درست است)
  return PrismaClientFallback
}

const FreshPrismaClient = loadFreshPrismaClientCtor()

// هوش — Prisma Client singleton
// بررسی عملکرد: query logging به‌طور پیش‌فرض غیرفعال است تا I/O و حافظه
// مصرف نشود. در صورت نیاز برای دیباگ، متغیر محیطی PRISMA_LOG=query
// را تنظیم کنید. برای ردیابی کوئری‌های کند (Slow Query Log) که در پنل
// سوپرادمین قابل مشاهده است، متغیر TRACK_SLOW_QUERIES=true را تنظیم کنید.
const enableQueryLog = process.env.PRISMA_LOG === 'query'
const trackSlowQueries = process.env.TRACK_SLOW_QUERIES === 'true'

// در حالت Slow Query Tracking از event emission برای query level استفاده
// می‌کنیم تا بتوانیم duration هر کوئری را بررسی کنیم.
const logConfig =
 enableQueryLog || trackSlowQueries
? [{ emit: 'stdout' as const, level: 'error' as const }, { emit: 'stdout' as const, level: 'warn' as const }, { emit: 'event' as const, level: 'query' as const }]
: ['error' as const, 'warn' as const]

const globalForPrisma = globalThis as unknown as {
 prisma: PrismaClientLike | undefined
 dbGeneration?: number
}

// FIX(7-FIX/db-reconnect): «نسل» اتصال دیتابیس — پس از تعویض فیزیکی فایل
// db/custom.db (بازسازی بعد از خرابی SQLite در scripts/repair-sqlite-db.ts)،
// singleton قدیمی روی inode قدیمی (خراب) گره خوره بود. با بالا‌بردن
// DB_GENERATION و HMR شدن این ماژول، کلاینت قدیمی disconnect و اتصال جدید
// فایل سالم را باز می‌کند — بدون ری‌استارت سرور. اجراهای بعدی (نسل برابر)
// مثل قبل همان singleton را نگه می‌دارند تا نشتی اتصال نداشته باشیم.
// 9-FIX: نسل ۳ — Prisma Client بعد از «prisma generate» جدید (افزودن مدل
// SiteLead) بازتولید شد اما singleton قدیمی در globalThis همچنان به کلاس
// قدیمی (بدون siteLead) گره خورده بود → /api/leads و /api/platform/action-center
// با «Cannot read properties of undefined (reading 'count')» شکست می‌خوردند.
// با بالا بردن نسل، singleton قدیمی دور ریخته و از کلانتِ تازه ساخته می‌شود.
// 10-FIX (ADMIN-1): نسل ۴ — بازتولید Prisma Client با ۵ مدل مفقود
// (SiteLead، SiteReview، StorefrontReservation، NetworkFraudReport،
// ScreeningLog) + db:push برای ساخت جدول‌ها؛ نسل قبلی روی کلاینت قدیمی گره خورده بود.
const DB_GENERATION = 6
if (
 globalForPrisma.prisma &&
 globalForPrisma.dbGeneration !== DB_GENERATION &&
 globalForPrisma.prisma !== undefined
) {
 void globalForPrisma.prisma.$disconnect().catch(() => {
 /* اتصال قدیمی ممکن است همین حالا ناسالم باشد — خطا مهم نیست */
 })
 globalForPrisma.prisma = undefined
}

export const db: PrismaClientLike =
 globalForPrisma.prisma??
 new FreshPrismaClient({
 log: [...logConfig],
 })

// در dev یک singleton در global نگه می‌داریم تا هات‌ریلود چندین کانکشن نسازد.
if (process.env.NODE_ENV!== 'production') {
 globalForPrisma.prisma = db
 globalForPrisma.dbGeneration = DB_GENERATION
}

// ─── Slow Query Tracking ───
// وقتی فعال باشد، Prisma برای هر کوئری یک event emits می‌کند. ما فقط
// کوئری‌های طولانی‌تر از ۱۰۰ms را در buffer ذخیره می‌کنیم.
if (trackSlowQueries) {
 try {
 ;(db as any).$on('query', (e: { query: string; duration: number; params?: string }) => {
 if (typeof e?.duration === 'number' && e.duration >= 100) {
 // تلاش برای تشخیص model و operation از روی query (heuristic)
 const queryStr = (e.query || '').toString()
 const opMatch = queryStr.match(/^(\w+)/)
 const modelMatch = queryStr.match(/"(?:defaultDb"\.)?(\w+)"/)
 recordSlowQuery({
 query: queryStr,
 duration: e.duration,
 operation: opMatch?.[1]?.toUpperCase(),
 model: modelMatch?.[1],
 params: e.params as string | undefined,
 })
 }
 })
 } catch {
 /* ignore — اگر $on در دسترس نبود، نادیده می‌گیریم */
 }
}
// R15-C: nudge cache
