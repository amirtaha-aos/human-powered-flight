// Rev N: bounded point-mass integration with explicit quasi-steady controls.
// No pitch inertia, post-stall polar, aeroelasticity or measured stability derivatives.
import {aircraftLoads,netCLBounds,forceComponents} from './flight-loads.mjs';
import {rudderLoads} from './rudder-dynamics.mjs';
export const flightEnergy=(s,c=config)=>c.mass*(c.g*s.height+.5*(s.speed*s.speed+s.vz*s.vz));
export const config={mass:92,g:9.81,rho:1.225,area:19.070439978540,span:24,cd0:.014,e:.85,clmax:1.5,etaM:.95,etaP:.86,diameter:2.72,rolling:.02,referenceSpeed:31/3.6};
export function aero(speed,cl,bank=0,c=config){const q=.5*c.rho*speed*speed,k=1/(Math.PI*c.e*c.span*c.span/c.area);return {lift:q*c.area*cl,drag:q*c.area*(c.cd0+k*cl*cl),q};}
export function thrust(speed,power,c=config){if(power<=0)return 0;const P=Math.max(0,power*c.etaM),A=Math.PI*(c.diameter/2)**2;let lo=0,hi=100;for(let i=0;i<40;i++){const t=(lo+hi)/2;const ideal=t*(speed+Math.sqrt(speed*speed+2*t/(c.rho*A)))/2;if(ideal>P*.90)hi=t;else lo=t;}return Math.min((lo+hi)/2,speed>.01?P*c.etaP/speed:100);}
// A controlled slipping clutch permits finite launch torque at zero road speed.
// All wheel-branch input is removed from prop input; slip heat is accounted for.
export function wheelDrive(speed,power,normalLoad,airborne,c=config){
 const w=c.wheelDrive,available=Math.max(0,power-7/(c.etaM*c.etaP));
 if(!w?.installed||airborne||!w.share||available<=0)return {force:0,input:0,output:0,slipHeat:0,loss:0,propInput:available,cutoff:0,active:false};
 const cutoff=w.ratio*w.radius*(c.cadence??100)*2*Math.PI/60;
 const taper=Math.max(0,Math.min(1,(cutoff-Math.max(0,speed))/(.25*cutoff)));
 const input=available*w.share*taper;
 const force=Math.max(0,Math.min(input*w.efficiency/cutoff,w.traction_coefficient*w.normal_fraction*normalLoad));
 const output=force*Math.max(0,speed),loss=input*(1-w.efficiency),slipHeat=Math.max(0,input-loss-output);
 return {force,input,output,loss,slipHeat,propInput:available-input,cutoff,active:input>1e-8};
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function validateConfig(c){
 for(const key of ['mass','g','rho','area','span','clmax','etaM','etaP','diameter','e','referenceSpeed'])if(!Number.isFinite(c[key])||c[key]<=0)throw new RangeError('flight config: '+key);
 if(!Number.isFinite(c.cd0)||c.cd0<0||!Number.isFinite(c.rolling)||c.rolling<0)throw new RangeError('flight drag / rolling');
 if(c.etaM>1||c.etaP>1||c.e>1)throw new RangeError('flight efficiency');
 if(c.trimmed){
  for(const key of ['mac','tailArea','tailSpan','tailE','tailClmax'])if(!Number.isFinite(c[key])||c[key]<=0)throw new RangeError('trim config: '+key);
  for(const key of ['cg','cgZ','cm','wingX','tailX','wireDragArea'])if(!Number.isFinite(c[key]))throw new RangeError('trim config: '+key);
  if(c.tailX<=c.wingX||c.wireDragArea<0)throw new RangeError('trim geometry');
 }
}
export function initialFlight(airborne=false,c=config){
 validateConfig(c);
 const s={time:0,distance:0,x:0,z:-500,height:airborne?5:0,speed:airborne?c.referenceSpeed:0,airspeed:airborne?c.referenceSpeed:0,vz:0,heading:0,track:0,bank:0,pitch:0,elevator:0,elevatorTarget:0,airborne,landed:false,runwayOverrun:false,terminated:false,stopReason:null,envelopeExceeded:false,liftLimited:false,touchdownVz:null,cl:0,netCL:0,tailCL:0,thrust:0,drag:0,lift:0,wingLift:0,tailLift:0,wireDrag:0,power:0,wheelForce:0,wheelInput:0,wheelOutput:0,clutchHeat:0,clutchEnergy:0,wheelActive:false,propInput:0,rudder:0,noseSteer:0,yawRate:0,rotation:0,phase:airborne?'flight':'ready',sideslip:0,rudderDrag:0,pathAngle:0,propulsivePower:0,dragPower:0,excessPower:0,energyResidual:0};
 s.energy=flightEnergy(s,c);return s;
}
export function stepFlight(s,dt,inputs={},c=config){
 if(!Number.isFinite(dt)||dt<0||dt>1)throw new RangeError('flight dt must be 0..1 s');
 const u={power:350,bank:0,rudder:0,altitude:8,elevator:0,pitchMode:'assisted',...inputs};
 for(const key of ['power','bank','rudder','altitude','elevator'])if(!Number.isFinite(u[key]))throw new RangeError('flight input: '+key);
 if(!['manual','assisted'].includes(u.pitchMode))throw new RangeError('pitch mode');
 validateConfig(c);
 if(dt===0||s.terminated)return s;
 u.power=clamp(u.power,0,600);u.bank=clamp(u.bank,-20,20);u.rudder=clamp(u.rudder,-25,25);u.elevator=clamp(u.elevator,-20,20);u.altitude=clamp(u.altitude,0,50);
 // Consume the whole caller interval. Previous versions silently discarded dt > .025.
 const steps=Math.ceil(dt*120-1e-10),h=dt/steps;
 for(let i=0;i<steps&&!s.terminated;i++)integrate(s,h,u,c);
 return s;
}
function integrate(s,dt,{power,rudder,altitude,elevator,pitchMode},c){
 const W=c.mass*c.g,manual=pitchMode==='manual',v=Math.max(.05,Math.hypot(s.speed,s.vz)),q=.5*c.rho*v*v;
 const stall=c.stallSpeed??Math.sqrt(2*W/(c.rho*c.area*c.clmax)),rotationSpeed=(c.speedMargin??1.2)*stall;
 s.time+=dt;s.power=power;
 // Bank input is retained only for old callers; it cannot roll this aircraft.
 s.bank=0;
 const rotationCommand=!s.landed&&(manual?elevator>0:s.speed>=rotationSpeed)?1:0;
 s.rotation+=(rotationCommand-s.rotation)*(1-Math.exp(-1.5*dt));
 const commanded=clamp(rudder,-25,25)*Math.PI/180;
 s.rudder+=(commanded-s.rudder)*(1-Math.exp(-4*dt));
 const noseTarget=s.airborne?0:commanded*(28/25)/(1+(s.speed/4)**2);
 s.noseSteer+=(noseTarget-s.noseSteer)*(1-Math.exp(-4*dt));
 const neutralCL=s.airborne?(c.referenceCL??W/(.5*c.rho*c.referenceSpeed**2*c.area)):.85;
 const gain=5.7*.55,limit=20*Math.PI/180,gamma=Math.atan2(s.vz,Math.max(.001,s.speed));
 let requestedCL=.85+.4*s.rotation;
 const airDrive=wheelDrive(v,power,0,true,c),airThrust=thrust(v,airDrive.propInput,c);
 const lateral=rudderLoads(s,v,q,c),sideDrag=s.airborne?lateral.drag:0;
 const bounds=s.airborne?netCLBounds(v,airThrust,c):{min:0,max:c.clmax};
 if(s.airborne&&!manual){
  const levelCL=W/(q*c.area*Math.max(.2,Math.cos(s.bank)));
  const level=aircraftLoads(v,q*c.area*clamp(levelCL,bounds.min,bounds.max),airThrust,c);
  const excess=(airThrust-level.drag-sideDrag)*v/W;
  const targetVz=Math.min(clamp((altitude-s.height)*.15,-.6,.4),excess+(v-c.referenceSpeed)*.35);
  requestedCL=(W+c.mass*(targetVz-s.vz)*1.8-(airThrust-level.drag-sideDrag)*Math.sin(gamma))/(q*c.area*Math.max(.2,Math.cos(s.bank)*Math.cos(gamma)));
 }
 s.liftLimited=requestedCL>bounds.max;
 if(!manual)requestedCL=clamp(requestedCL,bounds.min+1e-6,bounds.max-1e-6);
 const target=manual?elevator*Math.PI/180:(requestedCL-neutralCL)/gain;
 s.elevatorTarget=clamp(target,-limit,limit);
 s.elevator+=(s.elevatorTarget-s.elevator)*(1-Math.exp(-dt/.18));
 let netCL=neutralCL+gain*s.elevator;
 if(!s.airborne)netCL=clamp(netCL,0,c.clmax);
 if(s.airborne&&!manual)netCL=clamp(netCL,bounds.min+1e-6,bounds.max-1e-6);
 let lift=q*c.area*netCL;
 // Before rotation the gear supports at least 15% W, matching the sizing ground run.
 if(!s.airborne&&s.rotation<.001)lift=Math.min(lift,.85*W);
 let drive=wheelDrive(s.speed,power,Math.max(0,W-lift),s.airborne,c),t=thrust(v,drive.propInput,c);
 let loads=aircraftLoads(v,lift,t,s.airborne?c:{...c,trimmed:false});
 // Speed alone is insufficient. This is a force-based transition; pitch rotation is not solved.
 if(!s.airborne&&s.speed>=rotationSpeed&&lift>=W){
  const airborneLoads=aircraftLoads(v,lift,t,c);
  if(airborneLoads.valid){s.airborne=true;s.vz=0;drive=airDrive;t=airThrust;loads=aircraftLoads(v,lift,t,c);}
 }
 if(s.airborne&&(!loads.valid||!lateral.valid||Math.abs(gamma)>20*Math.PI/180||bounds.min>bounds.max)){
  s.envelopeExceeded=true;s.terminated=true;s.stopReason=!lateral.valid?'lateral-envelope':'aero-envelope';s.phase='envelope';
  s.cl=loads.cl;s.netCL=lift/(q*c.area);s.tailCL=loads.tailCL;return;
 }
 const totalDrag=loads.drag+sideDrag;
 const force=forceComponents(lift,totalDrag,t,gamma,s.bank),friction=s.airborne?0:c.rolling*Math.max(0,W-lift);
 const ax=(force.horizontal+drive.force-friction)/c.mass,az=(force.vertical-W)/c.mass;
 const oldSpeed=s.speed,oldVz=s.vz,oldTrack=s.track,oldEnergy=flightEnergy(s,c),wasAirborne=s.airborne;
 s.speed=Math.max(0,s.speed+ax*dt);
 if(s.airborne){
  s.vz+=az*dt;s.height+=(oldVz+s.vz)*.5*dt;
  s.yawRate+=lateral.moment/lateral.inertia*dt;
  s.track+=lateral.force*Math.cos(lateral.beta)/(c.mass*Math.max(1,s.speed))*dt;
 }else{
  const wb=(c.wheelDrive?.rear_x??2.2)-(c.wheelDrive?.front_x??1.1);
  const requested=s.speed*Math.tan(s.noseSteer)/wb,grip=.5*c.g*Math.max(0,1-lift/W)/Math.max(.2,s.speed);
  s.yawRate=clamp(requested,-grip,grip);
 }
 s.heading+=s.yawRate*dt;
 if(!s.airborne)s.track=s.heading;
 const travel=(oldSpeed+s.speed)*.5*dt,heading=(oldTrack+s.track)/2;
 s.distance+=travel;s.x+=Math.sin(heading)*travel;s.z+=Math.cos(heading)*travel;
 if(s.airborne&&s.height<=0&&s.vz<0){s.touchdownVz=s.vz;s.height=0;s.vz=0;s.bank=0;s.airborne=false;s.landed=true;s.terminated=true;s.stopReason='ground-contact';}
 if(!s.terminated&&!s.airborne&&(Math.abs(s.x)+.65>22.5||s.z>690||s.z< -690)){s.runwayOverrun=true;s.terminated=true;s.stopReason='runway';}
 s.phase=s.envelopeExceeded?'envelope':s.runwayOverrun?'runway':s.landed?'landed':s.airborne?(s.vz>.005?'climb':s.vz<-.005?'descent':'flight'):s.rotation>.01?'rotation':drive.active?'wheel':'roll';
 s.wheelForce=s.airborne?0:drive.force;s.wheelInput=drive.input;s.wheelOutput=drive.output;s.clutchHeat=drive.slipHeat;s.clutchEnergy+=drive.slipHeat*dt;s.wheelActive=!s.airborne&&drive.active;s.propInput=drive.propInput;
 s.netCL=lift/(q*c.area);s.cl=loads.cl;s.tailCL=loads.tailCL;s.wingLift=loads.wingLift;s.tailLift=loads.tailLift;s.wireDrag=loads.wireDrag;
 s.thrust=t;s.drag=totalDrag;s.lift=lift;s.airspeed=Math.hypot(s.speed,s.vz);
 s.rudderDrag=sideDrag;s.sideslip=s.track-s.heading;
 s.propulsivePower=t*v;s.dragPower=totalDrag*v;s.excessPower=s.propulsivePower-s.dragPower;
 s.energy=flightEnergy(s,c);s.pathAngle=Math.atan2(s.vz,Math.max(.001,s.speed));
 // Independent translational-energy ledger; ground impact is a terminal event.
 if(wasAirborne&&!s.landed)s.energyResidual+=s.energy-oldEnergy-s.excessPower*dt;
 // Visual pitch only: a wing lift-slope approximation, not an integrated pitch state.
 s.pitch=s.airborne?s.pathAngle+(loads.cl-.3)/5.7:.08*s.rotation;
}
