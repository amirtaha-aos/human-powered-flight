# مطالعهٔ مستقل مدت پرواز HPA

این بسته شامل گزارش فارسی خودبسنده، ۸ نمودار علمی، داده‌های JSON و کدهای محاسبه است. پنل اصلی تغییر نکرده است. گزارش اصلی را از `HPA_Endurance_Assessment_FA.html` بخوانید؛ فونت B Nazanin، Vazirmatn و نمودارها داخل آن قرار دارند.

## نتیجه

مدت واقعی هنوز تأیید نشده است. در سناریوی مشخصِ ملخ عقب، جرم 117.63 kg، بال 32 m / 28 m²، ملخ 2.72 m، هوای سطح دریا 15°C، سرعت 8 m/s، CP=301 W، W′=12.7 kJ، جریمهٔ نصب 5%، شروع کمکی مفروض و صعود 5 m در 450 W:

- بال صلب: 7.40 دقیقه هوابرد تا کف ذخیرهٔ انتخابی.
- پیچش استاتیکی با G=10 GPa: 4.36 دقیقه.
- پیچش استاتیکی با G=5 GPa: 1.95 دقیقه.

این‌ها سه فرض متفاوت‌اند، نه بازهٔ اطمینان و نه پرواز واقعی ثبت‌شده. پایان زمان، باقی‌ماندن 20% از W′ است؛ مسیر فرود حل نشده است.

گزینهٔ ترکیبی جرم 113.63 kg، نصف پسای سیم و G=10 GPa در 8 m/s به 287.66 W نیاز دارد. در سناریوی افت خطی CP به میزان 10% تا دقیقهٔ 60، زمان تا کف ذخیره حدود 41.75 دقیقه هوابرد است. هدف 30 دقیقه کروز از نظر انرژی پوشش داده می‌شود، اما تخصیص کاهش جرم به قطعات، پایداری، ساخت سازه و آزمون واقعی هنوز بسته نشده است.

## روش اجرا

Python 3.12، NumPy، SciPy و Matplotlib استفاده شده‌اند. ساختار دو پوشهٔ همسایه را حفظ کنید:

```
simulation/
  hpa-measurements-20261016/
  hpa-endurance-20261017/
```

اسکریپت‌ها از `analysis.py` و قطبی‌های مرحلهٔ قبل فقط می‌خوانند. QPROP در پوشهٔ مرحلهٔ جدید اجرا می‌شود. در یک زمان فقط یک محاسبهٔ QPROP اجرا شود، چون qcon.def فایل مشترک همان پوشه است. باینری پیوست، macOS x86_64 است؛ در سیستم دیگر باید حل‌گر رسمی را برای آن سیستم بسازید. وابستگی‌های اجرایی Fortran نیز لازم‌اند.

ترتیب بازتولید در محیط پروژه:

```sh
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-endurance-20261017/scripts/study.py
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-endurance-20261017/scripts/beam_column.py
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-endurance-20261017/scripts/envelope.py
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-endurance-20261017/scripts/candidate.py
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-endurance-20261017/scripts/ground.py
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python simulation/hpa-endurance-20261017/scripts/verify.py
MPLCONFIGDIR=/tmp/hpa-endurance-mpl .venv/bin/python simulation/hpa-endurance-20261017/scripts/charts.py
.venv/bin/python simulation/hpa-endurance-20261017/scripts/report.py
```

دو کنترل hash در verify.py مربوط به محیط اصلی مؤلف‌اند؛ نبودن پوشهٔ hpa3d در یک کپی مستقل، آن کنترل را رد می‌کند و به معنی خطای فیزیکی مدل نیست. تمام کنترل‌ها و جزئیات در results/verification.json ثبت شده‌اند. برای خواندن گزارش هیچ نرم‌افزار محاسباتی لازم نیست.

## داده‌ها

- performance.json / all-cases.json: تریم و بودجهٔ توان با فرض‌های محیطی و نصب.
- torsion.json: پیچش کوپل‌شده؛ دو محل محور الاستیک در سقف تکرار همگرا نشده‌اند و معتبر تلقی نمی‌شوند.
- beam-column.json: همگرایی شبکه، مودها و ضریب کمانش ایده‌آل تیر معادل.
- missions.json: مدت مشروط، ذخیره و حساسیت خلبان؛ horizon_not_endurance_limit هرگز به معنی مدت واقعی قابل پرواز نیست.
- requirements.json: حداقل CP برای هدف‌های کروز 10، 30 و 60 دقیقه به‌اضافهٔ شروع و صعود.
- speed-strategy.json: نقاط سرعت و ارتفاع/توان صعود؛ حالات ردشده فاقد پیش‌بینی مدت‌اند.
- combined-candidate.json: گزینهٔ ترکیبی طراحی.
- ground-screen.json: فقط شتاب زمینی، نه برخاست کامل.
- drivetrain.json: نسبت‌ها و گشتاور؛ نه نقشهٔ ساخت.
- gust-screen.json: پلهٔ عمودی شبه‌پایا با القای ثابت اولیه، نه تحلیل دینامیکی تندباد.

## فرض‌های مهم

CP/W′ و وزن خلبان از میانگین پژوهش گرفته شده‌اند. افت خطی CP فرض حساسیت است و مستقیماً از مقاله استخراج نشده. خواص E/G/تنش مجاز معادل‌اند، لایه‌چینی مشخص نشده. نصف‌کردن پسای سیم به معنی نصف‌کردن سطح مقطع آن نیست. کاهش 4 kg باید خالص و با احتساب جرم هر تقویت یا روکش باشد. مدل فعلی بازیابی W′ را منظور نمی‌کند و در صعود از تقریب شبه‌پایا استفاده می‌کند. هیچ سطح اطمینان آماری برای مدت محاسبه نشده است.
