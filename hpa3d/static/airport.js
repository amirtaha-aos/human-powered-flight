import * as THREE from 'three';
export function createAirport(){
 const root=new THREE.Group();root.name='HPA test airfield';
 const mats={grass:new THREE.MeshStandardMaterial({color:0x657564,roughness:1}),asphalt:new THREE.MeshStandardMaterial({color:0x303a41,roughness:.98}),white:new THREE.MeshStandardMaterial({color:0xece8d4,roughness:.9}),gold:new THREE.MeshStandardMaterial({color:0xd8b861}),wall:new THREE.MeshStandardMaterial({color:0xabb9b8,roughness:.85}),roof:new THREE.MeshStandardMaterial({color:0x445c69,metalness:.3,roughness:.7}),glass:new THREE.MeshStandardMaterial({color:0x4c7c91,metalness:.7,roughness:.15})};
 function box(x,y,z,w,h,d,mat){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats[mat]);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=h>.2;root.add(o);return o;}
 // Keep ground beneath the entire 15-minute study, beyond the finite runway.
 box(0,-.12,0,24000,.12,24000,'grass');box(0,-.02,0,45,.08,1400,'asphalt');
 for(const x of [-21,21])box(x,.028,0,.25,.01,1380,'white');
 for(let z=-650;z<680;z+=50)box(0,.033,z,.45,.01,24,'white');
 for(const z of [-650,650])for(const x of [-17,-13,-9,-5,5,9,13,17])box(x,.033,z,1.8,.01,25,'white');
 box(85,-.01,-320,120,.07,210,'asphalt');box(42,-.01,-340,50,.07,18,'asphalt');
 for(let i=0;i<4;i++){const z=-390+i*60;box(150,6,z,45,12,43,'wall');box(150,12.25,z,48,.5,46,'roof');box(127.4,4.8,z,.3,8.8,32,'roof');for(let k=-2;k<=2;k++)box(127.15,5,z+k*6,.2,.18,5.7,'metal' in mats?'metal':'wall');}
 box(95,11,-465,10,22,10,'wall');box(95,22,-465,17,5,16,'glass');box(95,24.7,-465,18,.5,17,'roof');
 for(let z=-670;z<=670;z+=45)for(const x of [-23,23]){box(x,.16,z,.25,.35,.25,'gold');const light=new THREE.Mesh(new THREE.SphereGeometry(.13,6,4),new THREE.MeshBasicMaterial({color:0x9ddfff}));light.position.set(x,.4,z);root.add(light);}
 // Windsock, apron bays and a distant low-poly tree line.
 box(-45,3,-430,.1,6,.1,'white');const sock=new THREE.Mesh(new THREE.CylinderGeometry(.1,.45,2.2,12,1,true),new THREE.MeshStandardMaterial({color:0xe9864b,side:THREE.DoubleSide}));sock.rotation.z=Math.PI/2;sock.position.set(-44,5.8,-430);root.add(sock);
 for(let i=0;i<30;i++){const z=-800+i*60;for(const x of [-250,320]){box(x,2.3,z,.7,4.6,.7,'roof');const tree=new THREE.Mesh(new THREE.ConeGeometry(4,12,7),mats.grass);tree.position.set(x,9,z);root.add(tree);}}
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#303a41';ctx.fillRect(0,0,256,128);ctx.fillStyle='#ece8d4';ctx.textAlign='center';ctx.font='bold 90px Arial';ctx.fillText('36',128,98);const number=new THREE.Mesh(new THREE.PlaneGeometry(8,4),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c)}));number.rotation.x=-Math.PI/2;number.position.set(0,.04,-605);root.add(number);
 return root;
}
