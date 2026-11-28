import {flightConfiguration} from './flight-scenario.mjs';
import {initialFlight,stepFlight} from './flight-physics.mjs';
import {initialPilot,stepPilot} from './pilot-physiology.mjs';
export function assessPilot(profile,ledger,requested=350,dt=1/120){
 const c=flightConfiguration({pilot:profile.mass,power:requested},ledger,profile.id),f=initialFlight(false,c),p=initialPilot(profile);let takeoff=null;
 for(let t=0;t<180;t+=dt){const power=stepPilot(p,dt,requested,profile);stepFlight(f,dt,{power},c);if(f.airborne){takeoff={time:f.time,distance:f.distance,speed:f.speed,remaining:p.remaining};break;}if(f.terminated)break;}
 const vs=c.stallSpeed;
 return {profile:profile.id,mass:c.mass,cp:profile.cp,wPrime:profile.wPrime,requested,vs,rotation:1.2*vs,takeoff,levelPower:c.referencePower,timeAtRequested:requested>profile.cp?profile.wPrime/(requested-profile.cp):null,stop:takeoff?'liftoff':f.stopReason??'180s timeout',config:c};
}
