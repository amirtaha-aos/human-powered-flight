"""Numerical verification, source-integrity checks, and linear stability screening."""
import analysis as a
from analysis import *

def main():
    checks=[]
    hashes=json.loads((ROOT/'inputs/production-hashes.json').read_text())
    changed=[name for name,h in hashes.items() if hashlib.sha256((ROOT.parents[1]/name).read_bytes()).hexdigest()!=h]
    checks.append(dict(test='main_application_unchanged',passed=not changed,files=len(hashes),changed=changed))
    # Exact elliptical-wing solution exercises Fourier collocation normalization.
    n=24;b=32;ar=32**2/28;c0=4*28/(np.pi*b);theta=(np.arange(n)+.5)*np.pi/(2*n);harm=np.arange(1,2*n,2)
    c=c0*np.sin(theta);s=np.sin(theta[:,None]*harm)
    mat=s*(4*b/(2*np.pi*c[:,None])+harm/np.sin(theta)[:,None])
    A=np.linalg.solve(mat,np.full(n,np.radians(5)))
    CL=np.pi*ar*A[0];exact=2*np.pi/(1+2/ar)*np.radians(5)
    checks.append(dict(test='elliptical_wing_analytic',passed=bool(abs(CL/exact-1)<1e-10),CL=CL,exact=exact,relativeError=abs(CL/exact-1)))
    wing=json.loads((OUT/'wing-performance.json').read_text());norm=max(r['residual'] for r in wing)
    checks.append(dict(test='lifting_line_equation_residual',passed=norm<1e-5,maximum=norm))
    mesh=json.loads((OUT/'wing-convergence.json').read_text());delta=abs(mesh[-1]['drag']/mesh[0]['drag']-1)
    checks.append(dict(test='wing_16_to_48_harmonics',passed=delta<.01,dragRelativeDifference=delta))
    comparisons=[]
    for foil,re in [('fx76mp140',500000),('clarky',200000),('dae11',500000),('dae51',200000)]:
        ds=[d for d in POLS if d['foil']==foil and d['re']==re and d['ncrit']==9 and not d.get('trip')]
        ds=sorted(ds,key=lambda d:d['panels']);x,y=(np.array(d['values']) for d in ds)
        angles=sorted(set(x[:,0])&set(y[:,0])&set(np.arange(0,6.01,.5)))
        if not angles:continue
        dx=np.array([x[x[:,0]==t][0] for t in angles]);dy=np.array([y[y[:,0]==t][0] for t in angles])
        comparisons.append(dict(foil=foil,re=re,angles=angles,sufficientOverlap=len(angles)>=7,maxCLDifference=float(np.max(abs(dx[:,1]-dy[:,1]))),maxCDRelativeDifference=float(np.max(abs(dx[:,2]/dy[:,2]-1)))))
    (OUT/'xfoil-panel-comparison.json').write_text(json.dumps(comparisons,indent=2))
    checks.append(dict(test='xfoil_panel_comparison_primary_sections',passed=all(d['sufficientOverlap'] and d['maxCDRelativeDifference']<.1 for d in comparisons if d['foil'] in ['fx76mp140','clarky']),details=comparisons,note='DAE51 has insufficient common angles; its mesh convergence is NOT established. Threshold is a numerical screen, not experimental validation.'))
    p=ROOT/'inputs/current_clarky_N9.prop';nom=qprop(p,8,168)
    original=a.QEXE;a.QEXE=ROOT/'tools/Qprop/bin/qprop50';fine=qprop(p,8,168,save='qprop50-current-v8-rpm168.txt');a.QEXE=original
    checks.append(dict(test='qprop_25_to_50_radial_stations',passed=abs(fine['thrust']/nom['thrust']-1)<.02 and abs(fine['shaftPower']/nom['shaftPower']-1)<.02,coarse=nom,fine=fine))
    error=abs(nom['shaftPower']-nom['torque']*nom['rpm']*np.pi/30)/nom['shaftPower']
    checks.append(dict(test='propeller_power_identity',passed=error<.001,relativeError=error))
    checks.append(dict(test='propeller_efficiency_identity',passed=abs(nom['eta']-nom['thrust']*8/nom['shaftPower'])<.001))
    beams=json.loads((OUT/'structure-screen.json').read_text())
    checks.append(dict(test='beam_80_to_320_elements',passed=abs(beams[2]['maxCombinedStress']/beams[0]['maxCombinedStress']-1)<.01 and abs(beams[2]['tipDeflection']/beams[0]['tipDeflection']-1)<.01,stressRelativeChange=abs(beams[2]['maxCombinedStress']/beams[0]['maxCombinedStress']-1),deflectionRelativeChange=abs(beams[2]['tipDeflection']/beams[0]['tipDeflection']-1)))
    checks.append(dict(test='beam_equilibrium',passed=max(r['linearEquilibriumRelativeResidual'] for r in beams)<1e-5,maxRelativeResidual=max(r['linearEquilibriumRelativeResidual'] for r in beams)))
    # Source output precision is 4 significant digits; do not report false precision.
    m=C['mass'];q=.5*RHO*8**2
    w=Wing();r1=w.solve(8,m*9.81-30);r2=w.solve(8,m*9.81+30)
    dalpha=np.radians(r2['alpha']-r1['alpha'])
    Lalpha=(r2['lift']-r1['lift'])/dalpha;Malpha=(r2['wingMoment']-r1['wingMoment'])/dalpha
    aw=Lalpha/(q*28);ah=2*np.pi/(1+2/(3.2**2/2));eps=2*aw/(np.pi*.95*(32**2/28))
    ltalpha=q*2*ah*(1-eps)
    xnp=(1.6*Lalpha+6.55*ltalpha-Malpha)/(Lalpha+ltalpha)
    cg=C['cg'];static=dict(speed=8,wingLiftCurveSlope=aw,tailLiftCurveSlopeAssumed=ah,downwashGradientAssumed=eps,neutralPoint=xnp,cg=cg,staticMargin=(xnp-cg)/C['mac'],cgBounds=C['cgBounds'],marginAtCGbounds=[(xnp-x)/C['mac'] for x in C['cgBounds']],pilotShift50mmCGshift=.05*72.7/m,model='Rigid, symmetric, small perturbations; assumed tail slope and downwash; fuselage/dynamic/aeroelastic derivatives absent.')
    (OUT/'static-stability-screen.json').write_text(json.dumps(static,indent=2))
    (OUT/'verification.json').write_text(json.dumps(checks,indent=2))
    for d in checks:print(d['test'],d['passed'])
    print('STABILITY',static)

if __name__=='__main__':main()
