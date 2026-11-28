"""Rev H packaging and auditable mass assumptions; not released manufacturing CAD."""
from math import pi, sin, cos, atan2, acos, dist
from model import pos, rod, ring, curve, wing, box
from mass_properties import summarize

WHEEL_DRIVE=dict(installed=True,ratio=2.0,driver_teeth=40,driven_teeth=20,pitch=.0127,
                radius=.14,driven_axle='rear',front_x=1.1,rear_x=2.2,track=1.3,efficiency=.90,share=.30,traction_coefficient=.50,
                normal_fraction=.45,clutch='controlled slipping clutch + hub freewheel')

def revise(model):
    parts=model['parts'];p={x['id']:x for x in parts};reserve=model['mass_properties']['reserve_unallocated'];translations=[]
    def bilingual(obj,key,fa,en):obj[key]=fa;translations.append([fa,en])
    def add(id,fa,en,mass,cg,items,material,material_en,dimension,description,description_en,**extra):
        obj=dict(id=id,en=en,category=extra.pop('category','drive'),mass=mass,cg=cg,items=items,explode=[-.8,.35,1.5],budget='',cg_basis='Concept placement',**extra)
        for key,a,b in [('name',fa,en),('material',material,material_en),('dimension',dimension,dimension),('description',description,description_en),('mass_status','برآورد طراحی؛ وزن‌کشی نشده','Design estimate; not weighed'),('mass_basis','جرم هدف نصب‌شده؛ نیازمند انتخاب قطعه و وزن‌کشی','Installed mass target; hardware selection and weighing required')]:bilingual(obj,key,a,b)
        parts.append(obj);p[id]=obj;return obj
    # Preserve 250 g original instrument budget: 30 g old probe/lines, 220 g panel.
    panel=p['instruments'];panel['items']=[it for it in panel['items'] if not (it.get('kind')=='rod' and it.get('a')==pos(-.22,-.16,.77)) and not(it.get('kind')=='curve' and it.get('radius')==.0015)]
    panel['mass']=.22
    bilingual(panel,'mass_basis','۲۲۰ گرم از بودجهٔ قبلی ۲۵۰ گرم؛ پیتوت و لوله‌ها اکنون ردیف جدا دارند','220 g of the previous 250 g allowance; pitot and pressure lines now have a separate row')
    bilingual(panel,'description','پنل عقربه‌ای سرعت و دور رکاب؛ هدف نصب‌شده ۲۲۰ گرم، بدون پیتوت و لوله‌های فشار. کالیبراسیون ابزارها باز است.','Analogue airspeed and cadence panel; 220 g installed target excludes the separately listed probe and lines. Calibration remains open.')
    # Probe axis parallel to x; outside projected prop disk in both layouts.
    tip=[.70,2.2,2.05];root=[1.65,2.2,2.05];items=[rod(pos(*tip),pos(1.10,2.2,2.05),.0025,'metal'),rod(pos(1.10,2.2,2.05),pos(*root),.004,'carbon')]
    mounts=[]
    for x in [1.45,1.65]:
        anchor=wing(2.2,.3 if x==1.45 else .6,0)
        items.extend([rod(pos(x,2.2,2.05),anchor,.003,'metal'),ring(pos(x,2.2,2.05),.005,.0015,'z','gold')]);mounts.append(anchor)
    paths=[]
    for j in [0,1]:
        pts=[pos(1.08,2.2+j*.006,2.05),pos(1.65,2.2+j*.006,2.05),pos(1.65,.32+j*.006,2.065),pos(1.95,.32+j*.006,2.065),pos(1.95,.32+j*.006,.43),pos(.94,.19+j*.006,.43),pos(.72,-.038+j*.006,1.02)]
        items.extend(rod(a,b,.0015,'belt') for a,b in zip(pts,pts[1:]));paths.append(pts)
    hose_length=sum(sum(dist(a,b) for a,b in zip(pts,pts[1:])) for pts in paths)
    # Assumed densities kg/m3, tube sizes m; weighted line centroids, plus clamps.
    pieces=[(.012,[.9,2.2,2.05]),(1600*pi/4*(.008**2-.0068**2)*.55,[1.375,2.2,2.05]),(.018,[1.55,2.2,2.02])]
    for pts in paths:
        for a,b in zip(pts,pts[1:]):
            pieces.append((1100*pi/4*(.003**2-.0018**2)*dist(a,b),[3.875-(a[2]+b[2])/2,(a[0]+b[0])/2,(a[1]+b[1])/2]))
    mass=sum(m for m,c in pieces);cg=[sum(m*c[k] for m,c in pieces)/mass for k in range(3)]
    probe=add('pitot-wing','پیتوت بال، پایه و خطوط فشار','WING PITOT / MOUNT / PRESSURE LINES',mass,cg,items,'لولهٔ کربنی، سر فلزی، دو شیلنگ پلیمری','Carbon tube, metal probe, two polymer pressure lines','Probe x=0.70 / y=2.20 / z=2.05 m', 'پیتوت موازی محور طولی و بیرون تصویر دیسک ملخ است؛ خطای نصب و فشار استاتیک باید در آزمون کالیبره شوند.','Probe parallel to the longitudinal axis and outside the projected prop disk; installation and static-pressure errors require calibration.',category='body')
    bilingual(probe,'mass_basis',f'لولهٔ کربن ۸/۶٫۸ mm با چگالی ۱۶۰۰؛ دو خط فشار مجموعاً {hose_length:.3f} m با چگالی ۱۱۰۰؛ سر و بست‌ها ۳۰ g',f'CFRP 8/6.8 mm tube at 1600 kg/m³; {hose_length:.3f} m total 3/1.8 mm hose at 1100 kg/m³; probe and clamps 30 g')
    probe['pressure_line_length']=hose_length;probe['tip_report']=tip
    if model['layout']=='tractor':
        # Each bearing's two feet now land exactly on a crosshead, with a path to real frame nodes.
        segments=[];foot_z=1.755
        for x in [-.3,.8,1.75]:
            half=.35 if x==-.3 else .10
            segments.append(([x,-half,foot_z],[x,half,foot_z]))
            for sg in [-1,1]:
                foot=[x,sg*.055,foot_z]
                if x==-.3:
                    foot=[x,sg*.32,foot_z];anchors=[[.25,sg*.32,.43],[1.,sg*.32,.43]]
                    segments.extend((a,[a[0],sg*.19,.43]) for a in anchors)
                elif x==.8:anchors=[[1.95,sg*.32,1.85],[1.95,sg*.32,2.065]]
                else:anchors=[[1.95,sg*.32,1.85],[1.95,sg*.32,2.065]]
                segments.extend((foot,a) for a in anchors)
        support=p['front-support'];length=sum(dist(a,b) for a,b in segments);linear=1600*pi/4*(.016**2-.0148**2);tube_mass=length*linear;fittings=.18
        support.update(items=[rod(pos(*a),pos(*b),.008,'carbon') for a,b in segments],mass=tube_mass+fittings,cg=[(sum(dist(a,b)*linear*(a[k]+b[k])/2 for a,b in segments)+fittings*[.9,0,1.755][k])/(tube_mass+fittings) for k in range(3)],support_segments=segments,tube_length=length)
        bilingual(support,'name','تکیه‌گاه‌های متصلِ شفت جلو','CONNECTED FORWARD SHAFT SUPPORTS')
        bilingual(support,'material','لولهٔ کربن/اپوکسی ۱۶/۱۴٫۸ mm؛ بست‌های آلومینیومی','CFRP 16/14.8 mm tubes; aluminium fittings')
        bilingual(support,'mass_status','برآورد هندسی و جرم هدف اتصال‌ها','Geometric estimate plus fitting allowance')
        bilingual(support,'mass_basis',f'{length:.3f} m لوله با چگالی ۱۶۰۰ kg/m³ + اتصال‌ها ۱۸۰ g؛ تحلیل مقاومت باز است',f'{length:.3f} m tube at 1600 kg/m³ + 180 g fittings; strength analysis pending')
        bilingual(support,'description','هر سه یاتاقان به تیرک عرضی و مهاربند متصل‌اند؛ پایهٔ جلو به شاسی و دو پایهٔ دیگر به قاب جانبی پشت کابین متصل می‌شوند.','All three bearings meet crossheads and braces; the front support connects to the chassis and the other two to the side portal behind the cockpit.')
        bilingual(support,'dimension','Tube OD/ID 16/14.8 mm · 3 crossheads','Tube OD/ID 16/14.8 mm · 3 crossheads')
        # Move the coupling away from the middle bearing (formerly both x=.8).
        coupling=p['coupling-front'];dx=.55-coupling['cg'][0];coupling['cg'][0]+=(dx);coupling['pivot'][2]-=dx
        for it in coupling['items']:
            for key in ['a','b','center']:
                if key in it:it[key][2]-=dx
    # Common upper and jackshaft bearing supports: connect existing bracket feet to portal/rails.
    mount_segments=[]
    for x in [1.845,1.955]:
        mount_segments.extend([([x,.18,1.755],[1.95,.32,1.755]),([x,.03,.425],[x,-.19,.43]),([x,.03,.425],[x,.19,.43])])
    mount_segments.append(([1.845,.18,1.755],[1.95,.32,2.065]))
    linear=1600*pi/4*(.014**2-.0128**2);length=sum(dist(a,b) for a,b in mount_segments);mass=linear*length+.08
    cg=[(sum(dist(a,b)*linear*(a[k]+b[k])/2 for a,b in mount_segments)+.08*[1.9,.12,1.1][k])/mass for k in range(3)]
    mounts=add('drive-bearing-mounts','اتصال یاتاقان‌های واسط و بالایی به سازه','JACKSHAFT / UPPER BEARING FRAME MOUNTS',mass,cg,[rod(pos(*a),pos(*b),.007,'carbon') for a,b in mount_segments],'لولهٔ کربن ۱۴/۱۲٫۸ mm و بست آلومینیومی','CFRP 14/12.8 mm tube and aluminium fittings','Upper + jackshaft bracket feet connected','پایه‌های یاتاقان واسط به ریل صندلی و پایهٔ بالایی به قاب جانبی متصل شده‌اند؛ مقاومت اتصال‌ها هنوز نیازمند تحلیل است.','Jackshaft bearing feet connect to seat rails; upper bearing connects to the side portal. Joint strength remains unverified.')
    bilingual(mounts,'mass_basis',f'{length:.3f} m لوله با چگالی ۱۶۰۰ kg/m³ + اتصال‌ها ۸۰ g',f'{length:.3f} m tube at 1600 kg/m³ + 80 g fittings')
    # Ground-launch branch on left of crank; original two prop belts remain on right.
    plane=-.36;a=[.4,plane,.8];b=[2.2,plane,.14];pitch=.0127
    def sprocket(c,n):
        r=pitch/(2*sin(pi/n));ct=pos(*c);it=[ring(ct,r,.003,'x','gold'),rod(pos(c[0],plane-.012,c[2]),pos(c[0],plane+.012,c[2]),.015,'metal')]
        for j in range(n):
            th=2*pi*j/n
            it.append(rod(pos(c[0]+(r-.003)*cos(th),plane,c[2]+(r-.003)*sin(th)),pos(c[0]+(r+.003)*cos(th),plane,c[2]+(r+.003)*sin(th)),.0025,'metal'))
        for j in range(5):
            th=2*pi*j/5;it.append(rod(ct,pos(c[0]+r*cos(th),plane,c[2]+r*sin(th)),.003,'metal'))
        return it,r
    it,ra=sprocket(a,40)
    add('wheel-driver','طبق شاخهٔ چرخ ۴۰ دندانه','WHEEL BRANCH DRIVER / 40T',.095,a,it,'آلومینیوم 7075-T6 پیشنهادی','Proposed 7075-T6 aluminium','40T · pitch 12.7 mm','طبق روی خروجی کلاچ شاخهٔ چرخ؛ چرخ دو برابر محور رکاب می‌چرخد.','Sprocket on wheel-branch clutch output; wheel rotates at twice crank speed.',pivot=pos(*a),absolute_items=True,rotation_rate=1,rotation_axis='x')
    it,rb=sprocket(b,20)
    add('wheel-freewheel','دندهٔ چرخ ۲۰ دندانه و هرزگرد','WHEEL SPROCKET / 20T + FREEWHEEL',.16,b,it+[rod(pos(2.2,plane-.015,.14),pos(2.2,plane+.06,.14),.023,'metal')],'دنده و هرزگرد فولادی؛ پوستهٔ آلومینیومی','Steel sprocket/freewheel; aluminium shell','20T · ratio 2.00 · rear axle z=0.14 m','هرزگرد اجازه می‌دهد پس از قطع کلاچ، چرخ بدون پس‌راندن رکاب بچرخد. ظرفیت بار و انتخاب تجاری باز است.','Overrunning hub lets the wheel coast without back-driving the pedals after clutch release. Load rating and commercial selection remain open.',pivot=pos(*b),absolute_items=True,rotation_rate=2,rotation_axis='x')
    clutch=add('wheel-clutch','کلاچ کنترل‌شوندهٔ شروع حرکت','CONTROLLED LAUNCH CLUTCH',.18,[.4,-.38,.8],[rod(pos(.4,-.40,.8),pos(.4,-.357,.8),.035,'metal'),ring(pos(.4,-.38,.8),.037,.004,'x','gold')],'صفحات اصطکاکی، توپی آلومینیومی و محور فولادی','Friction plates, aluminium hub, steel shaft','Envelope Ø82 × 43 mm','کلاچ لغزشی با فرمان کابلی؛ سهم توان چرخ در شروع ۳۰٪ و نزدیک سرعت هم‌دوری به صفر می‌رسد. ظرفیت حرارتی تأیید نشده است.','Cable-controlled slipping clutch; initial wheel power share 30%, tapering to zero near synchronous speed. Thermal capacity is unverified.',pivot=pos(.4,-.38,.8),absolute_items=True,rotation_axis='x',rotation_rate=1)
    d=dist(a,b);angle=atan2(b[2]-a[2],b[0]-a[0]);alpha=acos((ra-rb)/d)
    def circ(c,r,t):return [c[0]+r*cos(t),plane,c[2]+r*sin(t)]
    points=[circ(a,ra,angle+alpha+(2*pi-2*alpha)*j/48) for j in range(49)]
    end=points[-1];start=circ(b,rb,angle-alpha);points.extend([[end[k]+(start[k]-end[k])*j/24 for k in range(3)] for j in range(1,25)])
    points.extend(circ(b,rb,angle-alpha+2*alpha*j/48) for j in range(1,49))
    end=points[-1];start=points[0];points.extend([[end[k]+(start[k]-end[k])*j/24 for k in range(3)] for j in range(1,25)])
    length=sum(dist(c,e) for c,e in zip(points,points[1:]));chain_items=[rod(pos(*c),pos(*e),.003,'metal') for c,e in zip(points,points[1:])]
    chain=add('wheel-chain','زنجیر انتقال نیرو به چرخ','WHEEL DRIVE CHAIN',length*.10,[1.3,plane,.47],chain_items,'زنجیر فولادی سبک؛ جرم خطی فرضی ۱۰۰ g/m','Light steel chain; assumed 100 g/m',f'Pitch 12.7 mm · path {length:.3f} m','مسیر مماس بر دایرهٔ گام دو چرخ‌زنجیر؛ تعداد لینک، کشش و استحکام نیازمند انتخاب زنجیر واقعی است.','External-tangent pitch-circle route; link count, installed tension and strength require actual chain selection.',belt_path=[pos(*c) for c in points],belt_distance_per_crank_turn=40*pitch)
    bilingual(chain,'mass_basis',f'طول هندسی {length:.4f} m × جرم خطی فرضی ۰٫۱ kg/m',f'Geometric path {length:.4f} m × assumed 0.1 kg/m')
    # Slotted bearing/axle mounts tie the previously suspended gear to seat-frame rails.
    mount_items=[]
    for sg in [-1,1]:
        mount_items.extend([rod(pos(2.2,sg*.50,.14),pos(1.6,sg*.19,.43),.007,'carbon'),rod(pos(2.2,sg*.50,.14),pos(2.2,sg*.19,.43),.007,'carbon'),box(pos(2.2,sg*.50,.14),[.018,.055,.085],'metal')])
    mount_items.extend([rod(pos(.345,0,.705),pos(.4,-.19,.43),.007,'carbon'),rod(pos(.455,0,.705),pos(.4,.19,.43),.007,'carbon')])
    add('wheel-mounts','پایهٔ محور چرخ و تنظیم کشش','WHEEL AXLE / TENSION ADJUSTMENT MOUNTS',.22,[2.0,0,.30],mount_items,'لولهٔ کربن و بلوک‌های آلومینیومی شیاردار','Carbon tubes and slotted aluminium blocks','Axle travel target ±8 mm','مهار محور به ریل‌های شاسی؛ تنظیم کشش با جابه‌جایی محور و بست شیاردار. تحلیل بار ارابه باز است.','Axle bracing to chassis rails; slotted axle adjustment tensions the chain. Landing-gear load analysis remains open.')
    guards=[rod(pos(c[0],-.39,c[2]),pos(e[0],-.39,e[2]),.006,'carbon') for c,e in zip(points,points[1:])]
    guards.extend([rod(pos(.4,-.39,.8),pos(.4,-.19,.43),.003,'metal'),rod(pos(2.2,-.39,.14),pos(2.2,-.50,.14),.003,'metal')])
    add('wheel-guard','محافظ و کابل فرمان کلاچ','CHAIN GUARD / CLUTCH CONTROL',.14,[1.3,-.39,.47],guards+[curve([pos(.4,-.38,.8),pos(.6,-.19,.43),pos(1.,-.19,.43),pos(1.15,-.16,.72)],'wire',.0015)],'محافظ کامپوزیتی و کابل فولادی با غلاف','Composite guard and sleeved steel cable','Reference packaging only','محافظ مسیر زنجیر و فرمان دستی کلاچ؛ حرکت آزاد رکاب و دسترسی اضطراری باید بررسی شود.','Chain guard and manual clutch control; pedal clearance and emergency access require review.')
    for id,x,r in [('wheel-front',1.1,.18),('wheel-rear',2.2,.10)]:p[id].update(pivot=pos(x,0,r),absolute_items=True,wheel_radius=r)
    model['wheel_drive']={**WHEEL_DRIVE,'mass':sum(x['mass'] for x in parts if x['id'].startswith('wheel-') and x['id'] not in ['wheel-front','wheel-rear']),'chain_length':length}
    model['mass_properties']=summarize(parts,reserve_override=reserve)
    model['wheel_drive']['normal_fraction']=min(.45,max(0,(2.2-model['mass_properties']['known_cg'][0])/1.1))
    model['mass_properties']['wheel_drive']=model['wheel_drive']
    ledger=model['mass_properties'];model.update(revision='H',flight_mass=ledger['total_target'],empty_mass=ledger['empty_target'])
    model['additional_translations']=translations
    model['layout_note']='Rev H / pitot + mounted bearings + clutch wheel drive; preliminary'
    # Every physical item appears once. No pilot purchase cost and no made-up supplier prices.
    model['cost_bom']=[dict(id=x['id'],name=x['name'],en=x['en'],mass=x['mass'],material=x['material'],quantity=1,unitPrice=None,status='quote_required') for x in parts if x['id']!='pilot']
    for id,name,en,mass in [('reserve','ذخیرهٔ اقلام تخصیص‌نیافته','Unallocated hardware reserve',ledger['reserve_unallocated']),('equipment','تجهیزات هنوز جانمایی‌نشده','Unlocated equipment',ledger['equipment_unlocated']),('fabrication','ساخت، جیگ و دستمزد','Fabrication, tooling and labour',0),('testing','آزمون، حمل و ضایعات','Testing, shipping and scrap',0)]:model['cost_bom'].append(dict(id=id,name=name,en=en,mass=mass,quantity=1,unitPrice=None,status='quote_required'))
    return model
