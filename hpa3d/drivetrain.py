"""Rev C: two planar belt stages adapted from Piotrowski et al. (2024).
Tooth counts, shaft dimensions and bevel stage are HPA-24 concept choices, not paper CAD.
"""
from math import pi,sin,cos,sqrt,atan2,acos
PITCH=.011
CRANK=.1725
RATIO=2.3

def add_drivetrain(part):
    from model import pos,rod,ring,box,ball,mesh,curve
    def add(id,name,en,items,explode,pivot=None,rate=None,axis='x',**kw):
        if pivot is not None:kw.update(pivot=pivot,rotation_axis=axis,rotation_rate=rate,absolute_items=True)
        return part(id,name,en,'drive',None,'آلیاژ سبک / فولاد / کامپوزیت؛ انتخاب اولیه',
            kw.pop('description','هندسهٔ پیشنهادی ویرایش C؛ ابعاد مونتاژ قطعیِ ساخت نیست.'),explode,items,
            budget='بودجهٔ ۲٫۶ کیلوگرمی انتقال توان؛ نیازمند بازبینی',**kw)
    def pulley(c,n,axis='x',width=.012):
        radius=PITCH*n/(2*pi);it=[ring(c,radius-.009,.009,axis,'gold'),ring(c,.024,.008,axis,'metal')]
        def p(r,t,ax=0):
            return [c[0]+(ax if axis=='x' else r*cos(t)),c[1]+r*sin(t),c[2]+(r*cos(t) if axis=='x' else ax)]
        for j in range(6):it.append(rod(p(.028,2*pi*j/6),p(radius-.017,2*pi*j/6),.007,'metal'))
        for j in range(n):
            t=2*pi*j/n;it.append(rod(p(radius,t,-width/2),p(radius,t,width/2),.0035,'gold'))
        return it
    def bearing(id,c,axis,off):
        it=[ring(c,.025,.010,axis,'metal'),ring(c,.043,.007,axis,'gold')]
        for j in range(10):
            t=2*pi*j/10
            q=[c[0]+(0 if axis=='x' else .032*cos(t)),c[1]+.032*sin(t),c[2]+(.032*cos(t) if axis=='x' else 0)]
            it.append(ball(q,[.005]*3,'metal'))
        # Open bracket instead of a solid box through the bearing bore.
        for sg in [-1,1]:
            q=[c[0]+(0 if axis=='x' else sg*.055),c[1],c[2]+(sg*.055 if axis=='x' else 0)]
            it.append(rod(q,[q[0],q[1]-.095,q[2]],.008,'carbon'))
        add(id,'یاتاقان '+{'crank':'رکاب','jack':'واسط','upper':'بالایی'}.get(id.split('-')[-1],id.split('-')[-1]),'BEARING SUPPORT',it,off,dimension='پاکت هندسی Ø۱۰۰ / سوراخ Ø۳۰ mm',description='رینگ، ساچمه و پایهٔ باز؛ مدل هندسی عمومی، بدون ادعای شماره‌قطعه یا ظرفیت بار SKF.')
    def belt(id,a,b,na,nb,off,speed):
        # Exact external tangents of pitch circles, in a common plane normal to X.
        ra,rb=PITCH*na/(2*pi),PITCH*nb/(2*pi)
        dy,dz=b[1]-a[1],b[2]-a[2];d=sqrt(dy*dy+dz*dz);phi=atan2(dz,dy);alpha=acos((ra-rb)/d)
        def circ(c,r,t):return [c[0],c[1]+r*cos(t),c[2]+r*sin(t)]
        pts=[]
        # Outer perimeter: A far arc -> tangent -> B far arc -> tangent.
        for j in range(49):pts.append(circ(a,ra,phi+alpha+(2*pi-2*alpha)*j/48))
        for j in range(1,21):
            p,q=pts[-1] if j==1 else endA,circ(b,rb,phi-alpha)
            if j==1:endA=p
            pts.append([endA[k]+(q[k]-endA[k])*j/20 for k in range(3)])
        for j in range(1,49):pts.append(circ(b,rb,phi-alpha+2*alpha*j/48))
        end=pts[-1];start=pts[0]
        for j in range(1,21):pts.append([end[k]+(start[k]-end[k])*j/20 for k in range(3)])
        verts=[];inds=[]
        for p in pts:verts.extend([p[0]-.006,p[1],p[2],p[0]+.006,p[1],p[2]])
        for j in range(len(pts)-1):i=2*j;inds.extend([i,i+2,i+1,i+1,i+2,i+3])
        it=[mesh(verts,inds,'belt','structure')]
        for j in range(0,len(pts)-1,3):
            p=pts[j];it.append(rod([p[0]-.006,p[1],p[2]],[p[0]+.006,p[1],p[2]],.003,'metal'))
        obj=add(id,'تسمهٔ دندانه‌دار '+('اول' if id=='belt-1' else 'دوم'),'TIMING BELT '+id[-1],it,off,dimension=f'گام ۱۱ mm · عرض نمایشی ۱۲ mm',description='دو تسمهٔ تخت بر مبنای بخش ۶٫۳ و شکل ۹ مقاله؛ مسیر و دندانه‌ها برای HPA-24 بازطراحی شده‌اند. طول تجاری و کشش نصب نیازمند انتخاب سازنده است.')
        obj['belt_path']=pts;obj['belt_speed']=speed;obj['belt_distance_per_crank_turn']=speed*.6
    # In report coordinates, first belt runs beside the seat, second rises beside mast.
    c=pos(.4,0,.8);a=pos(.4,.20,.8);b=pos(1.9,.20,.52);b2=pos(1.9,.27,.52);u=pos(1.9,.27,1.85)
    it=[rod(pos(.4,-.22,.8),pos(.4,.24,.8),.015,'metal')]+pulley(a,40)
    for sg in [-1,1]:
        it.append(rod(pos(.4,sg*.19,.8),pos(.4,sg*.19,.8+sg*CRANK),.014,'metal'))
        pedal=box(pos(.4,sg*.245,.8+sg*CRANK),[.105,.024,.075],'gold');pedal['pedal']=True;it.append(pedal)
    add('crank','محور رکاب و طبق ۴۰ دندانه','CRANK / 40T',it,[-1,-.4,1.8],c,1,dimension='کرانک ۱۷۲٫۵ mm · محور Ø۳۰ mm',description='طول کرانک مطابق مقاله؛ دو رکاب با اختلاف فاز ۱۸۰ درجه. تعداد ۴۰ دندانه انتخاب HPA-24 است.')
    bearing('bearing-crank',pos(.4,0,.8),'x',[-.55,-.8,1.3])
    it=[rod(pos(1.9,-.08,.52),pos(1.9,.32,.52),.015,'metal')]+pulley(b,20)+pulley(b2,46)
    add('jackshaft','شفت واسط و پولی‌های ۲۰ / ۴۶','JACKSHAFT / 20T + 46T',it,[1,-.7,.3],pos(1.9,0,.52),2,dimension='نسبت مرحلهٔ اول ۴۰÷۲۰ = ۲')
    bearing('bearing-jack',pos(1.9,.03,.52),'x',[.6,-1,.2])
    add('upper-shaft','محور بالایی و پولی ۴۰','UPPER SHAFT / 40T',pulley(u,40)+[rod(pos(1.9,.065,1.85),pos(1.9,.30,1.85),.015,'metal')],[1.1,.7,0],pos(1.9,0,1.85),2.3,dimension='نسبت دوم ۴۶÷۴۰ = ۱٫۱۵')
    bearing('bearing-upper',pos(1.9,.18,1.85),'x',[1.5,1,0])
    belt('belt-1',a,b,40,20,[.8,-.5,1],PITCH*40*100/60)
    belt('belt-2',b2,u,46,40,[1.2,.6,.4],PITCH*46*200/60)
    # Explicit right-angle concept stage; no quarter-twisted synchronous belt.
    apex=pos(1.9,0,1.85)
    def bevel(center,axis):
        it=[];r=.065
        def p(rad,t,ax):return [center[0]+(ax if axis=='x' else rad*cos(t)),center[1]+rad*sin(t),center[2]+(rad*cos(t) if axis=='x' else ax)]
        it.append(rod(p(0,0,.014),p(0,0,.065),.023,'gold',.065))
        for j in range(24):
            t=2*pi*j/24;it.append(rod(p(.024,t,.022),p(.065,t,.065),.006,'metal'))
        return it
    add('bevel-input','چرخ‌دندهٔ مخروطی ورودی','BEVEL INPUT / 1:1',bevel(apex,'x'),[1.4,1.3,.3],apex,2.3,dimension='مخروط گام ۴۵° · ۲۴ دندانهٔ نمایشی')
    # Opposite axial direction for aft-running output gear.
    out=bevel(apex,'z')
    for item in out:
        for k in ['a','b']:item[k][2]=2*apex[2]-item[k][2]
    add('bevel-output','چرخ‌دندهٔ مخروطی خروجی','BEVEL OUTPUT / 1:1',out,[-1.2,1.3,-.5],apex,-2.3,'z',dimension='تغییر جهت محور ۹۰°',description='مرحلهٔ مخروطی افزوده‌شده برای تطبیق دو تسمهٔ تخت با شفت طولی؛ دندانه‌ها اینولوت ساخت نیستند و تحلیل تماس انجام نشده است.')
    housing=box(pos(1.93,.025,1.85),[.20,.20,.20],'glass');housing['role']='canopy'
    add('gearbox-housing','پوستهٔ شفاف گیربکس','BEVEL HOUSING',[housing],[0,1.4,.7],dimension='پاکت ۲۰۰ × ۲۰۰ × ۲۰۰ mm')
    for j,(x0,x1) in enumerate([(1.965,3.8),(3.8,5.7),(5.7,7.65)]):
        it=[rod(pos(x0,0,1.85),pos(x1,0,1.85),.015,'carbon')]
        it.append(rod(pos(x0,0,1.865),pos(x1,0,1.865),.002,'gold'))
        add(f'shaft-{j+1}',f'شفت طولی قطعهٔ {j+1}',f'TORQUE TUBE {j+1}',it,[(-1 if j%2 else 1)*.65,.75+j*.23,-.4-j*.55],pos(x0,0,1.85),-2.3,'z',dimension=f'طول {(x1-x0)*1000:.0f} mm · قطر پیشنهادی ۳۰ / ۲۷ mm',description='لولهٔ انتقال گشتاور داخل تیر دم؛ کربن/اپوکسی با انتهای فلزی پیشنهادی. ضخامت ۱٫۵ mm صرفاً فرض هندسی است؛ سرعت بحرانی و پیچش باید تحلیل شوند.')
    for j,x in enumerate([3.8,5.7]):
        it=[rod(pos(x-.045,0,1.85),pos(x+.045,0,1.85),.025,'gold')]
        for off in [-.025,.025]:it.append(ring(pos(x+off,0,1.85),.026,.005,'z','metal'))
        add(f'coupling-{j+1}',f'کوپلینگ {j+1}','SHAFT COUPLING',it,[-.8,1.4,-j-1],pos(x,0,1.85),-2.3,'z',dimension='طول ۹۰ mm · Ø۵۰ mm')
    for j,x in enumerate([2.06,3.72,3.88,5.62,5.78,7.50]):bearing(f'bearing-{j+1}',pos(x,0,1.85),'z',[(-1 if j%2 else 1)*.7,-.5,-.25*j])
    return dict(source='Piotrowski et al., Applied Sciences 2024, 14, 8694; §§6.3,6.7 / Figs.9,17',doi='10.3390/app14198694',crank_length=CRANK,pitch=PITCH,teeth=[40,20,46,40],ratio=RATIO,cadence=100,prop_rpm=230,shaft_od=.03,shaft_id=.027,mechanical_efficiency=.95,baseline_power=280,stages=[dict(name='belt-1',ratio=2),dict(name='belt-2',ratio=1.15),dict(name='bevel',ratio=1)],status='adapted concept; not manufacturing CAD')
