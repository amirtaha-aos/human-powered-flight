import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {solveCase,horseshoe,actuator,VERSION,velocity} from './aero-solver.mjs';
const geometry=JSON.parse(readFileSync(new URL('./aero-geometry.json',import.meta.url)));
const checks=[];function check(name,fn){const metrics=fn();checks.push({name,passed:true,...metrics});}
check('Actuator momentum and power conservation',()=>{
 const p=actuator(8.63,1.225,1.36,266),expected=2*1.225*Math.PI*1.36**2*p.vi*(8.63+p.vi);
 assert.ok(Math.abs(p.T-expected)<1e-10);assert.ok(Math.abs(p.T*p.diskVelocity-266)<1e-10);
 assert.ok(Math.abs(Math.PI*1.36**2*p.diskVelocity-Math.PI*p.farRadius**2*p.farVelocity)<1e-10);
 assert.ok(actuator(8.63,1.225,1.36,0).T<1e-12);return {thrust:p.T};
});
check('Elliptic circulation analytical induced drag and downwash',()=>{
 const n=200,b=12,V=10,rho=1,G=1;
 const ss=Array.from({length:n},(_,i)=>{const ya=-b/2*Math.cos(Math.PI*i/n),yb=-b/2*Math.cos(Math.PI*(i+1)/n),y=(ya+yb)/2;return{x:0,z:0,ya,yb,y,dy:yb-ya,gamma:G*Math.sqrt(1-(2*y/b)**2)};});
 const w=ss.map(s=>ss.reduce((v,t)=>v+horseshoe([0,s.y,0],t,1e-6,false)[2]*t.gamma,0));
 const L=rho*V*ss.reduce((v,s)=>v+s.gamma*s.dy,0),D=-rho*ss.reduce((v,s,i)=>v+s.gamma*s.dy*w[i],0),analytic=2*L**2/(rho*V**2*Math.PI*b*b);
 const relativeError=Math.abs(D/analytic-1);assert.ok(relativeError<.01);assert.ok(Math.abs(w[100]/(-G/(2*b))-1)<.001);return{relativeError,computedDrag:D,analyticDrag:analytic};
});
const cases={};for(const layout of ['tractor','pusher']){
 check(layout+' force, moment, symmetry and mesh refinement',()=>{
  const result=solveCase(geometry,layout,{n:96,cg:[1.7,0,1.1]});cases[layout]=result;
  assert.ok(Math.abs(result.lift-93*9.81)<1e-7);assert.ok(Math.abs(result.moment)<1e-7);assert.ok(result.residual<1e-9);
  for(const kind of ['wing','tail']){const ss=result.strips.filter(s=>s.kind===kind);ss.forEach((s,i)=>assert.ok(Math.abs(s.gamma-ss.at(-i-1).gamma)<1e-9));}
  const conv=[24,48,96].map(n=>solveCase(geometry,layout,{n,cg:[1.7,0,1.1]}).inducedDrag);
  assert.ok(Math.abs(conv[2]-conv[1])<Math.abs(conv[1]-conv[0]));assert.ok(Math.abs(conv[2]/conv[1]-1)<.03);
  assert.ok(velocity([3,5,4],result).every(Number.isFinite));
  return {convergence:conv,inducedDrag:result.inducedDrag,equivalentPedalW:result.requiredPedal};
 });
}
check('Propeller-off layouts agree at the same mass/CG',()=>{const opts={power:0,cg:[1.7,0,1.1]},a=solveCase(geometry,'tractor',opts),b=solveCase(geometry,'pusher',opts);assert.ok(Math.abs(a.drag-b.drag)<1e-10);assert.ok(Math.abs(a.alpha-b.alpha)<1e-10);return{};});
check('Low-speed run is flagged rather than declared flyable',()=>{const r=solveCase(geometry,'tractor',{speed:6,cg:[1.7,0,1.1]});assert.equal(r.outsideLinearRange,true);return{maxCl:r.maxCl};});
check('Assumption sensitivity and invalid input rejection',()=>{const base=solveCase(geometry,'tractor'),high=solveCase(geometry,'tractor',{cd0:.024});assert.ok(high.requiredPedal>base.requiredPedal);for(const o of [{speed:0},{rho:-1},{n:1},{etaM:0}])assert.throws(()=>solveCase(geometry,'tractor',o));return{};});
const report={version:VERSION,runAt:new Date().toISOString(),scope:'Numerical verification, not experimental validation. Mesh refinement is reported, not certified converged.',checks};
writeFileSync(new URL('./aero-validation.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
