// Geometry export from the same parametric model. OBJ8 units: metres, +X right,+Y up,+Z aft.
import * as T from './static/vendor/three.module.js';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url)),out=path.join(root,'xplane11');
const model=JSON.parse(fs.readFileSync(path.join(out,'source/model.json'),'utf8'));
const colors={carbon:[40,57,67],rib:[184,157,108],film:[236,228,209],control:[213,189,141],glass:[175,199,202],gold:[201,170,112],metal:[176,193,198],wire:[145,169,181],seat:[62,79,88],rubber:[28,39,48],pilot:[135,151,155],prop:[115,98,73],belt:[49,85,109]};
const names=Object.keys(colors),v=a=>new T.Vector3(...a),origin=3.875;
function itemMesh(i){let g,m=new T.Matrix4();
 if(i.kind==='mesh'){g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(i.vertices,3));g.setIndex(i.indices);g.computeVertexNormals();}
 if(i.kind==='rod'){let a=v(i.a),b=v(i.b);g=new T.CylinderGeometry(i.radius2,i.radius,a.distanceTo(b),10);m.compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize()),new T.Vector3(1,1,1));}
 if(i.kind==='curve'){g=new T.TubeGeometry(new T.CatmullRomCurve3(i.points.map(v),false,'centripetal'),Math.max(12,i.points.length*2),i.radius,5,false);}
 if(i.kind==='sphere'){g=new T.SphereGeometry(1,16,12);m.compose(v(i.center),new T.Quaternion(),v(i.scale));}
 if(i.kind==='box'){g=new T.BoxGeometry(...i.size);m.compose(v(i.center),new T.Quaternion().setFromEuler(new T.Euler(...(i.rotate||[0,0,0]))),new T.Vector3(1,1,1));}
 if(i.kind==='ring'){g=new T.TorusGeometry(i.radius,i.tube,8,40);m.compose(v(i.center),new T.Quaternion().setFromEuler(new T.Euler(i.axis==='y'?Math.PI/2:0,i.axis==='x'?Math.PI/2:0,0)),new T.Vector3(1,1,1));}
 g.applyMatrix4(m);return g;
}
function xpPoint(a){return [a[0],a[1],origin-a[2]];}
function pose(bone,side,degree){
 const a=degree*Math.PI/180+(side<0?Math.PI:0),hip=new T.Vector3(side*.10,.65,1.30),foot=new T.Vector3(side*.245,.8+.1725*Math.cos(a),.4-.1725*Math.sin(a));
 const d=foot.clone().sub(hip),len=d.length();d.normalize();const perp=new T.Vector3(0,-d.z,d.y);if(perp.y<0)perp.negate();perp.normalize();
 const knee=hip.clone().addScaledVector(d,len/2).addScaledVector(perp,Math.sqrt(.55*.55-len*len/4));
 const start=bone==='thigh'?hip:bone==='shin'?knee:foot,end=bone==='thigh'?knee:foot,dir=end.clone().sub(start).normalize();
 return {start:start.toArray(),ax:bone==='foot'?0:Math.atan2(dir.z,dir.y)*180/Math.PI,az:bone==='foot'?0:-Math.asin(dir.x)*180/Math.PI};
}
const batches=[],vertices=[],indices=[],wave=['# HPA24 Rev C; metres; X right Y up Z aft'],mtl=[];let waveV=1;
for(const [name,rgb] of Object.entries(colors)){mtl.push(`newmtl ${name}\nKd ${rgb.map(n=>(n/255).toFixed(4)).join(' ')}\nKs 0.3 0.3 0.3\nNs 40\nd ${name==='glass'?.21:name==='film'?.84:1}\n`);}
wave.push('mtllib HPA24.mtl');
for(const part of model.parts){
 const start=indices.length;wave.push(`o ${part.id}`);
 for(let item of part.items){item=structuredClone(item);if(part.local_blades&&item===part.items[0]){};
  const isHub=part.local_blades&&item.kind==='sphere';if(isHub)item.center=[0,0,0];
  let g=itemMesh(item);const itemStart=indices.length;if(item.limb){if(item.limb==='foot'){g=new T.SphereGeometry(1,16,12);g.scale(...item.scale);}else{g=new T.CylinderGeometry(item.radius,item.radius,.55,10);g.translate(0,.275,0);}}if(part.local_blades)g.translate(...part.pivot);
  const p=g.attributes.position,n=g.attributes.normal,base=vertices.length,u=(names.indexOf(item.material)+.5)/16;
  wave.push(`usemtl ${item.material}`);
  for(let j=0;j<p.count;j++){
   const point=item.limb?[p.getX(j),p.getY(j),-p.getZ(j)]:xpPoint([p.getX(j),p.getY(j),p.getZ(j)]),normal=[n.getX(j),n.getY(j),-n.getZ(j)];
   vertices.push([...point,...normal,u,.5]);let wp=v(point);if(item.limb){const pp=pose(item.limb,item.side,0);wp.applyAxisAngle(new T.Vector3(0,0,1),pp.az*Math.PI/180).applyAxisAngle(new T.Vector3(1,0,0),pp.ax*Math.PI/180).add(v(pp.start));}wave.push('v '+wp.toArray().map(x=>x.toFixed(6)).join(' '));
  }
  const ix=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,j)=>j);
  // Reflection flips handedness; reverse each face.
  for(let j=0;j<ix.length;j+=3){const tri=[ix[j],ix[j+2],ix[j+1]];indices.push(...tri.map(x=>base+x));wave.push('f '+tri.map(x=>waveV+x).join(' '));}
  waveV+=p.count;g.dispose();if(part.id==='pilot')batches.push({part,start:itemStart,count:indices.length-itemStart,bone:item.limb,side:item.side});
 }
 if(part.id!=='pilot')batches.push({part,start,count:indices.length-start});
}
let text=['I','800','OBJ','TEXTURE HPA24_palette.png',`POINT_COUNTS ${vertices.length} 0 0 ${indices.length}`,...vertices.map(a=>'VT '+a.map(n=>n.toFixed(6)).join(' '))];
for(let j=0;j<indices.length;j+=10){const a=indices.slice(j,j+10);text.push((a.length===10?'IDX10 ':'IDX ')+a.join(' '));if(a.length!==10&&a.length>1){text.pop();for(const i of a)text.push('IDX '+i);}}
text.push('ATTR_no_cull','ATTR_shiny_rat 0.35');
for(const {part,start,count,bone,side} of batches){text.push('# '+part.id);const rotating=part.rotation_rate!=null||part.id==='propeller';
 if(bone){text.push('ANIM_begin','ANIM_trans_begin hpa24/crank_deg');for(let k=0;k<=36;k++)text.push(`ANIM_trans_key ${k*10} ${pose(bone,side,k*10).start.join(' ')}`);text.push('ANIM_trans_end','ANIM_keyframe_loop 360');for(const [axis,key] of [['1 0 0','ax'],['0 0 1','az']]){text.push(`ANIM_rotate_begin ${axis} hpa24/crank_deg`);for(let k=0;k<=36;k++)text.push(`ANIM_rotate_key ${k*10} ${pose(bone,side,k*10)[key]}`);text.push('ANIM_rotate_end','ANIM_keyframe_loop 360');}}
 if(rotating){const p=xpPoint(part.pivot),axis=part.id==='propeller'||part.rotation_axis==='z'?[0,0,1]:[-1,0,0],rate=part.id==='propeller'?-2.3:part.rotation_rate;
  text.push('ANIM_begin',`ANIM_trans ${p.join(' ')} ${p.join(' ')} 0 0`, `ANIM_rotate ${axis.join(' ')} 0 ${360*rate} 0 360 hpa24/crank_deg`, `ANIM_trans ${p.map(n=>-n).join(' ')} ${p.map(n=>-n).join(' ')} 0 0`);
 }
 text.push(`TRIS ${start} ${count}`);if(rotating||bone)text.push('ANIM_end');
}
fs.writeFileSync(path.join(out,'objects/HPA24.obj'),text.join('\n')+'\n');fs.writeFileSync(path.join(out,'source/HPA24_wavefront.obj'),wave.join('\n'));fs.writeFileSync(path.join(out,'source/HPA24.mtl'),mtl.join('\n'));
fs.writeFileSync(path.join(out,'source/export_stats.json'),JSON.stringify({vertices:vertices.length,indices:indices.length,parts:batches.length,axes:'X right Y up Z aft; nose origin',dimensions:{span:24,diameter:2.72},tested_in_xplane:false},null,2));
console.log(`${batches.length} parts; ${vertices.length} vertices; ${indices.length/3} triangles`);
