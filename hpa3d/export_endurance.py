"""Publish an auditable snapshot of the independent study, never infer new aero data."""
from pathlib import Path
import json,hashlib
from bisect import bisect_left
ROOT=Path(__file__).resolve().parent
STUDY=ROOT.parent/'simulation/hpa-endurance-20261017/results'
def read(n):return json.loads((STUDY/n).read_text())
cases=read('all-cases.json');twists=read('torsion.json');climbs=read('climbs.json');candidate=read('combined-candidate.json')
rows=[]
for key in ['base','torsionG10','torsionG5']:
 c=next(c for c in cases if c['id']==key and c['installation']==.95);cl=next(c for c in climbs if c['id']==key)
 tw=None if key=='base' else next(t for t in twists if t['G']==(10e9 if key=='torsionG10' else 5e9) and t['elasticAxis']==.3)
 rows.append(dict(id=key,mass=c['mass'],power=c['prop']['pedal'],drag=c['totalDrag'],climbRate=cl['climbRate'],climbSeconds=cl['secondsTo5m'],twist=None if tw is None else dict(y=tw['y'],degrees=tw['twist']),shearGPa=None if tw is None else tw['G']/1e9,wireDragFactor=1,massReduction=0))
c=candidate['performance'];tw=candidate['torsion'];cl=candidate['climb']
rows.append(dict(id='endurance30',mass=c['mass'],power=c['prop']['pedal'],drag=c['totalDrag'],climbRate=cl['climbRate'],climbSeconds=cl['secondsTo5m'],twist=dict(y=tw['y'],degrees=tw['twist']),shearGPa=10,wireDragFactor=.5,massReduction=4))
snapshot=dict(revision='P',studyDate='2026-10-17',layout='pusher',span=32,area=28,propDiameter=2.72,speed=8,altitude=0,temperature=15,pilotMass=72.7,cp=301,wPrime=12700,groundSeconds=12.3,groundPower=301,climbHeight=5,climbPower=450,reserveFraction=.2,installationFactor=.95,mechanicalEfficiency=.95,extraCdA=.1,cases=rows,
 provenance={name:hashlib.sha256((STUDY/name).read_bytes()).hexdigest() for name in ['all-cases.json','torsion.json','climbs.json','combined-candidate.json','missions.json']},
 validation='Numerical design study; no physical flight validation. Fairing drag factor and net mass reduction are targets; CG and mass allocation remain open.',
 pilotSource='https://doi.org/10.1007/s00421-020-04459-6')
wing=json.loads((STUDY.parents[1]/'hpa-measurements-20261016/inputs/aircraft.json').read_text())['wing']
wing=sorted((w for w in wing if w['y']>=0),key=lambda w:w['y'])
ys=[w['y'] for w in wing]
for row in rows:
    if row['twist']:
        chords=[]
        for y in row['twist']['y']:
            i=min(len(ys)-1,max(1,bisect_left(ys,y)));f=(y-ys[i-1])/(ys[i]-ys[i-1])
            chords.append(wing[i-1]['c']+f*(wing[i]['c']-wing[i-1]['c']))
        row['twist']['chord']=chords
(ROOT/'static/endurance-data.json').write_text(json.dumps(snapshot,ensure_ascii=False,indent=2,allow_nan=False))
print('Endurance snapshot exported:',len(rows),'cases')
