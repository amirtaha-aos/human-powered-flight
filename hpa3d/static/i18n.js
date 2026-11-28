// Local dictionaries; no network or automatic translation service.
let language='fa';try{language=localStorage.getItem('hpa-language')==='en'?'en':'fa';}catch{}
export const getLanguage=()=>language;
const translations=new Map();
export function addTranslations(pairs){for(const [a,b] of pairs)translations.set(a,b);}
export function setLanguage(value){language=value==='en'?'en':'fa';document.documentElement.lang=language;document.documentElement.dir=language==='fa'?'rtl':'ltr';try{localStorage.setItem('hpa-language',language);}catch{}}
export function number(value){return Number(value).toLocaleString(language==='fa'?'fa-IR':'en-US');}
function latin(s){return s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replaceAll('٫','.').replaceAll('٬',',');}
export function t(text){if(language==='fa'||typeof text!=='string')return text;const key=text.trim();if(translations.has(key))return text.replace(key,translations.get(key));
 let out=latin(text);
 const show=text.match(/^نمایش \/ پنهان‌کردن (.+)$/);if(show)return 'Show / hide '+t(show[1]);
 const panel=out.match(/^پنل (\d+) بال (راست|چپ)$/);if(panel)return `${panel[2]==='راست'?'Right':'Left'} wing panel ${panel[1]}`;
 const shaft=out.match(/^شفت طولی قطعهٔ (\d+)$/);if(shaft)return 'Torque tube '+shaft[1];
 const bearing=out.match(/^یاتاقان (\d+)$/);if(bearing)return 'Bearing '+bearing[1];
 const coupling=out.match(/^کوپلینگ (\d+)$/);if(coupling)return 'Coupling '+coupling[1];
 for(const [a,b] of [[' متر از دماغه',' m aft of nose'],[' کیلوگرم',' kg'],[' گرم',' g'],['میلی‌متر','mm'],['مترمربع','m²'],['دهانهٔ','Span'],['اختلاف ارتفاع','Height difference'],['قطر پیشنهادی','proposed diameter'],['تغییر جهت محور','Axis turn'],['طول','Length'],['قطر','Diameter'],['ارتفاع','Height'],['مساحت','Area'],[' تا ',' to ']])out=out.replaceAll(a,b);
 return out;
}
const originals=new WeakMap(),attributes=new WeakMap();
export function localizeTree(root=document.body){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
 while(node=walk.nextNode()){
  if(node.parentElement?.closest('script,style,[data-no-translate]'))continue;
  let record=originals.get(node);if(!record||node.nodeValue!==record.last)record={source:node.nodeValue};
  const value=t(record.source);if(node.nodeValue!==value)node.nodeValue=value;record.last=value;originals.set(node,record);
 }
 for(const el of [root,...root.querySelectorAll('[title],[aria-label],[placeholder]')]){
  if(!el.getAttribute)continue;let data=attributes.get(el)||{};
  for(const a of ['title','aria-label','placeholder']){if(!el.hasAttribute(a))continue;let r=data[a];if(!r||el.getAttribute(a)!==r.last)r={source:el.getAttribute(a)};r.last=t(r.source);el.setAttribute(a,r.last);data[a]=r;}attributes.set(el,data);
 }
}
addTranslations([
['راهنما','Help'],['ذخیرهٔ تصویر','Save image'],['محیط کار','Workspace'],['میز مونتاژ','Assembly'],['اجزای انتقال نیرو','Powertrain components'],['پرواز در فرودگاه','Airport flight'],['دید داخل کابین','Cockpit view'],['جرم و مرکز جرم','Mass & balance'],['نمای سه‌بعدی هواپیما','3D aircraft view'],['کاوش در اجزای هواپیما','Explore Every Component'],['مدل را بچرخانید. ساختار را کشف کنید.','Rotate the model. Explore its structure.'],['زاویهٔ دید','View angle'],['نمای سه‌ربع','Perspective view'],['سه‌ربع','Perspective'],['بالا','Top'],['کنار','Side'],['روبه‌رو','Front'],['نمای کامل','Fit model'],['بازنشانی همه','Reset all'],['توان انسان، در مسیر حرکت.','Human power in motion.'],['۲ تسمه · نسبت ۲٫۳۰ · شفت داخلی سه‌تکه','2 belts · 2.30 ratio · three-piece internal shaft'],['نمای نزدیک رکاب و گیربکس','Crank & gearbox close-up'],['آمادهٔ حرکت','Ready'],['مدل نقطه‌جرمی و جو آرام؛ محاسبهٔ آموزشی، بدون تحلیل پایداری و انعطاف سازه.','Educational point-mass model in still air; stability and structural flexibility are not simulated.'],['توان رکاب','Pedal power'],['گردش','Bank'],['زاویه گردش','Bank angle'],['ارتفاع هدف','Target altitude'],['شروع حرکت','Start'],['شروع از باند','Start on runway'],['شروع در هوا','Start airborne'],['تعقیب','Chase'],['کابین','Cockpit'],['مونتاژ کامل','Assembled'],['نمای بازشده','Exploded view'],['مقیاس هندسی واقعی','Full-scale geometry'],['واحد: متر','Units: metres'],['از مونتاژ تا نمای بازشده','Assembly to exploded view'],['بسته','Assembled'],['باز','Exploded'],['میزان بازشدن مونتاژ','Explosion amount'],['بازکردن مونتاژ','Explode'],['بستن مونتاژ','Assemble'],['پخش باز و بسته‌شدن خودکار','Animate assembly'],['کشیدن: چرخش','Drag: orbit'],['اسکرول: زوم','Scroll: zoom'],['در حال ساخت مدل سه‌بعدی','Building the 3D model'],['اجزای هواپیما','Aircraft parts'],['جست‌وجوی قطعه…','Search parts…'],['جست‌وجوی قطعه','Search parts'],['پوسته','Surface'],['نیمه‌شفاف','X-ray'],['اسکلت','Structure'],['جزئیات هر قطعه، یک کلیک دورتر','Select a part to explore'],['روی مدل یا نام قطعه کلیک کنید.','Click the model or a part name.'],['دور رکاب / ملخ','Crank / prop RPM'],['دور رکاب','Crank RPM'],['حرکت آهستهٔ مکانیزم ×۰٫۳','Slow motion ×0.3'],['نمایش آدمک','Show pilot'],['حرکت رکاب و انتقال نیرو','Animate powertrain'],['اندازه‌های اصلی','Main dimensions'],['شبکهٔ زمین','Ground grid'],['چرخش دوربین','Orbit camera'],['مدل مفهومی مرحلهٔ اول','Stage-one concept model'],['دربارهٔ مدل','About this model'],['بستن','Close'],['دریافت جدول وزن و متریال CSV','Download mass & materials CSV'],['بال اصلی','Wing'],['سطوح کنترل','Controls'],['بدنه و سازه','Airframe'],['مجموعهٔ دم','Empennage'],['پیشرانش انسانی','Human powertrain'],['ابعاد','Dimensions'],['متریال پیشنهادی','Proposed material'],['هدف طراحی','Design target'],['جرم هدف','Target mass'],['برآورد هندسی','Geometry estimate'],['فرض مرجع','Reference assumption'],['مبنای جرم','Mass basis'],['مرکز جرم فرضی x','Assumed CG x'],['جداکردن','Detach'],['وصل‌کردن','Attach'],['نمایش تکی','Isolate'],['نمایش همه','Show all'],['تمرکز','Focus'],['جرم کل این مجموعه؛ قطعات ریز دوباره جمع نمی‌شوند.','Assembly mass; small items are not counted twice.'],['همهٔ اجزا به حالت اولیه برگشتند','All parts reset'],['تصویر سه‌بعدی ذخیره شد','3D image saved'],['دو تسمه ← چرخ‌دندهٔ مخروطی ← شفت ← ملخ','Two belts → bevel gears → shaft → propeller'],['توقف موقت','Pause'],['ادامهٔ پرواز','Resume flight'],['خروج از محدودهٔ باند','Runway excursion'],['تماس با زمین','Ground contact'],['هشدار سرعت کم','Low airspeed'],['پرواز · هدایت خودکار آموزشی','Flight · educational autopilot'],['شتاب‌گیری روی باند','Runway acceleration'],['نمایش سه‌بعدی بارگذاری نشد','3D view failed to load'],['صفحه را در مرورگر به‌روز با WebGL باز کنید.','Open in a current browser with WebGL.'],['قطعه‌ای پیدا نشد.','No matching parts.'],
['یک میز مونتاژ، در مرورگر شما.','An assembly studio in your browser.'],['چرخش و زوم','Orbit and zoom'],['با کشیدن ماوس دور مدل بچرخید؛ اسکرول برای زوم و کلیک راست برای جابه‌جایی است.','Drag to orbit, scroll to zoom, and right-drag to pan.'],['باز و بسته‌شدن','Assembly and explosion'],['اسلایدر پایین، تمام اجزا را نرم از هم جدا می‌کند. هر قطعه را هم می‌توانید مستقل جدا، مخفی یا تنها نمایش دهید.','Use the slider to separate the assembly. Parts can also be detached, hidden or isolated individually.'],['دیدن ساختار','Explore the structure'],['حالت اسکلت، پوسته را کنار می‌زند تا ریب‌ها و تیرها دیده شوند. از دکمهٔ تمرکز برای نزدیک‌شدن به قطعه استفاده کنید.','Structure mode reveals ribs and spars. Use Focus to move closer to a selected part.'],['میان‌برها','Shortcuts'],['کلید E: باز و بسته‌کردن · R: بازنشانی · Escape: لغو انتخاب','E: explode/assemble · R: reset · Escape: clear selection'],['هندسهٔ اصلی از گزارش ویرایش B و انتقال نیرو ویرایش C با اقتباس از مقالهٔ Piotrowski 2024 است. دو تسمه با گام ۱۱ و کرانک ۱۷۲٫۵ میلی‌متر از مقاله؛ پولی‌ها، گیربکس و شفت‌ها انتخاب پیشنهادی HPA-24 هستند. اتصالات ریز، ضخامت‌ها، مقطع دم و شکل پره‌ها نمایشی‌اند؛ این نمایشگر مدل ساخت نهایی نیست.','Main geometry follows report B; powertrain C adapts Piotrowski (2024). Belt pitch 11 mm and crank length 172.5 mm follow the paper. Pulleys, gearbox and shafts are proposed HPA-24 choices. Small fittings, thicknesses, tail sections and blade design are conceptual, not manufacturing CAD.'],
['مرکز جرمِ مجاز هنوز تعیین نشده است. جانمایی، تریم، پایداری طولی، مقاومت و آزمون‌های واقعی باید بررسی شوند؛ این اعداد مجوز ساخت یا پرواز نیستند.','Approved CG limits are not established. Packaging, trim, stability, strength and physical testing remain open; these values do not approve construction or flight.'],['برآورد اولیه · بودجه و محدودهٔ مجاز CG هنوز بسته نشده‌اند','Preliminary estimate · mass budget and approved CG limits remain open'],['جرم اجزای خالیِ تخصیص‌یافته','Allocated empty mass'],['هدف جرم پرواز با خلبان ۶۰ kg','Flight mass target · 60 kg pilot'],['ذخیرهٔ خالیِ بدون جانمایی','Unlocated empty-mass reserve'],['تجهیزات با محل نامعلوم','Unlocated equipment'],['مرکز جرم در محور طولی','Longitudinal centre of gravity'],['بازهٔ ناشی از محل نامعلوم جرم‌ها، نه محدودهٔ مجاز پرواز','Unlocated-mass sensitivity, not approved CG limits'],['دماغه · ۰ m','Nose · 0 m'],['دم · ۷٫۷۵ m','Tail · 7.75 m'],['خلبان','Pilot'],['جرم کل','Total mass'],['بازهٔ احتمالی xCG','xCG sensitivity range'],['مبدأ x دماغه است. مرکز جرم هر قطعه فرض جانمایی است؛ بازکردن مونتاژ یا مخفی‌کردن قطعات این محاسبه را تغییر نمی‌دهد. جنس‌های پیشنهادشده نیازمند تعیین لایه‌چینی، ضخامت و آزمون مقاومت هستند.','The x datum is the nose. Each part centroid is a packaging assumption. Exploding or hiding parts does not change this calculation. Proposed materials still require layup, thickness and strength verification.']
]);
addTranslations([['کیلوگرم','kg'],['گرم','g'],['تا','to'],['بدون نتیجه','No results']]);

addTranslations([
['آزمایش تصمیم‌های طراحی','Design study'],
['این جدول برای مدل مرجع است؛ نتایج سناریو در بخش آزمایش طراحی نمایش داده می‌شوند.','This ledger describes the reference model. Scenario results appear in Design study.']
]);

addTranslations([['آرایش ملخ','Propeller layout'],['ملخ عقب · مرجع','Rear · baseline'],['ملخ جلو · آزمایشی','Front · experimental']]);

addTranslations([['طراحی برای پرواز','Flight sizing']]);

addTranslations([['این نمایش پرواز از مدل آموزشی استفاده می‌کند؛ ارزیابی تریم، پسا و سازه در بخش «طراحی برای پرواز» است.','This flight display uses an educational model. See Flight sizing for trim, drag and structural assessment.']]);

addTranslations([
 ['کنترل ارتفاع','Pitch control'],['کمک‌خلبان آموزشی','Educational assistance'],['الویتور دستی','Manual elevator'],['الویتور','Elevator'],['زاویه الویتور','Elevator angle'],['آزمایش الویتور','Elevator preview'],['مثبت: دسته عقب، لبهٔ فرار بالا','Positive: stick aft, trailing-edge up'],['پرواز · کنترل دستی الویتور','Flight · manual elevator']
]);

addTranslations([['خارج از دامنهٔ معتبر مدل','Outside model validity'],['پایان بازهٔ محاسبه','Calculation horizon reached']]);

addTranslations([["نسخهٔ طرح","Design revision"],["مرجع ۲۴ متری","24 m baseline"],["اصلاح‌شده O · ۳۲ متر","Refined O · 32 m"],["نتیجهٔ اصلاحات","Refinement results"]]);

addTranslations([['مدیریت تیم','Team management']]);
