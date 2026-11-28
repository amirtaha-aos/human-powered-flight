// Transparent planning model. All monetary inputs are net VAT EUR assumptions.
export function evaluateBusiness(a,{demand=1,price=1,cost=1,flight=false,groundOnly=false}={}){
 for(const [k,v] of Object.entries(a))if(!Number.isFinite(v)||v<0)throw new Error('Invalid input: '+k);
 if(![demand,price,cost].every(v=>Number.isFinite(v)&&v>=0))throw new Error('Invalid scenario');
 const stationHours=3*220*8*.65;
 const requestedCourses=Math.floor(a.courses*demand),requestedEvents=Math.floor(a.events*demand);
 // Reserve course and event station time first; then sell discovery slots.
 const courses=Math.min(requestedCourses,Math.floor(stationHours/4));
 const events=Math.min(requestedEvents,Math.floor((stationHours-courses*4)/6));
 const simSessions=Math.min(Math.floor(a.simSessions*demand),Math.floor(stationHours-courses*4-events*6));
 const flights=flight&&!groundOnly?Math.min(Math.floor(a.flightDemand*demand),Math.floor(a.flightDays*Math.min(1,a.weather)*4)):0;
 const lines=[['Discovery simulator',simSessions,a.simPrice*price,a.simVariable*cost],['Ground readiness course',courses,a.coursePrice*price,a.courseVariable*cost],['Corporate STEM day',events,a.eventPrice*price,a.eventVariable*cost],['Sponsorship target',1,a.sponsor*demand,0],['Conditional flight programme',flights,a.flightPrice*price,a.flightVariable*cost]].map(([name,qty,p,v])=>({name,qty,price:p,variable:v,revenue:qty*p,direct:qty*v,contribution:qty*(p-v)}));
 const revenue=lines.reduce((s,l)=>s+l.revenue,0),direct=lines.reduce((s,l)=>s+l.direct,0),contribution=revenue-direct,fixed=a.fixed*cost,replacement=a.replacement*cost,ebitda=contribution-fixed,cash=ebitda-replacement,initial=groundOnly?160000:a.initial;
 const flightContribution=lines.at(-1).contribution;
 const years=[];let cumulative=-initial,npv=-initial,payback=null,peak=initial;
 for(let y=1;y<=10;y++){
  const ramp=[.35,.6,.85,1][Math.min(y-1,3)],fixedRamp=[.8,.9,1][Math.min(y-1,2)];
  const yrContribution=(contribution-(y<3?flightContribution:0))*ramp;
  const yrRevenue=(revenue-(y<3?lines.at(-1).revenue:0))*ramp;
  const annual=yrContribution-fixed*fixedRamp-replacement,previous=cumulative;
  cumulative+=annual;npv+=annual/(1+a.discount)**y;peak=Math.max(peak,-cumulative);
  if(payback===null&&previous<0&&cumulative>=0&&annual>0)payback=y-1+(-previous)/annual;
  years.push({year:y,revenue:yrRevenue,contribution:yrContribution,ebitda:yrContribution-fixed*fixedRamp,cash:annual,cumulative});
 }
 return {lines,revenue,direct,contribution,fixed,replacement,ebitda,cash,initial,years,npv,payback,peak,stationHours,usedHours:simSessions+courses*4+events*6,flights,breakEvenRevenue:contribution>0?fixed/(contribution/revenue):null,cashBreakEvenRevenue:contribution>0?(fixed+replacement)/(contribution/revenue):null,capacityLimited:simSessions<Math.floor(a.simSessions*demand)||courses<requestedCourses||events<requestedEvents};
}
