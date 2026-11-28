from model import *
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color, black, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import pypdfium2 as pdfium
import arabic_reshaper
from bidi.algorithm import get_display
pdfmetrics.registerFont(TTFont('BN','/Users/amirtaha/Library/Fonts/B-NAZANIN.TTF'))
mm=72/25.4; PW=420*mm; PH=297*mm
INK=HexColor('#262B2D'); GOLD=HexColor('#A17D45'); BLUE=HexColor('#527485'); PALE=HexColor('#F7F6F2')
def txt(c,x,y,t,size=9,color=INK,align='left'):
    c.setFillColor(color);c.setFont('Helvetica',size)
    {'left':c.drawString,'right':c.drawRightString,'center':c.drawCentredString}[align](x,y,t)
def fa(c,x,y,t,size=14):
    c.setFillColor(INK);c.setFont('BN',size);c.drawRightString(x,y,get_display(arabic_reshaper.reshape(t)))
def line(c,a,b,col=INK,lw=.6,dash=None):
    c.setStrokeColor(col);c.setLineWidth(lw);c.setDash(dash or []);c.line(*a,*b);c.setDash([])
def poly(c,pts,fill=None,lw=.8,col=INK,close=True):
    path=c.beginPath();path.moveTo(*pts[0])
    for p in pts[1:]:path.lineTo(*p)
    if close:path.close()
    c.setStrokeColor(col);c.setLineWidth(lw)
    if fill:c.setFillColor(fill)
    c.drawPath(path,stroke=1,fill=int(bool(fill)))
def circ(c,p,r,col=INK,lw=.7):
    c.setStrokeColor(col);c.setLineWidth(lw);c.circle(*p,r,stroke=1,fill=0)
def dim(c,a,b,label,off=20):
    ax,ay=a;bx,by=b;d=np.array([bx-ax,by-ay]);L=np.linalg.norm(d);u=d/L;n=np.array([-u[1],u[0]])
    a=np.array(a);b=np.array(b);a2=a+n*off;b2=b+n*off
    ext=4 if off>0 else -4
    for p,q in [(a,a2),(b,b2)]:line(c,p+n*(2 if off>0 else -2),q+n*ext,BLUE,.35)
    line(c,a2,b2,BLUE,.4)
    for pt,sgn in [(a2,1),(b2,-1)]:poly(c,[pt,pt+u*sgn*5+n*1.6,pt+u*sgn*5-n*1.6],fill=BLUE,lw=.3,col=BLUE)
    mid=(a2+b2)/2+n*4
    c.saveState();c.translate(*mid);ang=math.degrees(math.atan2(u[1],u[0]));c.rotate(ang)
    w=pdfmetrics.stringWidth(label,'Helvetica',8);c.setFillColor(white);c.rect(-w/2-3,-1,w+6,10,fill=1,stroke=0)
    txt(c,0,0,label,8,BLUE,'center');c.restoreState()
def leader(c,point,elbow,end,label):
    line(c,point,elbow,BLUE,.4);line(c,elbow,end,BLUE,.4)
    circ(c,point,1.4,BLUE,.5);txt(c,end[0],end[1]+4,label,8,BLUE)
def sheet(name,title,fatitle,scale):
    c=canvas.Canvas(str(A/(name+'.pdf')),pagesize=(PW,PH));c.setTitle(title);c.setAuthor('HPA-24 design study')
    c.setStrokeColor(INK);c.setLineWidth(.7);c.rect(10*mm,10*mm,400*mm,277*mm)
    txt(c,16*mm,PH-18*mm,title,15);fa(c,PW-16*mm,PH-19*mm,fatitle,15)
    txt(c,16*mm,PH-25*mm,'HPA-24  /  STAGE 1  /  PARAMETRIC GEOMETRY  /  REVISION B',8,BLUE)
    line(c,(10*mm,33*mm),(410*mm,33*mm),INK,.5)
    for x in [285,334,370]:line(c,(x*mm,10*mm),(x*mm,33*mm),INK,.5)
    txt(c,16*mm,24*mm,'GEOMETRY DEFINITION FOR CONCEPT REVIEW',10)
    txt(c,16*mm,17*mm,'Units: mm  |  Written dimensions govern  |  No fabrication tolerances assigned',8)
    txt(c,290*mm,26*mm,'DRAWING',7,BLUE);txt(c,290*mm,16*mm,name,14)
    txt(c,339*mm,26*mm,'SCALE ON A3',7,BLUE);txt(c,339*mm,16*mm,scale,11)
    txt(c,375*mm,26*mm,'REV / DATE',7,BLUE);txt(c,375*mm,16*mm,'B / 2026-10-12',8)
    return c
def done(c,n):
    c.save();pdf=pdfium.PdfDocument(str(A/(n+'.pdf')));pdf[0].render(scale=3).to_pil().save(A/(n+'.png'));pdf.close()
def planWing(c,P,ribs=True):
    poly(c,[P(1.45,-12),P(1.35,0),P(1.45,12),P(2.05,12),P(2.35,0),P(2.05,-12)],fill=PALE)
    if ribs:
        for yy in np.arange(-12,12.01,.25):
            cc=1-abs(yy)/30;le=1.6-.25*cc;line(c,P(le,yy),P(le+cc,yy),HexColor('#BABBB8'),.25)
    line(c,P(1.6,-12),P(1.6,12),BLUE,.4,[7,2,1,2])
    line(c,P(1.63,-12),P(1.65,0),INK,1);line(c,P(1.65,0),P(1.63,12),INK,1)
    for sg in [-1,1]:
        for yy in [4,8]:
            cc=1-yy/30;le=1.6-.25*cc;line(c,P(le,sg*yy),P(le+cc,sg*yy),INK,1)
        line(c,P(2.35-8/40-.25*(1-8/30),sg*8),P(2.35-11.5/40-.25*(1-11.5/30),sg*11.5),GOLD,1.3)
        for yy in [8,11.5]:
            cc=1-yy/30;le=1.6-.25*cc;line(c,P(le+.75*cc,sg*yy),P(le+cc,sg*yy),GOLD,.7)
def tailplan(c,P):
    poly(c,[P(6.425,-1.6),P(6.3625,0),P(6.425,1.6),P(6.925,1.6),P(7.1125,0),P(6.925,-1.6)],fill=PALE)
    line(c,P(6.775,-1.6),P(6.8875,0),GOLD,.9);line(c,P(6.8875,0),P(6.775,1.6),GOLD,.9)
def fin(c,P):
    poly(c,[P(6.2,1.8),P(6.55,3.1),P(7.01,3.1),P(7.2,1.8)],fill=PALE)
    line(c,P(6.85,1.8),P(6.849,3.1),GOLD,.9)

c=sheet('D01','GENERAL ARRANGEMENT','آرایش کلی و نمای روبه‌رو','1:70')
s=1000*mm/70;P=lambda x,y:(PW/2+y*s,735-x*s)
planWing(c,P)
line(c,P(-.3,0),P(8.15,0),BLUE,.45,[7,2,1,2])
poly(c,[P(0,0),P(.5,-.25),P(1.5,-.3),P(2.2,-.24),P(2.6,0),P(2.2,.24),P(1.5,.3),P(.5,.25)],fill=white)
line(c,P(1.7,0),P(7.65,0),INK,2);tailplan(c,P)
line(c,P(7.65,-1.36),P(7.65,1.36),GOLD,1.3)
dim(c,P(1.45,-12),P(1.45,12),'24000',52)
dim(c,P(6.925,-1.6),P(6.925,1.6),'3200',-30)
dim(c,P(7.65,-1.36),P(7.65,1.36),'2720 DIA',-33)
txt(c,49,731,'PLAN VIEW   1:70',10)
txt(c,820,520,'Wing shown in developed chord datum.',8)
txt(c,820,506,'Incidence and twist defined by D02.',8)
leader(c,P(1.65,6),(840,570),(865,570),'SPAR AXIS / WIRE STATION')
leader(c,P(2.05,-10),(120,566),(49,566),'AILERON HINGE')
F=lambda y,z:(PW/2+y*s,150+z*s)
line(c,F(-12.7,0),F(12.7,0),BLUE,.4,[7,2,1,2])
# Front silhouette from true transformed section coordinates.
for sign in [-1,1]:
    yy=np.linspace(0,12,97);zu=[];zl=[]
    for yi in yy:
        ps=np.array([wingpoint(yi,x,z) for x,z in foil]);zu.append(max(ps[:,2]));zl.append(min(ps[:,2]))
    poly(c,[F(sign*q,z) for q,z in zip(yy,zu)]+[F(sign*q,z) for q,z in zip(yy[::-1],zl[::-1])],fill=PALE,lw=.7)
    line(c,F(0,.55),F(sign*6,2.0),GOLD,.8)
poly(c,[F(-.3,.35),F(-.3,1.2),F(0,1.6),F(.3,1.2),F(.3,.35)],fill=white)
circ(c,F(0,1.85),1.36*s,GOLD,.65);line(c,F(0,1.8),F(0,3.1),INK,1.5)
line(c,F(-1.6,1.8),F(1.6,1.8),INK,1)
txt(c,49,322,'FRONT VIEW   1:70',10)
txt(c,49,307,'Unloaded geometry; no assumed aeroelastic dihedral imposed.',8)
dim(c,F(0,0),F(0,2),'2000 TO WING DATUM',-190)
txt(c,820,117,'Wire lower pickup z = 550',8)
txt(c,820,104,'Propeller lower tip z = 490',8)
done(c,'D01')

c=sheet('D02','WING DEFINITION','هندسهٔ بال و مقطع ایرفویل','AS SHOWN')
s=1000*mm/40;P=lambda x,y:(113+y*s,681-(x-1.35)*s)
plan=[P(1.35,0),P(1.45,12),P(2.05,12),P(2.35,0)]
poly(c,plan,fill=PALE)
for yy in np.arange(0,12.01,.25):
    cc=1-yy/30;le=1.6-.25*cc;line(c,P(le,yy),P(le+cc,yy),HexColor('#B8BAB8'),.3)
for yy in [4,8]:
    cc=1-yy/30;le=1.6-.25*cc;line(c,P(le,yy),P(le+cc,yy),INK,1)
line(c,P(1.65,0),P(1.63,12),INK,1.2);line(c,P(1.6,0),P(1.6,12),BLUE,.5,[7,2,1,2])
line(c,P(2.1-8/60,8),P(2.1-11.5/60,11.5),GOLD,1.3)
for yy in [8,11.5]:
    cc=1-yy/30;le=1.6-.25*cc;line(c,P(le+.75*cc,yy),P(le+cc,yy),GOLD,.7)
dim(c,P(1.35,0),P(1.35,12),'12000 SEMI-SPAN',50)
for a,z in [(0,4),(4,8),(8,12)]:dim(c,P(1.35,a),P(1.35,z),'4000',29)
dim(c,P(1.35,0),P(2.35,0),'1000 TRUE CHORD',-36)
dim(c,P(1.45,12),P(2.05,12),'600 TRUE CHORD',32)
txt(c,113,574,'DEVELOPED RIGHT HALF-WING  1:40  /  LEFT WING MIRRORED',10)
txt(c,113,557,'97 nominal rib stations at 250 pitch across full span; joint reinforcement ribs additional.',8)
txt(c,113,541,'Quarter-chord x = 1600; spar at 30% local chord; aileron y = 8000 ... 11500, aft 25%.',8)
# Root section exact source geometry, 1:5 scale.
sc=1000*mm/5;Q=lambda x,z:(113+x*sc,409+z*sc)
poly(c,[Q(x,z) for x,z in foil],fill=PALE,lw=1)
line(c,Q(0,0),Q(1,0),BLUE,.4,[7,2,1,2]);u,l=surf(.3)
circ(c,Q(.3,(u+l)/2),.06*sc,GOLD,1)
dim(c,Q(0,0),Q(1,0),'1000',-36)
leader(c,Q(.36,(u+l)/2),(443,435),(484,435),'OD 120 ENVELOPE ONLY')
txt(c,113,353,'ROOT SECTION  1:5  /  FX 76-MP-140',10)
txt(c,113,338,'Spar vertical centre at local mean ordinate; wall / laminate not assigned.',8)
txt(c,113,324,'Tip chord 600; spar envelope OD 60. Source: UIUC coordinate database.',8)
txt(c,758,480,'AIRFOIL PLACEMENT',10)
for j,t in enumerate(['Rotate about 25% chord.','Root incidence +3 deg.','Tip incidence +1 deg.','Linear washout = -2 deg.','z = 2000 at rotation axis.','Displayed section has zero incidence.']):txt(c,758,461-17*j,t,8)
# Engineering station table
cols=[113,242,386,531,679,847,1009]; heads=['y','Chord','x LE','x spar','Incidence','Spar OD']
for i,h in enumerate(heads):txt(c,(cols[i]+cols[i+1])/2,296,h,9,BLUE,'center')
for ri,yy in enumerate([0,2,4,6,8,10,12]):
    vals=[f'{1000*yy:.0f}',f'{1000*(1-yy/30):.1f}',f'{1350+1000*yy/120:.1f}',f'{1650-1000*yy/600:.1f}',f'{3-yy/6:.3f} deg',f'{120-5*yy:.0f}']
    for i,val in enumerate(vals):txt(c,(cols[i]+cols[i+1])/2,278-ri*19,val,8,INK,'center')
    line(c,(cols[0],273-ri*19),(cols[-1],273-ri*19),HexColor('#D9D9D9'),.4)
txt(c,113,121,'Plan coordinates are developed dimensions. Transform section points with the incidence in this table.',8)
done(c,'D02')

c=sheet('D03','FUSELAGE AND PROPULSION INTERFACES','نمای جانبی و رابط‌های بدنه','1:25')
s=1000*mm/25;Q=lambda x,z:(123+x*s,261+z*s)
line(c,Q(-.35,0),Q(8.35,0),BLUE,.45,[7,2,1,2])
poly(c,[Q(0,.55),Q(.45,1.15),Q(1.35,1.6),Q(2.3,1.3),Q(2.6,.6),Q(1.9,.35),Q(.4,.35)],fill=PALE)
line(c,Q(1.7,1.8),Q(7.65,1.85),INK,2)
line(c,Q(1.7,.55),Q(1.7,2.07),INK,1.5)
root=np.array([wingpoint(0,x,z) for x,z in foil]);poly(c,[Q(x,z) for x,_,z in root],fill=white,lw=1)
fin(c,Q);line(c,Q(6.3625,1.8),Q(7.1125,1.8),INK,1.8)
line(c,Q(7.65,.49),Q(7.65,3.21),GOLD,1.4)
poly(c,[Q(7.65,1.79),Q(7.75,1.85),Q(7.65,1.91)],fill=PALE)
for x,rr in [(1.1,.18),(2.2,.1)]:
    circ(c,Q(x,rr),rr*s,INK,1);line(c,Q(x,rr),Q(x,.4),INK,1)
circ(c,Q(.4,.8),.17*s,BLUE,.8);line(c,Q(.23,.8),Q(.57,.8),BLUE,.8)
poly(c,[Q(.85,.65),Q(1.45,.65),Q(1.6,1.12)],close=False,col=BLUE,lw=1.1)
line(c,Q(.4,.8),Q(1.7,1.8),GOLD,.7,[4,3]);line(c,Q(1.7,1.8),Q(7.65,1.85),GOLD,.7,[4,3])
circ(c,Q(cg,1),5,BLUE,.6);line(c,Q(cg-.09,1),Q(cg+.09,1),BLUE,.6);line(c,Q(cg,.91),Q(cg,1.09),BLUE,.6)
leader(c,Q(cg,1),(360,385),(435,385),'x CG = 1591 TARGET; z CG NOT DEFINED')
dim(c,Q(0,0),Q(7.75,0),'7750 OVERALL',-74)
dim(c,Q(0,0),Q(2.6,0),'2600 CABIN',-38)
dim(c,Q(7.65,.49),Q(7.65,3.21),'2720 DIA',-63)
dim(c,Q(1.6,2.3),Q(6.55,2.3),'4950 AC SPACING',72)
dim(c,Q(7.2,1.8),Q(7.65,1.8),'450',-100)
txt(c,123,746,'SIDE VIEW   1:25',10)
for j,t in enumerate(['Width: 600 exterior / 540 nominal interior. Pilot fit requires full-size mock-up.','Crank radius 170 shown for packaging. Drive path is schematic; bearings and guards require detail design.','Nominal propeller clearance 490; no allowance for ground pitch, uneven surface or blade deflection.','Longitudinal positions are dimensioned from nose datum; spinner end at x = 7750.']):txt(c,123,161-15*j,t,8)
done(c,'D03')

c=sheet('D04','EMPENNAGE AND CONTROL GEOMETRY','هندسهٔ دم و سطوح کنترل','1:10')
s=1000*mm/10;P=lambda x,y:(PW/2+y*s,696-(x-6.3625)*s)
tailplan(c,P);line(c,P(6.25,0),P(7.25,0),BLUE,.5,[7,2,1,2])
line(c,P(6.55,-1.6),P(6.55,1.6),BLUE,.5,[7,2,1,2])
for yy in np.arange(-1.6,1.61,.2):
    cc=.75-.25*abs(yy)/1.6;le=6.55-.25*cc;line(c,P(le,yy),P(le+cc,yy),HexColor('#B8BAB8'),.3)
dim(c,P(6.425,-1.6),P(6.425,1.6),'3200',42)
dim(c,P(6.425,1.6),P(6.925,1.6),'500',-29)
dim(c,P(6.3625,0),P(7.1125,0),'750',38)
txt(c,90,453,'HORIZONTAL TAIL PLAN  1:10',10)
txt(c,90,438,'Area = 2.000 m2; AR = 5.12; elevator = aft 30% local chord.',8)
Q=lambda x,z:(789+(x-6.2)*s,117+(z-1.8)*s)
fin(c,Q);dim(c,Q(6.2,1.8),Q(6.55,3.1),'1300 HEIGHT',0) if False else None
dim(c,Q(7.3,1.8),Q(7.3,3.1),'1300',-29)
dim(c,Q(6.2,1.8),Q(7.2,1.8),'1000',-15)
dim(c,Q(6.55,3.1),Q(7.01,3.1),'460',18)
txt(c,83,388,'VERTICAL TAIL   1:10',10)
txt(c,83,369,'Area = 0.949 m2; height = 1300.',9)
txt(c,83,351,'Rudder = aft 35% local chord.',9)
txt(c,83,333,'Root datum x = 6200, z = 1800.',9)
txt(c,83,315,'Tip leading edge x = 6550, z = 3100.',9)
txt(c,83,280,'CONTROL GEOMETRY SUMMARY',10)
for j,t in enumerate(['Aileron per side: 3500 span; 25% local chord; area 0.5906 m2.','Elevator total: 0.600 m2 before hinge gaps and centre cut-out.','Rudder area: 0.3322 m2 before hinge gaps and cut-outs.','Tail sections, hinge axes, horns, stops and deflections are not sized.','Tail volume coefficients: Vh = 0.631; Vv = 0.0102 (reference arm 4950).','No aeroelastic deformation included in these nominal dimensions.']):txt(c,83,261-19*j,t,8)
done(c,'D04')
print('Generated four A3 drawing sheets.')
