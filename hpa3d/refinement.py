"""Rev O design-study geometry. Baseline remains available; not production CAD."""
from copy import deepcopy
from math import pi, hypot
import json
from pathlib import Path
from model import pos, rod, ball, wing, upper, lower, interp
from wing_planform import AREA, MAC
from mass_properties import summarize

SPEC=json.loads((Path(__file__).parent/'data/refinement-o.json').read_text())

def spar_mass(span, root, wall):
    t=wall/1000; L=span/2; N=240
    def density(y):
        d=.12*root*(1-.5*y/L)
        return 1600*pi/4*(d*d-(d-2*t)**2)
    return 2*sum((density(i*L/N)+density((i+1)*L/N))/2*L/N for i in range(N))

def refine(source):
    m=deepcopy(source); original=deepcopy(m['mass_properties']); spec=deepcopy(SPEC); a=spec['parameters']
    sy=a['span']/24; sc=a['area']/AREA/sy
    sm=spar_mass(a['span'],sc,a['wallMM']); wm=(12-spar_mass(24,1,.6))*a['area']/AREA+sm
    length=hypot(a['span']/2*a['braceFractions'][0],1.45)
    wire_mass=2*length*7850*pi*(a['cableDiameterMM']/1000)**2/4+.4
    def transform(p):return [p[0]*sy,2+(p[1]-2)*sc,2.275+(p[2]-2.275)*sc]
    for p in m['parts']:
        if p['id'].startswith(('wing-','aileron-')):
            p['mass']*=wm/12;p['cg']=[1.6+(p['cg'][0]-1.6)*sc,p['cg'][1]*sy,2+(p['cg'][2]-2)*sc]
            for item in p['items']:
                for key in ['a','b','center']:
                    if key in item:item[key]=transform(item[key])
                if 'points' in item:item['points']=[transform(q) for q in item['points']]
                if 'vertices' in item:
                    v=item['vertices'];item['vertices']=[x for i in range(0,len(v),3) for x in transform(v[i:i+3])]
                # Scale spar depth with chord. Small rib/cap rods stay illustrative.
                if item['kind']=='rod' and item.get('radius',0)>=.035:
                    item['radius']*=sc;item['radius2']*=sc
            p.update(mass_basis='تیر: انتگرال حجم لوله؛ باقی بال: مقیاس سطح نسبت به بودجهٔ مرجع؛ وزن‌کشی نشده',mass_status='برآورد طراحی O',dimension=f"دهانهٔ کل {a['span']} m؛ پنل {4*sy:.3f} m؛ جدارهٔ تیر معادل {a['wallMM']} mm",description='طرح اصلاح‌شده O؛ نوک تیپرد گرد و بدون وینگلت. ضخامت فقط پارامتر غربال تیر معادل است؛ لایه‌چینی، اتصال و فلاتر تأیید نشده‌اند.')
        if p['id'].startswith('wire-'):
            sign=1 if p['id']=='wire-1' else -1;y=sign*a['span']/2*a['braceFractions'][0]
            top=pos(1.67,y,2); foot=pos(1.67,0,.55)
            spar=transform(wing(y/sy,.3,(interp(upper,.3)+interp(lower,.3))/2))
            p['items']=[rod(foot,top,a['cableDiameterMM']/2000,'wire'),rod(top,spar,.012,'metal'),ball(top,[.025]*3,'gold'),ball(foot,[.025]*3,'gold')]
            p.update(mass=wire_mass/2,cg=[1.67,y/2,1.275],dimension=f"قطر {a['cableDiameterMM']} mm؛ ایستگاه {abs(y):.2f} m؛ طول {length:.3f} m",mass_basis='حجم فولاد × ۷۸۵۰ kg/m³ + سهم بودجهٔ ۴۰۰ گرمی اتصالات',description='اتصال در ۶۵٪ نیم‌دهانه برای کاهش خمش و تغییرشکل؛ گرید، سرسیم، پیش‌تنیدگی و تحمل بار اتصال هنوز انتخاب و آزمون نشده‌اند.',mass_status='برآورد هندسی')
    ledger=summarize(m['parts'],reserve_override=original['reserve_unallocated'])
    ledger['mac']=MAC*sc;ledger['mac_le_x']=1.6-.25*ledger['mac'];ledger['known_cg_percent_mac']=(ledger['known_cg'][0]-ledger['mac_le_x'])/ledger['mac']*100
    ledger['wheel_drive']=deepcopy(original['wheel_drive'])
    spec.update(wingMass=wm,sparMass=sm,wireMass=wire_mass,chordScale=sc,spanScale=sy)
    ledger['refinement']=spec;ledger['reference_ledger']=original
    m.update(refinement=spec,mass_properties=ledger,span=a['span'],area=a['area'],revision='O',flight_mass=ledger['total_target'],empty_mass=ledger['total_target']-62)
    byid={p['id']:p for p in m['parts']}
    for row in m['cost_bom']:
        if row['id'] in byid:
            row['mass']=byid[row['id']]['mass'];row['unitPrice']=None;row['status']='requote_revision_O'
    translations=m.setdefault('additional_translations',[])
    for part in m['parts']:
        if part['id'].startswith(('wing-','aileron-')):
            translations.extend([[part['mass_basis'],'Spar tube volume plus baseline non-spar budget scaled by area; not weighed'],[part['mass_status'],'Revision O design estimate'],[part['dimension'],f"Total span {a['span']} m; panel {4*sy:.3f} m; equivalent spar wall {a['wallMM']} mm"],[part['description'],'Revision O with rounded planar tips, no winglets. Wall thickness is a beam-screen input, not an approved layup; joints and flutter remain unvalidated.']])
        if part['id'].startswith('wire-'):
            translations.extend([[part['mass_basis'],'Steel volume × 7850 kg/m³ plus share of a 400 g fitting budget'],[part['dimension'],f"Diameter {a['cableDiameterMM']} mm; station 10.40 m; length {length:.3f} m"],[part['description'],'Brace at 65% of semi-span reduces bending and deflection. Grade, terminations, pretension and attachment capacity remain unselected and untested.']])
    m['layout_note']='طرح اصلاح‌شده O؛ هزینه نیازمند استعلام مجدد؛ آمادگی پرواز تأیید نشده است.'
    return m
