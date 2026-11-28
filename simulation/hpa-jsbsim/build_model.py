"""Independent JSBSim rigid-body model. No change to the production dashboard.

Geometry/mass comes from the project. Aero, damping and gear values remain
engineering assumptions. The force runner is required with these XML files.
"""
from pathlib import Path
import sys, json, math, hashlib
import numpy as np

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT/'hpa3d'))
from layouts import build_layout
from export_aero_geometry import geometry

def build():
    model=build_layout('pusher','refined')
    geo=geometry('refined')
    source=json.loads((ROOT/'output/hpa_refinement_O/pusher-analysis.json').read_text())['after']['c']
    parts=[]
    for p in model['parts']:
        mass=p['mass']+(12.7 if p['id']=='pilot' else 0)
        parts.append({'id':p['id'],'mass':mass,'cg':p['cg']})
    parts.append({'id':'unallocated','mass':source['unknown'],'cg':[1.6,0,.8]})
    mass=sum(p['mass'] for p in parts)
    cg=np.array([source['cg'],0,source['cgZ']])
    inertia=np.zeros((3,3))
    for p in parts:
        v=np.array(p['cg'])-cg
        inertia+=p['mass']*(np.dot(v,v)*np.eye(3)-np.outer(v,v))
        if p['id'].startswith('wing-'):
            inertia+=np.diag([p['mass']*(32/6)**2/12,0,p['mass']*(32/6)**2/12])
        elif p['id']=='pilot':
            # Assumed body box dimensions, not a measured inertia tensor.
            dx,dy,dz=.6,.45,1.0
            inertia+=p['mass']/12*np.diag([dy*dy+dz*dz,dx*dx+dz*dz,dx*dx+dy*dy])
    assert abs(mass-source['mass'])<1e-8
    assert np.linalg.eigvalsh(inertia).min()>0
    constants={**source,'wingIncidence':geo['wing'][len(geo['wing'])//2]['twist']*math.pi/180,
        'alphaZero':math.radians(geo['zeroLiftDeg']),'cm':geo['cmQuarter'],
        'cgVector':cg.tolist(),'inertia':inertia.tolist(),
        'wingZ':2.,'tailZ':1.8,'finX':6.55,'finZ':2.32,'finArea':.949,'finSpan':1.3,
        'elevatorEffectiveness':.55,'rudderEffectiveness':.45,'aileronDerivative':.22,
        'rollDamping':-.5,'rollSideslip':0.,'pitchDampingExtra':0.,
        'elevatorLimit':math.radians(20),'aileronLimit':math.radians(20),'rudderLimit':math.radians(25),
        'controlRate':math.radians(60),'controlLag':.18,'propRPM':230,
        'noseX':1.1,'rearX':2.2,'track':1.3,
        'gearSpringNpm':20000,'gearDampingNspm':1800,
        'unknowns':['low-Re polar and stall','wing flexibility and flutter','inertia measurements','control effectiveness and hinge forces','gear spring/friction','installed propeller map','actual pilot CP/W-prime'],
        'aeroSource':'Thin-airfoil zero lift and quarter-chord moment from project airfoil coordinates; finite-wing slopes; assumed controls/damping. Not CFD or wind-tunnel data.'}
    variants={
      'current':{},
      'ideas80':{'mass':mass-4,'cd0':source['cd0']*.9,'wireDragArea':source['wireDragArea']*.5,'etaP':.8},
      'ideas75':{'mass':mass-4,'cd0':source['cd0']*.9,'wireDragArea':source['wireDragArea']*.5,'etaP':.75},
      'target80':{'mass':mass-4,'cd0':source['cd0']*.7,'wireDragArea':source['wireDragArea']*.5,'etaP':.8},
    }
    (HERE/'aircraft').mkdir(parents=True,exist_ok=True)
    (HERE/'viewer').mkdir(exist_ok=True)
    for name,delta in variants.items():
        c={**constants,**delta,'id':name,'jsbsimModel':'hpa_'+name}
        # Removed mass is assumed at the CG. Inertia is unchanged intentionally,
        # making the unverified nature of the weight-saving scenario explicit.
        folder=HERE/'aircraft'/c['jsbsimModel'];folder.mkdir(exist_ok=True)
        xml=f'''<?xml version="1.0"?>
<fdm_config name="HPA {name}: unvalidated rigid-body study" version="2.0" release="ALPHA">
<fileheader><author>HPA project</author><description>JSBSim 6DoF integration with external component forces from runner.py. Research assumptions, not flight clearance.</description></fileheader>
<metrics><wingarea unit="M2">{c['area']}</wingarea><wingspan unit="M">{c['span']}</wingspan><chord unit="M">{c['mac']}</chord>
<location name="AERORP" unit="M"><x>{c['wingX']}</x><y>0</y><z>2</z></location>
<location name="EYEPOINT" unit="M"><x>1.35</x><y>0</y><z>1.4</z></location>
<location name="VRP" unit="M"><x>{c['cg']}</x><y>0</y><z>{c['cgZ']}</z></location></metrics>
<mass_balance negated_crossproduct_inertia="true">
<ixx unit="KG*M2">{inertia[0,0]}</ixx><iyy unit="KG*M2">{inertia[1,1]}</iyy><izz unit="KG*M2">{inertia[2,2]}</izz>
<ixy unit="KG*M2">{inertia[0,1]}</ixy><ixz unit="KG*M2">{inertia[0,2]}</ixz><iyz unit="KG*M2">{inertia[1,2]}</iyz>
<emptywt unit="KG">{c['mass']}</emptywt><location name="CG" unit="M"><x>{c['cg']}</x><y>0</y><z>{c['cgZ']}</z></location></mass_balance>
<ground_reactions>'''
        for label,x,y in [('nose',1.1,0),('rearL',2.2,-.65),('rearR',2.2,.65)]:
            xml+=f'''<contact type="BOGEY" name="{label}"><location unit="M"><x>{x}</x><y>{y}</y><z>0</z></location>
<static_friction>0.5</static_friction><dynamic_friction>0.4</dynamic_friction><rolling_friction>0.02</rolling_friction>
<spring_coeff unit="N/M">20000</spring_coeff><damping_coeff unit="N/M/SEC">1800</damping_coeff>
<max_steer unit="DEG">0</max_steer><brake_group>NONE</brake_group><retractable>0</retractable></contact>'''
        xml+='</ground_reactions><external_reactions>'
        locations={'wing':[c['wingX'],0,2],'tail':[c['tailX'],0,1.8],'fin':[6.55,0,2.32],
                   'parasite':[c['cg'],0,c['cgZ']],'propeller':[7.65,0,1.85],
                   'wheel':[2.2,0,0],'launcher':[c['cg'],0,c['cgZ']]}
        c['forceLocations']=locations
        for tag,xyz in locations.items():
            for k,axis in enumerate('xyz'):
                direction=[int(j==k) for j in range(3)]
                xml+=f'''<force name="{tag}-{axis}" frame="BODY"><location unit="M"><x>{xyz[0]}</x><y>{xyz[1]}</y><z>{xyz[2]}</z></location><direction><x>{direction[0]}</x><y>{direction[1]}</y><z>{direction[2]}</z></direction></force>'''
        for k,axis in enumerate('lmn'):
            direction=[int(j==k) for j in range(3)]
            xml+=f'''<moment name="aero-{axis}" frame="BODY"><direction><x>{direction[0]}</x><y>{direction[1]}</y><z>{direction[2]}</z></direction></moment>'''
        xml+='</external_reactions><propulsion/><flight_control name="External explicit bounded controls"/><aerodynamics/></fdm_config>'
        (folder/(c['jsbsimModel']+'.xml')).write_text(xml)
        (folder/'parameters.json').write_text(json.dumps(c,indent=2,ensure_ascii=False))
    (HERE/'mass-inertia.json').write_text(json.dumps({'mass':mass,'cg':cg.tolist(),'tensorStructuralKGm2':inertia.tolist(),'parts':parts,'measured':False},indent=2))
    (HERE/'viewer'/'model.json').write_text(json.dumps(model,ensure_ascii=False,separators=(',',':')))
    hashes={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (ROOT/'hpa3d').rglob('*') if p.is_file() and p.suffix in ['.py','.mjs','.js','.json','.css','.html'] and '__pycache__' not in str(p)}
    (HERE/'source-hashes.json').write_text(json.dumps(hashes,indent=2))
    print(json.dumps({'mass':mass,'cg':cg.tolist(),'I':[float(inertia[j,j]) for j in range(3)],'alpha0':geo['zeroLiftDeg'],'variants':list(variants)}))

if __name__=='__main__':build()
