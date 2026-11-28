"""Ground acceleration screen: prescribed CL and cadences, not rotation/liftoff."""
from study import *
env=atmosphere();v=np.linspace(0,8,81);m=C['mass'];rows=[];wd=C['wheelDrive'];ratio=2;cad=100;omega=2*np.pi*cad/60*ratio;cross=omega*wd['radius']
for power in [301,350,450]:
 for drive in [False,True]:
  propT=[];wheelT=[];clutchLoss=[]
  for vv in v:
   share=.3 if drive and vv<cross else 0
   # Split shaft/pedal output before losses. Wheel torque set by 100 rpm source.
   allocated=(power-7)*share*.9;force=allocated/omega/wd['radius']
   q=.5*env['rho']*vv**2;lift=q*28*.6
   force=min(force,.5*.5941*max(0,m*9.81-lift))
   pp=.95*.95*(power-7)*(1-share)
   rpm=brentq(lambda z:prop(float(vv),z,env)['shaft']-pp,50,400,xtol=.02)
   propT.append(prop(float(vv),rpm,env)['thrust']);wheelT.append(force);clutchLoss.append(max(0,allocated-force*vv))
  for helper in [0,60]:
   q=.5*env['rho']*v*v;cl=.6;L=q*28*cl
   D=q*(28*(.012+cl*cl/(np.pi*.9*(32**2/28)))+.1+C['wireDragArea'])
   rolling=.02*np.maximum(0,m*9.81-L);net=np.array(propT)+wheelT+helper-D-rolling
   reach=bool(np.all(net>0))
   row=dict(power=power,wheelDrive=drive,helperForce=helper,reachable=reach,minimumNetForce=float(min(net)))
   if reach:
    time=cumulative_trapezoid(m/net,v,initial=0);dist=cumulative_trapezoid(m*v/net,v,initial=0)
    row.update(time=float(time[-1]),distance=float(dist[-1]),helperWork=float(helper*dist[-1]),clutchHeat=float(np.trapezoid(clutchLoss,time)),t=time.tolist(),x=dist.tolist(),v=v.tolist())
   else:row['firstNonpositiveSpeed']=float(v[np.flatnonzero(net<=0)[0]])
   rows.append(row);print({k:z for k,z in row.items() if not isinstance(z,list)},flush=True)
(OUT/'ground-screen.json').write_text(json.dumps(dict(cases=rows,wheelCrossoverSpeed=cross,assumptions='Fixed ground CL=0.6, section Cd0=.012, rolling .02; 100 rpm wheel source; 30% pedal allocation to wheel only below freewheel crossover; ideal matched prop rpm assumes corrected/adjustable gearing. No pitching, clearance, steering or liftoff solution. No ground-effect benefit.'),indent=2))
