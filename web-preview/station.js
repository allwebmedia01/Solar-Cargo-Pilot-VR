import * as T from 'three';
import {models,cloneModel} from './real-models.js?v=3';
// Lightweight procedural orbital stations: no asset downloads required.
export function makeStation(id,accent){
 const root=new T.Group(), hull=new T.MeshStandardMaterial({color:0x8b9bac,metalness:.7,roughness:.45}),
 dark=new T.MeshStandardMaterial({color:0x273645,metalness:.6,roughness:.55}),
 cells=new T.MeshStandardMaterial({color:0x224d88,metalness:.55,roughness:.4}),
 light=new T.MeshBasicMaterial({color:accent});
 function mesh(geo,mat,x=0,y=0,z=0){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);root.add(o);return o}
 function box(x,y,z,w,h,d,mat=hull){return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z)}
 const core=mesh(new T.CylinderGeometry(.58,.65,1.8,16),hull,0,0,-1);core.rotation.x=Math.PI/2;
 mesh(new T.TorusGeometry(.91,.11,8,48),dark,0,0,-.25);
 mesh(new T.TorusGeometry(.76,.027,6,40),light,0,0,-.15);
 mesh(new T.CircleGeometry(.63,32),dark,0,0,-.32);
 for(const sign of [-1,1]){
  box(sign*1.75,0,-1.2,2.7,.13,.13,dark);
  const wing=box(sign*2.55,0,-1.3,1.4,2.2,.06,cells);
  wing.rotation.y=sign*.15;
  for(let i=0;i<5;i++)box(sign*2.55,-.9+i*.45,-1.25,1.42,.022,.025,hull);
  box(sign*3.28,0,-1.25,.045,2.2,.045,light);
 }
 if(['jupiter','saturn','uranus','neptune'].includes(id)){
  const ring=mesh(new T.TorusGeometry(1.62,.08,8,56),hull,0,0,-1.7);ring.rotation.y=.28;
  box(0,1.2,-1.55,.48,1.15,.48,dark);
 }else if(id==='belt'){
  for(let i=0;i<3;i++)box(-.42+i*.42,-.93,-1.4,.35,.55,.66,dark);
 }else{
  const dish=mesh(new T.SphereGeometry(.47,16,8,0,Math.PI*2,0,Math.PI/2),hull,0,.98,-1.5);dish.rotation.z=.32;
  box(0,.75,-1.5,.09,.58,.09,dark);
 }
 for(let i=0;i<8;i++){const a=i*Math.PI/4;box(Math.cos(a)*.98,Math.sin(a)*.98,-.21,.075,.075,.07,light)}
 const fb=new T.Group();for(const c of [...root.children])fb.add(c);root.add(fb);const swap=()=>{const m=cloneModel('iss');if(m){m.scale.setScalar(.8);root.remove(fb);root.add(m)}};if(models.iss)swap();else models.ready.then(swap);
 return root;
}
