import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {wheelDrive,initialFlight,stepFlight} from './flight-physics.mjs';
import {study,configuration,groundRun} from './design-study.mjs';
const results={};
for(const layout of ['pusher','tractor']){
 const m=JSON.parse(readFileSync(new URL(`../reviews/${layout}-revJ-ledger.json`,import.meta.url))),ledger=m.mass_properties,c=configuration({},ledger),sync=c.wheelDrive.ratio*c.wheelDrive.radius*c.cadence*2*Math.PI/60;
 assert.equal(c.mass,m.flight_mass+c.wireDelta);
 for(const speed of [0,.5,2,3,sync,sync+1])for(const power of [0,200,350,600])for(const normal of [0,10,900]){
  const d=wheelDrive(speed,power,normal,false,c),available=Math.max(0,power-7/(c.etaP*c.etaM));
  assert(Math.abs(d.input+d.propInput-available)<1e-8,'pedal power allocated once');
  assert(Math.abs(d.input-d.output-d.slipHeat-d.loss)<1e-8,'wheel branch energy balance');
  assert(d.force<=c.wheelDrive.traction_coefficient*c.wheelDrive.normal_fraction*normal+1e-9);
  assert(d.output<=d.input+1e-9);assert(d.slipHeat>=0);
  if(speed>=sync||power===0||normal===0)assert.equal(d.force,0);
 }
 assert.equal(wheelDrive(0,350,900,true,c).input,0);
 assert.equal(wheelDrive(0,350,900,false,configuration({wheelShare:0},ledger)).input,0);
 assert.equal(configuration({wheelShare:0},ledger).mass,c.mass,'opening clutch never removes hardware mass');
 assert.equal(groundRun({power:0},1/120,ledger).liftoff,null);
 const active=study({},ledger),off=study({wheelShare:0},ledger);
 assert.equal(active.level,off.level,'wheel drive cannot improve airborne required power');
 assert(Math.abs(active.cg.bounds[0]-c.cgBounds[0])<1e-10);
 const fine=groundRun({},1/240,ledger),coarse=groundRun({},1/60,ledger);
 assert(Math.abs(fine.liftoff.distance-coarse.liftoff.distance)<1);
 const f=initialFlight(false,c);for(let i=0;i<9000;i++)stepFlight(f,1/120,{power:350},c);
 assert(f.airborne);assert.equal(f.wheelForce,0);assert(f.clutchEnergy>0);
 results[layout]={mass:c.mass,empty:m.empty_mass,driveMass:ledger.drive_mass,cg:active.cg,levelPower:active.level,stall:active.stall,takeoffSpeed:active.speed,wheelMass:m.wheel_drive.mass,clutchOn:active.run,clutchOff:off.run,cutoffKmh:sync*3.6,normalFraction:c.wheelDrive.normal_fraction};
}
writeFileSync(new URL('../reviews/revJ-wheel-results.json',import.meta.url),JSON.stringify(results,null,2));
console.log('PASS: wheel-branch power conservation, slip loss, traction cap, cutoff, no airborne wheel force, fixed installed mass, zero power, CG and timestep convergence.');
console.table(Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{mass:v.mass,power:v.levelPower,clutchOn:v.clutchOn.liftoff.distance,clutchOff:v.clutchOff.liftoff.distance,slipJ:v.clutchOn.clutchEnergy}])));
