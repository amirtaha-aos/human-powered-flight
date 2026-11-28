"""Independent numerical invariants. Passing tests is not physical validation."""
from study import *
checks=[]
def check(name,ok,detail):
    checks.append(dict(name=name,pass_=bool(ok),detail=detail));print('PASS' if ok else 'FAIL',name,detail)
def main():
    cases=json.loads((OUT/'all-cases.json').read_text());base=next(c for c in cases if c['id']=='base' and c['installation']==.95)
    env=atmosphere();check('sea-level density',abs(env['rho']-1.225)<1e-4,env['rho'])
    check('thermal/altitude sensitivity',atmosphere(1500,30)['rho']<env['rho'],atmosphere(1500,30)['rho'])
    r=mission(330,CP=301,height=0,ground_seconds=0)
    analytical=.8*12700/(330-301)
    check('constant-power Wprime analytic solution',abs(r['cruiseSeconds']-analytical)<=.25,dict(analytic=analytical,numeric=r['cruiseSeconds']))
    r2=mission(330,CP=301,height=0,ground_seconds=0,dt=.125)
    check('time-step convergence',abs(r['cruiseSeconds']-r2['cruiseSeconds'])<=.25,abs(r['cruiseSeconds']-r2['cruiseSeconds']))
    r=mission(280,CP=301,height=0,ground_seconds=0,horizon=120)
    check('subcritical power is censored, not infinite endurance',r['stage']=='horizon_not_endurance_limit' and r['remaining']==12700,r['stage'])
    r=mission(500,CP=301);check('negative climb margin rejected',r['stage']=='cannot_climb',r['stage'])
    rs=[c for c in cases if c['id'] not in ['torsionG5','torsionG10']]
    err=max(abs(c['forceResidual']) for c in rs)
    check('force closure',err<1e-4,err)
    err=max(abs((c['cg']-1.6)*(c['mass']*9.81/math.cos(math.radians(c['bank'])))+c['wingMoment']+(C['cgZ']-1.85)*c['totalDrag']-c['tailLift']*4.95) for c in rs)
    check('moment closure',err<1e-4,err)
    for c in [base]:
        p=c['prop'];check('propeller T balances D',abs(p['thrust']-c['totalDrag'])<.02,dict(thrust=p['thrust'],drag=c['totalDrag']))
        check('propeller torque-power identity',abs(p['shaft']-p['torque']*p['rpm']*2*np.pi/60)/p['shaft']<.002,dict(power=p['shaft'],torqueRPM=p['torque']*p['rpm']*2*np.pi/60))
    beams=json.loads((OUT/'beam-column.json').read_text());a,b=beams[-2:]
    err=abs(a['criticalCompressionMultiplier']/b['criticalCompressionMultiplier']-1)
    freqerr=max(abs(np.array(a['frequencies'][1]['frequenciesHz'])/np.array(b['frequencies'][1]['frequenciesHz'])-1))
    check('beam mesh convergence',max(err,freqerr)<.001,dict(buckling=err,modes=freqerr))
    missions=json.loads((OUT/'missions.json').read_text())
    mr=next(m for m in missions if m.get('id')=='base' and m.get('CP')==301 and m.get('assist') and m.get('cpDropAt60min')==0)
    check('ground/climb/cruise Wprime ledger',abs(mr['remaining']-(12700-mr['climbCost']-(base['prop']['pedal']-301)*mr['cruiseSeconds']))<1e-6,mr['remaining'])
    req=json.loads((OUT/'requirements.json').read_text());q=next(q for q in req if q['id']=='base' and q['cruiseTargetSeconds']==1800 and q['cpDropAt60min']==.05)
    cl=next(c for c in json.loads((OUT/'climbs.json').read_text()) if c['id']=='base')
    rr=mission(base['prop']['pedal'],CP=q['minimumCP'],cp_drop=.05,eta=cl['etaMarginal'])
    check('inverse target closes forward mission',abs(rr['cruiseSeconds']-1800)<.51,rr['cruiseSeconds'])
    ts=json.loads((OUT/'torsion.json').read_text());accepted=[t for t in ts if t['converged'] and t['sectionScreenValid']]
    check('accepted torsion cases converge',len(accepted)>=3 and all(t['history'][-1]<1e-7 for t in accepted),len(accepted))
    speeds=json.loads((OUT/'speed-strategy.json').read_text())
    rejected=[s for s in speeds if not s['valid']]
    check('invalid coupled states excluded from missions',len(rejected)>0 and all(not s['climbs'] for s in rejected),len(rejected))
    candidate=json.loads((OUT/'combined-candidate.json').read_text())
    cp=candidate['performance'];cm=mission(cp['prop']['pedal'],mass=cp['mass'],eta=candidate['climb']['etaMarginal'],cp_drop=.1,horizon=1800)
    check('candidate 30-minute cruise retains selected reserve',cm['stage']=='horizon_not_endurance_limit' and cm['remaining']>=2540,dict(remaining=cm['remaining'],targetCruiseSeconds=1800))
    w=json.loads((OUT/'drivetrain.json').read_text())
    check('wheel speed ratio closure',abs(w['wheelRatioFor8mps']*w['cadenceRPM']*2*np.pi*w['wheelRadius']/60-8)<1e-10,w['freewheelCrossoverSpeed'])
    ground=json.loads((OUT/'ground-screen.json').read_text())['cases'];ga=next(g for g in ground if g['power']==301 and g['wheelDrive'] and g['helperForce']==60)
    check('ground helper work closure',abs(ga['helperWork']-60*ga['distance'])<1e-8,ga['helperWork'])
    production=json.loads((PREV/'inputs/production-hashes.json').read_text());root=HERE.parents[1]
    changed=[k for k,v in production.items() if not (root/k).exists() or hashlib.sha256((root/k).read_bytes()).hexdigest()!=v]
    check('main panel unchanged',len(changed)==0,dict(files=len(production),changed=changed))
    previous=json.loads((PREV/'manifest-sha256.json').read_text())
    changed=[k for k,v in previous.items() if not (PREV/k).exists() or hashlib.sha256((PREV/k).read_bytes()).hexdigest()!=v]
    check('prior study unchanged',len(changed)==0,dict(files=len(previous),changed=changed))
    (OUT/'verification.json').write_text(json.dumps(checks,indent=2,default=json_default))
    assert all(c['pass_'] for c in checks)
if __name__=='__main__':main()
