import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
const $=s=>document.querySelector(s), host=$('#scene');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#c5d9e0');scene.fog=new THREE.Fog('#c5d9e0',500,2200);
scene.add(new THREE.HemisphereLight(0xe4f3ff,0x596249,2.5));const sun=new THREE.DirectionalLight(0xffedce,3.2);sun.position.set(-80,120,60);scene.add(sun);
const camera=new THREE.PerspectiveCamera(45,1,.08,12000), orbit=new OrbitControls(camera,renderer.domElement);
orbit.enableDamping=true;orbit.minDistance=3;orbit.maxDistance=1000;orbit.maxPolarAngle=Math.PI*.49;
const vehicle=new THREE.Group(),geometryRoot=new THREE.Group();vehicle.add(geometryRoot);scene.add(vehicle);
const partMap=new Map(), colors={carbon:0x283943,rib:0xb89d6c,film:0xece4d1,control:0xd5bd8d,glass:0xafc7ca,gold:0xc9aa70,metal:0xb0c1c6,wire:0x91a9b5,seat:0x3e4f58,rubber:0x1c2730,pilot:0x87979b,prop:0x736249};
const materials=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,roughness:.65,metalness:k==='metal'?.55:0,side:THREE.DoubleSide,transparent:k==='glass'||k==='film',opacity:k==='glass'?.22:k==='film'?.78:1,depthWrite:k!=='glass'})]));
const vec=a=>new THREE.Vector3(...a);
function itemMesh(item){
 let g,m;const mat=materials[item.material]||materials.carbon;
 switch(item.kind){
 case 'mesh':g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(item.vertices,3));g.setIndex(item.indices);g.computeVertexNormals();break;
 case 'rod':{const a=vec(item.a),b=vec(item.b);g=new THREE.CylinderGeometry(item.radius2??item.radius,item.radius,a.distanceTo(b),8);m=new THREE.Mesh(g,mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());break;}
 case 'curve':g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(item.points.map(vec)),Math.max(12,item.points.length*2),item.radius,5,false);break;
 case 'sphere':g=new THREE.SphereGeometry(1,16,10);m=new THREE.Mesh(g,mat);m.position.copy(vec(item.center));m.scale.set(...item.scale);break;
 case 'box':g=new THREE.BoxGeometry(...item.size);m=new THREE.Mesh(g,mat);m.position.copy(vec(item.center));if(item.rotate)m.rotation.set(...item.rotate);break;
 case 'ring':g=new THREE.TorusGeometry(item.radius,item.tube,6,36);m=new THREE.Mesh(g,mat);m.position.copy(vec(item.center));if(item.axis==='x')m.rotation.y=Math.PI/2;if(item.axis==='y')m.rotation.x=Math.PI/2;break;
 case 'dial':g=new THREE.CircleGeometry(item.radius,24);m=new THREE.Mesh(g,materials.carbon);m.position.copy(vec(item.center));break;
 case 'needle':g=new THREE.BoxGeometry(.002,item.radius,.001);m=new THREE.Mesh(g,materials.gold);m.position.copy(vec(item.center));break;
 default:throw Error('Unsupported model component: '+item.kind);
 }return m||new THREE.Mesh(g,mat);
}
// Merge static meshes by material to keep a full component model responsive.
function mergeStatic(root){
 const groups=new Map();root.updateMatrixWorld(true);
 root.traverse(o=>{if(!o.isMesh)return;let list=groups.get(o.material);if(!list)groups.set(o.material,list=[]);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();o.updateMatrixWorld();g.applyMatrix4(o.matrixWorld);list.push(g);});
 root.clear();for(const [mat,list] of groups){let count=0;for(const g of list)count+=g.attributes.position.array.length;const pos=new Float32Array(count),norm=new Float32Array(count);let i=0;for(const g of list){pos.set(g.attributes.position.array,i);norm.set(g.attributes.normal.array,i);i+=g.attributes.position.array.length;g.dispose();}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(norm,3));root.add(new THREE.Mesh(g,mat));}
}
function buildModel(model){
 const staticGroup=new THREE.Group();
 for(const p of model.parts){const root=new THREE.Group(),rotor=new THREE.Group(),content=new THREE.Group();root.position.fromArray(p.pivot||[0,0,0]);root.add(rotor);rotor.add(content);if(p.absolute_items)content.position.copy(root.position).negate();
  for(let i=0;i<p.items.length;i++){const item=structuredClone(p.items[i]);if(p.local_blades&&i===0)item.center=[0,0,0];const mesh=itemMesh(item);if(item.control_motion==='elevator'){const joint=new THREE.Group(),offset=new THREE.Group();joint.position.fromArray(item.control_pivot);offset.position.copy(joint.position).negate();offset.add(mesh);joint.add(offset);joint.userData.ratio=item.control_ratio;content.add(joint);}else content.add(mesh);}
  const moving=p.rotation_rate!=null||p.wheel_radius||['propeller','rudder','elevator','cockpit-controls'].includes(p.id);
  (moving?geometryRoot:staticGroup).add(root);if(moving)partMap.set(p.id,{root,rotor,p});
 }mergeStatic(staticGroup);geometryRoot.add(staticGroup);
}
function box(w,h,d,color,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:1}));m.position.set(x,y,z);scene.add(m);return m;}
box(16000,.1,16000,0x809279,0,-.12,4000);box(45,.05,1200,0x414d50,0,-.04,560);
for(let z=-20;z<1160;z+=45)box(.22,.02,22,0xf4edce,0,0,z);
for(const x of [-21.5,21.5])box(.14,.02,1200,0xf4edce,x,0,560);
for(let z=-30;z<1180;z+=40)for(const x of [-23,23]){box(.18,.42,.18,0xe2c681,x,.21,z);}
for(let i=0;i<4;i++){box(35,8,28,0xb3b9b5,120,4,100+i*60);box(36,.6,30,0x6b7e83,120,8.3,100+i*60);}
const grid=new THREE.GridHelper(12000,240,0x82917d,0x82917d);grid.position.set(0,-.045,4000);scene.add(grid);
let data=null,meta=null,t=0,playing=false,follow=true,previousTime=performance.now(),lastPosition=new THREE.Vector3(),track=null,manifest=[];
function resetCamera(){camera.position.copy(vehicle.position).add(new THREE.Vector3(32,17,-32));orbit.target.copy(vehicle.position);orbit.update();}
function timeLabel(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;}
const fmt=(n,d=1)=>Number(n).toFixed(d);
function sample(time){let a=0,b=data.records.length-1;while(b-a>1){const m=(a+b)>>1;if(data.records[m].t<time)a=m;else b=m;}const x=data.records[a],y=data.records[b],f=THREE.MathUtils.clamp((time-x.t)/(y.t-x.t||1),0,1),r={};for(const k of Object.keys(x))r[k]=typeof x[k]==='number'?THREE.MathUtils.lerp(x[k],y[k],f):x[k];r.psi=x.psi+Math.atan2(Math.sin(y.psi-x.psi),Math.cos(y.psi-x.psi))*f;return r;}
function drawChart(){
 if(!data)return;const c=$('#chart'),w=c.clientWidth,h=c.clientHeight,px=Math.min(devicePixelRatio,2);c.width=w*px;c.height=h*px;const ctx=c.getContext('2d');ctx.scale(px,px);const maxH=Math.max(6,data.maxHeight)*1.1,x=n=>32+n/data.time*(w-40),y=n=>h-23-n/maxH*(h-36);ctx.strokeStyle='#354b55';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(32,8);ctx.lineTo(32,h-23);ctx.lineTo(w-8,h-23);ctx.stroke();ctx.font='10px Arial';ctx.fillStyle='#b5c7cf';ctx.textAlign='right';for(const n of [0,maxH/2,maxH])ctx.fillText(n.toFixed(1),27,y(n)+3);ctx.textAlign='center';for(const n of [0,data.time/2,data.time])ctx.fillText((n/60).toFixed(1),x(n),h-5);ctx.strokeStyle='#dfbf83';ctx.lineWidth=1.7;ctx.beginPath();data.records.forEach((r,i)=>i?ctx.lineTo(x(r.t),y(r.h)):ctx.moveTo(x(r.t),y(r.h)));ctx.stroke();ctx.strokeStyle='#a0d9df';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x(t),8);ctx.lineTo(x(t),h-23);ctx.stroke();
}
function update(){if(!data)return;const r=sample(t),cg=meta.cg;vehicle.position.set(r.east,r.h+cg[2],r.north);vehicle.rotation.set(-r.theta,r.psi,-r.phi,'YXZ');
 if(follow){const delta=vehicle.position.clone().sub(lastPosition);camera.position.add(delta);orbit.target.add(delta);}lastPosition.copy(vehicle.position);
 for(const [id,o] of partMap){if(id==='elevator')o.root.rotation.x=r.elevator;if(id==='rudder')o.root.rotation.y=r.rudder;if(id==='cockpit-controls')o.root.traverse(q=>{if(q.userData.ratio!=null)q.rotation.x=r.elevator*q.userData.ratio;});if(o.p.rotation_rate!=null)o.rotor.rotation[o.p.rotation_axis]=r.t*100/60*2*Math.PI*o.p.rotation_rate;if(id==='propeller')o.rotor.rotation.z=r.t*230/60*2*Math.PI;if(o.p.wheel_radius)o.rotor.rotation.x=r.north/o.p.wheel_radius;}
 $('#height').textContent=fmt(r.h,2);$('#speed').textContent=fmt(r.v,2);$('#power').textContent=fmt(r.power,0);$('#reserve').textContent=fmt(r.reserve/1000,2);$('#elevator').textContent=fmt(r.elevator*180/Math.PI,2)+'°';$('#angles').textContent=fmt(r.phi*180/Math.PI,2)+'° / '+fmt(r.theta*180/Math.PI,2)+'°';$('#helper').textContent=fmt(r.helper,0)+' N';$('#time').textContent=timeLabel(t)+' / '+timeLabel(data.time);$('#seek').value=t;
 $('#phase').textContent=t>=data.time-.1?'پایان آزمون':!data.firstSeparation||t<data.firstSeparation.t?'آماده‌سازی و حرکت زمینی':r.wow?'تماس چرخ‌ها با زمین':data.reached5&&t>=data.reached5.t?'پرواز پس از صعود اولیه':'جدا شدن و صعود';drawChart();
}
async function loadCase(id){playing=false;$('#play').textContent='پخش';$('#scenario').disabled=true;meta=manifest.find(x=>x.id===id);const res=await fetch('../results/'+meta.file,{cache:'no-store'});if(!res.ok)throw Error('دادهٔ سناریو در دسترس نیست');data=await res.json();t=0;geometryRoot.position.set(-meta.cg[1],-meta.cg[2],-(3.875-meta.cg[0]));vehicle.position.set(0,meta.cg[2],0);lastPosition.copy(vehicle.position);resetCamera();
 $('#description').textContent=meta.description;$('#result').textContent=meta.result;$('#summary').textContent=meta.summary;$('#trim').textContent=fmt(data.trim.power,1)+' W';$('#mass').textContent=fmt(meta.mass,2)+' kg';$('#liftoff').textContent=data.liftoff?fmt(data.liftoff.t,1)+' s':'—';$('#distance').textContent=data.liftoff?fmt(data.liftoff.distance,1)+' m':'—';$('#seek').max=data.time;$('#play').disabled=false;$('#scenario').disabled=false;
 if(track){scene.remove(track);track.geometry.dispose();track.material.dispose();}track=new THREE.Line(new THREE.BufferGeometry().setFromPoints(data.records.filter((_,i)=>i%10===0).map(r=>new THREE.Vector3(r.east,r.h+meta.cg[2],r.north))),new THREE.LineBasicMaterial({color:0xc79445,transparent:true,opacity:.65}));scene.add(track);update();
 window.hpaReplay={engine:data.engine,scenario:id,sampleCount:data.records.length,finish:data.outcome};
}
$('#play').onclick=()=>{if(t>=data.time)t=0;playing=!playing;$('#play').textContent=playing?'توقف':'پخش';};$('#seek').oninput=e=>{t=Number(e.target.value);update();};$('#scenario').onchange=e=>loadCase(e.target.value).catch(showError);$('#follow').onclick=()=>{follow=!follow;$('#follow').setAttribute('aria-pressed',String(follow));};$('#reset').onclick=resetCamera;
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();drawChart();}new ResizeObserver(resize).observe(host);
function showError(e){$('#error').hidden=false;$('#error').textContent='خطا: '+e.message;console.error(e);}
function frame(now){const dt=Math.min(.1,(now-previousTime)/1000);previousTime=now;if(data&&playing){t=Math.min(data.time,t+dt*Number($('#rate').value));if(t>=data.time){playing=false;$('#play').textContent='پخش';}update();}orbit.update();renderer.render(scene,camera);requestAnimationFrame(frame);}requestAnimationFrame(frame);
try{const model=await fetch('model.json').then(r=>r.json());buildModel(model);manifest=await fetch('manifest.json').then(r=>r.json());$('#scenario').replaceChildren(...manifest.map(m=>{const o=document.createElement('option');o.value=m.id;o.textContent=m.title;return o;}));await loadCase(manifest[0].id);resize();}catch(e){showError(e);}
