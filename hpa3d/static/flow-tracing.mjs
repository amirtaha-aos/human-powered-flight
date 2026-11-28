import {velocity} from './aero-solver.mjs';
import {sourceField,insideBody} from './body-flow.mjs';
export function flowVelocity(p,r,body){const v=velocity(p,r),b=sourceField(p,body);return v.map((x,i)=>x+b[i]);}
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function interpolate(rows,x){let i=1;while(i<rows.length-1&&rows[i][0]<x)i++;const a=rows[i-1],b=rows[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}
export function insideLiftingSurface(p,r){
 if(!r.flowGeometry)return false;
 const g=r.flowGeometry,span=g.span??24,sy=span/24,sc=(g.area??19.070439978540)/19.070439978540/sy;
 const actualY=Math.abs(p[1]);
 for(const kind of ['wing','tail']){
  const y=kind==='wing'?actualY/sy:actualY;
  if(y>(kind==='wing'?12:1.6))continue;
  const c=kind==='wing'?(y<=11.5?1-y/30:Math.max(0,(1-y/30)*Math.sqrt(Math.max(0,1-((y-11.5)/.5)**2))))*sc:.75-.25*y/1.6,theta=(kind==='wing'?3-y/6:r.tailIncidence)*Math.PI/180;
  if(c<1e-9)continue;
  const dx=p[0]-(kind==='wing'?1.6:6.55),dz=p[2]-(kind==='wing'?2:1.8),u=.25+(dx*Math.cos(theta)-dz*Math.sin(theta))/c,z=(dx*Math.sin(theta)+dz*Math.cos(theta))/c;
  if(u<0||u>1)continue;
  const hi=kind==='wing'?interpolate(g.wingSection.upper,u):.055*Math.sin(Math.PI*u),lo=kind==='wing'?interpolate(g.wingSection.lower,u):-hi;
  if(z>=lo&&z<=hi)return true;
 }return false;
}
export function trace(seed,r,body,{tolerance=2e-4,maxStep=.22,minStep=.004,maxPoints=900,maxLength=34}={}){
 const field=p=>flowVelocity(p,r,body),unit=p=>{const v=field(p),m=Math.hypot(...v);return v.map(x=>x/m);};
 const rk=(p,h)=>{const k1=unit(p),k2=unit(p.map((x,i)=>x+h*k1[i]/2)),k3=unit(p.map((x,i)=>x+h*k2[i]/2)),k4=unit(p.map((x,i)=>x+h*k3[i]));return p.map((x,i)=>x+h*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6);};
 const out=[];let p=[...seed],step=maxStep,time=0,length=0,errorMax=0,reason='point-limit',rejected=0;
 for(let i=0;i<maxPoints;i++){
  if(body&&insideBody(p,body.stations)){reason='body-intersection';break;}
  if(insideLiftingSurface(p,r)){reason='unresolved-wing-surface';break;}
  const v=field(p),speed=Math.hypot(...v);if(!Number.isFinite(speed)||speed<.05){reason='stagnation';break;}
  out.push({p:[...p],speed,time});
  if(p[0]>16||Math.abs(p[1])>Math.max(15,(r.flowGeometry?.span??24)/2+3)||p[2]<-3||p[2]>9||length>maxLength){reason='domain';break;}
  let full,half,err;
  while(true){full=rk(p,step);half=rk(rk(p,step/2),step/2);err=distance(full,half)/15;if(err<=tolerance||step<=minStep)break;step=Math.max(minStep,step*.5);rejected++;}
  if(!Number.isFinite(err)){reason='non-finite';break;}
  if(err>tolerance){reason='integration-tolerance';break;}
  if(body&&[.25,.5,.75,1].some(f=>insideBody(p.map((x,i)=>x+f*(half[i]-x)),body.stations))){reason='body-intersection';break;}
  if([.25,.5,.75,1].some(f=>insideLiftingSurface(p.map((x,i)=>x+f*(half[i]-x)),r))){reason='unresolved-wing-surface';break;}
  const ds=distance(p,half);time+=2*ds/(speed+Math.hypot(...field(half)));length+=ds;errorMax=Math.max(errorMax,err);p=half;
  if(err<tolerance/32)step=Math.min(maxStep,step*1.5);
 }
 return {points:out,reason,errorMax,rejected};
}
export function divergence(p,field,h=.0001){let d=0;for(let k=0;k<3;k++){const a=[...p],b=[...p];a[k]+=h;b[k]-=h;d+=(field(a)[k]-field(b)[k])/(2*h);}return d;}
