> **نسخهٔ جاری: Rev H.** مبنای جرم، محاسبات و تغییرات فعلی در [بازبینی ویرایش H](reviews/REV_H_REVIEW_FA.md) است. توضیحات نسخه‌های قدیمی در ادامه، سوابق تاریخی‌اند.

# بررسی ویرایش C — ۲۰۲۶/۱۰/۱۳

- مدل پایتون: ۴۶ مجموعهٔ قابل انتخاب، ۱۰۳۱ جزء گرافیکی.
- چهار آزمون هندسه گذشت: ابعاد اصلی و مساحت مرجع، اندیس و مختصات متناهی شبکه‌ها، تقارن بال و تطابق مبنای پنل‌ها.
- بررسی نحوی JavaScript گذشت.
- آزمون‌های مدل پرواز گذشت: فرود با توان صفر، نزول با توان ۲۰۰ W، ادامهٔ پرواز با ۲۸۰ W، برخاستن مدل با ۳۵۰ W، افزایش رانش با توان، همگرایی گام زمانی و نبود غلتش روی زمین.
- سناریوی ۱۲۰ ثانیه‌ای با ۲۸۰ W، شروع از ارتفاع ۵ متر و سرعت ۳۱ km/h: ارتفاع نهایی ۷٫۱۵۷ متر، سرعت نهایی ۸٫۶۱۱ m/s.
- سناریوی شروع زمینی با ۳۵۰ W در ۱۲۰ ثانیه: مسافت طی‌شدهٔ کل ۹۵۶٫۱۴ متر، ارتفاع نهایی ۷٫۴۶۷ متر. این مسافت کل سناریو است، نه طول دویدن روی باند.
- نمای کلی و نزدیک انتقال نیرو، حرکت آدمک، محیط فرودگاهی، نمایش HUD، توقف موقت و دوربین‌های بیرونی و کابین در مرورگر بازبینی شدند.
- در تعامل‌های بررسی‌شده خطا یا هشدار کنسول مرورگر مشاهده نشد.

این بررسی صحت اجرای نرم‌افزار و سازگاری داخلی مدل را بررسی می‌کند؛ اعتبارسنجی آزمایشگاهی آیرودینامیک، سازه، ارگونومی و هواپیمای واقعی نیست. فرض‌ها و موارد باز در DESIGN_NOTES_FA.md ثبت شده‌اند. X-Plane طبق درخواست کاربر خارج از دامنهٔ این تحویل است.

پس از اصلاح ابزارهای کابین، چهار آزمون هندسه و بررسی نحوی JavaScript دوباره گذشتند. جرم ۲۵۰ گرم مجموعهٔ ابزار، هدف طراحی است و اندازه‌گیری سخت‌افزاری نشده است.

## بررسی ویرایش D

هشت آزمون پایتون هندسه و جرم گذشتند: پوشش همهٔ اجزا، عدم دوباره‌شماری بال و دم، بسته‌شدن جمع بودجه، تبدیل CG زیر انتقال مختصات و تناسب جرم شفت با طول. بررسی نحوی JavaScript موفق بود. کارت مشخصات بال و شفت، نام‌های جدید و پنجرهٔ CG در مرورگر و نمای باریک بررسی شدند؛ خطای کنسول مشاهده نشد. مسیر دانلود مرورگر در محیط آزمون رویداد قابل تأیید برنگرداند؛ جدول CSV مستقل همراه بسته ارائه شده است.

## Rev E — 2026-10-13

- Nine Python geometry/mass tests passed, including a regression check that boom/portal rods clear the current pilot head and torso volumes. This is not complete anthropometric or dynamic clearance verification.
- Persian/English switching, persisted English on reload, Persian restoration and English mass-balance dialog verified in the live browser.
- Narrow browser layout gives the 3D viewport a dedicated 520 px height with vertical scrolling instead of allowing controls to cover the aircraft.
- Takeoff sensitivity calculation distinguishes reference ground-run results from analytic variants; no alternative-mass ground-run claim is made with the fixed-speed controller.
- Portal mass and centroid remain preliminary allocations and require engineering recalculation.

## Rev F — design study

Nine Python tests and existing flight tests pass. `static/test-design-study.mjs` also verifies exact Rev E baseline parity at four powers; scenario isolation; mass, CG and efficiency trends; zero-power ground run; timestep convergence; bounds; and missing/negative quote handling. See `reviews/design-study-results.json` and `reviews/REV_F_REVIEW_FA.md` for results and limitations. Live browser checks covered both languages, the plot, applying 112 kg to airport physics, restoring the baseline, the added rudder assembly and resetting quotes on material changes. No structural, rudder-authority, BEM or stability validation is claimed.

## Rev G — forward propeller option

13 Python geometry/mass/layout tests passed. Existing design-study regression tests passed. New layout-study tests verify selected-layout mass/CG, opposite prop-mass CG trends, and runway calculation using the selected mass. Front support rods lie behind the propeller plane; rest-pose pilot rod clearance was sampled, but full dynamic clearance is not validated. Live UI checks covered geometry selection, support visibility, bilingual labels, mass dialog, study baseline and applying 91.49 kg to airport flight. See reviews/REV_G_REVIEW_FA.md.
