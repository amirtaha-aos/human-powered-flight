"""Speed and climb-strategy sensitivities; no stall-speed certification."""
from study import *

def main():
    rows=[];env=atmosphere()
    for model in ['rigid','G5','G10']:
        for v in [7,7.25,7.5,7.75,8,8.5,9]:
            rr=trim(v=v);ts=None
            if model!='rigid':
                ts=torsion_coupled(v=v,G=float(model[1:])*1e9)
                rr.update(totalDrag=ts['drag'],valid=ts['sectionScreenValid'] and ts['converged'],residual=ts['liftingLineResidual'])
            pp=required_prop(v,rr['totalDrag'],env,installation=.95)
            row=dict(model=model,v=v,pedal=pp['pedal'],drag=rr['totalDrag'],rpm=pp['rpm'],valid=rr['valid'],torsion=ts,climbs=[])
            case=dict(rr,prop=pp,installation=.95)
            for climb_power in ([350,450,550,650] if rr['valid'] else []):
                cl=exact_climb(case,climb_power)
                for height in [2,5,10]:
                    ms=mission(pp['pedal'],climb_power=climb_power,height=height,eta=cl['etaMarginal'],horizon=3600)
                    row['climbs'].append(dict(climbPower=climb_power,height=height,climb=cl,**{k:z for k,z in ms.items() if k!='trace'}))
            rows.append(row)
            print(model,v,pp['pedal'],rr['valid'],flush=True)
            (OUT/'speed-strategy.json').write_text(json.dumps(rows,indent=2))
    # Updated inverse requirements for torsion scenarios as well.
    mission_suite(json.loads((OUT/'all-cases.json').read_text()))
if __name__=='__main__':main()
