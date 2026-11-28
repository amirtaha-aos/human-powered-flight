import fs from 'node:fs';
import {evaluate,fullStudy,trimAt,supplemental,sizingConfig,operatingPoint,rotationRun} from '../../hpa3d/static/flight-sizing.mjs';
import {wingScreen} from '../../hpa3d/static/wing-structure.mjs';
import {solveCase} from '../../hpa3d/static/aero-solver.mjs';
const dir=new URL('./',import.meta.url),g=JSON.parse(fs.readFileSync(new URL('../../hpa3d/static/aero-geometry.json',import.meta.url)));
const out={generatedAt:new Date().toISOString(),revision:'M control packaging / L2 wing / K sizing',geometry:g,layouts:{}};
for(const layout of ['tractor','pusher']){
 const model=JSON.parse(fs.readFileSync(new URL(`../../output/hpa_free_site/dist/models/${layout}.json`,dir))),ledger=model.mass_properties;
 const baseline=evaluate(ledger,{area:g.area,currentPointedTip:true}),study=fullStudy(ledger);
 const forceChecks=[];
 const curve=[];for(let v=5;v<=14.001;v+=.05){const a=trimAt(v,baseline.c);curve.push(a);forceChecks.push(Math.max(Math.abs(a.forceResidual),Math.abs(a.momentResidual)));}
 const b=baseline,climbCases=[0,.05,.1,.2,.3].map(ROC=>({ROC,...trimAt(b.op.best.v,b.c,1,ROC)}));
 const cg=[];for(let x=0;x<=7.7501;x+=.25){const r=evaluate(ledger,{area:g.area,currentPointedTip:true,unknownX:x});cg.push({unknownX:x,cg:r.c.cg,power:r.op.best.power,tailLift:r.op.best.tailLift,staticMargin:r.staticMargin});}
 const sensitivity=[];for(const [id,change] of [['baseline',{}],['density-1.06',{rho:1.06}],['efficiency-.75-.90',{etaP:.75,etaM:.90}],['CD0-plus-20',{cd0:.0168}],['Cm-zero',{cm:0}],['CG-unknown-at-0',{unknownX:0}],['CG-unknown-at-7.75',{unknownX:7.75}],['untrained-pilot',{pilot:'untrained'}]]){const r=evaluate(ledger,{area:g.area,currentPointedTip:true,...change});sensitivity.push({id,mass:r.c.mass,power:r.op.best?.power,vs:r.op.stall,speed:r.op.best?.v,rotation:r.run.reached,run:r.run.distance,time:r.run.time,sm:r.staticMargin,reserve:r.run.reserve});}
 const beam=wingScreen({mass:b.op.best.wingLift/9.81,span:b.c.span,area:b.c.area,wallMM:b.c.wallMM,n:b.c.loadFactor,E:b.c.E,allowable:b.c.allowable,braceCount:b.c.braceCount,cableE:b.c.cableE,cableDiameterMM:b.c.cableDiameterMM});
 // Replicate evaluate's actual design-load trim to avoid an inconsistent structural load.
 const limit=trimAt(b.op.best.v*Math.sqrt(b.c.loadFactor),b.c,b.c.loadFactor);
 const actualBeam=wingScreen({mass:limit.wingLift/(9.81*b.c.loadFactor),span:b.c.span,area:b.c.area,wallMM:b.c.wallMM,n:b.c.loadFactor,E:b.c.E,allowable:b.c.allowable,braceCount:b.c.braceCount,cableE:b.c.cableE,cableDiameterMM:b.c.cableDiameterMM});
 const flowInputs={speed:9.5,mass:b.c.mass,cg:[b.c.cg,0,b.c.cgZ],power:350,n:48};
 const flow=solveCase(g,layout,flowInputs);const convergence=[24,48,96].map(n=>{const x=solveCase(g,layout,{...flowInputs,n});return {n,alpha:x.alpha,tailIncidence:x.tailIncidence,inducedDrag:x.inducedDrag,maxCl:x.maxCl,residual:x.residual,lift:x.lift,moment:x.moment,outsideLinearRange:x.outsideLinearRange};});
 const shaftLength=layout==='tractor'?2.235:5.685,extra=supplemental(b);extra.shaft.length=shaftLength;extra.shaft.totalTwistDeg=extra.shaft.twistDegPerM*shaftLength;
 const propRadial=Array.from({length:21},(_,i)=>{const v=i/20,r=.09+1.27*v;return {r,rRatio:r/1.36,chord:.045+.17*Math.sin(Math.PI*v)**.8,twist:52-32*v};});
 out.layouts[layout]={ledger,baseline,study,curve,cg,climbCases,beam:actualBeam,flow,convergence,sensitivity,extra,propRadial,maximumEquilibriumResidual:Math.max(...forceChecks)};
 console.log(layout,JSON.stringify({mass:b.c.mass,vs:b.op.stall,V:b.op.best.v,power:b.op.best.power,tailLift:b.op.best.tailLift,thrust:b.prop.thrust,cg:b.c.cg,staticMargin:b.staticMargin,run:b.run,stress:b.stresses,extra},{},2).slice(0,1800));
}
fs.writeFileSync(new URL('engineering-results.json',dir),JSON.stringify(out,null,2));
console.log('Saved engineering-results.json');
