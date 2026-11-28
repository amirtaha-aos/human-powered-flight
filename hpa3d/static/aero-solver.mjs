/* Steady discrete lifting-line solver, SI units, x aft / y right / z up.
   Not AVL, RANS, a solid-body flow solver, or a validated propeller model.
   Thin sections: Gamma = .5 U c a0 (alpha + twist - alpha0 + w/U).
   Horseshoes follow +x to a finite 1000 m wake. Own bound segment omitted.
   Prescribed continuity-consistent actuator flow is a separate engineering closure. */
export const VERSION='HPA-FLOW-1.3';
const pi=Math.PI,rad=pi/180;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
export function segment(p,a,b,core=.015){
 const r1=sub(p,a),r2=sub(p,b),r0=sub(b,a),c=cross(r1,r2),n1=norm(r1),n2=norm(r2);
 if(n1<1e-10||n2<1e-10)return [0,0,0];
 const f=dot(r0,r1.map((x,i)=>x/n1-r2[i]/n2))/(4*pi*(dot(c,c)+core*core*dot(r0,r0)));
 return c.map(x=>x*f);
}
export function horseshoe(p,s,core=.015,bound=true){
 const a=[s.x,s.ya,s.z],b=[s.x,s.yb,s.z],af=[s.x+1000,s.ya,s.z],bf=[s.x+1000,s.yb,s.z];
 const v=bound?segment(p,a,b,core):[0,0,0];
 for(const q of [segment(p,af,a,core),segment(p,b,bf,core)])for(let i=0;i<3;i++)v[i]+=q[i];return v;
}
export function linearSolve(A,b){
 const n=b.length,m=A.map((row,i)=>[...row,b[i]]);
 for(let k=0;k<n;k++){
  let p=k;for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;
  if(Math.abs(m[p][k])<1e-12)throw Error('Singular lifting-line matrix');
  [m[k],m[p]]=[m[p],m[k]];
  for(let i=k+1;i<n;i++){const f=m[i][k]/m[k][k];for(let j=k+1;j<=n;j++)m[i][j]-=f*m[k][j];m[i][k]=0;}
 }
 const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=m[i][n];for(let j=i+1;j<n;j++)s-=m[i][j]*x[j];x[i]=s/m[i][i];}return x;
}
export function actuator(V,rho,R,power){
 if(!(V>0&&rho>0&&R>0&&power>=0))throw Error('Invalid actuator inputs');
 const A=pi*R*R;let lo=0,hi=30;
 for(let i=0;i<70;i++){const vi=(lo+hi)/2,p=2*rho*A*vi*(V+vi)**2;if(p>power)hi=vi;else lo=vi;}
 const vi=(lo+hi)/2,T=2*rho*A*vi*(V+vi);return {vi,T,power,R,idealEfficiency:V/(V+vi),diskVelocity:V+vi,farVelocity:V+2*vi,farRadius:R*Math.sqrt((V+vi)/(V+2*vi))};
}
// Axisymmetric Stokes streamfunction. Its curl gives a divergence-free field.
// psi = V*r²/2 + a(x)*B(x)/2 * (1-exp(-r²/B(x))).
// This improves continuity, not the missing 3D momentum / viscous solution.
export function propVelocity(p,prop,V){
 const dx=p[0]-prop.center[0],r=Math.hypot(p[1]-prop.center[1],p[2]-prop.center[2]);
 const a=prop.vi*(1+dx/Math.sqrt(dx*dx+prop.R*prop.R)),da=prop.vi*prop.R**2/(dx*dx+prop.R**2)**1.5;
 const B=prop.R**2*(V+prop.vi)/(V+a),q=r*r/B,e=Math.exp(-q),dK=da*B*V/(V+a);
 const vr=r<1e-8?0:-(dK*(-Math.expm1(-q))+a*B*e*q*da/(V+a))/(2*r);
 return [a*e,r<1e-8?0:vr*(p[1]-prop.center[1])/r,r<1e-8?0:vr*(p[2]-prop.center[2])/r];
}
export function slip(p,prop,V){return propVelocity(p,prop,V)[0];}
function station(rows,y){let i=1;while(i<rows.length-1&&rows[i].y<y)i++;const a=rows[i-1],b=rows[i],f=(y-a.y)/(b.y-a.y);return Object.fromEntries(['c','x','z','twist'].map(k=>[k,a[k]+f*(b[k]-a[k])]));}
export function panels(rows,n,kind,alpha0){
 const half=rows.at(-1).y,out=[];
 // Cosine clustering resolves tips; geometry input is interpolated from model export.
 for(let i=0;i<n;i++){const ya=-half*Math.cos(pi*i/n),yb=-half*Math.cos(pi*(i+1)/n),y=(ya+yb)/2;out.push({...station(rows,y),y,ya,yb,dy:yb-ya,kind,alpha0});}return out;
}
export function solveCase(geometry,layout,inputs={}){
 const o={speed:8.63,rho:1.225,power:350,etaM:.95,fluidFraction:.8,cd0:.014,mass:93,useLayoutMass:false,n:48,core:.008,alpha0:geometry.zeroLiftDeg,cm0:geometry.cmQuarter,...inputs};
 for(const k of ['speed','rho','mass'])if(!Number.isFinite(o[k])||o[k]<=0)throw Error('Invalid '+k);
 if(!Number.isInteger(o.n)||o.n<8||o.n>160||!Number.isFinite(o.core)||o.core<=0||o.power<0||o.fluidFraction<0||o.fluidFraction>1||o.etaM<=0||o.etaM>1||o.cd0<0)throw Error('Invalid solver inputs');
 const g=geometry.layouts[layout];if(!g)throw Error('Unknown layout');
 const mass=o.useLayoutMass?g.mass:o.mass,cg=inputs.cg??g.cg;
 const prop={...actuator(o.speed,o.rho,g.diameter/2,o.power*o.etaM*o.fluidFraction),center:g.propCenter};
 const strips=[...panels(geometry.wing,o.n,'wing',o.alpha0),...panels(geometry.tail,Math.max(12,Math.round(o.n/3)),'tail',0)];
 const N=strips.length;
 const W=strips.map((s,i)=>strips.map((v,j)=>horseshoe([s.x,s.y,s.z],v,o.core,i!==j)[2]));
 const U=strips.map(s=>o.speed+slip([s.x,s.y,s.z],prop,o.speed));
 const A=W.map((row,i)=>row.map((w,j)=>(i===j?1:0)-pi*strips[i].c*w));
 const rhs=fn=>strips.map((s,i)=>pi*U[i]*s.c*fn(s)*rad);
 const b0=rhs(s=>s.twist-s.alpha0).map((b,i)=>b+pi*strips[i].c*propVelocity([strips[i].x,strips[i].y,strips[i].z],prop,o.speed)[2]),ba=rhs(()=>1),bt=rhs(s=>s.kind==='tail'?1:0);
 const g0=linearSolve(A,b0),ga=linearSolve(A,ba),gt=linearSolve(A,bt);
 const lift=gg=>gg.reduce((s,v,i)=>s+o.rho*U[i]*v*strips[i].dy,0);
 const moment=gg=>gg.reduce((s,v,i)=>s-o.rho*U[i]*v*strips[i].dy*(strips[i].x-cg[0]),0);
 const sectionMoment=strips.reduce((v,s,i)=>v+(s.kind==='wing'?.5*o.rho*U[i]**2*s.c**2*s.dy*o.cm0:0),0);
 const propMoment=-(prop.center[2]-cg[2])*prop.T;
 const trim=linearSolve([[lift(ga),lift(gt)],[moment(ga),moment(gt)]],[mass*9.81-lift(g0),-sectionMoment-propMoment-moment(g0)]);
 const gamma=g0.map((v,i)=>v+trim[0]*ga[i]+trim[1]*gt[i]);
 const w=W.map(row=>dot(row,gamma));
 const rows=strips.map((s,i)=>({...s,U:U[i],gamma:gamma[i],w:w[i],lift:o.rho*U[i]*gamma[i]*s.dy,cl:2*gamma[i]/(U[i]*s.c)}));
 const inducedDrag=rows.reduce((d,s)=>d-o.rho*s.gamma*s.w*s.dy,0);
 const q=.5*o.rho*o.speed**2,profileDrag=q*geometry.area*o.cd0,drag=profileDrag+inducedDrag;
 const residual=Math.max(...A.map((row,i)=>Math.abs(dot(row,gamma)-(b0[i]+trim[0]*ba[i]+trim[1]*bt[i]))));
 const result={version:VERSION,layout,inputs:o,mass,cg,prop,strips:rows,alpha:trim[0],tailIncidence:trim[1],lift:lift(gamma),moment:moment(gamma)+sectionMoment+propMoment,inducedDrag,profileDrag,drag,thrustMargin:prop.T-drag,CL:lift(gamma)/(q*geometry.area),CDi:inducedDrag/(q*geometry.area),residual,maxCl:Math.max(...rows.map(s=>Math.abs(s.cl)))};
 const viRequired=(Math.sqrt(o.speed**2+2*Math.max(0,drag)/(o.rho*pi*prop.R**2))-o.speed)/2;
 result.requiredPedal=o.fluidFraction>0?drag*(o.speed+viRequired)/(o.etaM*o.fluidFraction):null;
 // This is a power-equivalent estimate at this solved loading, not a coupled retrimmed power root.
 result.outsideLinearRange=result.maxCl>1.2||Math.abs(result.alpha)>10||Math.abs(result.tailIncidence)>10;
 return result;
}
export function velocity(p,result){
 const {inputs:o,prop}=result,v=propVelocity(p,prop,o.speed);v[0]+=o.speed;v[2]+=o.speed*result.alpha*rad;
 for(const s of result.strips){const w=horseshoe(p,s,o.core);for(let i=0;i<3;i++)v[i]+=s.gamma*w[i];}return v;
}
export function streamline(seed,r,{steps=125,dx=.18}={}){
 const out=[];let p=[...seed];for(let i=0;i<steps;i++){
  const v=velocity(p,r),speed=norm(v);out.push({p:[...p],speed});
  if(p[0]>16||Math.abs(p[1])>16||p[2]<-3||p[2]>9||v[0]<.5)break;
  const dt=dx/Math.max(v[0],.5),mid=p.map((x,k)=>x+v[k]*dt/2),u=velocity(mid,r);p=p.map((x,k)=>x+u[k]*dt);
 }return out;
}
export function serializable(result){return JSON.parse(JSON.stringify(result));}
