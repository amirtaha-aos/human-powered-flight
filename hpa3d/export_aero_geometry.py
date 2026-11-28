"""Export solver inputs from the actual assembly, not a second aircraft design."""
import json, math
from pathlib import Path
from model import wing, upper, lower, interp, POD_STATIONS
from layouts import build_layout
from wing_planform import AREA, MAC

def report(p): return [3.875-p[2], p[0], p[1]]

def geometry(design="baseline"):
    # Recover tail leading/trailing edges from the displayed mesh, including elevator.
    m=build_layout('tractor'); points=[]
    for part in m['parts']:
        if part['id'] in ('tail-h','elevator'):
            for item in part['items']:
                if item['kind']=='mesh':
                    v=item['vertices'];points.extend(report(v[i:i+3]) for i in range(0,len(v),3))
    tail=[]
    for y in sorted(set(round(p[1],6) for p in points)):
        row=[p for p in points if abs(p[1]-y)<1e-5]
        le=min(p[0] for p in row);te=max(p[0] for p in row)
        tail.append(dict(y=y,c=te-le,x=le+.25*(te-le),z=1.8,twist=0))
    main=[]
    for y in sorted(set(list(range(-12,13))+[sg*(11.5+.5*j/200) for sg in (-1,1) for j in range(201)])):
        le,te,q=(report(wing(y,u,0)) for u in (0,1,.25))
        main.append(dict(y=y,c=math.dist(le,te),x=q[0],z=q[2],twist=math.degrees(math.atan2(le[2]-te[2],te[0]-le[0]))))
    # Thin-airfoil camber integrals: inviscid estimates, NOT measured low-Re polars.
    n=2000; I0=I1=I2=0
    for j in range(n):
        t=(j+.5)*math.pi/n;x=(1-math.cos(t))/2;h=min(1e-4,x*.4,(1-x)*.4)
        camber=lambda u:(interp(upper,u)+interp(lower,u))/2
        slope=(camber(x+h)-camber(x-h))/(2*h)
        I0+=slope;I1+=slope*math.cos(t);I2+=slope*math.cos(2*t)
    a0=(I0-I1)/n;cm=math.pi/2*(I2-I1)/n
    layouts={}
    for key in ('tractor','pusher'):
        model=build_layout(key,design);p=next(p for p in model['parts'] if p['id']=='propeller')
        radii=[abs(item['vertices'][i]) for item in p['items'] if item['kind']=='mesh' for i in range(1,len(item['vertices']),3)]
        layouts[key]=dict(propCenter=p['cg'],diameter=2*max(radii),mass=model['flight_mass'],cg=model['mass_properties']['known_cg'],cgBounds=model['mass_properties']['cg_x_bounds'])
    area,span,mac=AREA,24,MAC
    if design=='refined':
        from refinement import SPEC
        area=SPEC['parameters']['area'];span=SPEC['parameters']['span'];sc=area/AREA*24/span
        for station in main:
            station['y']*=span/24;station['c']*=sc
        mac*=sc
    return dict(version='O' if design=='refined' else 'L2',bodyStations=[list(s) for s in POD_STATIONS],wingSection=dict(upper=[list(p) for p in upper],lower=[list(p) for p in lower]),axes='x aft, y starboard, z up; metres',wing=main,tail=tail,area=area,span=span,mac=mac,zeroLiftDeg=math.degrees(a0),cmQuarter=cm,layouts=layouts,camberSource='FX 76-MP-140 coordinates; thin-airfoil integrals; unvalidated at operating Reynolds number',source='model.py wing(); tail-h + elevator mesh; layouts.build_layout()')

if __name__=='__main__':
    (Path(__file__).parent/'static/aero-geometry.json').write_text(json.dumps(geometry(),indent=2),encoding='utf-8')
