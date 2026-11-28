// Method of fundamental solutions (interior point sources), not a viscous solver.
// Neumann collocation on the actual piecewise-elliptical pod, with small end caps.
import {linearSolve} from './aero-solver.mjs';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export function sourceVelocity(p,s){const d=p.map((x,i)=>x-s[i]),r=Math.hypot(...d);if(r<1e-9)return[0,0,0];return d.map(x=>x/(4*Math.PI*r**3));}
export function bodySection(stations,x){
 if(x<stations[0][0]||x>stations.at(-1)[0])return null;
 let i=1;while(i<stations.length-1&&stations[i][0]<x)i++;
 const a=stations[i-1],b=stations[i],t=(x-a[0])/(b[0]-a[0]);
 return {x,z:a[1]+t*(b[1]-a[1]),ry:a[2]+t*(b[2]-a[2]),rz:a[3]+t*(b[3]-a[3]),dz:(b[1]-a[1])/(b[0]-a[0]),dy:(b[2]-a[2])/(b[0]-a[0]),dr:(b[3]-a[3])/(b[0]-a[0])};
}
export function insideBody(p,stations,margin=1){const s=bodySection(stations,p[0]);return !!s&&((p[1]/s.ry)**2+((p[2]-s.z)/s.rz)**2)<margin**2;}
export function bodyNodes(stations,axial=3,azimuth=16,offset=.5){
 const out=[];
 // Use the loft's control intervals to resolve the compact nose and long afterbody.
 // Intermediate stations describe the surface, not extra solver unknowns.
 const knots=stations.length>12?stations.filter((_,i)=>i%4===0||i===stations.length-1):stations;
 for(let j=1;j<knots.length;j++)for(let i=0;i<axial;i++){
  const a=knots[j-1][0]+(knots[j][0]-knots[j-1][0])*i/axial;
  const b=knots[j-1][0]+(knots[j][0]-knots[j-1][0])*(i+1)/axial;
  const x=a+(b-a)*offset,s=bodySection(stations,x);
  for(let k=0;k<azimuth;k++){
   const t=2*Math.PI*(k+offset)/azimuth,c=Math.cos(t),sn=Math.sin(t),p=[x,s.ry*c,s.z+s.rz*sn];
   const n=[-s.dy*c*c/s.ry-s.dr*sn*sn/s.rz-s.dz*sn/s.rz,c/s.ry,sn/s.rz],len=Math.hypot(...n);
   const area=s.ry*s.rz*len*(b-a)*2*Math.PI/azimuth;
   out.push({p,n:n.map(x=>x/len),area,source:[x,s.ry*c*.65,s.z+s.rz*sn*.65]});
  }
 }
 for(const index of [0,stations.length-1]){const [x,z,ry,rz]=stations[index],sign=index===0?-1:1;out.push({p:[x,0,z],n:[sign,0,0],area:Math.PI*ry*rz,source:[x-sign*.025,0,z]});}
 return out;
}
export function sourceField(p,body){
 const v=[0,0,0];if(!body)return v;
 for(let j=0;j<body.sources.length;j++){const s=body.sources[j],x=p[0]-s[0],y=p[1]-s[1],z=p[2]-s[2],d=x*x+y*y+z*z;if(d<1e-18)continue;const f=body.strengths[j]/(4*Math.PI*d*Math.sqrt(d));v[0]+=x*f;v[1]+=y*f;v[2]+=z*f;}return v;
}
export function fitSources(nodes,incident){
 const A=nodes.map(t=>nodes.map(s=>dot(sourceVelocity(t.p,s.source),t.n)));
 const b=nodes.map(t=>-dot(incident(t.p),t.n)),strengths=linearSolve(A,b);
 return {sources:nodes.map(n=>n.source),strengths,residual:Math.max(...A.map((row,i)=>Math.abs(dot(row,strengths)-b[i])))};
}
export function fitBody(stations,incident,speed,{axial=3,azimuth=16}={}){
 const nodes=bodyNodes(stations,axial,azimuth);
 const collocation=bodyNodes(stations,axial*3,azimuth*2,.43);
 const A=collocation.map(t=>nodes.map(s=>dot(sourceVelocity(t.p,s.source),t.n)));
 const b=collocation.map(t=>-dot(incident(t.p),t.n));
 const n=nodes.length,scale=nodes.map((_,j)=>Math.sqrt(A.reduce((s,row)=>s+row[j]**2,0)));
 const normal=Array.from({length:n+1},()=>Array(n+1).fill(0)),rhs=Array(n+1).fill(0);
 for(let i=0;i<A.length;i++){
  const weight=Math.sqrt(collocation[i].area),row=A[i].map((x,j)=>x/scale[j]*weight);
  for(let j=0;j<n;j++){rhs[j]+=row[j]*b[i]*weight;for(let k=0;k<=j;k++)normal[j][k]+=row[j]*row[k];}
 }
 for(let j=0;j<n;j++){for(let k=0;k<j;k++)normal[k][j]=normal[j][k];normal[j][j]+=1e-5;normal[j][n]=normal[n][j]=1/scale[j];}
 const coefficients=linearSolve(normal,rhs),strengths=coefficients.slice(0,n).map((x,j)=>x/scale[j]);
 const body={sources:nodes.map(n=>n.source),strengths,residual:Math.max(...A.map((row,i)=>Math.abs(dot(row,strengths)-b[i]))),regularization:1e-5};
 // Independent probes, not the points where the boundary equations were solved.
 const probes=bodyNodes(stations,12,32,.17);
 const errors=probes.map(t=>{const a=incident(t.p),b=sourceField(t.p,body);return dot(a.map((x,i)=>x+b[i]),t.n)/speed;});
 body.rmsNormal=Math.sqrt(errors.reduce((a,x,i)=>a+x*x*probes[i].area,0)/probes.reduce((s,p)=>s+p.area,0));body.maxNormal=Math.max(...errors.map(Math.abs));
 body.netSource=body.strengths.reduce((a,b)=>a+b,0);body.nodes=nodes.length;body.stations=stations;
 return body;
}
