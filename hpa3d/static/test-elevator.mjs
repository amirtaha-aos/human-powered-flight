import assert from 'node:assert/strict';
import {initialFlight,stepFlight} from './flight-physics.mjs';
const run=(deg,dt=1/120)=>{let f=initialFlight(true);for(let i=0;i<Math.round(.5/dt);i++)stepFlight(f,dt,{power:280,elevator:deg,pitchMode:'manual'});return f;};
const up=run(8),down=run(-8),neutral=run(0);
assert(up.lift>neutral.lift&&neutral.lift>down.lift);
assert(up.vz>neutral.vz&&neutral.vz>down.vz);
assert(up.pitch>down.pitch);
assert(Math.abs(run(80).elevator)<20*Math.PI/180);
assert(Math.abs(run(8,1/240).height-run(8,1/60).height)<.015);
// Manual input must not be overridden by target-altitude control.
const a=initialFlight(true),b=initialFlight(true);
for(let i=0;i<120;i++){stepFlight(a,1/120,{elevator:4,pitchMode:'manual',altitude:0});stepFlight(b,1/120,{elevator:4,pitchMode:'manual',altitude:20});}
assert.equal(a.height,b.height);assert.equal(a.elevator,b.elevator);
console.log('Elevator: response sign, trajectory, limit, timestep and altitude-controller independence passed.');
import fs from 'node:fs';
import {evaluate,fullStudy} from './flight-sizing.mjs';
const ledger=JSON.parse(fs.readFileSync(new URL('../../output/hpa_free_site/dist/models/pusher.json',import.meta.url))).mass_properties;
const short=evaluate(ledger,{area:19.070439978540,currentPointedTip:true}),long=evaluate(ledger,{area:19.070439978540,currentPointedTip:true,cruiseSeconds:3600});
assert(Math.abs(short.reserveAfterMission-long.reserveAfterMission-(short.op.best.power-301)*3000)<1e-6);
const study=fullStudy(ledger,{speedMargin:1.3,cruiseSeconds:1800});
for(const result of [study.baseline,study.candidate,study.structural]){assert.equal(result.c.speedMargin,1.3);assert.equal(result.c.cruiseSeconds,1800);assert(result.op.best.v>=1.3*result.op.stall-1e-9);}
assert.throws(()=>evaluate(ledger,{speedMargin:.9}),RangeError);
console.log('Sizing: shared speed margin, diagnostic duration and invalid-input checks passed on Rev M mass ledger.');
