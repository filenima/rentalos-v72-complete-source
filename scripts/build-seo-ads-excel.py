# -*- coding: utf-8 -*-
"""
Rental OS — SEO & Google Ads Workbook (v54)
ساخت فایل اکسل تحقیق کلیدواژه + ساختار کمپین گوگل ادز برای rentalos.ir
"""
import sys, os, json

XLSX_SKILL_DIR = "/home/z/my-project/skills/xlsx"
for sub in [XLSX_SKILL_DIR, os.path.join(XLSX_SKILL_DIR, "templates")]:
    if sub not in sys.path:
        sys.path.insert(0, sub)

from base import *  # noqa: F401,F403 — design tokens + helpers
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.utils import get_column_letter

# برند Rental OS — پالت bottega (سبز تیره) هم‌خانوادهٔ برند teal
use_palette_explicit("bottega")

CITIES = json.load(open("/tmp/cities.json", encoding="utf-8"))

wb = Workbook()

# ─────────────────────────── helpers ───────────────────────────

def build_sheet(ws, title, headers, rows, col_widths=None, note=None, freeze=True):
    last_col = len(headers) + 1
    setup_sheet(ws, title=title, last_col=last_col)
    for ci, h in enumerate(headers, start=2):
        ws.cell(row=4, column=ci, value=h)
    style_header_row(ws, row_num=4, col_start=2, col_end=last_col)
    for i, row in enumerate(rows):
        rn = 5 + i
        for ci, v in enumerate(row, start=2):
            ws.cell(row=rn, column=ci, value=normalize_cell_value(v))
        style_data_row(ws, row_num=rn, col_start=2, col_end=last_col, row_index=i)
    if col_widths:
        for ci, w in enumerate(col_widths, start=2):
            ws.column_dimensions[get_column_letter(ci)].width = w
    if note:
        nr = 5 + len(rows) + 2
        ws.cell(row=nr, column=2, value=note)
        ws.cell(row=nr, column=2).font = font_caption()
        ws.cell(row=nr, column=2).alignment = Alignment(horizontal="right", vertical="top", wrap_text=True)
        ws.merge_cells(start_row=nr, start_column=2, end_row=nr, end_column=last_col)
        ws.row_dimensions[nr].height = 42
    if freeze:
        ws.freeze_panes = "C5"
    ws.sheet_view.rightToLeft = True  # RTL برای فارسی

# ═══════════════════ Sheet 1: خلاصه ═══════════════════
ws = wb.active
ws.title = "خلاصه"
setup_sheet(ws, title="Rental OS — سئو و گوگل ادز (نسخهٔ ۱۴۰۵)", last_col=6)
summary_rows = [
    ["۱", "دامنهٔ کلیدی", "«نرم افزار اجاره تجهیزات» و خانوادهٔ آن", "هدف اصلی رتبه‌گیری — پشتیبانی با ۵۳ مقالهٔ تازه + ۱۰۰ صفحهٔ شهر"],
    ["۲", "صفحات شهر", "۱۰۰ شهر — همهٔ ۳۱ استان", "هر شهر: صفحهٔ اختصاصی ۹۰۰+ کلمه + ۱۰ ترکیب صنعت"],
    ["۳", "بلاگ", "۲۳۵ منتشرشده + ۳۵۲ در صف انتشار (۳/روز جدید)", "بیش از ۶۰ مقالهٔ v54 با کلیدواژه‌های اجاره"],
    ["۴", "سایت‌مپ", "۱٬۴۳۵ آدرس ایندکس‌پذیر", "به‌روزرسانی خودکار؛ پینگ IndexNow فعال"],
    ["۵", "نظرات گوگل", "ستاره‌های نتایج جستجو آمادهٔ فعال‌سازی", "لینک پروفایل را در پنل ادمین → «نظرات گوگل مپ» وارد کنید"],
    ["۶", "گوگل ادز", "۵ کمپین پیشنهادی در این فایل", "بودجه‌بندی و ساختار در شیت «کمپین‌ها»"],
    ["۷", "قانون طلایی", "هیچ داده‌ای از این فایل بدون تأیید Keyword Planner", "حجم جستجو «برآوردی» است — قبل از هزینه‌کرد، در Planner تأیید کنید"],
]
headers = ["#", "موضوع", "وضعیت", "توضیح"]
last_col = len(headers) + 1
for ci, h in enumerate(headers, start=2):
    ws.cell(row=4, column=ci, value=h)
style_header_row(ws, row_num=4, col_start=2, col_end=last_col)
for i, row in enumerate(summary_rows):
    rn = 5 + i
    for ci, v in enumerate(row, start=2):
        ws.cell(row=rn, column=ci, value=v)
    style_data_row(ws, row_num=rn, col_start=2, col_end=last_col, row_index=i)
for ci, w in enumerate([6, 18, 38, 52], start=2):
    ws.column_dimensions[get_column_letter(ci)].width = w
ws.sheet_view.rightToLeft = True

# ═══════════════ Sheet 2: کلیدواژه‌های اصلی ═══════════════
core = [
    ["نرم افزار اجاره تجهیزات", "تراکنشی", "بالا", "/ (لندینگ)", "خیلی بالا", "P0", "کلمهٔ کانونی برند — همهٔ سیگنال‌ها به آن"],
    ["نرم افزار حسابداری اجاره تجهیزات", "تراکنشی", "بالا", "/blog/rental-accounting-software-1405", "بالا", "P0", "مقالهٔ ستونی ۴۱۰۰ کلمه‌ای"],
    ["نرم افزار مدیریت اجاره", "تجاری", "بالا", "/", "بالا", "P0", "ورینت اصلی — لندینگ هدف"],
    ["سیستم رزرو اجاره تجهیزات", "تجاری", "متوسط", "/blog/rental-booking-calendar-software", "متوسط", "P1", "قدرتمند در بلاگ"],
    ["قیمت نرم افزار اجاره", "تراکنشی", "بالا", "/blog/rental-software-pricing-guide", "متوسط", "P1", "نية خرید — عالی برای ادز"],
    ["نرم افزار اجاره یا اکسل", "مقایسه‌ای", "متوسط", "/blog/rental-software-vs-excel-cost", "متوسط", "P1", "مهاجرت از اکسل — لید آماده"],
    ["نرم افزار ابری اجاره", "تجاری", "متوسط", "/blog/cloud-rental-software-iran", "کم", "P2", "کلود مهاجرت‌پذیری"],
    ["مدیریت شرکت اجاره‌ای", "اطلاعاتی", "متوسط", "/blog/rental-company-accounting-checklist", "متوسط", "P1", "چک‌لیست جامع"],
    ["اجاره تجهیزات تهران", "محلی-تجاری", "بالا", "/cities/tehran", "بالا", "P0", "بزرگ‌ترین بازار کشور"],
    ["تقویم اجاره تجهیزات", "تجاری", "متوسط", "/blog/rental-booking-calendar-software", "کم", "P2", "درد اصلی صنعت: دوبل‌رزرو"],
]
build_sheet(
    wb.create_sheet("کلیدواژه‌های اصلی"),
    "۱۰ کلیدواژهٔ کانونی Rental OS — اولویت و صفحهٔ هدف",
    ["کلیدواژه", "نیت جستجو", "حجم برآوردی", "صفحهٔ هدف", "رقابت", "اولویت", "نکته"],
    core,
    col_widths=[30, 12, 12, 40, 10, 8, 34],
    note="حجم/رقابت: برآورد کیفی است — قبل از ادز در Google Keyword Planner با بودجهٔ واقعی ایران تأیید کنید.",
)

# ═══════════════ Sheet 3: کلیدواژه‌های شهری ═══════════════
# شهر × الگوی «نرم افزار اجاره تجهیزات {شهر}» + «اجاره تجهیزات {شهر}»
def tier(p):
    if p >= 1_000_000: return ("T1", "خیلی بالا")
    if p >= 400_000: return ("T1", "بالا")
    if p >= 200_000: return ("T2", "متوسط")
    if p >= 120_000: return ("T3", "متوسط-کم")
    return ("T4", "کم")

city_rows = []
for c in sorted(CITIES, key=lambda x: -(x["population"] or 0)):
    t, vol = tier(c["population"] or 0)
    city_rows.append([
        c["name"], c["province"], c["population"] or 0,
        f"نرم افزار اجاره تجهیزات {c['name']}",
        f"اجاره تجهیزات {c['name']}",
        f"/cities/{c['slug']}", vol, t,
    ])
build_sheet(
    wb.create_sheet("کلیدواژه‌های شهری"),
    f"۱۰۰ شهر — کلیدواژه‌های محلی و صفحهٔ هدف (همهٔ ۳۱ استان)",
    ["شهر", "استان", "جمعیت", "کلیدواژهٔ اصلی", "کلیدواژهٔ دوم", "صفحهٔ هدف", "حجم برآوردی", "لایه"],
    city_rows,
    col_widths=[14, 16, 11, 32, 26, 22, 12, 7],
    note="T1 (۱۲ شهر بزرگ): تمرکز ادز و لینک‌سازی. T2/T3: سئوی ارگانیک با ۱۰۰ صفحهٔ آماده. T4: پوشش GEO — رقابت تقریباً صفر، رتبهٔ اول سریع.",
)

# ═══════════════ Sheet 4: کلیدواژه‌های لانگ‌تیل (53 بلاگ v54) ═══════════════
longtails = [
    ["نرم افزار اجاره ماشین‌آلات ساختمانی", "/blog/construction-rental-software", "P0", "بازار ساختمانی — بالاترین بودجهٔ اجاره"],
    ["نرم افزار اجاره تجهیزات مجالس", "/blog/event-rental-software", "P0", "رویداد محور، گردش بالا"],
    ["نرم افزار اجاره دوربین", "/blog/camera-rental-software", "P1", "تجهیزات حساس — ودیعه بالا"],
    ["نرم افزار اجاره ژنراتور", "/blog/generator-rental-software", "P1", "سرویس ساعت‌شمار"],
    ["مدیریت قرارداد اجاره", "/blog/rental-contract-management-software", "P0", "درد حقوقی مشترک همهٔ صنوف"],
    ["مدیریت ودیعه و چک تضمین", "/blog/rental-deposit-check-tracking", "P1", "درد مالی اصلی"],
    ["صورتحساب الکترونیکی اجاره", "/blog/rental-e-invoice-moadian", "P1", "مودیان الزامی"],
    ["ثبت خسارت تجهیزات اجاره‌ای", "/blog/rental-damage-claims-tracking", "P2", "نیچ دقیق"],
    ["نرخ بهره‌وری ناوگان اجاره", "/blog/rental-fleet-utilization-software", "P1", "زبان مدیران"],
    ["نرم افزار تعمیرات تجهیزات اجاره", "/blog/rental-maintenance-cmms", "P1", "CMMS نیچ"],
    ["مدیریت انبار تجهیزات اجاره", "/blog/rental-inventory-software", "P1", "انبار مشترک"],
    ["بازگشت سرمایه تجهیزات اجاره", "/blog/rental-roi-analysis", "P2", "تصمیم خرید مدیر"],
    ["اجاره سکافلد", "/blog/scaffolding-rental-software", "P2", "شمارش قطعه‌ای یونیک"],
    ["اجاره جرثقیل", "/blog/crane-rental-software", "P2", "اپراتور و شیفت"],
    ["اجاره جوشکاری", "/blog/welding-rental-software", "P3", "نیچ کوچک"],
    ["اجاره نمایشگاهی", "/blog/exhibition-decor-rental-software", "P2", "چرخهٔ نمایشگاهی"],
    ["اجاره دفتری", "/blog/office-equipment-rental-software", "P3", "بلندمدت اداری"],
    ["فروشگاه آنلاین اجاره تجهیزات", "/blog/rental-online-store-software", "P1", "ویژگی تمایز اصلی محصول"],
    ["سایت شرکت اجاره", "/blog/rental-website-builder", "P1", "سایتساز خودکار — USP"],
    ["CRM شرکت اجاره", "/blog/rental-crm-software", "P2", "رشد"],
    ["اپلیکیشن مدیریت اجاره", "/blog/rental-mobile-app", "P1", "موبایل-اول"],
    ["مالیات شرکت اجاره‌ای", "/blog/rental-business-tax-guide-1405", "P1", "YMYL — ترافیک بالا"],
    ["سامانه مودیان شرکت اجاره", "/blog/moadian-rental-companies", "P1", "الزامی ب۲ب"],
    ["مالیات ارزش افزوده اجاره", "/blog/rental-vat-rules", "P2", "حقوقی-مالی"],
    ["استهلاک تجهیزات اجاره", "/blog/rental-depreciation-tips", "P2", "حسابداری دقیق"],
    ["صورت های مالی شرکت اجاره", "/blog/rental-financial-statements", "P2", "تخصصی"],
    ["آموزش رزرواسیون اجاره", "/blog/rental-reservation-tutorial", "P2", "آموزشی"],
    ["تحویل تجهیزات اجاره", "/blog/rental-delivery-return-checklist", "P2", "عملیاتی"],
    ["اجاره تجهیزات شمال", "/blog/caspian-rental-market", "P2", "جغرافیایی"],
    ["اجاره تجهیزات کیش", "/blog/kish-free-zone-rental-guide", "P3", "مناطق آزاد"],
    ["سال بندی شرکت اجاره", "/blog/rental-year-end-closing", "P2", "فصلی دی-اسفند"],
    ["دمو نرم افزار اجاره", "/blog/rental-software-demo-guide", "P2", "نية تست"],
    ["مهاجرت از اکسل به نرم افزار اجاره", "/blog/migrate-excel-to-rental-software", "P1", "کاهش اصطکاک خرید"],
    ["تقویم رزرو اجاره تجهیزات", "/blog/rental-booking-calendar-software", "P1", "دوبل‌رزرو"],
    ["امکانات نرم افزار اجاره", "/blog/rental-software-features-checklist", "P2", "چک‌لیست خرید"],
    ["اشتباه انتخاب نرم افزار اجاره", "/blog/rental-software-selection-mistakes", "P2", "مقایسه‌ای"],
    ["نرم افزار اجاره یا اکسل", "/blog/rental-software-vs-excel-cost", "P1", "مقایسهٔ هزینه"],
    ["قیمت نرم افزار اجاره تجهیزات", "/blog/rental-software-pricing-guide", "P0", "نية خرید"],
    ["نرم افزار اجاره تجهیزات ۱۴۰۵", "/blog/rental-accounting-software-1405", "P0", "سال-محور CTR بالا"],
    ["نرم افزار حسابداری اجاره", "/blog/rental-accounting-software-1405", "P0", "ترکیبی"],
    ["نرم افزار ابری اجاره تجهیزات", "/blog/cloud-rental-software-iran", "P2", "اعتماد ابری"],
    ["نرم افزار اجاره", "/blog/rental-software-general-guide", "P0", "جنرال"],
    ["نرم افزار اجاره تهران", "/blog/tehran-equipment-rental-accounting", "P0", "شهر شمارهٔ ۱"],
    ["نرم افزار اجاره مشهد", "/blog/mashhad-equipment-rental-accounting", "P1", "شهر ۲"],
    ["نرم افزار اجاره اصفهان", "/blog/isfahan-equipment-rental-accounting", "P1", "شهر ۳"],
    ["نرم افزار اجاره کرج", "/blog/karaj-equipment-rental-accounting", "P1", "شهر ۴"],
    ["نرم افزار اجاره شیراز", "/blog/shiraz-equipment-rental-accounting", "P1", "شهر ۵"],
    ["نرم افزار اجاره تبریز", "/blog/tabriz-equipment-rental-accounting", "P2", "شهر ۶"],
    ["نرم افزار اجاره اهواز", "/blog/ahvaz-equipment-rental-accounting", "P2", "صنعتی"],
    ["نرم افزار اجاره قم", "/blog/qom-equipment-rental-accounting", "P2", "مراسم"],
    ["نرم افزار اجاره رشت", "/blog/rasht-equipment-rental-accounting", "P2", "شمال"],
    ["نرم افزار اجاره کرمان", "/blog/kerman-equipment-rental-accounting", "P2", "معدن"],
]
build_sheet(
    wb.create_sheet("کلیدواژه‌های بلاگ"),
    "۵۳ مقالهٔ v54 — کلیدواژهٔ کانونی هر مقاله و صفحهٔ هدف",
    ["کلیدواژهٔ کانونی", "مقالهٔ هدف", "اولویت", "نکتهٔ استراتژی"],
    longtails,
    col_widths=[34, 46, 8, 30],
    note="مقاله‌ها با آهنگ ۳ در روز منتشر می‌شوند — بعد از انتشار هر مقاله، آدرسش را در GSC با «درخواست ایندکس» ثبت کنید.",
)

# ═══════════════ Sheet 5: کمپین گوگل ادز ═══════════════
campaigns = [
    ["C1 — برند و هسته", "Search", "نرم افزار اجاره تجهیزات، نرم افزار مدیریت اجاره، نرم افزار حسابداری اجاره، اجاره تجهیزات نرم افزار", "Exact + Phrase", "۹۰ روزه", "۱٬۵۰۰", "بالاترین کیفیت — هدف: جایگاه ۱"],
    ["C2 — شهرهای T1", "Search", "نرم افزار اجاره تجهیزات + (تهران، مشهد، اصفهان، کرج، شیراز، تبریز، اهواز، قم، رشت، کرمان، ارومیه، کرمانشاه)", "Phrase", "۹۰ روزه", "۱٬۲۰۰", "۱۲ آگروپ شهر-محور؛ لندینگ: /cities/{شهر}"],
    ["C3 — صنایع", "Search", "نرم افزار اجاره ماشین آلات ساختمانی، اجاره تجهیزات مجالس نرم افزار، اجاره ژنراتور مدیریت، اجاره دوربین نرم افزار", "Phrase", "۶۰ روزه", "۸۰۰", "۴ آگروپ صنعت-محور؛ لندینگ: مقالهٔ صنعت"],
    ["C4 — رقبای اکسل", "Search", "مدیریت اجاره با اکسل، قالب اکسل اجاره، دفترچه اجاره تجهیزات", "Phrase", "۶۰ روزه", "۶۰۰", "حملهٔ جایگزینی — مقالهٔ مقایسه"],
    ["C5 — ریمارکتینگ", "Display/YouTube", "بازدیدکنندگان ۳۰ روز اخیر + مشابه", "—", "همیشه", "۵۰۰", "فقط تبلیغ نمایشی — تب‌های /pricing و /demo"],
]
build_sheet(
    wb.create_sheet("کمپین‌های گوگل ادز"),
    "ساختار پیشنهادی ۵ کمپین — نرم‌افزار اجارهٔ Rental OS",
    ["کمپین", "نوع", "کلیدواژه‌های نمونه", "تطبیق", "مدت", "بودجهٔ روزانه (هزار تومان)", "نکته"],
    campaigns,
    col_widths=[22, 13, 55, 13, 10, 14, 36],
    note="شروع کل: روزانه ~۴٫۶ میلیون تومان (~۱۴۰ میلیون/ماه). پس از ۲ هفته، کمپین‌ با CPA بالای ۱۵۰ هزار تومان را متوقف/بازتنظیم کنید. هدف اول: CPL زیر ۸۰ هزار تومان.",
)

# ═══════════════ Sheet 6: کلیدواژه‌های منفی ═══════════════
negatives = [
    ["آزاد (همهٔ کمپین‌ها)", "رایگان، کرک، دانلود نرم افزار اجاره، نسخهٔ cracked, full, torrent", "نية دزدی — هرگز کلیک نگیرد"],
    ["آزاد", "شغل، استخدام، آگهی استخدام، درآمد از", "جویای کار، نه خریدار"],
    ["آزاد", "آموزش اکسل، فرمول اکسل، آموزش vlookup", "اکسل-محورِ صرف — تبلیغ مقایسه شامل این‌ها نمی‌شود"],
    ["آزاد", "اجاره خانه، اجاره آپارتمان، اجاره سوئیت، رزرو هتل", "املاک/گردشگری — صنعت اشتباه"],
    ["آزاد", "ماشین بازی، ps5, xbox", "اجارهٔ سرگرمی خانگی"],
    ["آزاد", "اتوبوس، ون، سواری، تریلر حمل", "اجارهٔ خودرو-محور صرف (جز آگروپ ناوگان‌سازها)"],
    ["C4 فقط", "دانلود قالب اکسل رایگان", "نية رایگان در کمپین جایگزینی"],
    ["C5 فقط", "کلمهٔ برند رقبا در Display", "سیاست تبلیغات رقیب در ریمارکتینگ روشن نیست — ریسک رد شدن"],
]
build_sheet(
    wb.create_sheet("کلیدواژه‌های منفی"),
    "لیست منفی‌ها — قبل از روشن‌کردن هر کمپین اضافه کنید",
    ["دامنهٔ اعمال", "کلیدواژه‌های منفی", "دلیل"],
    negatives,
    col_widths=[20, 52, 34],
    note="لیست منفی را از روز اول کامل اضافه کنید — بزرگ‌ترین عامل هدررفت بودجهٔ ادز کمپین‌های جدید، منفی‌های ناقص است.",
)

# ═══════════════ Sheet 7: برنامه ۶ ماهه ═══════════════
plan = [
    ["ماه ۱", "انتشار ۵۳ مقالهٔ v54 (۳/روز) + ۱۰۰ صفحهٔ شهر ایندکس", "ثبت GSC برای همهٔ صفحات؛ درخواست ایندکس صفحات P0", "ایندکس ۹۵٪+ صفحات؛ شروع رتبهٔ ۳۰-۶۰ کلیدواژه‌های P0"],
    ["ماه ۲", "شروع ادز C1+C2؛ نظرات گوگل فعال (ستاره‌ها)؛ ۱۰ نظرات مشتری واقعی", "بهینهٔ CTR تایتل‌ها با GSC monitor؛ پست هفتگی GBP", "رتبهٔ ۱۵-۳۰ کلیدواژه‌های P0؛ CPL < ۱۲۰ هزار تومان"],
    ["ماه ۳", "ادز C3+C4 روشن؛ بازنویسی صفحات رتبهٔ ۸-۲۵ (چرخهٔ ۲۸روزه)", "لینک‌سازی: ۱۰ لینک از سایت‌های صنفی اجاره", "صفحهٔ اول برای ۵ کلیدواژهٔ P0؛ CPL < ۹۰"],
    ["ماه ۴", "صفحات شهر T2/T3 تقویت لینک داخلی؛ ویدیوهای آپارات از ۵ پیلار", "Digital PR: گزارش آماری صنعت اجاره + انتشار در رسانه‌ها", "رتبهٔ ۱-۳ برای کلیدواژه‌های شهرهای T3/T4"],
    ["ماه ۵", "مقایسه‌های عمیق با رقبا (صفحات /compare)؛ سیگنال‌های موجودیت (sameAs)", "بهینه‌سازی GEO/AI — llms.txt و پاسخ‌های AI", "جمع‌کردن Local Pack در شهرهای کلیدی"],
    ["ماه ۶", "بازبینی کل: حذف محتوای بی‌بازدید؛ تقویت برندگان", "تصمیم ادز: مقیاس یا بازتنظیم", "۳۰+ کلیدواژه در صفحهٔ اول؛ ۱۰+ کلیدواژهٔ P0 رتبهٔ ۱-۳"],
]
build_sheet(
    wb.create_sheet("برنامه ۶ ماهه"),
    "نقشهٔ راه سئو + ادز — از امروز تا رتبهٔ ۱ (پیش‌بینی صادقانه)",
    ["ماه", "اقدامات محتوا/فنی", "اقدامات لینک/تبلیغ", "معیار موفقیت"],
    plan,
    col_widths=[8, 46, 40, 40],
    note="پیش‌بینی‌ها بر اساس سرعت ایندکس عادی و رقابت متوسطِ کلیدواژه‌های «نرم افزار اجاره» است؛ در نیچ‌های شهرهای کوچک، رتبهٔ ۱ معمولاً در ۲-۳ ماه می‌آید.",
)

wb.properties.creator = "Z.ai"
out = "/home/z/my-project/upload/سئو-و-گوگل-ادز-RentalOS-1405.xlsx"
wb.save(out)
print("saved:", out)
