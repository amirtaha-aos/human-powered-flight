// Reproduce the bounded geometry/brace screening study. No global optimum claim.
import fs from 'node:fs';
import {evaluate} from '../static/flight-sizing.mjs';
const ledger=JSON.parse(fs.readFileSync(new URL('../../output/hpa_free_site/dist/models/pusher.json',import.meta.url))).mass_properties;
const rows=[];
function sample(span,area,wallMM,cableDiameterMM,f){const inputs={span,area,wallMM,cableDiameterMM,braceFractions:[f],currentPointedTip:true};const r=evaluate(ledger,inputs);rows.push({...inputs,mass:r.c.mass,power:r.op.best?.power,stressMPa:r.stresses.combinedMPa,deflection:r.stresses.deflection,nominalStaticMargin:r.staticMargin,screen:r.gates.structureScreen,flightReady:false});}
for(const span of [24,26,28,30,32])for(const area of [19.07043997854,22,24,26,28])for(const wall of [.6,.8,1,1.2])for(const cable of [2.5,3,3.5])for(const fraction of [.5,.55,.6,.65,.7])sample(span,area,wall,cable,fraction);
for(const span of [32,34,36])for(const area of [28,30,32,34,36])for(const wall of [.6,.7,.8])for(const cable of [3.5,4,4.5])for(const fraction of [.6,.625,.65])sample(span,area,wall,cable,fraction);
fs.writeFileSync(new URL('./revO/bounded-search.json',import.meta.url),JSON.stringify({evaluations:rows.length,selection:'32 m / 28 m2 / 0.8 mm / 3.5 mm / 0.65 semi-span: an improvement candidate with more nominal static margin than the slightly lower-power 32 m / 30 m2 case. Unlocated CG uncertainty remains unresolved.',rows},null,2));console.log('Saved',rows.length,'screening evaluations.');
