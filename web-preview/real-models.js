import * as T from 'three';
import {GLTFLoader} from './vendor/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from './vendor/jsm/loaders/DRACOLoader.js';
// Real NASA models (public domain, see assets/models/LICENSES.md): Gemini capsule and the ISS.
// Each is normalised once (centred, long axis along -Z for the capsule, fixed span for the ISS) and cloned per use.
const base=new URL('./assets/models/',import.meta.url),loader=new GLTFLoader(),cache={},draco=new DRACOLoader().setDecoderPath(new URL('./vendor/jsm/libs/draco/gltf/',import.meta.url).href);loader.setDRACOLoader(draco);
function load(name){return cache[name]||(cache[name]=loader.loadAsync(new URL(name,base).href).then(g=>g.scene).catch(()=>null))}
function fit(scene,{size,axis}){const root=new T.Group(),inner=scene.clone(true),box=new T.Box3().setFromObject(inner),sz=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
 // axis: 'long' rotates the longest dimension onto Z, 'span' keeps orientation
 inner.position.sub(c);const holder=new T.Group();holder.add(inner);
 let ref=Math.max(sz.x,sz.y,sz.z);
 if(axis==='long'){if(sz.y>=sz.x&&sz.y>=sz.z)holder.rotation.x=Math.PI/2;else if(sz.x>=sz.z)holder.rotation.y=Math.PI/2}
 if(axis==='span')holder.rotation.y=Math.PI/2;holder.scale.setScalar(size/ref);root.add(holder);
 root.traverse(o=>{if(o.isMesh){o.frustumCulled=false;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if('metalness' in m){m.metalness=Math.min(m.metalness,.45);m.roughness=Math.max(m.roughness,.5)}m.side=T.FrontSide}}});
 return root}
export const models={capsule:null,iss:null,ready:Promise.all([
 load('capsule.glb').then(s=>{if(s)models.capsule=fit(s,{size:2.3,axis:'long'})}),
 load('iss.glb').then(s=>{if(s)models.iss=fit(s,{size:11,axis:'span'})})])};
// returns a fresh clone, or null while the file is still loading / failed
export function cloneModel(name){const m=models[name];return m?m.clone(true):null}
