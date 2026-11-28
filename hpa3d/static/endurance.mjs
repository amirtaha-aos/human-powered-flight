// Rev P: energy ledger over published research points, not a flight-dynamics solver.
export function evaluateMission(data,caseId='endurance30',{cp=data.cp,wPrime=data.wPrime,drop=.1,targetMinutes=30,horizon=7200,dt=.25}={}) {
 const c=data.cases.find(c=>c.id===caseId);if(!c)throw new RangeError('Unknown research case');
 if(!Number.isFinite(cp)||cp<200||cp>400||!Number.isFinite(wPrime)||wPrime<5000||wPrime>25000||![0,.05,.1].includes(drop)||![10,30,60].includes(targetMinutes)||!Number.isFinite(dt)||dt<=0||dt>1||!Number.isFinite(horizon)||horizon<targetMinutes*60||horizon>14400)throw new RangeError('Research inputs');
 const floor=data.reserveFraction*wPrime,groundCost=data.groundSeconds*Math.max(0,data.groundPower-cp);
 const climbCost=c.climbSeconds*Math.max(0,data.climbPower-cp),afterGround=wPrime-groundCost,afterClimb=afterGround-climbCost;
 const common={caseId,cp,wPrime,drop,targetMinutes,floor,groundCost,climbCost,afterGround,afterClimb,power:c.power,climbSeconds:c.climbSeconds,physicalValidation:false,assistedStart:true};
 if(afterGround<floor)return {...common,stage:'reserve_on_ground',airborneSeconds:0,cruiseSeconds:0,remaining:Math.max(floor,afterGround),targetMet:false,targetReserve:null,samples:[]};
 if(c.climbRate<=0)return {...common,stage:'cannot_climb',airborneSeconds:0,cruiseSeconds:0,remaining:afterGround,targetMet:false,targetReserve:null,samples:[]};
 if(afterClimb<floor)return {...common,stage:'reserve_during_climb',airborneSeconds:(afterGround-floor)/Math.max(.001,data.climbPower-cp),cruiseSeconds:0,remaining:floor,targetMet:false,targetReserve:null,samples:[]};
 let w=afterClimb,t=0,targetReserve=null;const samples=[{time:0,remaining:w,cp}];
 for(let i=0;i<Math.ceil(horizon/dt);i++){
  const h=Math.min(dt,horizon-t),mid=t+h/2;
  const currentCP=cp*(1-drop*Math.min(1,(mid+data.groundSeconds+c.climbSeconds)/3600));
  w-=Math.max(0,c.power-currentCP)*h;t+=h;
  if(targetReserve===null&&t>=targetMinutes*60)targetReserve=w;
  if(i%Math.max(1,Math.round(10/dt))===0||w<=floor||t>=horizon)samples.push({time:t,remaining:w,cp:currentCP});
  if(w<=floor)break;
 }
 const stage=w<=floor?'reserve_limit':'horizon';
 return {...common,stage,airborneSeconds:c.climbSeconds+t,cruiseSeconds:t,remaining:w,targetMet:targetReserve!==null&&targetReserve>=floor,targetReserve,samples};
}
export function elasticTwist(point,twist,enabled=true){
 if(!enabled||!twist)return [...point];const y=Math.min(16,Math.abs(point[0])),ys=twist.y;
 let i=1;while(i<ys.length-1&&ys[i]<y)i++;
 const f=(y-ys[i-1])/(ys[i]-ys[i-1]);const theta=(twist.degrees[i-1]+f*(twist.degrees[i]-twist.degrees[i-1]))*Math.PI/180;
 // Viewer x = span, y = height, z = -report x. Rotate about the assumed elastic axis.
 const chord=twist.chord[i-1]+f*(twist.chord[i]-twist.chord[i-1]),axisZ=3.875-(1.6+.05*chord),a=point[1]-2,b=point[2]-axisZ;
 return [point[0],2+a*Math.cos(theta)+b*Math.sin(theta),axisZ-a*Math.sin(theta)+b*Math.cos(theta)];
}
export function reportPayload(data,result){return {studyRevision:data.revision,studyDate:data.studyDate,layout:data.layout,sourceHashes:data.provenance,conditions:{speed:data.speed,span:data.span,area:data.area,pilotMass:data.pilotMass,temperature:data.temperature,altitude:data.altitude,assistedGroundSeconds:data.groundSeconds,climbHeight:data.climbHeight,installationFactor:data.installationFactor},case:data.cases.find(c=>c.id===result.caseId),mission:result,limitations:data.validation};}
