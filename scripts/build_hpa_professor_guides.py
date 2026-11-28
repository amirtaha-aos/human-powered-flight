"""Bilingual professor guides; factual UI descriptions, no flight certification."""
from pathlib import Path
import sys, shutil
ROOT=Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT/'tmp/hpa_revB/lib'))
import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from pypdf import PdfReader
FONTS=Path('/Users/amirtaha/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/libreoffice-headless/libreoffice/LibreOfficeDev.app/Contents/Resources/fonts/truetype')
pdfmetrics.registerFont(TTFont('FA',ROOT/'hpa3d/static/BNazanin.ttf'))
pdfmetrics.registerFont(TTFont('Fallback','/Library/Fonts/Arial Unicode.ttf'))
pdfmetrics.registerFont(TTFont('FAHead',FONTS/'NotoSansArabic-Bold.ttf'))
NAVY='#10212C';GOLD='#A48043';TEAL='#287B72';INK='#253B47';MUTED='#566D78';LIGHT='#F0F4F4'
W,H=A4;M=44;BW=W-2*M
class Guide:
 def __init__(self,lang):
  self.fa=lang=='FA';self.lang=lang;self.page=0;self.y=0
  self.path=ROOT/'output/pdf'/f'HPA_Professor_Guide_{lang}.pdf'
  self.c=canvas.Canvas(str(self.path),pagesize=A4,pageCompression=1)
  self.c.setTitle('راهنمای استاد - سامانه طراحی هواپیمای انسان‌نیرو' if self.fa else 'Professor Guide - Human-Powered Aircraft Design')
  self.c.setAuthor('Human Power Flight project team');self.c.setSubject('UI and UX guide; project revision Q, 17 October 2026')
 def p(self,fa,en):return fa if self.fa else en
 def shape(self,s):return get_display(arabic_reshaper.reshape(s),base_dir='R') if self.fa else s
 def font(self,head=False):return ('FAHead' if head else 'FA') if self.fa else ('Helvetica-Bold' if head else 'Helvetica')
 def runs(self,text,size,head=False):
  font=self.font(head);result=[]
  for c in self.shape(text):
   fallback=self.fa and ord(c) not in pdfmetrics.getFont(font).face.charWidths
   f='Fallback' if fallback else font;sz=size*.82 if fallback else size
   if result and result[-1][0:2]==(f,sz):result[-1]=(f,sz,result[-1][2]+c)
   else:result.append((f,sz,c))
  return result
 def width(self,text,size,head=False):return sum(pdfmetrics.stringWidth(t,f,z) for f,z,t in self.runs(text,size,head))
 def line(self,s,x,y,size=12,color=INK,head=False,align=None):
  self.c.setFillColor(HexColor(color))
  if align=='right' or align is None and self.fa:x-=self.width(s,size,head)
  for font,z,text in self.runs(s,size,head):
   self.c.setFont(font,z);self.c.drawString(x,y,text);x+=pdfmetrics.stringWidth(text,font,z)
 def wrap(self,s,width,size=12,head=False):
  words=s.split();lines=[];line=''
  for word in words:
   trial=(line+' '+word).strip()
   if self.width(trial,size,head)>width and line:lines.append(line);line=word
   else:line=trial
  if line:lines.append(line)
  return lines
 def para(self,fa,en,size=None,color=INK,gap=13):
  size=size or (14 if self.fa else 10.8);lead=size*1.62
  for line in self.wrap(self.p(fa,en),BW,size):
   assert self.y>65,(self.lang,self.page,'overflow',line)
   self.line(line,W-M if self.fa else M,self.y,size,color);self.y-=lead
  self.y-=gap
 def title(self,fa,en):
  self.y-=6;self.line(self.p(fa,en),W-M if self.fa else M,self.y,15 if self.fa else 13,GOLD,True);self.y-=29
 def begin(self,fa,en,kicker):
  if self.page:self.c.showPage()
  self.page+=1;self.c.setFillColor(HexColor(NAVY));self.c.rect(0,H-151,W,151,fill=1,stroke=0)
  self.c.setFillColor(HexColor('#D9BF87'));self.c.setFont('Helvetica',9);self.c.drawString(M,H-36,'HUMAN POWER FLIGHT  /  PROFESSOR GUIDE')
  self.c.setFont('Helvetica',8);self.c.drawString(M,H-58,kicker)
  title=self.p(fa,en);size=22 if self.fa else 23
  for i,l in enumerate(self.wrap(title,BW,size,True)):self.line(l,W-M if self.fa else M,H-100-i*30,size,'#F1E8D6',True)
  self.c.setStrokeColor(HexColor(GOLD));self.c.line(M,49,W-M,49)
  self.line(self.p('راهنمای رابط کاربری · ویرایش Q · اکتبر ۲۰۲۶','UI / UX guide · Revision Q · October 2026'),W-M if self.fa else M,31,9,MUTED)
  self.c.setFont('Helvetica',9);self.c.drawRightString(W-M,15,f'{self.page:02d} / 08')
  self.y=H-184
 def box(self,fa,en):
  text=self.p(fa,en);size=13 if self.fa else 10.4;lead=size*1.6;lines=self.wrap(text,BW-30,size);height=len(lines)*lead+27
  assert self.y-height>65,(self.lang,self.page,'box overflow')
  self.c.setFillColor(HexColor(LIGHT));self.c.roundRect(M,self.y-height,BW,height,9,fill=1,stroke=0)
  self.c.setFillColor(HexColor(TEAL));self.c.rect(W-M-3 if self.fa else M,self.y-height,3,height,fill=1,stroke=0)
  y=self.y-21
  for l in lines:self.line(l,W-M-15 if self.fa else M+15,y,size);y-=lead
  self.y-=height+20
 def link(self,label,path):
  self.line(label,W-M if self.fa else M,self.y,11,TEAL);self.c.linkURL('https://humanpowerflight.pages.dev'+path,(M,self.y-4,W-M,self.y+15),relative=0);self.y-=26
 def diagram(self):
  c=self.c;x=M;y=self.y-212;h=212;c.setFillColor(HexColor(NAVY));c.roundRect(x,y,BW,h,10,fill=1,stroke=0)
  labels=[self.p('۱ · زبان و راهنما','1 · Language / guide'),self.p('۲ · انتخاب محیط کار','2 · Workspace navigation'),self.p('۳ · آرایش و نسخهٔ طرح','3 · Layout / revision'),self.p('۴ · مدل سه‌بعدی','4 · 3D model'),self.p('۵ · قطعه و مشخصات','5 · Parts / inspector'),self.p('۶ · کنترل‌های نمایش','6 · View controls')]
  positions=[(12,184,BW-24,18),(12,158,BW-24,18),(12,132,BW-24,18),(12,41,BW*.66-17,83),(BW*.66,41,BW*.34-12,83),(12,12,BW-24,21)]
  for lab,(a,b,w,hh) in zip(labels,positions):
   c.setFillColor(HexColor('#213A49'));c.roundRect(x+a,y+b,w,hh,4,fill=1,stroke=0)
   self.line(lab,x+a+w-7 if self.fa else x+a+7,y+b+hh/2-3,10 if self.fa else 8,'#E9DBBE')
  self.y=y-18
  self.para('نقشهٔ شماتیک رابط؛ چیدمان در موبایل به یک ستون تبدیل می‌شود.','Schematic interface map. On mobile, the layout stacks into one column.',size=11 if self.fa else 9,color=MUTED,gap=5)
 def save(self):
  self.c.save();assert len(PdfReader(self.path).pages)==8
  shutil.copyfile(self.path,ROOT/'hpa3d/static/guides'/self.path.name)

for lang in ['FA','EN']:
 g=Guide(lang)
 g.begin('راهنمای بررسی پروژه برای استاد','A guide to reviewing the project','01 / START HERE')
 g.para('این سامانه برای مرور هندسهٔ هواپیمای انسان‌نیرو، بررسی مسیر انتقال نیرو و مقایسهٔ فرض‌های طراحی ساخته شده است. این راهنما مسیر استفاده از پنل را توضیح می‌دهد؛ گزارش تأیید صلاحیت پرواز نیست.','This studio brings together human-powered aircraft geometry, drivetrain inspection and design comparisons. This guide explains how to navigate and review the project; it is not a flight-approval report.')
 g.title('مسیر پیشنهادی مرور','Suggested review sequence')
 for a,b in [('۱. میز مونتاژ: آرایش ملخ و نسخهٔ طرح را مشخص کنید؛ مدل و اجزا را ببینید.','1. Assembly: choose the propeller layout and design revision, then inspect the model and parts.'),('۲. انتقال نیرو و کابین: مسیر رکاب، تسمه، شفت، ملخ و شاخهٔ چرخ را دنبال کنید.','2. Powertrain and cockpit: follow the crank, belts, shaft, propeller and wheel-drive branch.'),('۳. محاسبات: جرم و مرکز جرم، جریان، سایزینگ و نتیجهٔ اصلاحات را بررسی کنید.','3. Analysis: review mass and CG, flow, sizing and refinement results.'),('۴. مداومت اختیاری: ورودی‌های انرژی خلبان را تغییر دهید و نتیجه را با طرح مرجع مقایسه کنید.','4. Optional endurance: change pilot-energy inputs and compare the result with the current design.')]:g.para(a,b,gap=8)
 g.box('نام نسخه را همراه هر نتیجه بخوانید: مرجع ۲۴ متری، اصلاح‌شده O با دهانهٔ ۳۲ متر و گزینهٔ پژوهشی P سه مبنای متفاوت‌اند. «ملخ جلو» و «ملخ عقب» نیز دو آرایش جدا هستند.','Read the revision with every result. The 24 m baseline, 32 m refined O and research option P are different design bases. Tractor and pusher are separate propeller layouts.')
 g.link(g.p('بازکردن سامانه و ورود با حساب اختصاصی','Open the studio and sign in'),'/')
 g.begin('نقشهٔ رابط و حرکت در پنل','Interface map & navigation','02 / FIND YOUR WAY')
 g.diagram()
 g.para('بالای صفحه: زبان فارسی یا انگلیسی، راهنمای استاد و حساب کاربری. فایل PDF مطابق زبان فعلی ارائه می‌شود. راهنمای شروع را هر زمان از همان دکمه دوباره باز کنید.','Top bar: Persian/English language, professor guide and account. The PDF matches the current language. Reopen the introduction anytime using the guide button.')
 g.para('نوار محیط کار: میز مونتاژ، انتقال نیرو، فرودگاه، کابین و صفحه‌های تحلیل. بخش‌های محاسباتی در صفحهٔ جدا باز می‌شوند؛ پیوند نام پروژه در بالای آن‌ها به مدل اصلی برمی‌گردد.','Workspace bar: assembly, drivetrain, airport, cockpit and analysis pages. Analysis workspaces open as separate pages; the project-name link at the top returns to the main model.')
 g.para('آرایش ملخ و نسخهٔ طرح را پیش از مقایسه انتخاب کنید. «گزینهٔ پژوهشی P» صفحهٔ مداومت را باز می‌کند. در صفحهٔ مداومت، بازگشت به پنل، آرایش و نسخهٔ قبلی را حفظ می‌کند.','Select propeller layout and design revision before comparing results. Research option P opens endurance. Its return link preserves the previously selected layout and revision.')
 g.box('روی موبایل: فهرست بخش‌ها را در صورت نیاز افقی پیمایش کنید. کنترل‌های پرواز و اطلاعات قطعات ممکن است زیر مدل قرار بگیرند؛ برای دیدن آن‌ها صفحه را پایین ببرید.','On mobile: scroll the workspace navigation horizontally if needed. Flight controls and part details may sit below the model; scroll the page to reach them.')
 g.begin('مدل، قطعات و انتقال نیرو','Assembly, parts & drivetrain','03 / INSPECT THE AIRCRAFT')
 g.title('میز مونتاژ','Assembly studio')
 g.para('ماوس را بکشید تا دور مدل بچرخید؛ اسکرول برای زوم است. روی قطعه یا نام آن در فهرست کلیک کنید. مشخصات شامل جنس پیشنهادی، ابعاد و مبنای جرم است. روی موبایل از لمس و دکمه‌های نما استفاده کنید.','Drag to orbit and scroll to zoom. Click a part or its name in the list to inspect proposed material, dimensions and mass basis. On mobile, use touch and the view buttons.')
 g.para('اسلایدر بازشدن، اجزا را از هم جدا می‌کند. «پوسته»، «نیمه‌شفاف» و «اسکلت» جزئیات مختلف را آشکار می‌کنند. تمرکز، نمایش تکی، مخفی‌کردن و بازنشانی برای مرور جزئیات هستند؛ مخفی یا جداکردن قطعه، جرم طراحی را تغییر نمی‌دهد.','The explosion slider separates the assembly. Surface, X-ray and Structure reveal different layers. Focus, Isolate, Hide and Reset support inspection; hiding or exploding parts does not remove their design mass.')
 g.title('اجزای انتقال نیرو','Powertrain components')
 g.para('حرکت رکاب و انتقال نیرو را روشن کنید؛ دور رکاب و حالت آهسته را تغییر دهید. نمای نزدیک، مسیر دو تسمه، گیربکس مخروطی، شفت و ملخ را نشان می‌دهد. شاخهٔ کلاچ، زنجیر و چرخ را نیز جداگانه دنبال کنید.','Enable powertrain animation, adjust cadence and try slow motion. The close-up follows two belts, bevel gears, shaft and propeller. Also inspect the clutch, chain and wheel-drive branch.')
 g.para('در دو بخش مونتاژ و انتقال نیرو، مکث ماوس روی قطعه نام و مشخصات جرمی را نشان می‌دهد. برای پنل ثابت اطلاعات، قطعه را انتخاب کنید. جزئیات ساخت، یاتاقان و اتصال‌ها هنوز باید مهندسی و آزموده شوند.','In assembly and powertrain, hover over a part for its name and mass information. Select it for a persistent inspector. Manufacturing details, bearings and joints still require engineering verification and tests.')
 g.box('حرکت روان مکانیزم، اثبات بازده یا استحکام نیست. هندسهٔ نمایشی و وزن هدف را از دادهٔ اندازه‌گیری‌شده جدا کنید.','A smooth mechanism animation does not establish efficiency or strength. Keep illustrative geometry and target mass separate from measured data.')
 g.begin('پرواز آموزشی و دید کابین','Educational flight & cockpit','04 / EXPLORE THE CONTROLS')
 g.title('از باند شروع کنید','Start on the runway')
 g.para('«پرواز در فرودگاه» را باز کنید؛ پروفایل خلبان را انتخاب و جرم او را بررسی کنید. «شروع از باند» وضعیت را بازنشانی می‌کند. با «شروع حرکت» اجرا و با توقف موقت، مشاهده را متوقف کنید. «شروع در هوا» آزمون تیک‌آف نیست.','Open Airport flight, select a pilot profile and check pilot mass. Start on runway resets the state. Start runs the model; Pause stops it. Start airborne is not a takeoff test.')
 g.para('توان رکاب، گردش و رادر مستقل را تغییر دهید. در حالت «الویتور دستی»، اسلایدر الویتور فعال می‌شود؛ در حالت کمک آموزشی، ارتفاع هدف ورودی کنترل است. الویتور برای کنترل پیچ و مسیر عمودی است؛ رادر برای اثر جانبی و سمت.','Adjust pedal power, bank and independent rudder. Manual elevator enables the elevator slider; educational assistance uses a target-altitude input. Elevator affects pitch and the vertical path; rudder affects lateral force and direction.')
 g.title('دوربین و خواندن خروجی','Camera & result interpretation')
 g.para('نماهای آزاد ۳۶۰ درجه، تعقیب، کنار و کابین را امتحان کنید. داخل کابین کنترل‌ها را کنار یا زیر نما دنبال کنید. برای مشاهدهٔ سازوکار بدون پرواز نیز دکمهٔ «دید داخل کابین» در دسترس است.','Try Free 360°, Chase, Side and Cockpit views. Cockpit controls sit beside or below the view. The main Cockpit view button also allows inspection without running flight.')
 g.para('سرعت، ارتفاع، توان و ذخیرهٔ خلبان را با هم بخوانید. CSV تاریخچهٔ اجرای همین مدل را دریافت می‌کند. پروفایل پژوهشی، اندازه‌گیری خلبان تیم نیست و ذخیرهٔ W′، درصد خستگی کل بدن محسوب نمی‌شود.','Read speed, height, power and pilot reserve together. CSV downloads this model run. Research pilot profiles are not team measurements; W′ is not a whole-body fatigue percentage.')
 g.box('این بخش مدل آموزشی با حدود اعتبار مشخص است. بال انعطاف‌پذیر، تندباد، پایداری کامل و همهٔ مراحل پرواز واقعی را تأیید نمی‌کند. پرواز موفق روی صفحه، اثبات امکان پرواز نمونهٔ ساخته‌شده نیست.','This is an educational model with a limited validity envelope. It does not validate a flexible wing, gust response, full stability or all real-flight phases. A successful screen flight is not proof that the built aircraft will fly.')
 g.begin('تحلیل، سایزینگ و اصلاحات','Flow, sizing & refinement','05 / READ THE ANALYSIS')
 g.title('تحلیل جریان سه‌بعدی','3D flow analysis')
 g.para('آرایش و نسخه را بررسی کنید؛ نما و نمایش خطوط جریان را تغییر دهید و خروجی حل را بخوانید. خطوط جریان برای تفسیر میدان محاسبه‌شده‌اند. زیبا یا منظم‌بودن خطوط به‌تنهایی معیار کاهش پسا نیست.','Check layout and revision, change views and streamline display, then read the solver results. Streamlines visualize a computed field. Smooth-looking lines alone do not demonstrate lower drag.')
 g.para('مدل جریان سریع، همهٔ اثرهای لزج، جدایش، آشفتگی و اثر نصب واقعی ملخ را پوشش نمی‌دهد. مقایسه باید با فرض‌ها و حدود حل خوانده شود، نه به‌عنوان CFD کامل تأییدشده.','The fast flow model does not cover every viscous, separation, turbulent or installed-propeller effect. Read comparisons with the assumptions and limitations, not as fully validated CFD.')
 g.title('طراحی برای پرواز / نتیجهٔ اصلاحات','Flight sizing / refinement results')
 g.para('در نسخهٔ مرجع، فرم سایزینگ اجازهٔ تغییر فرض‌های بال، کابل، پسا و بازهٔ انرژی را می‌دهد. محاسبهٔ مجدد را بزنید، وضعیت پایان حل را ببینید و سپس جدول‌ها و پلات‌ها را مقایسه کنید. در نسخهٔ O، پیوند طراحی به نتیجهٔ اصلاحات هدایت می‌شود.','For the baseline, sizing lets you change wing, cable, drag and energy-horizon assumptions. Recalculate, wait for completion, then compare tables and plots. For refined O, the sizing link opens refinement results.')
 g.para('به‌طور جداگانه توان، تریم، بارها، تغییرشکل و موارد حل‌نشده را بررسی کنید. خروجی‌های JSON، CSV یا چاپ PDF را فقط در صفحه‌هایی که این دکمه‌ها دارند استفاده کنید. عدد سبز یک معیار، معیارهای دیگر را تأیید نمی‌کند.','Review power, trim, loads, deformation and unresolved criteria separately. Use JSON, CSV or Print/PDF where those controls are provided. A green result for one criterion does not validate the others.')
 g.box('انتخاب یک جنس یا کوچک‌کردن عدد پسا در فرم، بهینه‌سازی واقعی را اثبات نمی‌کند. برای نتیجهٔ قابل دفاع، فرض، نسخه، شرایط و روش حل باید همراه خروجی بمانند.','Selecting a material or lowering a drag input is not proof of a real improvement. Keep assumptions, revision, conditions and solution method with every result.')
 g.begin('تصمیم طراحی، جرم و هزینه','Design decisions, mass & cost','06 / COMPARE ASSUMPTIONS')
 g.title('آزمایش تصمیم‌های طراحی','Design decision study')
 g.para('پنجرهٔ آزمایش طراحی را باز کنید؛ از سناریوی آماده شروع کنید یا ورودی‌ها را تغییر دهید و «محاسبه و مقایسه» را بزنید. اثر جرم خلبان، توان، قطر فرضی ملخ، نسبت انتقال و بازده‌ها را در محاسبات مقایسه کنید.','Open Design study, start from a preset or edit inputs, then Calculate & compare. Explore pilot mass, power, assumed propeller diameter, transmission ratio and efficiencies in the calculation.')
 g.para('این پنجره همهٔ جزئیات مدل سه‌بعدی را بازطراحی نمی‌کند. برای نمونه تغییر قطر یا نسبت انتقال در سناریو، به معنی ساخت هندسهٔ جدید تأییدشده نیست. مرجع و سناریو را با نام خودشان مقایسه کنید.','This dialog does not redesign every 3D component. For example, changing diameter or ratio in a scenario does not produce verified new hardware geometry. Compare baseline and scenario using their own labels.')
 g.title('جرم و مرکز جرم','Mass & centre of gravity')
 g.para('جدول قطعات، جرم تخصیص‌یافته و جرم‌های بدون جانمایی را ببینید. بازهٔ حساسیت مرکز جرم، محدودهٔ مجاز پرواز نیست. تغییر ظاهر مدل و بازکردن مونتاژ، این بودجه را تغییر نمی‌دهد. جدول جرم و متریال را می‌توان به CSV دریافت کرد.','Inspect allocated part mass and unlocated reserves. The CG sensitivity interval is not an approved flight envelope. Appearance changes and explosion do not change the mass budget. Export the mass and materials ledger as CSV.')
 g.title('برآورد هزینه','Cost estimate')
 g.para('در آزمایش طراحی، بخش برآورد قیمت را باز کنید و واحد پول، جنس و استعلام نصب‌شدهٔ هر ردیف را وارد کنید. خانهٔ خالی یعنی نامعلوم؛ صفر یعنی هزینهٔ صفرِ تأییدشده. انتخاب جنس به‌تنهایی قیمت بازار تولید نمی‌کند.','Expand the cost section in Design study. Select currency and material option, then enter an installed quote for each row. Blank means unknown; zero means a confirmed zero cost. Material selection does not generate market prices.')
 g.begin('ساخت بال و گزینهٔ مداومت','Construction & optional endurance','07 / REVIEW THE DEVELOPMENT PATH')
 g.title('ساخت بال و بدنه','Wing & body workshop')
 g.para('این صفحه مسیر پیشنهادی ساخت، مسیر بار، تیر، ریب، مهار و بدنه را توضیح می‌دهد. فرض‌های مصالح، اتصالات و آزمون‌ها را بخوانید. توضیح مراحل، جای نقشهٔ ساخت تأییدشده یا آزمون بار را نمی‌گیرد.','This workspace explains proposed construction, load paths, spar, ribs, bracing and body. Review material, joint and test assumptions. A process guide does not replace verified manufacturing drawings or load tests.')
 g.title('مداومت ۳۰ دقیقه؛ اختیاری P','Optional 30-minute endurance P')
 g.para('از انتخاب نسخه یا دکمهٔ مداومت وارد شوید. چهار حالت پژوهشی را مقایسه کنید. در مدل سه‌بعدی، اسکلت، بازکردن اجزا و پیچش محاسباتی قابل مشاهده‌اند. پوشش مهار، جانمایی پیشنهادی است و به‌تنهایی کاهش پسا را اثبات نمی‌کند.','Enter through the revision selector or endurance button. Compare four research cases. Inspect structure, exploded assembly and calculated wing twist. The brace fairing is proposed packaging; its displayed shape does not prove drag reduction.')
 g.para('CP، ذخیرهٔ W′، افت فرضی توان و هدف کروز را تغییر دهید و محاسبه کنید. این فرم دفتر انرژی را دوباره حل می‌کند؛ هندسه، هوا و حل آیرودینامیک از نقاط پژوهشی ثابت‌اند. نمودار از پایان صعود آغاز می‌شود و هزینهٔ شروع و صعود قبلاً کسر شده است.','Edit CP, W′, assumed power decline and cruise target, then calculate. The form recomputes the energy ledger; geometry, atmosphere and aerodynamic operating points remain fixed. The chart starts after climb, with start and climb costs already deducted.')
 g.box('نمونهٔ پیش‌فرض: جرم کل هدف ۱۱۳٫۶۳ کیلوگرم، توان کروز ۲۸۷٫۷ وات و حدود ۴۱٫۷ دقیقه تا کف ذخیره. نتیجه مشروط به شروع کمکی و فرض‌های خلبان است؛ کاهش خالص ۴ کیلوگرم و مرکز جرم هنوز بسته نشده‌اند. این عدد تضمین پرواز واقعی نیست.','Default example: target total mass 113.63 kg, cruise pedal power 287.7 W and about 41.7 minutes to the reserve floor. This assumes an assisted start and specified pilot inputs. The net 4 kg reduction and CG remain open. It is not a real-flight guarantee.')
 g.link(g.p('بازکردن گزینهٔ مداومت','Open optional endurance'),'/endurance')
 g.begin('دریافت خروجی و حریم بازدید','Downloads & activity transparency','08 / PRACTICAL NOTES')
 g.title('راهنما و خروجی‌ها','Guide & exports')
 g.para('در بالای صفحه از «راهنمای استاد · PDF» استفاده کنید. در پنل انگلیسی، راهنما و فایل انگلیسی ارائه می‌شوند. فایل راهنما مستقل از پنل قابل خواندن است؛ گذرواژه در آن قرار ندارد. دانلود فایل به معنی ثبت زمان مطالعهٔ PDF نیست.','Use Professor guide · PDF at the top. English mode provides the English introduction and PDF. The manual can be read independently; it contains no password. Downloading it does not measure PDF reading time.')
 g.title('چه چیزی ثبت می‌شود؟','What is recorded?')
 g.para('برای حساب dr-banazadeh، ورود موفق، صفحه و بخش، نسخه و زبان، درخواست دریافت راهنما و زمان فعال تقریبی برای ادمین ثبت می‌شود. فقط مدیر به گزارش دسترسی دارد. محتوای فیلدها، رمز، صدا، ویدئو و تصویر صفحه در این گزارش جمع‌آوری نمی‌شود.','For dr-banazadeh, successful sign-ins, page and section, configuration and language, guide requests and approximate active time are recorded for the administrator. Only administrators can access the report. Field contents, passwords, audio, video and screen recordings are not collected by this report.')
 g.para('زمان فقط در تب قابل مشاهده و دارای فوکوس شمرده می‌شود و پس از ۶۰ ثانیه بدون تعامل متوقف می‌شود. ثبت حدود هر ۱۵ ثانیه به‌روز می‌شود؛ زمان حضور، اثبات توجه یا خواندن نیست. قطع شبکه و بستن ناگهانی می‌تواند داده را ناقص کند. بازهٔ نگهداری ۹۰ روز است؛ دادهٔ قدیمی در مراجعهٔ بعدی پاک می‌شود.','Time counts only while the tab is visible and focused, stopping after 60 seconds without interaction. Updates arrive about every 15 seconds; presence does not prove attention or reading. Network loss and abrupt closure may leave gaps. The retention window is 90 days; old records are cleared on the next visit.')
 g.title('اگر نتیجه یا مدل دیده نشد','If the model or result is missing')
 g.para('ابتدا پایان بارگذاری را بررسی کنید و صفحه را تازه کنید. برای سه‌بعدی از مرورگر دارای WebGL استفاده کنید. اگر نشست تمام شده، دوباره وارد شوید. برای گزارش ایراد، نام صفحه، نسخهٔ طرح، ورودی‌ها و پیام نمایش‌داده‌شده را یادداشت کنید.','Wait for loading to finish, then refresh if needed. Use a WebGL-capable browser for 3D. Sign in again if the session expires. When reporting an issue, note the page, revision, inputs and displayed message.')
 g.box('واژه‌ها: CG مرکز جرم؛ CP توان بحرانی نمونهٔ خلبان؛ W′ ذخیرهٔ کار بالاتر از CP؛ Pusher ملخ عقب؛ Tractor ملخ جلو.','Terms: CG = centre of gravity; CP = pilot critical power; W′ = work capacity above CP; pusher = rear propeller; tractor = front propeller.')
 g.save();print(g.path)
