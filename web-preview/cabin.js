import * as T from 'three';
export const CABINS=["Pilot Seat (Original)","Orbital Explorer","Cargo Freighter","Flagship Command","Interceptor","Science Shuttle","Deep Space Expedition"];
export const DEFAULT_CABIN=1;
// Align each generated windshield with the seated pilot's neutral forward direction.
const TILTS=[-14,-24,-13,-21,-30,-22,-15].map(deg=>deg*Math.PI/180);
export function createCabin(scene,fallback,notify=()=>{}){
 const variants=[0x1a293a,0x25394b,0x3a332a,0x373026,0x411f23,0x213c36,0x302541];const baseMaterials=new Map();fallback.traverse(o=>{if(o.material?.isMeshStandardMaterial&&!baseMaterials.has(o.material))baseMaterials.set(o.material,o.material.color.clone())});function styleFallback(i){for(const [mat,original] of baseMaterials){mat.color.copy(original);if(i)mat.color.lerp(new T.Color(variants[i]),.58)}}
 const geo=new T.SphereGeometry(8,64,40);geo.scale(-1,1,1);
 const material=new T.MeshBasicMaterial({alphaTest:.48,depthWrite:true,toneMapped:false});
 const shell=new T.Mesh(geo,material);shell.rotation.y=-Math.PI/2;shell.visible=false;scene.add(shell);
 const loader=new T.TextureLoader(),local=new Map();let generation=0,index=DEFAULT_CABIN,loaded=-1;
 async function show(i){
  index=((Math.trunc(Number(i)||0)%CABINS.length)+CABINS.length)%CABINS.length;const requested=index,token=++generation;
  notify(requested,'loading');styleFallback(requested);
  const stem='assets/cockpits/cockpit-'+String(requested+1).padStart(2,'0');const candidates=local.has(requested)?[local.get(requested)]:requested===0?[stem+'.png',stem+'.webp']:[stem+'.webp',stem+'.png'];
  try{let t;for(const path of candidates){try{t=await loader.loadAsync(path);break}catch{if(token!==generation)return false}}if(!t)throw Error('Cabin unavailable');
   if(token!==generation){t.dispose();return false}
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;shell.rotation.set(local.has(requested)?0:TILTS[requested],-Math.PI/2,0,'XYZ');material.map?.dispose();material.map=t;material.needsUpdate=true;shell.visible=true;fallback.visible=false;loaded=requested;notify(index,'ready');return true;
  }catch{if(token!==generation)return false;shell.visible=false;fallback.visible=true;loaded=-1;notify(index,'missing');return false}
 }
 function importFiles(files){for(const f of files){const m=f.name.match(/^cockpit-0?([1-7])\.(webp|png)$/i);if(!m)continue;const i=Number(m[1])-1;if(local.has(i))URL.revokeObjectURL(local.get(i));local.set(i,URL.createObjectURL(f))}return show(local.has(index)?index:[...local.keys()][0]??index)}
 function show3D(){generation++;shell.visible=false;fallback.visible=true;loaded=-1;styleFallback(index);notify(index,'3d');return true}
 return {show,show3D,next:()=>show(index+1),importFiles,get index(){return index},get loaded(){return loaded}};
}
