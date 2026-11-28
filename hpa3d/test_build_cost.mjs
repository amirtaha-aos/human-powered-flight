import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {BUILD_DEFAULTS,BUILD_OPTIONS,evaluateBuildCost,buildCostSnapshot} from './static/build-cost-model.mjs';
import {BUILD_COPY} from './static/build-cost-ui.js';

test('Reference reconciles with the pre-existing manufacturing budget',()=>{
  const r=evaluateBuildCost('hybrid');
  assert.equal(r.nonPayroll,45000);assert.equal(r.annualPayroll,288000);
  assert.equal(r.payroll,36000);assert.equal(r.workshopSubtotal,81000);
  assert.equal(r.overhead,22500);assert.equal(r.total,103500);
  assert.equal(r.margin,5500);assert.equal(r.annualSurplus,44000);
  assert.equal(r.annualRecurringCost,828000);
});
test('Aircraft-only cost distinguishes physical parts, direct labour and preparation',()=>{
  const r=evaluateBuildCost('hybrid'),a=r.aircraftOnly;
  assert.equal(a.materialsAndParts,30000);assert.equal(a.directLabour,27000);
  assert.equal(a.buildPreparation,11000);assert.equal(a.directBuildCost,68000);
  assert.equal(a.warrantyProvision,4000);assert.equal(a.otherPaidLabour,9000);
  assert.equal(a.directBuildCost+a.warrantyProvision+a.otherPaidLabour+a.factoryOverhead,r.total);
  for(const [id,parts,direct] of [['carbon',38000,84750],['aluminium',24000,63250],['wood',22000,70250]]){
    const other=evaluateBuildCost(id).aircraftOnly;
    assert.equal(other.materialsAndParts,parts);assert.equal(other.directBuildCost,direct);
  }
});
test('Aircraft-only build is independent of retained staffing and overhead allocation',()=>{
  const reference=evaluateBuildCost('hybrid').aircraftOnly;
  for(const units of [1,8,12]){
    const r=evaluateBuildCost('hybrid',{units,annualOverhead:900000}),a=r.aircraftOnly;
    assert.equal(a.directBuildCost,reference.directBuildCost);
    assert.equal(a.materialsAndParts,reference.materialsAndParts);
    assert.ok(a.otherPaidLabour>=0);
    assert.ok(Math.abs(a.directBuildCost+a.warrantyProvision+a.otherPaidLabour+a.factoryOverhead-r.total)<1e-8);
  }
});
test('Aircraft-only cost responds correctly to procurement and active labour rates',()=>{
  const a=evaluateBuildCost('hybrid',{procurementChange:25,hourlyRate:20}).aircraftOnly;
  assert.equal(a.materialsAndParts,37500);assert.equal(a.directLabour,12000);
  assert.equal(a.buildPreparation,13750);assert.equal(a.directBuildCost,63250);
});
test('Whole-person staffing changes material rankings',()=>{
  const aluminium=evaluateBuildCost('aluminium'),wood=evaluateBuildCost('wood'),carbon=evaluateBuildCost('carbon');
  assert.equal(aluminium.staff,4);assert.equal(aluminium.total,96500);
  assert.equal(wood.staff,5);assert.equal(wood.total,103500);
  assert.equal(carbon.staff,5);assert.equal(carbon.total,122500);
  assert.equal(carbon.annualSurplus,-108000);
  assert.ok(wood.nonPayroll<aluminium.nonPayroll && wood.total>aluminium.total);
});
test('One delivery retains the team and cannot claim eight-unit economies',()=>{
  const r=evaluateBuildCost('hybrid',{units:1});
  assert.equal(r.total,513000);assert.equal(r.annualSurplus,-404000);
});
test('Production payroll steps up at the capacity boundary',()=>{
  assert.equal(evaluateBuildCost('hybrid',{units:9}).staff,4);
  assert.equal(evaluateBuildCost('hybrid',{units:10}).staff,5);
  for(const option of BUILD_OPTIONS)for(let units=1;units<=12;units++){
    const r=evaluateBuildCost(option.id,{units});
    assert.ok(r.requiredHours<=r.availableHours);
    assert.ok(r.utilization>0 && r.utilization<=1);
    assert.ok(Math.abs(r.total*r.input.units-r.annualRecurringCost)<1e-8);
    assert.ok(Math.abs(r.lines.reduce((sum,l)=>sum+l.amount,0)-r.total)<1e-8);
  }
});
test('Rate and overhead controls affect only their own cost pools',()=>{
  const r=evaluateBuildCost('hybrid',{hourlyRate:20,annualOverhead:0});
  assert.equal(r.payroll,16000);assert.equal(r.total,61000);
  assert.equal(r.nonPayroll,45000);assert.equal(r.overhead,0);
});
test('Procurement stress does not scale payroll or hide a loss',()=>{
  const r=evaluateBuildCost('hybrid',{procurementChange:25});
  assert.equal(r.nonPayroll,56250);assert.equal(r.payroll,36000);
  assert.equal(r.overhead,22500);assert.equal(r.total,114750);
  assert.equal(r.margin,-5750);assert.equal(r.annualSurplus,-46000);
  assert.equal(r.sensitivity.low,100687.5);assert.equal(r.sensitivity.high,128812.5);
});
test('Baseline procurement sensitivity is not a whole-cost confidence interval',()=>{
  const r=evaluateBuildCost('hybrid');
  assert.equal(r.sensitivity.low,92250);assert.equal(r.sensitivity.high,114750);
  assert.equal(r.total,103500);
});
test('Reject zero/fractional volume, invalid numbers and out-of-scope assumptions',()=>{
  for(const input of [{units:0},{units:2.5},{units:13},{hourlyRate:0},{hourlyRate:Infinity},{hourlyRate:'45'},{annualOverhead:-1},{procurementChange:-26},{procurementChange:51},{units:NaN}])assert.throws(()=>evaluateBuildCost('hybrid',input));
  assert.throws(()=>evaluateBuildCost('unrecognised'));
});
test('Scenario exports keep exclusions, staffing basis and every material option',()=>{
  const exportData=JSON.parse(JSON.stringify(buildCostSnapshot('wood',{units:4})));
  assert.equal(exportData.selected,'wood');assert.equal(exportData.currency,'EUR');
  assert.equal(exportData.results.length,4);assert.equal(exportData.basis.factoryInvestment,250000);
  assert.ok(exportData.scope.includes('Excludes initial development'));
  assert.ok(exportData.aircraftOnlyScope.includes('Repeat-build estimate'));
  assert.equal(exportData.results.find(r=>r.id==='hybrid').aircraftOnly.directBuildCost,68000);
  assert.ok(exportData.results.every(r=>r.input.units===4));
  assert.deepEqual(BUILD_DEFAULTS,{units:8,hourlyRate:45,annualOverhead:180000,procurementChange:0});
});
test('Every new UI string is bilingual; old financial assumptions remain intact',()=>{
  for(const [key,text] of Object.entries(BUILD_COPY)){
    assert.ok(text.en?.trim(),key+' missing English');assert.ok(/[\u0600-\u06ff]/.test(text.fa),key+' missing Persian');
  }
  const root=new URL('./static/',import.meta.url);
  const en=JSON.parse(readFileSync(new URL('business-data.json',root)));
  const fa=JSON.parse(readFileSync(new URL('business-data-fa.json',root)));
  assert.deepEqual(en.assumptions,fa.assumptions);
  assert.equal(en.chapters[4].table.at(-2)[1],'103,500');
  assert.equal(fa.chapters[4].table.at(-2)[1],'۱۰۳٬۵۰۰');
  const html=readFileSync(new URL('business.html',root),'utf8');
  assert.equal((html.match(/id="build-cost"/g)||[]).length,1);
  assert.ok(html.includes('href="#build-cost"'));
});
