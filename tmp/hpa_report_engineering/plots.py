from pathlib import Path
import sys, os, json, math, csv
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/'vendor'))
os.environ['MPLCONFIGDIR']=str(HERE/'.mpl')
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Circle, Ellipse, Rectangle
sys.path.insert(0,str(HERE.parents[1]/'hpa3d'))
from wing_planform import chord, AREA, MAC
from model import POD_STATIONS
R=json.loads((HERE/'engineering-results.json').read_text()); G=R['geometry']; L=R['layouts']
TEAL='#347c80';GOLD='#b9975b';DARK='#252b2d';WARM='#f3f1ec';RED='#a6574c';GRAY='#879294'
COL={'tractor':GOLD,'pusher':TEAL};NAME={'tractor':'Tractor / front propeller','pusher':'Pusher / rear propeller'}
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'text.color':DARK,'axes.labelcolor':DARK,'axes.edgecolor':'#b8baba','xtick.color':DARK,'ytick.color':DARK,'axes.spines.top':False,'axes.spines.right':False,'axes.titleweight':'bold','axes.titlesize':12,'figure.facecolor':'white','axes.facecolor':'white','savefig.facecolor':'white','grid.color':'#deded8','grid.linewidth':.6,'axes.axisbelow':True,'lines.linewidth':2.1,'legend.frameon':False})
(HERE/'figures').mkdir(exist_ok=True)
CAP=[]
def save(fig,key,en,fa,note=''):
 fig.text(.04,.014,note,fontsize=8,color='#657174',ha='left')
 fig.savefig(HERE/'figures'/f'{key}.png',dpi=300,bbox_inches='tight',pad_inches=.12)
 fig.savefig(HERE/'figures'/f'{key}.pdf',bbox_inches='tight',pad_inches=.12)
 plt.close(fig);CAP.append({'id':key,'en':en,'fa':fa,'note':note,'path':str(HERE/'figures'/f'{key}.png')})
def grid(ax):ax.grid(True,alpha=.8)
def pair(title):
 fig,axs=plt.subplots(1,2,figsize=(10.6,4.5),layout='constrained');fig.suptitle(title,x=.02,ha='left',fontsize=15,fontweight='bold');fig.get_layout_engine().set(rect=(0,.06,1,.97));return fig,axs
# Power and drag.
fig,ax=pair('01  |  Trimmed power and drag')
for k,v in L.items():
 b=v['baseline'];cu=v['curve'];vv=np.array([r['v'] for r in cu]);pp=np.array([r['power'] for r in cu]);valid=np.array([r['valid'] for r in cu]);
 ax[0].plot(vv,np.where(valid,pp,np.nan),color=COL[k],label=NAME[k]);ax[0].plot(vv,np.where(~valid,pp,np.nan),':',color=COL[k],alpha=.4)
 p=b['op']['best'];ax[0].scatter(p['v'],p['power'],s=45,color=COL[k],zorder=5);ax[0].annotate(f"{p['power']:.1f} W",(p['v'],p['power']),xytext=(6,9),textcoords='offset points',fontsize=9,color=COL[k]);ax[0].axvline(p['v'],color=COL[k],alpha=.24,ls='--',lw=1)
ax[0].axhline(301,color=DARK,ls='--',lw=1.3,label='Research CP: 301 W');ax[0].axhline(270.9,color=GRAY,ls=':',label='Study target: 0.9 CP');ax[0].set(xlabel='True airspeed (m/s)',ylabel='Pedal power (W)',xlim=(6.8,13),ylim=(240,650));ax[0].legend(fontsize=8,loc='upper left');grid(ax[0])
parts=[('profileDrag','Base profile / parasite',GRAY),('inducedWing','Wing induced',TEAL),('inducedTail','Tail induced',GOLD),('wireDrag','Lift wires',RED)]
bot=np.zeros(2)
for key,name,col in parts:
 vals=np.array([L[k]['baseline']['op']['best'][key] for k in ['tractor','pusher']]);ax[1].bar([0,1],vals,bottom=bot,color=col,width=.55,label=name)
 for i,n in enumerate(vals):
  if n>.7:ax[1].text(i,bot[i]+n/2,f'{n:.2f}',ha='center',va='center',color='white',fontsize=9)
 bot+=vals
ax[1].set(xticks=[0,1],xticklabels=['Tractor','Pusher'],ylabel='Drag at each study speed (N)',ylim=(0,44));ax[1].legend(fontsize=8,loc='upper right');grid(ax[1])
save(fig,'01_power_drag','Steady trimmed power and drag by component at each layout’s V≥1.2Vs operating point. Dotted segments exceed assumed CL limits.','توان تریم‌شده و سهم مؤلفه‌های پسا در نقطهٔ کاری هر آرایش با شرط V≥1.2Vs؛ خطوط نقطه‌چین خارج از حد فرضی ضریب برآ هستند.','L2 geometry; trained research mean; unmeasured CD0 / efficiencies; wire drag explicit; no installation correction.')
# Ground and energy.
fig,ax=pair('02  |  Ground acceleration and finite pilot reserve')
for k,v in L.items():
 b=v['baseline'];s=b['run']['samples'];ax[0].plot([a['x'] for a in s],[a['v'] for a in s],color=COL[k],label=NAME[k]);ax[0].axhline(b['op']['best']['v'],color=COL[k],lw=1,ls='--');ax[0].scatter(b['run']['distance'],b['run']['speed'],color=COL[k],s=30)
 ax[1].plot([a['t'] for a in s],[a['reserve']/1000 for a in s],color=COL[k],label=f"{k.title()}: end of ground segment")
ax[0].axvline(1190,color=RED,ls=':',lw=1.2);ax[0].set(xlabel='Ground distance (m)',ylabel='Groundspeed (m/s)',xlim=(0,1230),ylim=(0,10.3));ax[0].legend(fontsize=8,loc='lower right');grid(ax[0]);ax[0].text(30,9.85,'Dashed: 1.2 × trimmed stall speed',fontsize=8)
t=np.linspace(0,300,301);ax[1].plot(t,np.maximum(0,12.7-(350-301)*t/1000),ls=':',lw=1.4,color=DARK,label='350 W continuation (301 W CP)');ax[1].plot(t,np.maximum(0,9.6-(350-242)*t/1000),ls='--',lw=1.4,color=GRAY,label='Untrained research mean');ax[1].set(xlabel='Time (s)',ylabel="Remaining W′ (kJ)",ylim=(0,13.4));ax[1].legend(fontsize=8);grid(ax[1])
save(fig,'02_ground_pilot','Ground-speed threshold and W′ depletion at 350 W request; threshold arrival is not a simulated liftoff.','شتاب زمینی و کاهش ذخیرهٔ W′ در درخواست ۳۵۰ وات؛ رسیدن به سرعت هدف به معنی حل دوران دماغه و اثبات برخاست نیست.','No wind; level dry runway assumption; no pilot measurement; M control-mass locations; reaching a speed threshold does not establish elevator authority or lift-off.')
# CG and trim.
fig,ax=pair('03  |  Mass closure, centre of gravity and trim')
for k,v in L.items():
 c=v['cg'];ax[0].plot([x['unknownX'] for x in c],[x['cg'] for x in c],color=COL[k],label=NAME[k]);ax[1].plot([x['cg'] for x in c],[x['power'] for x in c],color=COL[k],label=NAME[k]);b=v['baseline'];ax[0].scatter(1.6,b['c']['cg'],color=COL[k],s=40);ax[1].scatter(b['c']['cg'],b['op']['best']['power'],color=COL[k],s=40)
ax[0].set(xlabel='Assumed location of 4.683 kg unlocated mass, x (m)',ylabel='Aircraft centre of gravity, x (m)');ax[0].legend(fontsize=8);grid(ax[0]);ax[1].set(xlabel='Aircraft centre of gravity, x (m)',ylabel='Required pedal power (W)');ax[1].axhline(301,color=DARK,ls='--',lw=1,label='CP');grid(ax[1])
npnt=L['pusher']['baseline']['neutral'];ax[1].axvline(npnt,color=RED,ls=':',lw=1.5);ax[1].text(npnt+.01,410,'Rigid-model neutral point\n(not an approved CG limit)',fontsize=8,color=RED,rotation=90,va='top');ax[1].set_ylim(320,425)
save(fig,'03_cg_trim','Sensitivity to locating reserve and equipment mass; moving CG aft can reduce trim drag but may remove static margin.','حساسیت به محل جرم ذخیره و تجهیزات؛ انتقال CG به عقب می‌تواند پسای تریم را کم کند اما حاشیهٔ پایداری را از بین ببرد.','x increases aft from the fuselage nose. All other mass centroids held fixed; uncertainty in those centroids is not included.')
# Structural plots.
fig,ax=pair('04  |  Wing bending screen at 2 g')
for k,v in L.items():
 nd=v['beam']['nodes'];ys=[n['y'] for n in nd];ax[0].plot(ys,[n['moment']/1000 for n in nd],color=COL[k],label=NAME[k]);ax[1].plot(ys,[n['deflection'] for n in nd],color=COL[k],label=NAME[k])
for a in ax:a.axvline(6,color=GRAY,lw=1,ls=':');a.set_xlabel('Semispan station y (m)');grid(a)
ax[0].set_ylabel('Bending moment (kN·m)');ax[0].legend(fontsize=8);ax[1].set_ylabel('Vertical displacement (m)');ax[1].axhspan(-.6,.6,color=TEAL,alpha=.08);ax[1].axhline(.6,color=GRAY,ls='--',lw=1);ax[1].axhline(-.6,color=GRAY,ls='--',lw=1);ax[1].text(.2,.62,'±5% semispan target',fontsize=8)
save(fig,'04_wing_bending','Equivalent tapered-tube beam with elastic tension cables. Both baseline layouts exceed the assumed stress and displacement screens.','تیر معادل لوله‌ای با مهار کششی ارتجاعی؛ هر دو آرایش از حدود فرضی تنش و تغییرشکل عبور می‌کنند.','E=70 GPa assumed; cable E=100 GPa; 0.6 mm wall; 2.5 mm cable. Large deflection invalidates a final small-deflection strength claim.')
fig,ax=pair('05  |  Structural demand and the mass penalty')
for k,v in L.items():
 n=v['beam']['nodes'];ax[0].plot([a['y'] for a in n],[abs(a['stress'])/1e6 for a in n],color=COL[k],label=NAME[k])
ax[0].axhline(200,color=RED,ls='--',lw=1.5,label='Assumed screen only: 200 MPa');ax[0].set(xlabel='Semispan station y (m)',ylabel='Absolute bending stress (MPa)');ax[0].legend(fontsize=8);grid(ax[0])
for k,v in L.items():
 names=['24 m baseline','30 m trial','Thicker spar + cable'];r=[v['study'][q] for q in ['baseline','candidate','structural']];xx=[a['c']['mass'] for a in r];yy=[a['op']['best']['power'] for a in r];ax[1].plot(xx,yy,'o-',color=COL[k],label=NAME[k]);
 for i,(x,y,nm) in enumerate(zip(xx,yy,names)):ax[1].annotate(nm,(x,y),xytext=(3,8 if k=='tractor' else -15),textcoords='offset points',fontsize=8)
ax[1].axhline(301,color=DARK,ls='--',lw=1);ax[1].set(xlabel='Total flight mass (kg)',ylabel='Required pedal power (W)',xlim=(105,134),ylim=(280,520));grid(ax[1])
save(fig,'05_stress_mass','Strength/stiffness demand and the mass–power penalty of increasing the trial spar wall.','نیاز مقاومتی و سختی و افزایش جرم و توان در اثر ضخیم‌کردن تیر گزینهٔ آزمایشی.','Passing a beam screen does not close compression buckling, torsion, panel joints, negative loads or flutter.')
# Mass.
fig,ax=plt.subplots(figsize=(10.6,5.2),layout='constrained');fig.suptitle('06  |  Current component mass budget',x=.02,ha='left',fontsize=15,fontweight='bold');fig.get_layout_engine().set(rect=(0,.06,1,.97))
models={k:json.loads((HERE.parents[1]/'output/hpa_free_site/dist/models'/f'{k}.json').read_text()) for k in L}
def massgroup(p):
 i=p['id']
 if i=='pilot':return 'Pilot (reference)'
 if i.startswith(('wing-','aileron-')):return 'Main wing'
 if i in ['tail-h','elevator','tail-v','rudder']:return 'Empennage'
 if i=='propeller':return 'Propeller'
 if p['category']=='drive':return 'Transmission, incl. wheel branch'
 if i in ['gear','wheel-front','wheel-rear','wheel-rear-right','nose-fork']:return 'Landing gear'
 if i in ['cockpit-controls','rudder-linkage','elevator-linkage','instruments','pitot-wing','nose-steering-link']:return 'Controls + instruments'
 if i.startswith('wire-'):return 'Wing wire allowance'
 return 'Body, seat + supports'
groups=['Main wing','Body, seat + supports','Empennage','Transmission, incl. wheel branch','Propeller','Landing gear','Controls + instruments','Wing wire allowance','Unallocated reserve','Unlocated equipment']
agg={}
for k,m in models.items():
 a={g:0 for g in groups}
 for p in m['parts']:
  if p['id']!='pilot':a[massgroup(p)]+=p['mass']
 a['Unallocated reserve']=m['mass_properties']['reserve_unallocated'];a['Unlocated equipment']=2;agg[k]=a
 pos=np.arange(len(groups))+( -.18 if k=='tractor' else .18);ax.barh(pos,[a[g] for g in groups],height=.32,color=COL[k],label=NAME[k])
 for y,g in zip(pos,groups):ax.text(a[g]+.07,y,f'{a[g]:.2f}',va='center',fontsize=8,color=COL[k])
ax.set(yticks=np.arange(len(groups)),yticklabels=groups,xlabel='Mass excluding pilot (kg)',xlim=(0,14));ax.invert_yaxis();ax.legend(fontsize=9);ax.grid(axis='x');save(fig,'06_mass_budget','Grouped current L2 mass ledger; common pilot omitted to reveal equipment differences.','بودجهٔ جرم ویرایش L2 بر حسب زیرسامانه؛ جرم مشترک خلبان برای روشن‌شدن تفاوت تجهیزات در نمودار نیامده است.','60 kg reference totals: tractor 94.824 kg; pusher 94.972 kg. Sizing adds trained-pilot mass and replaces the wire allowance.')
# Propeller and shaft.
fig,ax=pair('07  |  Propeller geometry and shaft flexibility')
p=L['pusher']['propRadial'];ax[0].plot([a['rRatio'] for a in p],[a['chord']*1000 for a in p],color=TEAL,label='Chord');a2=ax[0].twinx();a2.plot([a['rRatio'] for a in p],[a['twist'] for a in p],color=GOLD,label='Geometric blade angle');ax[0].set(xlabel='Radial position r/R',ylabel='Chord (mm)');a2.set_ylabel('Geometric blade angle (deg)',color=GOLD);grid(ax[0]);ax[0].text(.12,65,'Clark Y reference sections\nNot a BEM-optimized blade',fontsize=9)
for k,v in L.items():
 ex=v['extra']['shaft'];x=np.linspace(0,ex['length'],60);ax[1].plot(x,x*ex['twistDegPerM'],color=COL[k],label=NAME[k]);ax[1].scatter(ex['length'],ex['totalTwistDeg'],color=COL[k]);ax[1].annotate(f"{ex['totalTwistDeg']:.1f}°",(ex['length'],ex['totalTwistDeg']),xytext=(0,7),textcoords='offset points',color=COL[k],fontsize=9)
ax[1].set(xlabel='Torque tube length (m)',ylabel='Elastic twist (deg)',ylim=(0,38));ax[1].legend(fontsize=8,loc='upper left');grid(ax[1]);save(fig,'07_prop_shaft','Shared preliminary propeller geometry and uniform-tube torsional screening at 350 W pedal input.','هندسهٔ اولیهٔ مشترک ملخ و غربال پیچش لولهٔ انتقال در ورودی رکاب ۳۵۰ وات.','Shaft OD/ID=30/27 mm; G=5 GPa assumed; bearings do not remove accumulated torque-tube twist. End joints not modeled.')
# Sensitivity.
fig,ax=plt.subplots(figsize=(10.6,4.9),layout='constrained');fig.suptitle('08  |  Sensitivity of the selected pusher concept',x=.02,ha='left',fontsize=15,fontweight='bold');fig.get_layout_engine().set(rect=(0,.06,1,.97))
ss=L['pusher']['sensitivity'];labels=['Baseline','Lower density: 1.06 kg/m³','Efficiency: prop .75 / mech .90','Base CD0 +20%','Zero Cm counterfactual','Unlocated mass at x=0','Unlocated mass at x=7.75','Untrained research pilot'];powers=[s['power'] for s in ss];bars=ax.barh(np.arange(len(ss)),powers,color=[TEAL]+[GRAY]*3+[GOLD]*3+[GRAY],height=.58);ax.axvline(301,color=DARK,ls='--',lw=1.5,label='Research CP: 301 W');ax.axvline(270.9,color=TEAL,ls=':',lw=1.5,label='Study target: 270.9 W')
for i,p in enumerate(powers):ax.text(p+3,i,f'{p:.1f} W',va='center',fontsize=9)
ax.set(yticks=np.arange(len(ss)),yticklabels=labels,xlabel='Required pedal power at scenario operating point (W)',xlim=(0,475));ax.invert_yaxis();ax.legend(fontsize=8,loc='lower left');ax.grid(axis='x');save(fig,'08_sensitivity','One-at-a-time sensitivities. The zero-Cm case is a counterfactual, and the aft-mass case can be statically unstable.','حساسیت تک‌پارامتری؛ حالت Cm صفر فقط یک فرض مقایسه‌ای است و جانمایی جرم در انتهای عقب می‌تواند ناپایداری ایستا ایجاد کند.','Do not combine these changes as achieved improvements. Required section polars, pilot measurements and drivetrain tests remain open.')
# 3D method results.
fig,ax=pair('09  |  Three-dimensional lifting-line comparison')
for k,v in L.items():
 st=[s for s in v['flow']['strips'] if s['kind']=='wing'];ax[0].plot([s['y'] for s in st],[s['lift']/s['dy'] for s in st],color=COL[k],label=NAME[k]);cv=v['convergence'];ax[1].plot([s['n'] for s in cv],[s['inducedDrag'] for s in cv],'o-',color=COL[k],label=NAME[k])
ax[0].set(xlabel='Spanwise location y (m)',ylabel='Wing lift per span (N/m)');ax[0].legend(fontsize=8);grid(ax[0]);ax[1].set(xlabel='Number of wing strips',ylabel='Predicted induced drag (N)',xticks=[24,48,96]);ax[1].text(.40,.48,'96 strips: local |Cl| exceeds 1.2\nnear the vanishing-chord tip.',transform=ax[1].transAxes,fontsize=9,color=RED);grid(ax[1]);save(fig,'09_lifting_line','Common 9.5 m/s, 350 W comparison using the app’s linear lifting-line and prescribed actuator-flow model; mesh sensitivity is disclosed.','مقایسه در سرعت مشترک ۹٫۵ متر بر ثانیه و توان ۳۵۰ وات با مدل خط برآ و جریان تجویزی دیسک محرک؛ حساسیت شبکه نیز نمایش داده شده است.','Not viscous CFD. 48-strip loading shown; 96-strip tip Cl fails the linear-screen threshold. No separation, stall or turbulent wake prediction.')
# Requirements vs achieved.
fig,ax=pair('10  |  Climb demand and pilot energy deficit')
for k,v in L.items():
 cc=v['climbCases'];ax[0].plot([c['ROC'] for c in cc],[c['power'] for c in cc],'o-',color=COL[k],label=NAME[k]);b=v['baseline'];need=[0,max(0,b['climb']['power']-301)*b['climbSeconds']/1000,max(0,b['op']['best']['power']-301)*600/1000];ground=(12700-b['run']['reserve'])/1000
 vals=[ground,need[1],need[2]];xx=np.arange(3)+(-.18 if k=='tractor' else .18);ax[1].bar(xx,vals,width=.32,color=COL[k],label=NAME[k]);
 for x,y in zip(xx,vals):ax[1].text(x,y+.5,f'{y:.1f}',ha='center',fontsize=9)
ax[0].axhline(301,color=DARK,ls='--',lw=1.2);ax[0].set(xlabel='Assumed climb rate (m/s)',ylabel='Required pedal power (W)');ax[0].legend(fontsize=8);grid(ax[0]);ax[1].axhline(12.7,color=RED,ls=':',label="Initial W′: 12.7 kJ");ax[1].set(xticks=[0,1,2],xticklabels=['Ground segment','5 m climb\nat 0.1 m/s','600 s diagnostic\n(not mission target)'],ylabel="Above-CP energy demand (kJ)",ylim=(0,61));ax[1].legend(fontsize=8);grid(ax[1]);save(fig,'10_climb_energy','Climb power and a 600 s energy diagnostic, not an endurance target; the post-ground phases are hypothetical needs, not achieved flight.','توان صعود و بررسی تشخیصی انرژی در ۶۰۰ ثانیه، نه هدف مداومت؛ مراحل پس از حرکت زمینی فقط نیاز فرضی‌اند و پرواز محقق‌شده را نشان نمی‌دهند.','CP/W′ model has no recovery. Segment demands must be summed; the diagnostic scenario exceeds available reserve in both layouts.')
# Two geometry plates.
def dimension(ax,a,b,txt,offset=(0,0),fs=8):
 a=np.array(a)+offset;b=np.array(b)+offset;ax.annotate('',a,b,arrowprops=dict(arrowstyle='<->',lw=.8,color=DARK));m=(a+b)/2;ax.text(*m,txt,ha='center',va='bottom',fontsize=fs,bbox=dict(facecolor='white',edgecolor='none',pad=1))
ys=np.linspace(-12,12,1001);ch=np.array([chord(y) for y in ys]);theta=np.deg2rad(3-np.abs(ys)/6);le=1.6-.25*ch*np.cos(theta);te=1.6+.75*ch*np.cos(theta)
for k,m in models.items():
 fig=plt.figure(figsize=(10.6,7.2));fig.suptitle(f"11{'A' if k=='tractor' else 'B'}  |  {NAME[k]} — L2 concept geometry",x=.04,ha='left',fontsize=15,fontweight='bold');top=fig.add_axes([.07,.47,.58,.41]);side=fig.add_axes([.70,.47,.28,.41]);front=fig.add_axes([.07,.11,.9,.27])
 # top: span horizontal; report x vertically aft
 top.fill(np.r_[ys,ys[::-1]],np.r_[le,te[::-1]],color=TEAL,alpha=.16);top.plot(ys,le,color=TEAL,lw=1.5);top.plot(ys,te,color=TEAL,lw=1.5);top.plot([-12,12],[1.6,1.6],color=GRAY,lw=.7,ls='--')
 for y in np.arange(-11.5,11.51,.5):c=chord(y);top.plot([y,y],[1.6-.25*c,1.6+.75*c],color=TEAL,lw=.35,alpha=.5)
 py=np.array([s[0] for s in POD_STATIONS]);pr=np.array([s[2] for s in POD_STATIONS]);top.fill(np.r_[pr,-pr[::-1]],np.r_[py,py[::-1]],color=WARM,edgecolor=DARK,lw=1)
 top.plot([0,0],[1.9,7.65],color=DARK,lw=2);ty=np.linspace(-1.6,1.6,40);tc=.75-.25*np.abs(ty)/1.6;top.fill(np.r_[ty,ty[::-1]],np.r_[6.55-.25*tc,(6.55+.75*tc)[::-1]],color=TEAL,alpha=.35,edgecolor=TEAL)
 prop=m['prop_x'];top.plot([-1.36,1.36],[prop,prop],color=GOLD,lw=2);top.plot([0,0],[prop,1.9],color=GOLD,lw=1.5,ls='--');top.add_patch(Rectangle((-.07,.92),.14,.36,facecolor=DARK));
 for y in [-.65,.65]:top.add_patch(Rectangle((y-.06,2.06),.12,.28,facecolor=DARK))
 dimension(top,(-12,-.95),(12,-.95),'24.000 m');dimension(top,(-1.6,7.7),(1.6,7.7),'3.200 m',fs=7);top.set(xlim=(-13,13),ylim=(8.2,-1.6),aspect='equal',title='TOP VIEW');top.axis('off')
 # side envelope
 for sign in [-1,1]:side.plot([s[0] for s in POD_STATIONS],[s[1]+sign*s[3] for s in POD_STATIONS],color=DARK,lw=1.2)
 side.plot([1.9,7.65],[1.85,1.85],color=DARK,lw=2);side.plot([prop,1.9],[1.85,1.85],color=GOLD,ls='--',lw=1.8);side.plot([prop,prop],[.49,3.21],color=GOLD,lw=2)
 side.fill([1.35,2.35,2.35,1.35],[2.035,1.982,2.035,2.10],facecolor=TEAL,alpha=.6);side.plot([6.55,7.3],[1.8,1.8],color=TEAL,lw=2);side.fill([6.3,7.3,7.07,6.61],[1.8,1.8,3.1,3.1],color=TEAL,alpha=.35)
 for x,z,r in [(1.1,.18,.18),(2.2,.14,.14)]:side.add_patch(Circle((x,z),r,facecolor='white',edgecolor=DARK,lw=1.3))
 side.plot([1.1,1.95,2.2],[.4,.5,.14],color=GRAY,lw=1);side.axhline(0,color=GRAY,lw=.7);dimension(side,(min(0,prop),-.5),(7.75,-.5),f"{7.75-min(0,prop):.3f} m",fs=7);side.set(xlim=(-.8,8.3),ylim=(-.9,4),aspect='equal',title='SIDE VIEW');side.axis('off')
 # front and wire support
 front.plot(ys,np.full_like(ys,2),color=TEAL,lw=1.7);front.plot(ys,2+ch*.065,color=TEAL,lw=.6);front.plot(ys,2-ch*.065,color=TEAL,lw=.6)
 front.add_patch(Ellipse((0,.88),.70,1.1,facecolor=WARM,edgecolor=DARK,lw=1));front.add_patch(Circle((0,1.85),1.36,fill=False,edgecolor=GOLD,lw=1.3,ls='--'));front.plot([-6,0,6],[2,.55,2],color=GRAY,lw=.8)
 for y,r in [(0,.18),(-.65,.14),(.65,.14)]:front.add_patch(Rectangle((y-.05,0),.1,2*r,facecolor=DARK))
 front.plot([-13,13],[0,0],color=GRAY,lw=.7);dimension(front,(-.65,-.42),(.65,-.42),'track 1.300 m',fs=7);front.text(2,2.7,'Propeller Ø2.720 m\naxis z=1.850 m\nstatic clearance 0.490 m',fontsize=8,color=GOLD);front.text(-11.5,2.7,'Rounded planar tips\nlast 0.500 m each side\nno winglets',fontsize=8,color=TEAL);front.set(xlim=(-13,13),ylim=(-.8,4),aspect='equal',title='FRONT VIEW');front.axis('off')
 save(fig,f"11_{k}_geometry",f'L2 three-view concept envelope for the {k}; schematic hardware and centreline dimensions, not manufacturing drawings.',f'نمای سه‌جهتهٔ مفهومی آرایش {"ملخ جلو" if k=="tractor" else "ملخ عقب"} در ویرایش L2؛ تجهیزات شماتیک و ابعاد محوری‌اند و نقشهٔ ساخت نیستند.','SI dimensions; area 19.07044 m²; MAC 0.815835 m; wing airfoil FX 76-MP-140; no certified clearances or structural release.')
# Tip close-up.
fig,ax=plt.subplots(figsize=(10.6,3.8),layout='constrained');fig.suptitle('12  |  Rounded planar tip definition',x=.02,ha='left',fontsize=15,fontweight='bold');fig.get_layout_engine().set(rect=(0,.07,1,.96));yy=np.linspace(10.5,12,601);cc=np.array([chord(y) for y in yy]);ax.fill_between(yy,-.25*cc,.75*cc,color=TEAL,alpha=.18);ax.plot(yy,-.25*cc,color=TEAL);ax.plot(yy,.75*cc,color=TEAL);ax.axvline(11.5,color=GOLD,ls='--',lw=1.2);ax.axhline(0,color=GRAY,ls=':',lw=1);ax.set(xlabel='Right semispan station y (m)',ylabel='Chordwise distance from quarter-chord (m)',xlim=(10.4,12.1),ylim=(-.25,.6));ax.text(10.55,.55,'Inner span: c(y) = 1 − |y|/30',fontsize=10);ax.text(11.55,.48,'Elliptical closure\nu=(|y|−11.5)/0.5\nc=(0.616667−0.016667u)√(1−u²)',fontsize=9);grid(ax);save(fig,'12_rounded_tip','Exact scalar chord law of the current rounded tip; no mass reduction or drag improvement is credited.','قانون دقیق وتر نوک گرد فعلی؛ هیچ کاهش جرم یا بهبود پسا صرفاً به دلیل این تغییر شکل منظور نشده است.','Planar tip has zero vertical winglet height. Zero chord at the mathematical endpoint is not a finite low-Re airfoil section.')
# CSV outputs
with (HERE/'layout_comparison.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['quantity','unit','tractor','pusher'])
 funcs=[('reference_mass','kg',lambda v:v['ledger']['total_target']),('allocated_empty','kg',lambda v:v['ledger']['allocated_empty']),('sizing_mass','kg',lambda v:v['baseline']['c']['mass']),('sizing_cg_x','m',lambda v:v['baseline']['c']['cg']),('stall_speed','m/s',lambda v:v['baseline']['op']['stall']),('study_speed','m/s',lambda v:v['baseline']['op']['best']['v']),('pedal_power','W',lambda v:v['baseline']['op']['best']['power']),('shaft_power','W',lambda v:v['baseline']['prop']['shaftPower']),('thrust','N',lambda v:v['baseline']['prop']['thrust']),('tail_lift','N',lambda v:v['baseline']['op']['best']['tailLift']),('run_distance','m',lambda v:v['baseline']['run']['distance']),('run_reaches_rotation_speed','boolean',lambda v:v['baseline']['run']['reached']),('run_time','s',lambda v:v['baseline']['run']['time']),('reserve_after_ground','J',lambda v:v['baseline']['run']['reserve']),('beam_stress_2g','MPa',lambda v:v['baseline']['stresses']['bendingMPa']),('beam_peak_deflection_2g','m',lambda v:v['baseline']['stresses']['deflection']),('wire_required_ultimate','N',lambda v:v['baseline']['stresses']['wireUltimate']),('shaft_length','m',lambda v:v['extra']['shaft']['length']),('shaft_twist_at_350W','deg',lambda v:v['extra']['shaft']['totalTwistDeg']),('nominal_static_margin','MAC_fraction',lambda v:v['baseline']['staticMargin']),('climb_power_0p1mps','W',lambda v:v['baseline']['climb']['power'])]
 for k,u,fn in funcs:w.writerow([k,u,*[fn(L[l]) for l in ['tractor','pusher']]])
with (HERE/'mass_materials.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['layout','id','English name','Persian name','mass_kg','x_cg_m','y_cg_m','z_cg_m','material','mass_basis','status'])
 for k,m in models.items():
  for p in m['parts']:w.writerow([k,p['id'],p['en'],p['name'],p['mass'],*p['cg'],p['material'],p['mass_basis'],p['mass_status']])
for k,v in L.items():
 for name,rows in [('power_curve',v['curve']),('ground_run',v['baseline']['run']['samples']),('cg_sensitivity',v['cg']),('beam',v['beam']['nodes']),('propeller',v['propRadial'])]:
  with (HERE/f'{k}_{name}.csv').open('w',newline='') as f:
   w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
(HERE/'figure-captions.json').write_text(json.dumps(CAP,ensure_ascii=False,indent=2));(HERE/'mass-groups.json').write_text(json.dumps(agg,indent=2))
print(f'Exported {len(CAP)} PNG/PDF figures and CSV data')
