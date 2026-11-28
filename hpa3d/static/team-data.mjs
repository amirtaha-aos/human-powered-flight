// Illustrative planning data requested by the team owner, not measured work logs.
const bi=(fa,en)=>({fa,en});
export const report={start:'2026-10-08',end:'2026-10-22',asOf:'2026-10-23',kind:'illustrative-draft',version:2};
export const members=[
 {id:'amir-taha',name:bi('امیر طاها کاظم خانی','Amir Taha Kazem Khani'),role:bi('طراحی و ساخت پنل','Panel design & development'),initials:bi('ا ک','AK'),color:'#d9c498',photo:'team-images/amir-taha-sky-theta-v1.png'},
 {id:'amir',name:bi('امیر دهقان‌زاده','Amir Dehghan Zadeh'),role:bi('آیرودینامیک و عملکرد','Aerodynamics & performance'),initials:bi('ا د','AD'),color:'#79cfbc',photo:'team-images/amir-dehghan-zadeh-sky-theta-v1.png'},
 {id:'taha',name:bi('طاها طبیبیان','Taha Tabibian'),role:bi('سازه، مواد و وزن','Structures, materials & mass'),initials:bi('ط ط','TT'),color:'#91b7e8',photo:'team-images/taha-tabibian-sky-theta-v1.png'},
 {id:'amir-mohammad',name:bi('امیر محمد شهبازی','Amir Mohammad Shahbazi'),role:bi('مکانیزم‌ها و انتقال نیرو','Mechanisms & powertrain'),initials:bi('ا ش','AS'),color:'#c2a0dc',photo:'team-images/amir-mohammad-shahbazi-sky-theta-v1.png'},
 {id:'asma',name:bi('اسما یعقوبی','Asma Yaghoubi'),role:bi('مستندسازی و تحلیل هزینه','Documentation & cost analysis'),initials:bi('ا ی','AY'),color:'#e6a58b',photo:'team-images/asma-yaghoubi-sky-theta-purple-v2.png'},
 {id:'seyed-mehdi',name:bi('سید مهدی طباطبایی','Seyed Mehdi Tabatabaei'),role:bi('نقد و بررسی طرح','Design critique & review'),initials:bi('م ط','MT'),color:'#8fc8d4',photo:'team-images/seyed-mehdi-tabatabaei-sky-theta-v1.png',newMember:true}
];
const task=(id,owner,start,end,hours,progress,status,title,output,next)=>({id,owner,start:`2026-10-${start}`,end:`2026-10-${end}`,hours,progress,status,title:bi(...title),output:bi(...output),next:bi(...next)});
export const tasks=[
 task('UI-01','amir-taha','08','10',12,100,'done',['طراحی ساختار و مسیرهای پنل','Panel architecture & navigation'],['نقشهٔ صفحات و چارچوب رابط کاربری','Page map and UI framework'],['مرور مسیرهای دسترسی با اعضای تیم','Review navigation with the team']),
 task('UI-02','amir-taha','10','14',20,100,'done',['ساخت نمای سه‌بعدی و کنترل اجزا','3D viewer & component controls'],['نمای مونتاژ، انتخاب قطعه و نمایش مشخصات','Assembly view, part selection and specifications'],['تطبیق برچسب‌ها با مدل مهندسی','Match labels to the engineering model']),
 task('UI-03','amir-taha','14','18',18,100,'done',['پیاده‌سازی فارسی، انگلیسی و موبایل','Persian, English & mobile layouts'],['رابط دوزبانه و چیدمان واکنش‌گرا','Bilingual interface and responsive layouts'],['مرور نگارش و اندازهٔ کنترل‌ها','Review copy and control sizing']),
 task('UI-04','amir-taha','18','21',16,90,'review',['یکپارچه‌سازی صفحات و کنترل کیفیت پنل','Page integration & panel QA'],['فهرست بررسی نمایش، ورود و پیوند صفحات','Display, sign-in and page-link checklist'],['مرور نهایی رابط با استاد و تیم','Final UI walkthrough with the supervisor and team']),
 task('AE-01','amir','08','10',8,100,'done',['مرور منابع پرواز انسان‌نیرو','Human-powered flight literature review'],['فهرست منابع و فرضیات اولیهٔ عملکرد','Reference list and initial performance assumptions'],['تکمیل ارجاع هر فرض عددی','Attach a reference to each numerical assumption']),
 task('AE-02','amir','11','14',12,100,'done',['مقایسهٔ آرایش ملخ جلو و عقب','Tractor / pusher comparison'],['ماتریس مقایسهٔ تداخل جریان و جانمایی','Flow-interference and layout comparison matrix'],['هم‌ترازی فرضیات با گروه انتقال نیرو','Align assumptions with the powertrain workstream']),
 task('AE-03','amir','15','18',14,90,'review',['بازبینی پسا و توان موردنیاز','Drag & power-required review'],['کاربرگ حساسیت توان به جرم و سرعت','Power sensitivity worksheet for mass and speed'],['بررسی مستقل ضرایب ورودی','Independently review input coefficients']),
 task('AE-04','amir','19','21',8,65,'active',['جمع‌بندی فرضیات تیک‌آف و مداومت','Takeoff & endurance assumptions'],['پیش‌نویس سناریوها و نیازهای داده','Draft scenarios and data requirements'],['تفکیک دادهٔ مرجع از فرض طراحی','Separate reference data from design assumptions']),
 task('ST-01','taha','08','11',10,100,'done',['مطالعهٔ سازهٔ بال و مسیر انتقال بار','Wing structure & load paths'],['طرح اولیهٔ تیر، ریب و اتصال نیم‌بال','Initial spar, rib and wing-joint scheme'],['تعیین بارهای مبنای طراحی','Define the design load cases']),
 task('ST-02','taha','12','15',12,100,'done',['مقایسهٔ مواد سبک و روش ساخت','Lightweight materials & manufacturing'],['جدول مقایسهٔ کربن، بالسا و پوشش','Carbon, balsa and covering comparison'],['دریافت مشخصات مواد قابل تأمین','Obtain locally available material specifications']),
 task('ST-03','taha','16','18',10,90,'review',['بودجهٔ جرم و جانمایی اجزا','Mass budget & component positions'],['جدول جرم تخمینی و بازوهای مرکز جرم','Estimated mass and CG-arm table'],['هماهنگ‌کردن جرم مکانیزم‌ها','Reconcile mechanism masses']),
 task('ST-04','taha','19','21',10,60,'active',['طرح بررسی خمش و اتصالات بال','Wing bending & joint review plan'],['فهرست حالات بار و نقاط بحرانی اتصال','Load-case list and critical joint locations'],['تعریف نمونه و روش آزمون زمینی','Define specimens and ground-test methods']),
 task('ME-01','amir-mohammad','08','11',10,100,'done',['بازخوانی مکانیزم رکاب و انتقال نیرو','Pedal & drivetrain mechanism review'],['دیاگرام مسیر توان از رکاب تا ملخ','Pedal-to-propeller power-path diagram'],['ثبت فرض تلفات هر مرحله','Record loss assumptions for each stage']),
 task('ME-02','amir-mohammad','12','15',12,100,'done',['جانمایی شفت، یاتاقان و تکیه‌گاه','Shaft, bearing & support layout'],['پیش‌نویس مونتاژ و نقاط تکیه‌گاهی','Draft assembly and support locations'],['بررسی دسترسی برای مونتاژ','Review assembly access']),
 task('ME-03','amir-mohammad','16','18',10,90,'review',['مطالعهٔ فرمان، رادر و الویتور','Steering, rudder & elevator study'],['دیاگرام اولیهٔ اهرم‌ها و مسیر کابل','Initial control-linkage and cable diagram'],['بررسی دامنهٔ حرکت و تداخل‌ها','Check travel limits and interferences']),
 task('ME-04','amir-mohammad','19','21',10,70,'active',['جمع‌بندی قطعات و تلفات انتقال','Component & transmission-loss summary'],['فهرست اولیهٔ قطعات و بودجهٔ تلفات','Preliminary parts list and loss budget'],['تطبیق با وزن و توان محاسباتی','Reconcile with mass and power estimates']),
 task('DC-01','asma','08','10',8,100,'done',['سامان‌دهی منابع و ساختار گزارش','Reference register & report outline'],['فهرست منابع و سرفصل‌های یکپارچه','Reference register and unified report outline'],['بررسی تطابق منابع با متن','Check references against the report']),
 task('DC-02','asma','11','14',12,100,'done',['تنظیم جداول هزینه و تأمین','Cost & sourcing tables'],['جدول برآورد دو آرایش ملخ با فرضیات','Cost estimate for both layouts with assumptions'],['دریافت استعلام برای اقلام اصلی','Request quotations for major items']),
 task('DC-03','asma','15','18',12,90,'review',['هماهنگ‌سازی گزارش فارسی و انگلیسی','Persian / English report alignment'],['نسخهٔ بازبینی متن، شکل‌ها و واحدها','Review draft of text, figures and units'],['تأیید نگارش فنی توسط هر مسئول','Obtain technical copy review from each owner']),
 task('DC-04','asma','19','21',8,70,'active',['آماده‌سازی روایت ارائه و خروجی‌ها','Presentation narrative & deliverables'],['طرح اسلایدها و فهرست خروجی‌های تیم','Slide outline and team deliverables list'],['بازبینی نهایی ترتیب ارائه','Review the final presentation sequence']),
 task('RV-01','seyed-mehdi','21','22',6,100,'done',['نقد و بررسی دو روزهٔ طرح','Two-day design critique & review'],['مرور کلی طرح و مطرح‌کردن پرسش‌ها و نکات قابل بررسی با تیم','General design review and discussion of questions and points for the team to examine'],['مأموریت مستقلی تعریف نشده است؛ مشارکت فعلی در حد نقد و بررسی طرح است.','No separate assignment has been defined; the current contribution is limited to design critique and review.'])
];

const DAY=86400000;
export function dayNumber(iso){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))throw new Error('Invalid ISO date');
 const ms=Date.parse(`${iso}T00:00:00Z`);
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==iso)throw new Error('Invalid date');
 return ms/DAY;
}
export function reportDays(period=report){
 const start=dayNumber(period.start),end=dayNumber(period.end);
 if(end<start)throw new Error('Reversed reporting period');
 return Array.from({length:end-start+1},(_,i)=>new Date((start+i)*DAY).toISOString().slice(0,10));
}
export function placement(t,period=report){
 const s=dayNumber(t.start),e=dayNumber(t.end),a=dayNumber(period.start),b=dayNumber(period.end);
 if(e<s)throw new Error('Reversed task period');
 if(e<a||s>b)return null;
 return {offset:Math.max(s,a)-a,span:Math.min(e,b)-Math.max(s,a)+1};
}
export function selectTasks({owner='all',status='all',query=''}={}){
 const normalize=s=>s.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').trim().toLocaleLowerCase();
 const q=normalize(query);
 return tasks.filter(t=>(owner==='all'||t.owner===owner)&&(status==='all'||t.status===status)&&(!q||normalize([t.id,...Object.values(t.title),...Object.values(t.output),...Object.values(members.find(m=>m.id===t.owner).name)].join(' ')).includes(q)));
}
export function totals(list=tasks){
 const hours=list.reduce((n,t)=>n+t.hours,0);
 return {count:list.length,hours,done:list.filter(t=>t.status==='done').length,progress:hours?Math.round(list.reduce((n,t)=>n+t.hours*t.progress,0)/hours):0};
}
export const statusNames={done:bi('تکمیل‌شده','Complete'),review:bi('در بازبینی','In review'),active:bi('در حال تکمیل','In progress')};
export function toCSV(list,lang='fa'){
 const fa=lang==='fa';
 const header=fa?['نوع داده','عضو','شناسه','فعالیت','شروع میلادی','پایان میلادی','ساعت تخمینی','پیشرفت نمونه (%)','وضعیت نمونه','خروجی پیشنهادی']:['Data provenance','Member','ID','Activity','Start (Gregorian)','End (Gregorian)','Estimated hours','Illustrative progress (%)','Illustrative status','Proposed output'];
 const rows=list.map(t=>[fa?'پیش‌نویس نمونه؛ نیازمند تأیید تیم':'Illustrative draft; team confirmation required',members.find(m=>m.id===t.owner).name[lang],t.id,t.title[lang],t.start,t.end,t.hours,t.progress,statusNames[t.status][lang],t.output[lang]]);
 const cell=v=>'"'+String(v).replace(/"/g,'""')+'"';
 return '\ufeff'+[header,...rows].map(row=>row.map(cell).join(',')).join('\r\n');
}
