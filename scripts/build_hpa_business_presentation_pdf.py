"""English presentation edition, using the same editorial data and scenario model as the site."""
import json,shutil
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph,Table,TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from xml.sax.saxutils import escape
R=Path(__file__).resolve().parents[1];D=json.loads((R/'hpa3d/static/business-data.json').read_text());S=json.loads((R/'hpa3d/reviews/business-plan/scenarios.json').read_text());OUT=R/'output/pdf/HPA_Venture_Catalogue_EN.pdf'
pdfmetrics.registerFont(TTFont('Text','/Library/Fonts/Arial Unicode.ttf'))
c=canvas.Canvas(str(OUT),pagesize=(595,842));c.setTitle('Our Human Power Flight Business Plan');c.setAuthor('; '.join(D['authors']))
W,H=595,842;M=44;CW=W-2*M;n=0;y=0;title=''
styles={k:ParagraphStyle(k,fontName='Text',fontSize=z,leading=l,textColor=HexColor(cl)) for k,z,l,cl in [('body',10,15,'#eef1ed'),('lead',12,18,'#a9bdc2'),('title',25,32,'#d9c498'),('cell',8,12,'#eef1ed'),('head',8,12,'#70d6bd')]}
def page(t=None):
 global n,y,title
 if n:c.showPage()
 if t:title=t
 n+=1;c.setFillColor(HexColor('#0b161e'));c.rect(0,0,W,H,fill=1,stroke=0);c.setFillColor(HexColor('#70d6bd'));c.setFont('Text',8);c.drawString(M,H-34,'HUMAN POWER FLIGHT / OUR BUSINESS PLAN');c.setFillColor(HexColor('#a9bdc2'));c.drawString(M,35,'PLANNING ESTIMATES / CONCEPT ILLUSTRATIONS');c.drawRightString(W-M,35,str(n));y=H-75
 p(title,'title',18)
def p(s,style='body',gap=10):
 global y
 o=Paragraph(escape(str(s)),styles[style]);_,h=o.wrap(CW,H)
 if y-h<65:page()
 o.drawOn(c,M,y-h);y-=h+gap

def table(rows):
 global y
 for i,row in enumerate(rows):
  cells=[Paragraph(escape(str(x)),styles['head' if i==0 else 'cell']) for x in row];t=Table([cells],colWidths=[CW/len(row)]*len(row));t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('BACKGROUND',(0,0),(-1,-1),HexColor('#19313b' if i==0 else '#0b161e')),('LINEBELOW',(0,0),(-1,-1),.4,HexColor('#2b454f')),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]));_,h=t.wrap(CW,H)
  if y-h<65:page();table([rows[0]])
  t.drawOn(c,M,y-h);y-=h
 y-=15
page('Our vision of human-powered flight')
p('We will build a coastal academy, a supervised flight experience and a small-series aircraft business.','lead')
c.drawImage(str(R/'hpa3d/static/business-images/coastal-hero.png'),M,y-260,width=CW,height=260,mask='auto',preserveAspectRatio=True,anchor='c');y-=280
p('Presentation basis: this business case assumes delivery of an aircraft suitable for the intended flight operation. Operating permission and insurance are workstreams in our rollout. Monetary amounts are planning estimates and the images are concept illustrations.')
p('Our team: '+ ' | '.join(D['authors']))
page('Our investment and return scenarios')
p('Our presentation case combines full development with flight revenue from operating Year 3. We retain a ground-only comparison and demand sensitivities. All figures below are planning estimates in EUR.','lead')
rows=[['Scenario','Mature annual cash','Payback / years','10-year NPV']]
for k,label in [('flight','Our commercial flight case'),('base','Full development / ground income'),('ground','Ground academy only'),('down','Ground-income downside'),('up','Ground-income upside')]:
 r=S[k];rows.append([label,f"{r['cash']:,.0f}",f"{r['payback']:.1f}" if r['payback'] else '>10',f"{r['npv']:,.0f}"])
table(rows)
r=S['flight'];p(f"Our flight case: initial investment EUR {r['initial']:,.0f}; peak funding EUR {r['peak']:,.0f}; mature revenue EUR {r['revenue']:,.0f}; mature EBITDA EUR {r['ebitda']:,.0f}.")
p('Payback starts at academy opening; pre-opening time is additional. Demand ramps 35%, 60%, 85%, 100%; fixed costs ramp 80%, 90%, 100%. Ten-year NPV uses 12%. Cash is EBITDA less replacement capital, before tax and financing. Inflation, terminal value, VAT timing and additional working-capital growth are outside this model.')
p('Our station capacity is 3 x 220 days x 8 hours x 65% = 3,432 hours/year. Courses use four hours and events six; standalone sessions use the balance. Flight capacity is 100 planned days x usable-weather fraction x four participant-days, capped by demand. We model flight contribution from Year 3.')
page('Our commercial-case cash flow')
table([['Year','Revenue / EUR','Cash / EUR','Cumulative / EUR'],['0','-','-650,000','-650,000']]+[[z['year'],f"{z['revenue']:,.0f}",f"{z['cash']:,.0f}",f"{z['cumulative']:,.0f}"] for z in r['years']])
p('Cumulative cash / EUR thousands; operating years 0-10','cell')
pts=[(0,-r['initial'])]+[(z['year'],z['cumulative']) for z in r['years']];lo=min(v for _,v in pts);hi=max(v for _,v in pts)
if y<235:page('Our cash recovery curve')
bottom=y-145
xx=lambda t:M+40+t*(CW-55)/10
yy=lambda v:bottom+(v-lo)/(hi-lo)*125
c.setFont('Text',7)
for v in [lo,0,hi]:
 c.setStrokeColor(HexColor('#2b454f'));c.line(M+40,yy(v),W-M,yy(v));c.setFillColor(HexColor('#a9bdc2'));c.drawString(M,yy(v),f'{v/1000:.0f}k')
c.setStrokeColor(HexColor('#70d6bd'));c.setLineWidth(2)
for a,b in zip(pts,pts[1:]):c.line(xx(a[0]),yy(a[1]),xx(b[0]),yy(b[1]))
for t,v in pts:c.drawCentredString(xx(t),bottom-14,str(t))
y=bottom-35
for ch in D['chapters']:
 page(ch['title']);p(ch['intro'],'lead')
 if ch.get('table'):table(ch['table'])
 for b in ch['bullets']:p(b)
for co in D['countries']:
 page(co['name']);p(co['fit'],'lead')
 for k in ['market','company','aviation','route','budget']:p(co[k])
 p('Sources: '+', '.join(co['sources']))
for name,title in [('leisure-welcome','Our coastal customer experience'),('leisure-flight','Our supervised flying experience')]:
 page(title);c.drawImage(str(R/f'hpa3d/static/business-images/{name}.png'),M,y-338,width=CW,height=338,mask='auto');y-=365;p('Concept illustration for our planned visitor journey. We will welcome customers, assess readiness and organise single-seat flying for qualified participants, with a separate viewing area for friends and family.')
page('Our sources')
for src in D['sources']:
 p('['+src['id']+'] '+src['title']);p(src['url'],'cell',13)
c.save();shutil.copy2(OUT,R/'hpa3d/static/guides'/OUT.name);print(OUT,n,'pages')
