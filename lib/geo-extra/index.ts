// ============ geo-extra — توسعهٔ جغرافیایی رنتال ============
// v54: ۲۰ شهر پایه + ۲۰ شهر (بچ ۱-۴) — همهٔ ۳۱ استان.
// v54 (GEO expansion ۱۰۰ شهر): بچ ۵ تا ۱۰ — جمعاً ۱۰۰ شهر.
// v62 (GEO expansion — تمام شهرهای بزرگ ایران): بچ ۱۱ تا ۲۴ —
// ۱۰۹ شهر جدید؛ جمع کل بیش از ۲۲۰ شهر (پوشش همهٔ شهرهای مهم و اکثر
// شهرستان‌های ۳۱ استان). ساختار داده‌ها مو‌به‌مو با CityData در
// lib/city-industry-data.ts است (اعتبارسنجی ساختاری در محل merge انجام
// می‌شود — tsc خطا می‌دهد اگر ناهم‌خوان باشد).
// v71 (GEO completion — پوشش کامل شهرهای ایران): بچ ۲۵ تا ۳۱ —
// ۱۱۸ شهر جدید؛ جمع کل ۳۸۵ شهر = پوشش تمام شهرها و شهرستان‌های
// بااهمیت ایران در هر ۳۱ استان.
// ----------------------------------------------------------------------------

import { CITIES_BATCH_1 } from "./cities-batch-1";
import { CITIES_BATCH_2 } from "./cities-batch-2";
import { CITIES_BATCH_3 } from "./cities-batch-3";
import { CITIES_BATCH_4 } from "./cities-batch-4";
import { CITIES_BATCH_5 } from "./cities-batch-5";
import { CITIES_BATCH_6 } from "./cities-batch-6";
import { CITIES_BATCH_7 } from "./cities-batch-7";
import { CITIES_BATCH_8 } from "./cities-batch-8";
import { CITIES_BATCH_9 } from "./cities-batch-9";
import { CITIES_BATCH_10 } from "./cities-batch-10";
import { CITIES_BATCH_11 } from "./cities-batch-11";
import { CITIES_BATCH_12 } from "./cities-batch-12";
// v62 — توسعهٔ کامل جغرافیایی (بچ ۱۳ تا ۲۴)
import { CITIES_BATCH_13 } from "./cities-batch-13";
import { CITIES_BATCH_14 } from "./cities-batch-14";
import { CITIES_BATCH_15 } from "./cities-batch-15";
import { CITIES_BATCH_16 } from "./cities-batch-16";
import { CITIES_BATCH_17 } from "./cities-batch-17";
import { CITIES_BATCH_18 } from "./cities-batch-18";
import { CITIES_BATCH_19 } from "./cities-batch-19";
import { CITIES_BATCH_20 } from "./cities-batch-20";
import { CITIES_BATCH_21 } from "./cities-batch-21";
import { CITIES_BATCH_22 } from "./cities-batch-22";
import { CITIES_BATCH_23 } from "./cities-batch-23";
import { CITIES_BATCH_24 } from "./cities-batch-24";
// v71 — تکمیل پوشش جغرافیایی (بچ ۲۵ تا ۳۱)
import { CITIES_BATCH_25 } from "./cities-batch-25";
import { CITIES_BATCH_26 } from "./cities-batch-26";
import { CITIES_BATCH_27 } from "./cities-batch-27";
import { CITIES_BATCH_28 } from "./cities-batch-28";
import { CITIES_BATCH_29 } from "./cities-batch-29";
import { CITIES_BATCH_30 } from "./cities-batch-30";
import { CITIES_BATCH_31 } from "./cities-batch-31";

export const EXTRA_CITIES = [
  ...CITIES_BATCH_1,
  ...CITIES_BATCH_2,
  ...CITIES_BATCH_3,
  ...CITIES_BATCH_4,
  ...CITIES_BATCH_5,
  ...CITIES_BATCH_6,
  ...CITIES_BATCH_7,
  ...CITIES_BATCH_8,
  ...CITIES_BATCH_9,
  ...CITIES_BATCH_10,
  ...CITIES_BATCH_11,
  ...CITIES_BATCH_12,
  ...CITIES_BATCH_13,
  ...CITIES_BATCH_14,
  ...CITIES_BATCH_15,
  ...CITIES_BATCH_16,
  ...CITIES_BATCH_17,
  ...CITIES_BATCH_18,
  ...CITIES_BATCH_19,
  ...CITIES_BATCH_20,
  ...CITIES_BATCH_21,
  ...CITIES_BATCH_22,
  ...CITIES_BATCH_23,
  ...CITIES_BATCH_24,
  ...CITIES_BATCH_25,
  ...CITIES_BATCH_26,
  ...CITIES_BATCH_27,
  ...CITIES_BATCH_28,
  ...CITIES_BATCH_29,
  ...CITIES_BATCH_30,
  ...CITIES_BATCH_31,
];
