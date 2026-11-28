"""Performance envelope, bounded prop geometry search, structural screening."""
from analysis import *
from scipy.integrate import cumulative_trapezoid

def prop_search():
    fit=fit_prop('clarky',9); log=[]
    # Keep actual diameter and chord. Only 5 spanwise pitch controls change.
    # Fixed 170 rpm, optimise useful thrust subject to the 279.3 W shaft budget.
    def objective(beta):
        p=write_prop(fit,'candidate-search',twist=beta)
        a=qprop(p,8,170)
        penalty=5*max(0,a['shaftPower']-279.3)**2
        # Prevent spurious negative/unstable models from winning.
        if not np.isfinite(a['eta']) or a['eta']>.95 or a['eta']<0 or a['shaftPower']<0:penalty+=1e6
        score=-a['thrust']+penalty
        log.append(dict(beta=list(beta),thrust=a['thrust'],power=a['shaftPower'],eta=a['eta'],score=score))
        return score
    sol=differential_evolution(objective,[(58,82),(36,54),(22,39),(17,30),(13,24)],seed=27,popsize=6,maxiter=25,tol=.001,polish=False,workers=1)
    p=write_prop(fit,'candidate-search',twist=sol.x)
    cruise=shaft_matched(p,8,279.3)
    cases=[]
    for v in [0,2,4,6,7,8,9,10]:cases.append(shaft_matched(p,v,279.3))
    result=dict(description='Bounded exploratory pitch-only search; fixed diameter/chord; not a global optimum or manufacturing definition.',beta=sol.x.tolist(),cruise=cruise,curve=cases,evaluations=len(log),optimizerSuccess=bool(sol.success))
    (OUT/'prop-search-history.json').write_text(json.dumps(log,indent=2))
    (OUT/'prop-search.json').write_text(json.dumps(result,indent=2))
    print('SEARCH',result['beta'],cruise['thrust'],cruise['eta'],len(log),flush=True)
    return result

def thrust_matched(p,v,thrust):
    rpm=brentq(lambda r:qprop(p,v,r)['thrust']-thrust,90,360,xtol=.005)
    return qprop(p,v,rpm)

def prop_uncertainty():
    p=ROOT/'inputs/current_clarky_N9.prop';a=shaft_matched(p,8,279.3);r=np.array(a['radial'])
    rad,cc,cl,cd=r[:,0],r[:,1],r[:,3],r[:,4];wa=r[:,9];wt=(a['rpm']*np.pi/30-r[:,10])*rad;phi=np.arctan2(wa,wt)
    dt=.5*RHO*(wa*wa+wt*wt)*2*cc*(cl*np.cos(phi)-cd*np.sin(phi))
    fit=fit_prop('clarky',9);fit.update({k:fit[k]*1.25 for k in ['cd0','cd2u','cd2l']})
    pp=write_prop(fit,'drag_plus25pct');bb=thrust_matched(pp,8,29.37477)
    res=dict(cruiseReMin=float(r[:,5].min()),cruiseReMax=float(r[:,5].max()),thrustWeightedLowReFraction=float(sum(abs(dt[r[:,5]<100000]))/sum(abs(dt))),bladeCDplus25percentPedal=bb['shaftPower']/.95+7,installationFactor90Pedal=((291.6315789473684-7)/.9+7),installationFactor95Pedal=((291.6315789473684-7)/.95+7))
    (OUT/'prop-uncertainty.json').write_text(json.dumps(res,indent=2))

def performance():
    wing=json.loads((OUT/'wing-performance.json').read_text());rows=[]
    for r in wing:
        p=ROOT/f'inputs/current_clarky_N{r["ncrit"]}.prop'
        # xfoil section model + explicit ancillary drag budgets. Not confidence intervals.
        for extra in [.05,.10,.15,.20,.25]:
            d=r['totalDrag']+.5*RHO*r['v']**2*(extra-r['extraCdA'])
            prop=thrust_matched(p,r['v'],d)
            pedal=prop['shaftPower']/.95+7
            rows.append(dict(ncrit=r['ncrit'],v=r['v'],extraCdA=extra,drag=d,pedalPower=pedal,rpm=prop['rpm'],eta=prop['eta'],margin301=301-pedal,margin270_9=270.9-pedal,modelValid=r['valid']))
    (OUT/'power-envelope.json').write_text(json.dumps(rows,indent=2))
    budgets=[]
    for r in wing:
        p=ROOT/f'inputs/current_clarky_N{r["ncrit"]}.prop';q=.5*RHO*r['v']**2
        for pedal in [225,242,270.9,301,350]:
            prop=shaft_matched(p,r['v'],.95*(pedal-7))
            base=r['totalDrag']-q*r['extraCdA']
            budgets.append(dict(ncrit=r['ncrit'],v=r['v'],pedalPower=pedal,maxAdditionalCdA=(prop['thrust']-base)/q,rpm=prop['rpm'],thrust=prop['thrust']))
    (OUT/'drag-budgets.json').write_text(json.dumps(budgets,indent=2))
    # Two explicit changes: actual model mass reductions remain proposals, not realised mass.
    variants=[]
    for mass in [C['mass'],C['mass']-4,C['mass']-8]:
        for ncrit in [9,'trip05']:
            r=trim_wing(Wing(ncrit=ncrit),8,mass=mass,extra_cda=.10)
            for wirefactor in [1,.5]:
                drag=r['totalDrag']-r['wireDrag']*(1-wirefactor)
                prop=thrust_matched(ROOT/f'inputs/current_clarky_N{ncrit}.prop',8,drag)
                variants.append(dict(mass=mass,ncrit=ncrit,wireDragFactor=wirefactor,pedalPower=prop['shaftPower']/.95+7,rpm=prop['rpm'],drag=drag))
    (OUT/'design-variants.json').write_text(json.dumps(variants,indent=2))
    print('ENVELOPE',len(rows),len(budgets),len(variants),flush=True)

def structural(nel=160,loadfactor=2,wall=.0008,brace=.65,E=70e9,ground=False):
    r=next(r for r in json.loads((OUT/'wing-performance.json').read_text()) if r['v']==8 and r['ncrit']==9)
    # Diameter and wall from actual Rev O scalar geometry; equivalent isotropic E is assumed.
    sc=next(st['c'] for st in G['wing'] if abs(st['y'])<1e-8) # Original root chord = 1 m.
    nodes=np.sort(np.unique(np.round(np.r_[np.linspace(0,16,nel+1),brace*16],12)));n=len(nodes);K=np.zeros((2*n,2*n));F=np.zeros(2*n)
    assert np.min(np.diff(nodes))>1e-5
    mid=(nodes[1:]+nodes[:-1])/2;le=np.diff(nodes);diam=.12*sc*(1-.5*mid/16)
    I=np.pi/64*(diam**4-(diam-2*wall)**4);area=np.pi/4*(diam**2-(diam-2*wall)**2)
    harm=np.arange(1,2*len(r['A']),2);s=np.sin(np.arccos(mid/16)[:,None]*harm)
    localLift=.5*RHO*8**2*4*32*(s@np.array(r['A']))
    # Normalise the discrete load to the converged lifting-line lift.
    localLift*=r['lift']/2/np.sum(localLift*le)
    st=sorted(G['wing'],key=lambda z:z['y']);ch=np.interp(mid,[z['y'] for z in st],[z['c'] for z in st])
    spar=1600*area;other=(C['wingMass']/2-np.sum(spar*le))*ch/np.sum(ch*le)
    load=loadfactor*(localLift-(spar+other)*9.81)
    if ground:load=-(spar+other)*9.81
    elements=[]
    for i,L in enumerate(le):
        ke=E*I[i]/L**3*np.array([[12,6*L,-12,6*L],[6*L,4*L*L,-6*L,2*L*L],[-12,-6*L,12,-6*L],[6*L,2*L*L,-6*L,4*L*L]])
        fe=load[i]*np.array([L/2,L*L/12,L/2,-L*L/12]);idx=np.arange(2*i,2*i+4)
        K[np.ix_(idx,idx)]+=ke;F[idx]+=fe;elements.append((ke,fe,idx))
    ib=int(np.argmin(abs(nodes-brace*16)));length=np.hypot(brace*16,1.45);sin=1.45/length
    cablearea=np.pi*.0035**2/4; spring=100e9*cablearea/length*sin*sin
    if ground:spring=0. # Lower tension wire cannot support downward self weight.
    K[2*ib,2*ib]+=spring;u=np.zeros(2*n);u[2:]=np.linalg.solve(K[2:,2:],F[2:])
    reaction=spring*u[2*ib];tension=max(0,reaction/sin)
    moments=[]
    for ke,fe,idx in elements:
        ff=ke@u[idx]-fe;moments.append(max(abs(ff[1]),abs(ff[3])))
    moments=np.array(moments);axial=np.where(mid<brace*16,tension*np.sqrt(1-sin*sin),0)
    stress=moments*diam/(2*I)+axial/area
    return dict(elements=len(le),ground=ground,loadFactor=loadfactor,wall=wall,brace=brace,E=E,rootDiameter=.12*sc,tipDeflection=float(u[-2]),maxDeflection=float(np.max(abs(u[::2]))),cableTension=tension,cableStress=tension/cablearea,maxCombinedStress=float(max(stress)),nominalAllowable=200e6,allowableMargin=200e6/max(stress)-1,x=mid.tolist(),moment=moments.tolist(),stress=stress.tolist(),nodes=nodes.tolist(),deflection=u[::2].tolist(),cableVerticalReaction=reaction,linearEquilibriumRelativeResidual=float(np.linalg.norm((K@u-F)[2:])/np.linalg.norm(F[2:])))

def structures():
    cases=[]
    for kw in [dict(nel=80),dict(nel=160),dict(nel=320),dict(loadfactor=1),dict(wall=.001),dict(E=50e9),dict(brace=.70),dict(ground=True)]:
        r=structural(**kw);cases.append(r);print('BEAM',kw,r['maxCombinedStress']/1e6,r['maxDeflection'],r['cableTension'],flush=True)
    (OUT/'structure-screen.json').write_text(json.dumps(cases,indent=2))

def takeoff_budget():
    m=C['mass'];v=8
    result=dict(mass=m,targetSpeed=v,kineticEnergy=.5*m*v*v,climbEnergy5m=m*9.81*5,average60NDistanceForKineticEnergy=(.5*m*v*v)/60,runwayAssistWork50m=60*50)
    # Transparent 1-D ground-run comparison. Fixed ground CL only; no rotation or liftoff model.
    cases=[]
    for power in [301,350]:
        p=ROOT/'inputs/current_clarky_N9.prop'
        vg=np.linspace(0,8,81);tt=np.array([shaft_matched(p,float(v),.95*(power-7))['thrust'] for v in vg])
        for helper in [0,60]:
            q=.5*RHO*vg**2;cl=.6;lift=q*28*cl
            # Ground drag coefficients are assumptions; no ground-effect credit.
            drag=q*(28*(.012+cl*cl/(np.pi*.9*(32**2/28)))+.1+C['wireDragArea'])
            roll=.02*np.maximum(0,m*9.81-lift);net=tt+helper-drag-roll
            reachable=bool(np.all(net>0))
            if reachable:
                times=cumulative_trapezoid(m/net,vg,initial=0);dist=cumulative_trapezoid(m*vg/net,vg,initial=0)
                row=dict(power=power,helperForce=helper,time=float(times[-1]),distance=float(dist[-1]),reachable=True,helperWork=float(helper*dist[-1]),minNetForce=float(net.min()),vg=vg.tolist(),distanceCurve=dist.tolist())
            else:row=dict(power=power,helperForce=helper,reachable=False,firstNonpositiveSpeed=float(vg[np.flatnonzero(net<=0)[0]]))
            cases.append(row)
    result['groundRuns']=cases
    (OUT/'takeoff-energy.json').write_text(json.dumps(result,indent=2));print('ENERGY',result['kineticEnergy'],[{k:v for k,v in r.items() if not isinstance(v,list)} for r in cases],flush=True)

if __name__=='__main__':
    performance();structures();prop_search();prop_uncertainty();takeoff_budget()
