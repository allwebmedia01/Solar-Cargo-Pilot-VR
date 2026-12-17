import * as T from 'three';
export const CABINS=['Pilot Seat','Orbital Explorer','Cargo Freighter','Deep Space Transport','Science Shuttle'];
export function createCabin(scene,fallback,notify=()=>{}){
 const geo=new T.SphereGeometry(8,64,40);geo.scale(-1,1,1);
 const material=new T.MeshBasicMaterial({alphaTest:.48,depthWrite:true,toneMapped:false});
 const shell=new T.Mesh(geo,material);shell.rotation.y=-Math.PI/2;shell.visible=false;scene.add(shell);
 const loader=new T.TextureLoader(),local=new Map();let generation=0,index=0,loaded=-1;
 async function show(i){
  index=(i+CABINS.length)%CABINS.length;const requested=index,token=++generation;
  notify(requested,'loading');
  const stem='assets/cockpits/cockpit-'+String(requested+1).padStart(2,'0');const candidates=local.has(requested)?[local.get(requested)]:requested===0?[stem+'.png',stem+'.webp']:[stem+'.webp',stem+'.png'];
  try{let t;for(const path of candidates){try{t=await loader.loadAsync(path);break}catch{if(token!==generation)return false}}if(!t)throw Error('Cabin unavailable');
   if(token!==generation){t.dispose();return false}
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;material.map?.dispose();material.map=t;material.needsUpdate=true;shell.visible=true;fallback.visible=false;loaded=requested;notify(index,'ready');return true;
  }catch{if(token!==generation)return false;shell.visible=false;fallback.visible=true;loaded=-1;notify(index,'missing');return false}
 }
 function importFiles(files){for(const f of files){const m=f.name.match(/^cockpit-0?([1-5])\.(webp|png)$/i);if(!m)continue;const i=Number(m[1])-1;if(local.has(i))URL.revokeObjectURL(local.get(i));local.set(i,URL.createObjectURL(f))}return show(local.has(index)?index:[...local.keys()][0]??index)}
 return {show,next:()=>show(index+1),importFiles,get index(){return index},get loaded(){return loaded}};
}
