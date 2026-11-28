import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pilotProfiles,initialPilot,stepPilot} from './pilot-physiology.mjs';
import {initialFlight,stepFlight,config} from './flight-physics.mjs';
import {assessPilot} from './flight-assessment.mjs';
import {wingScreen} from './wing-structure.mjs';
for(const profile of Object.values(pilotProfiles)){
 const a=initialPilot(profile);let joules=0;
 for(let i=0;i<4000;i++)joules+=Math.max(0,stepPilot(a,.1,400,profile)-profile.cp)*.1;
 assert(Math.abs(joules-profile.wPrime)<1e-6);assert.equal(a.remaining,0);assert.equal(stepPilot(a,1,400,profile),profile.cp);
 const b=initialPilot(profile);stepPilot(b,30,profile.cp-50,profile);assert.equal(b.remaining,profile.wPrime);
 stepPilot(b,10,profile.cp+100,profile);assert.equal(b.remaining,profile.wPrime-1000);stepPilot(b,60,0,profile);assert.equal(b.remaining,profile.wPrime-1000,'no invented recovery');
}
const W=config.mass*config.g,vs=Math.sqrt(2*W/(config.rho*config.area*config.clmax));
const f=initialFlight();f.speed=vs*1.201;stepFlight(f,1/120,{power:350});assert(!f.airborne,'speed threshold alone cannot cause liftoff');assert(f.lift<W);
const right=initialFlight(true),left=initialFlight(true);
for(let i=0;i<240;i++){stepFlight(right,1/120,{power:350,rudder:15});stepFlight(left,1/120,{power:350,rudder:-15});}
assert(right.rudder>0&&right.heading>0);assert(Math.abs(right.heading+left.heading)<1e-12);assert.equal(right.noseSteer,0);
// The rudder-only revision links ground steering to the rudder command.
// A legacy bank input must not silently act as either aileron or nose steering.
const ground=initialFlight(),groundLeft=initialFlight(),legacyBank=initialFlight();
for(const s of [ground,groundLeft,legacyBank])s.speed=2;
for(let i=0;i<120;i++){
 stepFlight(ground,1/120,{power:300,rudder:15});
 stepFlight(groundLeft,1/120,{power:300,rudder:-15});
 stepFlight(legacyBank,1/120,{power:300,bank:15});
}
assert(!ground.airborne&&!ground.terminated,'steering fixture remains a valid ground run');
assert(ground.noseSteer>0&&ground.heading>0&&ground.x>0,'positive rudder steers right on the ground');
assert(groundLeft.noseSteer<0&&groundLeft.heading<0&&groundLeft.x<0,'negative rudder steers left on the ground');
assert(Math.abs(ground.heading+groundLeft.heading)<1e-12,'ground steering is sign-symmetric');
for(const s of [ground,groundLeft,legacyBank])assert.equal(s.bank,0);
assert.equal(legacyBank.noseSteer,0);assert.equal(legacyBank.heading,0);assert.equal(legacyBank.x,0);
const a=wingScreen({mass:100}),b=wingScreen({mass:200}),c=wingScreen({mass:100,wallMM:1.2}),free=wingScreen({mass:100,braced:false});
assert(Math.abs(a.rootMoment/(100*9.81*2*24/(3*Math.PI))-1)<.001);
assert(Math.abs(a.halfLift/(100*9.81)-1)<.001);assert(Math.abs(a.nodes[0].moment)<1e-8);assert(Math.abs(a.nodes[120].deflection)<1e-12);
assert(Math.abs(b.peakStress/a.peakStress-2)<1e-10);assert(c.peakStress<a.peakStress&&c.sparMass>a.sparMass);assert(free.peakStress>a.peakStress);assert.equal(free.wireTension,0);
const results={};
for(const layout of ['tractor','pusher']){
 const m=JSON.parse(readFileSync(new URL(`../reviews/${layout}-revJ-ledger.json`,import.meta.url)));results[layout]={};
 for(const p of Object.values(pilotProfiles)){const a=assessPilot(p,m.mass_properties),b=assessPilot(p,m.mass_properties,350,1/240);assert(Math.abs(a.mass-(m.flight_mass+p.mass-60+a.config.wireDelta))<1e-10);assert.equal(!!a.takeoff,!!b.takeoff);if(a.takeoff)assert(Math.abs(a.takeoff.distance-b.takeoff.distance)<1);results[layout][p.id]=a;}
 assert.equal(results[layout].untrained.takeoff,null);assert(results[layout].trained.levelPower>pilotProfiles.trained.cp);
}
writeFileSync(new URL('../reviews/revJ-flight-results.json',import.meta.url),JSON.stringify(results,null,2));
console.log('PASS: finite pilot work, CP cap, no false recovery, lift-gated takeoff, signed rudder/steering, beam equilibrium/scaling, both-layout pilot and timestep assessments.');
