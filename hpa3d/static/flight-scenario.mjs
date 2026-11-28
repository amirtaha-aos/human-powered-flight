import {parameters} from './design-inputs.mjs';
import {sizingConfig,operatingPoint,trimAt} from './flight-sizing.mjs';
import {pilotProfiles} from './pilot-physiology.mjs';

// Airport physics uses the same mass, CG, wire drag and trimmed loads as Flight sizing.
// Optional Design study changes remain explicit hypothetical component allowances.
export function flightConfiguration(values={},ledger,profileId='trained') {
 const profile=pilotProfiles[profileId];if(!profile)throw new RangeError('pilot profile');
 const refinement=ledger.refinement,wingReference=refinement?.wingMass??12;if(refinement)ledger=ledger.reference_ledger;
 const s=parameters({pilot:profile.mass,wingMass:wingReference,...values}),cent=ledger.study_centroids;
 const deltas=[[s.propMass-1.3,cent.propeller],[s.controlsMass-.8,cent.controls],[s.wingMass-wingReference,refinement?1.6+(cent.wing-1.6)*refinement.chordScale:cent.wing],[s.wingletMass,1.6]];
 const dm=deltas.reduce((a,[m])=>a+m,0),moment=deltas.reduce((a,[m,x])=>a+m*x,ledger.known_mass*ledger.known_cg[0]);
 const zMoment=ledger.known_cg[2]*ledger.known_mass+(s.propMass-1.3)*1.85+(s.controlsMass-.8)*1.19+(s.wingMass-wingReference+s.wingletMass)*2;
 const adjusted={...ledger,total_target:ledger.total_target+dm,known_mass:ledger.known_mass+dm,known_cg:[moment/(ledger.known_mass+dm),ledger.known_cg[1],zMoment/(ledger.known_mass+dm)]};
 const c=sizingConfig(adjusted,{pilot:profileId,pilotMass:s.pilot,area:19.070439978540,currentPointedTip:true,...refinement?.parameters,etaP:s.etaP,etaM:s.etaM,diameter:s.diameter,cd0:s.cd0,e:s.e});
 c.wingMass=s.wingMass;c.wingMassOverride=s.wingMass-wingReference;
 c.rolling=s.rolling;c.cadence=s.cadence;c.wheelDrive={...c.wheelDrive,share:s.wheelShare};c.trimmed=true;
 const op=operatingPoint(c);if(!op.best)throw new RangeError('no valid reference trim');
 c.referenceSpeed=op.best.v;c.stallSpeed=op.stall;c.referencePower=op.best.power;c.referenceCL=c.mass*c.g/(.5*c.rho*c.referenceSpeed**2*c.area);
 c.modelRevision='O-rudder-energy';c.lateralControl='rudder-only';
 c.controlModel='quasi-steady elevator; estimated yaw/sideslip; no ailerons or validated yaw-roll coupling';
 return c;
}

export function levelPower(c){return trimAt(c.referenceSpeed,c).power;}
