import json,sys,shutil
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
ROOT=Path(__file__).resolve().parents[1];sys.path.append(str(ROOT/'tmp/hpa_revB/lib'))
import arabic_reshaper
from bidi.algorithm import get_display
D=json.loads((ROOT/'hpa3d/static/business-data-fa.json').read_text());S=json.loads((ROOT/'hpa3d/reviews/business-plan/scenarios.json').read_text())
OUT=ROOT/'output/pdf/HPA_Venture_Catalogue_FA.pdf'
pdfmetrics.registerFont(TTFont('FA',str(ROOT/'hpa3d/static/BNazanin.ttf')));pdfmetrics.registerFont(TTFont('Latin','/Library/Fonts/Arial Unicode.ttf'))
W,H=595,842;M=45;CW=W-2*M;n=0;y=0
c=canvas.Canvas(str(OUT),pagesize=(W,H));c.setTitle(D['title']);c.setAuthor(' / '.join(D['authors']))
def runs(s,size):
 out=[]
 for ch in get_display(arabic_reshaper.reshape(str(s)),base_dir='R'):
  font='FA' if ord(ch) in pdfmetrics.getFont('FA').face.charWidths else 'Latin';z=size if font=='FA' else size*.78
  if out and out[-1][0:2]==[font,z]:out[-1][2]+=ch
  else:out.append([font,z,ch])
 return out
def width(s,size):return sum(pdfmetrics.stringWidth(t,f,z) for f,z,t in runs(s,size))
def draw(s,x,yy,size=13,color='#eef1ed'):
 c.setFillColor(HexColor(color));x-=width(s,size)
 for f,z,t in runs(s,size):c.setFont(f,z);c.drawString(x,yy,t);x+=pdfmetrics.stringWidth(t,f,z)
def wrap(s,size,w):
 lines=[];cur=''
 for word in str(s).split():
  nxt=(cur+' '+word).strip()
  if cur and width(nxt,size)>w:lines.append(cur);cur=word
  else:cur=nxt
 if cur:lines.append(cur)
 return lines
section=''
def page(title=''):
 global n,y,section
 if n:c.showPage()
 n+=1;section=title or section;c.setFillColor(HexColor('#0b161e'));c.rect(0,0,W,H,fill=1,stroke=0)
 draw('HUMAN POWER FLIGHT',W-M,H-35,11,'#70d6bd');draw('طرح کسب‌وکار | نسخهٔ فارسی',W-M,42,10,'#a9bdc2');draw(str(n),M+15,42,11,'#d9c498')
 c.setStrokeColor(HexColor('#2b454f'));c.line(M,58,W-M,58);y=H-83
 for line in wrap(section,25,CW):draw(line,W-M,y,25,'#d9c498');y-=34
 y-=12

def text(s,size=12,color='#eef1ed',gap=12):
 global y
 for line in wrap(s,size,CW):
  if y<85:page()
  draw(line,W-M,y,size,color);y-=size*1.45
 y-=gap

def table(rows):
 global y
 w=CW/len(rows[0]);header=rows[0]
 for i,row in enumerate(rows):
  lines=[wrap(v,11,w-16) for v in row];h=max(map(len,lines))*17+18
  if y-h<80:page();table([header])
  if i==0:c.setFillColor(HexColor('#19353e'));c.rect(M,y-h+7,CW,h,stroke=0,fill=1)
  for j,ls in enumerate(lines):
   for k,line in enumerate(ls):draw(line,W-M-j*w-8,y-8-k*17,11,'#70d6bd' if i==0 else '#eef1ed')
  y-=h;c.setStrokeColor(HexColor('#2b454f'));c.line(M,y+7,W-M,y+7)
 y-=15
page('پرواز انسان‌نیرو | طرح کسب‌وکار ما')
text('برنامهٔ ما: آکادمی ساحلی، تجربهٔ پرواز تحت نظارت و تولید کم‌تیراژ پرنده.',20,'#70d6bd',30)
text('راهبرد تجاری، پنج بازار بین‌المللی، مدل مالی، تولید، آماده‌سازی خلبان، بیمه و تجهیزات سبک',17)
text('مبنای ارائهٔ ما دستیابی به پرندهٔ مناسب عملیات پروازی مورد نظر است. ساخت، مجوز بهره‌برداری و بیمه را در برنامهٔ راه‌اندازی لحاظ می‌کنیم. ارقام مالی برآورد برنامه‌ریزی و تصاویر، تصویرسازی مفهومی طرح‌اند.',15)
text('تاریخ بررسی منابع: ۱۷ اکتبر ۲۰۲۶ | مبنای مالی: یورو',13,'#d9c498')
text('تیم پروژه',16,'#70d6bd');text(' • '.join(D['authors']),15)
page('خلاصهٔ مالی و سناریوها')
rows=[['سناریو','نقدینگی سالانه / یورو','بازگشت / سال','ارزش فعلی خالص / یورو']]
for key,label in [('ground','فقط آکادمی زمینی'),('base','توسعهٔ کامل با درآمد زمینی'),('flight','سناریوی تجاری ما با پرواز'),('down','بدبینانه'),('up','خوش‌بینانه')]:
 r=S[key];rows.append([label,f"{r['cash']:,.0f}",f"{r['payback']:.1f}" if r['payback'] else 'بیش از ۱۰',f"{r['npv']:,.0f}"])
table(rows)
text('دورهٔ بازگشت از آغاز بهره‌برداری آکادمی است؛ زمان راه‌اندازی به آن اضافه می‌شود. سناریوی تجاری ارائهٔ ما، درآمد پرواز را از سال سوم بهره‌برداری در نظر می‌گیرد. نرخ تنزیل ده‌ساله ۱۲٪ است.')
text('در حالت پایه: درآمد سالانه ۵۳۶ هزار، هزینهٔ مستقیم ۱۳۵ هزار، هزینهٔ ثابت ۲۶۰ هزار و جریان نقدی پس از جایگزینی تجهیزات ۱۲۱ هزار یورو است. سرمایهٔ اولیهٔ برنامهٔ کامل ۶۵۰ هزار و آکادمی زمینی ۱۶۰ هزار یورو است.')
text('رشد تقاضا در چهار سال نخست: ۳۵٪، ۶۰٪، ۸۵٪ و ۱۰۰٪. رشد هزینهٔ ثابت: ۸۰٪، ۹۰٪ و ۱۰۰٪. مالیات، تأمین مالی، تورم، افزایش سرمایهٔ در گردش و ارزش فروش نهایی در محاسبات نیستند؛ جریان نقدی تقریبی، سود خالص نیست.')
page('جریان نقدی ده‌سالهٔ سناریوی تجاری ما')
r=S['flight'];pts=[(0,-r['initial'])]+[(z['year'],z['cumulative']) for z in r['years']];lo=min(v for _,v in pts);hi=max(v for _,v in pts);top=y;bottom=y-165
xx=lambda t:M+40+t*(CW-50)/10;yy=lambda v:bottom+(v-lo)/(hi-lo)*145
c.setStrokeColor(HexColor('#70d6bd'));c.setLineWidth(2)
for a,b in zip(pts,pts[1:]):c.line(xx(a[0]),yy(a[1]),xx(b[0]),yy(b[1]))
for t,v in pts:draw(str(t),xx(t)+4,bottom-18,10)
y=bottom-45;text('محور افقی: سال بهره‌برداری | اعداد جدول: یورو',11,'#a9bdc2')
table([['سال','درآمد','جریان نقدی','نقدینگی تجمعی']]+[[z['year'],f"{z['revenue']:,.0f}",f"{z['cash']:,.0f}",f"{z['cumulative']:,.0f}"] for z in r['years']])
for ch in D['chapters']:
 page(ch['title']);text(ch['intro'],15,'#a9bdc2')
 if ch.get('table'):table(ch['table'])
 for b in ch['bullets']:text('• '+b)
for co in D['countries']:
 page(co['name']);text(co['fit'],15,'#70d6bd');text(co['market'])
 for key,label in [('company','ثبت شرکت'),('aviation','شواهد هزینهٔ هوانوردی'),('route','مسیر فعالیت'),('budget','بودجهٔ خدمات تخصصی')]:text(label,16,'#d9c498');text(co[key])
 text('منابع: '+', '.join(map(str,co['sources'])),11)
for asset,caption in [('leisure-welcome','تجربهٔ مشتری در مجموعهٔ ساحلی ما'),('leisure-flight','تجربهٔ پرواز تحت نظارت ما')]:
 page(caption);c.drawImage(str(ROOT/f'hpa3d/static/business-images/{asset}.png'),M,y-338,width=CW,height=338,mask='auto');y-=365;text('تصویرسازی مفهومی طرح ما؛ استقبال و آموزش مشتریان، ارزیابی آمادگی و پرواز تک‌نفره برای افراد واجد صلاحیت، همراه فضای جدا برای تماشاگران.')
page('منابع و مستندات')
for src in D['sources']:
 text('['+str(src['id'])+'] '+src['title'],12,gap=3)
 # clickable title and readable short domain avoid long overflowing URLs
 from urllib.parse import urlparse
 domain=urlparse(src['url']).netloc
 if y<90:page()
 draw(domain,W-M,y,10,'#70d6bd');c.linkURL(src['url'],(M,y-3,W-M,y+12),relative=0);y-=27
c.save();shutil.copy2(OUT,ROOT/'hpa3d/static/guides'/OUT.name);print(OUT,n,'pages')
