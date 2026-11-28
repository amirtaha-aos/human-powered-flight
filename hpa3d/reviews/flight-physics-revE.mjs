// Educational coordinated point-mass model. No aeroelasticity or stability derivatives.
export const config={mass:92,g:9.81,rho:1.225,area:19.2,span:24,cd0:.014,e:.85,clmax:1.5,etaM:.95,etaP:.86,diameter:2.72};
export function aero(speed,cl,bank=0){const c=config,q=.5*c.rho*speed*speed,k=1/(Math.PI*c.e*c.span*c.span/c.area);return {lift:q*c.area*cl,drag:q*c.area*(c.cd0+k*cl*cl),q};}
export function thrust(speed,power){const c=config,P=Math.max(0,power*c.etaM),A=Math.PI*(c.diameter/2)**2;let lo=0,hi=100;for(let i=0;i<40;i++){const t=(lo+hi)/2;const ideal=t*(speed+Math.sqrt(speed*speed+2*t/(c.rho*A)))/2;if(ideal>P*.90)hi=t;else lo=t;}return Math.min((lo+hi)/2,speed>.01?P*c.etaP/speed:100);}
export function initialFlight(airborne=false){return {time:0,distance:0,x:0,z:-500,height:airborne?5:0,speed:airborne?31/3.6:0,vz:0,heading:0,bank:0,pitch:0,airborne,landed:false,runwayOverrun:false,cl:0,thrust:0,drag:0,lift:0,power:350};}
export function stepFlight(s,dt,{power=350,bank=0,altitude=8}={}){
 const c=config,W=c.mass*c.g;dt=Math.min(dt,.025);s.time+=dt;s.power=power;
 const targetBank=s.airborne?Math.max(-20,Math.min(20,bank))*Math.PI/180:0;
 s.bank+=(targetBank-s.bank)*Math.min(1,dt*2);
 const v=Math.max(.2,Math.hypot(s.speed,s.vz)),q=.5*c.rho*v*v;
 const stall=Math.sqrt(2*W/(c.rho*c.area*c.clmax));
 if(!s.airborne&&!s.landed&&s.speed>=1.2*stall){s.airborne=true;s.vz=.03;}
 let cl=1;
 if(s.airborne){
  const levelCL=W/(Math.max(q,.1)*c.area*Math.cos(s.bank));const base=aero(v,Math.min(c.clmax,levelCL));
  const excess=(power*c.etaM*c.etaP-7-base.drag*v)/W;
  const requested=Math.max(-.6,Math.min(.4,(altitude-s.height)*.15));
  const targetVz=Math.min(requested,excess+(s.speed-31/3.6)*.35);
  cl=Math.max(.05,Math.min(c.clmax,(W+c.mass*(targetVz-s.vz)*1.8)/(Math.max(q,.1)*c.area*Math.cos(s.bank))));
 }
 const a=aero(v,cl),t=thrust(v,Math.max(0,power-7/(c.etaM*c.etaP))),gamma=Math.atan2(s.vz,Math.max(.2,s.speed));
 const friction=s.airborne?0:.02*Math.max(0,W-a.lift);
 const ax=(t*Math.cos(gamma)-a.drag*Math.cos(gamma)-a.lift*Math.sin(gamma)-friction)/c.mass;
 const az=(t*Math.sin(gamma)-a.drag*Math.sin(gamma)+a.lift*Math.cos(gamma)*Math.cos(s.bank)-W)/c.mass;
 s.speed=Math.max(0,s.speed+ax*dt);
 if(s.airborne){s.vz+=az*dt;s.height+=s.vz*dt;s.heading+=c.g*Math.tan(s.bank)/Math.max(4,s.speed)*dt;}
 if(s.height<0){s.height=0;s.vz=0;s.bank=0;s.airborne=false;s.landed=true;}
 s.distance+=s.speed*dt;s.x+=Math.sin(s.heading)*s.speed*dt;s.z+=Math.cos(s.heading)*s.speed*dt;
 if(!s.airborne&&(Math.abs(s.x)>22.5||s.z>690))s.runwayOverrun=true;
 s.cl=cl;s.thrust=t;s.drag=a.drag;s.lift=a.lift;s.pitch=s.airborne?Math.max(-.15,Math.min(.15,gamma+(cl-.3)/5.7)):0;
 return s;
}
