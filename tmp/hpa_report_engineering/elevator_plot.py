from pathlib import Path
import json,os,sys
sys.path.insert(0,str(Path(__file__).resolve().parent/"vendor"))
os.environ['MPLCONFIGDIR']='/private/tmp/hpa-mpl'
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Polygon
R=Path(__file__).resolve().parent;root=R.parents[1]
m=json.load(open(root/'output/hpa_free_site/dist/models/pusher.json'));p={v['id']:v for v in m['parts']}
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.spines.top':False,'axes.spines.right':False,'axes.labelcolor':'#262b2d'})
fig=plt.figure(figsize=(10.6,6.6),layout='constrained');gs=fig.add_gridspec(2,2,height_ratios=[1,1.25]);ax=fig.add_subplot(gs[0,:]);left=fig.add_subplot(gs[1,0]);right=fig.add_subplot(gs[1,1])
fig.suptitle('13  |  Elevator control — Rev M packaging',x=.02,ha='left',fontweight='bold',fontsize=16)
for item,col,name in zip([i for i in p['elevator-linkage']['items'] if i['kind']=='curve'],['#347c80','#b9975b'],['Pull route A','Pull route B']):
 a=np.array(item['points']);x=3.875-a[:,2];z=a[:,1];ax.plot(x,z,'o-',color=col,label=name,markersize=4)
ax.plot([1.9,7.4],[1.7,1.7],color='#333c44',lw=3,label='Tail boom datum');ax.plot([1.1,2.2],[.43,.43],color='#333c44',lw=3)
ax.annotate('Left stick\n1:1 horn ratio',(1.18,.57),xytext=(.8,1.1),arrowprops={'arrowstyle':'->','color':'#657174'},fontsize=9)
ax.annotate('60 mm elevator horn',(6.83125,1.8),xytext=(5.4,2.05),arrowprops={'arrowstyle':'->','color':'#657174'},fontsize=9)
ax.set(xlabel='Report x aft of nose (m)',ylabel='Height z (m)',ylim=(.25,2.45),xlim=(.5,7.3));ax.legend(loc='upper left',fontsize=8,ncol=3);ax.grid(alpha=.18)
pivot=np.array([1.18,.57]);top=np.array([1.12,.73]);h=.06
for d,col,lab in [(0,'#879294','Neutral'),(15,'#347c80','15° trailing-edge up')]:
 th=np.deg2rad(d);rot=np.array([[np.cos(th),np.sin(th)],[-np.sin(th),np.cos(th)]])
 end=pivot+rot@(top-pivot);left.plot([pivot[0],end[0]],[pivot[1],end[1]],color=col,lw=4,label=lab)
 for sg in [-1,1]:
  ep=pivot+rot@np.array([0,sg*h]);left.plot([pivot[0],ep[0]],[pivot[1],ep[1]],color=col,lw=2);left.scatter(*ep,color=col,s=22)
left.scatter(*pivot,color='#262b2d',s=35);left.set(aspect='equal',xlim=(1.04,1.33),ylim=(.47,.80),xlabel='x aft (m)',ylabel='z (m)',title='Stick and horn detail');left.legend(fontsize=8,loc='upper left');left.grid(alpha=.15)
y=np.linspace(-1.6,1.6,100);c=.75-.25*abs(y)/1.6;le=6.55-.25*c;te=le+c;h=6.83125
right.fill_between(y,le,h,color='#d9dfdd',label='Fixed stabilizer');right.fill_between(y,h,te,color='#347c80',alpha=.8,label='Elevator 0.600 m²');right.axhline(h,color='#b9975b',lw=2,label='Straight hinge x=6.83125 m');right.set(xlabel='Spanwise y (m)',ylabel='x aft (m)',title='Horizontal tail planform',ylim=(7.25,6.27));right.legend(fontsize=8,loc='upper center');right.grid(alpha=.15)
fig.savefig(R/'figures/13_elevator_route.png',dpi=240,bbox_inches='tight');fig.savefig(R/'figures/13_elevator_route.pdf',bbox_inches='tight')
