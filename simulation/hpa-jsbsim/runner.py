"""JSBSim six-degree-of-freedom study with explicit component aerodynamics.

JSBSim integrates attitudes, rates, translations, gravity and three-wheel contact.
Python supplies unvalidated aero/propulsion forces, controls and pilot physiology.
This is independent of the dashboard's point-mass integrator, not independent
validation of its aerodynamic assumptions. No state/height/speed snapping.
"""
from pathlib import Path
import os, sys, json, math, argparse, hashlib
import numpy as np
from scipy.optimize import least_squares
HERE=Path(__file__).resolve().parent
RUNNER_SHA256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
os.environ['JSBSIM_DEBUG']='0'
sys.path.insert(0,str(HERE/'.deps'))
import jsbsim
FT=.3048; LBF=4.4482216152605; NM_PER_LBFT=1.3558179483314
def clamp(x,a,b):return max(a,min(b,float(x)))

def config(name):return json.loads((HERE/'aircraft'/('hpa_'+name)/'parameters.json').read_text())

def propeller(v,pedal,c):
    shaft=max(0,pedal-7/(c['etaM']*c['etaP']))*c['etaM']
    if shaft<=0:return 0.,0.
    disk=math.pi*(c['diameter']/2)**2
    lo,hi=0.,200.
    for _ in range(30):
        t=(lo+hi)/2
        ideal=t*(v+math.sqrt(v*v+2*t/(c['rho']*disk)))/2
        if ideal>.9*shaft:hi=t
        else:lo=t
    return min((lo+hi)/2,shaft*c['etaP']/max(v,.01)),shaft

def forces(c,velocity,rates,controls,power,ground=False,assist=0.):
    u,v,w=map(float,velocity);p,q,r=map(float,rates)
    speed=max(.05,math.sqrt(u*u+v*v+w*w));alpha=math.atan2(w,max(.01,u));beta=math.asin(clamp(v/speed,-1,1))
    qbar=.5*c['rho']*speed*speed
    ar=c['span']**2/c['area'];aw=2*math.pi/(1+2/ar)
    ah=2*math.pi/(1+2/(c['tailSpan']**2/c['tailArea']))
    av=2*math.pi/(1+2/(c['finSpan']**2/c['finArea']))
    de,da,dr=map(float,controls)
    def local_at(name):
        xyz=c['forceLocations'][name]
        arm=np.array([c['cg']-xyz[0],xyz[1],c['cgZ']-xyz[2]])
        vel=np.array(velocity)+np.cross(rates,arm)
        return vel,arm
    velw,rw=local_at('wing');velt,rt=local_at('tail');velv,rv=local_at('fin')
    awing=math.atan2(velw[2],max(.01,velw[0]))+c['wingIncidence']-c['alphaZero']
    cl_raw=aw*awing;cl=clamp(cl_raw,-c['clmax'],c['clmax'])
    downwash=2*cl/(math.pi*c['e']*ar)
    atail=math.atan2(velt[2],max(.01,velt[0]))-downwash+c['elevatorEffectiveness']*de
    cht_raw=ah*atail;cht=clamp(cht_raw,-c['tailClmax'],c['tailClmax'])
    bv=math.atan2(velv[1],max(.01,velv[0]))
    cy=clamp(-av*(bv+c['rudderEffectiveness']*dr),-1,1)
    lift=qbar*c['area']*cl;tail=qbar*c['tailArea']*cht;side=qbar*c['finArea']*cy
    di=lift*lift/(max(qbar,.001)*math.pi*c['e']*c['span']**2)
    dit=tail*tail/(max(qbar,.001)*math.pi*c['tailE']*c['tailSpan']**2)
    div=side*side/(max(qbar,.001)*math.pi*.8*c['finSpan']**2)
    dp=qbar*(c['area']*c['cd0']+c['wireDragArea'])
    # All lift components are perpendicular to the body-relative air velocity.
    direction=np.array(velocity)/speed
    lift_dir=np.array([math.sin(alpha),0,-math.cos(alpha)])
    side_dir=np.array([-v,u,0.])/max(.001,math.hypot(u,v))
    F={'wing':lift*lift_dir-di*direction,'tail':tail*lift_dir-dit*direction,
       'fin':side*side_dir-div*direction,
       'parasite':-dp*direction}
    # Same bounded wheel-branch energy split; no extra engine energy is created.
    available=max(0,power-7/(c['etaM']*c['etaP']))
    cutoff=c['wheelDrive']['ratio']*c['wheelDrive']['radius']*100*2*math.pi/60
    wheel_input=available*c['wheelDrive']['share']*clamp((cutoff-speed)/(.25*cutoff),0,1) if ground else 0
    wheel_force=wheel_input*c['wheelDrive']['efficiency']/cutoff
    wheel_force=min(wheel_force,.5*max(0,c['mass']*9.81-lift-tail)*c['wheelDrive']['normal_fraction'])
    # propeller() subtracts accessory load internally, so subtract only wheel split.
    thrust,shaft=propeller(speed,power-wheel_input,c)
    F['propeller']=np.array([thrust,0.,0.]);F['wheel']=np.array([wheel_force,0.,0.]);F['launcher']=np.array([assist if ground else 0.,0.,0.])
    pure=np.array([qbar*c['area']*c['span']*(c['rollSideslip']*beta+c['rollDamping']*p*c['span']/(2*speed)+c['aileronDerivative']*da)-shaft/(c['propRPM']*2*math.pi/60),qbar*c['area']*c['mac']*c['cm'],0.])
    total=sum(F.values());mom=pure.copy()
    for name,force in F.items():
        xyz=c['forceLocations'][name];arm=np.array([c['cg']-xyz[0],xyz[1],c['cgZ']-xyz[2]])
        mom+=np.cross(arm,force)
    return F,pure,{'total':total,'moment':mom,'speed':speed,'alpha':alpha,'beta':beta,'cl':cl,'tailCL':cht,'clRaw':cl_raw,'tailRaw':cht_raw,'thrust':thrust,'drag':di+dit+div+dp,'lift':lift+tail,'wingLift':lift,'tailLift':tail,'shaftPower':shaft,'wheelForce':wheel_force,'wheelInput':wheel_input,'liftPowerResidual':float(np.dot(lift*lift_dir,np.array(velocity)))}

def trim(c,speed):
    W=c['mass']*9.81
    def residual(x):
        a,de,powr,da=x;vel=np.array([speed*math.cos(a),0,speed*math.sin(a)])
        _,_,f=forces(c,vel,np.zeros(3),[de,da,0],powr)
        # level flight theta=alpha; gravity expressed in body axes.
        gravity=np.array([-W*math.sin(a),0,W*math.cos(a)])
        net=f['total']+gravity
        return [net[0]/W,net[2]/W,f['moment'][1]/(W*c['mac']),f['moment'][0]/(W*c['span'])]
    sol=least_squares(residual,[-.03,0.,300,0.],bounds=([-.25,-c['elevatorLimit'],0,-c['aileronLimit']],[.25,c['elevatorLimit'],1000,c['aileronLimit']]),xtol=1e-12,ftol=1e-12,gtol=1e-12,max_nfev=500)
    a,de,powr,da=sol.x
    _,_,f=forces(c,[speed*math.cos(a),0,speed*math.sin(a)],[0,0,0],[de,da,0],powr)
    return {'speed':speed,'alpha':a,'elevator':de,'aileron':da,'power':powr,'residualNorm':float(np.linalg.norm(sol.fun)),
            'wingCL':f['clRaw'],'tailCL':f['tailRaw'],'valid':bool(np.linalg.norm(sol.fun)<1e-6 and abs(f['clRaw'])<c['clmax'] and abs(f['tailRaw'])<c['tailClmax'])}

def make_fdm(c,dt,airborne=False,trimmed=None):
    f=jsbsim.FGFDMExec(str(Path(jsbsim.__file__).parent));f.set_debug_level(0)
    f.set_aircraft_path(str(HERE/'aircraft'))
    assert f.load_model(c['jsbsimModel'])
    f.set_dt(dt)
    f['ic/lat-geod-deg']=35.0;f['ic/long-gc-deg']=51.0;f['ic/terrain-elevation-ft']=0
    f['ic/h-agl-ft']=(20 if airborne else c['cgZ']+.04)/FT
    f['ic/psi-true-deg']=0
    if airborne:
        f['ic/vt-fps']=trimmed['speed']/FT;f['ic/alpha-deg']=math.degrees(trimmed['alpha']);f['ic/theta-deg']=math.degrees(trimmed['alpha']);f['ic/gamma-deg']=0
    else:f['ic/u-fps']=.01;f['ic/theta-deg']=0
    assert f.run_ic()
    return f

def push(f,F,M):
    for name,vec in F.items():
        for axis,value in zip('xyz',vec):f[f'external_reactions/{name}-{axis}/magnitude']=float(value)/LBF
    for axis,value in zip('lmn',M):f[f'external_reactions/aero-{axis}/magnitude-lbsft']=float(value)/NM_PER_LBFT

def state(f,c):
    v=np.array([f[f'velocities/{a}-aero-fps']*FT for a in 'uvw'])
    rates=np.array([f[f'velocities/{a}-rad_sec'] for a in 'pqr'])
    return {'v':v,'rates':rates,'h':f['position/h-agl-ft']*FT-c['cgZ'],
      'theta':f['attitude/theta-rad'],'phi':f['attitude/phi-rad'],'psi':f['attitude/psi-rad'],
      'vz':-f['velocities/v-down-fps']*FT,'ground':bool(f['gear/wow']),
      'north':f['position/distance-from-start-lat-mt'],'east':f['position/distance-from-start-lon-mt']}

def run(c,mode='trim',duration=120,dt=1/120,assistance=0,peak=450,perturb=False):
    # Match the current study speed for an independent trim/control check.
    source=json.loads((HERE.parents[1]/'output/hpa_feasibility_launch_20261016/results.json').read_text())
    idmap={'current':'current','ideas80':'ideas_eta80','ideas75':'ideas_eta75','target80':'target_eta80'}
    speed=next(s['speed'] for s in source['steady'] if s['id']==idmap[c['id']])
    tr=trim(c,speed);f=make_fdm(c,dt,mode!='takeoff',tr)
    controls=np.array([tr['elevator'],tr['aileron'],0.]) if mode!='takeoff' else np.zeros(3)
    reserve=12700.;cp=301.;records=[];stop='horizon';liftoff=None;reached5=None;maxheight=0.;groundwork=0.;maxerr=0.
    rolltrim=tr['aileron'];initialH=state(f,c)['h'];afterLift=False
    helperAfterLift=0.;controlMaximum=np.zeros(3);reserveUsed=0.;everContact=False;contactFreeTime=0.
    firstSeparation=None;establishedFlight=False;groundHops=0
    for i in range(round(duration/dt)):
        t=f.get_sim_time();s=state(f,c);v=float(np.linalg.norm(s['v']));ground=s['ground']
        # No explicit state changes after run_ic(). Controls operate through moments.
        if mode=='trim':
            requested=tr['power'];target=np.array([tr['elevator'],rolltrim,0.])
            if perturb and 5<t<5.5:target[0]+=math.radians(1)
        else:
            requested=(300 if assistance else 350) if not afterLift else (peak if reached5 is None else min(cp,tr['power']+3))
            # A simple, explicitly assumed pilot/controller: airspeed through pitch,
            # bounded altitude correction. This is not measured pilot behaviour.
            pitchRef=tr['alpha']+clamp((v-speed)*.10,-.09,.09)
            if mode=='takeoff' and liftoff is None:
                pitchRef=0. if v<speed*.90 else tr['alpha']+.025
            elif mode=='takeoff' and reached5 is None:
                # Retain the launch attitude close to the runway. Immediately
                # commanding the airspeed loop here produced a nose-down hop.
                # Blend commanded pitch, never position or velocity, with height.
                blend=clamp((s['h']-.5)/2,0,1)
                pitchRef=(tr['alpha']+.025)*(1-blend)+pitchRef*blend
            elif mode=='controlled':pitchRef+=clamp((initialH-s['h'])*.002,-.02,.02)
            elif reached5:pitchRef+=clamp((5-s['h'])*.01,-.03,.03)
            headingError=math.atan2(math.sin(s['psi']),math.cos(s['psi']))
            target=np.array([tr['elevator']+1.4*(s['theta']-pitchRef)+.8*s['rates'][1],rolltrim-.5*s['phi']-.25*s['rates'][0],-.8*headingError-.5*s['rates'][2]])
        limits=np.array([c['elevatorLimit'],c['aileronLimit'],c['rudderLimit']])
        target=np.clip(target,-limits,limits)
        controls+=np.clip((target-controls)*dt/c['controlLag'],-c['controlRate']*dt,c['controlRate']*dt)
        excess=min(max(0,requested-cp),reserve/dt);power=min(requested,cp)+excess
        reserve=max(0,reserve-excess*dt)
        reserveUsed+=excess*dt
        helper=assistance*min(1,max(0,(t-1)/2)) if ground and not afterLift else 0.
        F,M,a=forces(c,s['v'],s['rates'],controls,power,ground,helper)
        push(f,F,M)
        maxerr=max(maxerr,abs(a['liftPowerResidual']))
        groundwork+=helper*max(0,s['v'][0])*dt
        if afterLift:helperAfterLift=max(helperAfterLift,abs(helper))
        controlMaximum=np.maximum(controlMaximum,np.abs(controls))
        if not f.run():stop='JSBSim-stop';break
        new=state(f,c)
        everContact=everContact or new['ground']
        contactFreeTime=contactFreeTime+dt if not new['ground'] else 0.
        # Separation is determined by native wheel contact, with a short debounce;
        # a fixed CG-height threshold wrongly rejects shallow nose-down liftoff.
        if mode=='takeoff' and liftoff is None and everContact and contactFreeTime>=.2 and new['vz']>0:
            liftoff={'t':f.get_sim_time(),'distance':math.hypot(new['north'],new['east']),'v':v,'reserve':reserve};afterLift=True
            if firstSeparation is None:firstSeparation=liftoff.copy()
        if mode=='takeoff' and liftoff and not establishedFlight and new['ground']:
            # A centimetre-scale gear bounce is not a completed flight/landing.
            # Keep native contact forces active, never restore the helper after
            # release, and record the eventual sustained departure separately.
            groundHops+=1;liftoff=None
        if liftoff and new['h']>.3 and contactFreeTime>1:establishedFlight=True
        if mode=='takeoff' and liftoff and new['h']>=4.9 and reached5 is None:
            reached5={'t':f.get_sim_time(),'distance':math.hypot(new['north'],new['east']),'reserve':reserve}
        maxheight=max(maxheight,new['h'])
        record={'t':f.get_sim_time(),'north':new['north'],'east':new['east'],'h':new['h'],'v':float(np.linalg.norm(new['v'])),'vz':new['vz'],'phi':new['phi'],'theta':new['theta'],'psi':new['psi'],'alpha':a['alpha'],'beta':a['beta'],'p':new['rates'][0],'q':new['rates'][1],'r':new['rates'][2],'elevator':controls[0],'aileron':controls[1],'rudder':controls[2],'power':power,'reserve':reserve,'thrust':a['thrust'],'drag':a['drag'],'wingCL':a['clRaw'],'tailCL':a['tailRaw'],'wow':new['ground'],'helper':helper}
        if i%max(1,round(.1/dt))==0:records.append(record)
        if not np.isfinite(np.array([new['h'],v,*new['rates']])).all():stop='nonfinite';break
        if abs(new['phi'])>math.radians(60) or abs(new['theta'])>math.radians(35):stop='attitude-envelope';break
        if (mode!='takeoff' or establishedFlight) and new['ground']:stop='ground-contact';break
        if v>3 and (abs(a['clRaw'])>c['clmax']*1.02 or abs(a['tailRaw'])>c['tailClmax']*1.02):stop='unvalidated-stall-envelope';break
        if v>3 and abs(a['beta'])>math.radians(15):stop='unvalidated-sideslip-envelope';break
        if mode=='takeoff' and not establishedFlight and abs(new['east'])+.65>22.5:stop='runway-side';break
        if mode=='takeoff' and not establishedFlight and new['north']>1190:stop='runway-end';break
    if records[-1]['t']!=record['t']:records.append(record)
    last=records[-1];tail=[x for x in records if x['t']>last['t']-60]
    trend=float(np.polyfit([x['t'] for x in tail],[x['h'] for x in tail],1)[0]) if len(tail)>2 else 0.
    # Passing a finite time horizon does not establish endurance or airworthiness.
    held=bool(mode=='takeoff' and reached5 and stop=='horizon' and last['h']>=4.5 and abs(trend)<.01)
    result={'variant':c['id'],'mode':mode,'engine':'JSBSim '+jsbsim.__version__,'dt':dt,'duration':duration,'time':f.get_sim_time(),'assistanceN':assistance,'peakPowerW':peak,'trim':tr,'stop':stop,'liftoff':liftoff,'firstSeparation':firstSeparation,'groundHops':groundHops,'establishedFlight':establishedFlight,'reached5':reached5,'maxHeight':maxheight,'remainingWprime':reserve,'externalWorkJ':groundwork,'liftPowerResidualMaxW':maxerr,'records':records,'physicallyValidated':False,'controller':mode!='trim',
        'pilot':{'CP_W':cp,'Wprime_J':12700,'measuredForTeam':False,'subCPFatigueModel':False},
        'cruisePowerPolicy':'min(CP, level-trim power + 3 W); no reserve intentionally used in cruise',
        'parametersSHA256':hashlib.sha256(json.dumps(c,sort_keys=True).encode()).hexdigest(),
        'runnerSHA256':RUNNER_SHA256,
        'checks':{'maxHelperAfterLiftoffN':helperAfterLift,'reserveLedgerErrorJ':abs(12700-reserve-reserveUsed),'maxControlsRad':controlMaximum.tolist()},
        'outcome':{'holdsHeightForThisRun':held,'finalHeightM':last['h'],'finalSpeedMps':last['v'],'last60sHeightSlopeMps':trend,'sustainedFlightProven':False}}
    return result

def main():
    p=argparse.ArgumentParser();p.add_argument('--variant',default='current');p.add_argument('--mode',default='trim');p.add_argument('--duration',type=float,default=60);p.add_argument('--assist',type=float,default=0);p.add_argument('--dt',type=float,default=1/120);p.add_argument('--perturb',action='store_true');p.add_argument('--out',default='trial.json');a=p.parse_args()
    c=config(a.variant);r=run(c,a.mode,a.duration,a.dt,a.assist,perturb=a.perturb)
    (HERE/'results').mkdir(exist_ok=True);(HERE/'results'/a.out).write_text(json.dumps(r,ensure_ascii=False,indent=2))
    print(json.dumps({k:v for k,v in r.items() if k!='records'},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
