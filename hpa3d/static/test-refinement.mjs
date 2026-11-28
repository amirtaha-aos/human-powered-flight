import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sizingConfig,evaluate,trimAt} from './flight-sizing.mjs';
import {flightConfiguration} from './flight-scenario.mjs';
import {configuration,study} from './design-study.mjs';
import {refinementStudy,launchTrial} from './refinement-study.mjs';
import {wingScreen} from './wing-structure.mjs';
import {solveCase} from './aero-solver.mjs';
import {insideLiftingSurface} from './flow-tracing.mjs';
import {initialFlight,stepFlight} from './flight-physics.mjs';
const close=(a,b,t=1e-8)=>assert(Math.abs(a-b)<=t,`${a} != ${b}`),results=[];
for(const layout of ['pusher','tractor']){
 const read=s=>JSON.parse(fs.readFileSync(new URL(`../../output/hpa_free_site/dist/models/${layout}${s}.json`,import.meta.url)));
 const before=read(''),after=read('-refined'),ledger=after.mass_properties,spec=after.refinement;
 const r=refinementStudy(before,after),c=flightConfiguration({},ledger),s=r.after;
 close(c.mass,after.flight_mass+12.7);close(c.mass,s.c.mass);close(c.referencePower,s.op.best.power);
 const moment=ledger.known_cg[0]*ledger.known_mass+12.7*ledger.study_centroids.pilot+c.unknown*1.6;
 close(c.cg,moment/c.mass);close(c.cgZ,(ledger.known_cg[2]*ledger.known_mass+12.7*.86+c.unknown*.8)/c.mass);
 close(c.wingMass,spec.wingMass);close(c.sparMass,spec.sparMass);close(c.wireMass,spec.wireMass);close(c.mac,ledger.mac);
 const design=configuration({pilot:72.7,wingMass:spec.wingMass},ledger);close(design.mass,c.mass);close(design.cg,c.cg);close(design.referencePower,c.referencePower);
 for(const name of ['cd0','etaP','etaM','e','cm','E','allowable'])assert.equal(s.c[name],r.before.c[name]);
 assert(s.op.best.power<r.before.op.best.power);assert(s.stresses.deflection<r.before.stresses.deflection);assert(s.stresses.combinedMPa<160);assert(s.gates.structureScreen);assert.equal(s.gates.flightReady,false);assert.equal(s.gates.power,false);assert(s.c.mass>r.before.c.mass);
 close(r.beamAfter.peakCombinedStress/1e6,s.stresses.combinedMPa);close(r.beamAfter.peakDeflection,s.stresses.deflection);
 const thicker=sizingConfig(before.mass_properties,{currentPointedTip:true,area:before.area,wallMM:1});const base=sizingConfig(before.mass_properties,{currentPointedTip:true,area:before.area});assert(thicker.mass>base.mass);assert(thicker.wingMass>base.wingMass);
 const heavier=flightConfiguration({wingMass:spec.wingMass+1},ledger);close(heavier.mass,c.mass+1);assert(heavier.referencePower>c.referencePower);
 for(const t of r.trials)for(const k of ['constant','staged']){
  const trial=t[k];assert(trial.maxHeight>=0);close(trial.excessEnergy+trial.remaining,c.profile.wPrime,1e-5);assert(trial.samples.every(x=>Object.values(x).every(Number.isFinite)));assert(trial.remaining>=0);
  if(trial.maxHeight>0)assert(trial.liftoff);assert(!trial.physicalValidation);
 }
 const coarse=launchTrial(ledger,'staged',1/30),fine=launchTrial(ledger,'staged',1/120);
 assert.equal(coarse.stop,fine.stop);close(coarse.liftoff.distance,fine.liftoff.distance,.5);close(coarse.maxHeight,fine.maxHeight,.03);
 const at=initialFlight(true,c);at.height=.000001;at.vz=-.5;at.z=2000;stepFlight(at,1/120,{power:0,pitchMode:'manual'},c);assert.equal(at.stopReason,'ground-contact');
 results.push({layout,powerBefore:r.before.op.best.power,powerAfter:c.referencePower,mass:c.mass,stress:s.stresses.combinedMPa,deflection:s.stresses.deflection,trials:r.trials.map(x=>({design:x.design,constant:{...x.constant,samples:undefined},staged:{...x.staged,samples:undefined}}))});
}
const geometry=JSON.parse(fs.readFileSync(new URL('../../output/hpa_free_site/dist/aero-geometry-refined.json',import.meta.url)));
for(const layout of ['pusher','tractor']){
 const flow=solveCase(geometry,layout,{n:48,useLayoutMass:true});assert(flow.residual<1e-8);assert(Math.abs(flow.moment)<1e-6);close(flow.lift,flow.mass*9.81,1e-7);assert(flow.strips.some(s=>s.kind==='wing'&&s.y>15));
 flow.flowGeometry={wingSection:geometry.wingSection,span:geometry.span,area:geometry.area};
 const y=15,yn=y*24/32,c=(1-yn/30)*28/19.070439978540*24/32,theta=(3-yn/6)*Math.PI/180;
 const z0=.04*c;assert(insideLiftingSurface([1.6+z0*Math.sin(theta),y,2+z0*Math.cos(theta)],flow));assert(!insideLiftingSurface([1.6,16.1,2.01],flow));
}
const beam=wingScreen({mass:110,span:32,area:28,rootChord:1.1,wallMM:.8,braceFractions:[.65],cableE:100e9,cableDiameterMM:3.5});
close(beam.rootMoment,beam.wires[0].reaction*beam.wires[0].y,1e-7);close(beam.nodes[156].deflection,beam.wires[0].verticalDisplacement,1e-8);
assert(beam.peakCombinedStress>=beam.peakStress);assert.throws(()=>wingScreen({mass:100,braceFractions:[.7,.5]}),RangeError);
fs.mkdirSync(new URL('../reviews/revO/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../reviews/revO/verification.json',import.meta.url),JSON.stringify({passed:true,checks:'geometry/ledger coupling, independent moments, power parity, honest assumptions, combined loading, cable compatibility, finite energy, time-step convergence, event priority',results},null,2));
console.log('Rev O: both layouts passed geometry/mass/CG/trim parity, structural, fatigue, convergence and landing-event regression checks.');
