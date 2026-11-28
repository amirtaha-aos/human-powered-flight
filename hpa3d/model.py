"""Parametric HPA-24 concept, metres. No external Python dependencies.

Report axes: x aft of nose, y right, z up. Viewer axes: X=y, Y=z, Z=3.875-x.
Airfoil source: UIUC FX 76-MP-140. Small hardware is illustrative, not sized CAD.
"""
from pathlib import Path
from math import sin, cos, pi, radians, sqrt
import bisect
from wing_planform import chord, AREA, TIP_START, TIP_END

ROOT=Path(__file__).resolve().parent
# Rev J: longer, smooth afterbody; pedal and shoulder envelope retained.
# Shape proposal only: no unearned drag reduction is applied to flight calculations.
POD_CONTROL=[(0,.69,.015,.025),(.25,.76,.34,.45),(.65,.80,.35,.49),
             (1.2,.88,.33,.55),(1.7,.90,.30,.49),(2.15,.80,.23,.38),
             (2.65,.67,.14,.24),(3.15,.60,.055,.10),(3.4,.59,.012,.025)]
def smooth_pod(control):
    xs=[a[0] for a in control];out=[]
    slopes=[]
    for k in range(1,4):
        d=[(b[k]-a[k])/(b[0]-a[0]) for a,b in zip(control,control[1:])]
        m=[d[0]]
        for j in range(1,len(d)):
            h0=xs[j]-xs[j-1];h1=xs[j+1]-xs[j]
            m.append(0 if d[j-1]*d[j]<=0 else 3*(h0+h1)/((2*h1+h0)/d[j-1]+(h1+2*h0)/d[j]))
        m.append(d[-1]);slopes.append(m)
    for j,(a,b) in enumerate(zip(control,control[1:])):
        for n in range(4):
            t=n/4;h=b[0]-a[0];row=[a[0]+h*t]
            for k in range(1,4):
                m=slopes[k-1];row.append((2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*h*m[j]+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*h*m[j+1])
            out.append(tuple(row))
    return out+[control[-1]]
POD_STATIONS=smooth_pod(POD_CONTROL)
coords=[tuple(map(float,l.split())) for l in (ROOT/'data/fx76mp140.dat').read_text().splitlines()[1:] if len(l.split())==2]
ile=min(range(len(coords)),key=lambda i:coords[i][0])
upper=list(reversed(coords[:ile+1]));lower=coords[ile:]
def interp(arr,x):
    i=max(1,min(len(arr)-1,bisect.bisect_left([p[0] for p in arr],x)))
    a,b=arr[i-1],arr[i];t=(x-a[0])/(b[0]-a[0]);return a[1]+t*(b[1]-a[1])
def pos(x,y,z):return [round(y,6),round(z,6),round(3.875-x,6)]
def wing(y,xf,zf):
    c=chord(y);theta=radians(3-abs(y)/6);dx=(xf-.25)*c;zz=zf*c
    return pos(1.6+dx*cos(theta)+zz*sin(theta),y,2-dx*sin(theta)+zz*cos(theta))
def curve(points,material='carbon',radius=.009,role='structure'):
    return dict(kind='curve',points=points,material=material,radius=radius,role=role)
def rod(a,b,r=.025,material='carbon',r2=None):return dict(kind='rod',a=a,b=b,radius=r,radius2=r if r2 is None else r2,material=material,role='structure')
def ball(center,scale,material='carbon'):return dict(kind='sphere',center=center,scale=scale,material=material)
def box(center,size,material='carbon'):return dict(kind='box',center=center,size=size,material=material)
def ring(center,radius,tube=.015,axis='x',material='metal'):return dict(kind='ring',center=center,radius=radius,tube=tube,axis=axis,material=material)
def mesh(vertices,indices,material='film',role='skin'):return dict(kind='mesh',vertices=vertices,indices=indices,material=material,role=role)
def patch(fn,nu=32,nv=12,material='film',role='skin'):
    verts=[];idx=[]
    for j in range(nv+1):
        for i in range(nu+1):verts.extend(fn(i/nu,j/nv))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i;b=a+1;c=a+nu+1;d=c+1;idx.extend([a,c,b,b,c,d])
    return mesh(verts,idx,material,role)
def wing_skin(y0,y1,x0=0,x1=1,material='film'):
    items=[]
    for arr in [upper,lower]:
        items.append(patch(lambda u,v:wing(y0+(y1-y0)*v,x0+(x1-x0)*(.5-.5*cos(pi*u)),interp(arr,x0+(x1-x0)*(.5-.5*cos(pi*u)))),32,32 if min(abs(y0),abs(y1))>=TIP_START else 10,material))
    for y in [y0,y1]:
        if chord(y)<1e-9:continue
        items.append(patch(lambda u,v:wing(y,x0+(x1-x0)*u,interp(lower,x0+(x1-x0)*u)*(1-v)+interp(upper,x0+(x1-x0)*u)*v),24,1,material))
    return items
def wing_frame(y0,y1,low=0,high=1):
    items=[];steps=round(abs(y1-y0)/.25)
    for j in range(steps+1):
        y=y0+(y1-y0)*j/steps
        if chord(y)<.04:continue
        xx=[low+(high-low)*(.5-.5*cos(pi*i/24)) for i in range(25)]
        pts=[wing(y,x,interp(upper,x)) for x in xx]+[wing(y,x,interp(lower,x)) for x in reversed(xx)];pts.append(pts[0])
        items.append(curve(pts,'rib',.006))
        for xf in [.3,.6]:
            if low<=xf<=high:items.append(rod(wing(y,xf,interp(lower,xf)),wing(y,xf,interp(upper,xf)),.004,'rib'))
    for xf in [low,high]:
        items.append(curve([wing(y0+(y1-y0)*j/24,xf,(interp(upper,xf)+interp(lower,xf))/2) for j in range(25)],'carbon',.012))
    return items

def build_model():
    parts=[]
    def part(id,name,en,category,mass,material,description,explode,items,**extra):
        obj=dict(id=id,name=name,en=en,category=category,mass=mass,material=material,description=description,explode=explode,items=items,**extra);parts.append(obj);return obj
    for side,sg in [('R',1),('L',-1)]:
        for panel,(a,b) in enumerate([(0,4),(4,8),(8,12)]):
            y0,y1=sg*a,sg*b;it=[]
            if a==8:
                # Continuous fixed trailing edge: this design has no ailerons.
                it+=wing_skin(y0,sg*11.5)+wing_skin(sg*11.5,y1)
                it+=wing_frame(y0,sg*11.5)+wing_frame(sg*11.5,y1)
            else:it+=wing_skin(y0,y1)+wing_frame(y0,y1)
            spar=lambda y:wing(y,.3,(interp(upper,.3)+interp(lower,.3))/2)
            spar_end=sg*TIP_START if a==8 else y1
            it.append(rod(spar(y0),spar(spar_end),.06-a*.0025,'carbon',.06-abs(spar_end)*.0025))
            if a==8:it.append(rod(spar(spar_end),spar(y1),.008,'carbon',.0005))
            for yy in ([y0] if a==8 else [y0,y1]):
                it.append(rod(spar(yy-.025*sg),spar(yy+.025*sg),.066-abs(yy)*.0025,'gold'))
            part(f'wing-{side}-{panel}',f'پنل {panel+1} بال '+('راست' if sg==1 else 'چپ'),f'{side} WING · PANEL {panel+1}','wing',None,'کربن، ریب سبک و فیلم PET','پنل چهارمتری با کانتور FX 76-MP-140؛ تیر در ۳۰٪ وتر. ضخامت لایه‌ها در مرحلهٔ مفهومی تعیین نشده است.',[sg*(1.5+panel*1.25),1.0+panel*.35,0],it,dimension='۴۰۰۰ میلی‌متر',budget='از بودجهٔ ۱۲ کیلوگرمی بال')

    boom=rod(pos(1.7,0,1.85),pos(7.65,0,1.85),.062,'carbon',.028)
    boom['role']='boom_shell'
    # Side portal keeps the pilot's head and torso free of the former centre mast.
    supports=[]
    for side in [-1,1]:
        supports.extend([rod(pos(1.95,side*.32,.43),pos(1.95,side*.32,2.065),.028,'carbon'),
            rod(pos(1.0,side*.32,.43),pos(1.95,side*.32,1.85),.022,'carbon'),
            rod(pos(1.95,side*.32,2.065),pos(1.7,side*.32,2.065),.025,'carbon')])
    supports.append(rod(pos(1.7,-.32,2.065),pos(1.7,.32,2.065),.028,'carbon'))
    part('boom','تیر دم و پایهٔ بال','BOOM & SIDE PORTAL','body',2.8,'کربن و اپوکسی','پایهٔ مرکزی با قاب دوطرفه بیرون فضای سر و تنه جایگزین شده است؛ اتصال بال در بالا حفظ شده. این جانمایی مفهومی به بازبینی بارگذاری و وزن نیاز دارد.',[0,.4,-1.5],[boom]+supports,dimension='تیر تا x = ۷۶۵۰ میلی‌متر؛ فاصلهٔ پایه‌ها ۶۴۰ mm')
    # Smooth fuselage rings from report packaging envelope.
    stations=POD_STATIONS
    def podpoint(i,t):
        x,z,ry,rz=stations[i];return pos(x,ry*cos(t),z+rz*sin(t))
    it=[]
    for a in range(len(stations)-1):
        it.append(patch(lambda u,v: [podpoint(a,u*2*pi)[j]*(1-v)+podpoint(a+1,u*2*pi)[j]*v for j in range(3)],32,3,'glass','canopy'))
    for a in [4,12,20,28]:it.append(curve([podpoint(a,j*2*pi/48) for j in range(49)],'gold',.009))
    part('canopy','پوستهٔ شفاف کابین','COCKPIT SHELL','body',None,'پوشش شفاف سبک','پوش ارگونومی ۲٫۶ متری؛ سطح کابین و محل بازشدن آن نمایشی است.',[0,2.8,1.2],it,dimension='۲۶۰۰ × ۶۰۰ میلی‌متر',budget='بخشی از بودجهٔ ۲٫۲ کیلوگرمی کابین')
    it=[rod(pos(.25,s*.19,.43),pos(2.35,s*.19,.43),.018) for s in [-1,1]]
    for xx in [.4,1.,1.6,2.2]:it.append(rod(pos(xx,-.2,.43),pos(xx,.2,.43),.016,'metal'))
    it.append(box(pos(1.35,0,.58),[.4,.05,.48],'seat'))
    it.append(rod(pos(1.5,-.19,.58),pos(1.85,-.19,1.08),.021))
    it.append(rod(pos(1.5,.19,.58),pos(1.85,.19,1.08),.021))
    seat=box(pos(1.68,0,.84),[.39,.56,.055],'seat');seat['rotate']=[-.6,0,0];it.append(seat)
    part('seat','شاسی و صندلی','SEAT & FRAME','body',None,'کامپوزیت و تکیه‌گاه سبک','چیدمان نیمه‌خوابیده؛ موقعیت خلبان روی مرکز جرم مؤثر است.',[0,-.5,1.7],it,dimension='عرض مفید اولیه ۵۴۰ میلی‌متر',budget='در بودجهٔ کابین')
    # Lightweight analogue instrument concept: dimensions are packaging targets.
    it=[box(pos(.72,0,1.02),[.15,.078,.0012],'carbon')]
    for gauge,y,rr in [('airspeed',-.038,.0285),('cadence',.038,.024)]:
        ct=pos(.724,y,1.02)
        it.extend([rod(pos(.666,y,1.02),pos(.723,y,1.02),rr,'rubber'),ring(ct,rr,.002,'z','metal')])
        face=dict(kind='dial',center=ct,radius=rr-.002,material='rubber',gauge=gauge)
        it.append(face)
        it.append(dict(kind='needle',center=pos(.728,y,1.02),radius=rr*.74,material='gold',gauge=gauge))
    for y in [-.060,.060]:it.append(rod(pos(.72,y,.98),pos(.94,y,.66),.003,'carbon'))
    # Pitot/static probe and two pressure lines; location requires installation-error testing.
    it.append(rod(pos(-.22,-.16,.77),pos(.08,-.16,.77),.0025,'metal'))
    for j in [0,1]:
        it.append(curve([pos(-.02,-.16+j*.006,.77),pos(.2,-.20+j*.006,.60),pos(.60,-.15+j*.006,.68),pos(.67,-.038+j*.006,1.02)],'belt',.0015))
    # Proposed small DC tachogenerator at crank end, analogue output to moving-coil meter.
    it.append(rod(pos(.4,-.25,.8),pos(.4,-.278,.8),.012,'metal'))
    it.append(curve([pos(.4,-.278,.8),pos(.65,-.22,.6),pos(.9,-.15,.72),pos(.67,.038,1.02)],'wire',.001))
    part('instruments','ابزار عقربه‌ای فوق‌سبک و حسگرها','LIGHT ANALOGUE INSTRUMENTS','body',.25,'پایهٔ ورق کربن؛ سرعت‌سنج دیافراگمی؛ دورسنج عقربه‌ای با ورودی آنالوگ','دو ابزار عقربه‌ای: سرعت هوا و دور رکاب؛ بدون نمایشگر دیجیتال داخل کابین. جرم کل ۲۵۰ گرم هدف طراحی است. مبنای مقایسهٔ سرعت‌سنج Winter برابر ۹۰ گرم است؛ دورسنج DC، رنج کم‌سرعت، اتصالات و کالیبراسیون هنوز تأیید نشده‌اند.',[0,.6,2.5],it,dimension='پایه ۱۵۰×۷۸×۱٫۲ mm؛ قطر ابزار ۵۷ و ۴۸ mm')
    it=[]
    for sg in [-1,1]:
        it.extend([rod(pos(1.18,sg*.20,.57),pos(1.12,sg*.18,.73),.011,'metal'),ball(pos(1.12,sg*.18,.73),[.025,.045,.025],'rubber')])
    part('cockpit-controls','دسته‌های کنترل کابین','COCKPIT HAND CONTROLS','control',None,'آلیاژ سبک و دستگیرهٔ پلیمری','جانمایی دسته‌ها کنار دست خلبان؛ لینک کنترل سطوح هنوز طراحی تفصیلی نشده است.',[.8,.15,1.5],it,dimension='جانمایی مفهومی',budget='بودجهٔ ۰٫۸ کیلوگرمی کنترل')
    # A mannequin helps communicate human-powered scale; not counted as an aircraft component.
    it=[ball(pos(1.7,0,1.19),[.092,.12,.095],'pilot'),ball(pos(1.55,0,.92),[.145,.26,.115],'pilot')]
    for sg in [-1,1]:
        hip=pos(1.36,sg*.1,.65);knee=pos(.87,sg*.13,.82);foot=pos(.46,sg*.12,.60 if sg<0 else .98)
        
        for item,bone in zip([rod(hip,knee,.055,'pilot'),rod(knee,foot,.043,'pilot'),ball(foot,[.048,.04,.10],'pilot')],['thigh','shin','foot']):
            item.update(limb=bone,side=sg);it.append(item)
        shoulder=pos(1.62,sg*.16,1.04);elbow=pos(1.25,sg*.21,.88);hand=pos(1.12,sg*.18,.73)
        it.extend([rod(shoulder,elbow,.035,'pilot'),rod(elbow,hand,.027,'pilot')])
    part('pilot','خلبان مرجع','PILOT · SCALE REFERENCE','body',60,'حجم نمایشی انسان','فقط برای درک مقیاس و وضعیت نشستن؛ مدل آنتروپومتریک تأییدشده نیست.',[-1.8,1.7,2.1],it,dimension='جرم مرجع ۶۰ کیلوگرم')
    from drivetrain import add_drivetrain
    drivetrain=add_drivetrain(part)
    for sg in [-1,1]:
        it=[rod(pos(1.64,sg*6,2),pos(1.7,0,.55),.012,'wire')]
        for q in [pos(1.64,sg*6,2),pos(1.7,0,.55)]:it.append(ball(q,[.04,.04,.04],'gold'))
        part('wire-'+str(sg),'مهار '+('راست' if sg>0 else 'چپ'),'LIFT WIRE','body',None,'کابل کششی','اتصال بال در نیم‌دهانهٔ ۶ متر و اتصال پایین در ارتفاع ۰٫۵۵ متر.',[sg*1.5,-.8,.4],it,dimension='اختلاف ارتفاع ۱۴۵۰ میلی‌متر',budget='در بودجهٔ مهار و اتصالات')
    # Symmetric section surfaces for the tails; actual tail airfoil is not yet specified.
    def tailpoint(y,u,t):
        c=.75-.25*abs(y)/1.6;return pos(6.55+(u-.25)*c,y,1.8+t*c)
    it=[]
    for sign in [-1,1]:it.append(patch(lambda u,v:tailpoint(-1.6+3.2*v,.7*u,sign*.055*sin(pi*.7*u)),24,24))
    for y in [-1.6,-1.2,-.8,-.4,0,.4,.8,1.2,1.6]:it.append(curve([tailpoint(y,u/24*.7,.055*sin(pi*u/24*.7)) for u in range(25)],'rib',.008))
    it.append(rod(pos(6.6,-1.6,1.8),pos(6.6,1.6,1.8),.02))
    part('tail-h','دم افقی','HORIZONTAL STABILIZER','tail',None,'کامپوزیت و فیلم','مساحت دم به‌همراه سکان ۲ مترمربع است. مقطع دم صرفاً نمایشی است.',[0,1.4,-3],it,dimension='دهانهٔ ۳۲۰۰ میلی‌متر',budget='از بودجهٔ ۱٫۶ کیلوگرمی دم افقی')
    it=[]
    for sign in [-1,1]:it.append(patch(lambda u,v:tailpoint(-1.6+3.2*v,.7+.3*u,sign*.055*sin(pi*(.7+.3*u))),14,24,'control'))
    it.append(rod(tailpoint(-1.6,.7,0),tailpoint(1.6,.7,0),.013,'gold'))
    part('elevator','سکان افقی','ELEVATOR','control',None,'کامپوزیت و فیلم','۳۰٪ عقب وتر دم؛ مساحت هندسی ۰٫۶ مترمربع.',[0,1.8,-4.1],it,dimension='مساحت ۰٫۶ مترمربع',budget='در بودجهٔ دم افقی')
    def finpoint(z,u,t):
        f=(z-1.8)/1.3;c=1-.54*f;return pos(6.2+.35*f+c*u,t*c,z)
    for id,name,x0,x1,col,off in [('tail-v','دم عمودی',0,.65,'film',[0,3,-2.3]),('rudder','سکان عمودی',.65,1,'control',[0,3.2,-3.8])]:
        it=[]
        for sign in [-1,1]:it.append(patch(lambda u,v:finpoint(1.8+1.3*v,x0+(x1-x0)*u,sign*.045*sin(pi*(x0+(x1-x0)*u))),18,18,col))
        for zz in [1.8,2,2.2,2.4,2.6,2.8,3.1]:it.append(curve([finpoint(zz,x0+(x1-x0)*u/24,.045*sin(pi*(x0+(x1-x0)*u/24))) for u in range(25)],'rib',.008))
        part(id,name,'VERTICAL FIN' if id=='tail-v' else 'RUDDER','tail' if id=='tail-v' else 'control',None,'کامپوزیت و فیلم','ارتفاع ۱٫۳ متر؛ مساحت مجموعهٔ دم عمودی ۰٫۹۴۹ مترمربع. سهم سکان ۳۵٪ وتر است.',off,it,dimension='ارتفاع ۱۳۰۰ میلی‌متر',budget='از بودجهٔ ۱٫۲ کیلوگرمی دم عمودی')
    # Proposed pull-pull route. Dimensions illustrate packaging, not cable sizing.
    cables=[]
    for side in [-1,1]:
        pts=[pos(1.05,side*.24,.73),pos(1.95,side*.32,.65),pos(2.3,side*.12,1.73),pos(6.7,side*.12,1.73),pos(6.85,side*.12,1.9)]
        cables.append(curve(pts,'gold',.003))
        for point in pts[1:-1]:cables.append(ring(point,.025,.006,'x','metal'))
    cables.append(rod(pos(6.85,-.12,1.9),pos(6.85,.12,1.9),.009,'gold'))
    part('rudder-linkage','کابل‌ها و اهرم رادر','RUDDER PULL-PULL ROUTE','control',None,'کابل فولادی و اتصالات سبک پیشنهادی','دو مسیر کابل و اهرم سکان برای بررسی جانمایی؛ قطرها نمایشی و ظرفیت، کشش و نسبت فرمان تعیین نشده‌اند.',[-1.2,.5,-1],cables,dimension='دو مسیر مستقل؛ مسیر مفهومی از کابین تا دم')
    # Clark Y sections from UIUC; radial chord/twist are explicit preliminary choices.
    data=[tuple(map(float,l.split())) for l in (ROOT/'data/clarky.dat').read_text().splitlines()[2:] if len(l.split())==2]
    pu,pl=data[:61],data[61:]
    hub=pos(7.65,0,1.85);it=[ball(hub,[.07,.07,.08],'gold')]
    def blade(sg,u,v,surface):
        r=.09+1.27*v;c=.045+.17*sin(pi*v)**.8
        beta=radians(52-32*v);xx=(u-.25)*c;zz=interp(surface,u)*c
        return [sg*(xx*cos(beta)+zz*sin(beta)),sg*r,-xx*sin(beta)+zz*cos(beta)]
    for sg in [-1,1]:
        for arr in [pu,pl]:it.append(patch(lambda u,v:blade(sg,.5-.5*cos(pi*u),v,arr),32,42,'prop','structure'))
        for v in [0,1]:it.append(patch(lambda u,t:[blade(sg,u,v,pl)[j]*(1-t)+blade(sg,u,v,pu)[j]*t for j in range(3)],32,1,'prop','structure'))
        it.append(patch(lambda v,t:[blade(sg,1,v,pl)[j]*(1-t)+blade(sg,1,v,pu)[j]*t for j in range(3)],32,1,'prop','structure'))
        for v in [.1,.3,.5,.7,.9]:it.append(curve([blade(sg,u/20,v,pu) for u in range(21)],'gold',.0015))
    part('propeller','پروانهٔ رانشی Clark Y','PUSHER / CLARK Y','drive',1.3,'پیشنهاد: پوستهٔ کربن/اپوکسی و توپی آلیاژی','دو پره با مقطع مرجع Clark Y مطابق انتخاب مقاله؛ قطر طرح ما ۲٫۷۲ متر است. توزیع وتر و پیچش اولیه‌اند و بهینه‌سازی JavaProp مقاله بازتولید نشده است.',[0,.6,-4.7],it,dimension='قطر ۲۷۲۰ mm · پیچش پیشنهادی ۵۲° تا ۲۰°',pivot=hub,local_blades=True)
    it=[]
    for xx,rr in [(1.1,.18),(2.2,.10)]:
        it+=[rod(pos(xx,0,.5),pos(xx,0,rr),.023,'metal'),rod(pos(xx,-.11,rr),pos(xx,.11,rr),.019,'metal')]
    part('gear','پایه‌های ارابهٔ فرود','LANDING GEAR','body',None,'لوله و اتصالات سبک','آرایش دو چرخ مرکزی مطابق گزارش؛ تکیه‌گاه جانبی زمینی هنوز تعیین نشده است.',[0,-.15,1],it,dimension='ایستگاه‌های ۱۱۰۰ و ۲۲۰۰',budget='از بودجهٔ ۱ کیلوگرمی ارابه')
    for id,xx,rr in [('wheel-front',1.1,.18),('wheel-rear',2.2,.10)]:
        ct=pos(xx,0,rr);it=[ring(ct,rr*.8,rr*.2,'x','rubber'),ring(ct,rr*.67,.009,'x','gold')]
        for j in range(10):
            th=2*pi*j/10;it.append(rod(ct,pos(xx+rr*.67*cos(th),0,rr+rr*.67*sin(th)),.004,'metal'))
        part(id,'چرخ اصلی' if id=='wheel-front' else 'چرخ عقب','MAIN WHEEL' if id=='wheel-front' else 'REAR WHEEL','body',None,'لاستیک و رینگ سبک','چرخ و پره‌ها برای نمایش مسیر مونتاژ مدل شده‌اند.',[-1 if id=='wheel-front' else 1,-.1,1.5],it,dimension=f'قطر {round(rr*2000)} میلی‌متر',budget='در بودجهٔ ارابه')
    from mass_properties import attach_mass_properties
    mass_properties=attach_mass_properties(parts)
    return dict(mass_properties=mass_properties,name='HPA-24',revision='F',span=24,length=7.75,area=AREA,flight_mass=92,empty_mass=30,power=252,drivetrain=drivetrain,parts=parts,notes='مدل مفهومی سه‌بعدی بر اساس گزارش؛ اتصالات، ضخامت‌ها، مقطع دم و هندسهٔ پره نمایشی‌اند.')

if __name__=='__main__':
    import json
    model=build_model();print(f'{len(model["parts"])} selectable assemblies; {sum(len(p["items"]) for p in model["parts"])} render items')
    print('JSON bytes:',len(json.dumps(model)))
