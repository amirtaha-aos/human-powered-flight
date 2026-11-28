"""Configuration trade, hypothetical forward installation; does not alter model."""
import sys,json,math,copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from model import build_model
m=build_model();p={v['id']:copy.deepcopy(v) for v in m['parts']};l=m['mass_properties'];density=1600
ids=[f'shaft-{i}' for i in range(1,4)]+[f'coupling-{i}' for i in range(1,3)]+[f'bearing-{i}' for i in range(1,7)]
oldmass=sum(p[k]['mass'] for k in ids);oldmoment=sum(p[k]['mass']*p[k]['cg'][0] for k in ids)
xprop=-.4;xgear=1.965;length=xgear-xprop
shaftmass=density*math.pi/4*(.03**2-.027**2)*length
# Same tube construction, 3 bearing targets and one coupling target, not sized hardware.
newmass=shaftmass+3*.065+.07
newmoment=shaftmass*(xgear+xprop)/2+sum(.065*x for x in [-.3,.8,1.9])+.07*.8
cases=[]
for support in [0,.5,1,1.5]:
 mass=92-oldmass+newmass+support
 km=l['known_mass']-oldmass+newmass+support
 moment=l['known_mass']*l['known_cg'][0]-oldmoment+newmoment+1.3*(xprop-7.65)+support*.1
 unknown=l['reserve_unallocated']+l['equipment_unlocated']
 cases.append(dict(extra_support_kg=support,mass_kg=mass,saving_kg=92-mass,known_cg_x=moment/km,cg_bounds=[moment/mass,(moment+unknown*7.75)/mass]))
r=dict(status='hypothetical_not_validated_or_applied',aft_length_m=5.685,forward_length_m=length,aft_shaft_bearing_coupling_mass=oldmass,forward_shaft_bearing_coupling_mass=newmass,max_extra_support_to_break_even_kg=oldmass-newmass,forward_prop_x=xprop,axis_height=1.85,radius=1.36,static_ground_clearance=.49,baseline=l,cases=cases,assumptions=['No change in upstream belts, gearbox, prop mass, density, tube OD/ID, or aero/efficiencies.', 'Bearings, coupling and mounting costs/masses are unverified targets.', 'CG uses the old nose datum even though propeller is ahead of it.', 'Unlocated reserve and equipment are held fixed, not refilled to hide savings.', 'Forward support moment assumed at x=0.1 m; no trim or stability prediction.'])
Path(__file__).with_suffix('.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
