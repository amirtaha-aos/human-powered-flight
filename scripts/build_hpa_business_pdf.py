import json,math,shutil
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.platypus import Paragraph,Table,TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
ROOT=Path(__file__).resolve().parents[1]
data=json.loads((ROOT/'hpa3d/static/business-data.json').read_text());sc=json.loads((ROOT/'hpa3d/reviews/business-plan/scenarios.json').read_text())
OUT=ROOT/'output/pdf/HPA_Venture_Catalogue_EN.pdf';OUT.parent.mkdir(parents=True,exist_ok=True)
font='/Library/Fonts/Arial Unicode.ttf';pdfmetrics.registerFont(TTFont('Text',font))
W,H=595.28,841.89;M=43;CW=W-2*M
bg=HexColor('#0b161e');card=HexColor('#142b35');gold=HexColor('#d9c498');mint=HexColor('#70d6bd');muted=HexColor('#a9bdc2');white=HexColor('#eef1ed');line=HexColor('#2b454f')
c=canvas.Canvas(str(OUT),pagesize=(W,H));c.setTitle('Human Power Flight | Venture Plan & Concept Catalogue');c.setAuthor('; '.join(data['authors']));n=0;y=0
styles={k:ParagraphStyle(k,fontName='Text',fontSize=size,leading=lead,textColor=color,spaceAfter=0) for k,size,lead,color in [('body',9.3,14.5,white),('lead',11,17,muted),('small',7.3,11,muted),('cell',8,12,white),('head',8,12,mint)]}
def p(text,style='body',width=CW,x=M,gap=12):
 global y
 obj=Paragraph(escape(str(text)),styles[style]);_,h=obj.wrap(width,H)
 if y-h<57:raise RuntimeError(f'Overflow page {n}: {text[:90]} bottom={y-h}')
 obj.drawOn(c,x,y-h);y-=h+gap

def new(tag,title,subtitle=''):
 global n,y
 if n:c.showPage()
 n+=1;c.setFillColor(bg);c.rect(0,0,W,H,fill=1,stroke=0)
 c.setFillColor(mint);c.setFont('Text',8);c.drawString(M,H-35,'HUMAN POWER FLIGHT');c.setFillColor(muted);c.drawRightString(W-M,H-35,'VENTURE STUDY / 17 OCT 2026')
 c.setStrokeColor(line);c.line(M,52,W-M,52);c.setFillColor(muted);c.setFont('Text',7);c.drawString(M,35,'CONCEPT + BUSINESS PLANNING / NOT AN APPROVED AIRCRAFT');c.drawRightString(W-M,35,f'{n:02d}')
 y=H-80;c.setFillColor(gold);c.setFont('Text',9);c.drawString(M,y,tag);y-=40
 for part in title.split('\n'):
  c.setFillColor(white);c.setFont('Text',29);c.drawString(M,y,part);y-=38
 y-=6
 if subtitle:p(subtitle,'lead',gap=20)

def table(rows,widths=None):
 global y
 widths=widths or [CW/len(rows[0])]*len(rows[0])
 cells=[[Paragraph(escape(str(v)),styles['head' if i==0 else 'cell']) for v in row] for i,row in enumerate(rows)]
 t=Table(cells,colWidths=widths,hAlign='LEFT');t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),card),('LINEBELOW',(0,0),(-1,-1),.4,line),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
 _,h=t.wrap(CW,H)
 if y-h<57:raise RuntimeError(f'Table overflow page {n}, bottom {y-h}')
 t.drawOn(c,M,y-h);y-=h+18

def money(v):return f'EUR {v:,.0f}'
def airplane(cx,cy,scale=1):
 c.saveState();c.translate(cx,cy);c.scale(scale,scale);c.rotate(-18);c.setStrokeColor(gold);c.setFillColor(card);c.setLineWidth(1)
 def shape(points):
  a=c.beginPath();a.moveTo(*points[0]);[a.lineTo(*z) for z in points[1:]];a.close();c.drawPath(a,stroke=1,fill=1)
 shape([(-230,0),(-220,12),(-90,19),(90,19),(220,12),(230,0),(210,-12),(60,-15),(-60,-15),(-210,-12)])
 shape([(-9,45),(0,70),(9,45),(8,-20),(3,-130),(-3,-130),(-8,-20)])
 shape([(-60,-125),(-55,-115),(55,-115),(60,-125),(32,-134),(-32,-134)])
 c.setStrokeColor(mint);c.line(-205,-12,0,-40);c.line(0,-40,205,-12);c.setLineWidth(3);c.line(-22,-42,22,-42)
 c.setStrokeColor(gold);c.setLineWidth(.5)
 for x in [-170,-110,-55,55,110,170]:c.line(x,-13,x,15)
 c.restoreState()

new('INVESTMENT & CONCEPT CATALOGUE','A new kind of flight.\nA grounded plan.','A staged business for human-powered aviation: learn on the ground, prove the aircraft, then scale the experience.')
c.setStrokeColor(line)
for x in range(40,560,25):c.line(x,310,x,530)
for yy in range(310,550,25):c.line(40,yy,555,yy)
airplane(300,455,1)
y=290;p('ACADEMY FIRST  /  FLIGHT WHEN PROVEN  /  PRODUCTION WHEN REPEATABLE','small')
p('An English venture study covering five markets, transparent unit economics, cash-flow scenarios, manufacturing, pilot preparation, insurance and lightweight protection.','lead')
p('The present aircraft remains an unvalidated research concept. No customer-flight approval, insurance commitment or measured endurance is claimed. All commercial quantities and prices are assumptions unless explicitly sourced.','body')
p('PROJECT TEAM','small',gap=6);p(' | '.join(data['authors']),'small')

new('FINANCIAL SNAPSHOT','Returns depend on\nwhat you choose to build.','Base assumptions are deliberately visible. The academy can operate as a ground business; full aircraft development carries a much larger capital burden.')
rows=[['Scenario','Mature cash / year','Payback*','10-year NPV']]
for k,label in [('ground','Ground academy only'),('base','Full development / no flights'),('flight','Full / conditional flights'),('down','Full / downside'),('up','Full / upside')]:
 r=sc[k];rows.append([label,money(r['cash']),f"{r['payback']:.1f} years" if r['payback'] else '>10 years',money(r['npv'])])
table(rows,[165,113,85,CW-363])
p('*Operating years after academy opening. Initial setup time is additional. Flight scenario starts conditional revenue in Year 3; it is not permission to sell flights. NPV discounts ten annual cash flows at 12%.','small')
for k,label in [('base','Full programme'),('ground','Ground-only')]:
 r=sc[k];p(f"{label}: initial programme {money(r['initial'])}; peak funding {money(r['peak'])}. Peak funding includes subsequent operating deficits. No financing, tax or resale proceeds are modelled.")
p('Base mature academy: EUR 536,000 revenue; EUR 135,000 direct cost; EUR 401,000 contribution; EUR 260,000 fixed cost; EUR 141,000 EBITDA; EUR 20,000 replacement capital; EUR 121,000 annual cash proxy.','body')
p('Downside: 60% demand, 90% price, 115% cost. Upside: 130% demand, 110% price, unchanged costs, capped by station capacity. Sponsorship changes with demand; it is a sales target, not awarded funding.','body')
p('Decision: prove paying ground demand before committing the additional EUR 490k development envelope. A positive accounting margin alone does not justify the investment; the full base case has negative ten-year NPV.','lead')

new('FINANCIAL MODEL','The cash curve','Full programme base: EUR 650k initial outlay, no customer-flight revenue. All numbers are constant-EUR, unlevered and pre-tax assumptions.')
r=sc['base'];pts=[(0,-r['initial'])]+[(z['year'],z['cumulative']) for z in r['years']];lo=min(v for _,v in pts);hi=max(0,max(v for _,v in pts));top=y;bottom=y-190
xx=lambda t:M+40+t*(CW-55)/10;yy=lambda v:bottom+(v-lo)/(hi-lo)*165
c.setFont('Text',7)
for v in [lo,0,hi]:
 c.setStrokeColor(line);c.line(M+40,yy(v),W-M,yy(v));c.setFillColor(muted);c.drawString(M,yy(v),f'{v/1000:.0f}k')
c.setStrokeColor(mint);c.setLineWidth(2)
for (t,v),(t2,v2) in zip(pts,pts[1:]):c.line(xx(t),yy(v),xx(t2),yy(v2))
for t,v in pts:
 c.setFillColor(gold);c.circle(xx(t),yy(v),2.5,fill=1,stroke=0);c.setFillColor(muted);c.drawCentredString(xx(t),bottom-15,f'Y{t}')
y=bottom-40
table([['Year','Revenue','Cash after replacement','Cumulative'],['0','-','-650,000','-650,000']]+[[z['year'],f"{z['revenue']:,.0f}",f"{z['cash']:,.0f}",f"{z['cumulative']:,.0f}"] for z in r['years'][:5]],[45,125,175,CW-345])
p('Annual demand ramp: 35%, 60%, 85%, 100%; fixed costs: 80%, 90%, 100%. Replacement capital: EUR 20k each operating year. Mature EBITDA break-even revenue is approximately EUR 347.5k; cash break-even is EUR 374.3k at the assumed sales mix.','small')
p('Capacity: three stations x 220 days x 8 hours x 65% = 3,432 station-hours. Base use is 2,664 hours including 180 four-hour courses and 24 six-hour events. Optional flight throughput is min(demand, 100 days x usable-weather fraction x four participant-days).','small')
p('Cash proxy excludes tax, debt service, VAT timing, inflation and additional working-capital growth. Budget local taxes and financing separately. No terminal value. Ground-only EUR 160k includes equipment, fit-out and reserve; it does not pay for a flying prototype.','small')

for i,ch in enumerate(data['chapters']):
 new(ch['tag'],ch['title'],ch['intro'])
 if ch.get('table'):table(ch['table'],[170,110,CW-280])
 if i==4:new('05 / PRODUCTION CAPACITY','Production rhythm'.replace('\n',' '),'Retain a small, skilled team only when orders and repeatable quality justify the capacity.')
 for b in ch['bullets']:p('- '+b,'body',gap=10)
 if i==2:
  for j in range(0,len(data['countries']),2):
   new('MARKET ACCESS / COUNTRY BRIEFS','Countries and permission','Published fees are in local currency. EUR allowances are internally estimated professional-work budgets, not statutory fees or guaranteed total approval costs.')
   for co in data['countries'][j:j+2]:
    p(co['name'].upper()+' / '+co['fit'],'lead',gap=8)
    for key,label in [('market','Cultural fit'),('company','Company'),('aviation','Aviation fee evidence'),('route','Operating route'),('budget','Allowance')]:p(label+': '+co[key],'small',gap=8)
    p('Evidence: '+', '.join('['+s+']' for s in co['sources']),'small',gap=15)

for start in range(0,len(data['sources']),10):
 new('SOURCE REGISTER','Evidence, not endorsement.','Sources checked 17 October 2026. Rules and published fees may change. The source IDs connect to the country briefs and chapter references.')
 for s in data['sources'][start:start+10]:
  p('['+s['id']+'] '+s['title'],'body',gap=4)
  # Link separately using wrapped paragraph; no tracking URLs.
  link=Paragraph('<link href="'+escape(s['url'],{'"':'&quot;'})+'" color="#70d6bd">'+escape(s['url'])+'</link>',styles['small']);_,h=link.wrap(CW,H)
  if y-h<57:raise RuntimeError('Source overflow')
  link.drawOn(c,M,y-h);y-=h+17
c.save();dest=ROOT/'hpa3d/static/guides'/OUT.name;dest.parent.mkdir(exist_ok=True);shutil.copy2(OUT,dest)
print(json.dumps({'pdf':str(OUT),'pages':n,'bytes':OUT.stat().st_size}))
