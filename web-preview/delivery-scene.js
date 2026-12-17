import * as T from 'three';
import {LAUNCH,PICKUP} from './delivery.js';
const mat=(color)=>new T.MeshBasicMaterial({color});
const point=(v)=>new T.Vector3(...v);
function mesh(g,geo,m,p=[0,0,0]){const o=new T.Mesh(geo,m);o.position.set(...p);g.add(o);return o}
function capsule(){const g=new T.Group();const body=mesh(g,new T.CapsuleGeometry(.48,1.0,6,16),new T.MeshStandardMaterial({color:0xdceaf4,metalness:.55,roughness:.3}));body.rotation.x=Math.PI/2;const stripe=mesh(g,new T.CylinderGeometry(.50,.50,.27,18),mat(0xffbb54));stripe.rotation.x=Math.PI/2;mesh(g,new T.SphereGeometry(.16,12,8),mat(0x79f5ff),[0,0,-.97]);return g}
export class DeliveryScene{
 constructor(parent,delivery,stations,tex){this.root=new T.Group();parent.add(this.root);this.d=delivery;this.rings=[];this.rocks=[];this.items=[];const d=delivery,c=d.course;
  this.earth=mesh(this.root,new T.SphereGeometry(10,48,32),new T.MeshStandardMaterial({map:tex('2k_earth_daymap.jpg'),roughness:1}),[-21,-8,-8]);this.earth.rotation.y=.8;
  this.planet=mesh(this.root,new T.SphereGeometry(c.radius,64,40),new T.MeshStandardMaterial({map:tex('2k_'+stations[d.id].tex+'.jpg'),roughness:1}),c.planet);
  this.pod=capsule();this.root.add(this.pod);this.pod.position.set(...LAUNCH);
  const pickup=new T.Group();pickup.position.set(...PICKUP);mesh(pickup,new T.TorusGeometry(2.7,.045,6,48),mat(0xffc66b));this.root.add(pickup);this.pickup=pickup;
  c.points.forEach((p,i)=>{const g=new T.Group();g.position.set(...p);const m=mat(0x43cdec);mesh(g,new T.TorusGeometry(3.6,.07,8,56),m);for(let j=0;j<12;j++){const a=j*Math.PI/6;mesh(g,new T.BoxGeometry(.10,.28,.10),m,[Math.cos(a)*3.6,Math.sin(a)*3.6,0]).rotation.z=a-Math.PI/2}this.root.add(g);this.rings.push({g,m})});
  const dots=[];for(let i=0;i<c.points.length;i++){const a=point(i?c.points[i-1]:PICKUP),b=point(c.points[i]);for(let j=1;j<7;j++)dots.push(a.clone().lerp(b,j/7))}const geo=new T.BufferGeometry().setFromPoints(dots);this.root.add(new T.Points(geo,new T.PointsMaterial({color:0x6ed7ec,size:.18,transparent:true,opacity:.45})));
  d.hazards.forEach((h,i)=>{const geo=new T.IcosahedronGeometry(h.radius,1);const p=geo.attributes.position;for(let k=0;k<p.count;k++){const v=1+.12*Math.sin(p.getX(k)*9+p.getY(k)*13+p.getZ(k)*7+i);p.setXYZ(k,p.getX(k)*v,p.getY(k)*v,p.getZ(k)*v)}geo.computeVertexNormals();const rock=mesh(this.root,geo,new T.MeshStandardMaterial({color:0x897969,roughness:1,flatShading:true}));this.rocks.push(rock)});
  d.items.forEach(item=>{const color={star:0xffd76b,shield:0x78f6ff,boost:0xad91ff}[item.type];const g=new T.Group();g.position.set(...item.pos);const shape=item.type==='shield'?new T.IcosahedronGeometry(.63,0):item.type==='boost'?new T.OctahedronGeometry(.72):new T.TetrahedronGeometry(.8);mesh(g,shape,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.65,metalness:.35,roughness:.25}));mesh(g,new T.TorusGeometry(.94,.04,6,32),mat(color));this.root.add(g);this.items.push(g)});
 }
 update(dt){const d=this.d;this.earth.rotation.y+=dt*.035;this.planet.rotation.y+=dt*.025;
  this.pickup.visible=d.phase==='pickup';this.pickup.rotation.z+=dt*.35;
  this.pod.visible=d.phase==='pickup'||d.phase==='releasing'||d.result==='complete';if(d.phase==='pickup')this.pod.position.set(...d.capsulePos);else if(d.phase==='releasing'||d.result==='complete')this.pod.position.set(...d.droppingPos);this.pod.rotation.z+=dt*.45;
  this.rings.forEach(({g,m},i)=>{g.visible=(d.phase==='pickup'||d.phase==='route')?i>=d.index:i===this.rings.length-1&&d.phase==='drop';const active=i===d.index&&d.phase==='route';m.color.setHex(d.phase==='drop'?0xffc66b:active?0x72ffbd:0x377d9e);g.scale.setScalar(active?1+Math.sin(d.time*3)*.025:1)});
  this.rocks.forEach((o,i)=>{o.position.set(...d.hazardPos(d.hazards[i]));o.rotation.x+=dt*.3;o.rotation.y+=dt*.4});this.items.forEach((o,i)=>{o.visible=!d.items[i].taken;o.rotation.y+=dt*1.5;o.rotation.z+=dt*.7});
 }
 dispose(){const geo=new Set(),materials=new Set();this.root.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)materials.add(o.material)});geo.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());this.root.removeFromParent()}
}
