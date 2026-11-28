// Published group means, not personal measurements. No recovery or sprint-power prediction.
export const pilotSource='https://doi.org/10.1007/s00421-020-04459-6';
export const pilotProfiles=Object.freeze({
 trained:{id:'trained',fa:'دوچرخه‌سوار تمرین‌کرده · میانگین پژوهش',en:'Trained cyclists · research mean',mass:72.7,cp:301,wPrime:12700,n:9},
 untrained:{id:'untrained',fa:'فعال، بدون تمرین تخصصی دوچرخه · میانگین پژوهش',en:'Active, not cycle-trained · research mean',mass:76.3,cp:242,wPrime:9600,n:11},
});
function validateProfile(p){if(!p||!Number.isFinite(p.cp)||p.cp<=0||!Number.isFinite(p.wPrime)||p.wPrime<=0)throw new RangeError('pilot profile');}
export function initialPilot(p){validateProfile(p);return {remaining:p.wPrime,elapsed:0,delivered:0,exhausted:false};}
export function stepPilot(s,dt,requested,p){
 validateProfile(p);
 if(!Number.isFinite(dt)||!(dt>0)||!Number.isFinite(requested)||!Number.isFinite(s.remaining)||s.remaining<0)throw new RangeError('pilot input');
 const power=Math.max(0,requested),excess=Math.min(Math.max(0,power-p.cp),s.remaining/dt);
 s.delivered=Math.min(power,p.cp)+excess;s.remaining=Math.max(0,s.remaining-excess*dt);s.elapsed+=dt;s.exhausted=s.remaining<1e-7;
 return s.delivered;
}
export function reserveFraction(s,p){return Math.max(0,Math.min(1,s.remaining/p.wPrime));}
export function timeAboveCP(s,p,power){return power>p.cp?s.remaining/(power-p.cp):null;}
