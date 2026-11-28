from analysis import *
import os
os.environ.setdefault('MPLCONFIGDIR',str(ROOT/'tools/mpl-cache'))
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'figure.facecolor':'#f6f3eb','axes.facecolor':'#ffffff','axes.edgecolor':'#b5b8b9','axes.labelcolor':'#142c38','text.color':'#142c38','xtick.color':'#43545c','ytick.color':'#43545c','grid.color':'#d5dadd','axes.spines.top':False,'axes.spines.right':False,'savefig.facecolor':'#f6f3eb'})
COL=['#1d5264','#b2813d','#b24a3e','#5c8877','#77658a']
def save(fig,name):
    fig.tight_layout(pad=1.8)
    fig.savefig(ROOT/f'plots/{name}.svg',bbox_inches='tight')
    fig.savefig(ROOT/f'plots/{name}.png',dpi=165,bbox_inches='tight');plt.close(fig)
def load(name):return json.loads((OUT/name).read_text())

fig,ax=plt.subplots(1,3,figsize=(14,4))
for n,label,c in [(9,'Natural transition, Ncrit=9',COL[0]),(3,'Earlier transition, Ncrit=3',COL[1]),('trip05','Forced transition at 5% chord',COL[2])]:
    p=polar('fx76mp140',500000,n)
    ax[0].plot(p[:,0],p[:,1],label=label,c=c);ax[1].plot(p[:,1],p[:,2],c=c);ax[2].plot(p[:,0],p[:,4],c=c)
for a in ax:a.grid(alpha=.5)
ax[0].set(xlabel='Section angle (deg)',ylabel='Section lift coefficient',xlim=(-4,10));ax[1].set(xlabel='Section lift coefficient',ylabel='Profile drag coefficient',xlim=(.4,1.6),ylim=(0,.055));ax[2].set(xlabel='Section angle (deg)',ylabel='Quarter-chord moment coefficient',xlim=(-4,10))
ax[0].legend(fontsize=7,loc='lower right');fig.suptitle('FX 76-MP-140 | XFOIL at Re = 500,000 | Numerical, not wind-tunnel data',fontsize=13);save(fig,'01-wing-polars')

fig,ax=plt.subplots(1,2,figsize=(12,4.6))
for name,re,c in [('fx76mp140',500000,COL[0]),('dae11',500000,COL[1]),('dae31',300000,COL[3]),('dae41',200000,COL[4])]:
    p=polar(name,re,9);a=p[(p[:,0]>=-2)&(p[:,0]<=8)];ax[0].plot(a[:,1],a[:,2],label=f'{name.upper()} | Re {re/1000:.0f}k',c=c)
for name,c in [('clarky',COL[0]),('dae51',COL[1])]:
    p=polar(name,200000,9);a=p[(p[:,0]>=0)&(p[:,0]<=8)];ax[1].plot(a[:,1],a[:,2],label=name.upper(),c=c)
for a in ax:a.grid(alpha=.5);a.legend(fontsize=8);a.set(xlabel='Section lift coefficient',ylabel='Profile drag coefficient',ylim=(0,.035))
ax[0].set_title('Wing-section candidates: compare at their own Re');ax[1].set_title('Propeller sections | Re = 200,000');save(fig,'02-section-comparison')

wings=load('wing-performance.json');r=next(d for d in wings if d['ncrit']==9 and d['v']==8)
fig,ax=plt.subplots(1,3,figsize=(14,4.2))
ax[0].plot(r['y'],r['cl'],c=COL[0]);ax[0].set(ylabel='Local section lift coefficient')
ax[1].plot(r['y'],np.array(r['re'])/1000,c=COL[1]);ax[1].axhline(200,c=COL[2],ls='--',label='Lowest wing-polar Re');ax[1].set(ylabel='Reynolds number (thousands)');ax[1].legend(fontsize=8)
ax[2].plot(r['y'],r['alphaEffective'],c=COL[3]);ax[2].set(ylabel='Effective section angle (deg)')
for a in ax:a.set(xlabel='Semi-span station (m)');a.grid(alpha=.5)
fig.suptitle('Actual 32 m wing | Nonlinear lifting line | V = 8 m/s',fontsize=13);save(fig,'03-spanwise-load')

prop=load('prop-performance.json');data=[d for d in prop if d['foil']=='clarky' and d['ncrit']==9]
fig,ax=plt.subplots(1,3,figsize=(14,4.2));v=[d['fixedRPM']['v'] for d in data]
ax[0].plot(v,[d['fixedRPM']['shaftPower'] for d in data],'-o',c=COL[2],label='Current pitch, fixed 230 rpm');ax[0].axhline(279.3,c=COL[0],ls='--',label='301 W pedal budget');ax[0].set(ylabel='Shaft power (W)');ax[0].legend(fontsize=7)
ax[1].plot(v,[d['fixedShaftPower']['thrust'] for d in data],'-o',c=COL[0]);ax[1].set(ylabel='Thrust at 279.3 W shaft (N)')
ax[2].plot(v,[d['fixedShaftPower']['rpm'] for d in data],'-o',c=COL[1]);ax[2].set(ylabel='Power-matched RPM')
for a in ax:a.set(xlabel='Airspeed (m/s)');a.grid(alpha=.5)
fig.suptitle('QPROP | Current 2.72 m Clark Y propeller | Static/stalled points less reliable',fontsize=12);save(fig,'04-propeller-map')

env=load('power-envelope.json');fig,ax=plt.subplots(1,2,figsize=(12,4.9))
for n,label,c in [(9,'Natural Ncrit=9',COL[0]),(3,'Natural Ncrit=3',COL[1]),('trip05','Forced transition at 5%',COL[2])]:
    d=[x for x in env if x['ncrit']==n and x['extraCdA']==.1];ax[0].plot([x['v'] for x in d],[x['pedalPower'] for x in d],'-o',label=label,c=c)
for extra,c in zip([.05,.1,.15,.2,.25],COL):
    d=[x for x in env if x['ncrit']==9 and x['extraCdA']==extra];ax[1].plot([x['v'] for x in d],[x['pedalPower'] for x in d],'-o',label=f'Additional CdA = {extra:.2f} m²',c=c)
for a in ax:a.axhline(301,c='#333333',ls='--',label='Research mean CP = 301 W');a.axhline(270.9,c='#777777',ls=':',label='90% CP study target');a.grid(alpha=.5);a.set(xlabel='Airspeed (m/s)',ylabel='Pedal power required (W)');a.legend(fontsize=7)
ax[0].set_title('Transition sensitivity | additional CdA = 0.10 m²');ax[1].set_title('Unknown body/tail/wheel/installation drag budget');save(fig,'05-power-envelope')

fig,ax=plt.subplots(figsize=(10,5));base=[x for x in env if x['ncrit']==9 and x['v']==8]
xx=np.array([x['extraCdA'] for x in base]);yy=np.array([x['pedalPower'] for x in base])
ax.plot(xx,yy,'o-',c=COL[0],label='Isolated propeller model');ax.plot(xx,(yy-7)/.95+7,'s--',c=COL[1],label='Illustrative 5% installation penalty');ax.plot(xx,(yy-7)/.9+7,'^--',c=COL[2],label='Illustrative 10% installation penalty');ax.axhline(301,c='#333',ls=':',label='CP = 301 W');ax.set(xlabel='Additional equivalent drag area (m²)',ylabel='Pedal power (W)',title='Small installation losses erase the apparent cruise margin | V = 8 m/s');ax.grid(alpha=.5);ax.legend(fontsize=9);save(fig,'06-installation-sensitivity')

beam=load('structure-screen.json');fig,ax=plt.subplots(1,2,figsize=(12,4.6))
for index,label,c in [(1,'2 g | baseline brace at 65%',COL[0]),(3,'1 g | baseline',COL[1]),(6,'2 g | brace at 70% (proposal)',COL[3]),(7,'Ground self-weight | lower wire slack',COL[2])]:
    d=beam[index];ax[0].plot(d['nodes'],d['deflection'],label=label,c=c)
    ax[1].plot(d['x'],np.array(d['stress'])/1e6,c=c)
ax[0].set(xlabel='Semi-span station (m)',ylabel='Vertical displacement (m)',title='Equivalent linear beam; NOT aeroelastic certification');ax[0].legend(fontsize=7)
ax[1].axhline(200,c=COL[2],ls='--',label='Assumed allowable, not coupon-tested');ax[1].set(xlabel='Semi-span station (m)',ylabel='Combined nominal stress (MPa)',title='Buckling, joints, damage and flutter not assessed');ax[1].legend(fontsize=8)
for a in ax:a.grid(alpha=.5)
save(fig,'07-structure-screen')

st=load('static-stability-screen.json');fig,ax=plt.subplots(figsize=(10,3.3));ax.axvspan(*st['cgBounds'],color=COL[1],alpha=.2,label='Existing unknown-mass CG envelope');ax.axvline(st['cg'],c=COL[0],lw=2,label='Nominal CG');ax.axvline(st['neutralPoint'],c=COL[2],ls='--',lw=2,label='Estimated neutral point');ax.set(xlim=(1.60,2.05),ylim=(0,1),xlabel='Aft coordinate from aircraft datum (m)',yticks=[],title='Longitudinal static screen | nominal positive margin does not close the CG envelope');ax.legend(fontsize=8,loc='upper left');save(fig,'08-cg-screen')

ss=load('prop-search.json');fig,ax=plt.subplots(1,2,figsize=(12,4.6));vv=np.linspace(0,1,41);radius=.09+1.27*vv
ax[0].plot(radius,52-32*vv,c=COL[0],label='Current geometric pitch');ax[0].plot(radius,np.interp(vv,[0,.25,.5,.75,1],ss['beta']),c=COL[1],label='Candidate after 780 evaluations');ax[0].set(xlabel='Blade radius (m)',ylabel='Pitch angle (deg)');ax[0].legend(fontsize=8);ax[0].grid(alpha=.5)
ax[1].bar(['Current shape\n167.9 rpm','Pitch candidate\n170.0 rpm'],[30.34,ss['cruise']['thrust']],color=COL[:2]);ax[1].set(ylabel='Thrust at V=8 m/s, shaft=279.3 W (N)',ylim=(0,36));ax[1].text(.5,33,'Search stopped at iteration budget; no global-optimum claim',ha='center',fontsize=8)
fig.suptitle('Pitch-only search | diameter and chord held fixed | isolated propeller',fontsize=13);save(fig,'09-pitch-search')

print('9 SVG and PNG figures created')
