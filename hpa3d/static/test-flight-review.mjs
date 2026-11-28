import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initialFlight,stepFlight,thrust,wheelDrive} from './flight-physics.mjs';
import {aircraftLoads,forceComponents} from './flight-loads.mjs';
import {flightConfiguration} from './flight-scenario.mjs';
import {evaluate,trimAt} from './flight-sizing.mjs';
import {configuration,requiredPower} from './design-study.mjs';
import {pilotProfiles,initialPilot,stepPilot} from './pilot-physiology.mjs';

const checks=[],scenarios=[];
const check=(name,fn)=>{fn();checks.push(name);};
const close=(a,b,t=1e-8)=>assert(Math.abs(a-b)<=t,`${a} != ${b}`);
function run(c,{air=true,power=c.referencePower,seconds=30,dt=1/120,physiology=false,...controls}={}){
 const f=initialFlight(air,c),p=initialPilot(c.profile);let liftoff=null,maxHeight=f.height,maxSpeed=f.speed;
 for(let i=0;i<Math.round(seconds/dt)&&!f.terminated;i++){
  stepFlight(f,dt,{power:physiology?stepPilot(p,dt,power,c.profile):power,altitude:5,...controls},c);
  if(!air&&f.airborne&&!liftoff)liftoff={time:f.time,distance:f.distance};
  maxHeight=Math.max(maxHeight,f.height);maxSpeed=Math.max(maxSpeed,f.speed);
  for(const [k,v] of Object.entries(f))if(typeof v==='number')assert(Number.isFinite(v),k);
  assert(f.height>=0&&f.speed>=0);
 }
 return {f,p,liftoff,maxHeight,maxSpeed};
}
check('lift vector does no work in climb/descent/bank',()=>{
 for(const gamma of [-.3,-.1,0,.1,.3])for(const bank of [-.35,0,.35]){
  const f=forceComponents(1000,0,0,gamma,bank);
  close(f.horizontal*Math.cos(gamma)+f.vertical*Math.sin(gamma),0,1e-10);
  const g=forceComponents(1000,31,42,gamma,bank);
  close(g.horizontal*10*Math.cos(gamma)+g.vertical*10*Math.sin(gamma),110,1e-9);
 }
});
for(const layout of ['pusher','tractor']){
 const model=JSON.parse(fs.readFileSync(new URL(`../../output/hpa_free_site/dist/models/${layout}.json`,import.meta.url))),ledger=model.mass_properties,c=flightConfiguration({},ledger),r=evaluate(ledger,{area:19.070439978540,currentPointedTip:true});
 check(layout+': airport, design-study and sizing agree',()=>{
  const design=configuration({pilot:72.7},ledger);
  for(const key of ['mass','cg','wireDragArea']){close(c[key],r.c[key]);close(design[key],r.c[key]);}
  close(c.referenceSpeed,r.op.best.v);close(c.referencePower,r.op.best.power);close(requiredPower(c.referenceSpeed,design),r.op.best.power);
  const loads=aircraftLoads(c.referenceSpeed,c.mass*c.g,r.op.best.thrust,c);
  close(loads.drag,r.op.best.drag);close(loads.tailLift,r.op.best.tailLift);close(loads.momentResidual,0);
  assert(loads.wireDrag>0&&loads.inducedTail>0);
 });
 check(layout+': independently recomputed lift and drag',()=>{
  const v=c.referenceSpeed,q=.5*c.rho*v*v,T=r.op.best.thrust,W=c.mass*c.g;
  const tail=(q*c.area*c.mac*c.cm-T*(1.85-c.cgZ)-(c.wingX-c.cg)*W)/(c.tailX-c.wingX),wing=W-tail;
  const drag=q*c.area*c.cd0+q*c.wireDragArea+wing**2/(q*Math.PI*c.e*c.span**2)+tail**2/(q*Math.PI*c.tailE*c.tailSpan**2);
  close(drag,r.op.best.drag);close(wing+tail,W);close(thrust(v,r.op.best.power-7/(c.etaM*c.etaP),c),drag);
 });
 check(layout+': trimmed steady flight has no artificial climb or speed gain',()=>{
  const {f}=run(c,{seconds:60});close(f.height,5,1e-5);close(f.speed,c.referenceSpeed,1e-6);assert(!f.terminated);
 });
 check(layout+': full dt consumed and converges',()=>{
  const a=run(c,{dt:.1,seconds:10,power:320}),b=run(c,{dt:1/120,seconds:10,power:320}),fine=run(c,{dt:1/240,seconds:10,power:320});
  close(a.f.time,10,1e-9);close(a.f.height,b.f.height,1e-9);close(fine.f.height,b.f.height,.005);
 });
 check(layout+': zero pedal power cannot launch; in-air energy decreases',()=>{
  const ground=run(c,{air:false,power:0,seconds:20});close(ground.maxSpeed,0);assert(!ground.liftoff);
  const glide=run(c,{power:0,seconds:10}),energy=f=>c.mass*(c.g*f.height+.5*(f.speed**2+f.vz**2));
  assert(energy(glide.f)<energy(initialFlight(true,c))&&glide.f.height<5);
 });
 check(layout+': manual signs, no hidden height assistance, envelope stop',()=>{
  const up=run(c,{seconds:1,pitchMode:'manual',elevator:4}),down=run(c,{seconds:1,pitchMode:'manual',elevator:-4});assert(up.f.height>down.f.height);
  const a=run(c,{seconds:1,pitchMode:'manual',elevator:4,altitude:0}),b=run(c,{seconds:1,pitchMode:'manual',elevator:4,altitude:20});close(a.f.height,b.f.height);
  const limit=run(c,{pitchMode:'manual',elevator:20});assert.equal(limit.f.stopReason,'aero-envelope');
  const snapshot=JSON.stringify(limit.f);stepFlight(limit.f,.5,{power:600},c);assert.equal(JSON.stringify(limit.f),snapshot);
 });
 check(layout+': signed steering and turn symmetry',()=>{
  const right=run(c,{seconds:5,rudder:10}),left=run(c,{seconds:5,rudder:-10});assert(right.f.heading>0);close(right.f.heading,-left.f.heading);close(right.f.height,left.f.height);close(right.f.bank,0);
  const legacyBank=run(c,{seconds:5,bank:20});close(legacyBank.f.heading,0);close(legacyBank.f.bank,0);
  const ground=initialFlight(false,c);ground.speed=2;stepFlight(ground,.5,{rudder:15},c);assert(ground.heading>0&&ground.noseSteer>0);close(ground.bank,0);
 });
 check(layout+': both runway ends and touchdown terminate',()=>{
  for(const z of [-691,691]){const f=initialFlight(false,c);f.z=z;stepFlight(f,.01,{power:0},c);assert.equal(f.stopReason,'runway');}
  const f=initialFlight(true,c);f.height=.001;f.vz=-1;stepFlight(f,.01,{power:0},c);assert(f.landed&&f.terminated&&f.touchdownVz<0);close(f.height,0);
 });
 check(layout+': no double allocation of pedal power',()=>{
  for(const v of [0,1,2,5,10])for(const power of [0,301,350,600]){
   const d=wheelDrive(v,power,c.mass*c.g,false,c);close(d.input+d.propInput,Math.max(0,power-7/(c.etaM*c.etaP)));close(d.input,d.output+d.loss+d.slipHeat);
  }
 });
 check(layout+': mass and drag changes affect performance in expected directions',()=>{
  assert(flightConfiguration({pilot:90},ledger).referencePower>c.referencePower);
  assert(flightConfiguration({etaP:.75},ledger).referencePower>c.referencePower);
  assert(flightConfiguration({cd0:.018},ledger).referencePower>c.referencePower);
  const lowDensity={...c,rho:1.06};assert(trimAt(c.referenceSpeed,lowDensity).cl>trimAt(c.referenceSpeed,c).cl);
 });
 for(const id of Object.keys(pilotProfiles))for(const power of [0,250,350,450,600]){
  const scenario=flightConfiguration({},ledger,id),result=run(scenario,{air:false,power,seconds:900,physiology:true});
  scenarios.push({layout,profile:id,power,mass:scenario.mass,referencePower:scenario.referencePower,cp:scenario.profile.cp,liftoff:result.liftoff,maxHeight:result.maxHeight,time:result.f.time,stop:result.f.stopReason??'900s horizon',reserve:result.p.remaining});
 }
 check(layout+': trained 350 W does not establish sustained flight',()=>{
  const s=scenarios.find(x=>x.layout===layout&&x.profile==='trained'&&x.power===350);assert(s.stop!=='900s horizon');assert(c.referencePower>c.profile.cp);
 });
}
check('invalid numerical inputs cannot corrupt state',()=>{
 for(const dt of [-1,NaN,Infinity,2])assert.throws(()=>stepFlight(initialFlight(),dt),RangeError);
 for(const key of ['power','bank','rudder','elevator','altitude'])assert.throws(()=>stepFlight(initialFlight(),.01,{[key]:NaN}),RangeError);
 assert.throws(()=>initialFlight(false,{mass:-1}),RangeError);
 const f=initialFlight(),copy=JSON.stringify(f);stepFlight(f,0);assert.equal(JSON.stringify(f),copy);
 assert.throws(()=>stepPilot(initialPilot(pilotProfiles.trained),Infinity,350,pilotProfiles.trained),RangeError);
});
check('pilot W-prime energy is finite and independent of integration interval',()=>{
 for(const dt of [.01,.1,1]){const p=pilotProfiles.trained,s=initialPilot(p);let excess=0;for(let i=0;i<400/dt;i++)excess+=(stepPilot(s,dt,400,p)-p.cp)*dt;close(excess,p.wPrime,1e-5);close(s.remaining,0);}
});
const result={revision:'N',generatedAt:new Date().toISOString(),scope:'Numerical verification of a preliminary rigid point-mass model; not aircraft or flight-test validation.',checks,scenarios};
fs.writeFileSync(new URL('../reviews/revN-flight-verification.json',import.meta.url),JSON.stringify(result,null,2));
console.log(`PASS: ${checks.length} verification groups; ${scenarios.length} current-layout/pilot/power scenarios.`);
