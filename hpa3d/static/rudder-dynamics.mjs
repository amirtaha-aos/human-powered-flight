// Small-angle yaw/sideslip screening, NOT a validated lateral flight model.
// No measured Cl_beta/Cl_r or roll inertia: do not invent a bank response.
// Positive delta yaws the nose right; tail force initially moves the track left.
export function rudderLoads(s,v,q,c){
 const area=.949,span=1.3,efficiency=.8,effectiveness=.45;
 const arm=Math.max(1,(c.tailX??6.55)-(c.cg??1.8));
 const slope=2*Math.PI/(1+2/(span*span/area));
 const beta=Math.atan2(Math.sin((s.track??s.heading)-s.heading),Math.cos((s.track??s.heading)-s.heading));
 const incidence=beta-arm*s.yawRate/Math.max(1,v)+effectiveness*s.rudder;
 const cy=-slope*incidence,force=q*area*cy;
 // Wing uniform span mass + assumed 1.5 m radius of gyration for the remainder.
 const wingMass=c.wingMass??12;
 const inertia=c.yawInertia??wingMass*c.span*c.span/12+(c.mass-wingMass)*1.5**2;
 return {beta,force,moment:-arm*force,inertia,cy,
  drag:q>0?force*force/(q*Math.PI*efficiency*span*span):0,
  valid:Math.abs(beta)<=12*Math.PI/180&&Math.abs(cy)<=.8};
}
