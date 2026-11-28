// Euler–Bernoulli screen; elliptical aerodynamic load; elastic tension supports.
// Material values are assumptions. Buckling, joints and aeroelasticity remain open.
export function wingScreen({mass,n=2,wallMM=.6,E=70e9,allowable=200e6,braced=true,span=24,area=19.2,braceCount=1,braceFractions=null,cableE=null,cableDiameterMM=2.5,rootChord:inputRootChord=null}){
 const g=9.81,L=span/2,N=240,h=L/N,W=mass*g*n,drop=1.45,rootChord=inputRootChord??2*area/(span*1.6);
 const fractions=braceFractions??(braceCount===2?[1/3,2/3]:[.5]);
 if(![1,2].includes(fractions.length)||fractions.some((f,i)=>!Number.isFinite(f)||f<=0||f>=1||(i&&f<=fractions[i-1])||Math.abs(f*N-Math.round(f*N))>1e-7))throw new RangeError('brace fractions must be ordered interior beam nodes');
 const supports=!braced?[]:fractions.map(f=>f*L);
 const stiffness=supports.map(y=>cableE?cableE*Math.PI*(cableDiameterMM/1000)**2/4/(Math.hypot(y,drop))*(drop/Math.hypot(y,drop))**2:Infinity);
 const nodes=Array.from({length:N+1},(_,i)=>{const y=i*h,D=.12*rootChord*(1-.5*y/L),t=wallMM/1000;if(D<=2*t)throw new RangeError('spar wall');return {y,D,I:Math.PI/64*(D**4-(D-2*t)**4),w:2*W/(Math.PI*L)*Math.sqrt(Math.max(0,1-(y/L)**2))};});
 const integral=f=>nodes.slice(0,-1).reduce((s,a,i)=>s+(f(a)+f(nodes[i+1]))*h/2,0);
 const rootMoment=integral(p=>p.w*p.y),halfLift=integral(p=>p.w);
 for(const a of nodes){let M=0;for(let j=Math.round(a.y/h);j<N;j++){const b=nodes[j],c=nodes[j+1];M+=((b.y-a.y)*b.w+(c.y-a.y)*c.w)*h/2;}a.unbraced=M;}
 const integrate=values=>{const out=[{slope:0,deflection:0}];for(let i=1;i<=N;i++){const ka=values[i-1]/(E*nodes[i-1].I),kb=values[i]/(E*nodes[i].I),slope=out[i-1].slope+(ka+kb)*h/2;out.push({slope,deflection:out[i-1].deflection+(out[i-1].slope+slope)*h/2});}return out;};
 let reactions=[];
 if(supports.length===1)reactions=[rootMoment/supports[0]];
 if(supports.length===2){
  const [a,b]=supports,ia=Math.round(a/h),ib=Math.round(b/h),v0=integrate(nodes.map(p=>p.unbraced));
  const influence=s=>integrate(nodes.map(p=>-Math.max(0,s-p.y)));
  const v1=influence(a),v2=influence(b),F=v=>v[ia].deflection/a-v[ib].deflection/b;
  const f1=F(v1)-1/(stiffness[0]*a),f2=F(v2)+1/(stiffness[1]*b),rhs=-F(v0),det=a*f2-b*f1;
  reactions=[(rootMoment*f2-b*rhs)/det,(a*rhs-rootMoment*f1)/det];
 }
 nodes.forEach(p=>{p.moment=p.unbraced-supports.reduce((s,a,i)=>s+reactions[i]*Math.max(0,a-p.y),0);p.stress=p.moment*p.D/(2*p.I);p.curvature=p.moment/(E*p.I);});
 const v=integrate(nodes.map(p=>p.moment)),correction=supports.length?(v[Math.round(supports[0]/h)].deflection-reactions[0]/stiffness[0])/supports[0]:0;
 nodes.forEach((p,i)=>{p.slope=v[i].slope-correction;p.deflection=v[i].deflection-correction*p.y;});
 const sparMass=2*integral(p=>1600*Math.PI/4*(p.D**2-(p.D-2*wallMM/1000)**2));
 const wires=supports.map((y,i)=>({y,reaction:reactions[i],tension:reactions[i]*Math.hypot(y,drop)/drop,compression:reactions[i]*y/drop,length:Math.hypot(y,drop),verticalDisplacement:reactions[i]/stiffness[i]}));
 const wireTension=Math.max(0,...wires.map(w=>w.tension)),rootCompression=wires.reduce((s,w)=>s+w.compression,0);
 nodes.forEach(p=>{p.compression=wires.filter(w=>w.y>p.y).reduce((s,w)=>s+w.compression,0);p.axialStress=p.compression/(Math.PI/4*(p.D**2-(p.D-2*wallMM/1000)**2));p.combinedStress=Math.abs(p.stress)+p.axialStress;});
 const peakCombinedStress=Math.max(...nodes.map(p=>p.combinedStress));
 const peakStress=Math.max(...nodes.map(p=>Math.abs(p.stress))),peakDeflection=Math.max(...nodes.map(p=>Math.abs(p.deflection)));
 return {nodes,rootMoment,halfLift,rootReaction:halfLift-reactions.reduce((s,x)=>s+x,0),wires,wireTension,rootCompression,peakStress,peakCombinedStress,peakDeflection,sparMass,stressRatio:allowable/peakCombinedStress,tip:nodes.at(-1).deflection,ultimateWire:1.5*wireTension,tensionOnlyValid:reactions.every(x=>x>=0),assumptions:{mass,n,wallMM,E,allowable,braced,ultimateFactor:1.5,span,area,braceCount:fractions.length,braceFractions:fractions,cableE,cableDiameterMM}};
}
