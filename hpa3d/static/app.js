import {loadModel,selectedDesign} from './model-source.js';
import {t,number,getLanguage,setLanguage,localizeTree,addTranslations} from './i18n.js';
import {partTranslations} from './part-translations.js';
addTranslations(partTranslations);
addTranslations([['سهم پیشنهادی از بودجهٔ ۱۲ kg بال؛ تیر، ریب، فیلم و لبهٔ فرار ثابت؛ بدون ایلرون','Share of the 12 kg wing budget: spar, ribs, film and fixed trailing edge; no ailerons']]);
addTranslations([['تحلیل جریان سه‌بعدی','3D flow analysis'],['ساخت بال و بدنه','Wing & body workshop'],['دوربین آزاد ۳۶۰°','Free 360° camera'],['رادر / جهت دماغه','Rudder / nose direction'],['توان درخواستی','Requested power'],['مداومت ۳۰ دقیقه · اختیاری','30-minute endurance · optional'],['گزینهٔ پژوهشی P · مداومت','Research option P · endurance']]);
setLanguage(getLanguage());
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { createAirport } from './airport.js';
import {config,initialFlight,stepFlight} from './flight-physics.mjs';
import {flightConfiguration} from './flight-scenario.mjs';
import {flightStatus,energyMessage} from './flight-readout.mjs';
import {bindDesignStudy} from './design-study-ui.js';
import {pilotProfiles,initialPilot,stepPilot,reserveFraction,timeAboveCP} from './pilot-physiology.mjs';
let activePilot=pilotProfiles.trained,pilotState=initialPilot(activePilot);
let flightConfig={...config};
const freeFollow=new THREE.Vector3();
let lastFlightCamera=null;

let wheelBranchPhase=0;
let flightInputs={power:Math.round(.9*activePilot.cp),cadence:100,ratio:2.3};
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const v3 = a => new THREE.Vector3(...a);
const fa = number;
const state = { amount:0, target:0, selected:null, hidden:new Set(), detached:new Set(), isolate:null, mode:'surface', tour:false, tourPhase:0, spin:false, dimensions:false, ready:false };
const parts = new Map();
const aircraft=new THREE.Group();
let airport,phase=0,flight=initialFlight(),flightAccumulator=0;
Object.assign(state,{workspace:'assembly',cadence:100,slow:.3,flightRunning:false,flightCamera:'chase'});
let renderer, scene, camera, controls, grid, floor, model, boxHelper, dimensionGroup;
let cameraMove=null, lastTime=performance.now(), toastTimeout;
const clockStart=performance.now();
const labelNodes=[];
let hoverId=null,hoverTimer=null;
const viewport=$('#viewport'), host=$('#canvas-host');
const materials={
 belt:{color:0x31556d,metalness:.2,roughness:.72,side:THREE.DoubleSide},
 carbon:{color:0x283943,metalness:.7,roughness:.32},
 rib:{color:0xb89d6c,metalness:.35,roughness:.52},
 film:{color:0xece4d1,metalness:.12,roughness:.38,transparent:true,opacity:.84,depthWrite:false,side:THREE.DoubleSide},
 control:{color:0xd5bd8d,metalness:.22,roughness:.37,transparent:true,opacity:.92,depthWrite:false,side:THREE.DoubleSide},
 glass:{color:0xafc7ca,metalness:.1,roughness:.17,transparent:true,opacity:.21,depthWrite:false,side:THREE.DoubleSide},
 gold:{color:0xc9aa70,metalness:.82,roughness:.29},
 metal:{color:0xb0c1c6,metalness:.86,roughness:.3},
 wire:{color:0x91a9b5,metalness:.65,roughness:.42},
 seat:{color:0x3e4f58,metalness:.08,roughness:.84},
 rubber:{color:0x1c2730,metalness:.02,roughness:.95},
 pilot:{color:0x87979b,metalness:.13,roughness:.64},
 prop:{color:0x736249,metalness:.45,roughness:.28,side:THREE.DoubleSide},
};
const prototypes=Object.fromEntries(Object.entries(materials).map(([name,props])=>[name,new THREE.MeshStandardMaterial(props)]));
const groups=[['wing','بال اصلی','WING'],['control','سطوح کنترل','CONTROLS'],['body','بدنه و سازه','AIRFRAME'],['tail','مجموعهٔ دم','EMPENNAGE'],['drive','پیشرانش انسانی','POWERTRAIN']];
function makeItem(item, part) {
 let geometry,mesh;
 const mat=prototypes[item.material||'carbon'].clone();
 if(item.kind==='mesh'){
  geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(item.vertices,3));geometry.setIndex(item.indices);geometry.computeVertexNormals();
 } else if(item.kind==='dial'){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#111b22';ctx.fillRect(0,0,512,512);ctx.textAlign='center';ctx.textBaseline='middle';
  const max=item.gauge==='airspeed'?60:140,ticks=item.gauge==='airspeed'?24:28;
  for(let i=0;i<=ticks;i++){const angle=(-130+i*260/ticks)*Math.PI/180;ctx.strokeStyle='#eee9dc';ctx.lineWidth=i%4===0?6:3;ctx.beginPath();ctx.moveTo(256+Math.sin(angle)*205,256-Math.cos(angle)*205);ctx.lineTo(256+Math.sin(angle)*(i%4===0?177:190),256-Math.cos(angle)*(i%4===0?177:190));ctx.stroke();if(i%4===0){ctx.fillStyle='#eee9dc';ctx.font='28px sans-serif';ctx.fillText(String(Math.round(i/ticks*max)),256+Math.sin(angle)*151,256-Math.cos(angle)*151);}}
  ctx.fillStyle='#d1b77d';ctx.font='bold 28px sans-serif';ctx.fillText(item.gauge==='airspeed'?'IAS':'CRANK',256,320);ctx.font='25px sans-serif';ctx.fillText(item.gauge==='airspeed'?'km/h':'rpm',256,352);
  ctx.fillStyle='#9aa6ab';ctx.font='16px sans-serif';ctx.fillText('CONCEPT SCALE',256,392);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;mat.map=texture;mat.color.set(0xffffff);mat.side=THREE.DoubleSide;mat.roughness=1;
  geometry=new THREE.CircleGeometry(item.radius,64);mesh=new THREE.Mesh(geometry,mat);mesh.position.copy(v3(item.center));mesh.rotation.y=Math.PI;
 } else if(item.kind==='needle'){
  geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-.001,0,0,.001,0,0,0,item.radius,0],3));geometry.setIndex([0,1,2]);geometry.computeVertexNormals();mat.side=THREE.DoubleSide;mesh=new THREE.Mesh(geometry,mat);mesh.position.copy(v3(item.center));
 } else if(item.kind==='rod'){
  const a=v3(item.a),b=v3(item.b);geometry=new THREE.CylinderGeometry(item.radius2,item.radius,a.distanceTo(b),10,1);mesh=new THREE.Mesh(geometry,mat);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());
 } else if(item.kind==='curve'){
  const pts=item.points.map(v3);const path=new THREE.CatmullRomCurve3(pts,false,'centripetal');geometry=new THREE.TubeGeometry(path,Math.max(12,pts.length*2),item.radius,5,false);
 } else if(item.kind==='sphere'){
  geometry=new THREE.SphereGeometry(1,24,16);mesh=new THREE.Mesh(geometry,mat);mesh.position.copy(v3(item.center));mesh.scale.set(...item.scale);
 } else if(item.kind==='box'){
  geometry=new THREE.BoxGeometry(...item.size);mesh=new THREE.Mesh(geometry,mat);mesh.position.copy(v3(item.center));if(item.rotate)mesh.rotation.set(...item.rotate);
 } else if(item.kind==='ring'){
  geometry=new THREE.TorusGeometry(item.radius,item.tube,8,48);mesh=new THREE.Mesh(geometry,mat);mesh.position.copy(v3(item.center));if(item.axis==='x')mesh.rotation.y=Math.PI/2;if(item.axis==='y')mesh.rotation.x=Math.PI/2;
 }
 if(!geometry)throw Error(`Unknown shape ${item.kind}`);
 mesh ||= new THREE.Mesh(geometry,mat);
 mesh.userData={partId:part.id,role:item.role||'structure',baseOpacity:mat.opacity,materialName:item.material};
 mesh.userData.item=item;
 mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;
 return mesh;
}
function toast(text){$('#toast').textContent=t(text);$('#toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').classList.remove('show'),2400);}
function initScene(){
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;renderer.setClearColor(0x000000,0);host.appendChild(renderer.domElement);
 scene=new THREE.Scene();scene.add(aircraft);airport=createAirport();airport.visible=false;scene.add(airport);scene.fog=new THREE.Fog(0x151e27,42,95);
 camera=new THREE.PerspectiveCamera(36,host.clientWidth/host.clientHeight,.04,200);
 camera.position.set(18,12,25);
 controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.25,0);controls.enableDamping=true;controls.dampingFactor=.065;controls.minDistance=.55;controls.maxDistance=75;controls.maxPolarAngle=Math.PI*.49;controls.autoRotateSpeed=.6;
 controls.addEventListener('start',()=>{cameraMove=null;});
 scene.add(new THREE.HemisphereLight(0xddebf5,0x5d5348,2.1));
 const key=new THREE.DirectionalLight(0xffeed3,3.3);key.position.set(-10,17,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-23;key.shadow.camera.right=23;key.shadow.camera.top=20;key.shadow.camera.bottom=-20;key.shadow.normalBias=.03;key.shadow.bias=-.0002;key.shadow.radius=4;scene.add(key);
 const rim=new THREE.DirectionalLight(0x8ab9df,2.8);rim.position.set(10,8,-12);scene.add(rim);
 const fill=new THREE.DirectionalLight(0xe3c48d,1.4);fill.position.set(8,4,10);scene.add(fill);
 const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
 floor=new THREE.Mesh(new THREE.CircleGeometry(65,96),new THREE.MeshStandardMaterial({color:0x04080c,roughness:.95,metalness:.04,envMapIntensity:.12}));floor.rotation.x=-Math.PI/2;floor.position.y=-.042;floor.receiveShadow=true;scene.add(floor);
 grid=new THREE.GridHelper(64,64,0x3b4d5b,0x2d3c48);grid.position.y=-.028;grid.material.transparent=true;grid.material.opacity=.28;scene.add(grid);
 boxHelper=new THREE.Box3Helper(new THREE.Box3(),0xd8bb85);boxHelper.material.transparent=true;boxHelper.material.opacity=.3;boxHelper.visible=false;scene.add(boxHelper);
 const ro=new ResizeObserver(()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);});ro.observe(host);
}
function addModel(){
 for(const part of model.parts){
  const root=new THREE.Group();root.name=part.id;
  part.base=part.pivot?v3(part.pivot):new THREE.Vector3();root.position.copy(part.base);
  const rotor=new THREE.Group();root.add(rotor);const content=new THREE.Group();rotor.add(content);if(part.absolute_items)content.position.copy(part.base).multiplyScalar(-1);part.rotor=rotor;
  for(let i=0;i<part.items.length;i++){
   const item=part.items[i];if(part.local_blades&&i===0)item.center=[0,0,0];
   const mesh=makeItem(item,part);
   if(item.control_motion==='elevator'){
    const joint=new THREE.Group(),offset=new THREE.Group();joint.position.copy(v3(item.control_pivot));offset.position.copy(joint.position).multiplyScalar(-1);offset.add(mesh);joint.add(offset);joint.userData.elevatorRatio=item.control_ratio;content.add(joint);
   }else content.add(mesh);
  }
  if(part.belt_path){part.path=new THREE.CatmullRomCurve3(part.belt_path.map(v3),true,'centripetal');part.markers=[];for(let j=0;j<5;j++){const m=new THREE.Mesh(new THREE.SphereGeometry(.011,8,6),prototypes.gold.clone());root.add(m);part.markers.push(m);}}
  root.userData.partId=part.id;aircraft.add(root);parts.set(part.id,{...part,root,localAmount:0});
 }
 $('#part-count').textContent=fa(parts.size);
 makeDimensions();renderList();
}
function makeDimensions(){
 dimensionGroup=new THREE.Group();scene.add(dimensionGroup);
 const material=new THREE.LineBasicMaterial({color:0xc9ad77,transparent:true,opacity:.6});
 function dimension(a,b,label){
  const pts=[v3(a),v3(b)];dimensionGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),material));
  for(const p of pts){const edge=[p.clone().add(new THREE.Vector3(0,-.15,0)),p.clone().add(new THREE.Vector3(0,.15,0))];dimensionGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(edge),material));}
  const el=document.createElement('div');el.className='dimension-label';el.textContent=label;$('#dimensions').appendChild(el);labelNodes.push({el,position:pts[0].clone().add(pts[1]).multiplyScalar(.5).add(new THREE.Vector3(0,.23,0))});
 }
 dimension([-model.span/2,2.4,3.25],[model.span/2,2.4,3.25],model.span.toFixed(3)+' m');dimension([1.15,.45,3.875-(model.nose_x||0)],[1.15,.45,-3.875],model.length.toFixed(3)+' m');
 dimensionGroup.visible=false;labelNodes.forEach(l=>l.el.hidden=true);
}
function renderList(){
 const query=$('#search').value.trim().toLowerCase(),list=$('#parts-list');const oldOpen=new Set([...list.querySelectorAll('details[open]')].map(el=>el.dataset.category));const first=!list.children.length;list.replaceChildren();let total=0;
 for(const [category,name,en] of groups){
  const matched=[...parts.values()].filter(p=>(state.workspace!=='drive'||p.category==='drive'||p.id==='pilot'||p.id==='seat'||p.id==='front-support'||p.id==='boom'||p.id.startsWith('wheel-')||p.id==='nose-fork'||p.id==='nose-steering-link'||p.id==='gear')&&p.category===category&&(!query||`${p.name} ${p.en}`.toLowerCase().includes(query)));
  if(!matched.length)continue;total+=matched.length;
  const section=document.createElement('details');section.className='part-group';section.dataset.category=category;section.open=!!query||first||oldOpen.has(category);
  const summary=document.createElement('summary');summary.append(document.createTextNode(t(name)));const sn=document.createElement('span');sn.textContent=`${en} / ${String(matched.length).padStart(2,'0')}`;summary.appendChild(sn);section.appendChild(summary);
  for(const part of matched){
   const row=document.createElement('div');row.className='part-row';row.dataset.part=part.id;
   const main=document.createElement('button');main.className='part-main';main.innerHTML='<svg><use href="#i-cube"/></svg>';const label=document.createElement('span');label.textContent=t(part.name);main.appendChild(label);const dot=document.createElement('i');dot.className='detached-dot';main.appendChild(dot);main.addEventListener('click',()=>selectPart(part.id));
   const eye=document.createElement('button');eye.className='eye-btn';eye.innerHTML='<svg><use href="#i-eye"/></svg>';eye.title=t(`نمایش / پنهان‌کردن ${part.name}`);eye.setAttribute('aria-label',eye.title);eye.addEventListener('click',()=>toggleHidden(part.id));row.append(main,eye);section.appendChild(row);
  }list.appendChild(section);
 }if(!total)list.innerHTML='<div class="empty-list">قطعه‌ای با این نام پیدا نشد.</div>';refreshRows();
}
function refreshRows(){for(const row of $$('.part-row')){const id=row.dataset.part;row.classList.toggle('selected',id===state.selected);row.classList.toggle('hidden-part',state.hidden.has(id));row.classList.toggle('is-detached',state.detached.has(id));row.querySelector('.eye-btn').setAttribute('aria-pressed',String(!state.hidden.has(id)));}}
function selectPart(id){
 state.selected=id;refreshRows();
 for(const part of parts.values())part.root.traverse(obj=>{if(obj.isMesh){obj.material.emissive.set(id===part.id?0x9c742e:0x000000);obj.material.emissiveIntensity=id===part.id?.19:0;}});
 const inspector=$('#inspector');
 if(!id){inspector.innerHTML='<div class="inspector-empty"><svg><use href="#i-cube"/></svg><strong>جزئیات هر قطعه، یک کلیک دورتر</strong><p>روی مدل یا نام قطعه کلیک کنید.</p></div>';boxHelper.visible=false;localizeTree(inspector);return;}
 const part=parts.get(id);inspector.replaceChildren();
 const en=document.createElement('div');en.className='part-en';en.textContent=part.en;const h=document.createElement('h3');h.textContent=part.name;const desc=document.createElement('p');desc.className='part-desc';desc.textContent=part.description;inspector.append(en,h,desc);
 for(const [title,value] of [['ابعاد',part.dimension],['متریال پیشنهادی',part.material],[part.mass_status||'جرم هدف',massLabel(part.mass)],['مبنای جرم',part.mass_basis],['مرکز جرم فرضی x',fa(+part.cg[0].toFixed(3))+' متر از دماغه']]){const row=document.createElement('div');row.className='spec-line';const a=document.createElement('span');a.textContent=title;const b=document.createElement('b');b.textContent=value;row.append(a,b);inspector.appendChild(row);}
 const buttons=document.createElement('div');buttons.className='part-buttons';
 const actions=[['detach-part',state.detached.has(id)?'وصل‌کردن':'جداکردن',()=>{state.detached.has(id)?state.detached.delete(id):state.detached.add(id);state.tour=false;selectPart(id);},state.detached.has(id)],['isolate-part',state.isolate===id?'نمایش همه':'نمایش تکی',()=>{state.isolate=state.isolate===id?null:id;syncVisibility();selectPart(id);focus(state.isolate);},state.isolate===id],['focus-part','تمرکز',()=>focus(id),false]];
 for(const [bid,title,fn,on] of actions){const btn=document.createElement('button');btn.id=bid;btn.textContent=title;btn.classList.toggle('on',on);btn.addEventListener('click',fn);buttons.appendChild(btn);}inspector.appendChild(buttons);localizeTree(inspector);
}
function toggleHidden(id){state.hidden.has(id)?state.hidden.delete(id):state.hidden.add(id);syncVisibility();refreshRows();}
function syncVisibility(){for(const [id,part] of parts)part.root.visible=!state.hidden.has(id)&&(!state.isolate||id===state.isolate)&&(state.workspace!=='drive'||part.category==='drive'||id==='pilot'||id==='seat'||id==='front-support'||id==='boom'||id.startsWith('wheel-')||id==='nose-fork'||id==='nose-steering-link'||id==='gear');}
function setMode(mode){
 state.mode=mode;$$('[data-mode]').forEach(el=>el.classList.toggle('active',el.dataset.mode===mode));
 for(const part of parts.values())part.root.traverse(obj=>{
  if(!obj.isMesh)return;const {role,baseOpacity}=obj.userData;
  if(role==='skin'||role==='canopy'||role==='boom_shell'){
   obj.visible=mode!=='skeleton';obj.material.opacity=mode==='xray'?(role==='canopy'?.065:.14):baseOpacity;obj.material.depthWrite=false;
  }
 });
}
function animateCamera(position,target){cameraMove={from:camera.position.clone(),to:position.clone(),targetFrom:controls.target.clone(),targetTo:target.clone(),start:performance.now(),duration:850};}
function focus(id=null){
 const box=new THREE.Box3();if(id){box.setFromObject(parts.get(id).root);}else{for(const part of parts.values())if(part.root.visible)box.expandByObject(part.root);}
 if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3());const size=box.getSize(new THREE.Vector3());
 const distance=Math.max(size.y,size.x/Math.max(.3,camera.aspect),size.z*.68)/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2))*1.45;
 let direction=camera.position.clone().sub(controls.target).normalize();if(direction.length()<.1)direction.set(.5,.4,.7).normalize();
 animateCamera(center.clone().addScaledVector(direction,Math.max(1.1,distance)),center);
}
function setView(view,{immediate=false}={}){
 if(document.body.dataset.cockpit==='true'){state.hidden.delete('pilot');state.hidden.delete('canopy');syncVisibility();}
 document.body.dataset.cockpit='false';
 const mobile=host.clientWidth<650;const portraitScale=Math.max(1,1.15/camera.aspect);const distance=(state.workspace==='drive'?(state.target>.4?19:12):(state.target>.4?44:33)*(model.span/24))*(mobile?Math.max(1.12,portraitScale):1);
 const directions={perspective:[.56,.36,.73],top:[0,1,.001],side:[1,.08,.02],front:[0,.17,1]};const dir=v3(directions[view]).normalize();const target=new THREE.Vector3(0,1.3,0);
 const position=target.clone().addScaledVector(dir,distance);
 if(immediate){cameraMove=null;camera.position.copy(position);controls.target.copy(target);controls.update();}else animateCamera(position,target);
 $$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
}
function setAmount(amount,{stopTour=true}={}){
 state.target=THREE.MathUtils.clamp(amount,0,1);if(stopTour)state.tour=false;
 $('#explode').value=Math.round(state.target*100);$('#explode-value').innerHTML=`${Math.round(state.target*100)}<span>%</span>`;
 $('#mode-label').textContent=t(state.target>.01?'نمای بازشده':'مونتاژ کامل');$('#tour').classList.toggle('on',state.tour);
}
function reset(){$('#elevator-preview').value=0;if(state.workspace==='flight')setWorkspace('assembly');phase=0;$('#pilot-visible').checked=true;$('#search').value='';$('#parts-list').replaceChildren();renderList();state.hidden.clear();state.detached.clear();state.isolate=null;state.spin=false;state.dimensions=false;state.tour=false;$('#spin').checked=false;$('#labels').checked=false;$('#auto-rotate').checked=false;$('#grid').checked=true;controls.autoRotate=false;grid.visible=true;setAmount(0);setMode('surface');syncVisibility();selectPart(null);setView('perspective');toast('همهٔ اجزا به حالت اولیه برگشتند');}
function bindEvents(){
 bindStudio();bindBalance();bindLanguage();
 $('#design-select').addEventListener('change',e=>{if(e.target.value==='endurance30'){location.href='endurance.html?returnLayout='+model.layout+'&returnDesign='+selectedDesign;return;}const url=new URL(location.href);url.searchParams.set('design',e.target.value);location.href=url.href;});
 $('#endurance-study').addEventListener('click',()=>location.href='endurance.html?returnLayout='+model.layout+'&returnDesign='+selectedDesign);
 $('#refinement-link').href='refinement.html?layout='+model.layout;
 $('#layout-select').addEventListener('change',e=>{const url=new URL(location.href);url.searchParams.set('layout',e.target.value);location.href=url.href;});
 bindDesignStudy(model,(c,inputs)=>{flightConfig=flightConfiguration(inputs,model.mass_properties,activePilot.id);flightInputs=inputs;$('#pilot-mass').value=inputs.pilot;state.cadence=inputs.cadence;$('#cadence').value=inputs.cadence;$('#flight-power').value=inputs.power;setWorkspace('flight');});
 $('#explode').addEventListener('input',e=>setAmount(Number(e.target.value)/100));
 $('#explode-btn').addEventListener('click',()=>{setAmount(1);if(camera.position.distanceTo(controls.target)<37)setView('perspective');});
 $('#assemble-btn').addEventListener('click',()=>{state.detached.clear();state.isolate=null;syncVisibility();setAmount(0);refreshRows();if(state.selected)selectPart(state.selected);});
 $('#tour').addEventListener('click',()=>{state.tour=!state.tour;state.tourPhase=0;$('#tour').classList.toggle('on',state.tour);if(state.tour){setAmount(1,{stopTour:false});setView('perspective');}});
 $('#search').addEventListener('input',renderList);
 $$('[data-mode]').forEach(el=>el.addEventListener('click',()=>setMode(el.dataset.mode)));
 $$('[data-view]').forEach(el=>el.addEventListener('click',()=>setView(el.dataset.view)));
 $('#reset').addEventListener('click',reset);$('#fit').addEventListener('click',()=>focus());
 $('#spin').addEventListener('change',e=>state.spin=e.target.checked);$('#labels').addEventListener('change',e=>state.dimensions=e.target.checked);$('#grid').addEventListener('change',e=>grid.visible=e.target.checked);$('#auto-rotate').addEventListener('change',e=>controls.autoRotate=e.target.checked);
 for(const id of ['help-btn','about-btn'])$('#'+id).addEventListener('click',()=>$('#help').showModal());$('#help .close-dialog').addEventListener('click',()=>$('#help').close());$('#help').addEventListener('click',e=>{if(e.target===$('#help'))$('#help').close();});
 $('#capture').addEventListener('click',()=>{renderer.render(scene,camera);renderer.domElement.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`HPA24-${state.target>.1?'exploded':'assembled'}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('تصویر سه‌بعدی ذخیره شد');});});
 document.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||$('#help').open||$('#balance-dialog').open||$('#study-dialog').open||e.target instanceof HTMLSelectElement)return;if(e.key.toLowerCase()==='e'){setAmount(state.target>.5?0:1);setView('perspective');}if(e.key.toLowerCase()==='r')reset();if(e.key==='Escape'){hideHover();state.isolate=null;syncVisibility();selectPart(null);}if(e.key==='?')$('#help').showModal();});
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
 function hit(e){const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const meshes=[];for(const p of parts.values())if(p.root.visible)p.root.traverse(obj=>{if(obj.isMesh&&obj.visible&&obj.userData.partId)meshes.push(obj);});return raycaster.intersectObjects(meshes,false)[0];}
 renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
 renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;if(Math.hypot(e.clientX-down[0],e.clientY-down[1])<5){const h=hit(e);selectPart(h?h.object.userData.partId:null);}down=null;});
 renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons||state.workspace==='flight'){hideHover();return;}const h=hit(e);const id=h?.object.userData.partId;if(id&&parts.has(id)){showHover(id,e.clientX,e.clientY);renderer.domElement.style.cursor='pointer';}else{hideHover();renderer.domElement.style.cursor='grab';}});
 renderer.domElement.addEventListener('pointerdown',hideHover);
 renderer.domElement.addEventListener('pointerleave',hideHover);
 $('#parts-list').addEventListener('pointermove',e=>{const row=e.target.closest('.part-row');if(row)showHover(row.dataset.part,e.clientX,e.clientY);else hideHover();});
 $('#parts-list').addEventListener('pointerleave',hideHover);
 $('#parts-list').addEventListener('scroll',hideHover);
 $('#parts-list').addEventListener('focusin',e=>{const row=e.target.closest('.part-row');if(row){const r=row.getBoundingClientRect();showHover(row.dataset.part,r.left,r.top);}});
 $('#parts-list').addEventListener('focusout',hideHover);
 window.addEventListener('blur',hideHover);window.addEventListener('resize',hideHover);

}
function frame(time){
 requestAnimationFrame(frame);const dt=Math.min(.05,(time-lastTime)/1000);lastTime=time;
 if(state.tour){state.tourPhase+=dt*.7;setAmount((1-Math.cos(state.tourPhase))/2,{stopTour:false});}
 const animationDt=state.workspace==='flight'?dt*Number($('#flight-rate').value):dt;
 if(state.spin&&(state.workspace!=='flight'||state.flightRunning))phase+=animationDt*state.cadence/60*2*Math.PI*(state.workspace==='flight'?(pilotState.delivered>0?1:0):state.slow);
 updateFlight(dt);updatePilot(phase);
 if(state.workspace==='flight'){if(state.flightRunning&&flight.wheelActive)wheelBranchPhase+=animationDt*flight.speed/(flightConfig.wheelDrive.radius*flightConfig.wheelDrive.ratio);}else wheelBranchPhase=phase;
 const smooth=1-Math.exp(-dt*5);state.amount=THREE.MathUtils.lerp(state.amount,state.target,smooth);
 for(const [id,part] of parts){
  const desired=state.detached.has(id)?1:state.amount;part.localAmount=THREE.MathUtils.lerp(part.localAmount,desired,smooth);
  part.root.position.copy(part.base).addScaledVector(v3(part.explode),part.localAmount);
  if(part.steerable)part.root.rotation.y=state.workspace==='flight'?flight.noseSteer:0;
  if(id==='rudder')part.root.rotation.y=state.workspace==='flight'?-flight.rudder:0;
  const elevatorAngle=shownElevator();
  if(id==='elevator')part.root.rotation.x=elevatorAngle;
  if(id==='cockpit-controls')part.root.traverse(o=>{if(o.userData.elevatorRatio!=null)o.rotation.x=elevatorAngle*o.userData.elevatorRatio;});
  if(part.rotation_rate!=null)part.rotor.rotation[part.rotation_axis]=phase*part.rotation_rate;
  if(id==='wheel-driver')part.rotor.rotation.x=wheelBranchPhase;
  if(id==='wheel-freewheel')part.rotor.rotation.x=wheelBranchPhase*2;
  if(part.wheel_radius){
   if(state.workspace==='flight'){if(state.flightRunning)part.wheelAngle=(part.wheelAngle||0)+Math.max(0,flight.speed+(part.cg[1]||0)*flight.yawRate)*animationDt/part.wheel_radius;part.rotor.rotation.x=part.wheelAngle||0;}
   else part.rotor.rotation.x=phase*2;
  }
  if(id==='propeller')part.rotor.rotation.z=-phase*2.3;
  if(part.markers)for(let j=0;j<part.markers.length;j++)part.markers[j].position.copy(part.path.getPointAt((((id==='wheel-chain'?wheelBranchPhase:phase)/(2*Math.PI)*part.belt_distance_per_crank_turn/part.path.getLength())+j/part.markers.length)%1));
  if(id==='crank')part.root.traverse(o=>{if(o.userData.item?.pedal)o.rotation.x=-phase;});
  if(id==='instruments')part.root.traverse(o=>{const item=o.userData.item;if(item?.kind==='needle'){const value=item.gauge==='airspeed'?(state.workspace==='flight'?flight.airspeed*3.6*Math.sqrt(flightConfig.rho/1.225):0):(state.workspace==='flight'?(state.flightRunning&&pilotState.delivered>0?state.cadence:0):(state.spin?state.cadence:0));const max=item.gauge==='airspeed'?60:140;o.rotation.z=THREE.MathUtils.degToRad(-130+260*Math.min(1,value/max));}});
 }
 updateControlCables();
 if(cameraMove){const t=Math.min(1,(time-cameraMove.start)/cameraMove.duration);const k=t*t*(3-2*t);camera.position.lerpVectors(cameraMove.from,cameraMove.to,k);controls.target.lerpVectors(cameraMove.targetFrom,cameraMove.targetTo,k);if(t===1)cameraMove=null;}
 if(state.workspace==='flight'){
  flightCamera();
  if(state.flightCamera!=='cockpit'&&innerWidth>740){const w=host.clientWidth,h=host.clientHeight,panel=$('.flight-controls').getBoundingClientRect().height;camera.setViewOffset(w,h,0,Math.min(h*.28,panel*.52),w,h);}else camera.clearViewOffset();
 }else{camera.clearViewOffset();controls.update();}
 if(state.selected&&parts.get(state.selected).root.visible){boxHelper.box.setFromObject(parts.get(state.selected).root);boxHelper.visible=true;}else boxHelper.visible=false;
 const showDims=state.workspace!=='flight'&&state.dimensions&&state.amount<.02&&!state.isolate&&state.detached.size===0;dimensionGroup.visible=showDims;
 for(const label of labelNodes){label.el.hidden=!showDims;if(showDims){const p=label.position.clone().project(camera);label.el.style.left=((p.x+1)/2*host.clientWidth)+'px';label.el.style.top=((-p.y+1)/2*host.clientHeight)+'px';}}
 renderer.render(scene,camera);
}

function updatePilot(angle){
 const pilot=parts.get('pilot');if(!pilot)return;
 const fatigue=state.workspace==='flight'?1-reserveFraction(pilotState,activePilot):0;
 const head=pilot.items[0];pilot.root.traverse(o=>{if(o.userData.item===head){o.position.copy(v3(head.center));o.position.y-=fatigue*.035;o.position.z+=fatigue*.035;}});
 const up=new THREE.Vector3(0,1,0);
 for(const side of [-1,1]){
  const a=angle+(side<0?Math.PI:0),hip=new THREE.Vector3(side*.10,.65,3.875-1.30),foot=new THREE.Vector3(side*.245,.8+.1725*Math.cos(a),3.875-.4+.1725*Math.sin(a));
  const dir=foot.clone().sub(hip),d=dir.length(),L=.55;dir.normalize();
  const perpendicular=new THREE.Vector3(0,-dir.z,dir.y);if(perpendicular.y<0)perpendicular.negate();perpendicular.normalize();
  const knee=hip.clone().addScaledVector(dir,d/2).addScaledVector(perpendicular,Math.sqrt(Math.max(.0001,L*L-d*d/4)));
  pilot.root.traverse(o=>{const item=o.userData.item;if(!item||item.side!==side)return;
   if(item.limb==='foot'){o.position.copy(foot);return;}
   const p=item.limb==='thigh'?hip:knee,q=item.limb==='thigh'?knee:foot;
   if(item.limb==='thigh'||item.limb==='shin'){o.position.copy(p).add(q).multiplyScalar(.5);const delta=q.clone().sub(p);o.quaternion.setFromUnitVectors(up,delta.clone().normalize());o.scale.y=delta.length()/v3(item.a).distanceTo(v3(item.b));}
  });
 }
}
function setWorkspace(mode){
 hideHover();document.body.dataset.cockpit='false';lastFlightCamera=null;state.workspace=mode;state.isolate=null;state.hidden.clear();state.detached.clear();setAmount(0);state.amount=0;state.dimensions=false;$('#labels').checked=false;cameraMove=null;controls.autoRotate=false;$('#auto-rotate').checked=false;
 document.body.dataset.workspace=mode;$$('[data-workspace]').forEach(b=>b.classList.toggle('active',b.dataset.workspace===mode));
 airport.visible=mode==='flight';floor.visible=mode!=='flight';grid.visible=mode!=='flight'&&$('#grid').checked;
 scene.fog=mode==='flight'?new THREE.Fog(0xb4cbd5,350,1800):new THREE.Fog(0x151e27,42,95);scene.background=mode==='flight'?new THREE.Color(0xb4cbd5):null;camera.far=mode==='flight'?2500:200;camera.updateProjectionMatrix();
 aircraft.position.set(0,0,0);aircraft.rotation.set(0,0,0);camera.up.set(0,1,0);controls.enabled=mode!=='flight';controls.maxPolarAngle=Math.PI*.49;
 $('#pilot-visible').checked=true;state.flightRunning=false;state.spin=mode!=='assembly';$('#spin').checked=state.spin;setMode(mode==='drive'?'xray':'surface');syncVisibility();selectPart(null);
 if(mode==='drive'){animateCamera(new THREE.Vector3(11,5.5,8).multiplyScalar(host.clientWidth<650?1.25:1),new THREE.Vector3(0,1,0));$('#search').value='';renderList();toast(getLanguage()==='en'?'Crank → prop drive / clutch → chain → wheel':'رکاب ← انتقال ملخ / کلاچ ← زنجیر ← چرخ');}
 else if(mode==='flight'){flightLog=[];lastLog=-1;flightAccumulator=0;flight=initialFlight(false,flightConfig);resetPilot();$('#flight-run').textContent=t('شروع حرکت');flightCamera();}
 else {renderList();setView('perspective');}
}
function bindStudio(){
 $('#flight-sizing').addEventListener('click',()=>location.href=(model.refinement?'/refinement.html?layout=':'/flight-sizing.html?layout=')+model.layout);
 $('#wing-workshop').addEventListener('click',()=>location.href='/airframe-guide.html?design='+selectedDesign+'&layout='+model.layout);
 $('#pilot-profile').addEventListener('change',()=>{activePilot=pilotProfiles[$('#pilot-profile').value];$('#pilot-mass').value=activePilot.mass;flightInputs.power=Math.round(.9*activePilot.cp);$('#flight-power').value=flightInputs.power;applyPilot();});
 $('#pilot-mass').addEventListener('change',()=>{if(!$('#pilot-mass').checkValidity()){$('#pilot-mass').value=activePilot.mass;}applyPilot();});
 applyPilot();$('#flight-power').value=flightInputs.power;
 $$('[data-power-preset]').forEach(b=>b.addEventListener('click',()=>{$('#flight-power').value=b.dataset.powerPreset==='cut'?0:b.dataset.powerPreset==='burst'?450:Math.round(.9*activePilot.cp);}));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.flightRunning){state.flightRunning=false;flightAccumulator=0;$('#flight-run').textContent=t('ادامهٔ پرواز');}});
 window.addEventListener('keydown',e=>{if(state.workspace!=='flight'||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();$('#flight-rudder').value=e.code==='ArrowRight'?15:-15;}});
 window.addEventListener('keyup',e=>{if(state.workspace==='flight'&&(e.code==='ArrowLeft'||e.code==='ArrowRight'))$('#flight-rudder').value=0;});

 $$('[data-workspace]').forEach(b=>b.addEventListener('click',()=>setWorkspace(b.dataset.workspace)));
 $('#cadence').addEventListener('input',e=>{state.cadence=+e.target.value;$('#rpm-value').textContent=fa(state.cadence)+' / '+fa(state.cadence*2.3);});
 $('#slow-motion').addEventListener('change',e=>state.slow=e.target.checked?.3:1);
 $('#pilot-visible').addEventListener('change',e=>{e.target.checked?state.hidden.delete('pilot'):state.hidden.add('pilot');syncVisibility();refreshRows();});
 $('#cockpit-view').addEventListener('click',()=>{if(state.workspace==='flight'){state.flightCamera='cockpit';return;}document.body.dataset.cockpit='true';state.isolate=null;state.hidden.add('canopy');state.hidden.add('pilot');syncVisibility();animateCamera(new THREE.Vector3(.16,1.22,2.30),new THREE.Vector3(0,.85,3.875+.6));});
 $('#drive-close').addEventListener('click',()=>{setWorkspace('drive');const target=new THREE.Vector3(0,1.03,2.7),offset=new THREE.Vector3(4.8,2.0,3.5).multiplyScalar(host.clientWidth<650?1.3:1);animateCamera(target.clone().add(offset),target);});
 $('#flight-run').addEventListener('click',()=>{if(flight.terminated||pilotState.elapsed>=900){toast(getLanguage()==='en'?'Reset on runway to start another run.':'برای اجرای دوباره، «شروع از باند» را بزنید.');return;}state.flightRunning=!state.flightRunning;$('#flight-run').textContent=t(state.flightRunning?'توقف موقت':'ادامهٔ پرواز');});
 $('#flight-ground').addEventListener('click',()=>{flightLog=[];lastLog=-1;flightAccumulator=0;flight=initialFlight(false,flightConfig);resetPilot();lastFlightCamera=null;state.flightRunning=false;$('#flight-power').value=flightInputs.power;$('#flight-run').textContent=t('شروع حرکت');});
 $('#flight-air').addEventListener('click',()=>{flightLog=[];lastLog=-1;flightAccumulator=0;flight=initialFlight(true,flightConfig);resetPilot();lastFlightCamera=null;$('#flight-power').value=flightInputs.power;state.flightRunning=true;$('#flight-run').textContent=t('توقف موقت');});
 $$('[data-flight-camera]').forEach(b=>b.addEventListener('click',()=>state.flightCamera=b.dataset.flightCamera));
 $('#flight-export').addEventListener('click',()=>{const metadata=['layout','mass_kg','etaP','etaM','prop_diameter_m','cd0','e','rolling','reference_speed_ms','wheel_ratio','wheel_power_fraction','wheel_efficiency','pilot_profile','pilot_mass_kg','pilot_CP_W','pilot_Wprime_J','model_revision','CG_x_m','wire_drag_area_m2','level_reference_power_W','simulation_limit_s'];const params=[model.layout,flightConfig.mass,flightConfig.etaP,flightConfig.etaM,flightConfig.diameter,flightConfig.cd0,flightConfig.e,flightConfig.rolling,flightConfig.referenceSpeed,flightConfig.wheelDrive.ratio,flightConfig.wheelDrive.share,flightConfig.wheelDrive.efficiency,activePilot.id,+$('#pilot-mass').value,activePilot.cp,activePilot.wPrime,flightConfig.modelRevision+'-'+selectedDesign,flightConfig.cg,flightConfig.wireDragArea,flightConfig.referencePower,900];const text='time_s,speed_ms,height_m,distance_m,power_W,thrust_N,drag_N,lift_N,wheel_force_N,wheel_input_W,wheel_output_W,clutch_heat_W,clutch_energy_J,prop_input_W,requested_power_W,Wprime_remaining_J,rudder_deg,nose_steer_deg,elevator_deg,pitch_deg,manual_pitch,airspeed_ms,wing_lift_N,tail_lift_N,wire_drag_N,tail_CL,envelope_exceeded,terminated,vertical_speed_ms,flight_path_deg,track_deg,sideslip_deg,rudder_drag_N,propulsive_power_W,drag_power_W,excess_power_W,translational_energy_J,energy_residual_J,'+metadata.join(',')+'\n'+flightLog.map(row=>row+','+params.join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download='HPA-flight-rudder-energy-'+selectedDesign+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
}
let flightLog=[],lastLog=-1;
function updateFlight(dt){
 if(state.workspace!=='flight')return;
 const power=+$('#flight-power').value,rudder=+$('#flight-rudder').value,altitude=+$('#flight-altitude').value,elevator=+$('#flight-elevator').value,pitchMode=$('#pitch-mode').value;
 $('#flight-altitude').disabled=pitchMode==='manual';$('#flight-elevator').disabled=pitchMode!=='manual';
 $('#elevator-value').textContent=fa(+(shownElevator()*180/Math.PI).toFixed(1))+'°';
 $('#elevator-flight-note').textContent=getLanguage()==='en'?'Positive = pull aft / trailing-edge up. Manual control changes lift and trajectory through an assumed quasi-steady response; no pitching-moment or dynamic-stability solution.':'مثبت = کشیدن دسته به عقب / لبهٔ فرار بالا. فرمان دستی با پاسخ شبه‌پایای فرضی، برا و مسیر پرواز را تغییر می‌دهد؛ گشتاور پیچ و پایداری دینامیکی حل نمی‌شوند.';
 $('#flight-scenario').textContent=(getLanguage()==='en'?'Active analysis: ':'سناریوی محاسباتی فعال: ')+fa(+flightConfig.mass.toFixed(2))+' kg · ηp='+fa(flightConfig.etaP)+' · D='+fa(flightConfig.diameter)+' m · '+(getLanguage()==='en'?'shared sizing mass / trim + wire drag':'جرم مشترک با سایزینگ / تریم و پسای مهارها');
 $('#flight-performance').textContent=getLanguage()==='en'?`Preliminary model · level power ${flightConfig.referencePower.toFixed(1)} W · sample CP ${activePilot.cp} W · margin ${(activePilot.cp-flightConfig.referencePower).toFixed(1)} W. Flight readiness is not established.`:`مدل مقدماتی · توان افقی ${fa(+flightConfig.referencePower.toFixed(1))} وات · CP نمونه ${fa(activePilot.cp)} وات · حاشیه ${fa(+(activePilot.cp-flightConfig.referencePower).toFixed(1))} وات. آمادگی پرواز تأیید نشده است.`;
 $('#power-value').textContent=fa(power)+' W';$('#altitude-value').textContent=fa(altitude)+' m';
 if(state.flightRunning){flightAccumulator+=dt*Number($('#flight-rate').value);while(flightAccumulator>=1/120){const delivered=stepPilot(pilotState,1/120,power,activePilot);stepFlight(flight,1/120,{power:delivered,rudder,altitude,elevator,pitchMode},flightConfig);flightAccumulator-=1/120;if(flight.terminated||pilotState.elapsed>=900)break;}if(pilotState.elapsed>=900||flight.terminated){state.flightRunning=false;flightAccumulator=0;}}
 updatePilotPanel(power);
 $('#rudder-value').textContent=fa(+(flight.rudder*180/Math.PI).toFixed(1))+'°';
 aircraft.position.set(flight.x,flight.height,flight.z);aircraft.rotation.set(-flight.pitch,flight.heading,-flight.bank,'YXZ');
 if(flight.time<lastLog){flightLog=[];lastLog=-1;}if(Math.floor(flight.time)>lastLog||(flight.terminated&&lastLog!==flight.time)){lastLog=flight.terminated?flight.time:Math.floor(flight.time);flightLog.push([flight.time,flight.speed,flight.height,flight.distance,flight.power,flight.thrust,flight.drag,flight.lift,flight.wheelForce,flight.wheelInput,flight.wheelOutput,flight.clutchHeat,flight.clutchEnergy,flight.propInput,power,pilotState.remaining,flight.rudder*180/Math.PI,flight.noseSteer*180/Math.PI,flight.elevator*180/Math.PI,flight.pitch*180/Math.PI,pitchMode==='manual'?1:0,flight.airspeed,flight.wingLift,flight.tailLift,flight.wireDrag,flight.tailCL,flight.envelopeExceeded?1:0,flight.terminated?1:0,flight.vz,flight.pathAngle*180/Math.PI,flight.track*180/Math.PI,flight.sideslip*180/Math.PI,flight.rudderDrag,flight.propulsivePower,flight.dragPower,flight.excessPower,flight.energy,flight.energyResidual].map(n=>n.toFixed(4)).join(','));}
 $('#flight-scenario').textContent+=' · '+(getLanguage()==='en'?'Wheel: ':'چرخ: ')+fa(+(flight.wheelForce||0).toFixed(1))+' N / '+fa(+(flight.wheelInput||0).toFixed(0))+' W';
 $('#hud-speed').textContent=(flight.airspeed*3.6).toFixed(1);$('#hud-alt').textContent=flight.height.toFixed(2);$('#hud-distance').textContent=flight.distance.toFixed(0);$('#hud-force').textContent=flight.thrust.toFixed(1)+' / '+flight.drag.toFixed(1);$('#hud-cl').textContent=flight.cl.toFixed(2);
 const en=getLanguage()==='en',ended=flight.terminated||pilotState.elapsed>=900;
 $('#hud-vs').textContent=(flight.vz>=0?'+':'')+flight.vz.toFixed(3);$('#hud-time').textContent=flight.time.toFixed(1);
 $('#hud-excess').textContent=(flight.excessPower>=0?'+':'')+flight.excessPower.toFixed(1);
 $('#flight-status').textContent=flightStatus(flight,state.flightRunning,pilotState.elapsed>=900,en);
 $('#flight-status').dataset.state=ended?'stopped':!state.flightRunning?'paused':flight.vz<-.005?'descent':'running';
 $('#flight-run').disabled=ended;$('#flight-run').textContent=ended?(en?'Run ended':'پایان محاسبه'):t(state.flightRunning?'توقف موقت':flight.time>0?'ادامهٔ پرواز':'شروع حرکت');
 $('#flight-energy-note').textContent=energyMessage(flight,en);
 $('#flight-rudder-note').textContent=en?`No ailerons · rudder changes nose heading and sideslip (β ${(flight.sideslip*180/Math.PI).toFixed(1)}°). Yaw–roll coupling is unverified; this test does not establish a coordinated turn.`:`بدون ایلرون · رادر جهت دماغه و لغزش جانبی را تغییر می‌دهد (β ${fa(+(flight.sideslip*180/Math.PI).toFixed(1))}°). کوپل یاو–غلت تأیید نشده؛ این آزمون اثبات گردش هماهنگ نیست.`;
 $('#power-presets-label').textContent=en?'Power test':'آزمون توان';$('#sim-rate-label').textContent=en?'Simulation speed':'سرعت محاسبه';
 $('[data-power-preset="steady"]').textContent=en?'90% CP':'۹۰٪ CP';$('[data-power-preset="burst"]').textContent=en?'450 W · short effort':'۴۵۰ W · تلاش کوتاه';$('[data-power-preset="cut"]').textContent=en?'Stop pedalling':'قطع رکاب';

}
function flightCamera(){
 const p=aircraft.position,heading=flight.heading,mode=state.flightCamera;
 const cockpit=mode==='cockpit';document.body.dataset.cockpit=String(cockpit);if(lastFlightCamera!==mode) $('.flight-controls').scrollTop=0;
 controls.enabled=mode==='free';controls.maxPolarAngle=mode==='free'?Math.PI-.02:Math.PI*.49;
 for(const id of ['pilot','canopy']){const part=parts.get(id);if(part)part.root.visible=!cockpit&&(id!=='pilot'||$('#pilot-visible').checked);}
 $$('[data-flight-camera]').forEach(b=>b.classList.toggle('active',b.dataset.flightCamera===mode));
 if(mode==='free'){
  camera.up.set(0,1,0);
  if(lastFlightCamera!=='free'){controls.target.copy(p).add(new THREE.Vector3(0,1.5,0));camera.position.copy(p).add(new THREE.Vector3(14,8,-23).multiplyScalar(camera.aspect<1.4?1.4:1));freeFollow.copy(p);}
  const delta=p.clone().sub(freeFollow);camera.position.add(delta);controls.target.add(delta);freeFollow.copy(p);controls.update();lastFlightCamera=mode;return;
 }
 lastFlightCamera=mode;
 if(cockpit){
  camera.position.copy(new THREE.Vector3(.16,1.22,2.30).applyQuaternion(aircraft.quaternion).add(p));
  camera.up.set(0,1,0).applyQuaternion(aircraft.quaternion);camera.lookAt(new THREE.Vector3(0,1.12,40).applyQuaternion(aircraft.quaternion).add(p));return;
 }
 camera.up.set(0,1,0);
 const offset=mode==='side'?new THREE.Vector3(24,5,-3):new THREE.Vector3(14,8,-23);
 if(camera.aspect<1.4)offset.multiplyScalar(1.4);
 offset.applyAxisAngle(new THREE.Vector3(0,1,0),heading);camera.position.copy(p).add(offset);
 camera.lookAt(p.clone().add(new THREE.Vector3(0,1.5,4).applyAxisAngle(new THREE.Vector3(0,1,0),heading)));
}
function resetPilot(){pilotState=initialPilot(activePilot);for(const p of parts.values())if(p.wheel_radius)p.wheelAngle=0;}
function applyPilot(){
 flightInputs={...flightInputs,pilot:+$('#pilot-mass').value};flightConfig=flightConfiguration(flightInputs,model.mass_properties,activePilot.id);
 flight=initialFlight(false,flightConfig);flightLog=[];lastLog=-1;flightAccumulator=0;state.flightRunning=false;lastFlightCamera=null;resetPilot();
 if($('#flight-run'))$('#flight-run').textContent=t('شروع حرکت');
}
function updatePilotPanel(requested){
 const en=getLanguage()==='en',fraction=reserveFraction(pilotState,activePilot),seconds=timeAboveCP(pilotState,activePilot,requested);
 $('#pilot-label').textContent=en?'Pilot sample':'خلبان نمونه';$('#pilot-mass-label').textContent=en?'Pilot mass (kg)':'جرم خلبان (kg)';
 for(const option of $('#pilot-profile').options)option.textContent=pilotProfiles[option.value][en?'en':'fa'];
 $('#pilot-stat').textContent=`CP ${activePilot.cp} W · W′ ${(activePilot.wPrime/1000).toFixed(1)} kJ · n=${activePilot.n}`;
 $('#pilot-output').textContent=(en?'Actual / requested: ':'واقعی / درخواستی: ')+fa(Math.round(pilotState.delivered))+' / '+fa(requested)+' W';
 $('#pilot-reserve').value=fraction;
 $('#pilot-reserve-label').textContent=(en?'Above-CP reserve: ':'ذخیرهٔ تلاش بالاتر از CP: ')+fa(Math.round(fraction*100))+'% · '+(seconds===null?(en?'no depletion in this model':'در این مدل تخلیه نمی‌شود'):(en?'at requested power: ':'با توان درخواستی: ')+fa(Math.round(seconds))+' s')+(pilotState.elapsed>=900?(en?' · 15-minute model horizon reached':' · پایان بازهٔ ۱۵ دقیقه‌ای مدل'):'');
 $('#flight-explain-title').textContent=en?'Takeoff and model limits':'تیک‌آف و محدودیت مدل';
 const stall=flightConfig.stallSpeed;
 const phases={ready:['آماده','Ready'],wheel:['۱ · کمک چرخ از همان توان رکاب','1 · wheel assist from the same pedal power'],roll:['۲ · شتاب با ملخ؛ چرخ‌ها آزاد','2 · prop acceleration; wheels coast'],rotation:['۳ · پاسخ فرضی فرمان برخاست','3 · assumed rotation response'],envelope:['خروج از دامنهٔ آیرودینامیکی مدل؛ محاسبه متوقف شد','Aerodynamic envelope exceeded; calculation stopped'],runway:['خروج از باند','Runway excursion'],climb:['۴ · افزایش ارتفاع؛ تراز انرژی را بررسی کنید','4 · gaining height; check the energy balance'],descent:['نزول؛ کاهش ارتفاع','Descent; losing height'],flight:['۵ · پرواز و مدیریت ذخیرهٔ تلاش','5 · flight and reserve management'],landed:['تماس با زمین','Ground contact']};
 const phase=(phases[flight.phase]||phases.ready)[en?1:0];
 $('#takeoff-progress').textContent=phase+' · '+(en?'Assumed automatic rotation threshold 1.2 Vs = ':'آستانهٔ فرضی فرمان خودکار برخاست ۱٫۲ Vs = ')+fa(+(1.2*stall*3.6).toFixed(1))+' km/h · '+(en?'Lift/weight = ':'برا/وزن = ')+fa(+(flight.lift/(flightConfig.mass*flightConfig.g)).toFixed(2))+'. '+(en?'Model liftoff requires sufficient lift and valid wing/tail coefficients. Pitch rotation and ground clearance are not solved. No push, wind or motor is added.':'جداشدن در مدل به برآی کافی و ضرایب معتبر بال و دم وابسته است. چرخش واقعی دماغه و فاصلهٔ اجزا از زمین حل نشده‌اند. هل، باد و موتور کمکی وجود ندارد.');
 $('#pilot-limit-note').textContent=en?'Research group means, not your pilot. Mass can change without scaling CP. W′ is not whole-body fatigue; no recovery is credited. At depletion, delivered power is capped at CP. Head droop is illustrative. 15-minute horizon; endurance below CP is not predicted. Rudder yaw inertia, tail effectiveness and damping are estimates. Bank stays zero because yaw–roll derivatives are unavailable; no coordinated-turn validation. No pitch dynamics, gusts or flexible-wing model.':'میانگین گروه پژوهشی، نه دادهٔ خلبان شما. تغییر جرم، CP را تغییر نمی‌دهد. W′ درصد خستگی کل بدن نیست؛ بازیابی ذخیره لحاظ نشده است. پس از تخلیه، سقف توان تحویلی CP است. افت وضعیت سر نمایشی است. بازهٔ مدل ۱۵ دقیقه؛ دوام زیر CP پیش‌بینی نمی‌شود. اینرسی یاو، اثربخشی رادر و میرایی برآوردی‌اند. به دلیل نبود مشتقات یاو–غلت، بانک صفر می‌ماند؛ گردش هماهنگ تأیید نمی‌شود. دینامیک پیچ، تندباد و انعطاف بال مدل نشده‌اند.';
 $('#sizing-flight-note').textContent=en?'Mass, trim and wire drag now match Flight sizing for the active inputs. Manual elevator uses an assumed quasi-steady lift response. The solver stops outside wing/tail coefficient or ±20° flight-path limits; no post-stall recovery, pitch inertia, gear impacts or structural failure is simulated. Starting airborne bypasses takeoff and supplies initial kinetic/potential energy.':'جرم، تریم و پسای مهارها با ورودی‌های فعالِ سایزینگ یکسان‌اند. الویتور دستی پاسخ شبه‌پایای فرضی برا دارد. محاسبه خارج از حدود ضریب بال/دم یا زاویهٔ مسیر ±۲۰ درجه متوقف می‌شود؛ رفتار پس از واماندگی، اینرسی پیچ، ضربهٔ ارابه و شکست سازه شبیه‌سازی نشده‌اند. شروع در هوا، برخاست را دور می‌زند و انرژی اولیهٔ سرعت و ارتفاع می‌دهد.';
 $('#takeoff-guide').textContent=en?'Takeoff guide':'راهنمای تیک‌آف';$('#takeoff-guide').href='/airframe-guide.html?design='+selectedDesign+'&layout='+model.layout+'#takeoff';
}
let cableAngle=null,elevatorCableAngle=null;
function shownElevator(){return state.workspace==='flight'?flight.elevator:+$('#elevator-preview').value*Math.PI/180;}
function updateControlCables(){
 const angle=state.workspace==='flight'?flight.rudder:0,elev=shownElevator();
 $('#elevator-preview-value').textContent=fa(+($('#elevator-preview').value))+'°';
 if(cableAngle!==null&&Math.abs(cableAngle-angle)<.0001&&Math.abs(elevatorCableAngle-elev)<.0001)return;
 cableAngle=angle;elevatorCableAngle=elev;
 for(const id of ['rudder-linkage','elevator-linkage']){
  const linkage=parts.get(id);if(!linkage)continue;
  linkage.root.traverse(o=>{const it=o.userData.item;if(it?.kind!=='curve')return;const pts=it.points.map(v3);
   if(it.control_cable==='elevator'){
    for(const [index,pivot,ratio] of [[0,it.start_pivot,it.start_ratio],[pts.length-1,it.end_pivot,it.end_ratio]])pts[index].sub(v3(pivot)).applyAxisAngle(new THREE.Vector3(1,0,0),elev*ratio).add(v3(pivot));
   }else {const pivot=v3([0,1.8,3.875-6.85]);pts[pts.length-1].sub(pivot).applyAxisAngle(new THREE.Vector3(0,1,0),-angle).add(pivot);}
   o.geometry.dispose();o.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'centripetal'),Math.max(24,pts.length*6),it.radius,5,false);
  });
 }
}

async function boot(){
 try{
  initScene();model=await loadModel();$('#design-select').value=selectedDesign;$('#metric-span').textContent=model.span;$('#metric-area').textContent=model.area.toFixed(2);addTranslations(model.additional_translations||[]);flightConfig=flightConfiguration({},model.mass_properties,activePilot.id);flight=initialFlight(false,flightConfig);$('#layout-select').value=model.layout;$('#metric-mass').textContent=fa(+model.flight_mass.toFixed(2));addModel();bindEvents();state.ready=true;localizeTree();$('#loading').classList.add('done');setView('perspective',{immediate:true});requestAnimationFrame(frame);
  window.hpaStudio={state,parts,scene,camera,controls,renderer,selectPart,setAmount,setMode,setView,reset,focus,model,setWorkspace,get flight(){return flight;},get flightConfig(){return flightConfig;},get pilotState(){return pilotState;}};
 }catch(error){console.error(error);$('#loading').innerHTML='<strong>نمایش سه‌بعدی بارگذاری نشد</strong><span>صفحه را در مرورگر به‌روز با WebGL باز کنید.</span>';}
}
boot();

function massLabel(m){return m>=1?fa(+m.toFixed(3))+t(' کیلوگرم'):fa(Math.round(m*1000))+t(' گرم');}
function element(tag,className,text){const e=document.createElement(tag);e.className=className;if(text!=null)e.textContent=t(text);return e;}
function hideHover(){clearTimeout(hoverTimer);hoverTimer=null;hoverId=null;const tip=$('#hover-label');tip.classList.remove('visible');tip.setAttribute('aria-hidden','true');}
function showHover(id,x,y){
 if(state.workspace==='flight')return;const part=parts.get(id);if(!part)return;
 const tip=$('#hover-label');
 if(hoverId!==id){clearTimeout(hoverTimer);hoverId=id;tip.replaceChildren();
  tip.append(element('div','hover-eyebrow',part.en),element('h3','hover-name',part.name));
  const weight=element('div','hover-weight');weight.append(element('strong','',massLabel(part.mass)),element('span','hover-badge',part.mass_status));tip.append(weight);
  for(const [label,value] of [['متریال پیشنهادی',part.material],['ابعاد',part.dimension]]){const row=element('div','hover-spec');row.append(element('span','',label),element('b','',value));tip.append(row);}
  tip.append(element('p','hover-basis',part.mass_basis));
  tip.append(element('div','hover-foot','جرم کل این مجموعه؛ قطعات ریز دوباره جمع نمی‌شوند.'));
  tip.classList.remove('visible');hoverTimer=setTimeout(()=>{if(hoverId===id){tip.classList.add('visible');tip.setAttribute('aria-hidden','false');}},100);
 }
 localizeTree(tip);const width=tip.offsetWidth,height=tip.offsetHeight;
 let left=x-width-18;if(left<12)left=x+18;left=Math.max(12,Math.min(left,innerWidth-width-12));
 let top=y+16;if(top+height>innerHeight-12)top=y-height-16;top=Math.max(12,Math.min(top,innerHeight-height-12));
 tip.style.left=left+'px';tip.style.top=top+'px';
}
function bindBalance(){
 const dialog=$('#balance-dialog');
 $('#balance-btn').addEventListener('click',()=>{hideHover();renderBalance();dialog.showModal();});
 $('.balance-close').addEventListener('click',()=>dialog.close());
 $('#mass-export').addEventListener('click',()=>{
  const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
  const rows=[['id','name','mass_kg','mass_status','material','x_m','y_m','z_m','basis'],...model.parts.map(p=>[p.id,t(p.name),p.mass,t(p.mass_status),t(p.material),...p.cg,t(p.mass_basis)]),['reserve','ذخیرهٔ جرم با محل نامعلوم',model.mass_properties.reserve_unallocated,'تخصیص‌نیافته','','','','','Empty-mass target '+model.mass_properties.empty_target.toFixed(3)+' kg'],['equipment','تجهیزات با محل نامعلوم',2,'بودجه','','','','','مرکز جرم تعیین نشده']];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='HPA24-RevH-'+model.layout+'-mass-materials.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 });
}
function renderBalance(){
 const m=model.mass_properties,content=$('#balance-content');content.replaceChildren();
 if(model.layout==='tractor')content.append(element('p','balance-small',getLanguage()==='en'?'Datum: the original fuselage nose at x=0; the forward propeller is at x=-0.4 m.':'مبدأ ثابت، دماغهٔ بدنهٔ مرجع در x=۰ است؛ ملخ جلو در x=−۰٫۴ m قرار دارد.'));
 content.append(element('p','balance-status','برآورد اولیه · بودجه و محدودهٔ مجاز CG هنوز بسته نشده‌اند'));
 const cards=element('div','balance-cards');
 for(const [title,value] of [['جرم اجزای خالیِ تخصیص‌یافته',massLabel(m.allocated_empty)],['هدف جرم پرواز با خلبان ۶۰ kg',massLabel(m.total_target)],['ذخیرهٔ خالیِ بدون جانمایی',massLabel(m.reserve_unallocated)],['تجهیزات با محل نامعلوم',massLabel(m.equipment_unlocated)]]){const card=element('div','balance-card');card.append(element('span','',title),element('strong','',value));cards.append(card);}content.append(cards);
 const gap=m.drive_mass-m.previous_drive_budget;
 content.append(element('p','balance-callout',getLanguage()==='en'?`Powertrain excluding propeller and forward support: ${massLabel(m.drive_mass)}; ${massLabel(Math.abs(gap))} ${gap>=0?'above':'below'} the earlier 2.6 kg budget. Support mass is counted separately in the airframe.`:`انتقال نیرو بدون ملخ و پایهٔ جلو: ${massLabel(m.drive_mass)}؛ ${massLabel(Math.abs(gap))} ${gap>=0?'بیشتر':'کمتر'} از بودجهٔ قبلیِ ۲٫۶ کیلوگرم. پایهٔ جلو جداگانه در بدنه حساب می‌شود.`));
 const cg=element('div','balance-cg');cg.append(element('h3','', 'مرکز جرم در محور طولی'));
 cg.append(element('p','',getLanguage()==='en'?`CG of located items: ${fa(+m.known_cg[0].toFixed(3))} m aft of nose, or ${fa(+m.known_cg_percent_mac.toFixed(1))}% MAC. This is not the complete aircraft CG.`:`CG اقلام دارای جانمایی: ${fa(+m.known_cg[0].toFixed(3))} متر از دماغه، معادل ${fa(+m.known_cg_percent_mac.toFixed(1))}٪ وتر آیرودینامیکی میانگین. این CG کل هواپیما نیست.`));
 const track=element('div','cg-track');track.setAttribute('aria-label',t('بازهٔ ناشی از محل نامعلوم جرم‌ها، نه محدودهٔ مجاز پرواز'));
 const band=element('div','cg-range');band.style.left=(m.cg_x_bounds[0]/7.75*100)+'%';band.style.width=((m.cg_x_bounds[1]-m.cg_x_bounds[0])/7.75*100)+'%';
 const dot=element('div','cg-dot');dot.style.left=(m.known_cg[0]/7.75*100)+'%';track.append(band,dot);cg.append(track);
 const ends=element('div','cg-ends');ends.append(element('span','','دماغه · ۰ m'),element('span','','دم · ۷٫۷۵ m'));cg.append(ends);
 cg.append(element('p','balance-small',getLanguage()==='en'?`Moving unlocated masses along the fuselage gives xCG from ${fa(+m.cg_x_bounds[0].toFixed(3))} to ${fa(+m.cg_x_bounds[1].toFixed(3))} m. This is not an approved CG envelope and excludes errors in the other estimates.`:`با جابه‌جایی جرم‌های بی‌جانمایی در طول بدنه، CG محاسباتی بین ${fa(+m.cg_x_bounds[0].toFixed(3))} و ${fa(+m.cg_x_bounds[1].toFixed(3))} متر قرار می‌گیرد. این بازه، محدودهٔ مجاز CG نیست و خطای سایر تخمین‌ها را شامل نمی‌شود.`));content.append(cg);
 const table=element('table','balance-table');const head=element('tr','');for(const t of ['خلبان','جرم کل','بازهٔ احتمالی xCG'])head.append(element('th','',t));table.append(head);
 for(const scenario of m.scenarios){const row=element('tr','');for(const cell of [massLabel(scenario.pilot),massLabel(scenario.mass),scenario.cg_x_bounds.map(v=>fa(+v.toFixed(3))).join(t(' تا '))+' m'])row.append(element('td','',cell));table.append(row);}content.append(table);
 content.append(element('p','balance-small','مبدأ x دماغه است. مرکز جرم هر قطعه فرض جانمایی است؛ بازکردن مونتاژ یا مخفی‌کردن قطعات این محاسبه را تغییر نمی‌دهد. جنس‌های پیشنهادشده نیازمند تعیین لایه‌چینی، ضخامت و آزمون مقاومت هستند.'));
}

function bindLanguage(){
 function refreshLanguage(){
  const tractor=model.layout==='tractor';$('#drive-description').textContent=tractor?(getLanguage()==='en'?'2 prop belts + wheel branch 2:1 · forward shaft 2.235 m':'۲ تسمهٔ ملخ + شاخهٔ چرخ ۲:۱ · شفت جلو ۲٫۲۳۵ متر'):(getLanguage()==='en'?'2 prop belts + wheel branch 2:1 · 3-piece aft shaft':'۲ تسمهٔ ملخ + شاخهٔ چرخ ۲:۱ · شفت عقب سه‌تکه');$('#metric-mass').textContent=fa(+model.flight_mass.toFixed(2));
  hideHover();localizeTree();renderList();selectPart(state.selected);
  $('#part-count').textContent=fa(parts.size);$('#rpm-value').textContent=fa(state.cadence)+' / '+fa(state.cadence*2.3);
  $('#mode-label').textContent=t(state.target>.01?'نمای بازشده':'مونتاژ کامل');
  $('#flight-run').textContent=t(state.flightRunning?'توقف موقت':'شروع حرکت');
  if($('#balance-dialog').open)renderBalance();
  $$('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===getLanguage());b.setAttribute('aria-pressed',String(b.dataset.lang===getLanguage()));});
 }
 $$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{setLanguage(b.dataset.lang);refreshLanguage();}));
 refreshLanguage();
}

document.querySelector('#aero-analysis').addEventListener('click',()=>{location.href='/aerodynamics.html?layout='+model.layout+'&design='+selectedDesign;});
