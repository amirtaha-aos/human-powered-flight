import {config as c,initialFlight,stepFlight,aero} from './static/flight-physics.mjs';
import {writeFileSync} from 'node:fs';
const baseline={...c};
function evaluate(label,overrides){Object.assign(c,baseline,overrides);const W=c.mass*c.g,Vs=Math.sqrt(2*W/(c.rho*c.area*c.clmax)),V=1.2*Vs,cl=W/(.5*c.rho*V*V*c.area),drag=aero(V,cl).drag;const level=(drag*V+7)/(c.etaM*c.etaP);const roll=[];
for(const power of (Object.keys(overrides).length ? [] : [250,280,300,350,400])){const s=initialFlight();let liftOff=null;for(let i=0;i<120*300;i++){stepFlight(s,1/120,{power});if(s.airborne&&!liftOff)liftOff={time_s:s.time,distance_m:s.distance,speed_kmh:s.speed*3.6};if(s.runwayOverrun)break;}roll.push({power_W:power,liftOff,final_height_m:s.height,runwayOverrun:s.runwayOverrun});}
return {label,assumptions:{...c},stall_kmh:Vs*3.6,takeoff_kmh:V*3.6,level_pedal_W:level,climb_point1ms_W:level+W*.1/(c.etaM*c.etaP),roll};}
const result=[evaluate('Current optimistic reference',{}),evaluate('Lower propeller efficiency',{etaP:.70}),evaluate('Higher drag',{cd0:.020}),evaluate('80 kg pilot',{mass:112}),evaluate('Proposed mass and drag targets, not implemented',{mass:85,cd0:.012,etaP:.82})];
Object.assign(c,baseline);writeFileSync(new URL('./takeoff_review.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
