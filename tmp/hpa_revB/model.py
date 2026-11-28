from pathlib import Path
import sys, os, math, json
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/'lib'))
os.environ['MPLCONFIGDIR']=str(HERE/'mplconfig')
import numpy as np
A=HERE/'assets'; A.mkdir(exist_ok=True)
OUT=HERE.parents[1]/'output/hpa_stage1/revision_B'; OUT.mkdir(parents=True,exist_ok=True)
rho=1.225; mu=1.789e-5; g=9.81; m=92.; W=m*g
b=24.; S=19.2; AR=b*b/S; cr=1.; ct=.6; lam=ct/cr
mac=2*cr/3*(1+lam+lam**2)/(1+lam); ym=b/6*(1+2*lam)/(1+lam)
xac=1.6; xlem=xac-.25*mac; e=.85; cd0=.014; etam=.95; etap=.86; eta=etam*etap
clmax=1.5; v=31/3.6; k=1/(math.pi*e*AR); vs=(2*W/rho/S/clmax)**.5
def perf(V=v,mass=m,density=rho,CD0=cd0,eff=eta,span=b,area=S,n=1):
    V=np.asarray(V); q=.5*density*V**2; CL=n*mass*g/q/area
    CDi=CL**2/(np.pi*e*span**2/area); D0=q*area*CD0; Di=q*area*CDi
    D=D0+Di; P=D*V/eff
    return dict(q=q,CL=CL,D0=D0,Di=Di,D=D,P=P,LD=mass*g/D,CD=CD0+CDi,CDi=CDi)
r=perf(); p=float(r['P']); pp0=float(perf(30/3.6)['P'])
items=[('بال اصلی و اتصالات پنل‌ها',12,1.65),('تیر طولی بدنه و پایهٔ بال',2.8,4.1),('کابین و صندلی',2.2,1.1),('دم افقی',1.6,6.55),('دم عمودی',1.2,6.55),('پروانه و توپی',1.3,7.65),('رکاب و انتقال توان',2.6,3.4),('ارابهٔ فرود',1,1.1),('سامانهٔ کنترل',.8,3),('ابزار و تهویه',.7,1.4),('مهارها و اتصالات عمومی',1.3,1.8),('ذخیرهٔ رشد جرم',2.5,1.65)]
moment=sum(mm*x for _,mm,x in items); cg=(moment+60*1.04+2*1.1)/92; hcg=(cg-xlem)/mac
Sh=2.; bh=3.2; ARh=bh**2/Sh; Sv=.949; arm=6.55-1.6; Vh=Sh*arm/S/mac; Vv=Sv*arm/S/b
def trim(cmac=-.1,xx=cg):
    Lh=(float(r['q'])*S*mac*cmac+(xx-xac)*W)/arm
    Lw=W-Lh
    diw=(Lw**2-W**2)/(float(r['q'])*S*np.pi*e*AR)
    dih=Lh**2/(.9*float(r['q'])*Sh*np.pi*.8*ARh)
    return Lh,(diw+dih)*v/eta
Lh,Ptrim=trim()
def liftline(y,load=W): return 4*load/(np.pi*b)*np.sqrt(np.maximum(0,1-(np.asarray(y)/(b/2))**2))
y=np.linspace(0,12,1201); ell=liftline(y)
shear=np.array([np.trapezoid(ell[i:],y[i:]) for i in range(len(y))])
moment_y=np.array([np.trapezoid(ell[i:]*(y[i:]-yi),y[i:]) for i,yi in enumerate(y)])
Mroot=W*b/(3*np.pi); Fwire=Mroot/6; alpha=math.atan(1.45/6); Twire=Fwire/math.sin(alpha)
Mwire=moment_y-Fwire*np.maximum(6-y,0)
Sshear=shear-Fwire*(y<6)
def disk_induced(V,power_shaft=350*.95,loss=.8):
    # A transparent actuator-disk sensitivity model. loss is assumed useful-air-power fraction.
    area=np.pi*2.72**2/4; lo=0.; hi=10.
    for _ in range(80):
        vi=(lo+hi)/2; pred=2*rho*area*vi*(V+vi)**2
        if pred<loss*power_shaft: lo=vi
        else:hi=vi
    vi=(lo+hi)/2;return 2*rho*area*vi*(V+vi)
def takeoff(loss=.8,roll=.02,pedal=350):
    vv=np.linspace(0,1.2*vs,2401); q=.5*rho*vv**2
    L=q*S*1.; D=q*S*(cd0+k)
    T=np.array([disk_induced(z,pedal*.95,loss) for z in vv])
    F=T-D-roll*np.maximum(W-L,0)
    if np.min(F)<=0:return np.nan,np.nan,vv,np.zeros_like(vv),F
    dt=m/F; ds=m*vv/F
    tt=np.r_[0,np.cumsum((dt[1:]+dt[:-1])/2*np.diff(vv))]
    ss=np.r_[0,np.cumsum((ds[1:]+ds[:-1])/2*np.diff(vv))]
    return ss[-1],tt[-1],vv,ss,F

# UIUC FX 76-MP-140 coordinate file, retrieved 12 Oct 2026.
# Original: https://m-selig.ae.illinois.edu/ads/coord/fx76mp140.dat
raw='''1.00000 0.00000
.99893 .00145
.99572 .00293
.99039 .00509
.98296 .00787
.97347 .01118
.96194 .01496
.94844 .01936
.93301 .02433
.91573 .02995
.89668 .03617
.87592 .04303
.85355 .05048
.82967 .05851
.80438 .06708
.77779 .07613
.75000 .08541
.72114 .09466
.69134 .10341
.66072 .11139
.62941 .11842
.59755 .12451
.56526 .12952
.53270 .13352
.50000 .13652
.46730 .13862
.43474 .13977
.40245 .14003
.37059 .13935
.33928 .13779
.30866 .13531
.27886 .13200
.25000 .12779
.22221 .12277
.19562 .11695
.17033 .11043
.14645 .10324
.12408 .09557
.10332 .08734
.08427 .07869
.06699 .06946
.05156 .05986
.03806 .04998
.02653 .04044
.01704 .03121
.00961 .02273
.00428 .01459
.00107 .00750
.00000 .00000
.00107 -.00489
.00428 -.00938
.00961 -.01359
.01704 -.01688
.02653 -.01936
.03806 -.02085
.05156 -.02163
.06699 -.02171
.08427 -.02131
.10332 -.02043
.12408 -.01916
.14645 -.01755
.17033 -.01573
.19562 -.01376
.22221 -.01169
.25000 -.00958
.27886 -.00743
.30866 -.00534
.33928 -.00329
.37059 -.00136
.40245 .00048
.43474 .00218
.46730 .00381
.50000 .00532
.53270 .00675
.56526 .00806
.59755 .00933
.62941 .01051
.66072 .01171
.69134 .01287
.72114 .01404
.75000 .01510
.77779 .01599
.80438 .01651
.82967 .01668
.85355 .01639
.87592 .01572
.89668 .01461
.91573 .01319
.93301 .01147
.94844 .00959
.96194 .00755
.97347 .00549
.98296 .00349
.99039 .00171
.99572 .00032
.99893 .00016
1.00000 .00000'''
foil=np.array([[float(x) for x in ln.split()] for ln in raw.splitlines()]); upper=foil[:49][::-1]; lower=foil[48:]
def surf(x):return np.interp(x,upper[:,0],upper[:,1]),np.interp(x,lower[:,0],lower[:,1])
(A/'fx76mp140.dat').write_text('FX 76-MP-140\n'+raw+'\n')
def wingpoint(y,xx,zz):
    c=1-abs(y)/30; inc=np.deg2rad(3-abs(y)/6)
    dx=(xx-.25)*c; z=zz*c
    return 1.6+dx*np.cos(inc)+z*np.sin(inc),y,2-dx*np.sin(inc)+z*np.cos(inc)
summary=dict(mass=m,span=b,area=S,AR=AR,MAC=mac,x_CG=cg,h_CG=hcg,speed=v,CL=float(r['CL']),drag=float(r['D']),power=p,stall_speed=vs,minimum_screening_speed=1.2*vs,tail_lift=Lh,trim_increment=Ptrim,cable_tension_1g=Twire,TO=[takeoff()[0],takeoff()[1]])
(A/'calculation_summary.json').write_text(json.dumps(summary,indent=2))
if __name__=='__main__':print(json.dumps(summary,indent=2))
