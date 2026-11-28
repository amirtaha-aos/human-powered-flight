from pathlib import Path
import json, math, sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np

here=Path(__file__).resolve().parent
r=json.loads((here/'results.json').read_text())
sys.path.insert(0,str(here.parent.parent))
from wing_planform import chord, AREA, MAC
scale=28/AREA/(32/24)
y=np.linspace(0,16,1601)
chords=np.array([chord(float(t)/(32/24))*scale for t in y])
assert abs(2*np.trapezoid(chords,y)-28)<.0001
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.spines.top':False,'axes.spines.right':False})
fig,axs=plt.subplots(1,2,figsize=(13,4.9),gridspec_kw={'width_ratios':[1,1.25]})
fig.patch.set_facecolor('#f8fafc')
a=axs[0]
a.fill_between(y,0,chords,color='#d8e7ee')
a.plot(y,chords,color='#24485f',lw=2.4)
a.axvline(15.333333,color='#ba944d',ls='--',lw=1.2)
a.scatter([0,15.3333,16],[scale,r['geometry']['capStartChord'],0],color='#ba944d',s=28,zorder=4)
a.annotate('Root 1.101 m',xy=(0,scale),xytext=(1,1.15),color='#24485f')
a.annotate('Cap start\n0.679 m',xy=(15.3333,.679),xytext=(11,.97),arrowprops={'arrowstyle':'-','color':'#ba944d'},color='#24485f')
a.text(7,.25,'Semi-span = 16 m\nMAC = 0.898 m\nAR = 36.57',color='#24485f')
a.set(xlabel='Distance from centreline (m)',ylabel='Local chord (m)',title='A  |  Current wing chord distribution',xlim=(0,16.3),ylim=(0,1.3))
a.grid(alpha=.15)
a=axs[1]
points=[p for p in r['curve'] if p['valid'] and p['speed_kmh']<=36]
a.plot([p['speed_kmh'] for p in points],[p['pedal_W'] for p in points],color='#24485f',lw=2.5,label='Calculated pedal power')
a.axhline(301,color='#b56753',ls='--',lw=1.4,label='Research pilot CP: 301 W')
a.axhline(270.9,color='#438b85',ls=':',lw=1.5,label='Study target: 90% CP')
v=r['phases'][2]['speed_kmh'];p=r['phases'][2]['pedal_W']
a.axvspan(r['phases'][0]['speed_kmh'],v,color='#ba944d',alpha=.11,label='Below assumed 1.2 Vs margin')
a.scatter([v],[p],color='#ba944d',s=45,zorder=4)
a.annotate('Reference cruise\n28.97 km/h | 324 W',xy=(v,p),xytext=(29.3,400),arrowprops={'arrowstyle':'-','color':'#ba944d'},fontsize=10)
a.set(xlabel='True airspeed (km/h)',ylabel='Pedal power (W)',title='B  |  Level flight, pusher revision O',xlim=(24,36),ylim=(240,500))
a.grid(alpha=.15)
a.legend(loc='upper left',fontsize=8,frameon=False)
fig.suptitle('Wing & speed review  |  24 October 2026',x=.065,ha='left',fontsize=16,color='#183347',weight='bold')
fig.text(.065,.025,'Model estimates: mass 117.63 kg, sea level, still air. Assumed polars and efficiencies; flight envelope not validated.',fontsize=9,color='#526375')
fig.tight_layout(rect=(.025,.055,1,.93))
fig.savefig(here/'wing-speed-review.png',dpi=180,facecolor=fig.get_facecolor())
print(str(here/'wing-speed-review.png'))
