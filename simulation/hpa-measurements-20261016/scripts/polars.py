"""Reproducible, headless XFOIL study; missing/convergence-failed points stay missing."""
from pathlib import Path
import sys, json, subprocess, hashlib, concurrent.futures
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
PROJECT=ROOT.parents[1]
EXE=ROOT/'tools/Xfoil/bin/xfoil'

def prepare():
    if not (PROJECT/'hpa3d').exists():
        assert (ROOT/'inputs/aircraft.json').exists(), 'Exported geometry required'
        return
    sys.path.insert(0,str(PROJECT/'hpa3d'))
    from export_aero_geometry import geometry
    g=geometry('refined')
    (ROOT/'inputs/aircraft.json').write_text(json.dumps(g,indent=2))
    files=list((PROJECT/'hpa3d').rglob('*'))
    hashes={str(p.relative_to(PROJECT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in files if p.is_file() and '__pycache__' not in str(p)}
    (ROOT/'inputs/production-hashes.json').write_text(json.dumps(hashes,indent=2))
    for name in ['fx76mp140','clarky']:
        lines=(PROJECT/f'hpa3d/data/{name}.dat').read_text().splitlines()
        xy=[]
        for line in lines[1:]:
            try:
                v=list(map(float,line.split()))
                if len(v)==2: xy.append(v)
            except ValueError: pass
        if name=='clarky':
            n,m=map(int,xy.pop(0));xy=xy[:n][::-1]+xy[n+1:n+m]
        np.savetxt(ROOT/f'inputs/{name}.dat',xy,header='_'+name,comments='')

def run(job):
    name,re,ncrit,panels=job[:4]
    trip=job[4] if len(job)>4 else None
    tag=f'{name}_Re{int(re)}_N{ncrit}_P{panels}'+('_trip05' if trip else '')
    folder=ROOT/'results/polars'/tag;folder.mkdir(parents=True,exist_ok=True)
    out=folder/'polar.txt'
    if out.exists() and (folder/'summary.json').exists() and json.loads((folder/'summary.json').read_text())['converged']>0:
        return json.loads((folder/'summary.json').read_text())
    if out.exists():out.unlink()
    (folder/'foil.dat').write_bytes((ROOT/f'inputs/{name}.dat').read_bytes())
    cmd=f'PLOP\nG\n\nLOAD foil.dat\nPPAR\nN {panels}\n\n\nPANE\nOPER\nVISC {re}\nMACH 0.025\nVPAR\nN {ncrit}\n\nITER 180\nPACC\npolar.txt\n\nASEQ 0 -6 -0.5\nINIT\nASEQ 0 14 0.5\nPACC\n\nQUIT\n'
    if trip:cmd=cmd.replace(f'N {ncrit}\n\nITER',f'N {ncrit}\nXTR {trip} {trip}\n\nITER')
    (folder/'commands.txt').write_text(cmd)
    try:
        p=subprocess.run([str(EXE)],input=cmd,text=True,cwd=folder,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=90)
        log=p.stdout; rc=p.returncode
    except subprocess.TimeoutExpired as e:
        log=e.stdout.decode(errors='replace') if isinstance(e.stdout,bytes) else e.stdout or '';rc='timeout'
    (folder/'solver.log').write_text(log)
    values=[]
    if out.exists():
        for line in out.read_text().splitlines():
            try:
                a=list(map(float,line.split()))
                if len(a)>=7:values.append(a[:7])
            except ValueError:pass
    values=sorted({r[0]:r for r in values}.values())
    result=dict(foil=name,re=re,ncrit=ncrit,panels=panels,trip=trip,returncode=rc,converged=len(values),requested=41,columns=['alpha','cl','cd','cdp','cm','xtr_top','xtr_bottom'],values=values)
    (folder/'summary.json').write_text(json.dumps(result,indent=2))
    return result

if __name__=='__main__':
    prepare()
    if '--smoke' in sys.argv:
        result=run(('fx76mp140',500000,9,160)); print({k:v for k,v in result.items() if k!='values'});print(result['values'][:3])
    else:
        jobs=[(f,r,n,160) for f,rs in [('fx76mp140',[200000,300000,400000,500000,600000]),('clarky',[50000,100000,150000,200000,300000]),('dae11',[400000,500000,600000]),('dae31',[200000,300000]),('dae41',[100000,200000]),('dae51',[100000,150000,200000,300000])] for r in rs for n in [9,3]]
        jobs += [(f,r,9,240) for f,r in [('fx76mp140',500000),('clarky',200000),('dae11',500000),('dae51',200000)]]
        jobs += [(f,r,9,160,.05) for f,rs in [('fx76mp140',[200000,300000,400000,500000,600000]),('clarky',[100000,150000,200000,300000])] for r in rs]
        results=[]
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            for r in pool.map(run,jobs):
                results.append(r);print(r['foil'],r['re'],r['ncrit'],r['panels'],r['converged'],r['returncode'],flush=True)
        (ROOT/'results/polars.json').write_text(json.dumps(results,indent=2))
