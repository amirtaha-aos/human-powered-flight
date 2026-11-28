from model import *
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.ticker import MaxNLocator
import arabic_reshaper
from bidi.algorithm import get_display
gold='#A17D45'; ink='#262B2D'; blue='#527485'; red='#A54B42'; gray='#B9B7B0'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'axes.spines.top':False,'axes.spines.right':False,'axes.labelcolor':ink,'text.color':ink,'axes.edgecolor':'#999A97','axes.titleweight':'semibold','axes.titlesize':10,'grid.color':'#E1E0DA','grid.linewidth':.6,'figure.facecolor':'white','savefig.facecolor':'white','legend.frameon':False,'lines.linewidth':1.8,'mathtext.fontset':'stix','pdf.fonttype':42})
FP=FontProperties(fname='/Users/amirtaha/Library/Fonts/B-NAZANIN.TTF',size=12)
def fa(s):return get_display(arabic_reshaper.reshape(s))
def finish(fig,name):
    fig.savefig(A/(name+'.png'),dpi=270,bbox_inches='tight',pad_inches=.12)
    fig.savefig(A/(name+'.pdf'),bbox_inches='tight',pad_inches=.12);plt.close(fig)
def axes(n=2,height=3.1):
    fig,ax=plt.subplots(1,n,figsize=(7.3,height),layout='constrained')
    axs=np.array(ax).ravel()
    for aa in axs:aa.grid(alpha=.85);aa.set_axisbelow(True)
    return fig,axs
V=np.linspace(6.5,12,350)

fig,axs=axes()
cl=np.linspace(0,1.5,200); cd=cd0+k*cl**2
axs[0].plot(cd,cl,color=ink);axs[0].scatter(float(r['CD']),float(r['CL']),color=gold,s=35,zorder=4)
axs[0].set(xlabel='$C_D$',ylabel='$C_L$',title='A   Assumed aircraft drag polar')
axs[1].plot(V,perf(V)['D0'],label='Parasite / profile',color=blue)
axs[1].plot(V,perf(V)['Di'],label='Induced',color=gold)
axs[1].plot(V,perf(V)['D'],label='Total',color=ink)
axs[1].axvspan(6.5,vs,color=gray,alpha=.3);axs[1].set(xlabel='True airspeed [m/s]',ylabel='Drag [N]',title='B   Drag components',xlim=(6.5,12));axs[1].legend(fontsize=8)
finish(fig,'polar_drag')

fig,axs=axes()
axs[0].plot(V,perf(V)['P'],color=ink,label='Baseline')
axs[0].plot(V,perf(V,CD0=.018,eff=.744)['P'],color=red,label='Adverse assumptions')
for po,co in [(250,gray),(280,gold),(350,blue)]:axs[0].axhline(po,color=co,ls='--',lw=1,label=f'{po} W available')
axs[0].scatter(v,p,color=gold,zorder=5);axs[0].axvspan(6.5,vs,color=gray,alpha=.25);axs[0].axvline(1.2*vs,color=ink,ls=':',lw=1)
axs[0].set(xlabel='True airspeed [m/s]',ylabel='Pedal power [W]',title='A   Required and available power',ylim=(180,540),xlim=(6.5,12));axs[0].legend(fontsize=6.8,loc='upper left')
axs[1].plot(V,perf(V)['D0']*V/eta,color=blue,label='Parasite / profile')
axs[1].plot(V,perf(V)['Di']*V/eta,color=gold,label='Induced')
axs[1].plot(V,perf(V)['P'],color=ink,label='Total');axs[1].axvspan(6.5,vs,color=gray,alpha=.25)
axs[1].set(xlabel='True airspeed [m/s]',ylabel='Pedal power [W]',title='B   Pedal power decomposition',xlim=(6.5,12));axs[1].legend(fontsize=8)
finish(fig,'power')

fig,axs=axes()
axs[0].plot(V,perf(V)['CL'],color=ink,label='Required $C_L$')
for cm in [1.2,1.5,1.7]:axs[0].axhline(cm,color={1.2:red,1.5:gold,1.7:blue}[cm],ls='--',lw=1,label=f'Assumed $C_{{L,max}}$ = {cm}')
axs[0].scatter(v,float(r['CL']),color=gold,zorder=5);axs[0].set(xlabel='True airspeed [m/s]',ylabel='Lift coefficient',title='A   Lift and stall constraint',xlim=(6.5,12));axs[0].legend(fontsize=7.3)
massgrid=np.linspace(75,110,150)
for clm,col in [(1.2,red),(1.5,ink),(1.7,blue)]:axs[1].plot(massgrid,1.2*np.sqrt(2*massgrid*g/(rho*S*clm))*3.6,color=col,label=f'$C_{{L,max}}={clm}$')
axs[1].axhline(31,color=gold,ls='--');axs[1].scatter(m,1.2*vs*3.6,color=gold,zorder=5)
axs[1].set(xlabel='Flight mass [kg]',ylabel='$1.2 V_s$ [km/h]',title='B   Minimum screening speed');axs[1].legend(fontsize=8)
finish(fig,'lift_stall')

fig,axs=axes()
axs[0].plot(V,perf(V)['LD'],color=ink);axs[0].scatter(v,float(r['LD']),color=gold,zorder=5);axs[0].axvspan(6.5,vs,color=gray,alpha=.25)
axs[0].set(xlabel='True airspeed [m/s]',ylabel='$L/D$',title='A   Aerodynamic efficiency',xlim=(6.5,12))
yy=np.linspace(0,12,100);ch=1-yy/30
axs[1].plot(yy,rho*v*ch/mu/1e5,color=blue);axs[1].set(xlabel='Semi-span station [m]',ylabel='Reynolds number [$10^5$]',title='B   Local Reynolds number')
finish(fig,'eff_re')

fig,axs=axes()
for pp,col in [(250,gray),(280,gold),(350,blue)]:
    axs[0].plot(V,(eta*pp-perf(V)['D']*V)/W,color=col,label=f'{pp} W')
axs[0].axhline(0,color=ink,lw=.8);axs[0].axvspan(6.5,vs,color=gray,alpha=.25)
axs[0].set(xlabel='True airspeed [m/s]',ylabel='Ideal excess-power climb [m/s]',title='A   Climb screening',ylim=(-.25,.15),xlim=(6.5,11));axs[0].legend()
bank=np.linspace(0,40,200);n=1/np.cos(np.deg2rad(bank))
axs[1].plot(bank,perf(v,n=n)['P'],color=ink,label='Required power at 31 km/h');axs[1].axhline(280,color=gold,ls='--',label='280 W')
axs[1].set(xlabel='Bank angle [deg]',ylabel='Pedal power [W]',title='B   Coordinated level turn');axs[1].legend(fontsize=7.2)
finish(fig,'climb_turn')

fig,axs=axes()
M,R=np.meshgrid(np.linspace(80,110,80),np.linspace(.95,1.25,80)); req=perf(v,mass=M,density=R)['P']
cf=axs[0].contourf(M,R,req,levels=np.arange(210,341,10),cmap='cividis');fig.colorbar(cf,ax=axs[0],label='Pedal power [W]',shrink=.83)
axs[0].contour(M,R,req,levels=[280],colors=['white'],linewidths=1.3)
axs[0].contour(M,R,v/np.sqrt(2*M*g/(R*S*1.5)),levels=[1.2],colors=[red],linewidths=1.5)
axs[0].scatter(m,rho,color='white',edgecolor=ink,s=30);axs[0].set(xlabel='Flight mass [kg]',ylabel='Density [kg/m³]',title='A   Fixed speed 31 km/h')
CD,ET=np.meshgrid(np.linspace(.011,.02,80),np.linspace(.70,.90,80));req2=perf(v,CD0=CD,eff=ET)['P']
cs=axs[1].contour(CD,ET,req2,levels=[220,250,280,310,340],colors=ink);axs[1].clabel(cs,fmt='%d W',fontsize=8);axs[1].scatter(cd0,eta,color=gold,s=35)
axs[1].set(xlabel='$C_{D0}$',ylabel='Combined efficiency',title='B   Drag and efficiency budget')
finish(fig,'sensitivity')

fig,axs=axes()
BB,SS=np.meshgrid(np.linspace(20,30,100),np.linspace(16,24,100)); pp=perf(v,span=BB,area=SS)['P']
cs=axs[0].contour(BB,SS,pp,levels=[220,240,260,280,300],colors=ink);axs[0].clabel(cs,fmt='%d W',fontsize=8)
axs[0].axhline(2*W*1.2**2/(rho*v*v*clmax),color=red,ls='--');axs[0].scatter(b,S,color=gold,s=40)
axs[0].set(xlabel='Wing span [m]',ylabel='Wing area [m²]',title='A   Geometry trade at fixed mass')
bb=np.linspace(20,30,100);axs[1].plot(bb,W*bb/(3*np.pi)/1000,color=blue)
axs[1].scatter(b,Mroot/1000,color=gold);axs[1].set(xlabel='Wing span [m]',ylabel='Unbraced root moment [kN m]',title='B   Structural cost of span')
finish(fig,'trade')

fig,axs=axes()
seats=np.linspace(.94,1.14,150)
for pilot,col in [(55,blue),(60,ink),(65,gold)]:
    cgg=(moment+pilot*seats+2*1.1)/(32+pilot);axs[0].plot(seats,(cgg-xlem)/mac*100,color=col,label=f'Pilot {pilot} kg')
axs[0].axhspan(20,30,color=gray,alpha=.3);axs[0].scatter(1.04,hcg*100,color=gold,zorder=5)
axs[0].set(xlabel='Pilot mass-centre x [m]',ylabel='Aircraft CG [% MAC]',title='A   CG sensitivity');axs[0].legend(fontsize=8)
cms=np.linspace(-.15,-.05,100)
for xx,col in [(xlem+.2*mac,blue),(cg,ink),(xlem+.3*mac,gold)]:axs[1].plot(cms,[trim(cc,xx)[0] for cc in cms],color=col,label=f'CG {(xx-xlem)/mac*100:.0f}% MAC')
axs[1].set(xlabel='Assumed wing $C_{m,ac}$',ylabel='Horizontal-tail lift [N]',title='B   Static trim sensitivity');axs[1].legend(fontsize=8)
finish(fig,'cg_trim')

fig,axs=axes()
axs[0].plot(y,ell,color=ink);axs[0].set(xlabel='Semi-span station [m]',ylabel='Distributed lift [N/m]',title='A   Assumed elliptic load at 1g')
axs[1].plot(y,moment_y/1000,color=blue,label='Cantilever reference')
axs[1].plot(y,Mwire/1000,color=gold,label='Root pin + ideal wire at 6 m')
axs[1].axvline(6,color=gray,ls='--',lw=.8);axs[1].set(xlabel='Semi-span station [m]',ylabel='Bending moment [kN m]',title='B   Influence of support model');axs[1].legend(fontsize=7.2)
finish(fig,'loads')

fig,axs=axes()
for loss,col in [(.65,red),(.8,ink),(.9,blue)]:
    ss,tt,vv,sacc,F=takeoff(loss=loss)
    if np.isfinite(ss):axs[0].plot(sacc,vv*3.6,color=col,label=f'$f={loss:.2f}$: {ss:.0f} m')
axs[0].axhline(1.2*vs*3.6,color=gold,ls='--',lw=1);axs[0].set(xlabel='Calculated ground run [m]',ylabel='Ground speed [km/h]',title='A   Still-air takeoff sensitivity');axs[0].legend(fontsize=8)
speeds=np.linspace(0,10,100)
for loss,col in [(.65,red),(.8,ink),(.9,blue)]:axs[1].plot(speeds,[disk_induced(vv,350*.95,loss) for vv in speeds],color=col,label=f'$f={loss:.2f}$')
axs[1].set(xlabel='True airspeed [m/s]',ylabel='Modelled thrust [N]',title='B   Actuator-disk model at 350 W');axs[1].legend(fontsize=8)
finish(fig,'takeoff')

fig,axs=axes()
Rprop=1.36; rpm=np.linspace(150,300,150)
axs[0].plot(rpm,v/(rpm/60*2.72),color=ink);axs[0].scatter(230,v/(230/60*2.72),color=gold)
axs[0].set(xlabel='Propeller speed [rpm]',ylabel='Advance ratio $J$',title='A   Design advance ratio')
axs[1].plot(rpm,p*etam/(2*np.pi*rpm/60),color=blue);axs[1].scatter(230,p*etam/(2*np.pi*230/60),color=gold)
axs[1].set(xlabel='Propeller speed [rpm]',ylabel='Shaft torque [N m]',title='B   Shaft torque at cruise')
finish(fig,'prop')

fig,axs=axes()
axs[0].plot(foil[:,0],foil[:,1],color=ink,lw=1.5);axs[0].plot([0,1],[0,0],ls='--',color=gray,lw=.8)
up,low=surf(.3); axs[0].add_patch(plt.Circle((.3,(up+low)/2),.06,fill=False,color=gold,lw=1.2))
axs[0].set(xlabel='$x/c$',ylabel='$z/c$',title='A   FX 76-MP-140 and root spar envelope',aspect='equal',xlim=(-.02,1.02));axs[0].grid(False)
xs=np.linspace(0,1,300);up,lo=surf(xs)
axs[1].plot(xs,up-lo,color=blue,label='Thickness');axs[1].plot(xs,(up+lo)/2,color=gold,label='Mean camber')
axs[1].set(xlabel='$x/c$',ylabel='Fraction of chord',title='B   Geometry from UIUC coordinates');axs[1].legend(fontsize=8)
finish(fig,'airfoil')

fig,axs=axes()
axs[0].plot(yy,1-yy/30,color=ink);axs[0].set(xlabel='Semi-span station [m]',ylabel='Local chord [m]',title='A   Wing chord distribution')
axs[1].plot(yy,3-yy/6,color=gold);axs[1].set(xlabel='Semi-span station [m]',ylabel='Incidence relative to datum [deg]',title='B   Geometric twist')
finish(fig,'geometry')

fig,axs=axes()
mins=np.linspace(0,30,100)
for po,col in [(252,ink),(280,gold),(350,blue)]:axs[0].plot(mins,po*mins/60,color=col,label=f'{po} W')
axs[0].set(xlabel='Duration [min]',ylabel='Mechanical energy [Wh]',title='A   Pilot energy requirement');axs[0].legend(fontsize=8)
vals=[12,2.8,2.2,2.8,1.3,2.6,3.8,2.5];names=['Wing','Boom / mast','Cockpit','Empennage','Propeller','Drive','Other','Reserve']
axs[1].barh(names[::-1],vals[::-1],color=[gold]+[blue]*7,height=.65);axs[1].set(xlabel='Target mass [kg]',title='B   Empty-mass allocation');axs[1].grid(axis='y',visible=False)
finish(fig,'mass_energy')

# Light technical cover figure, generated from the same parametric geometry.
fig=plt.figure(figsize=(8,3.3));ax=fig.add_subplot(111,projection='3d');ax.set_proj_type('ortho')
for ys in np.arange(-12,12.01,.5):
    ps=np.array([wingpoint(ys,x,z) for x,z in foil]);ax.plot(ps[:,0],ps[:,1],ps[:,2],color=blue,alpha=.5,lw=.35)
for frac in [0,.3,1]:
    ps=np.array([wingpoint(ys,frac,0) for ys in np.linspace(-12,12,100)]);ax.plot(*ps.T,color=ink,lw=1)
ax.plot([1.7,7.65],[0,0],[1.8,1.85],color=ink,lw=1.5)
for sign in [-1,1]:ax.plot([1.7,1.65],[0,sign*6],[.55,2.06],color=gold,lw=.8)
ax.plot([6.3625,6.425,6.925,7.1125,6.3625],[-0,-1.6,-1.6,0,0],[1.8]*5,color=ink)
ax.plot([6.3625,6.425,6.925,7.1125],[0,1.6,1.6,0],[1.8]*4,color=ink)
ax.plot([6.2,6.55,7.01,7.2,6.2],[0]*5,[1.8,3.1,3.1,1.8,1.8],color=ink)
theta=np.linspace(0,2*np.pi,100);ax.plot(np.repeat(7.65,100),1.36*np.cos(theta),1.85+1.36*np.sin(theta),color=gold,lw=1)
ax.plot([0,.45,1.35,2.3,2.6,1.9,.4,0],[0]*8,[.55,1.15,1.6,1.3,.6,.35,.35,.55],color=ink)
ax.set_box_aspect((8,24,3.5));ax.view_init(elev=22,azim=-47);ax.set_axis_off();fig.subplots_adjust(0,0,1,1)
finish(fig,'cover')
print('Generated 15 technical figure panels and cover.')
