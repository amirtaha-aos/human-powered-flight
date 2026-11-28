from pathlib import Path
import json,numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
R=Path(__file__).resolve().parents[1];O=R/'plots';O.mkdir(exist_ok=True)
def get(n):return json.loads((R/'results'/n).read_text())
NAVY='#14313f';GOLD='#b68b48';TEAL='#357b79';RED='#bb6555';BG='#faf8f2'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11,'figure.facecolor':BG,'axes.facecolor':BG,'axes.labelcolor':NAVY,'text.color':NAVY,'axes.edgecolor':'#a3afb0','xtick.color':NAVY,'ytick.color':NAVY,'grid.color':'#d5dcda','axes.spines.top':False,'axes.spines.right':False,'svg.fonttype':'none'})
def save(fig,n):
 fig.savefig(O/(n+'.svg'),bbox_inches='tight');fig.savefig(O/(n+'.png'),bbox_inches='tight',dpi=160);plt.close(fig)
p=get('all-cases.json');m=get('missions.json');t=get('torsion.json');req=get('requirements.json');sp=get('speed-strategy.json');candidate=get('combined-candidate.json')
ids=['base','torsionG10','torsionG5','hot_high','rough'];labels=['Rigid reference','Torsion: G = 10 GPa','Torsion: G = 5 GPa','1500 m / 30 C','Forced transition at 5%']
powers=[next(x['prop']['pedal'] for x in p if x['id']==i and x['installation']==.95) for i in ids]
labels+=['Combined design target'];powers+=[candidate['performance']['prop']['pedal']]
f,a=plt.subplots(figsize=(10,5.5));y=np.arange(len(labels));a.barh(y,powers,color=[NAVY,TEAL,GOLD,RED,RED,TEAL]);a.set_yticks(y,labels);a.invert_yaxis();a.axvline(301,color=RED,ls='--',label='Sample pilot CP = 301 W');a.set_xlim(0,550);a.set_xlabel('Required pedal power (W)');a.set_title('Power budget at 8 m/s equivalent airspeed',loc='left',weight='bold',pad=18)
for yy,pp in zip(y,powers):a.text(pp+6,yy,f'{pp:.1f}',va='center')
a.legend(loc='lower right',frameon=False);f.tight_layout();save(f,'01-power-budget')
f,a=plt.subplots(figsize=(10,5.4))
for id,label,col in zip(ids[:3],labels[:3],[NAVY,TEAL,GOLD]):
 r=next(x for x in m if x.get('id')==id and x.get('CP')==301 and x.get('assist') and x.get('cpDropAt60min')==0)
 tt=np.linspace(0,r['airborneSeconds'],500);ct=r['climbSeconds'];W=12700-149*np.minimum(tt,ct)-max(0,r['pedal']-301)*np.maximum(0,tt-ct)
 a.plot(tt/60,W/1000,label=f'{label}: {r["airborneSeconds"]/60:.1f} min',color=col,lw=2.8);a.plot(ct/60,(12700-r['climbCost'])/1000,'o',color=col)
a.axhline(2.54,color=RED,ls='--',label="Study reserve floor: 20% of W'");a.set(xlabel='Time airborne, including climb (min)',ylabel="Remaining W' (kJ)",ylim=(0,13.5),title='Assisted start + 5 m climb at 450 W; CP held constant');a.grid(alpha=.6);a.legend(frameon=False);f.tight_layout();save(f,'02-mission-reserve')
f,a=plt.subplots(figsize=(10,5.5))
for model,label,col in [('rigid','Rigid',NAVY),('G10','Torsion G = 10 GPa',TEAL),('G5','Torsion G = 5 GPa',GOLD)]:
 rr=[x for x in sp if x['model']==model];a.plot([x['v'] for x in rr],[x['pedal'] if x['valid'] else np.nan for x in rr],'o-',label=label,color=col,lw=2)
 bad=[x for x in rr if not x['valid']]
 if bad:a.scatter([x['v'] for x in bad],[x['pedal'] for x in bad],marker='x',color='#8c9293',label='Rejected numerical states' if model=='G5' else None)
a.axhline(301,color=RED,ls='--',label='Sample CP');a.set(xlabel='True airspeed at sea level (m/s)',ylabel='Required pedal power (W)',title='Speed sensitivity: low power does not establish a safe flight speed');a.grid(alpha=.6);a.legend(frameon=False);f.tight_layout();save(f,'03-speed-envelope')
f,a=plt.subplots(figsize=(10,5.4))
for id,label,col in [('base','Rigid reference',NAVY),('torsionG10','G = 10 GPa',TEAL),('torsionG5','G = 5 GPa',GOLD),('hot_high','Hot / high',RED)]:
 rr=[r for r in req if r['id']==id and r['cpDropAt60min']==.1];a.plot([r['cruiseTargetSeconds']/60 for r in rr],[r['minimumCP'] for r in rr],'o-',label=label,color=col,lw=2.5)
a.axhline(301,color='#879393',ls='--',label='Sample CP');a.set(xlabel='Level-cruise target AFTER start and climb (min)',ylabel='Minimum initial CP in energy model (W)',title="Inverse mission sizing | 10% CP-drop stress / 60 min; W' = 12.7 kJ");a.legend(frameon=False,ncol=2);a.grid(alpha=.6);f.tight_layout();save(f,'04-duration-requirements')
f,a=plt.subplots(figsize=(10,5.4))
for g,col in [(5e9,GOLD),(10e9,TEAL),(20e9,NAVY)]:
 r=next(r for r in t if r['G']==g and r['elasticAxis']==.3);a.plot(r['y'],r['twist'],label=f'G = {g/1e9:g} GPa: {r["pedal"]:.0f} W',color=col,lw=2.5)
a.set(xlabel='Distance from wing root (m)',ylabel='Elastic twist (deg)',title='Static torsion sensitivity | assumed elastic axis at 30% chord');a.axhline(0,color='#86999b',lw=.8);a.grid(alpha=.5);a.legend(frameon=False);f.tight_layout();save(f,'05-wing-torsion')
b=get('beam-column.json')[-1];f,a=plt.subplots(figsize=(10,5.4));freq=np.array([z['frequenciesHz'] for z in b['frequencies']])
for i,col in [(0,NAVY),(1,TEAL)]:a.plot([0,1,2],freq[:,i],'o-',lw=2.5,label=f'Equivalent-beam mode {i+1}',color=col)
a.axhline(100/60,color=GOLD,ls='--',label='100 rpm pedal frequency');a.axhline(200/60,color=RED,ls='--',label='Twice pedal frequency');a.set(xlabel='Multiplier of reference axial preload',ylabel='Frequency (Hz)',title='Frequency proximity screen; not a whole-aircraft resonance prediction',ylim=(.7,4));a.legend(frameon=False);a.grid(alpha=.5);f.tight_layout();save(f,'06-modal-screen')
r=next(r for r in sp if r['model']=='rigid' and r['v']==8);f,a=plt.subplots(figsize=(10,4.8));vals=np.full((3,4),np.nan)
for iy,h in enumerate([2,5,10]):
 for ix,pw in enumerate([350,450,550,650]):
  s=next(s for s in r['climbs'] if s['height']==h and s['climbPower']==pw)
  if s['stage']=='reserve_limit':vals[iy,ix]=s['airborneSeconds']/60
im=a.imshow(np.ma.masked_invalid(vals),cmap='YlGnBu',vmin=0,vmax=20,aspect='auto');a.set_xticks(range(4),[350,450,550,650]);a.set_yticks(range(3),[2,5,10]);a.set(xlabel='Assumed climb pedal power (W)',ylabel='Target climb height (m)',title='Rigid model: minutes airborne until the 20% reserve floor')
for y in range(3):
 for x in range(4):a.text(x,y,f'{vals[y,x]:.1f} min' if np.isfinite(vals[y,x]) else 'Reserve reached\nduring climb',ha='center',va='center',color='white' if vals[y,x]>12 else NAVY)
f.colorbar(im,ax=a,label='Time (min)');f.tight_layout();save(f,'07-climb-strategy')
f,a=plt.subplots(figsize=(10,5.4));power=candidate['performance']['prop']['pedal'];ct=candidate['climb']['secondsTo5m'];tt=np.linspace(0,60*60,721);cp=301*(1-.1*np.minimum(1,(tt+12.3+ct)/3600));a.plot(tt/60,cp,color=TEAL,lw=2.5,label='Illustrative initial CP = 301 W, 10% drop by 60 min');a.axhline(power,color=NAVY,lw=2.5,label=f'Combined target cruise: {power:.1f} W');a.axvline(30,color=GOLD,ls='--',label='30-minute cruise target');a.fill_between(tt/60,cp,power,where=cp>=power,color=TEAL,alpha=.1);a.set(xlabel='Cruise time after climb (min)',ylabel='Pedal power (W)',title='Combined target: -4 kg, half wire drag, G = 10 GPa; not a built design');a.legend(frameon=False,loc='lower left');a.grid(alpha=.5);f.tight_layout();save(f,'08-candidate-duration')
print('8 plots written as SVG + PNG')
