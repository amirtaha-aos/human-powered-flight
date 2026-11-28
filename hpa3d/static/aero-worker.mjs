import {solveCase,velocity,VERSION} from './aero-solver.mjs';
import {fitBody,insideBody} from './body-flow.mjs';
import {trace,flowVelocity,divergence,insideLiftingSurface} from './flow-tracing.mjs';
self.onmessage=({data:{id,geometry,inputs}})=>{
 try{
  const results={};
  for(const layout of ['tractor','pusher']){
   self.postMessage({id,progress:layout});
   const result=solveCase(geometry,layout,inputs);
   result.flowGeometry={wingSection:geometry.wingSection,span:geometry.span,area:geometry.area};
   const convergence=[24,48,96].map(n=>{const r=n===inputs.n?result:solveCase(geometry,layout,{...inputs,n});return {n,inducedDrag:r.inducedDrag,requiredPedal:r.requiredPedal,alpha:r.alpha,residual:r.residual};});
   const sensitivity=[];
   for(const cd0 of [.010,.024])for(const fluidFraction of [.65,.90]){
    const r=solveCase(geometry,layout,{...inputs,cd0,fluidFraction});sensitivity.push({cd0,fluidFraction,requiredPedal:r.requiredPedal,outsideLinearRange:r.outsideLinearRange});
   }
   const incident=p=>velocity(p,result),body=fitBody(geometry.bodyStations,incident,inputs.speed,{axial:6,azimuth:16});
   const coarseBody=fitBody(geometry.bodyStations,incident,inputs.speed,{axial:3,azimuth:16});
   const seeds=[];
   for(let y=-geometry.span/2-.5;y<=geometry.span/2+.51;y+=(geometry.span+1)/10)for(const z of [1.25,2.65])seeds.push([-3,y,z]);
   for(let j=0;j<12;j++){const t=j*Math.PI/6;seeds.push([-3,.55*Math.cos(t),.85+.65*Math.sin(t)]);}
   for(const y of [-geometry.span/2*.9875,geometry.span/2*.9875])for(const z of [1.7,2.25])seeds.push([2,y,z]);
   const paths=seeds.map(seed=>trace(seed,result,body)),lines=paths.filter(p=>p.points.length>1).map(p=>p.points);
   const slice=[];
   const sliceShape={nx:180,ny:56};
   for(let j=0;j<=sliceShape.ny;j++)for(let i=0;i<=sliceShape.nx;i++){
    const p=[-3+i*.1,0,-.4+j*.08],masked=insideBody(p,geometry.bodyStations,1.02)||insideLiftingSurface(p,result),v=masked?[0,0,0]:flowVelocity(p,result,body);
    slice.push({p,speed:Math.hypot(...v),masked});
   }
   const stops=paths.reduce((a,p)=>(a[p.reason]=(a[p.reason]||0)+1,a),{});
   const sample=trace([-3,.55,1.25],result,body),fine=trace([-3,.55,1.25],result,body,{tolerance:1e-4,maxStep:.11});
   // Probe divergence away from vortex cores and the body boundary.
   const divPoints=[[3,.6,1.2],[5,2,3],[-1,1,1],[10,.4,2.8]];
   const diagnostics={bodyRms:body.rmsNormal,bodyMax:body.maxNormal,coarseBodyRms:coarseBody.rmsNormal,bodyNodes:body.nodes,netSource:body.netSource,maxDivergence:Math.max(...divPoints.map(p=>Math.abs(divergence(p,q=>flowVelocity(q,result,body))))),integrationMaxError:Math.max(...paths.map(p=>p.errorMax)),stops,traceRefinement:{coarsePoints:sample.points.length,finePoints:fine.points.length,coarseReason:sample.reason,fineReason:fine.reason}};
   results[layout]={...result,convergence,sensitivity,lines,slice,sliceShape,diagnostics,bodyModel:{sources:body.sources,strengths:body.strengths,stations:body.stations,regularization:body.regularization}};
  }
  self.postMessage({id,version:VERSION,results});
 }catch(error){self.postMessage({id,error:error.message});}
};
