import {BUILD_COST_DATE,BUILD_DEFAULTS,BUILD_OPTIONS,evaluateBuildCost,buildCostSnapshot} from './build-cost-model.mjs';

const pair=(en,fa)=>({en,fa});
export const BUILD_COPY={
  eyebrow:pair('AIRCRAFT BUILD COST / FOUR MATERIAL ROUTES','هزینهٔ ساخت پرنده / چهار مسیر انتخاب مواد'),
  title:pair('The whole aircraft. Every layer of cost.','هزینهٔ ساخت پرنده؛ از مواد تا تحویل.'),
  intro:pair('We compare four material strategies for an equipped, single-seat pusher aircraft. Our production budget includes the structure, propulsion, controls, landing gear, labour, quality work and a share of factory overhead.','چهار راهبرد انتخاب مواد را برای پرندهٔ تک‌نفرهٔ مجهز با ملخ عقب مقایسه می‌کنیم. بودجهٔ تولید ما سازه، پیشرانش، کنترل‌ها، ارابهٔ فرود، نیروی انسانی، کنترل کیفیت و سهم سربار کارخانه را پوشش می‌دهد.'),
  scope:pair('Basis: repeat production in a European workshop, EUR excluding VAT. These are our budgeting allowances, not supplier quotations. The first prototype and development programme are budgeted separately.','مبنا: ساخت تکراری در کارگاه اروپایی، به یورو و بدون مالیات بر ارزش افزوده. ارقام، برآورد بودجهٔ ما هستند و جای استعلام ساخت را نمی‌گیرند. نمونهٔ نخست و برنامهٔ توسعه بودجهٔ جدا دارند.'),
  choose:pair('Select a material route to see its full breakdown.','برای مشاهدهٔ ریزهزینه‌ها، مسیر انتخاب مواد را انتخاب کنید.'),
  reference:pair('Our reference','مبنای ما'), selected:pair('Selected','انتخاب‌شده'),
  unit:pair('Recurring cost / aircraft','هزینهٔ تکرارشونده / هر پرنده'),
  aircraftEyebrow:pair('AIRCRAFT ONLY / PER-UNIT ESTIMATE','صرفاً خود پرنده / برآورد هر فروند'),
  aircraftTitle:pair('Just the aircraft.','هزینهٔ خودِ پرنده.'),
  aircraftIntro:pair('We separate the materials and parts from direct build labour and the cost of running the business. The figures below use the selected material route and the calculator assumptions.','مواد و قطعات خود پرنده را از دستمزد مستقیم ساخت و هزینهٔ ادارهٔ کسب‌وکار تفکیک می‌کنیم. ارقام زیر با گزینهٔ مواد انتخاب‌شده و فرض‌های محاسبه‌گر هماهنگ‌اند.'),
  aircraftParts:pair('Materials & aircraft parts only','فقط مواد و قطعات خود پرنده'),
  aircraftPartsNote:pair('Airframe + propeller/drivetrain + controls, wheels, seat and instruments.','سازه + ملخ و انتقال نیرو + کنترل‌ها، چرخ‌ها، صندلی و ابزارها.'),
  aircraftLabour:pair('Direct build labour','دستمزد مستقیم ساخت'),
  aircraftLabourNote:pair('Active build hours × loaded hourly rate; includes internal assembly, inspection and rework time.','نفرساعت مستقیم × نرخ کامل ساعتی؛ شامل زمان مونتاژ، بازرسی و دوباره‌کاری داخلی.'),
  aircraftDirect:pair('Direct aircraft build cost','جمع هزینهٔ مستقیم ساخت پرنده'),
  aircraftDirectNote:pair('Materials/parts + active labour + external inspection, preparation and rework.','مواد و قطعات + دستمزد مستقیم + بازرسی، آماده‌سازی و دوباره‌کاری بیرونی.'),
  aircraftPreparation:pair('External inspection, preparation & rework','بازرسی، آماده‌سازی و دوباره‌کاری بیرونی'),
  aircraftSelected:pair('Selected material route','گزینهٔ مواد انتخاب‌شده'),
  aircraftTableTitle:pair('Aircraft-only cost by material route','مقایسهٔ هزینهٔ خود پرنده با مواد مختلف'),
  aircraftMaterial:pair('Material route','گزینهٔ مواد'),
  aircraftBasis:pair('Repeat-build estimate, EUR excluding VAT; not a first-prototype budget or a sales quotation. Direct build cost excludes warranty provision, paid non-productive time, factory overhead, initial investment and development. These figures are contained within the factory totals below; do not add them again.','برآورد ساخت تکراری، به یورو و بدون ارزش افزوده؛ قیمت نمونهٔ نخست یا پیشنهاد فروش نیست. جمع هزینهٔ مستقیم، ذخیرهٔ گارانتی، حقوق زمان غیرمولد، سربار کارخانه، سرمایه‌گذاری اولیه و توسعه را شامل نمی‌شود. این اقلام ساخت در جمع هزینهٔ کارخانهٔ پایین صفحه وجود دارند و نباید دوباره به آن اضافه شوند.'),
  aircraftBridge:pair('Why the factory total is different','اختلاف با جمع هزینهٔ کارخانه از کجاست؟'),
  aircraftOtherLabour:pair('Other paid production time allocated to this unit','سهم حقوق سایر زمان‌های پرداختی تولید'),
  aircraftBridgeNote:pair('The factory view also allocates retained-team paid time beyond direct build hours, warranty and overhead. The materials-and-parts subtotal contains no in-house build labour.','در محاسبهٔ کارخانه، سهم حقوق تیم برای زمان‌های پرداختی فراتر از نفرساعت مستقیم، گارانتی و سربار نیز اضافه می‌شود. رقم مواد و قطعات، دستمزد ساخت در کارگاه ما را شامل نمی‌شود.'),
  units:pair('Deliveries per year','تعداد تحویل در سال'),
  hourly:pair('Loaded hourly labour cost · EUR','هزینهٔ کامل هر ساعت نیروی کار · یورو'),
  overheadInput:pair('Annual factory overhead · EUR','سربار سالانهٔ کارخانه · یورو'),
  procurement:pair('External cost adjustment · %','تغییر هزینهٔ تأمین بیرونی · درصد'),
  recalculate:pair('Recalculate costs','محاسبهٔ هزینه‌ها'), reset:pair('Restore baseline','بازگشت به مبنا'),
  controlsNote:pair('We retain at least four technicians. Staff increase in whole people when direct build hours exceed capacity; 1,400 productive and 1,600 paid hours per person/year. The hourly cost includes employer costs. Adjust overhead separately if the workshop needs expansion.','حداقل چهار تکنسین را حفظ می‌کنیم؛ با افزایش نفرساعت ساخت، تعداد کارکنان به‌صورت عدد صحیح افزایش می‌یابد. برای هر نفر، ۱٬۴۰۰ ساعت مفید و ۱٬۶۰۰ ساعت پرداختی در سال لحاظ شده است. نرخ ساعتی شامل هزینه‌های کارفرماست. در صورت توسعهٔ فضای کارگاه، سربار را جداگانه اصلاح می‌کنیم.'),
  comparison:pair('Like-for-like financial comparison','مقایسه با فرض‌های مالی یکسان'),
  chartNote:pair('All bars use the same scale. Material routes do not imply the same finished weight or flight performance.','همهٔ میله‌ها مقیاس یکسان دارند. گزینه‌های مواد لزوماً وزن نهایی یا عملکرد پروازی یکسانی ندارند.'),
  external:pair('Parts, external services & reserves','قطعات، خدمات بیرونی و ذخایر'),
  labour:pair('Allocated payroll','سهم حقوق تولید'), overhead:pair('Factory overhead','سربار کارخانه'),
  breakdown:pair('Selected aircraft · cost breakdown','ریز هزینهٔ ساخت پرندهٔ انتخاب‌شده'),
  category:pair('Cost item','ردیف هزینه'), amount:pair('Per aircraft · EUR','هر پرنده · یورو'),
  structure:pair('Airframe: spar, boom, ribs, skin, joints & fabrication consumables','سازه: تیر، بوم، ریب، پوشش، اتصالات و اقلام مصرفی ساخت'),
  propulsion:pair('Propeller, pedals, transmission, shafts & bearings','ملخ، رکاب، انتقال نیرو، شفت‌ها و یاتاقان‌ها'),
  equipment:pair('Rudder/elevator controls, wheels, seat, restraint & instruments','کنترل رادر و الویتور، چرخ‌ها، صندلی، مهار و ابزارها'),
  acceptance:pair('External inspection, test consumables, packing & delivery preparation','بازرسی بیرونی، اقلام مصرفی آزمون، بسته‌بندی و آماده‌سازی تحویل'),
  rework:pair('Scrap and rework materials / external services','مواد و خدمات بیرونی ضایعات و دوباره‌کاری'),
  warranty:pair('Warranty cost provision','ذخیرهٔ هزینهٔ گارانتی'),
  payroll:pair('In-house manufacturing payroll, including paid non-productive time','حقوق ساخت در کارگاه، شامل زمان پرداختی غیرمولد'),
  total:pair('Total recurring cost, including factory overhead','جمع هزینهٔ تکرارشونده با سهم سربار کارخانه'),
  tableNote:pair('External allowances exclude our in-house payroll. Internal assembly, inspection and rework time are included in the labour assumption; they are not charged again as subcontract labour.','برآورد تأمین بیرونی شامل حقوق کارکنان کارگاه ما نیست. زمان مونتاژ، بازرسی و دوباره‌کاری داخلی در فرض نیروی کار منظور شده و دوباره به‌عنوان دستمزد پیمانکار محاسبه نمی‌شود.'),
  economics:pair('What this means for our production plan','نتیجه برای برنامهٔ تولید ما'),
  subtotal:pair('Before factory overhead','پیش از سربار کارخانه'),
  margin:pair('Surplus / aircraft at the €109,000 sales target','مازاد هر پرنده با قیمت هدف فروش ۱۰۹٬۰۰۰ یورو'),
  annual:pair('Annual manufacturing surplus','مازاد سالانهٔ تولید'),
  marginNote:pair('Sales target held constant for comparison. Surplus is before initial investment recovery, development amortisation, tax and financing; it is not net profit. We assume every completed unit is sold in the same year.','قیمت هدف فروش برای مقایسه ثابت مانده است. مازاد، پیش از بازگشت سرمایهٔ اولیه، استهلاک توسعه، مالیات و تأمین مالی است و سود خالص نیست. فرض می‌کنیم تمام پرنده‌های تکمیل‌شده در همان سال فروخته شوند.'),
  staff:pair('Technicians retained','تکنسین مورد نیاز'), hours:pair('Direct hours / aircraft','نفرساعت مستقیم / هر پرنده'), capacity:pair('Productive-hour utilisation','استفاده از ظرفیت نفرساعت'),
  sensitivity:pair('Procurement sensitivity · −25% to +25%','حساسیت هزینهٔ تأمین · منفی تا مثبت ۲۵٪'),
  sensitivityNote:pair('Resulting total cost when only external costs change around the selected case. Payroll and overhead stay fixed. This is a stress test, not a confidence interval or an additional reserve.','جمع هزینه در صورت تغییر فقط هزینه‌های بیرونی حول سناریوی انتخاب‌شده؛ حقوق و سربار ثابت می‌مانند. این بازه آزمون حساسیت است، نه فاصلهٔ اطمینان یا ذخیرهٔ هزینهٔ اضافه.'),
  decision:pair('Our material decision','تصمیم ما دربارهٔ مواد'),
  decisionText:pair('We will obtain quotations for the carbon / light-core / film hybrid first, retaining carbon in the primary load paths. Lower raw-material spending alone will not decide the design: build hours, joints, stiffness and mass must close together. Each alternative needs its own structural sizing, mass/CG budget and acceptance tests before selection.','ابتدا برای ترکیب کربن، هستهٔ سبک و فیلم استعلام می‌گیریم و کربن را در مسیرهای اصلی انتقال بار حفظ می‌کنیم. قیمت کمتر مواد به‌تنهایی مبنای انتخاب نیست؛ نفرساعت ساخت، اتصال‌ها، سختی و جرم باید هم‌زمان قابل قبول باشند. هر گزینه پیش از انتخاب نهایی به سایزینگ سازه، بودجهٔ جرم و مرکز جرم و آزمون پذیرش اختصاصی نیاز دارد.'),
  scopeTitle:pair('What belongs outside the recurring unit cost','هزینه‌های جدا از ساخت تکراری هر پرنده'),
  exclusions:pair('We keep the existing €250,000 factory investment separate; it is not allocated or depreciated in these unit totals. Initial engineering, prototype learning and flight-test/approval work are also separate, as are financing, tax, VAT, export freight and duty. The existing €650,000 development/academy programme is a different budget scope: these figures must not simply be added to it.','سرمایه‌گذاری ۲۵۰٬۰۰۰ یورویی کارخانه را جدا نگه می‌داریم؛ سهم یا استهلاک آن در جمع هزینهٔ واحد نیامده است. مهندسی اولیه، یادگیری در ساخت نمونه، آزمون پرواز و مجوزها، تأمین مالی، مالیات، ارزش افزوده، حمل صادراتی و عوارض نیز جدا هستند. بودجهٔ ۶۵۰٬۰۰۰ یورویی توسعه و آکادمی دامنهٔ متفاوتی دارد؛ این ارقام نباید بدون تطبیق اقلام به آن اضافه شوند.'),
  isolation:pair('This calculator compares manufacturing scenarios. It does not change our academy cash-flow model, aircraft geometry, material assignments or flight mass.','این محاسبه‌گر سناریوهای تولید را مقایسه می‌کند؛ مدل جریان نقدی آکادمی، هندسه، متریال قطعات یا جرم پروازی را تغییر نمی‌دهد.'),
  sources:pair('Published material prices · reference checks','قیمت‌های منتشرشدهٔ مواد · نقاط مرجع'),
  sourcesNote:pair('Checked 24 October 2026. These catalogue samples help our procurement research; the aircraft budgets above are independent project allowances, not quantity × catalogue price calculations. We will close a bill of materials with quantities, waste, process specifications and local quotations. Catalogue listings do not establish suitability for this airframe.','بررسی منابع: ۲۴ اکتبر ۲۰۲۶. این نمونه‌های کاتالوگ برای بررسی خرید هستند؛ بودجه‌های بالای صفحه برآورد مستقل پروژه‌اند و از ضرب این قیمت‌ها در مقدار مصرف به دست نیامده‌اند. فهرست مواد را با مقدار مصرف، پرت، مشخصات فرایند و استعلام محلی نهایی می‌کنیم. درج محصول در کاتالوگ، مناسب‌بودن آن برای این سازه را اثبات نمی‌کند.'),
  sourceItem:pair('Material / purchasing basis','ماده / مبنای خرید'), price:pair('Published price','قیمت منتشرشده'), terms:pair('Tax & scope','مالیات و دامنه'),
  export:pair('Download manufacturing scenario · JSON','دریافت سناریوی هزینهٔ ساخت · JSON'),
  error:pair('Enter valid values within the displayed limits.','مقادیر معتبر در محدودهٔ مشخص‌شده وارد کنید.'),
};

const material={
  hybrid:{name:pair('Carbon + light core + film','کربن + هستهٔ سبک + فیلم'),recipe:pair('Carbon primary structure; foam/balsa ribs and PET film.','سازهٔ اصلی کربن؛ ریب فوم یا بالسا و پوشش فیلم PET.'),note:pair('Our reference budget. We will control resin uptake, joint mass and film tension when closing the weight budget.','مبنای بودجهٔ ما؛ هنگام نهایی‌کردن جرم، مصرف رزین، وزن اتصال‌ها و کشش فیلم را کنترل می‌کنیم.')},
  carbon:{name:pair('More carbon sandwich','کامپوزیت با سهم بیشتر کربن'),recipe:pair('More carbon sandwich panels, bonded details and tooling.','پنل ساندویچی کربن بیشتر، جزئیات چسبی و قالب‌سازی.'),note:pair('Higher tooling and process allowance; more carbon does not automatically mean a lighter aircraft. Cure quality and joint design remain decisive.','بودجهٔ بیشتر برای قالب و فرایند؛ کربن بیشتر الزاماً به پرندهٔ سبک‌تر منجر نمی‌شود. کیفیت پخت و طراحی اتصال تعیین‌کننده‌اند.')},
  aluminium:{name:pair('Aluminium + light covering','آلومینیوم + پوشش سبک'),recipe:pair('6061-T6 frame/ribs, mechanical joints and film or fabric.','فریم و ریب آلومینیوم 6061-T6، اتصال مکانیکی و فیلم یا پارچه.'),note:pair('Lower purchasing allowance in this scenario. We must resize members and joints for buckling, deflection and the resulting mass before choosing this route.','در این سناریو، بودجهٔ خرید کمتر است. پیش از انتخاب، اعضا و اتصال‌ها را برای کمانش، تغییرشکل و جرم حاصل دوباره سایز می‌کنیم.')},
  wood:{name:pair('Wood + local glass/epoxy','چوب + شیشه/اپوکسی موضعی'),recipe:pair('Selected timber/plywood, bonded joints and local glass reinforcement.','چوب و چندلایی منتخب، اتصال چسبی و تقویت موضعی الیاف شیشه.'),note:pair('Lower material allowance but more direct build hours. Timber grading, moisture control and bonding quality need their own production plan.','بودجهٔ مواد کمتر، اما نفرساعت مستقیم بیشتر است. درجه‌بندی چوب، کنترل رطوبت و کیفیت چسب‌کاری برنامهٔ تولید اختصاصی می‌خواهند.')},
};

const supplierReferences=[
  {supplier:'Easy Composites',url:'https://www.easycomposites.eu/200g-unidirectional-carbon-fibre-cloth',item:pair('UD carbon · 200 g/m² · 1 m wide, 1 linear metre','کربن یک‌جهته · ۲۰۰ گرم/مترمربع · عرض ۱ متر، طول ۱ متر'),price:'EUR 29.80 / m²',terms:pair('Ex. VAT, 1–4 m tier; delivery extra. Supplier lists export restrictions.','بدون ارزش افزوده، ردهٔ خرید ۱ تا ۴ متر؛ حمل جدا. فروشنده محدودیت صادرات درج کرده است.')},
  {supplier:'Easy Composites',url:'https://www.easycomposites.eu/el2-epoxy-laminating-resin',item:pair('EL2 resin + hardener · 500 g fast kit','رزین و سخت‌کنندهٔ EL2 · کیت ۵۰۰ گرمی سریع'),price:'EUR 15.35 / kit',terms:pair('Ex. VAT; delivery extra. Small-pack price.','بدون ارزش افزوده؛ حمل جدا. قیمت بستهٔ کوچک.')},
  {supplier:'Aircraft Spruce',url:'https://www.aircraftspruce.com/catalog/mepages/alumsheet_6061t6.php',item:pair('6061-T6 sheet · 4 × 6 ft × 0.050 in · 03-31230','ورق 6061-T6 · ابعاد ۴×۶ فوت، ضخامت ۰٫۰۵۰ اینچ · 03-31230'),price:'USD 176.75 / sheet',terms:pair('USD retained; tax/freight not added. No EUR conversion assumed.','ارز اصلی دلار؛ مالیات و حمل اضافه نشده‌اند. تبدیل فرضی به یورو نداریم.')},
  {supplier:'Aircraft Spruce',url:'https://www.aircraftspruce.com/catalog/wppages/finnishbirch.php',item:pair('Birch plywood · 1.5 mm, 3-ply · 48 × 48 in · 02-20400','چندلایی توس · ۱٫۵ میلی‌متر، سه‌لایه · ۴۸×۴۸ اینچ · 02-20400'),price:'USD 52.75 / sheet',terms:pair('USD retained; tax/freight not added. No EUR conversion assumed.','ارز اصلی دلار؛ مالیات و حمل اضافه نشده‌اند. تبدیل فرضی به یورو نداریم.')},
  {supplier:'WEST SYSTEM',url:'https://eu.westsystem.com/price-list/',item:pair('Glass cloth · 200 g/m² · 1 m² pack · 741B','پارچهٔ شیشه · ۲۰۰ گرم/مترمربع · بستهٔ یک مترمربع · 741B'),price:'EUR 15.03 / pack',terms:pair('Tax basis not stated in the price table; delivery extra.','مبنای مالیات در جدول قیمت مشخص نیست؛ حمل جدا.')},
];

const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function mountBuildCost(host){
  let lang='en',input={...BUILD_DEFAULTS},selected='hybrid';
  const str=x=>x[lang],t=k=>str(BUILD_COPY[k]);
  const number=(n,digits=0)=>new Intl.NumberFormat(lang==='fa'?'fa-IR':'en-IE',{maximumFractionDigits:digits}).format(n);
  const money=n=>new Intl.NumberFormat(lang==='fa'?'fa-IR':'en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
  const cash=n=>`<bdi class="build-money">${money(n)}</bdi>`;
  const q=s=>host.querySelector(s);
  const snapshot=()=>({...buildCostSnapshot(selected,input),supplierReferences,priceReferenceDate:BUILD_COST_DATE});

  function renderAircraftOnly(results,r){
    const a=r.aircraftOnly;
    q('#aircraft-only-cost').innerHTML=`<p class="eyebrow">${t('aircraftEyebrow')}</p><h3 id="aircraft-only-title">${t('aircraftTitle')}</h3><p class="build-aircraft-intro">${t('aircraftIntro')}</p><p class="build-aircraft-selected">${t('aircraftSelected')}: <strong>${escape(str(material[selected].name))}</strong></p>
      <div class="build-aircraft-kpis">${[
        ['parts',t('aircraftParts'),a.materialsAndParts,t('aircraftPartsNote')],
        ['labour',t('aircraftLabour'),a.directLabour,t('aircraftLabourNote')],
        ['direct',t('aircraftDirect'),a.directBuildCost,t('aircraftDirectNote')]
      ].map(([key,label,value,note])=>`<div class="build-aircraft-kpi ${key==='direct'?'is-total':''}" data-aircraft-cost="${key}"><span>${label}</span><strong>${cash(value)}</strong><small>${note}</small></div>`).join('')}</div>
      <p class="build-aircraft-preparation">${t('aircraftPreparation')}: <strong>${cash(a.buildPreparation)}</strong></p>
      <div class="table-wrap"><table class="build-aircraft-table"><caption>${t('aircraftTableTitle')}</caption><thead><tr>${['aircraftMaterial','aircraftParts','aircraftLabour','aircraftPreparation','aircraftDirect'].map(key=>`<th scope="col">${t(key)}</th>`).join('')}</tr></thead><tbody>${results.map(v=>`<tr data-aircraft-route="${v.id}" class="${v.id===selected?'is-current':''}"><th scope="row">${escape(str(material[v.id].name))}</th>${['materialsAndParts','directLabour','buildPreparation','directBuildCost'].map(key=>`<td>${cash(v.aircraftOnly[key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="caption">${t('aircraftBasis')}</p><details class="build-aircraft-bridge"><summary>${t('aircraftBridge')}</summary><dl>${[
        [t('aircraftDirect'),a.directBuildCost],[t('warranty'),a.warrantyProvision],
        [t('aircraftOtherLabour'),a.otherPaidLabour],[t('overhead'),a.factoryOverhead],
        [t('total'),r.total]
      ].map(([label,value])=>`<div><dt>${label}</dt><dd>${cash(value)}</dd></div>`).join('')}</dl><p class="caption">${t('aircraftBridgeNote')}</p></details>`;
  }
  function renderResults(){
    const results=BUILD_OPTIONS.map(o=>evaluateBuildCost(o.id,input));
    const r=results.find(v=>v.id===selected),max=Math.max(...results.map(v=>v.total));
    renderAircraftOnly(results,r);
    q('#build-materials').innerHTML=results.map((v,i)=>`<button type="button" class="build-material ${v.id===selected?'is-selected':''}" data-material="${v.id}" aria-pressed="${v.id===selected}"><span class="build-card-top"><span>${number(i+1)}</span><span>${v.id===selected?t('selected'):v.id==='hybrid'?t('reference'):''}</span></span><strong>${escape(str(material[v.id].name))}</strong><span class="build-recipe">${escape(str(material[v.id].recipe))}</span><span class="build-card-price">${cash(v.total)}</span><span class="build-card-caption">${t('unit')}</span></button>`).join('');
    q('#build-bars').innerHTML=results.map(v=>`<div class="build-bar-row"><div class="build-bar-heading"><span>${escape(str(material[v.id].name))}</span>${cash(v.total)}</div><div class="build-bar-track" role="img" aria-label="${escape(str(material[v.id].name)+': '+t('external')+' '+money(v.nonPayroll)+', '+t('labour')+' '+money(v.payroll)+', '+t('overhead')+' '+money(v.overhead))}">${[['external',v.nonPayroll],['labour',v.payroll],['overhead',v.overhead]].map(([c,n])=>`<span class="build-segment ${c}" style="width:${n/max*100}%"></span>`).join('')}</div></div>`).join('');
    q('#build-detail').innerHTML=`<div class="build-detail-head"><p class="eyebrow">${t('breakdown')}</p><h3>${escape(str(material[selected].name))}</h3><p>${escape(str(material[selected].note))}</p></div><div class="table-wrap"><table><thead><tr><th scope="col">${t('category')}</th><th scope="col">${t('amount')}</th></tr></thead><tbody>${r.lines.map(l=>`<tr><th scope="row">${t(l.id)}</th><td>${cash(l.amount)}</td></tr>`).join('')}<tr class="build-total"><th scope="row">${t('total')}</th><td>${cash(r.total)}</td></tr></tbody></table></div><p class="caption">${t('tableNote')}</p>`;
    q('#build-summary').innerHTML=`<p class="eyebrow">${t('economics')}</p><div class="build-total-hero"><small>${t('total')}</small><strong>${cash(r.total)}</strong></div><dl class="build-metrics">${[[t('subtotal'),cash(r.workshopSubtotal)],[t('margin'),cash(r.margin)],[t('annual'),cash(r.annualSurplus)],[t('staff'),number(r.staff)],[t('hours'),number(r.directHours)],[t('capacity'),number(r.utilization*100,1)+'%']].map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="caption">${t('marginNote')}</p><div class="build-sensitivity"><strong>${t('sensitivity')}</strong><p>${cash(r.sensitivity.low)} <span>—</span> ${cash(r.sensitivity.high)}</p><small>${t('sensitivityNote')}</small></div>`;
    q('#build-status').textContent=str(material[selected].name)+' · '+t('aircraftParts')+': '+money(r.aircraftOnly.materialsAndParts)+' · '+t('aircraftDirect')+': '+money(r.aircraftOnly.directBuildCost)+' · '+t('total')+': '+money(r.total);
  }
  function render(language='en'){
    lang=language==='fa'?'fa':'en';
    const field=(id,label,min,max,step=1)=>`<label for="build-${id}">${t(label)}<input id="build-${id}" name="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${input[id]}" required></label>`;
    host.innerHTML=`<p class="eyebrow">${t('eyebrow')}</p><h2 id="build-title">${t('title')}</h2><p class="lead">${t('intro')}</p><p class="build-scope">${t('scope')}</p><article id="aircraft-only-cost" aria-labelledby="aircraft-only-title"></article><p class="caption">${t('choose')}</p><div id="build-materials" class="build-materials" role="group" aria-label="${t('choose')}"></div>
      <form id="build-cost-form"><div class="build-inputs">${field('units','units',1,12)}${field('hourlyRate','hourly',1,200)}${field('annualOverhead','overheadInput',0,1000000,1000)}${field('procurementChange','procurement',-25,50)}</div><div class="build-form-actions"><button type="submit">${t('recalculate')}</button><button type="button" data-build-action="reset" class="build-secondary">${t('reset')}</button></div><p class="caption">${t('controlsNote')}</p></form>
      <div class="build-comparison"><h3>${t('comparison')}</h3><div class="build-legend">${['external','labour','overhead'].map(k=>`<span><i class="${k}" aria-hidden="true"></i>${t(k)}</span>`).join('')}</div><div id="build-bars"></div><p class="caption">${t('chartNote')}</p></div><div class="build-detail-layout"><div id="build-detail"></div><aside id="build-summary"></aside></div><p id="build-status" class="build-sr-only" aria-live="polite" aria-atomic="true"></p>
      <div class="build-closing"><article><h3>${t('decision')}</h3><p>${t('decisionText')}</p></article><article><h3>${t('scopeTitle')}</h3><p>${t('exclusions')}</p></article></div><p class="caption">${t('isolation')}</p>
      <details class="build-sources"><summary>${t('sources')}</summary><p>${t('sourcesNote')}</p><div class="table-wrap"><table><thead><tr><th scope="col">${t('sourceItem')}</th><th scope="col">${t('price')}</th><th scope="col">${t('terms')}</th></tr></thead><tbody>${supplierReferences.map(s=>`<tr><td>${escape(str(s.item))}<br><a href="${s.url}" target="_blank" rel="noopener">${s.supplier} ↗</a></td><td><bdi dir="ltr">${s.price}</bdi></td><td>${escape(str(s.terms))}</td></tr>`).join('')}</tbody></table></div></details><button type="button" class="build-export" data-build-action="export">${t('export')}</button>`;
    renderResults();
  }
  function readForm(report=false){
    const form=q('#build-cost-form');
    if(!(report?form.reportValidity():form.checkValidity()))return false;
    input=Object.fromEntries(Object.keys(BUILD_DEFAULTS).map(k=>[k,Number(form.elements.namedItem(k).value)]));
    renderResults();return true;
  }
  host.addEventListener('submit',event=>{event.preventDefault();readForm(true);});
  host.addEventListener('change',event=>{if(event.target.closest('#build-cost-form'))readForm();});
  host.addEventListener('click',event=>{
    const card=event.target.closest('[data-material]');
    if(card){selected=card.dataset.material;renderResults();q(`[data-material="${selected}"]`).focus({preventScroll:true});return;}
    const action=event.target.closest('[data-build-action]')?.dataset.buildAction;
    if(action==='reset'){input={...BUILD_DEFAULTS};selected='hybrid';render(lang);q('[data-build-action="reset"]').focus({preventScroll:true});}
    if(action==='export'){
      if(!readForm(true))return;
      const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='HPA-aircraft-build-cost-'+BUILD_COST_DATE+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  return {render,snapshot};
}
