import assert from 'node:assert/strict';
import fs from 'node:fs';
import {flightConfiguration} from './flight-scenario.mjs';
import {initialFlight,stepFlight,flightEnergy} from './flight-physics.mjs';
import {initialPilot,stepPilot} from './pilot-physiology.mjs';
import {flightStatus,energyMessage} from './flight-readout.mjs';
const results=[],checks=[];
const check=(name,fn)=>{fn();checks.push(name);};
for(const id of ['pusher','tractor','pusher-refined','tractor-refined']){
 const model=JSON.parse(fs.readFileSync(new URL('../../output/hpa_free_site/dist/models/'+id+'.json',import.meta.url)));
 const c=flightConfiguration({},model.mass_properties);
 const run=(power,seconds=60,controls={},dt=1/120)=>{
  const f=initialFlight(true,c),p=initialPilot(c.profile),history=[];
  while(f.time<seconds-1e-7&&!f.terminated){
   const actual=stepPilot(p,dt,typeof power==='function'?power(f.time):power,c.profile);
   stepFlight(f,dt,{power:actual,altitude:8,...controls},c);
   if(Math.floor(f.time)>history.length)history.push({...f});
   for(const [k,v] of Object.entries(f))if(typeof v==='number')assert(Number.isFinite(v),k);
  }return {f,p,history};
 };
 check(id+' fixed-wing geometry and mass',()=>{
  assert(!model.parts.some(p=>/aileron|شهپر/.test(p.id+' '+p.name+' '+p.en)));
  assert.equal(model.parts.filter(p=>p.id.startsWith('wing-')).length,6);
  const expected=model.refinement?.wingMass??12;
  assert(Math.abs(model.parts.filter(p=>p.id.startsWith('wing-')).reduce((n,p)=>n+p.mass,0)-expected)<1e-9);
 });
 check(id+' cut pedalling: loses energy and reaches ground',()=>{
  const {f,history}=run(t=>t<10?450:0,150);
  assert.equal(f.stopReason,'ground-contact');assert(f.touchdownVz<-.1);
  const cut=history.find(s=>s.time>=11),later=history.find(s=>s.time>=20);
  assert(later.energy<cut.energy);assert(later.vz<0);assert(later.height<cut.height);
  assert(Math.abs(later.energyResidual)<2); // joules, numerical integration residual
  results.push({model:id,test:'450 W for 10 s then 0 W',contact_s:f.time,sink_at20_ms:later.vz,energy_residual_J:later.energyResidual});
 });
 check(id+' depleted W prime does not sustain climb on deficient CP',()=>{
  const {f,history,p}=run(450,900);
  assert.equal(p.remaining,0);assert.equal(p.delivered,c.profile.cp);assert(c.profile.cp<c.referencePower);
  assert.equal(f.stopReason,'ground-contact');
  const late=history.find(s=>s.time>=150);assert(late&&late.vz<0&&late.excessPower<0);
  results.push({model:id,test:'450 W requested; physiological cap',cp_W:c.profile.cp,level_W:c.referencePower,contact_s:f.time,sink_at150_ms:late.vz});
 });
 check(id+' rudder reverses yaw and slips; cannot command bank',()=>{
  const right=run(c.referencePower,8,{rudder:10}).f,left=run(c.referencePower,8,{rudder:-10}).f;
  assert(right.heading>0&&right.sideslip<0);assert(Math.abs(right.heading+left.heading)<1e-10);
  assert.equal(right.bank,0);assert(right.rudderDrag>=0);assert(Math.abs(right.height-left.height)<1e-9);
  const fake=run(c.referencePower,8,{bank:20}).f;assert.equal(fake.bank,0);assert.equal(fake.heading,0);
 });
 check(id+' 30/120 Hz power-cut convergence',()=>{
  const a=run(0,10,{},1/30).f,b=run(0,10,{},1/120).f;
  assert(Math.abs(a.height-b.height)<1e-6);assert(Math.abs(a.energy-b.energy)<1e-5);
 });
 check(id+' zero power can briefly zoom but cannot gain total energy',()=>{
  const f=initialFlight(true,c);f.speed=c.referenceSpeed+2;f.vz=.2;const e=flightEnergy(f,c);
  stepFlight(f,.1,{power:0,altitude:20},c);
  assert(f.height>5&&f.energy<e&&f.excessPower<0);
  assert(energyMessage(f,true).includes('total energy is falling'));
 });
}
check('UI explicitly identifies paused, terminated and descending states',()=>{
 const s={time:20,airborne:true,vz:-.02};
 assert.match(flightStatus(s,true,false,true),/descending/);
 assert.match(flightStatus(s,false,false,true),/frozen/);
 assert.match(flightStatus({...s,terminated:true,stopReason:'ground-contact'},false,false,true),/Calculation stopped/);
 assert.match(flightStatus(s,false,true,true),/calculation stopped/);
 assert.match(flightStatus({...s,terminated:true,stopReason:'lateral-envelope'},false,false,true),/rudder-model/);
});
const report={checks:checks.length,passed:checks,results};
fs.writeFileSync(new URL('../reviews/rudder-energy-20261024/results.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
