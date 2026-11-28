import {readFileSync,writeFileSync} from 'node:fs';
import {config} from '../static/flight-physics.mjs';
import {requiredPower} from '../static/design-study.mjs';
const file=new URL('./compare_prop_positions.json',import.meta.url),r=JSON.parse(readFileSync(file));
function p(mass,etaM=.95,etaP=.86){const c={...config,mass,etaM,etaP};const speed=1.2*Math.sqrt(2*mass*c.g/(c.rho*c.area*c.clmax));return requiredPower(speed,c);}
r.baseline_pedal_W=p(92);
for(const c of r.cases){c.pedal_W_same_efficiencies=p(c.mass_kg);c.saving_W=r.baseline_pedal_W-c.pedal_W_same_efficiencies;let lo=.4,hi=.95;for(let i=0;i<45;i++){const e=(lo+hi)/2;if(p(c.mass_kg,.95,e)>r.baseline_pedal_W)lo=e;else hi=e;}c.break_even_etaP=(lo+hi)/2;}
writeFileSync(file,JSON.stringify(r,null,2));console.table(r.cases);
