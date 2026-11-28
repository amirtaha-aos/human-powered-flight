from study import *
# Combined design candidate: reducing drag is not achieved by weakening/removing wires.
env=atmosphere();mass=C['mass']-4
tr=torsion_coupled(G=10e9,mass=mass,wire=.5)
r=trim(mass=mass,wire=.5);r.update(totalDrag=tr['drag'],valid=tr['converged'] and tr['sectionScreenValid'])
r['prop']=required_prop(8,r['totalDrag'],env,installation=.95);r['installation']=.95
cl=exact_climb(r)
missions=[dict(cpDropAt60min=drop,**mission(r['prop']['pedal'],mass=mass,eta=cl['etaMarginal'],cp_drop=drop)) for drop in [0,.05,.10]]
result=dict(parameters=dict(mass=mass,speed=8,span=32,area=28,propDiameter=2.72,shearGPa=10,wireDragFactor=.5,installation=.95,CP=301,Wprime=12700),torsion=tr,performance={k:v for k,v in r.items() if not isinstance(v,list)},climb=cl,missions=missions)
(OUT/'combined-candidate.json').write_text(json.dumps(result,indent=2))
print('COMBINED',r['prop']['pedal'],tr['tipTwistDeg'],r['valid'],[(m['cpDropAt60min'],m['stage'],m['airborneSeconds']/60) for m in missions])
# Fix historic speed sensitivity rows: never accept un-converged coupled iterations.
speeds=json.loads((OUT/'speed-strategy.json').read_text())
for s in speeds:
 if s['torsion'] and not (s['torsion']['converged'] and s['torsion']['sectionScreenValid']):
  s['valid']=False;s['climbs']=[];s['exclusionReason']='Torsion iteration or section screen did not pass; no mission prediction accepted.'
(OUT/'speed-strategy.json').write_text(json.dumps(speeds,indent=2))
# Drivetrain speed compatibility is a geometry/kinematics check, not an efficiency claim.
wd=C['wheelDrive'];cad=100;v=8
k=dict(cadenceRPM=cad,wheelRadius=wd['radius'],wheelRatio=wd['ratio'],freewheelCrossoverSpeed=cad*wd['ratio']*2*math.pi*wd['radius']/60,wheelRatioFor8mps=v*60/(2*math.pi*wd['radius']*cad),pedalTorque301W=301/(2*math.pi*cad/60),pedalTorque450W=450/(2*math.pi*cad/60),crankLengthAssumption=.17)
(OUT/'drivetrain.json').write_text(json.dumps(k,indent=2));print('KINEMATICS',k)
