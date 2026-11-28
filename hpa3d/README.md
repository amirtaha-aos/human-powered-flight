> **Historical revision log.** For the current course-project overview and setup, see [the repository README](../README.md). Earlier geometry, status and deployment notes below describe their dated revisions.

> **نسخهٔ جاری: Rev H.** مبنای جرم، محاسبات و تغییرات فعلی در [بازبینی ویرایش H](reviews/REV_H_REVIEW_FA.md) است. توضیحات نسخه‌های قدیمی در ادامه، سوابق تاریخی‌اند.

# Human-Powered Aircraft Design — ویرایش D

وب‌اپ فارسی سه‌بعدی Human-Powered Aircraft با ۴۶ مجموعهٔ قابل انتخاب و بیش از هزار جزء گرافیکی؛ ساخت هندسه با پایتون، نمایش با Three.js و فونت B Nazanin.

## اجرا

پوشهٔ ZIP را کامل استخراج کنید. پایتون ۳٫۹ یا جدیدتر کافی است؛ نصب بسته با pip و اتصال اینترنت لازم نیست.

```bash
python3 app.py
```

در ویندوز `Run.bat` یا `py app.py` و در مک `Run.command` را اجرا کنید. مرورگر روی http://127.0.0.1:8765 باز می‌شود. برای خروج در ترمینال Ctrl+C بزنید. اگر پورت اشغال است:

```bash
python3 app.py --port 8766
```

## سه محیط کار

- **میز مونتاژ:** چرخاندن مدل، باز و بسته‌کردن مجموعه، انتخاب و جداسازی مستقل قطعات، نمایش تکی، مشخصات و ابعاد، پوسته/نیمه‌شفاف/اسکلت و ذخیرهٔ تصویر.
- **اجزای انتقال نیرو:** دو مرحله تسمه، محور واسط، جفت مخروطی، شفت سه‌تکه، دو کوپلینگ، یاتاقان‌ها و ملخ. دکمهٔ «نمای نزدیک رکاب و گیربکس» جزئیات را بزرگ می‌کند. آدمک متناسب با حرکت رکاب پا می‌زند؛ دور ورودی ۴۰ تا ۱۲۰ و نسبت کل ۲٫۳۰ است. حرکت آهسته تنها سرعت نمایش را به ۰٫۳ برابر کاهش می‌دهد.
- **پرواز در فرودگاه:** باند، آشیانه‌ها، برج و چراغ‌ها؛ شروع از باند یا شروع در هوا، توقف موقت، تنظیم توان، گردش و ارتفاع هدف، دوربین تعقیب/کنار/کابین و خروجی CSV. «شروع در هوا» حرکت را بلافاصله آغاز می‌کند. نشانگرهای HUD داده‌های مدل را نشان می‌دهند؛ داخل کابین دو ابزار عقربه‌ای سرعت و دور رکاب دیده می‌شود؛ عقربه‌ها از دادهٔ شبیه‌ساز حرکت می‌گیرند.

کشیدن ماوس برای چرخش، اسکرول برای زوم و کلیک راست و کشیدن برای جابه‌جایی است. کلید E مونتاژ را باز/بسته، R بازنشانی و Escape انتخاب را لغو می‌کند.

ابزار کابین به دو نشانگر عقربه‌ای ۵۷ و ۴۸ میلی‌متری روی پایهٔ ۱۵۰×۷۸ میلی‌متری کاهش یافته است. هدف وزن نصب‌شده با حسگر، شلنگ و پایه ۲۵۰ گرم است؛ تنها جرم مرجع سرعت‌سنج ۹۰ گرم از سند سازنده است و سایر موارد بودجهٔ طراحی‌اند. جزئیات در DESIGN_NOTES_FA.md آمده است.

## هندسه و مرز اعتبار

دهانه ۲۴ متر، مساحت ۱۹٫۲ مترمربع، طول ۷٫۷۵ متر، قطر ملخ ۲٫۷۲ متر، جرم هدف پرواز ۹۲ کیلوگرم. کانتور بال از UIUC FX 76-MP-140 و مقطع پره از Clark Y است؛ توزیع وتر و پیچش پره پیشنهادی است و بهینه‌سازی آیرودینامیکی تأییدشده ندارد.

مکانیزم دو تسمه با استفاده از مقالهٔ Piotrowski و همکاران (2024)، DOI: https://doi.org/10.3390/app14198694 توسعه یافته است. تعداد دندانه‌ها، گیربکس، ابعاد شفت‌ها و یاتاقان‌ها پیشنهاد HPA-24 هستند، نه نقشهٔ ساخت استخراج‌شده از مقاله. تفکیک منابع، ابعاد، محاسبات گشتاور و کشش تسمه و موارد باز در **DESIGN_NOTES_FA.md** آمده است.

پرواز، شبیه‌سازی آموزشی نقطه‌جرمی با هدایت خودکار و فرض‌های آیرودینامیکی ثابت است. تحلیل ۶ درجه آزادی، انعطاف سازه و تأیید ایمنی یا قابلیت پرواز واقعی نیست. توان و دور رکاب ورودی‌های مستقل‌اند. جرم انتقال نیرو پس از اضافه‌شدن قطعات هنوز بسته نشده است. مدل کابین و آدمک برای جانمایی مفهومی است و ارگونومی/تداخل‌ها باید در CAD تفصیلی بازبینی شوند. دوربین کابین کمی از خط مرکزی فاصله دارد تا دید سازه بهتر باشد.

کار X-Plane فعلاً متوقف است و جزو این بسته نیست. گزارش Word/PDF ویرایش B قبلی با تغییرات C به‌روزرسانی نشده است.

## ساختار و آزمون

- `app.py`: سرور محلی پایتون
- `model.py` و `drivetrain.py`: هندسه و داده‌های اجزا
- `static/app.js`: نمایش و انیمیشن
- `static/airport.js`: محیط فرودگاه
- `static/flight-physics.mjs`: مدل آموزشی پرواز
- `data/`: مختصات مقاطع بال و ملخ
- `DESIGN_NOTES_FA.md`: یادداشت‌های مهندسی و فرض‌ها
- `VALIDATION.md`: نتایج آزمون و حدود آن

```bash
python3 -m unittest test_model.py
node static/test-flight.mjs
```

Node فقط برای اجرای آزمون توسعه لازم است. Three.js نسخهٔ 0.180.0 با مجوز MIT در پروژه بسته‌بندی شده؛ متن مجوز در `static/vendor/LICENSE-three.txt` است.

مختصات مقاطع: https://m-selig.ae.illinois.edu/ads/coord/fx76mp140.dat و https://m-selig.ae.illinois.edu/ads/coord/clarky.dat

## تغییرات ویرایش D

کارت شناور روی مدل و فهرست در دو بخش مونتاژ و انتقال نیرو، نام، جرم، مبنای جرم، ابعاد و متریال پیشنهادی را نشان می‌دهد. با صفحه‌کلید نیز روی نام قطعات حرکت کنید. پنجرهٔ «جرم و مرکز جرم» جمع جرم، تجاوز از بودجهٔ انتقال نیرو، حساسیت به وزن خلبان و جرم‌های بی‌جانمایی را نمایش می‌دهد. فایل mass_properties.py تنها منبع این داده‌هاست؛ وزن‌های هدف و برآورد هندسی از وزن واقعی تفکیک شده‌اند.

جدول CG هنوز تأیید پرواز نیست. راهنمای تفصیلی در DESIGN_NOTES_FA.md آمده و CSV جرم/متریال همراه برنامه موجود است. تست‌ها: `python3 -m unittest test_model.py test_mass_properties.py`.

## تغییرات ویرایش E

فونت رابط Vazirmatn (نسخهٔ 33.003، مجوز SIL OFL) به‌صورت محلی بارگذاری می‌شود. انتخاب فارسی/English در بالای برنامه، جهت رابط، متن اجزا، جزئیات و پنجرهٔ جرم را تغییر می‌دهد و در مرورگر ذخیره می‌شود. پایهٔ مرکزی متداخل با سر آدمک به یک قاب جانبی تبدیل شده؛ جرم و مقاومت این قاب همچنان نیازمند بازطراحی تفصیلی است. برای پرسش برخاست مستقل با رکاب، `TAKEOFF_REVIEW_FA.md` و داده‌های `takeoff_review.json` را ببینید.

## تغییرات ویرایش F — آزمایش تصمیم‌های طراحی

دکمهٔ «آزمایش تصمیم‌های طراحی» کنار میز مونتاژ، مقایسهٔ فرض‌های جرم خلبان، توان، ملخ، کنترل‌ها، بال و وینگلت را باز می‌کند. ورودی‌ها و نمودار توان در دو زبان موجودند. نتیجه را می‌توان با دکمهٔ مشخص به مدل پرواز فرودگاه اعمال کرد یا به مرجع برگرداند. هندسه و انیمیشن مکانیزم سه‌بعدی همچنان مرجع است؛ تغییر قطر/نسبت انتقال، طراحی هندسهٔ جدید تولید نمی‌کند. جدول جرم اصلی نیز مرجع باقی می‌ماند؛ CG هر سناریو در پنجرهٔ آزمایش نمایش داده می‌شود.

مسیر پیشنهادی دو کابل رادر، قرقره‌های راهنما و اهرم به‌عنوان مجموعهٔ قابل‌انتخاب افزوده شد؛ بودجهٔ ۸۰۰ g کنترل‌ها به ۵۰۰ g دسته‌ها و سایر کنترل‌ها و ۳۰۰ g مسیر رادر تقسیم شد. این تقسیم جرم، تأیید طراحی مکانیزم نیست. وزن کل مرجع عوض نشده، اما CG با جانمایی جدید دوباره حساب می‌شود.

قیمت‌ها ورودی استعلام کاربر هستند؛ خانهٔ خالی نامعلوم می‌ماند. تغییر جنس یا واحد پول، قیمت‌های قبلی را پاک می‌کند تا با گزینهٔ جدید اشتباه نشوند. استعلام به‌صورت خودکار جرم، مقاومت یا راندمان را تعیین نمی‌کند. برای نگهداری ورودی‌ها و نتایج، خروجی JSON بگیرید؛ سناریوها با بارگذاری مجدد صفحه به مرجع برمی‌گردند.

آزمون‌های عددی: `node static/test-design-study.mjs`؛ جزئیات در `reviews/REV_F_REVIEW_FA.md`. جدول جدید جرم: `HPA24_RevF_mass_materials.csv`. یادداشت برخاست و فایل‌های Rev D/E قبلی، اسناد تاریخی‌اند.

## ویرایش G — انتخاب ملخ جلو یا عقب

زیر نوار بخش‌ها، «آرایش ملخ» را انتخاب کنید. گزینهٔ جلو با نشانی `http://127.0.0.1:8765/?layout=tractor` باز می‌شود؛ عقب با `?layout=pusher`. انتخاب آرایش صفحه را از نو بارگذاری می‌کند و سناریوی موقت را بازنشانی می‌کند؛ زبان حفظ می‌شود.

در جلو: ملخ x=−۰٫۴ و z=۱٫۸۵ m، شفت طولی ۲٫۲۳۵ m، سه یاتاقان طولی، یک کوپلینگ و پایهٔ فرضی ۵۰۰ g. تیر دم باربر حذف نشده است. خروجی گیربکس رو به جلو است. تعداد تکیه‌گاه‌ها و جهت چرخش/دندانه‌های گیربکس باید در طراحی تفصیلی تأیید شوند. آرایش مرجع عقب مستقل حفظ شده است.

جدول جرم، کارت اجزا، بخش آزمایش و مدل پرواز از آرایش انتخاب‌شده استفاده می‌کنند. با افزایش جرم ملخ جلو، CG جلو می‌رود؛ در عقب، عقب می‌رود. بخش آزمایش نسبت به مرجع همان آرایش مقایسه می‌کند. تغییر قطر و راندمان در آزمایش همچنان فقط محاسباتی است.

جزئیات و حدود در `reviews/REV_G_REVIEW_FA.md`. آزمون‌ها: `python3 -m unittest test_model.py test_mass_properties.py test_layouts.py` و `node static/test-layout-study.mjs`. جداول جرم مستقل در فایل‌های `HPA24_RevG_pusher_mass.csv` و `HPA24_RevG_tractor_mass.csv` هستند.


## I.1 — Three-dimensional aerodynamic comparison

Open **تحلیل جریان سه‌بعدی / 3D flow analysis** for a paired lifting-line and prescribed actuator-wake study. Common-mass/CG and current-layout comparisons, static trim, spanwise loading, mesh refinement, editable assumptions and JSON export are included. This is a verified low-order implementation, not validated viscous CFD. See `reviews/AERODYNAMICS_I1.md`. Run `python3 export_aero_geometry.py` after geometry edits and `node static/test-aero.mjs` for numerical verification. The Desktop launcher uses `-B` to avoid changing its signed bundle with Python bytecode.


## I.2 — Continuity and pod boundary correction

The flow viewer now includes axial/radial streamfunction induction, a one-way interior-source potential correction on the actual pod stations, adaptive RK4 trajectories with surface exclusion, a speed slice, and independent boundary residual reporting. It remains a low-order approximation, not viscous CFD. See `reviews/FLOW_I2.md`; run `node static/test-flow.mjs`. The Engineering Review screen and launcher entry have been removed.


### Flight review N

Airport flight and Design study now use the trimmed mass/CG/wire-drag baseline from Flight sizing through `flight-scenario.mjs` and shared `flight-loads.mjs`. The elevator remains a declared quasi-steady response; no pitch inertia, measured stability derivatives or post-stall dynamics are supplied. Invalid aerodynamic states and ground contact terminate the run.

Verification: 26 Python unit tests, 10 JavaScript suites, including 25 new numerical groups and 20 current-layout/pilot/power scenarios. Run `node static/test-flight-review.mjs` after exporting current models. Results: `reviews/revN-flight-verification.json`. Browser QA covered desktop/mobile dimensions, both layouts/languages and manual/assisted control. Module, worker and entry URLs receive one content-based build ID in `export_web.py`.

Detailed Persian review and limits: `../output/hpa_flight_review/Flight_Review_FA.md`. Production Rev N was deployed and browser-checked. These tests verify implementation, not the physical aircraft.


### Revision O — coupled concept refinement

The default viewer now opens an explicitly unvalidated 32 m / 28 m² candidate. `?design=baseline` retains the 24 m reference. `refinement.html` compares both geometries within each propeller layout, including actual wing/spar/cable mass estimates, unchanged aerodynamic/material assumptions, trim, combined bending and axial stress, elastic brace stretch, finite CP/W′ launch trials and sensitivities. The candidate does not meet the 90%-CP cruise target and is not flight-ready.

The selected single brace moves from 50% to 65% of each semi-span, with a 3.5 mm cable and a 0.8 mm equivalent tube wall. This is a beam-screen design input, not a qualified laminate or cable selection. Manufacturing, joints, negative loading, lateral buckling, torsion, flutter and pilot/propeller measurements remain open. Unknown mass and its CG uncertainty are preserved. Cost items are updated and require new quotations.

Corrections: rounded-tip spar changes now affect mass; wire replacement removes the original wire moment before adding the new one; combined compression is included in the stress screen; a ground-contact stop is no longer overwritten by the runway-boundary check. Geometry and mass are shared with the viewer, flight configuration, flow geometry and workshop. Flow clipping and seed locations scale to span. The beam charts use the same limit-load trim as the sizing table.

Verification: `test_refinement.py` and `static/test-refinement.mjs` cover both layouts, part/BOM sums, geometry scaling, preservation of pilot/control clearance, mass and CG parity, unchanged assumptions, load equilibrium, cable compatibility, fatigue energy, time-step convergence, event priority, flow extent and surface masking. Existing suites remain in use. These are numerical/software checks, not physical aircraft validation.
