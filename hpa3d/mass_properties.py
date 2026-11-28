"""Preliminary mass ledger, not measured hardware or approved CG limits.
Centroids are explicit report-coordinate assumptions (x aft, y right, z up).
Render-mesh volume is deliberately not used: many meshes are cosmetic/solid.
"""
from math import pi
from wing_planform import MAC

CFRP_DENSITY=1600.0  # kg/m3, design assumption; actual layup must be measured

def attach_mass_properties(parts):
    ledger={}
    def put(id,m,xyz,material,basis='تخصیص بودجهٔ طراحی',status='هدف طراحی'):
        ledger[id]=dict(mass=m,cg=xyz,material=material,mass_basis=basis,mass_status=status)
    wingmat='تیر کربن/اپوکسی؛ ریب ساندویچی فوم/PET؛ روکش فیلم PET'
    for side,sg in [('R',1),('L',-1)]:
        # Keep the former aft-surface mass and first moments in the fixed outer
        # panel. Removing a hinge in the drawing is not a measured mass saving.
        for j,(m,x,y) in enumerate([(2.5,1.69,1.9),(1.9,1.69,5.8),(1.6,(1.3*1.69+.3*1.99)/1.6,(1.3*9.7+.3*9.75)/1.6)]):
            put(f'wing-{side}-{j}',m,[x,sg*y,2],wingmat,'سهم پیشنهادی از بودجهٔ ۱۲ kg بال؛ تیر، ریب، فیلم و لبهٔ فرار ثابت؛ بدون ایلرون')
    fixed=[
        ('boom',2.8,[3.8,0,1.7],'لولهٔ کربن/اپوکسی؛ اتصالات موضعی آلومینیومی'),
        ('canopy',.65,[1.2,0,.85],'فیلم PET شفاف و قاب کربنی سبک'),
        ('seat',1.55,[1.35,0,.65],'ساندویچ کربن/فوم؛ شاسی لوله‌ای کربنی'),
        ('instruments',.25,[.72,0,1.02],'پایهٔ کربنی؛ سرعت‌سنج دیافراگمی و دورسنج عقربه‌ای'),
        ('cockpit-controls',.5,[1.15,0,.72],'آلومینیوم 6061-T6 پیشنهادی؛ کابل فولادی کنترل'),
        ('rudder-linkage',.3,[3.8,0,1.45],'کابل فولادی؛ قرقره و اهرم سبک؛ مشخصات نهایی باز'),
        ('pilot',60,[1.35,0,.86],'خلبان مرجع؛ جرم بدن به همراه پوشاک'),
        ('tail-h',1.12,[6.55,0,1.8],'تیر کربن/اپوکسی؛ ریب فوم و فیلم PET'),
        ('elevator',.48,[6.93,0,1.8],'کربن/اپوکسی و فیلم PET'),
        ('tail-v',.78,[6.55,0,2.32],'کربن/اپوکسی، ریب فوم و فیلم PET'),
        ('rudder',.42,[6.9,0,2.32],'کربن/اپوکسی و فیلم PET'),
        ('propeller',1.3,[7.65,0,1.85],'پوستهٔ کربن/اپوکسی و هستهٔ فوم؛ توپی 7075-T6 پیشنهادی'),
        ('gear',.45,[1.5,0,.35],'لولهٔ کربنی و اتصالات 6061-T6 پیشنهادی'),
        ('wheel-front',.35,[1.1,0,.18],'رینگ آلومینیومی سبک؛ تایر لاستیکی'),
        ('wheel-rear',.2,[2.2,0,.10],'رینگ آلومینیومی سبک؛ تایر لاستیکی'),
        ('wire--1',.4,[1.55,-3,.95],'کابل فولادی کششی؛ قطر و ظرفیت هنوز تعیین نشده'),
        ('wire-1',.4,[1.55,3,.95],'کابل فولادی کششی؛ قطر و ظرفیت هنوز تعیین نشده'),
    ]
    for args in fixed:put(*args)
    ledger['rudder-linkage']['mass_basis']='سهم ۳۰۰ g از همان بودجهٔ قبلی ۸۰۰ g کنترل‌ها؛ جرم اندازه‌گیری‌شده نیست'
    ledger['cockpit-controls']['mass_basis']='۵۰۰ g باقی‌مانده از بودجهٔ ۸۰۰ g؛ کابل‌های رادر جدا شده‌اند'
    ledger['pilot'].update(mass_basis='فرض سناریوی مرجع؛ مرکز جرم بدن تخمین جانمایی است',mass_status='فرض مرجع')
    ledger['instruments']['mass_basis']='هدف نصب‌شدهٔ ۲۵۰ g؛ جرم مرجع سرعت‌سنج ۹۰ g، سایر اجزا تخمینی'
    drive=[
        ('crank',.48,[.4,.05,.8],'کرانک و پولی 7075-T6 پیشنهادی؛ محور فولادی موضعی'),
        ('jackshaft',.22,[1.9,.19,.52],'پولی 7075-T6 پیشنهادی؛ محور فولادی'),
        ('upper-shaft',.14,[1.9,.19,1.85],'پولی 7075-T6 پیشنهادی؛ محور فولادی'),
        ('belt-1',.105,[1.15,.20,.66],'پلی‌یورتان تقویت‌شده با الیاف کربن؛ پروفیل سازنده'),
        ('belt-2',.095,[1.9,.27,1.185],'پلی‌یورتان تقویت‌شده با الیاف کربن؛ پروفیل سازنده'),
        ('bevel-input',.12,[1.9,.04,1.85],'فولاد سخت‌کاری‌شونده؛ گرید و عملیات حرارتی تعیین نشده'),
        ('bevel-output',.12,[1.94,0,1.85],'فولاد سخت‌کاری‌شونده؛ گرید و عملیات حرارتی تعیین نشده'),
        ('gearbox-housing',.14,[1.93,.025,1.85],'پوستهٔ نازک 6061-T6 پیشنهادی؛ در نما شفاف شده'),
        ('coupling-1',.07,[3.8,0,1.85],'7075-T6 پیشنهادی با بوش/پیچ فولادی'),
        ('coupling-2',.07,[5.7,0,1.85],'7075-T6 پیشنهادی با بوش/پیچ فولادی'),
    ]
    for args in drive:put(*args,basis='هدف مستقل ویرایش D؛ انتخاب قطعه و تأیید مقاومت باز است')
    for id,xyz in [('bearing-crank',[.4,0,.8]),('bearing-jack',[1.9,.03,.52]),('bearing-upper',[1.9,.18,1.85])]+[(f'bearing-{j+1}',[x,0,1.85]) for j,x in enumerate([2.06,3.72,3.88,5.62,5.78,7.5])]:
        put(id,.065,xyz,'رینگ و ساچمهٔ فولادی؛ پایهٔ کربنی/آلومینیومی','هدف هر یاتاقان با پایه؛ ابعاد کاتالوگی و ظرفیت تأیید نشده')
    for j,(a,b) in enumerate([(1.965,3.8),(3.8,5.7),(5.7,7.65)]):
        m=CFRP_DENSITY*pi/4*(.03**2-.027**2)*(b-a)
        put(f'shaft-{j+1}',m,[(a+b)/2,0,1.85],'لولهٔ کربن/اپوکسی با لایه‌های ±۴۵° و ۰°؛ آرایش نهایی باز',
            'ρπ(Do²−Di²)L/۴؛ ρ=۱۶۰۰ kg/m³ مفروض؛ بدون چسب و سرلوله', 'برآورد هندسی')
    if set(ledger)!=set(p['id'] for p in parts):raise ValueError('Incomplete mass ledger')
    for part in parts:
        part.update(ledger[part['id']]);part['budget']='';part['cg_basis']='مرکز جرم تقریبی در مختصات مونتاژ؛ مستقل از جابه‌جایی نمایشی'
    return summarize(parts)

def summarize(parts,reserve_override=None):
    empty=[p for p in parts if p['id']!='pilot']
    allocated=sum(p['mass'] for p in empty)
    known=sum(p['mass'] for p in parts)
    moments=[sum(p['mass']*p['cg'][j] for p in parts) for j in range(3)]
    cg=[v/known for v in moments]
    reserve=max(0,30-allocated) if reserve_override is None else reserve_override
    equipment=2.0
    unknown=reserve+equipment
    total=known+unknown
    mac=MAC
    le=1.6-.25*mac
    scenarios=[]
    for pilot in [55,60,80]:
        km=known-60+pilot;mx=moments[0]+(pilot-60)*1.35;tm=km+unknown
        scenarios.append(dict(pilot=pilot,mass=tm,cg_x_bounds=[mx/tm,(mx+unknown*7.75)/tm]))
    return dict(allocated_empty=allocated,empty_target=allocated+reserve,reserve_unallocated=reserve,equipment_unlocated=equipment,
        known_mass=known,total_target=total,known_cg=cg,cg_x_bounds=[moments[0]/total,(moments[0]+unknown*7.75)/total],
        mac=mac,mac_le_x=le,known_cg_percent_mac=(cg[0]-le)/mac*100,
        drive_mass=sum(p['mass'] for p in parts if p['category']=='drive' and p['id']!='propeller'),
        previous_drive_budget=2.6,scenarios=scenarios,approved_cg_limits=None,
        study_centroids={key:sum(p['mass']*p['cg'][0] for p in parts if select(p))/sum(p['mass'] for p in parts if select(p)) for key,select in [('pilot',lambda p:p['id']=='pilot'),('propeller',lambda p:p['id']=='propeller'),('controls',lambda p:p['id'] in ['cockpit-controls','rudder-linkage','elevator-linkage']),('wing',lambda p:p['id'].startswith(('wing-','aileron-')))]},
        status='preliminary_unclosed',notes='حدود CG فقط اثر محل نامعلوم ذخیره و تجهیزات در x=۰ تا ۷٫۷۵ m را نشان می‌دهد؛ خطای سایر جرم‌ها و مراکز جرم در آن منظور نشده است.')
