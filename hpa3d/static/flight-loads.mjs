// Shared rigid-aircraft force accounting, SI. x is aft of the nose.
// This is instantaneous force/moment closure, NOT pitch dynamics or a measured polar.
export function aircraftLoads(v, netLift, thrust, c) {
 const q=.5*c.rho*v*v;
 if(!(q>0)) return {q:0,lift:0,wingLift:0,tailLift:0,drag:0,cl:0,tailCL:0,valid:true,inducedWing:0,inducedTail:0,profileDrag:0,wireDrag:0,momentResidual:0};
 const tailLift=c.trimmed ? (q*c.area*c.mac*c.cm-thrust*(1.85-c.cgZ)-(c.wingX-c.cg)*netLift)/(c.tailX-c.wingX) : 0;
 const wingLift=netLift-tailLift;
 const inducedWing=wingLift**2/(q*Math.PI*c.e*c.span**2);
 const inducedTail=c.trimmed ? tailLift**2/(q*Math.PI*c.tailE*c.tailSpan**2) : 0;
 const profileDrag=q*c.area*c.cd0,wireDrag=q*(c.wireDragArea??0);
 const cl=wingLift/(q*c.area),tailCL=c.trimmed?tailLift/(q*c.tailArea):0;
 const momentResidual=c.trimmed?q*c.area*c.mac*c.cm-thrust*(1.85-c.cgZ)-(c.wingX-c.cg)*wingLift-(c.tailX-c.cg)*tailLift:0;
 return {q,lift:netLift,wingLift,tailLift,drag:profileDrag+wireDrag+inducedWing+inducedTail,cl,tailCL,inducedWing,inducedTail,profileDrag,wireDrag,momentResidual,valid:Math.abs(cl)<=c.clmax+1e-9&&Math.abs(tailCL)<=(c.tailClmax??1)+1e-9};
}

export function netCLBounds(v, thrust, c) {
 if(!c.trimmed) return {min:-c.clmax,max:c.clmax};
 const q=.5*c.rho*v*v,zero=aircraftLoads(v,0,thrust,c),one=aircraftLoads(v,q*c.area,thrust,c);
 let min=-Infinity,max=Infinity;
 for(const [a,b,limit] of [[zero.cl,one.cl-zero.cl,c.clmax],[zero.tailCL,one.tailCL-zero.tailCL,c.tailClmax]]) {
  if(Math.abs(b)<1e-12){if(Math.abs(a)>limit)return {min:1,max:0};continue;}
  const x=(-limit-a)/b,y=(limit-a)/b;min=Math.max(min,Math.min(x,y));max=Math.min(max,Math.max(x,y));
 }
 return {min,max};
}

// Lift remains perpendicular to velocity even in a bank. Thus lift does no work.
export function forceComponents(lift, drag, thrust, gamma, bank) {
 const horizontal=(thrust-drag)*Math.cos(gamma)-lift*Math.cos(bank)*Math.sin(gamma);
 const vertical=(thrust-drag)*Math.sin(gamma)+lift*Math.cos(bank)*Math.cos(gamma);
 return {horizontal,vertical,lateral:lift*Math.sin(bank)};
}
