"""Reproducible independent-engine test cases; produces data, not flight clearance."""
from pathlib import Path
import json, math, concurrent.futures
import numpy as np
from runner import config, trim, run, HERE

CASES=[
 ('current-self','current',900,0,1/120,'takeoff',False),
 ('current-assist','current',900,60,1/120,'takeoff',False),
 ('ideas80-self','ideas80',900,0,1/120,'takeoff',False),
 ('ideas80-assist','ideas80',900,60,1/120,'takeoff',False),
 ('ideas75-assist','ideas75',900,60,1/120,'takeoff',False),
 ('target80-self','target80',900,0,1/120,'takeoff',False),
 ('target80-assist','target80',1800,60,1/120,'takeoff',False),
 ('target80-fine','target80',120,60,1/240,'takeoff',False),
 ('target-pitch-pulse','target80',120,0,1/120,'trim',True),
 ('current-trim','current',30,0,1/120,'trim',False),
]

def execute(item):
 name,variant,duration,assist,dt,mode,pulse=item
 r=run(config(variant),mode,duration,dt,assist,perturb=pulse)
 (HERE/'results'/f'{name}.json').write_text(json.dumps(r,separators=(',',':')))
 return name,{k:v for k,v in r.items() if k!='records'}

if __name__=='__main__':
 (HERE/'results').mkdir(exist_ok=True)
 results={}
 with concurrent.futures.ProcessPoolExecutor(max_workers=3) as pool:
  for name,r in pool.map(execute,CASES):
   results[name]=r
   print(json.dumps({'case':name,'stop':r['stop'],'liftoff':r['liftoff'],'outcome':r['outcome'],'reserve':r['remainingWprime']},ensure_ascii=False),flush=True)
 (HERE/'results'/'suite-summary.json').write_text(json.dumps(results,indent=2))
