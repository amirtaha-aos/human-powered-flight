// Read-only review of the existing aircraft and simulator, not a design update.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {flightConfiguration} from '../../static/flight-scenario.mjs';
import {trimAt,operatingPoint,rotationRun,maximumCD0} from '../../static/flight-sizing.mjs';
import {initialFlight,stepFlight} from '../../static/flight-physics.mjs';
import {initialPilot,stepPilot} from '../../static/pilot-physiology.mjs';
const dir=new URL('./',import.meta.url);
const geometry=JSON.parse(fs.readFileSync(new URL('geometry.json',dir)));
const model=id=>JSON.parse(fs.readFileSync(new URL('../../../output/hpa_free_site/dist/models/'+id+'.json',import.meta.url)));
const point=(c,factor=1.2,climb=0)=>{
 const op=operatingPoint(c),t=trimAt(op.stall*factor,c,1,climb);
 return {speed_ms:t.v,speed_kmh:t.v*3.6,pedal_W:t.power,stall_kmh:op.stall*3.6,wing_CL:t.cl,tail_CL:t.tailCL,drag_N:t.drag,thrust_N:t.thrust,valid:t.valid,climb_ms:climb};
};
const configs={};
for(const id of ['pusher-refined','tractor-refined','pusher','tractor'])configs[id]=flightConfiguration({},model(id).mass_properties);
const c=configs['pusher-refined'];
assert(Math.abs(c.span-geometry.span)<1e-9);
assert(Math.abs(c.area-geometry.numericalArea)<2e-6);
assert(Math.abs(c.mac-geometry.mac)<1e-9);
const base=point(c),trim=trimAt(base.speed_ms,c);
assert(Math.abs(trim.forceResidual)<1e-8&&Math.abs(trim.momentResidual)<1e-7);
const comparisons=Object.entries(configs).map(([id,c])=>({id,span_m:c.span,area_m2:c.area,mass_kg:c.mass,CGx_m:c.cg,CGz_m:c.cgZ,...point(c)}));
const sensitivities=[['base',c],['density_1.06',{...c,rho:1.06}],['CLmax_1.2',{...c,clmax:1.2}],['CD0_plus_20_percent',{...c,cd0:c.cd0*1.2}],['prop_0.75_drive_0.90',{...c,etaP:.75,etaM:.90}],['pilot_60kg_same_CP_hypothetical',flightConfiguration({pilot:60},model('pusher-refined').mass_properties)],['untrained_research_profile',flightConfiguration({},model('pusher-refined').mass_properties,'untrained')]].map(([id,v])=>({id,mass_kg:v.mass,CP_W:v.profile.cp,...point(v)}));
const ground=[];
for(const requested of [271,301,350,500]){
 const run=rotationRun({...c,requested},c.stallSpeed*1.2);
 const pilot=initialPilot(c.profile),s=initialFlight(false,c);
 let liftOff=null,maxHeight=0;
 while(s.time<240&&!s.terminated){
  const actual=stepPilot(pilot,.025,requested,c.profile);
  stepFlight(s,.025,{power:actual,altitude:8,pitchMode:'assisted'},c);
  maxHeight=Math.max(maxHeight,s.height);
  if(s.airborne&&!liftOff)liftOff={time_s:s.time,distance_m:s.distance,speed_ms:s.speed,reserve_J:pilot.remaining};
 }
 ground.push({requested_W:requested,sizing_ground_run:{reached:run.reached,time_s:run.time,distance_m:run.distance,speed_ms:run.speed,reserve_J:run.reserve,stop:run.stop},airport_simulator:{liftOff,maxHeight_m:maxHeight,final_time_s:s.time,final_speed_ms:s.speed,final_height_m:s.height,final_vz_ms:s.vz,final_power_W:s.power,reserve_J:pilot.remaining,stop:s.stopReason??'240-second horizon',energy_residual_J:s.energyResidual}});
}
// A controlled descent at constant horizontal speed, from the same quasi-steady
// trim approximation. This is not a validated approach or flare model.
const descent=(v)=>{
 let lo=-1,hi=0;
 for(let n=0;n<45;n++){
  const sink=(lo+hi)/2,t=trimAt(v,c,1,sink);
  if(t.thrust>0)hi=sink;else lo=sink;
 }
 const sink=(lo+hi)/2,t=trimAt(v,c,1,sink);
 return {speed_kmh:v*3.6,sink_ms:sink,glide_ratio:v/-sink,wing_CL:t.cl,tail_CL:t.tailCL,valid:t.valid,note:'Small-angle zero-thrust estimate; no windmilling propeller increment, ground effect, flare or touchdown model.'};
};
const curve=[];
for(let v=c.stallSpeed;v<=12;v+=.025){const t=trimAt(v,c);curve.push({speed_ms:v,speed_kmh:v*3.6,pedal_W:t.power,valid:t.valid});}
const levelAtPower=[270.9,301].map(power=>{
 let lo=c.stallSpeed,hi=12;
 for(let n=0;n<40;n++){const v=(lo+hi)/2;if(trimAt(v,c).power>power)hi=v;else lo=v;}
 const v=(lo+hi)/2;return {power_W:power,speed_kmh:v*3.6,Vs_factor:v/c.stallSpeed,note:'Mathematical level trim; below the current 1.2 Vs margin, not an approved cruise setting.'};
});
const reynolds=geometry.stations.map(s=>({...s,Re:c.rho*c.referenceSpeed*s.chord_m/1.81e-5}));
const sourceFiles=['flight-sizing.mjs','flight-scenario.mjs','flight-physics.mjs','flight-loads.mjs','pilot-physiology.mjs','model-source.js','flight-sizing-ui.js'];
const sourceHashes=Object.fromEntries(sourceFiles.map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../../static/'+name,import.meta.url))).digest('hex')]));
const result={date:'2026-10-24',scope:'Existing model review only; not a real-flight prediction or modification.',geometry,assumptions:{rho:c.rho,pilot_kg:c.profile.mass,CP_W:c.profile.cp,Wprime_J:c.profile.wPrime,mass_kg:c.mass,header_mass_60kg_pilot:model('pusher-refined').flight_mass,CD0:c.cd0,CLmax:c.clmax,Cm:c.cm,e:c.e,etaProp:c.etaP,etaDrive:c.etaM,wireDragArea_m2:c.wireDragArea,wingLoading_kg_m2:c.mass/c.area,wingLoading_N_m2:c.mass*c.g/c.area},comparisons,phases:[1,1.1,1.2,1.3].map(f=>({factor_Vs:f,...point(c,f)})),climbs:[.05,.1,.2].map(r=>point(c,1.2,r)),descent:[1.2,1.3].map(f=>descent(f*c.stallSpeed)),reynolds,ground,sensitivities,targets:{CP_W:c.profile.cp,with10percentMargin_W:.9*c.profile.cp,reductionToCP_percent:100*(1-c.profile.cp/base.pedal_W),reductionToMargin_percent:100*(1-.9*c.profile.cp/base.pedal_W),maxCD0For90percentCP:maximumCD0(c,.9*c.profile.cp)},curve,sourceHashes};
fs.writeFileSync(new URL('results.json',dir),JSON.stringify(result,null,2));
result.levelAtPower=levelAtPower;
fs.writeFileSync(new URL('results.json',dir),JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,geometry:undefined,reynolds:undefined,curve:undefined,sourceHashes:undefined},null,2));
