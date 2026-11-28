import {evaluate,maximumCD0,trimAt} from './flight-sizing.mjs';
import {wingScreen} from './wing-structure.mjs';
import {flightConfiguration} from './flight-scenario.mjs';
import {initialFlight,stepFlight} from './flight-physics.mjs';
import {initialPilot,stepPilot} from './pilot-physiology.mjs';

// A finite-reserve simulation, not a flight trial. No W-prime recovery is credited.
export function launchTrial(ledger,policy='staged',dt=1/60,horizon=900){
 if(!Number.isFinite(horizon)||horizon<=0||horizon>14400||!['staged','constant350'].includes(policy)||!Number.isFinite(dt)||dt<=0||dt>.1)throw new RangeError('launch trial input');
 const c=flightConfiguration({},ledger),p=initialPilot(c.profile),f=initialFlight(false,c),samples=[];
 let liftoff=null,reached5=null,maxHeight=0,exhaustion=null,excessEnergy=0;
 while(f.time<horizon-1e-8&&!f.terminated){
  const requested=policy==='constant350'?350:!liftoff?450:!reached5?Math.min(600,c.referencePower+60):c.referencePower+3;
  const h=Math.min(dt,horizon-f.time),power=stepPilot(p,h,requested,c.profile);stepFlight(f,h,{power,altitude:5,bank:0,rudder:0,pitchMode:'assisted'},c);
  excessEnergy+=Math.max(0,power-c.profile.cp)*h;
  if(f.airborne&&!liftoff)liftoff={time:f.time,distance:f.distance,remaining:p.remaining};
  if(f.height>=4.9&&!reached5)reached5={time:f.time,distance:f.distance,remaining:p.remaining};
  if(p.exhausted&&exhaustion===null)exhaustion=f.time;
  maxHeight=Math.max(maxHeight,f.height);
  if(!samples.length||f.time-samples.at(-1).t>=1-1e-8)samples.push({t:f.time,h:f.height,x:f.distance,v:f.speed,power,requested,reserve:p.remaining});
 }
 samples.push({t:f.time,h:f.height,x:f.distance,v:f.speed,power:p.delivered,reserve:p.remaining});
 return {policy,excessEnergy,liftoff,reached5,maxHeight,exhaustion,remaining:p.remaining,stop:f.stopReason??'horizon',time:f.time,distance:f.distance,samples,finiteReserve:true,physicalValidation:false};
}
function beam(r){const c=r.c,limit=trimAt(r.op.best.v*Math.sqrt(c.loadFactor),c,c.loadFactor);return wingScreen({mass:limit.wingLift/(c.g*c.loadFactor),n:c.loadFactor,span:c.span,area:c.area,rootChord:c.rootChord,wallMM:c.wallMM,braceFractions:c.braceFractions,cableDiameterMM:c.cableDiameterMM,cableE:c.cableE,E:c.E,allowable:c.allowable});}
export function refinementStudy(baseline,refined){
 const before=evaluate(baseline.mass_properties,{area:baseline.area,currentPointedTip:true});
 const after=evaluate(refined.mass_properties);
 // Recompute at the same load-factor trim point as evaluate (thrust moment scales too).
 const b=beam(before),a=beam(after);
 const trials=[baseline,refined].map(m=>({design:m.refinement?'refined':'baseline',constant:launchTrial(m.mass_properties,'constant350'),staged:launchTrial(m.mass_properties)}));
 const sensitivity=[['nominal',{}],['drag20',{cd0:.0168}],['prop75',{etaP:.75}],['density',{rho:1.06}],['heavy',{pilotMass:77.7}],['forward',{unknownX:0}],['aft',{unknownX:7.75}]].map(([id,changes])=>{const r=evaluate(refined.mass_properties,changes);return {id,power:r.op.best?.power,mass:r.c.mass,staticMargin:r.staticMargin,stress:r.stresses.combinedMPa,deflection:r.stresses.deflection,screen:r.gates.structureScreen};});
 return {revision:'O',layout:refined.layout,before,after,beamBefore:b,beamAfter:a,trials,sensitivity,requiredCP:after.op.best.power/.9,targetCD0:maximumCD0(after.c,.9*after.c.profile.cp),status:'unvalidated_concept',sources:['https://ntrs.nasa.gov/citations/19890001519','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/induced-drag-coefficient/','https://doi.org/10.1007/s00421-020-04459-6']};
}
