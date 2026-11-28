"""Independent numerical research. Does not write to the aircraft application.
XFOIL section polars + nonlinear Fourier lifting line + official QPROP.
SI units. Wing is rigid; drag of unmodelled components remains an explicit budget.
"""
from pathlib import Path
import json, subprocess, sys, hashlib
import numpy as np
from scipy.optimize import least_squares, brentq, differential_evolution
from scipy.interpolate import RegularGridInterpolator
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[1]
POLS=json.loads((ROOT/'results/polars.json').read_text())
G=json.loads((ROOT/'inputs/aircraft.json').read_text())
C=json.loads((ROOT/'inputs/aircraft-parameters.json').read_text())
RHO=1.225;MU=1.78e-5
OUT=ROOT/'results'; QEXE=ROOT/'tools/Qprop/bin/qprop'

def polar(foil,re,ncrit=9):
    ds=[d for d in POLS if d['foil']==foil and d['ncrit']==(9 if ncrit=='trip05' else ncrit) and d['re']==re and bool(d.get('trip'))==(ncrit=='trip05')]
    # Use the nominal 160 panel run unless it has too few converged points.
    d=min(ds,key=lambda d:(d['converged']<25,d['panels']))
    return np.array(d['values'])

@lru_cache(None)
def polar_grid(foil,ncrit):
    rs=sorted(set(d['re'] for d in POLS if d['foil']==foil and d['ncrit']==(9 if ncrit=='trip05' else ncrit) and bool(d.get('trip'))==(ncrit=='trip05')))
    aa=np.arange(-6,14.01,.5);vals=[]
    for rr in rs:
        a=polar(foil,rr,ncrit)
        vals.append(np.array([np.interp(aa,a[:,0],a[:,j]) for j in [1,2,4]]).T)
    return rs,RegularGridInterpolator((np.log(rs),aa),np.array(vals),bounds_error=True)

def section(foil,alpha,re,ncrit):
    rs,grid=polar_grid(foil,ncrit)
    alpha,re=np.broadcast_arrays(alpha,re)
    coords=np.stack([np.log(np.clip(re,rs[0],rs[-1])),np.clip(alpha,-6,14)],axis=-1)
    return grid(coords)

def fit_prop(foil,ncrit):
    a=polar(foil,200000,ncrit); good=(a[:,0]>=-2)&(a[:,0]<=7)
    slope,cl0=np.polyfit(np.radians(a[good,0]),a[good,1],1)
    train=[]
    for re in [100000,150000,200000,300000]:
        b=polar(foil,re,ncrit)
        train.extend((r[1],re,r[2]) for r in b if -2<=r[0]<=8)
    train=np.array(train);cl,re,cd=train.T
    def pred(x):
        cd0,up,lo,cmin,exp=x
        return (cd0+np.where(cl>cmin,up,lo)*(cl-cmin)**2)*(re/200000)**exp
    sol=least_squares(lambda x:np.log(pred(x)/cd),[.009,.02,.02,.5,-.4],bounds=([.001,0,0,-.5,-2],[.1,1,1,1.5,.5]),max_nfev=2000)
    result=dict(foil=foil,ncrit=ncrit,cl0=cl0,cla=slope,clmin=float(np.min(a[:,1])),clmax=float(np.max(a[:,1])),cd0=sol.x[0],cd2u=sol.x[1],cd2l=sol.x[2],clcd0=sol.x[3],reref=200000,reexp=sol.x[4],cdFitRelativeRMS=float(np.sqrt(np.mean((pred(sol.x)/cd-1)**2))),clFitRMSE=float(np.sqrt(np.mean((slope*np.radians(a[good,0])+cl0-a[good,1])**2))))
    return result

def write_prop(fit,tag='current',twist=None,chord=None,radius=1.36,stations=41):
    v=np.linspace(0,1,stations);r=.09+(radius-.09)*v
    c=.045+.17*np.sin(np.pi*v)**.8 if chord is None else np.interp(v,[0,.25,.5,.75,1],chord)
    beta=52-32*v if twist is None else np.interp(v,[0,.25,.5,.75,1],twist)
    name=f'{tag}_{fit["foil"]}_N{fit["ncrit"]}.prop';p=ROOT/'inputs'/name
    s=f'{tag} {fit["foil"]}; numerical section fit, NOT measured\n2 {radius}\n{fit["cl0"]} {fit["cla"]}\n{fit["clmin"]} {fit["clmax"]}\n{fit["cd0"]} {fit["cd2u"]} {fit["cd2l"]} {fit["clcd0"]}\n200000 {fit["reexp"]}\n1 1 1\n0 0 0\n'
    s+='\n'.join(' '.join(f'{z:.8f}' for z in row) for row in zip(r,c,beta))+'\n'
    p.write_text(s)
    return p

def qprop(p,v,rpm,pitch=0,save=None):
    motor=ROOT/'inputs/dummy.motor'
    # Fixed RPM: motor coefficients do not enter aerodynamic T,Q. Electrical columns discarded.
    cmd=[str(QEXE),str(p.relative_to(ROOT)),str(motor.relative_to(ROOT)),str(v),str(rpm),'0',str(pitch)]
    proc=subprocess.run(cmd,cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=5)
    if save:(OUT/save).write_text(proc.stdout)
    if 'Default prop used' in proc.stdout or 'Prop file not found' in proc.stdout:raise RuntimeError('Input prop not loaded')
    rows=[];rad=[]
    expect_summary=False
    for line in proc.stdout.splitlines():
        if 'V(m/s)' in line:
            expect_summary=True;continue
        if expect_summary:
            widths=[8,12,7,12,12,12,8,10,9,9,10,12,12,9,9,12,12,9,12]
            pos=1; vals=[]
            for width in widths:
                token=line[pos:pos+width].strip();pos+=width
                try:vals.append(float(token))
                except ValueError:vals.append(float('nan'))
            rows.append(vals);expect_summary=False;continue
        try:
            vals=list(map(float,line.lstrip('# ').split()))
            if len(vals)==12:rad.append(vals)
        except ValueError:pass
    if not rows:raise RuntimeError(proc.stdout[-2000:])
    r=rows[0]
    return dict(v=r[0],rpm=r[1],pitch=r[2],thrust=r[3],torque=r[4],shaftPower=r[5],eta=r[9],cl_avg=r[17],cd_avg=r[18],warning=('not converged' in proc.stdout.lower()),radial=rad)

def shaft_matched(p,v,power,pitch=0):
    rpm=brentq(lambda rpm:qprop(p,v,rpm,pitch)['shaftPower']-power,35,450,xtol=.005)
    return qprop(p,v,rpm,pitch)

class Wing:
    def __init__(self,n=24,ncrit=9,foil='fx76mp140'):
        self.n=n;self.ncrit=ncrit;self.foil=foil;self.b=32;self.s=28
        self.theta=(np.arange(n)+.5)*np.pi/(2*n);self.harm=np.arange(1,2*n,2)
        self.y=self.b/2*np.cos(self.theta)
        st=sorted(G['wing'],key=lambda x:x['y']);ys=[r['y'] for r in st]
        self.c=np.interp(self.y,ys,[r['c'] for r in st]);self.tw=np.interp(self.y,ys,[r['twist'] for r in st])
        self.sin=np.sin(self.theta[:,None]*self.harm)
        self.ind=self.sin*self.harm/np.sin(self.theta)[:,None]
        self.clmat=4*self.b*self.sin/self.c[:,None]
        # Strip integration uses dense midpoint grid, not the collocation grid.
        self.yy=(np.arange(600)+.5)*16/600;self.cc=np.interp(self.yy,ys,[r['c'] for r in st])
        th=np.arccos(self.yy/16);self.ss=np.sin(th[:,None]*self.harm)
        self.ii=self.ss*self.harm/np.sin(th)[:,None]
        self.tt=np.interp(self.yy,ys,[r['twist'] for r in st])
    def solve(self,v,lift):
        q=.5*RHO*v*v; ar=self.b**2/self.s;target=lift/(q*self.s)
        re=RHO*v*self.c/MU
        def fun(x):
            a=x[-1]+self.tw-np.degrees(self.ind@x[:-1])
            cl=section(self.foil,a,re,self.ncrit)[:,0]
            return np.r_[self.clmat@x[:-1]-cl,(np.pi*ar*x[0]-target)*5]
        x=np.zeros(self.n+1);x[0]=target/(np.pi*ar);x[-1]=0
        sol=least_squares(fun,x,xtol=1e-9,ftol=1e-9,gtol=1e-9,max_nfev=100)
        A=sol.x[:-1];alpha=sol.x[-1];cl=self.clmat@A
        ai=np.degrees(self.ind@A);aoa=alpha+self.tw-ai
        aa=alpha+self.tt-np.degrees(self.ii@A);rr=RHO*v*self.cc/MU
        sec=section(self.foil,aa,rr,self.ncrit)
        dp=q*2*np.sum(self.cc*sec[:,1])*16/600
        moment=q*2*np.sum(self.cc**2*sec[:,2])*16/600
        cdi=np.pi*ar*np.sum(self.harm*A*A);di=q*self.s*cdi
        valid=bool(np.linalg.norm(sol.fun)<1e-5 and np.all((aoa>-5)&(aoa<9)))
        return dict(v=v,lift=lift,CL=target,alpha=alpha,profileDrag=dp,inducedDrag=di,wingMoment=moment,e=target**2/(np.pi*ar*cdi),residual=float(np.linalg.norm(sol.fun)),valid=valid,y=self.y.tolist(),chord=self.c.tolist(),re=re.tolist(),cl=cl.tolist(),alphaEffective=aoa.tolist(),A=A.tolist(),tipReBelowDatabaseAreaFraction=float(np.sum(self.cc[rr<200000])/np.sum(self.cc)))

def trim_wing(w,v,mass=None,extra_cda=.10):
    # Non-wing CdA is an explicit assumption. Wing, brace wire and tail induced drag are separate.
    mass=C['mass'] if mass is None else mass;weight=mass*9.81;q=.5*RHO*v*v;cg=C['cg'];lt=0.;drag=30.
    for _ in range(8):
        r=w.solve(v,weight-lt)
        newlt=((cg-1.6)*weight+r['wingMoment']+(C['cgZ']-1.85)*drag)/(6.55-1.6)
        lt=newlt
        dt=lt*lt/(q*np.pi*.8*3.2**2)
        drag=r['profileDrag']+r['inducedDrag']+dt+q*(C['wireDragArea']+extra_cda)
    r.update(tailLift=lt,tailCL=lt/(q*2),tailInducedDrag=dt,wireDrag=q*C['wireDragArea'],extraCdA=extra_cda,extraDrag=q*extra_cda,totalDrag=drag,mass=mass)
    return r

def main():
    # Only prevents irrelevant electrical output overflowing QPROP's print fields.
    (ROOT/'inputs/dummy.motor').write_text('DUMMY -- fixed RPM aerodynamics only; ignore electrical columns\n1\n0.001\n0\n10\n')
    fits=[fit_prop(foil,n) for foil in ['clarky','dae51'] for n in [9,3]]+[fit_prop('clarky','trip05')]
    (OUT/'prop-polar-fits.json').write_text(json.dumps(fits,indent=2))
    props={(f['foil'],f['ncrit']):write_prop(f) for f in fits}
    results=[]
    for f in fits:
        p=props[f['foil'],f['ncrit']]
        for v in [0,2,4,6,7,8,9,10]:
            a=qprop(p,v,230,save=f'prop_{f["foil"]}_N{f["ncrit"]}_V{v}_230.txt')
            b=shaft_matched(p,v,.95*(301-7))
            results.append(dict(foil=f['foil'],ncrit=f['ncrit'],fixedRPM=a,fixedShaftPower=b))
            print('PROP',f['foil'],f['ncrit'],v,'230rpm',a['shaftPower'],a['eta'],'279W',b['rpm'],b['thrust'],b['eta'],flush=True)
    (OUT/'prop-performance.json').write_text(json.dumps(results,indent=2))
    wings=[]
    for ncrit in [9,3,'trip05']:
        w=Wing(ncrit=ncrit)
        for v in [7,7.5,8,8.5,9,9.5,10]:
            r=trim_wing(w,v);r['ncrit']=ncrit;wings.append(r)
            print('WING',ncrit,v,r['totalDrag'],r['CL'],r['alpha'],r['tailLift'],r['residual'],flush=True)
    (OUT/'wing-performance.json').write_text(json.dumps(wings,indent=2))
    checks=[]
    for n in [16,32,48]:
        r=trim_wing(Wing(n),8);checks.append(dict(n=n,drag=r['totalDrag'],e=r['e'],alpha=r['alpha'],residual=r['residual']))
    (OUT/'wing-convergence.json').write_text(json.dumps(checks,indent=2))

if __name__=='__main__':main()
