"""Rev J packaging: tricycle rear drive, steerable nose and smooth body proposal."""
from math import pi,sin,cos,sqrt
from model import pos,rod,ring,curve,POD_STATIONS
from mass_properties import summarize

def revise(m):
    parts=m['parts'];p={v['id']:v for v in parts};reserve=m['mass_properties']['reserve_unallocated'];tr=m['additional_translations']
    def text(o,k,fa,en):o[k]=fa;tr.append([fa,en])
    def update(o,mass,cg,name,en,description,description_en):
        o.update(mass=mass,cg=cg,en=en)
        text(o,'name',name,en);text(o,'description',description,description_en)
        text(o,'mass_status','برآورد مفهومی؛ وزن‌کشی نشده','Concept estimate; not weighed')
        text(o,'mass_basis','جرم نصب‌شدهٔ فرضی؛ انتخاب قطعه و آزمون باز است','Assumed installed mass; hardware selection and testing pending')
    def extra(id,mass,cg,name,en,items,description,description_en,**kwargs):
        o=dict(id=id,category='body',explode=[-.8,.4,1.5],items=items,budget='',cg_basis='Concept placement',dimension='',**kwargs)
        update(o,mass,cg,name,en,description,description_en)
        text(o,'material','لولهٔ کربن/اپوکسی، اتصالات آلومینیومی و پین فولادی','CFRP tube, aluminium fittings and steel pins');parts.append(o);p[id]=o;return o
    # Front tyre rotates about its axle inside a steerable upright (separate hierarchy in JS).
    front=p['wheel-front'];update(front,.35,[1.1,0,.18],'چرخ جلوی فرمان‌پذیر','STEERABLE NOSE WHEEL','چرخ آزاد با محور فرمان قائم؛ محرک زمینی به محور عقب منتقل شده است.','Free-rolling wheel on a vertical steering axis; launch drive has moved to the rear axle.')
    front.update(steerable=True,pivot=pos(1.1,0,.18),absolute_items=True,wheel_radius=.18)
    fork=[]
    for sg in [-1,1]:fork.extend([rod(pos(1.1,sg*.07,.18),pos(1.1,sg*.07,.43),.009,'metal'),rod(pos(1.1,sg*.07,.43),pos(1.1,0,.46),.009,'metal')])
    fork.extend([rod(pos(1.1,-.09,.18),pos(1.1,.09,.18),.012,'metal'),rod(pos(1.1,0,.43),pos(1.1,0,.53),.012,'metal'),rod(pos(1.1,0,.46),pos(1.1,.12,.46),.008,'gold')])
    extra('nose-fork',.22,[1.1,0,.34],'دوشاخ و محور فرمان چرخ جلو','NOSE FORK / STEERING UPRIGHT',fork,'فرمان با دست؛ گردش دوشاخ و چرخ هم‌زمان است. زاویهٔ نمایشی حداکثر ۲۸ درجه، بدون اثبات مقاومت یا شیمی.','Hand steering; fork and wheel turn together. Visual limit 28°, with strength and shimmy unverified.',pivot=pos(1.1,0,.18),absolute_items=True,steerable=True)
    # Spaced main wheels: individual overrunning hubs on one driven axle allow outer wheel overrun.
    def wheel_items(y):
        r=.14;ct=pos(2.2,y,r);it=[ring(ct,r*.8,r*.2,'x','rubber'),ring(ct,r*.67,.008,'x','gold')]
        for j in range(12):
            th=2*pi*j/12;it.append(rod(ct,pos(2.2+r*.67*cos(th),y,r+r*.67*sin(th)),.003,'metal'))
        it.extend([ring(ct,.025,.007,'x','metal'),rod(pos(2.2,y-.025,r),pos(2.2,y+.025,r),.015,'metal')]);return it
    rear=p['wheel-rear'];update(rear,.30,[2.2,-.65,.14],'چرخ عقب چپ و هرزگرد','LEFT MAIN WHEEL / OVERRUNNING HUB','هرزگرد مستقل اجازه می‌دهد چرخ بیرونی در پیچ سریع‌تر از محور بچرخد؛ ترمز اضافه نشده است.','Independent freewheel permits the outer wheel to overrun in a turn; no brake has been added.')
    rear.update(items=wheel_items(-.65),pivot=pos(2.2,-.65,.14),absolute_items=True,wheel_radius=.14)
    right=extra('wheel-rear-right',.30,[2.2,.65,.14],'چرخ عقب راست و هرزگرد','RIGHT MAIN WHEEL / OVERRUNNING HUB',wheel_items(.65),rear['description'],'Independent freewheel permits the outer wheel to overrun in a turn; no brake has been added.',pivot=pos(2.2,.65,.14),absolute_items=True,wheel_radius=.14)
    for o in [rear,right]:text(o,'dimension','Ø280 mm · track 1.300 m','Ø280 mm · track 1.300 m')
    gear=p['gear'];items=[]
    for sg in [-1,1]:
        for x in [1.6,2.2]:items.append(rod(pos(x,sg*.19,.43),pos(2.2,sg*.58,.14),.012,'carbon'))
        items.append(rod(pos(1.0,sg*.19,.43),pos(1.1,0,.51),.010,'carbon'))
    items.extend([rod(pos(1.1,0,.48),pos(1.1,0,.56),.019,'metal'),rod(pos(2.2,-.58,.14),pos(2.2,.58,.14),.018,'carbon')])
    update(gear,.65,[1.95,0,.31],'پایه‌های ارابهٔ سه‌چرخه','TRICYCLE GEAR BRACES','دو چرخ عقب با فاصلهٔ ۱٫۳۰ متر و فاصلهٔ محوری ۱٫۱۰ متر؛ افزایش تکیه‌گاه زمینی به‌معنی تأیید پایداری یا بار فرود نیست.','Rear track 1.30 m, wheelbase 1.10 m; a wider ground support polygon does not establish stability or landing-load adequacy.');gear['items']=items
    text(gear,'dimension','Wheelbase 1.100 m · track 1.300 m','Wheelbase 1.100 m · track 1.300 m')
    axle=extra('rear-drive-axle',.35,[2.2,0,.14],'محور محرک عقب و یاتاقان‌ها','REAR DRIVE AXLE / BEARINGS',[rod(pos(2.2,-.65,.14),pos(2.2,.65,.14),.012,'metal')]+[ring(pos(2.2,y,.14),.027,.009,'x','metal') for y in [-.5,.5]],'چرخ‌زنجیر روی محور مشترک؛ دو توپی هرزگرد مستقل. گشتاور و بار خمشی محور باید با هم طراحی شوند.','Common driven shaft with two independent overrunning hubs. Combined torsion and bending still require sizing.',category_override=True)
    axle.pop('category_override',None);axle['category']='drive'
    extension=extra('wheel-crank-extension',.10,[.4,-.25,.8],'رابط محور رکاب به کلاچ','CRANK EXTENSION TO CLUTCH',[rod(pos(.4,-.12,.8),pos(.4,-.40,.8),.012,'metal')],'انتقال زنجیر به صفحهٔ y=−۰٫۳۶ متر برای فاصله از حرکت پا؛ فاصلهٔ نهایی به ابعاد خلبان وابسته است.','Chain plane y=−0.36 m clears the represented pedal path; final clearance depends on pilot dimensions.');extension['category']='drive'
    extra('nose-steering-link',.08,[1.1,.12,.59],'کابل فرمان دستی چرخ جلو','HAND-CONTROL NOSE STEERING',[curve([pos(1.05,.24,.73),pos(1.0,.19,.43),pos(1.1,.12,.46)],'gold',.002)],'فرمان دستی همراه رادر؛ پاها برای رکاب آزاد می‌مانند. نسبت فرمان و اتصال نهایی هنوز مفهومی است.','Hand control coupled to rudder; feet remain available for pedalling. Steering ratio and linkage remain conceptual.')
    rudder=p['rudder'];rudder.update(pivot=pos(6.85,0,1.8),absolute_items=True)
    # Move the control horn with the rudder. Cable endpoints are updated in the renderer.
    linkage=p['rudder-linkage'];horn=linkage['items'].pop();horn['role']='rudder_horn';rudder['items'].append(horn)
    # Estimate shell area from the actual tessellation, retain frame allowance and scale film.
    shell=p['canopy'];area=0;moment=[0.,0.,0.]
    for item in shell['items']:
        if item['kind']!='mesh':continue
        v=item['vertices'];idx=item['indices']
        for k in range(0,len(idx),3):
            a,b,c=[[v[3*i+j] for j in range(3)] for i in idx[k:k+3]]
            u=[b[j]-a[j] for j in range(3)];w=[c[j]-a[j] for j in range(3)]
            cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];A=sqrt(sum(x*x for x in cross))/2
            center=[3.875-(a[2]+b[2]+c[2])/3,(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3]
            area+=A
            for j in range(3):moment[j]+=A*center[j]
    skin_areal=.050;frame_mass=.50;mass=area*skin_areal+frame_mass
    cg=[(moment[j]*skin_areal+frame_mass*[1.5,0,.85][j])/mass for j in range(3)]
    update(shell,mass,cg,'بدنهٔ کشیده با انتهای تدریجی','SMOOTH EXTENDED COCKPIT FAIRING','پیشنهاد بدنهٔ ۳٫۴ متری با انحنای پیوسته و جمع‌شدن تدریجی انتها؛ کاهش درگ هنوز اثبات نشده و ضریب درگ پرواز کاهش داده نشده است.','3.4 m fairing proposal with continuous slopes and a gradual afterbody; drag reduction is unproven and flight drag has not been reduced.')
    text(shell,'dimension','L 3.400 m · max width 0.700 m','L 3.400 m · max width 0.700 m')
    text(shell,'mass_basis',f'سطح {area:.3f} m² × جرم سطحی فرضی ۵۰ g/m² + قاب ۵۰۰ g؛ هدف مفهومی',f'Area {area:.3f} m² × assumed 50 g/m² skin + 500 g frame; concept target')
    m['body_design']=dict(length=3.4,width=.7,area=area,skin_areal_density=skin_areal,frame_mass=frame_mass,drag_credit=0,status='proposal_not_optimized_or_validated')
    ledger=summarize(parts,reserve_override=reserve);wd=m['wheel_drive']
    wd.update(normal_fraction=max(0,min(1,(ledger['known_cg'][0]-1.1)/1.1)),mass=sum(o['mass'] for o in parts if o['id'].startswith('wheel-') and not o.get('wheel_radius'))+axle['mass'])
    ledger['wheel_drive']=wd;m.update(mass_properties=ledger,flight_mass=ledger['total_target'],empty_mass=ledger['empty_target'],revision='L2',layout_note='Rev J / rear-wheel launch drive, steerable nose, smooth body proposal')
    m['cost_bom']=[dict(id=o['id'],name=o['name'],en=o['en'],mass=o['mass'],material=o['material'],quantity=1,unitPrice=None,status='quote_required') for o in parts if o['id']!='pilot']+[o for o in m['cost_bom'] if o['id'] in ['reserve','equipment','fabrication','testing']]
    m['wing_tip']=dict(type='planar_rounded_taper',start=11.5,end=12.0,winglet=False,mass_credit=0)
    for part in parts:
        if part['id'] in ('wing-R-2','wing-L-2'):
            text(part,'description','نوک تیپرد تخت با جمع‌شدن بیضوی و انتهای گرد از y=۱۱٫۵ تا ۱۲ m؛ بدون وینگلت. بودجهٔ جرم قبلی حفظ شده و اتصال نوک هنوز مفهومی است.','Planar elliptical rounded taper from y=11.5 to 12 m; no winglet. Previous mass budget retained; tip attachment remains conceptual.')
    return m
