import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {elasticTwist} from './endurance.mjs';
const colors={carbon:0x293e4a,rib:0xb99b69,film:0xeee6d2,control:0xcab58d,glass:0xa4c8d3,gold:0xd2b16f,metal:0xb7c7cf,wire:0x93acba,seat:0x3e5260,rubber:0x17232b,pilot:0x879b9c,prop:0x89724e,belt:0x31556d};
export function createEnduranceScene(host,model,onHover){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x101c27,1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;host.append(renderer.domElement);
 const scene=new THREE.Scene(),aircraft=new THREE.Group();scene.add(aircraft);
 const camera=new THREE.PerspectiveCamera(36,1,.03,160);camera.position.set(27,15,30);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.enableDamping=true;controls.minDistance=.5;controls.maxDistance=70;controls.maxPolarAngle=Math.PI*.53;
 scene.add(new THREE.HemisphereLight(0xe0efff,0x51462e,2.7));for(const [position,color,intensity] of [[[5,20,8],0xffecd1,3],[[-15,9,-8],0x82b5e4,2]]){const light=new THREE.DirectionalLight(color,intensity);light.position.set(...position);scene.add(light);}
 const grid=new THREE.GridHelper(48,48,0x385568,0x233641);grid.material.transparent=true;grid.material.opacity=.4;scene.add(grid);
 let objects=[],current=null,loaded=false,skeleton=false,exploded=0,frame,disposed=false;const v=a=>new THREE.Vector3(...a);
 function material(name,role){return new THREE.MeshStandardMaterial({color:colors[name]??colors.carbon,metalness:['metal','gold','wire'].includes(name)?.7:.25,roughness:.46,side:THREE.DoubleSide,transparent:['film','control','glass'].includes(name),opacity:name==='glass'?.22:name==='film'?.78:.95,depthWrite:!['film','glass'].includes(name)});}
 function meshFor(item,part){
  let geom,mesh;const transform=a=>part.id.startsWith('wing-')||part.id.startsWith('aileron-')?elasticTwist(a,current?.twist,loaded):a;
  const mat=material(item.material,item.role),P=a=>v(transform(a));
  if(item.kind==='mesh'){geom=new THREE.BufferGeometry();const verts=[];for(let i=0;i<item.vertices.length;i+=3)verts.push(...transform(item.vertices.slice(i,i+3)));geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geom.setIndex(item.indices);geom.computeVertexNormals();}
  else if(item.kind==='rod'){const a=P(item.a),b=P(item.b);geom=new THREE.CylinderGeometry(item.radius2??item.radius,item.radius,a.distanceTo(b),8);mesh=new THREE.Mesh(geom,mat);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());}
  else if(item.kind==='curve'){geom=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(item.points.map(P)),Math.max(12,item.points.length*2),item.radius,5,false);}
  else if(item.kind==='sphere'){geom=new THREE.SphereGeometry(1,18,12);mesh=new THREE.Mesh(geom,mat);mesh.position.copy(P(item.center));mesh.scale.set(...item.scale);}
  else if(item.kind==='box'){geom=new THREE.BoxGeometry(...item.size);mesh=new THREE.Mesh(geom,mat);mesh.position.copy(P(item.center));if(item.rotate)mesh.rotation.set(...item.rotate);}
  else if(item.kind==='ring'){geom=new THREE.TorusGeometry(item.radius,item.tube,7,36);mesh=new THREE.Mesh(geom,mat);mesh.position.copy(P(item.center));if(item.axis==='x')mesh.rotation.y=Math.PI/2;if(item.axis==='y')mesh.rotation.x=Math.PI/2;}
  else if(item.kind==='dial'){geom=new THREE.CircleGeometry(item.radius,32);mesh=new THREE.Mesh(geom,mat);mesh.position.copy(P(item.center));mat.color.setHex(0x111b22);}
  else if(item.kind==='needle'){geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute([-.001,0,0,.001,0,0,0,item.radius,0],3));geom.setIndex([0,1,2]);geom.computeVertexNormals();mesh=new THREE.Mesh(geom,mat);mesh.position.copy(P(item.center));}
  if(!geom)return null;mesh??=new THREE.Mesh(geom,mat);mesh.userData={part,role:item.role};mesh.visible=!(skeleton&&item.role==='skin');return mesh;
 }
 function fairing(part){
  // Illustrative 24 mm chord / 4.4 mm thickness shell around the retained 3.5 mm cable.
  // Its shape is not the source of the assumed 50% drag reduction.
  const cable=part.items[0],a=v(cable.a),b=v(cable.b),dir=b.clone().sub(a).normalize(),thick=new THREE.Vector3(-dir.y,dir.x,0),axial=new THREE.Vector3(0,0,1);
  const section=[[.009,0],[.007,.0016],[.003,.0022],[-.003,.0018],[-.010,.0008],[-.015,0],[-.010,-.0008],[-.003,-.0018],[.003,-.0022],[.007,-.0016]],verts=[],indices=[];
  for(const center of [a,b])for(const [z,h] of section)verts.push(...center.clone().addScaledVector(axial,z).addScaledVector(thick,h));const n=section.length;
  for(let j=0;j<n;j++){const k=(j+1)%n;indices.push(j,k,n+j,k,n+k,n+j);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x64c9bd,metalness:.25,roughness:.3,side:THREE.DoubleSide,emissive:0x145548,emissiveIntensity:.35}));m.userData={part:{id:'fairing-'+part.id,optionalFairing:true,name:part.name,mass:null},role:'fairing'};return m;
 }
 function rebuild(){
  for(const o of objects){o.group.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});aircraft.remove(o.group);}objects=[];
  for(const original of model.parts){const part=structuredClone(original),group=new THREE.Group();
   if(part.local_blades&&part.items[0])part.items[0].center=[0,0,0];
   if(part.pivot&&!part.absolute_items)group.position.set(...part.pivot);
   for(const item of part.items){const mesh=meshFor(item,part);if(mesh)group.add(mesh);}
   if(current?.id==='endurance30'&&part.id.startsWith('wire-'))group.add(fairing(part));
   const base=group.position.clone();group.position.addScaledVector(v(part.explode??[0,0,0]),exploded);aircraft.add(group);objects.push({part,group,base});
  }
 }
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let lastPick=0;
 renderer.domElement.addEventListener('pointermove',event=>{if(event.buttons||performance.now()-lastPick<80)return;lastPick=performance.now();const r=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const meshes=[];aircraft.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o);});onHover(ray.intersectObjects(meshes,false)[0]?.object.userData.part??null);});
 renderer.domElement.addEventListener('pointerleave',()=>onHover(null));
 const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();});resize.observe(host);
 function render(){if(disposed)return;controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(render);}render();
 return {setCase(c,options={}){current=c;loaded=!!options.loaded;skeleton=!!options.skeleton;rebuild();},explode(value){exploded=Math.max(0,Math.min(1,value));for(const o of objects)o.group.position.copy(o.base).addScaledVector(v(o.part.explode??[0,0,0]),exploded);},view(name){const narrow=host.clientWidth<650?1.25:1;controls.target.set(0,1,0);if(name==='top')camera.position.set(.01,43*narrow,.01);else if(name==='brace'){controls.target.set(5.2,1.275,2.205);camera.position.set(8,3.8,7);}else camera.position.set(27*narrow,15*narrow,30*narrow);controls.update();},capture(){renderer.render(scene,camera);renderer.domElement.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='HPA-optional-endurance.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});},dispose(){disposed=true;cancelAnimationFrame(frame);resize.disconnect();controls.dispose();renderer.dispose();}};
}
