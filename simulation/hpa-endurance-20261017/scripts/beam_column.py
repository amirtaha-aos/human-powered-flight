"""Fixed-root equivalent beam-column screen; not whole-aircraft modes or flutter."""
from study import *
from scipy.linalg import eig,eigh

def solve(ne=120):
    wing=json.loads((PREV/'results/wing-performance.json').read_text());r=next(x for x in wing if x['v']==8 and x['ncrit']==9)
    beam=json.loads((PREV/'results/structure-screen.json').read_text())[3] # 1 g reference tension
    nodes=np.unique(np.round(np.r_[np.linspace(0,16,ne+1),10.4],10));N=len(nodes);K=np.zeros((2*N,2*N));M=K.copy();Kg=K.copy();F=np.zeros(2*N)
    le=np.diff(nodes);mid=(nodes[:-1]+nodes[1:])/2
    root=next(x['c'] for x in aero.G['wing'] if abs(x['y'])<1e-9)
    d=.12*root*(1-.5*mid/16);A=np.pi/4*(d*d-(d-.0016)**2);I=np.pi/64*(d**4-(d-.0016)**4)
    st=sorted(aero.G['wing'],key=lambda r:r['y']);ch=np.interp(mid,[z['y'] for z in st],[z['c'] for z in st]);mu=1600*A+(C['wingMass']/2-np.sum(1600*A*le))*ch/np.sum(ch*le)
    sin=1.45/np.hypot(10.4,1.45);H=beam['cableTension']*np.sqrt(1-sin*sin)
    harm=np.arange(1,2*len(r['A']),2);sn=np.sin(np.arccos(mid/16)[:,None]*harm);lift=.5*1.225*64*4*32*(sn@r['A']);lift*=r['lift']/2/np.sum(lift*le)
    for i,L in enumerate(le):
        ix=np.arange(2*i,2*i+4)
        ke=70e9*I[i]/L**3*np.array([[12,6*L,-12,6*L],[6*L,4*L*L,-6*L,2*L*L],[-12,-6*L,12,-6*L],[6*L,2*L*L,-6*L,4*L*L]])
        me=mu[i]*L/420*np.array([[156,22*L,54,-13*L],[22*L,4*L*L,13*L,-3*L*L],[54,13*L,156,-22*L],[-13*L,-3*L*L,-22*L,4*L*L]])
        ge=(H if mid[i]<10.4 else 0)/(30*L)*np.array([[36,3*L,-36,3*L],[3*L,4*L*L,-3*L,-L*L],[-36,-3*L,36,-3*L],[3*L,-L*L,-3*L,4*L*L]])
        K[np.ix_(ix,ix)]+=ke;M[np.ix_(ix,ix)]+=me;Kg[np.ix_(ix,ix)]+=ge
        load=lift[i]-mu[i]*9.81;F[ix]+=load*np.array([L/2,L*L/12,L/2,-L*L/12])
    kspring=100e9*(np.pi*.0035**2/4)/np.hypot(10.4,1.45)*sin*sin
    ib=np.argmin(abs(nodes-10.4));K[2*ib,2*ib]+=kspring
    k,m,kg=K[2:,2:],M[2:,2:],Kg[2:,2:]
    eigen=eig(k,kg,right=False);pos=[z.real for z in eigen if np.isfinite(z) and abs(z.imag)<1e-5 and z.real>0]
    crit=min(pos)
    freq=[]
    for n in [0,1,2]:
        vals=eigh(k-n*kg,m,subset_by_index=[0,3],eigvals_only=True)
        freq.append(dict(loadFactor=n,eigenvalues=vals.tolist(),frequenciesHz=np.sqrt(np.maximum(vals,0)).tolist()))
        freq[-1]['frequenciesHz']=(np.sqrt(np.maximum(vals,0))/(2*np.pi)).tolist()
    u=np.linalg.solve(k,F[2:]);up=np.linalg.solve(k-kg,F[2:])
    return dict(elements=len(le),referenceAxialCompression=H,criticalCompressionMultiplier=crit,criticalNominalLoadFactor=crit,frequencies=freq,linearTip=float(u[-2]),prestressedTip=float(up[-2]),beamAssumptions='Equivalent isotropic E=70 GPa; fixed root; baseline tangent cable spring; compression frozen from 1 g solution; no follower load or tension update. Eigenvalue is an idealized screen, not a real buckling load.',node=nodes.tolist())

if __name__=='__main__':
    rows=[solve(n) for n in [60,120,240]]
    (OUT/'beam-column.json').write_text(json.dumps(rows,indent=2))
    for r in rows:print({k:v for k,v in r.items() if k!='node'})
