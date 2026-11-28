import assert from 'node:assert/strict';
import fs from 'node:fs';
import {evaluateMission,elasticTwist,reportPayload} from './endurance.mjs';
const get=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url)));
const data=get('./endurance-data.json');
const prior=get('../../simulation/hpa-endurance-20261017/results/missions.json');
const candidate=get('../../simulation/hpa-endurance-20261017/results/combined-candidate.json');
const close=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
let comparisons=0;
for(const id of ['base','torsionG10','torsionG5'])for(const cp of [266,301,336])for(const drop of [0,.05,.1]){
 const result=evaluateMission(data,id,{cp,drop});const python=prior.find(r=>r.id===id&&r.CP===cp&&r.cpDropAt60min===drop&&r.assist);
 close(result.airborneSeconds,python.airborneSeconds,.26);close(result.remaining,python.remaining,1e-5);assert.equal(result.physicalValidation,false);comparisons++;
}
for(const drop of [0,.05,.1]){const result=evaluateMission(data,'endurance30',{drop});const python=candidate.missions.find(m=>m.cpDropAt60min===drop);close(result.airborneSeconds,python.airborneSeconds,.26);close(result.remaining,python.remaining,1e-5);comparisons++;}
const standard=evaluateMission(data);assert(standard.targetMet);close(standard.airborneSeconds/60,41.74722701784345,.005);assert(standard.targetReserve>standard.floor);
const fine=evaluateMission(data,'endurance30',{dt:.125});close(fine.airborneSeconds,standard.airborneSeconds,.26);
const censored=evaluateMission(data,'endurance30',{drop:0});assert.equal(censored.stage,'horizon');assert(censored.targetMet);
const weak=evaluateMission(data,'endurance30',{cp:200,wPrime:5000});assert(['reserve_on_ground','reserve_during_climb'].includes(weak.stage));assert(!weak.targetMet);
for(const input of [{cp:NaN},{cp:0},{wPrime:0},{drop:.2},{targetMinutes:0},{dt:0},{horizon:Infinity}])assert.throws(()=>evaluateMission(data,'endurance30',input),RangeError);
assert.throws(()=>evaluateMission(data,'tractor'),RangeError);
const clone=JSON.stringify(data);evaluateMission(data,'base');assert.equal(JSON.stringify(data),clone);
const twist=data.cases.at(-1).twist;const root=[0,2.1,2.5];assert.deepEqual(elasticTwist(root,twist),root);const point=[10,2.07,2.6];assert.deepEqual(elasticTwist(point,twist,false),point);
const t=elasticTwist(point,twist);assert(t.every(Number.isFinite));close(t[0],point[0]);const mirror=elasticTwist([-10,point[1],point[2]],twist);close(mirror[1],t[1]);close(mirror[2],t[2]);
const payload=reportPayload(data,standard);assert.equal(payload.mission.physicalValidation,false);assert.equal(payload.case.massReduction,4);assert(payload.sourceHashes['combined-candidate.json']);assert.equal(payload.conditions.pilotMass,72.7);
console.log(`${comparisons} Python/JavaScript mission comparisons passed; reserve accounting, horizon censoring, input rejection, time-step convergence, geometry symmetry, immutability and export provenance passed.`);
