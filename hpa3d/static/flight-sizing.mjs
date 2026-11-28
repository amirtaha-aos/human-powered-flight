// Rev K: preliminary, rigid steady trimmed sizing. SI throughout.
// CD0 includes wing/body/gear/tail zero-lift drag, EXCLUDING lift wires explicitly added.
// Tail induced drag is additional. No measured polar, aeroelasticity or certification.
import {config,thrust,wheelDrive} from './flight-physics.mjs';
import {aircraftLoads} from './flight-loads.mjs';
import {wingScreen} from './wing-structure.mjs';
import {pilotProfiles,initialPilot,stepPilot} from './pilot-physiology.mjs';
export const assumptions=Object.freeze({span:24,area:19.2,wallMM:.6,braceCount:1,cableE:100e9,cableDiameterMM:2.5,wireCd:1.2,cd0:.014,e:.85,cm:-.24312,clmax:1.5,tailClmax:1,tailArea:2,tailSpan:3.2,tailE:.8,tailX:6.55,wingX:1.6,rho:1.225,etaP:.86,etaM:.95,diameter:2.72,pilot:'trained',unknownX:1.6,loadFactor:2,allowable:200e6,E:70e9,deflectionFraction:.05,climb:.1,runway:1190,requested:350,cruiseSeconds:600,speedMargin:1.2,cpFraction:.9});
const baselineSpar=wingScreen({mass:100}).sparMass;
const roundedArea=19.070439978540,roundedSpar=wingScreen({mass:100,rootChord:1}).sparMass;
export function sizingConfig(ledger,changes={}){
 const refinement=ledger.refinement; if(refinement){changes={...refinement.parameters,...changes};ledger=ledger.reference_ledger;}
 const a={...assumptions,...changes},sample=pilotProfiles[a.pilot],p=sample?{...sample,mass:a.pilotMass??sample.mass}:null;
 if(!p||!Number.isFinite(p.mass)||p.mass<40||p.mass>120||![a.span,a.area,a.wallMM,a.rho,a.cd0,a.clmax,a.etaP,a.etaM].every(x=>Number.isFinite(x)&&x>0)||a.span<20||a.span>40||a.area<16||a.area>36||a.wallMM>5||a.etaP>1||a.etaM>1||!Number.isFinite(a.cableDiameterMM)||a.cableDiameterMM<1||a.cableDiameterMM>6||![1,2].includes(a.braceCount)||a.unknownX<0||a.unknownX>7.75)throw new RangeError('sizing inputs');
 if(!Number.isFinite(a.speedMargin)||a.speedMargin<1.05||a.speedMargin>1.5||!Number.isFinite(a.cruiseSeconds)||a.cruiseSeconds<60||a.cruiseSeconds>14400)throw new RangeError('study horizon or speed margin');
 const chordScale=a.area/roundedArea*24/a.span,rootChord=a.currentPointedTip?chordScale:2*a.area/(1.6*a.span);
 const spar=wingScreen({mass:100,span:a.span,area:a.area,wallMM:a.wallMM,rootChord});
 const wingMass=a.currentPointedTip?(12-roundedSpar)*a.area/roundedArea+spar.sparMass:(12-baselineSpar)*a.area/19.2+spar.sparMass;
 const braceFractions=a.braceFractions??(a.braceCount===2?[1/3,2/3]:[.5]);
 // Validate positions with the same beam implementation used for structural screening.
 wingScreen({mass:1,braceFractions});
 // Replace the 0.8 kg wire budget with steel volume + assumed fitting budgets. No strength credit.
 const wireLength=braceFractions.reduce((s,f)=>s+Math.hypot(f*a.span/2,1.45),0);
 const wireMass=2*wireLength*7850*Math.PI*(a.cableDiameterMM/1000)**2/4+(braceFractions.length===2?.6:.4);
 const wireDelta=wireMass-.8,wireDragArea=2*wireLength*a.cableDiameterMM/1000*a.wireCd;
 const dmWing=wingMass-12,dmPilot=p.mass-60;
 const mass=ledger.total_target+dmPilot+dmWing+wireDelta;
 const unknown=ledger.reserve_unallocated+ledger.equipment_unlocated;
 const wingX=a.currentPointedTip?1.6+(ledger.study_centroids.wing-1.6)*chordScale:ledger.study_centroids.wing;
 const moment=ledger.known_cg[0]*ledger.known_mass+dmPilot*ledger.study_centroids.pilot+wingMass*wingX-12*ledger.study_centroids.wing+wireMass*1.67-.8*1.55;
 const cg=(moment+unknown*a.unknownX)/mass,mac=a.currentPointedTip?ledger.mac*chordScale:a.area/a.span*(2/3)*(1+.6+.6*.6)/(1+.6)**2*2;
 const wheelDriveConfig={...ledger.wheel_drive,normal_fraction:Math.max(0,Math.min(1,(cg-1.1)/1.1))};
 return {...config,...a,braceFractions,braceCount:braceFractions.length,mass,profile:p,wingMass,sparMass:spar.sparMass,wireDelta,wireMass,wireDragArea,unknown,cg,cgBounds:[moment/mass,(moment+unknown*7.75)/mass],mac,rootChord,tipChord:a.currentPointedTip?0:1.2*a.area/(1.6*a.span),cgZ:(ledger.known_cg[2]*ledger.known_mass+dmPilot*.86+dmWing*2+wireMass*1.275-.8*.95+unknown*.8)/mass,wheelDrive:wheelDriveConfig,cadence:100,rolling:.02};
}
export function trimAt(v,c,load=1,climb=0){
 const q=.5*c.rho*v*v,W=c.mass*c.g*load;
 let T=0,loads;
 for(let i=0;i<80;i++){
  loads=aircraftLoads(v,W,T,{...c,trimmed:true});
  const next=loads.drag+c.mass*c.g*climb/v;if(Math.abs(next-T)<1e-9){T=next;break;}T=next;
 }
 loads=aircraftLoads(v,W,T,{...c,trimmed:true});
 const {wingLift,tailLift,drag,inducedWing,inducedTail,cl,tailCL,momentResidual}=loads;
 let lo=0,hi=2000;const accessory=7/(c.etaM*c.etaP);
 for(let i=0;i<42;i++){const mid=(lo+hi)/2;if(thrust(v,Math.max(0,mid-accessory),c)>=T)hi=mid;else lo=mid;}
 const power=thrust(v,2000-accessory,c)<T?null:(lo+hi)/2;
 return {v,q,wingLift,tailLift,cl,tailCL,drag,inducedWing,inducedTail,profileDrag:q*c.area*c.cd0,wireDrag:q*c.wireDragArea,thrust:T,power,momentResidual,forceResidual:wingLift+tailLift-W,valid:Math.abs(cl)<=c.clmax&&Math.abs(tailCL)<=c.tailClmax,ReRoot:c.rho*v*c.rootChord/1.81e-5,ReTip:c.rho*v*c.tipChord/1.81e-5};
}
export function stallSpeed(c){
 let lo=2,hi=null;for(let v=2.1;v<=20;v+=.1){if(trimAt(v,c).valid){hi=v;break;}lo=v;}if(hi===null)return null;
 for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(trimAt(mid,c).valid)hi=mid;else lo=mid;}
 return hi;
}
export function operatingPoint(c){
 const stall=stallSpeed(c);if(stall===null)return {stall:null,best:null,curve:[]};
 const floor=c.speedMargin*stall,curve=[];let best=null;
 for(let v=floor;v<=Math.max(14,floor+.1);v+=.04){const t=trimAt(v,c);curve.push(t);if(t.valid&&t.power!==null&&(!best||t.power<best.power))best=t;}
 return {stall,best,curve};
}
export function rotationRun(c,rotation,dt=.025){
 const pilot=initialPilot(c.profile),samples=[];let v=0,x=0,t=0,heat=0;
 // Ground attitude CL=0.85, net lift capped at 85% W. Gear reacts pitching moment.
 // Reaching target speed is NOT solved pitch rotation or lift-off.
 while(t<240&&x<c.runway&&v<rotation){
  const power=stepPilot(pilot,dt,c.requested,c.profile),q=.5*c.rho*v*v;
  const lift=Math.min(.85*c.mass*c.g,q*c.area*.85),normal=c.mass*c.g-lift;
  const drag=q*(c.area*c.cd0+c.wireDragArea)+(q>.01?lift**2/(q*Math.PI*c.e*c.span**2):0);
  const drive=wheelDrive(v,power,normal,false,c),T=thrust(v,drive.propInput,c);
  const next=Math.max(0,v+(T+drive.force-drag-c.rolling*normal)/c.mass*dt);
  x+=(v+next)/2*dt;v=next;t+=dt;heat+=drive.slipHeat*dt;
  if(samples.length===0||t-samples.at(-1).t>=1)samples.push({t,x,v,power,reserve:pilot.remaining});
 }
 const reached=v>=rotation;
 return {reached,time:t,distance:x,speed:v,reserve:pilot.remaining,heat,samples,stop:reached?'rotation-speed':x>=c.runway?'runway':'time-limit'};
}
export function evaluate(ledger,changes={}){
 const c=sizingConfig(ledger,changes),op=operatingPoint(c),p=op.best;
 const limitTrim=p?trimAt(p.v*Math.sqrt(c.loadFactor),c,c.loadFactor):null;
 const structure=wingScreen({mass:limitTrim?limitTrim.wingLift/(c.g*c.loadFactor):c.mass,span:c.span,area:c.area,wallMM:c.wallMM,n:c.loadFactor,E:c.E,allowable:c.allowable,braceCount:c.braceCount,cableE:c.cableE,cableDiameterMM:c.cableDiameterMM,braceFractions:c.braceFractions,rootChord:c.rootChord});
 const ar=c.span*c.span/c.area,aw=2*Math.PI/(1+2/ar),ah=2*Math.PI/(1+2/(c.tailSpan*c.tailSpan/c.tailArea));
 const downwash=2*aw/(Math.PI*ar),tailSlope=ah*c.tailArea*(1-downwash);
 const neutral=(aw*c.area*c.wingX+tailSlope*c.tailX)/(aw*c.area+tailSlope);
 const staticMargin=(neutral-c.cg)/c.mac,staticMarginBounds=c.cgBounds.map(x=>(neutral-x)/c.mac).reverse();
 const run=p?rotationRun(c,c.speedMargin*op.stall):null,climb=p?trimAt(p.v,c,1,c.climb):null;
 const climbSeconds=c.climb>0?5/c.climb:0;
 const reserveAfterClimb=run&&climb?.power!==null?run.reserve-Math.max(0,climb.power-c.profile.cp)*climbSeconds:null;
 const reserveAfterMission=reserveAfterClimb===null?null:reserveAfterClimb-Math.max(0,p.power-c.profile.cp)*c.cruiseSeconds;
 const rpm=230,omega=rpm*2*Math.PI/60,prop=p?{rpm,advanceRatio:p.v/(rpm/60*c.diameter),tipSpeed:Math.hypot(omega*c.diameter/2,p.v),shaftPower:(p.power-7/(c.etaM*c.etaP))*c.etaM,torque:(p.power-7/(c.etaM*c.etaP))*c.etaM/omega,thrust:p.thrust,idealDiskPower:p.thrust*(p.v+Math.sqrt(p.v*p.v+2*p.thrust/(c.rho*Math.PI*(c.diameter/2)**2)))/2}:null;
 const stresses={combinedMPa:structure.peakCombinedStress/1e6,bendingMPa:structure.peakStress/1e6,deflection:structure.peakDeflection,wireUltimate:structure.ultimateWire,rootCompression:structure.rootCompression,sparMass:structure.sparMass,wires:structure.wires,tensionOnlyValid:structure.tensionOnlyValid,stressPass:structure.peakCombinedStress<=c.allowable,deflectionPass:structure.peakDeflection<=c.span/2*c.deflectionFraction};
 const gates={power:!!p&&p.power<=c.profile.cp*c.cpFraction,rotation:!!run?.reached,energy:!!run?.reached&&reserveAfterMission!==null&&reserveAfterMission>=.2*c.profile.wPrime,structureScreen:stresses.stressPass&&stresses.deflectionPass&&stresses.tensionOnlyValid,massClosed:false,stabilityValidated:false,propellerValidated:false,flightReady:false};
 return {revision:'K',c,op,run,climb,climbSeconds,reserveAfterClimb,reserveAfterMission,prop,stresses,neutral,staticMargin,staticMarginBounds,tailVolume:c.tailArea*(c.tailX-c.wingX)/(c.area*c.mac),gates};
}
// Grid is a trade study, NOT a global optimum or a structurally feasible design search.
export function searchGrid(ledger,changes={}){
 const rows=[];
 for(let span=24;span<=34;span+=2)for(let area=20;area<=28;area+=2){if(span*span/area>45)continue;
  const c=sizingConfig(ledger,{...changes,span,area}),op=operatingPoint(c);
  if(op.best)rows.push({span,area,mass:c.mass,power:op.best.power,speed:op.best.v,wingMass:c.wingMass});
 }
 return rows.sort((a,b)=>a.power-b.power);
}
export function maximumCD0(c,targetPower){
 let lo=.001,hi=.04;if(!operatingPoint({...c,cd0:lo}).best||operatingPoint({...c,cd0:lo}).best.power>targetPower)return null;
 for(let i=0;i<24;i++){const cd0=(lo+hi)/2,p=operatingPoint({...c,cd0}).best?.power??Infinity;if(p<=targetPower)lo=cd0;else hi=cd0;}return lo;
}
export function closeSparScreen(ledger,changes={}){
 // Recalculate mass at each wall increment; only the declared beam screen is closed.
 for(let wallMM=.6;wallMM<=4.001;wallMM+=.1){const r=evaluate(ledger,{...changes,wallMM:Number(wallMM.toFixed(1))});if(r.gates.structureScreen)return r;}
 return null;
}
export function supplemental(r){
 const c=r.c,p=r.op.best,omega=230*2*Math.PI/60,J=Math.PI/32*(.03**4-.027**4),A=Math.PI/4*(.03**2-.027**2);
 const maxShaftPower=Math.max(0,c.requested-7/(c.etaM*c.etaP))*c.etaM,T=maxShaftPower/omega;
 const frontLoad=c.mass*c.g*(2.2-c.cg)/1.1,rearLoad=c.mass*c.g-frontLoad;
 return {shaft:{od:.03,id:.027,torque:T,tauMPa:T*.015/J/1e6,twistDegPerM:T/(5e9*J)*180/Math.PI,assumedG:5e9,area:A},crankTorque:c.requested/(100*2*Math.PI/60),meanTangentialPedalForce:c.requested/(100*2*Math.PI/60)/.1725,gear:{frontLoad,rearEach:rearLoad/2,staticTipAngle:Math.atan((.65*Math.max(0,Math.min(1.1,c.cg-1.1))/Math.hypot(1.1,.65))/c.cgZ)*180/Math.PI},gust:p?[1,2].map(u=>({u,n:1+.5*c.rho*p.v*c.area*(2*Math.PI/(1+2/(c.span*c.span/c.area)))*u/(c.mass*c.g)})):[],bank30Load:1/Math.cos(Math.PI/6),wireRequiredUltimateStressMPa:r.stresses.wireUltimate/(Math.PI*(c.cableDiameterMM/1000)**2/4)/1e6,lateralEIRequired:1.5*r.stresses.rootCompression*(c.span/2)**2/Math.PI**2};
}
export function fullStudy(ledger,changes={}){
 const common={pilot:changes.pilot??'trained',speedMargin:changes.speedMargin??1.2,cruiseSeconds:changes.cruiseSeconds??600};
 const baseline=evaluate(ledger,{...common,area:19.070439978540,currentPointedTip:true}),candidate=evaluate(ledger,{...common,span:30,area:22,braceCount:2,wallMM:.8,cableDiameterMM:3,...changes});
 const structural=closeSparScreen(ledger,{...common,span:candidate.c.span,area:candidate.c.area,braceCount:2,cableDiameterMM:4,pilot:candidate.c.pilot});
 const targetCD0=maximumCD0(candidate.c,candidate.c.profile.cp*.9);
 const target=targetCD0===null?null:evaluate(ledger,{...common,span:candidate.c.span,area:candidate.c.area,braceCount:candidate.c.braceCount,wallMM:candidate.c.wallMM,cableDiameterMM:candidate.c.cableDiameterMM,pilot:candidate.c.pilot,cd0:targetCD0});
 const sensitivity=[['density',{rho:1.06}],['efficiency',{etaP:.75,etaM:.90}],['cg-forward',{unknownX:0}],['cg-aft',{unknownX:7.75}],['cm-zero',{cm:0}],['drag-plus-20',{cd0:candidate.c.cd0*1.2}]].map(([id,v])=>{const r=evaluate(ledger,{...candidate.c,...v});return {id,power:r.op.best?.power??null,rotation:r.run?.reached??false,run:r.run?.distance??null,staticMargin:r.staticMargin};});
 let massLo=45,massHi=candidate.c.mass;for(let i=0;i<24;i++){const mass=(massLo+massHi)/2,p=operatingPoint({...candidate.c,mass}).best?.power??Infinity;if(p<=candidate.c.profile.cp*.9)massLo=mass;else massHi=mass;}
 const requiredMass=massLo>45.001?massLo:null;
 return {requiredMass,revision:'K',generatedAt:new Date().toISOString(),baseline,candidate,structural,targetCD0,target,sensitivity,grid:searchGrid(ledger,{...common,braceCount:2,wallMM:.8,cableDiameterMM:3}),extra:supplemental(candidate)};
}
