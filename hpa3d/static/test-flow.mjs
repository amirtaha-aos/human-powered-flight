import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {actuator,propVelocity,solveCase,velocity,VERSION} from './aero-solver.mjs';
import {fitSources,sourceField,fitBody,insideBody} from './body-flow.mjs';
import {flowVelocity,divergence,trace,insideLiftingSurface} from './flow-tracing.mjs';
const geometry=JSON.parse(readFileSync(new URL('./aero-geometry.json',import.meta.url))),checks=[];
function check(name,fn){checks.push({name,passed:true,...fn()});}
check('Propeller continuity away from axis and at centreline',()=>{
 const prop={...actuator(8.63,1.225,1.36,266),center:[0,0,0]};
 const points=[[-2,.3,.8],[0,.1,.4],[2,.8,.9],[7,2,1],[0,0,0]];
 const errors=points.map(p=>Math.abs(divergence(p,q=>propVelocity(q,prop,8.63))));
 assert.ok(Math.max(...errors)<1e-6);assert.ok(propVelocity([1,.5,0],prop,8.63)[1]<0);
 return {maxDivergence:Math.max(...errors)};
});
check('Interior-source sphere agrees with analytic potential flow',()=>{
 const n=220,nodes=Array.from({length:n},(_,i)=>{const z=1-2*(i+.5)/n,t=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-z*z),p=[r*Math.cos(t),r*Math.sin(t),z];return {p,n:p,source:p.map(x=>x*.6)};});
 const body=fitSources(nodes,()=>[1,0,0]);let max=0;
 for(const p of [[2,0,0],[0,1.5,0],[1.2,.9,.8],[-2,.4,0]]){
  const r=Math.hypot(...p),analytic=p.map((x,i)=>(i===0?1:0)+.5*((i===0?1:0)/r**3-3*p[0]*x/r**5));
  const numeric=sourceField(p,body).map((x,i)=>x+(i===0?1:0));max=Math.max(max,Math.hypot(...numeric.map((x,i)=>x-analytic[i])));
 }assert.ok(max<.005);return {maximumAbsoluteVelocityError:max,freestream:1};
});
let result,body;
check('Actual pod boundary refinement and zero net source',()=>{
 result=solveCase(geometry,'tractor',{n:96,cg:[1.7,0,1.1]});const incident=p=>velocity(p,result);
 const coarse=fitBody(geometry.bodyStations,incident,8.63,{axial:3,azimuth:16});body=fitBody(geometry.bodyStations,incident,8.63,{axial:6,azimuth:16});
 assert.ok(body.rmsNormal<coarse.rmsNormal);assert.ok(body.rmsNormal<.06);assert.ok(Math.abs(body.netSource)<1e-9);
 return {coarseAreaWeightedRMS:coarse.rmsNormal,fineAreaWeightedRMS:body.rmsNormal,maximumLocalResidual:body.maxNormal,note:'Local corner errors remain large; not a converged surface solution.'};
});
check('Adaptive trajectory refinement, pod exclusion and finite values',()=>{
 const a=trace([-3,.25,.8],result,body),b=trace([-3,.25,.8],result,body,{maxStep:.11,tolerance:1e-4});
 assert.equal(a.reason,'domain');assert.equal(b.reason,'domain');
 for(const line of [a,b])for(const q of line.points){assert.ok(!insideBody(q.p,body.stations));assert.ok(q.p.every(Number.isFinite));}
 // Compare crossings of x=8, not endpoints which have different overshoot distances.
 function cross(line){let j=line.points.findIndex(s=>s.p[0]>=8);const a=line.points[j-1].p,b=line.points[j].p,t=(8-a[0])/(b[0]-a[0]);return a.map((x,i)=>x+t*(b[i]-x));}
 const aa=cross(a),bb=cross(b),error=Math.hypot(...aa.map((x,i)=>x-bb[i]));assert.ok(error<.005);
 assert.equal(trace([1,0,.8],result,body).reason,'body-intersection');
 const div=Math.abs(divergence([3,.6,1.2],p=>flowVelocity(p,result,body)));assert.ok(div<1e-5);
 return {crossingDifferenceMetres:error,maxEstimatedLocalError:a.errorMax,fieldDivergence:div};
});
check('Unresolved wing and tail interiors are excluded, not visually penetrated',()=>{
 const r={...result,flowGeometry:{wingSection:geometry.wingSection}};
 assert.equal(insideLiftingSurface([1.6,0,2.05],r),true);
 assert.equal(insideLiftingSurface([1.6,0,2.5],r),false);
 assert.equal(insideLiftingSurface([6.55,0,1.8],r),true);
 assert.equal(trace([1.6,0,2.05],r,body).reason,'unresolved-wing-surface');return{};
});
const report={version:VERSION,runAt:new Date().toISOString(),scope:'Numerical verification only. Pod boundary correction is one-way; viscous and near-wing surface flow are not solved.',checks};
writeFileSync(new URL('./flow-validation.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
