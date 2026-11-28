import assert from 'node:assert/strict';
import {report,members,tasks,dayNumber,reportDays,placement,selectTasks,totals,toCSV} from './team-data.mjs';
assert.equal(report.kind,'illustrative-draft');
assert.equal(reportDays().length,15);
assert.equal(reportDays().at(-1),'2026-10-22');
assert.equal(dayNumber(report.asOf)-dayNumber(report.end),1);
assert.throws(()=>dayNumber('2026-02-30'));
assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length);
for(const member of members){assert.equal(tasks.filter(t=>t.owner===member.id).length,member.newMember?1:4);}
for(const task of tasks){
 const bar=placement(task);assert.ok(bar.offset>=0&&bar.offset+bar.span<=reportDays().length);
 assert.ok(task.hours>0&&task.progress>=0&&task.progress<=100);
 assert.equal(task.progress===100,task.status==='done');
 assert.ok(members.some(m=>m.id===task.owner));
 assert.ok(task.title.fa&&task.title.en&&task.output.fa&&task.output.en&&task.next.fa&&task.next.en);
}
// Inclusive end dates, clipped overlaps, and non-overlaps must render correctly.
assert.deepEqual(placement({start:report.end,end:report.end}),{offset:14,span:1});
assert.deepEqual(placement({start:'2026-10-07',end:'2026-10-09'}),{offset:0,span:2});
assert.equal(placement({start:'2026-10-23',end:'2026-10-25'}),null);
assert.deepEqual(placement({start:'2026-10-20',end:'2026-10-25'}),{offset:12,span:3});
assert.throws(()=>placement({start:'2026-10-20',end:'2026-10-19'}));
assert.equal(selectTasks({owner:'amir-taha'}).length,4);
assert.equal(selectTasks({owner:'amir-taha',status:'review',query:'QA'})[0].id,'UI-04');
assert.equal(selectTasks({query:'اسما يعقوبي'}).length,4);
assert.equal(selectTasks({query:'no such task'}).length,0);
assert.deepEqual(totals([]),{count:0,hours:0,done:0,progress:0});
assert.equal(totals().hours,238);assert.equal(totals().done,12);
for(const lang of ['en','fa']){
 const csv=toCSV(selectTasks({owner:'amir-taha'}),lang);
 assert.equal(csv.split('\r\n').length,5);
 assert.ok(csv.startsWith('\ufeff'));
 assert.ok(csv.includes(lang==='fa'?'پیش‌نویس نمونه':'Illustrative draft'));
 assert.ok(!csv.includes('AE-01'));
}
console.log('PASS: team draft integrity, 15-day calendar, inclusive/clipped Gantt dates, bilingual filtering, totals and filtered CSV provenance.');
