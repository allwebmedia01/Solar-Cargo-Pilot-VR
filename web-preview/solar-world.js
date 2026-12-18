import * as T from 'three';
import {point,advance,lunarFacing} from './orbit-model.js';
import {TILT,rotationRate,makeNightLights} from './planetary-environment.js';
import {makeSolarAtmosphere,updateSolarAtmosphere} from './solar-atmosphere.js';
import {createVisualQuality} from './visual-quality.js';
import {BODY_IDS,BODY_TEXTURES,BODY_SIZES,BODY_SCALE,DELIVERY_BODY_SCALE,WORLD_SCALE,ORBIT_SPEED,EPOCH_ANGLES,solarPositions} from './solar-world-model.js?v=2';
export class SolarWorld{
 constructor(parent,tex,frame=null,{destination=null,destinationRadius=null,orbits=false}={}){
  this.root=new T.Group();parent.add(this.root);this.frame=frame;this.time=0;this.bodies={};this.paths=[];this.quality=createVisualQuality();this.sphere=new T.SphereGeometry(1,48,32);this.farSphere=new T.SphereGeometry(1,24,16);this.sunLight=new T.PointLight(0xffe7c3,2.1,0,0);this.root.add(this.sunLight);
  const scale=frame?.scale||1;
  BODY_IDS.forEach((id,i)=>{const group=new T.Group(),axis=new T.Group();group.add(axis);axis.rotation.z=TILT[i]*Math.PI/180;this.root.add(group);
   const radius=BODY_SIZES[i]*(frame?DELIVERY_BODY_SCALE:BODY_SCALE);
   const texture=tex('2k_'+BODY_TEXTURES[i]+'.jpg'),material=i===0?this.quality.solar(texture):new T.MeshStandardMaterial({map:texture,roughness:1,metalness:0});
   const m=new T.Mesh(this.sphere,material);m.scale.setScalar(radius);axis.add(m);this.bodies[id]={group,axis,m,radius};
   if(id==='sun'){this.corona=makeSolarAtmosphere(radius);axis.add(this.corona)}
   if(id==='saturn'){const map=tex('2k_saturn_ring_alpha.png'),rings=this.quality.ring(radius,map);axis.add(rings);this.quality.linkRingShadow(material,m,rings,map)}
   if(id==='earth'){this.clouds=new T.Mesh(this.sphere,new T.MeshStandardMaterial({color:0xffffff,alphaMap:tex('2k_earth_clouds.jpg'),transparent:true,opacity:.65,depthWrite:false}));this.clouds.scale.setScalar(radius*1.012);axis.add(this.clouds);this.night=makeNightLights(this.sphere,tex('2k_earth_nightmap.jpg'));this.night.scale.setScalar(radius*1.003);axis.add(this.night)}
   if(i&&orbits){const pts=[];for(let k=0;k<=160;k++){const p=point(i,k/160*Math.PI*2).map(v=>v*WORLD_SCALE);pts.push(new T.Vector3(...(frame?frame.direction(p):p)))}const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x67839b,transparent:true,opacity:i===4?.30:.19,depthWrite:false}));this.root.add(line);this.paths.push({i,line})}
  });
  // Low-cost asteroid and Kuiper belts. Decorative, distinct from mission hazards.
  this.belts=[];for(const [inner,outer,count,opacity] of [[26,32,320,.36],[80,96,420,.22]]){const a=[];for(let i=0;i<count;i++){const angle=i*2.39996,r=(inner+(outer-inner)*((i*47)%101)/100)*WORLD_SCALE;const p=[Math.cos(angle)*r,Math.sin(i*1.83)*2,Math.sin(angle)*r];a.push(...(frame?frame.direction(p):p))}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));const belt=new T.Points(geo,new T.PointsMaterial({color:0xc5b5a5,size:.15*Math.min(3,scale),transparent:true,opacity,depthWrite:false}));this.root.add(belt);this.belts.push(belt)}
  this.update(0);
 }
 map(p){return this.frame?this.frame.transform(p):p}
 update(time,viewer=null){this.time=time;const positions=solarPositions(time),sun=this.map(positions.sun);this.sunLight.position.set(...sun);
  BODY_IDS.forEach((id,i)=>{const o=this.bodies[id];o.group.position.set(...this.map(positions[id]));o.m.rotation.y=i===4?lunarFacing(advance(4,EPOCH_ANGLES[4],time,ORBIT_SPEED,false)):time*ORBIT_SPEED*rotationRate(i);if(id==="earth"&&this.night)this.night.rotation.y=o.m.rotation.y;if(viewer)o.m.geometry=o.group.position.distanceTo(viewer)>Math.max(30,o.radius*30)?this.farSphere:this.sphere});
  if(this.clouds)this.clouds.rotation.y=time*.012;if(this.night)this.night.material.uniforms.sunDir.value.copy(this.sunLight.position).sub(this.bodies.earth.group.position).normalize();
  updateSolarAtmosphere(this.corona,time);this.paths.forEach(({i,line})=>{line.position.set(...this.map(i===4?positions.earth:positions.sun));line.rotation.y=0;line.scale.setScalar(1)});
  this.belts.forEach(o=>{o.position.set(...sun);o.rotation.y=0;o.scale.setScalar(1)});
  this.quality.update(time,this.sunLight,true);
 }
 position(id){return this.bodies[id]?.group.position}
 setVisible(id,value){if(this.bodies[id])this.bodies[id].group.visible=value}
 dispose(){const gs=new Set(),ms=new Set();this.root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material)});gs.add(this.sphere);gs.add(this.farSphere);gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());this.root.removeFromParent()}
}
