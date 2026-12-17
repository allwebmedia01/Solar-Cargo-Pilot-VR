import * as T from 'three';
import {SolarWorld} from './solar-world.js';
const mat=color=>new T.MeshBasicMaterial({color}),vec=p=>new T.Vector3(...p);
function mesh(g,geo,m,p=[0,0,0]){const o=new T.Mesh(geo,m);o.position.set(...p);g.add(o);return o}
function capsule(){const g=new T.Group();const body=mesh(g,new T.CapsuleGeometry(.48,1,6,16),new T.MeshStandardMaterial({color:0xdceaf4,metalness:.55,roughness:.3}));body.rotation.x=Math.PI/2;mesh(g,new T.CylinderGeometry(.5,.5,.27,16),mat(0xffbb54)).rotation.x=Math.PI/2;mesh(g,new T.TorusGeometry(1.25,.055,6,32),mat(0xffd078));return g}
export class DeliveryScene{
 constructor(parent,d,stations,tex){this.d=d;this.root=new T.Group();parent.add(this.root);this.solar=new SolarWorld(this.root,tex,d.frame,{destination:d.id});this.rings=[];this.pods=[];this.leg=new T.Group();this.root.add(this.leg);this.propsKey='';this.rocks=[];this.items=[];
  for(let i=0;i<10;i++){const o=capsule();this.root.add(o);o.visible=false;this.pods.push(o)}
  this.drop=capsule();this.root.add(this.drop);this.drop.visible=false;
  this.blast=new T.Group();this.root.add(this.blast);this.blast.visible=false;this.sparks=[];const sparkGeo=new T.IcosahedronGeometry(.17,0);for(let i=0;i<48;i++){const m=new T.MeshBasicMaterial({color:i%3===0?0xffe4a2:i%3===1?0xffa53b:0xe45b23,transparent:true,opacity:1,depthWrite:false});const o=mesh(this.blast,sparkGeo,m);const a=i*2.39996,y=1-2*(i+.5)/48,r=Math.sqrt(1-y*y);this.sparks.push({o,v:new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(3+(i%7)*.8)})}
  for(let i=0;i<d.course.points.length;i++){const g=new T.Group(),m=mat(0x72ffbd);mesh(g,new T.TorusGeometry(d.course.gateRadius,.12,8,48),m);this.root.add(g);this.rings.push({g,m})}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*512),3));this.trail=new T.Line(geo,new T.LineBasicMaterial({color:0x66dcff,transparent:true,opacity:.55,depthWrite:false}));this.trail.frustumCulled=false;this.root.add(this.trail);
  if(d.course.station){this.station=new T.Group();const hull=new T.MeshStandardMaterial({color:0xbcd4e5,metalness:.65,roughness:.38});mesh(this.station,new T.CylinderGeometry(1.4,1.4,3,16),hull).rotation.x=Math.PI/2;mesh(this.station,new T.TorusGeometry(1.6,.18,8,32),mat(0xffc66b),[0,0,1.6]);for(const sign of [-1,1])mesh(this.station,new T.BoxGeometry(5,1.5,.12),new T.MeshStandardMaterial({color:0x28548e,metalness:.4,roughness:.5}),[sign*3.7,0,0]);this.root.add(this.station)}
 }
 clearLeg(){this.leg.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.leg.clear();this.items=[];this.rocks=[]}
 buildLeg(){this.clearLeg();const d=this.d;for(const h of d.hazards){const o=mesh(this.leg,new T.IcosahedronGeometry(h.radius,1),new T.MeshStandardMaterial({color:0x8b7968,roughness:1,flatShading:true}));this.rocks.push(o)}for(const item of d.items){const color={boost:0x68eaff,warp:0xb49aff,random:0xffca65}[item.type];const g=new T.Group();mesh(g,item.type==='boost'?new T.OctahedronGeometry(.9):item.type==='warp'?new T.TorusKnotGeometry(.65,.23,40,8):new T.BoxGeometry(1.25,1.25,1.25),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.8}));mesh(g,new T.TorusGeometry(1.25,.065,6,32),mat(color));this.leg.add(g);this.items.push(g)}}
 update(dt,viewer){const d=this.d;this.solar.update(d.orbitalTime,viewer);if(this.station)this.station.position.set(...d.dropTarget);
  this.blast.visible=d.phase==='crashing';if(this.blast.visible){this.blast.position.set(...d.crashAt);const t=d.crashAge;for(const {o,v} of this.sparks){o.position.copy(v).multiplyScalar(t+.13);o.material.opacity=Math.max(0,1-t/1.15);o.scale.setScalar(1+t*.8)}}
  const key=d.cargo||d.phase==='drop'?String(d.delivered):'';if(key!==this.propsKey){this.propsKey=key;if(key==='')this.clearLeg();else this.buildLeg()}
  this.pods.forEach((o,i)=>{const p=d.pods[i];o.visible=!!p;if(p){o.position.set(...p.pos);o.rotation.y+=dt*.6}});
  this.drop.visible=d.phase==='releasing';if(this.drop.visible)this.drop.position.set(...d.droppingPos);
  const path=['route','return','drop'].includes(d.phase)?d.routePath():[];this.trail.visible=path.length>1;const p=this.trail.geometry.attributes.position;path.slice(0,512).forEach((v,i)=>p.setXYZ(i,...v));p.needsUpdate=true;this.trail.geometry.setDrawRange(0,Math.min(512,path.length));
  this.rings.forEach(({g,m},i)=>{g.position.set(...d.gatePos(i));const next=i===d.index;g.visible=d.phase==='route'?i>=d.index:d.phase==='drop'&&i===this.rings.length-1;m.color.setHex(d.phase==='drop'?0xffc66b:next?0x72ffbd:0x315e78);if(i>0)g.lookAt(vec(d.gatePos(i-1)));else g.lookAt(vec(d.earthPos));g.scale.setScalar(next?1+Math.sin(d.time*3)*.025:1)});
  this.rocks.forEach((o,i)=>{o.position.set(...d.hazardPos(d.hazards[i]));o.rotation.x+=dt*.3;o.rotation.y+=dt*.4});this.items.forEach((o,i)=>{o.position.set(...d.itemPos(d.items[i]));o.visible=!d.items[i].taken;o.rotation.y+=dt*1.5});
 }
 dispose(){this.solar.dispose();this.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.root.removeFromParent()}
}
