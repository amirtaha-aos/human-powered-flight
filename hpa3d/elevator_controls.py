"""Rev M elevator packaging. Budgeted hardware, not released manufacturing CAD."""
from math import sin, pi, sqrt
from model import pos, rod, ring, curve, patch, ball
from mass_properties import summarize

HINGE_X = 6.83125  # straight hinge; integral of aft area remains exactly 0.600 m²
STICK = (1.18, -.20, .57)

def revise(m):
    parts=m['parts']; p={o['id']:o for o in parts}; tr=m['additional_translations']
    def bilingual(o,key,fa,en):
        o[key]=fa;tr.append([fa,en])
    stick=p['cockpit-controls'];stick['mass']=.32;stick['en']='ELEVATOR STICK / HAND RUDDER CONTROL'
    stick['items']=[rod(pos(1.18,.20,.57),pos(1.12,.18,.73),.011,'metal'),ball(pos(1.12,.18,.73),[.025,.045,.025],'rubber')]
    # Fixed pedestal joins the seat frame; only lever and cross-arm rotate.
    stick['items'] += [rod(pos(1.18,-.20,.43),pos(*STICK),.009,'carbon'),ring(pos(*STICK),.017,.005,'x','metal')]
    moving=[rod(pos(*STICK),pos(1.12,-.20,.73),.010,'carbon'),ball(pos(1.12,-.20,.73),[.02,.04,.02],'rubber'),rod(pos(1.18,-.20,.51),pos(1.18,-.20,.63),.006,'gold')]
    for item in moving:item.update(control_motion='elevator',control_pivot=pos(*STICK),control_ratio=-1)
    stick['items']+=moving
    bilingual(stick,'name','دستهٔ الویتور و فرمان دستی رادر','ELEVATOR STICK / HAND RUDDER CONTROL')
    bilingual(stick,'description','دستهٔ چپ برای الویتور؛ کشیدن به عقب، لبهٔ فرار سکان را بالا می‌برد. دستهٔ راست برای رادر است. پایه به شاسی صندلی متصل است؛ حدود حرکت پیشنهادی ±۲۰ درجه.','Left stick commands elevator: pull aft for trailing-edge up. Right grip commands rudder. Pedestal joins the seat frame; proposed travel ±20°.')
    bilingual(stick,'mass_basis','۳۲۰ گرم از بودجهٔ قبلی ۵۰۰ گرم؛ ۱۸۰ گرم به مسیر الویتور تخصیص یافت.','320 g of the previous 500 g allowance; 180 g reassigned to the elevator linkage.')
    # Preserve total tail area and elevator area, but replace the formerly swept
    # boundary with a genuinely straight hinge so rigid rotation is possible.
    def point(y,u,sg,moving=False):
        chord=.75-.25*abs(y)/1.6
        le=6.55-.25*chord;te=le+chord
        a,b=(HINGE_X,te) if moving else (le,HINGE_X)
        return pos(a+(b-a)*u,y,1.8+sg*.04*chord*sin(pi*u))
    for pid,moving in [('tail-h',False),('elevator',True)]:
        o=p[pid];o['items']=[patch(lambda u,v,sg=sg,moving=moving:point(-1.6+3.2*v,u,sg,moving),20,32,'control' if moving else 'film') for sg in [-1,1]]
        for y in [-1.6,-1.2,-.8,-.4,0,.4,.8,1.2,1.6]:
            o['items'].append(curve([point(y,j/24,1,moving) for j in range(25)],'rib',.004))
    el=p['elevator'];el.update(pivot=pos(HINGE_X,0,1.8),absolute_items=True)
    el['items'] += [rod(pos(HINGE_X,-1.6,1.8),pos(HINGE_X,1.6,1.8),.009,'gold'),rod(pos(HINGE_X,-.16,1.74),pos(HINGE_X,-.16,1.86),.006,'gold')]
    p['tail-h']['items'] += [rod(pos(6.6,-1.6,1.8),pos(6.6,1.6,1.8),.02,'carbon')]
    for y in [-1.2,-.4,.4,1.2]:p['tail-h']['items'].append(ring(pos(HINGE_X,y,1.8),.013,.004,'x','metal'))
    bilingual(el,'description','الویتور با لولای مستقیم در x=۶٫۸۳۱۲۵ متر و اهرم دوطرفهٔ ۶۰ میلی‌متری. مساحت ۰٫۶ مترمربع حفظ شده؛ زاویهٔ مثبت یعنی لبهٔ فرار بالا و فرمان دماغه‌بالا.','Straight hinge at x=6.83125 m with a double-sided 60 mm horn. Area remains 0.600 m²; positive angle means trailing-edge up / nose-up command.')
    items=[];length=0.;mx=0.
    for side in [-1,1]:
        # Separate sheathed routes run outside the pilot and below the tail boom.
        route=[(1.18,-.20,.57+side*.06),(1.42,-.27,.54+side*.035),(2.20,-.30,1.25+side*.035),(2.65,-.16+side*.015,1.48+side*.035),(6.50,-.16+side*.015,1.48+side*.035),(HINGE_X,-.16,1.8-side*.06)]
        cable=curve([pos(*a) for a in route],'gold',.0015)
        cable.update(control_cable='elevator',start_pivot=pos(*STICK),end_pivot=pos(HINGE_X,0,1.8),start_ratio=-1,end_ratio=1)
        items.append(cable)
        for a,b in zip(route,route[1:]):
            dl=sqrt(sum((a[i]-b[i])**2 for i in range(3)));length+=dl;mx+=dl*(a[0]+b[0])/2
        for a in route[1:-1]:
            items.append(ring(pos(*a),.010,.003,'z','metal'))
        # Standoffs terminate on the tail boom / seat frame, not floating guides.
        for x in [2.65,6.50]:items.append(rod(pos(x,0,1.7),pos(x,-.16+side*.015,1.48+side*.035),.004,'carbon'))
        items.append(rod(pos(1.42,-.19,.43),pos(1.42,-.27,.54+side*.035),.004,'carbon'))
        items.append(rod(pos(2.2,-.19,.43),pos(2.20,-.30,1.25+side*.035),.005,'carbon'))
    linkage=dict(id='elevator-linkage',category='control',mass=.18,cg=[mx/length,-.18,1.31],items=items,explode=[-1.2,.5,-.6],budget='',en='ELEVATOR PULL-PULL CABLES',mass_status='Concept allowance',cg_basis='Cable-length weighted x; guide and fitting distribution approximate',dimension=f'2 routes / {length:.2f} m total / 60 mm horns',material='Stainless control cable, polymer-lined sheath, CFRP standoffs, aluminium fittings')
    bilingual(linkage,'name','کابل‌ها و راهنماهای الویتور','ELEVATOR PULL-PULL CABLES')
    bilingual(linkage,'description','دو مسیر کشش در غلاف، بیرون پاکت خلبان و زیر تیر دم؛ سرکابل‌ها همراه دسته و سکان حرکت می‌کنند. قطر کابل و غلاف، شعاع خم، پیش‌کشش، اصطکاک و بار شکست هنوز باید انتخاب و آزمایش شوند. ضخامت نمایشی کابل بزرگ‌نمایی شده است.','Two sheathed pull routes outside the pilot envelope and below the boom. End fittings follow the stick and elevator. Cable/sheath size, bend radius, preload, friction and breaking load require selection and tests. Displayed cable thickness is exaggerated.')
    bilingual(linkage,'mass_basis','تخصیص ۱۸۰ گرم از بودجهٔ کنترل‌ها؛ شامل کابل، غلاف، راهنما و اتصال؛ وزن‌کشی نشده.','180 g reassigned from the control allowance, including cables, sheaths, guides and fittings; not weighed.')
    parts.append(linkage)
    old=m['mass_properties'];ledger=summarize(parts,reserve_override=old['reserve_unallocated'])
    wd=m['wheel_drive'];wd['normal_fraction']=max(0,min(1,(ledger['known_cg'][0]-1.1)/1.1));ledger['wheel_drive']=wd
    m.update(mass_properties=ledger,revision='M',elevator_control=dict(hinge_x=HINGE_X,area=.6,limit_deg=20,horn_radius=.06,stick_pivot=list(STICK),cable_length=length,mass_allowance=.5,validation='packaging only; force, friction and flutter unverified'))
    m['cost_bom']=[dict(id=o['id'],name=o['name'],en=o['en'],mass=o['mass'],material=o['material'],quantity=1,unitPrice=None,status='quote_required') for o in parts if o['id']!='pilot']+[o for o in m['cost_bom'] if o['id'] in ['reserve','equipment','fabrication','testing']]
    return m
