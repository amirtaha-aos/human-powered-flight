import {flightConfiguration} from './flight-scenario.mjs';
import {loadModel,selectedDesign} from './model-source.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/OrbitControls.js';
import {getLanguage,setLanguage} from './i18n.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const text=(fa,en)=>getLanguage()==='fa'?fa:en;
const fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString(getLanguage()==='fa'?'fa-IR':'en-US',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
const layouts=['tractor','pusher'],views={};
let geometry,models,lastResult,requestId=0,paused=false,time=0,lastTime=performance.now(),busy=false,dirty=false;
const palette=['#40b8ed','#7adeb0','#f0b05d','#f87570'].map(c=>new THREE.Color(c));
const colour=(v,min,max)=>{const x=3*THREE.MathUtils.clamp((v-min)/(max-min),0,1),i=Math.min(2,Math.floor(x));return palette[i].clone().lerp(palette[i+1],x-i);};
const world=p=>new THREE.Vector3(p[1],p[2],3.875-p[0]);
function translate(){setLanguage(getLanguage());$$('[data-fa]').forEach(el=>el.textContent=el.dataset[getLanguage()]);$$('[data-lang]').forEach(b=>b.classList.toggle('primary',b.dataset.lang===getLanguage()));if(geometry)$('#active-geometry').textContent=text('هندسهٔ فعال: ','Active geometry: ')+geometry.span+' m / '+geometry.area.toFixed(2)+' m² · '+text('جرم آرایش‌ها با خلبان نمونهٔ ۷۲٫۷ kg و محل فرضی اقلام نامعلوم محاسبه می‌شود.','Layout masses include the 72.7 kg research pilot and assumed locations for unlocated items.');if(lastResult)renderText();}
$$('[data-lang]').forEach(b=>b.onclick=()=>{setLanguage(b.dataset.lang);translate();});translate();
function status(fa,en){$('#status').textContent=text(fa,en);}
function makeView(layout){
 const host=$('#'+layout),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.03,200);
 camera.position.set(19,15,23).multiplyScalar(geometry.span/24);const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);host.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.8,-1);controls.minDistance=4;controls.maxDistance=75;
 const ghost=new THREE.Group(),flow=new THREE.Group();scene.add(ghost,flow);scene.add(new THREE.HemisphereLight(0xc1e3fa,0x3d4030,2.8));const sun=new THREE.DirectionalLight(0xffecd2,2);sun.position.set(4,12,7);scene.add(sun);
 const grid=new THREE.GridHelper(30,30,0x405260,0x253948);grid.position.y=-.8;grid.material.opacity=.28;grid.material.transparent=true;scene.add(grid);
 const axes=new THREE.AxesHelper(1.5);axes.position.set(-12,0,7);scene.add(axes);
 const v={host,scene,camera,renderer,controls,ghost,flow,traces:[],markers:null};views[layout]=v;
 controls.addEventListener('change',()=>{const other=views[layout==='tractor'?'pusher':'tractor'];if(other){other.camera.position.copy(camera.position);other.camera.quaternion.copy(camera.quaternion);other.controls.target.copy(controls.target);}});
 new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}).observe(host);
}
function ghostAircraft(model,v){
 const mat=new THREE.MeshStandardMaterial({color:0x88999f,transparent:true,opacity:.20,roughness:.85,side:THREE.DoubleSide,depthWrite:false});
 for(const p of model.parts){const root=new THREE.Group();if(p.pivot)root.position.set(...p.pivot);const content=new THREE.Group();root.add(content);if(p.absolute_items)content.position.copy(root.position).multiplyScalar(-1);
  for(let index=0;index<p.items.length;index++){
   const s=p.items[index];let geo,obj;
   if(s.kind==='mesh'){geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(s.vertices,3));geo.setIndex(s.indices);geo.computeVertexNormals();}
   else if(s.kind==='rod'&&s.radius>.012){const a=new THREE.Vector3(...s.a),b=new THREE.Vector3(...s.b);geo=new THREE.CylinderGeometry(s.radius2??s.radius,s.radius,a.distanceTo(b),6);obj=new THREE.Mesh(geo,mat);obj.position.copy(a).add(b).multiplyScalar(.5);obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());}
   else if(s.kind==='sphere'){geo=new THREE.SphereGeometry(1,10,8);obj=new THREE.Mesh(geo,mat);obj.position.set(...(p.local_blades&&index===0?[0,0,0]:s.center));obj.scale.set(...s.scale);}
   if(geo)content.add(obj??new THREE.Mesh(geo,p.id==='canopy'?new THREE.MeshStandardMaterial({color:0x7094a5,transparent:true,opacity:.43,roughness:.55,side:THREE.DoubleSide,depthWrite:false}):mat));
  }v.ghost.add(root);
 }
}
function clear(group){group.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});group.clear();}
function showFlow(v,r){
 clear(v.flow);v.traces=[];v.pathGroup=new THREE.Group();v.flow.add(v.pathGroup);
 const positions=[],colours=[];
 for(const line of r.lines){
  const points=line.map(p=>({p:world(p.p),t:p.time}));v.traces.push(points);
  for(let j=1;j<line.length;j++)for(const p of [line[j-1],line[j]]){positions.push(...world(p.p));colours.push(...colour(p.speed,0,r.inputs.speed*1.5));}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));v.pathGroup.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.54})));
 const markerGeo=new THREE.BufferGeometry();markerGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(r.lines.length*4*3),3));v.markers=new THREE.Points(markerGeo,new THREE.PointsMaterial({color:0xcdefff,size:.065,transparent:true,opacity:.85}));v.pathGroup.add(v.markers);v.pathGroup.visible=$('#paths').checked;
 for(const s of r.strips){
  const theta=(s.twist+(s.kind==='tail'?r.tailIncidence:0))*Math.PI/180;
  const point=(y,f)=>world([s.x+(f-.25)*s.c*Math.cos(theta),y,s.z-(f-.25)*s.c*Math.sin(theta)]);
  const verts=[point(s.ya,0),point(s.yb,0),point(s.ya,1),point(s.yb,1)];
  const g=new THREE.BufferGeometry().setFromPoints(verts);g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();const mat=new THREE.MeshStandardMaterial({color:colour(s.cl,-.4,1.4),side:THREE.DoubleSide,transparent:true,opacity:.82,roughness:.75});v.flow.add(new THREE.Mesh(g,mat));
 }
 const sliceVerts=[],sliceColors=[];
 const {nx,ny}=r.sliceShape,stride=nx+1;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const ids=[j*stride+i,j*stride+i+1,(j+1)*stride+i,(j+1)*stride+i+1];
  if(ids.some(k=>r.slice[k].masked))continue;
  for(const k of [ids[0],ids[1],ids[2],ids[1],ids[3],ids[2]]){const s=r.slice[k];sliceVerts.push(...world(s.p));sliceColors.push(...colour(s.speed,0,r.inputs.speed*1.5));}
 }
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sliceVerts,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(sliceColors,3));
 v.slice=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.47,depthWrite:false}));v.slice.visible=$('#slice').checked;v.flow.add(v.slice);
 const disk=new THREE.Mesh(new THREE.CircleGeometry(r.prop.R,72),new THREE.MeshBasicMaterial({color:0xeac68a,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false}));disk.position.copy(world(r.prop.center));v.flow.add(disk);
 const ring=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:96},(_,i)=>world([r.prop.center[0],r.prop.R*Math.cos(i*Math.PI/48),r.prop.center[2]+r.prop.R*Math.sin(i*Math.PI/48)]))),new THREE.LineBasicMaterial({color:0xdfc591,transparent:true,opacity:.8}));v.flow.add(ring);
}
function animate(now){const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now;if(!paused)time+=dt*.35;
 for(const v of Object.values(views)){
  if(v.markers){const a=v.markers.geometry.attributes.position;v.traces.forEach((line,i)=>{const end=line.at(-1).t||1;for(let m=0;m<4;m++){const t=(time+i*.173+m*end/4)%end;let j=1;while(j<line.length-1&&line[j].t<t)j++;const f=(t-line[j-1].t)/(line[j].t-line[j-1].t||1),p=line[j-1].p.clone().lerp(line[j].p,f);a.setXYZ(i*4+m,p.x,p.y,p.z);}});a.needsUpdate=true;}
  v.renderer.render(v.scene,v.camera);
 }requestAnimationFrame(animate);
}
function chart(target,series,xLabel,yLabel){
 const all=series.flatMap(s=>s.points),xmin=Math.min(...all.map(p=>p[0])),xmax=Math.max(...all.map(p=>p[0]));let ymin=Math.min(...all.map(p=>p[1])),ymax=Math.max(...all.map(p=>p[1]));let pad=Math.max(.02,(ymax-ymin)*.13);ymin-=pad;ymax+=pad;
 const X=x=>52+(x-xmin)/(xmax-xmin)*458,Y=y=>225-(y-ymin)/(ymax-ymin)*175;
 let svg=`<svg viewBox="0 0 540 280" role="img" aria-label="${yLabel}"><rect width="540" height="280" fill="none"/>`;
 for(let j=0;j<5;j++){let y=ymin+j*(ymax-ymin)/4;svg+=`<path d="M52 ${Y(y)} H510" stroke="#31434f"/><text x="44" y="${Y(y)+4}" text-anchor="end" font-size="11" fill="#a4bbc9">${y.toFixed(2)}</text>`;}
 for(let j=0;j<5;j++){let x=xmin+j*(xmax-xmin)/4;svg+=`<text x="${X(x)}" y="245" text-anchor="middle" font-size="11" fill="#a4bbc9">${x.toFixed(0)}</text>`;}
 series.forEach((s,i)=>{svg+=`<path d="${s.points.map((p,j)=>(j?'L':'M')+X(p[0]).toFixed(2)+' '+Y(p[1]).toFixed(2)).join(' ')}" fill="none" stroke="${s.colour}" stroke-width="2.5"/><text x="${62+i*175}" y="22" fill="${s.colour}" font-size="12">${s.name}</text>`;});
 svg+=`<text x="280" y="271" fill="#a4bbc9" text-anchor="middle" font-size="12">${xLabel}</text><text x="8" y="35" fill="#a4bbc9" font-size="12">${yLabel}</text></svg>`;$(target).innerHTML=svg;
}
function renderText(){
 const a=lastResult.tractor,b=lastResult.pusher,delta=b.requiredPedal-a.requiredPedal;
 $('#flow-quality').textContent=text(`خطای RMS شرط مرزی کابین: جلو ${fmt(a.diagnostics.bodyRms*100)}٪ و عقب ${fmt(b.diagnostics.bodyRms*100)}٪ سرعت آزاد. خطای موضعی بیشینه: ${fmt(Math.max(a.diagnostics.bodyMax,b.diagnostics.bodyMax)*100)}٪؛ بنابراین میدان نزدیک لبه‌های کابین هنوز دقیق محسوب نمی‌شود. خطوط در میدان محاسبه‌شده با RK4 تطبیقی رسم می‌شوند؛ عبور از پوسته پنهانی ادامه داده نمی‌شود.`, `Pod boundary RMS error: front ${fmt(a.diagnostics.bodyRms*100)}%, rear ${fmt(b.diagnostics.bodyRms*100)}% of freestream. Maximum local error: ${fmt(Math.max(a.diagnostics.bodyMax,b.diagnostics.bodyMax)*100)}%; near-corner flow is not yet accurate. Paths use adaptive RK4; pod intersections stop the path instead of silently passing through.`);
 const name=text(delta>0?'ملخ جلو':'ملخ عقب',delta>0?'tractor':'pusher');
 $('#verdict').textContent=text(`در همین مدل و همین فرض‌ها، توان معادل ${name} حدود ${fmt(Math.abs(delta))} وات کمتر است. این اختلاف برای اعلام برتری واقعی کافی نیست: افت نصب ملخ و پسای بدنه حل نشده‌اند و بازهٔ حساسیت زیر، اثر فرض‌ها را نشان می‌دهد.`, `At these assumptions, the ${name} has about ${fmt(Math.abs(delta))} W lower equivalent power. This does not establish real superiority: installed propeller losses and body drag are unresolved; the sensitivity ranges below show assumption dependence.`);
 $('#validity').textContent=(a.outsideLinearRange||b.outsideLinearRange)?text('خارج از غربال محدودهٔ خطی: cl موضعی بیش از ۱٫۲ یا زاویه بیش از ۱۰ درجه است. از این نتیجه برای انتخاب آرایش یا اثبات پرواز استفاده نکنید.','Outside the linear-model screening range: local |cl| exceeds 1.2 or an angle exceeds 10°. Do not use this run to select a layout or establish flight capability.'):text('حل در محدودهٔ غربال عددی قرار دارد؛ این وضعیت به معنی نبود واماندگی یا تأیید پرواز نیست. تریم حول CG فرضی و مقطع صلب انجام شده است.','Within the numerical screening range; this does not establish stall margin or flight capability. Trim uses an assumed CG and rigid sections.');
 const range=r=>`${fmt(Math.min(...r.sensitivity.map(s=>s.requiredPedal)),0)} – ${fmt(Math.max(...r.sensitivity.map(s=>s.requiredPedal)),0)} W`;
 const rows=[['خطای مرزی کابین · RMS سطحی','Pod boundary area-weighted RMS',r=>fmt(r.diagnostics.bodyRms*100)+'% V∞'],['بیشترین خطای مرزی روی نقاط مستقل','Maximum independent boundary error',r=>fmt(r.diagnostics.bodyMax*100)+'% V∞'],['خطای مرزی با مدل درشت‌تر','Coarser body boundary RMS',r=>fmt(r.diagnostics.coarseBodyRms*100)+'% V∞'],['بیشترین واگرایی نمونه‌برداری‌شده','Maximum sampled divergence',r=>r.diagnostics.maxDivergence.toExponential(2)+' s⁻¹'],['مسیرهای متوقف‌شده روی پوستهٔ حل‌نشدهٔ بال','Paths stopped at unresolved wing skin',r=>String(r.diagnostics.stops['unresolved-wing-surface']||0)],['مسیرهای متوقف‌شده در برخورد با کابین','Paths stopped at pod intersection',r=>String(r.diagnostics.stops['body-intersection']||0)],['جرم','Mass',r=>fmt(r.mass,3)+' kg'],['مرکز جرم x / z','CG x / z',r=>fmt(r.cg[0],3)+' / '+fmt(r.cg[2],3)+' m'],['برا / وزن','Lift / weight',r=>fmt(r.lift,1)+' / '+fmt(r.mass*9.81,1)+' N'],['زاویهٔ حملهٔ بدنه','Body angle of attack',r=>fmt(r.alpha)+'°'],['زاویهٔ مؤثر دم برای تریم','Effective tail trim incidence',r=>fmt(r.tailIncidence)+'°'],['بیشترین |cl| موضعی','Maximum local |cl|',r=>fmt(r.maxCl,3)],['پسای القاییِ تخمینی','Estimated induced drag',r=>fmt(r.inducedDrag)+' N'],['پسای غیرالقاییِ فرضی','Assumed non-induced drag',r=>fmt(r.profileDrag)+' N'],['پسای کلِ مدل','Model total drag',r=>fmt(r.drag)+' N'],['رانش دیسک · با سهم توان فرضی','Disk thrust · assumed power fraction',r=>fmt(r.prop.T)+' N'],['رانش منهای پسای مدل','Thrust minus model drag',r=>fmt(r.thrustMargin)+' N'],['توان رکاب معادل · بدون تریم مجدد','Equivalent pedal power · not retrimmed',r=>fmt(r.requiredPedal,1)+' W'],['حساسیت به CD₀ و سهم توان دیسک','CD₀ and disk-fraction sensitivity',range],['تغییر توان با شبکهٔ ۴۸ → ۹۶','Power change, 48 → 96 strips',r=>fmt(r.convergence[2].requiredPedal-r.convergence[1].requiredPedal)+' W'],['سرعت ایده‌آل دیسک / دنبالهٔ دور','Ideal disk / far-wake speed',r=>fmt(r.prop.diskVelocity)+' / '+fmt(r.prop.farVelocity)+' m/s'],['خطای تعادل برا','Lift balance residual',r=>(r.lift-r.mass*9.81).toExponential(1)+' N'],['خطای تعادل گشتاور','Moment balance residual',r=>r.moment.toExponential(1)+' N·m'],['باقیماندهٔ دستگاه خطی','Linear-system residual',r=>r.residual.toExponential(1)+' m²/s']];
 $('#results').innerHTML=rows.map(([fa,en,fn])=>`<tr><td>${text(fa,en)}</td><td>${fn(a)}</td><td>${fn(b)}</td></tr>`).join('');
 for(const l of layouts){const r=lastResult[l];$('#'+l+'-brief').textContent=`α ${fmt(r.alpha)}° · D ${fmt(r.drag)} N · ${text('توان معادل','Equivalent power')} ${fmt(r.requiredPedal,1)} W`;}
 $('#speed-min').textContent=fmt(0,1);$('#speed-max').textContent=fmt(a.inputs.speed*1.5,1);
 $('#camber-note').textContent=text(`مقادیر اولیهٔ α₀ = ${fmt(geometry.zeroLiftDeg)}° و Cm₀ = ${fmt(geometry.cmQuarter,3)} از انتگرال خط خمیدگی FX 76-MP-140 با نظریهٔ مقطع نازک به دست آمده‌اند؛ پولار تجربی رینولدز پایین نیستند. برای ورود دادهٔ معتبر، دو فیلد مربوطه را اصلاح کنید.`, `Initial α₀ = ${fmt(geometry.zeroLiftDeg)}° and Cm₀ = ${fmt(geometry.cmQuarter,3)} are thin-airfoil camber integrals from FX 76-MP-140 coordinates, not measured low-Re polars. Replace the two inputs when validated data are available.`);
 const series=layouts.map((l,i)=>({name:l.toUpperCase(),colour:i?'#ebbd79':'#67cde5'}));
 chart('#lift-chart',series.map((s,i)=>({...s,points:lastResult[layouts[i]].strips.filter(s=>s.kind==='wing').map(s=>[s.y,s.cl])})),'y [m]','cl');
 chart('#mesh-chart',series.map((s,i)=>({...s,points:lastResult[layouts[i]].convergence.map(r=>[r.n,r.inducedDrag])})),'Wing strips','Di [N]');
}
const worker=new Worker(new URL('./aero-worker.mjs',import.meta.url),{type:'module'});
function readInputs(){const o={};for(const id of ['speed','power','rho','mass','cd0','etaM','fluidFraction','n','alpha0','cm0']){const e=$('#'+id);if(!e.checkValidity()||e.value==='')throw Error(text('ورودی نامعتبر: ','Invalid input: ')+id);o[id]=Number(e.value);}o.useLayoutMass=$('#basis').value==='actual';if(!o.useLayoutMass){const e=$('#cg');if(!e.checkValidity()||!e.value)throw Error('Invalid CG');o.cg=[Number(e.value),0,1.1];}return o;}
function inputLock(lock){$$('.controls input,.controls select').forEach(e=>e.disabled=lock);if(!lock)$('#basis').onchange();}
function run(){try{const inputs=readInputs();busy=true;inputLock(true);$('#run').disabled=true;$('#export').disabled=true;status('در حال حل دو آرایش، بررسی همگرایی و دنبال‌کردن خطوط جریان…','Solving layouts, checking convergence and integrating streamlines…');worker.postMessage({id:++requestId,geometry,inputs});}catch(e){status(e.message,e.message);}}
worker.onmessage=({data})=>{if(data.id!==requestId)return;if(data.progress){status('در حال حل جریان '+(data.progress==='tractor'?'ملخ جلو':'ملخ عقب')+' و کنترل خطای مسیرها…','Solving '+data.progress+' flow and checking path errors…');return;}busy=false;inputLock(false);$('#run').disabled=false;if(data.error){status(data.error,data.error);return;}lastResult=data.results;dirty=false;layouts.forEach(l=>showFlow(views[l],lastResult[l]));renderText();$('#export').disabled=false;status('حل کامل شد؛ نتیجه مربوط به ورودی‌های ثبت‌شده در جدول است.','Solve complete; results correspond to the recorded inputs.');};
worker.onerror=e=>{busy=false;inputLock(false);$('#run').disabled=false;status('حل متوقف شد؛ صفحه را دوباره بارگذاری کنید. '+e.message,'Solver stopped. Reload the page. '+e.message);};
$('#run').onclick=run;
$('.controls').addEventListener('input',()=>{dirty=true;$('#export').disabled=true;if(!busy)status('ورودی تغییر کرده است؛ برای به‌روزرسانی نتیجه، تحلیل را دوباره اجرا کنید.','Inputs changed. Recalculate to update the displayed result.');});
$('#basis').onchange=()=>{$('#mass').disabled=$('#cg').disabled=$('#basis').value==='actual';};
$('#export').onclick=()=>{if(!lastResult||dirty)return;const report={schema:'hpa-aero-study/1',createdAt:new Date().toISOString(),method:'Lifting-line + continuity-consistent prescribed propeller flow + one-way pod potential correction; not viscous CFD',geometry,limitations:['No viscous flow; approximate pod boundary only, not wing-surface flow or body-load feedback','No installed propeller performance or swirl','Unvalidated low-Re polars and mass/CG','Power equivalent not retrimmed','Sensitivity ranges are not confidence intervals'],results:Object.fromEntries(layouts.map(l=>{const{lines,slice,...r}=lastResult[l];return[l,r];}))};const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.href=url;a.download='HPA-aerodynamics-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('#pause').onclick=()=>{paused=!paused;$('#pause').dataset.fa=paused?'حرکت ذرات':'توقف ذرات';$('#pause').dataset.en=paused?'Resume tracers':'Pause tracers';translate();};
$('#paths').onchange=()=>Object.values(views).forEach(v=>{if(v.pathGroup)v.pathGroup.visible=$('#paths').checked;});
$('#slice').onchange=()=>Object.values(views).forEach(v=>{if(v.slice)v.slice.visible=$('#slice').checked;});
$('#side').onclick=()=>Object.values(views).forEach(v=>{v.camera.position.set(18,2.7,0);v.controls.target.set(0,1.4,-.5);v.controls.update();});
$('#near').onclick=()=>Object.values(views).forEach(v=>{v.camera.position.set(6,4,8);v.controls.target.set(0,1.1,2.5);v.controls.update();});
$('#ghost').onchange=()=>Object.values(views).forEach(v=>v.ghost.visible=$('#ghost').checked);
$('#fit').onclick=()=>Object.values(views).forEach(v=>{v.camera.position.set(19,15,23).multiplyScalar(geometry.span/24);v.controls.target.set(0,1.8,-1);v.controls.update();});
$('#top').onclick=()=>Object.values(views).forEach(v=>{v.camera.position.set(0,34*geometry.span/24,.01);v.controls.target.set(0,1.8,0);v.controls.update();});
const q=new URLSearchParams(location.search);$('#back').href='/?design='+selectedDesign+'&layout='+(q.get('layout')==='pusher'?'pusher':'tractor');
try{
 const fetchJSON=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return r.json();};
 [geometry,...models]=await Promise.all([fetchJSON(selectedDesign==='refined'?'aero-geometry-refined.json':'aero-geometry.json'),...layouts.map(l=>loadModel(l))]);
 for(let i=0;i<layouts.length;i++){const c=flightConfiguration({},models[i].mass_properties);Object.assign(geometry.layouts[layouts[i]],{mass:c.mass,cg:[c.cg,0,c.cgZ],cgBounds:c.cgBounds,pilotMass:c.profile.mass});}
 $('#basis').value='actual';$('#mass').value=geometry.layouts.pusher.mass.toFixed(2);$('#cg').value=geometry.layouts.pusher.cg[0].toFixed(3);translate();
 $('#alpha0').value=geometry.zeroLiftDeg.toFixed(4);$('#cm0').value=geometry.cmQuarter.toFixed(5);$('#alpha0').step='any';$('#cm0').step='any';
 layouts.forEach((l,i)=>{makeView(l);ghostAircraft(models[i],views[l]);});requestAnimationFrame(animate);run();
}catch(e){status('بارگذاری تحلیل انجام نشد: '+e.message,'Analysis could not load: '+e.message);$('#run').disabled=true;}
