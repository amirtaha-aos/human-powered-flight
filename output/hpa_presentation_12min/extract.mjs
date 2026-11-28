import fs from 'node:fs';
import {evaluate,fullStudy,supplemental} from '../../hpa3d/static/flight-sizing.mjs';
import {refinementStudy} from '../../hpa3d/static/refinement-study.mjs';
import {evaluateMission} from '../../hpa3d/static/endurance.mjs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const models=Object.fromEntries(['pusher','tractor','pusher-refined','tractor-refined'].map(n=>[n,read('output/hpa_private_site/dist/models/'+n+'.json')]));
const compact=r=>({geometry:{span:r.c.span,area:r.c.area,AR:r.c.span**2/r.c.area},mass:r.c.mass,pilot:r.c.profile,wingMass:r.c.wingMass,sparMass:r.c.sparMass,wireMass:r.c.wireMass,unknown:r.c.unknown,cg:r.c.cg,cgBounds:r.c.cgBounds,stall:r.op.stall,point:r.op.best,staticMargin:r.staticMargin,staticMarginBounds:r.staticMarginBounds,tailVolume:r.tailVolume,prop:r.prop,stress:r.stresses,run:r.run?Object.fromEntries(Object.entries(r.run).filter(([k])=>k!=='samples')):null,reserveAfterMission:r.reserveAfterMission,gates:r.gates,extra:supplemental(r)});
const cases={};for(const [n,m] of Object.entries(models)){cases[n]=compact(evaluate(m.mass_properties,m.refinement?{}:{area:m.area,currentPointedTip:true}));}
const r=refinementStudy(models.pusher,models['pusher-refined']);
const trial=t=>Object.fromEntries(Object.entries(t).filter(([k])=>k!=='samples'));
const ref={requiredCP:r.requiredCP,targetCD0:r.targetCD0,sensitivity:r.sensitivity,trials:r.trials.map(t=>({design:t.design,constant:trial(t.constant),staged:trial(t.staged)}))};
const s=fullStudy(models.pusher.mass_properties,{span:30,area:22,wallMM:.8,braceCount:2,cableDiameterMM:3,cd0:.014,pilot:'trained',speedMargin:1.2,cruiseSeconds:600});
const sizing={candidate:compact(s.candidate),structural:s.structural?compact(s.structural):null,targetCD0:s.targetCD0,requiredMass:s.requiredMass};
const ed=read('hpa3d/static/endurance-data.json');const endurance={...Object.fromEntries(Object.entries(ed).filter(([k])=>!['cases','provenance'].includes(k))),cases:ed.cases.map(c=>({...Object.fromEntries(Object.entries(c).filter(([k])=>k!=='twist')),twistTip:c.twist?.degrees.at(-1),results:[0,.05,.1].map(drop=>trial(evaluateMission(ed,c.id,{drop})))}))};
const out={cases,ref,sizing,endurance};fs.writeFileSync('output/hpa_presentation_12min/verified-panel-numbers.json',JSON.stringify(out,null,2));
console.log(JSON.stringify({cases:Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,{mass:v.mass,AR:v.geometry.AR,power:v.point.power,speed:v.point.v,stall:v.stall,cg:v.cg,staticMargin:v.staticMargin,stress:v.stress.combinedMPa,deflection:v.stress.deflection,rotation:v.run,gates:v.gates}])),ref,sizing:{candidate:{mass:sizing.candidate.mass,power:sizing.candidate.point.power},structural:sizing.structural?{mass:sizing.structural.mass,power:sizing.structural.point.power}:null},endurance:endurance.cases.map(c=>({id:c.id,mass:c.mass,power:c.power,massReduction:c.massReduction,wireDragFactor:c.wireDragFactor,twistTip:c.twistTip,results:c.results.map(r=>({drop:r.drop,targetMet:r.targetMet,airborneSeconds:r.airborneSeconds,cruiseSeconds:r.cruiseSeconds,remaining:r.remaining,targetReserve:r.targetReserve}))}))},null,2));
