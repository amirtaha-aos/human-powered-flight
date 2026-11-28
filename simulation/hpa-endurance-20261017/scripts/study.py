"""Independent endurance study: conditional predictions, never flight clearance.

Imports previously computed geometry and section polars read-only. New outputs stay here.
"""
from pathlib import Path
import sys,json,subprocess,hashlib,math
import numpy as np
from scipy.optimize import brentq
from scipy.integrate import cumulative_trapezoid
HERE=Path(__file__).resolve().parents[1]
PREV=HERE.parent/'hpa-measurements-20261016'
sys.path.insert(0,str(PREV/'scripts'))
import analysis as aero
C=json.loads((HERE/'inputs/aircraft-parameters.json').read_text())
OUT=HERE/'results';OUT.mkdir(exist_ok=True)

def json_default(value):
    if isinstance(value,np.generic):return value.item()
    if isinstance(value,np.ndarray):return value.tolist()
    raise TypeError(type(value).__name__)

def atmosphere(altitude=0,temperature=15):
    T=273.15+temperature;p=101325*(1-.0065*altitude/288.15)**5.25588
    rho=p/(287.05287*T);mu=1.716e-5*(T/273.15)**1.5*(273.15+110.4)/(T+110.4)
    return dict(altitude=altitude,temperature=temperature,rho=rho,mu=mu,sound=math.sqrt(1.4*287.05287*T))

def prop(v,rpm,env,tripped=False):
    (HERE/'qcon.def').write_text(f'{env["rho"]}\n{env["mu"]}\n{env["sound"]}\n')
    infile='inputs/prop-tripped.dat' if tripped else 'inputs/prop-natural.dat'
    proc=subprocess.run([str(PREV/'tools/Qprop/bin/qprop50'),infile,'inputs/dummy.motor',str(v),str(rpm)],cwd=HERE,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=5)
    assert 'Default prop used' not in proc.stdout
    lines=proc.stdout.splitlines();idx=next(i for i,s in enumerate(lines) if 'V(m/s)' in s)+1
    line=lines[idx];pos=1;values=[]
    for width in [8,12,7,12,12,12,8,10,9,9,10,12,12,9,9,12,12,9,12]:
        try:values.append(float(line[pos:pos+width]))
        except ValueError:values.append(float('nan'))
        pos+=width
    res=dict(v=values[0],rpm=values[1],thrust=values[3],torque=values[4],shaft=values[5],eta=values[9])
    assert all(np.isfinite(res[k]) for k in ['v','rpm','thrust','torque','shaft'])
    return res

def required_prop(v,thrust,env,tripped=False,installation=1):
    # Installation is a power penalty sensitivity, not measured inflow/wake modelling.
    rpm=brentq(lambda r:prop(v,r,env,tripped)['thrust']-thrust,70,400,xtol=.008)
    d=prop(v,rpm,env,tripped);d['pedal']=d['shaft']/(.95*installation)+7
    return d

def trim(v=8,mass=None,bank=0,cg=None,extra=.10,wire=1,ncrit=9,env=None,w=None):
    env=env or atmosphere();aero.RHO=env['rho'];aero.MU=env['mu']
    mass=C['mass'] if mass is None else mass;cg=C['cg'] if cg is None else cg
    weight=mass*9.81/math.cos(math.radians(bank));q=.5*env['rho']*v*v
    lt=0.;drag=30.;w=w or aero.Wing(ncrit=ncrit)
    for i in range(12):
        rr=w.solve(v,weight-lt)
        lt=((cg-1.6)*weight+rr['wingMoment']+(C['cgZ']-1.85)*drag)/(6.55-1.6)
        dt=lt*lt/(q*math.pi*.8*3.2**2)
        drag=rr['profileDrag']+rr['inducedDrag']+dt+q*(C['wireDragArea']*wire+extra)
    aw=rr['CL'];ar=32**2/28;ah=2*math.pi/(1+2/(3.2**2/2));downwash=2*aw/(math.pi*rr['e']*ar)
    tailcl=lt/(q*2);elevator=(tailcl/ah-math.radians(rr['alpha'])+downwash)/.55
    rr.update(mass=mass,bank=bank,cg=cg,extraCdA=extra,wireFactor=wire,tailLift=lt,tailCL=tailcl,tailInduced=dt,wireDrag=q*C['wireDragArea']*wire,totalDrag=drag,elevatorDeg=math.degrees(elevator),elevatorWithin20deg=bool(abs(elevator)<math.radians(20)),ncrit=ncrit,rho=env['rho'],temperature=env['temperature'],altitude=env['altitude'],forceResidual=rr['lift']+lt-weight)
    return rr

def performance_cases():
    base=atmosphere();hot=atmosphere(1500,30);cases=[]
    definitions=[('base',{}),('rough',dict(ncrit='trip05')),('light4_wire50',dict(mass=C['mass']-4,wire=.5)),('light8_wire50',dict(mass=C['mass']-8,wire=.5)),('drag015',dict(extra=.15)),('cg_forward',dict(cg=C['cgBounds'][0])),('cg_aft',dict(cg=C['cgBounds'][1])),('bank10',dict(bank=10)),('bank20',dict(bank=20)),('hot_high',dict(env=hot,v=8*math.sqrt(base['rho']/hot['rho'])))]
    for name,kw in definitions:
        r=trim(**kw);env=kw.get('env',base)
        for inst in [1,.95,.9]:
            p=required_prop(r['v'],r['totalDrag'],env,r['ncrit']=='trip05',inst)
            cases.append(dict(id=name,installation=inst,**{k:v for k,v in r.items() if not isinstance(v,list)},prop=p))
        print('PERFORMANCE',name,r['totalDrag'],cases[-2]['prop']['pedal'],r['elevatorDeg'],flush=True)
    (OUT/'performance.json').write_text(json.dumps(cases,indent=2))
    return cases

def torsion_coupled(v=8,G=10e9,EA=.30,ncrit=9,mass=None,wire=1):
    env=atmosphere();aero.RHO=env['rho'];aero.MU=env['mu'];w=aero.Wing(ncrit=ncrit)
    tw=w.tw.copy();tt=w.tt.copy();y=np.linspace(0,16,321);dx=np.diff(y);mid=(y[:-1]+y[1:])/2
    root=next(r['c'] for r in aero.G['wing'] if abs(r['y'])<1e-9)
    diam=.12*root*(1-.5*mid/16);J=np.pi/32*(diam**4-(diam-.0016)**4)
    theta=np.zeros_like(y);history=[]
    for iteration in range(50):
        w.tw=tw+np.degrees(np.interp(w.y,y,theta));w.tt=tt+np.degrees(np.interp(w.yy,y,theta))
        rr=trim(v=v,ncrit=ncrit,w=w,mass=mass,wire=wire)
        A=np.array(rr['A']);harm=w.harm;ang=np.arccos(mid/16);sn=np.sin(ang[:,None]*harm)
        chord=np.interp(mid,w.yy,w.cc);twist=np.interp(mid,w.yy,w.tt)
        ai=np.degrees((sn*harm/np.sin(ang)[:,None])@A);alpha=rr['alpha']+twist-ai
        sec=aero.section('fx76mp140',alpha,env['rho']*v*chord/env['mu'],ncrit)
        q=.5*env['rho']*v*v;moment=q*chord**2*(sec[:,2]+(EA-.25)*sec[:,0])
        internal=np.cumsum((moment*dx)[::-1])[::-1]-.5*moment*dx
        proposed=np.r_[0,np.cumsum(internal/(G*J)*dx)]
        error=float(np.max(abs(proposed-theta)));history.append(error)
        theta=.5*theta+.5*proposed
        if error<1e-7:break
    # Re-trim at the final relaxed twist, avoiding a one-iteration state mismatch.
    w.tw=tw+np.degrees(np.interp(w.y,y,theta));w.tt=tt+np.degrees(np.interp(w.yy,y,theta))
    rr=trim(v=v,ncrit=ncrit,w=w,mass=mass,wire=wire)
    p=required_prop(v,rr['totalDrag'],env,ncrit=='trip05',.95)
    return dict(v=v,G=G,elasticAxis=EA,ncrit=ncrit,iterations=iteration+1,converged=history[-1]<1e-7,sectionScreenValid=rr['valid'],minimumEffectiveAlpha=min(rr['alphaEffective']),maximumEffectiveAlpha=max(rr['alphaEffective']),liftingLineResidual=rr['residual'],tipTwistDeg=float(np.degrees(theta[-1])),minTwistDeg=float(np.degrees(theta.min())),maxTwistDeg=float(np.degrees(theta.max())),alpha=rr['alpha'],drag=rr['totalDrag'],pedal=p['pedal'],y=y.tolist(),twist=np.degrees(theta).tolist(),history=history,description='Static torsion coupled to nonlinear lifting line; no bending-induced nonplanarity, no geometric bending/torsion coupling, no flutter or laminate validation.')

def torsion_suite():
    rows=[]
    for G in [3e9,5e9,10e9,20e9]:
        r=torsion_coupled(G=G);rows.append(r);print('TORSION',G,r['tipTwistDeg'],r['pedal'],r['converged'],flush=True)
    for ea in [.25,.35]:rows.append(torsion_coupled(G=5e9,EA=ea))
    (OUT/'torsion.json').write_text(json.dumps(rows,indent=2));return rows

def mission(power,climb_power=450,CP=301,Wprime=12700,ground_power=301,ground_seconds=12.3,height=5,mass=None,eta=.82,cp_drop=.0,horizon=7200,reserve=.2,dt=.25):
    """Quasi-steady energy/W' ledger. No recovery credited. Not aircraft dynamics.
    CP decline is a declared stress assumption, not an individual fatigue fit.
    """
    mass=C['mass'] if mass is None else mass
    # Effective marginal thrust-power fraction eta. Obtain exact quasi-steady climb separately.
    w=Wprime-ground_seconds*max(0,ground_power-CP);floor=reserve*Wprime
    climb_rate=eta*(climb_power-power)/(mass*9.81)
    if climb_rate<=0:return dict(stage='cannot_climb',airborneSeconds=0,cruiseSeconds=0,remaining=w)
    climb_seconds=height/climb_rate;climb_cost=climb_seconds*max(0,climb_power-CP)
    if w-climb_cost<floor:return dict(stage='reserve_limit_during_climb',airborneSeconds=max(0,(w-floor)/max(climb_power-CP,.001)),cruiseSeconds=0,remaining=floor,climbSeconds=climb_seconds,climbRate=climb_rate,climbCost=climb_cost)
    w-=climb_cost;initial=w;trace=[];elapsed=0.
    for i in range(int(horizon/dt)):
        t=(i+.5)*dt
        # 0..cp_drop by 60 min stress model; not claimed to be observed trajectory.
        cp=CP*(1-cp_drop*min(1,(t+ground_seconds+climb_seconds)/3600))
        w-=max(0,power-cp)*dt
        if i%int(60/dt)==0:trace.append([t,w,cp])
        elapsed=(i+1)*dt
        if w<=floor:break
    return dict(stage='horizon_not_endurance_limit' if elapsed>=horizon else 'reserve_limit',airborneSeconds=climb_seconds+elapsed,cruiseSeconds=elapsed,remaining=w,climbSeconds=climb_seconds,climbRate=climb_rate,climbCost=climb_cost,afterClimbReserve=initial,trace=trace)

def exact_climb(case,power=450):
    env=atmosphere(case.get('altitude',0),case['temperature']);env['rho']=case['rho'];v=case['v'];mass=case['mass'];D=case['totalDrag'];inst=case['installation'];tripped=case['ncrit']=='trip05'
    available=.95*inst*(power-7)
    rpm=brentq(lambda r:prop(v,r,env,tripped)['shaft']-available,70,450,xtol=.008)
    pp=prop(v,rpm,env,tripped);roc=v*(pp['thrust']-D)/(mass*9.81)
    return dict(pedal=power,rpm=pp['rpm'],thrust=pp['thrust'],climbRate=roc,secondsTo5m=5/roc if roc>0 else None,etaMarginal=(pp['thrust']-D)*v/(power-case['prop']['pedal']) if power!=case['prop']['pedal'] else None,assumption='Level-flight drag held constant for small-angle steady climb; no acceleration transient or control dynamics.')

def mission_suite(cases):
    rows=[];climbs=[]
    for name in ['base','rough','light4_wire50','hot_high','bank10','drag015','torsionG5','torsionG10']:
        case=next(c for c in cases if c['id']==name and c['installation']==.95)
        if not case['valid']:
            rows.append(dict(id=name,stage='invalid_aerodynamic_screen'));continue
        cl=exact_climb(case);climbs.append(dict(id=name,**cl))
        if cl['climbRate']<=0:
            rows.append(dict(id=name,reason='450 W cannot sustain positive climb in this model',stage='cannot_climb'));continue
        for cp in [266,301,336]:
            for drop in [0,.05,.10]:
                for assist in [True,False]:
                    r=mission(case['prop']['pedal'],CP=cp,cp_drop=drop,ground_power=301 if assist else 350,ground_seconds=12.3 if assist else 69.45,mass=case['mass'],eta=cl['etaMarginal'])
                    rows.append(dict(id=name,pedal=case['prop']['pedal'],CP=cp,Wprime=12700,cpDropAt60min=drop,assist=assist,**r))
        print('MISSION',name,case['prop']['pedal'],cl['secondsTo5m'],flush=True)
    (OUT/'missions.json').write_text(json.dumps(rows,indent=2));(OUT/'climbs.json').write_text(json.dumps(climbs,indent=2))
    # Reverse calculation: CP threshold for a target mission incl startup and 20% W' reserve.
    req=[]
    for name in ['base','light4_wire50','hot_high','torsionG5','torsionG10']:
        case=next(c for c in cases if c['id']==name and c['installation']==.95);cl=next(c for c in climbs if c['id']==name)
        for duration in [600,1800,3600]:
            for drop in [0,.05,.10]:
                def deficit(cp):
                    gp=301;gt=12.3;ct=cl['secondsTo5m'];limit=.8*12700
                    energy=gt*max(0,gp-cp)+ct*max(0,450-cp)
                    t=(np.arange(0,duration,.5)+.25)+gt+ct
                    cpp=cp*(1-drop*np.minimum(1,t/3600))
                    energy+=np.sum(np.maximum(0,case['prop']['pedal']-cpp))*.5
                    return energy-limit
                cp=brentq(deficit,150,450)
                req.append(dict(id=name,cruiseTargetSeconds=duration,cpDropAt60min=drop,minimumCP=cp,Wprime=12700,start='assisted ground 12.3 s @301 W + 5 m climb @450 W',reserveFraction=.2))
    (OUT/'requirements.json').write_text(json.dumps(req,indent=2))

def gust_screen():
    # Quasi-steady vertical step gust; no dynamic amplification or certification formula.
    env=atmosphere();w=aero.Wing();r=trim(w=w);A=np.array(r['A']);aoa=np.array(r['alphaEffective']);re=np.array(r['re']);harm=w.harm
    results=[]
    for gust in [.25,.5,1.,1.5]:
        da=math.degrees(math.atan(gust/8));cl0=aero.section('fx76mp140',aoa,re,9)[:,0];cl1=aero.section('fx76mp140',aoa+da,re,9)[:,0]
        rs=np.sort(w.y);dcl=np.interp(w.yy,w.y[::-1],(cl1-cl0)[::-1]);delta=.5*env['rho']*64*2*np.sum(w.cc*dcl)*16/600
        over=float(np.max(aoa+da));results.append(dict(verticalGust=gust,alphaStepDeg=da,quasiSteadyDeltaLoadFactor=delta/(C['mass']*9.81),maxEffectiveAlpha=over,outsidePreviouslyScreened9deg=over>9))
    (OUT/'gust-screen.json').write_text(json.dumps(results,indent=2))

if __name__=='__main__':
    cases=performance_cases();torsions=torsion_suite()
    for shear in [5e9,10e9]:
        ts=next(t for t in torsions if t['G']==shear and t['elasticAxis']==.30)
        cs=dict(next(c for c in cases if c['id']=='base' and c['installation']==.95))
        cs.update(id=f'torsionG{int(shear/1e9)}',totalDrag=ts['drag'],valid=ts['sectionScreenValid'],prop={'pedal':ts['pedal']})
        cases.append(cs)
    (OUT/'all-cases.json').write_text(json.dumps(cases,indent=2))
    mission_suite(cases);gust_screen()
