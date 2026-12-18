import * as T from 'three';
// Procedural, seeded asteroid: lumpy fractal body, impact craters with raised rims,
// fine surface grain and dark/light albedo patches. Normalised to roughly radius 1.
const rng=s=>()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296));
const hash=(x,y,z,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const sm=t=>t*t*(3-2*t);
function noise(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=sm(x-xi),yf=sm(y-yi),zf=sm(z-zi),l=(a,b,t)=>a+(b-a)*t;
 const c=(i,j,k)=>hash(xi+i,yi+j,zi+k,s);
 return l(l(l(c(0,0,0),c(1,0,0),xf),l(c(0,1,0),c(1,1,0),xf),yf),l(l(c(0,0,1),c(1,0,1),xf),l(c(0,1,1),c(1,1,1),xf),yf),zf)}
const fbm=(x,y,z,s,o=4)=>{let a=.5,f=1,t=0;for(let i=0;i<o;i++){t+=a*noise(x*f,y*f,z*f,s+i*7);a*=.5;f*=2.1}return t};
function weld(src){const p=src.attributes.position,map=new Map(),verts=[],index=[];
 for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(4)+','+p.getY(i).toFixed(4)+','+p.getZ(i).toFixed(4);let id=map.get(k);if(id===undefined){id=verts.length/3;map.set(k,id);verts.push(p.getX(i),p.getY(i),p.getZ(i))}index.push(id)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(verts),3));g.setIndex(index);src.dispose();return g}
export function asteroidGeometry(seed=1,detail=4){
 const r=rng(seed*7919+13),g=weld(new T.IcosahedronGeometry(1,detail)),pos=g.attributes.position,n=pos.count,
 stretch=[1+r()*.35,.72+r()*.3,.8+r()*.3],craters=Array.from({length:16+Math.floor(r()*8)},()=>{const v=new T.Vector3(r()*2-1,r()*2-1,r()*2-1).normalize();const rad=.09+r()*r()*.5;return{v,rad,depth:.04+rad*.3+r()*.05}}),warm=r(),dark=r(),
 col=new Float32Array(n*3),v=new T.Vector3(),s=seed*31+5;let maxR=0;const radii=new Float32Array(n);
 for(let i=0;i<n;i++){v.fromBufferAttribute(pos,i).normalize();
  let h=1+(fbm(v.x*1.3+s,v.y*1.3,v.z*1.3,s,3)-.5)*.62+(fbm(v.x*4.2,v.y*4.2,v.z*4.2+s,s+3,3)-.5)*.2+(fbm(v.x*11,v.y*11,v.z*11,s+9,2)-.5)*.07;
  let shade=0;
  for(const c of craters){const d=Math.acos(Math.min(1,v.dot(c.v)))/c.rad;if(d<1.4){if(d<1){const t=1-d*d;h-=c.depth*Math.min(1,t*2.6);shade-=Math.min(1,t*2)*.16}else{const t=1-(d-1)/.4;h+=c.depth*.35*t*t;shade+=t*t*.2}}}
  radii[i]=h;
  const alb=.27+(fbm(v.x*2.6+s,v.y*2.6,v.z*2.6,s+21,3)-.5)*.62+shade*1.2+(noise(v.x*34,v.y*34,v.z*34,s+4)-.5)*.16,tint=r=>r;
  const a=Math.max(.05,alb*(.55+dark*.6));col[i*3]=a*(1+warm*.12);col[i*3+1]=a*(.93+warm*.02);col[i*3+2]=a*(.86-warm*.12);
  v.multiply(new T.Vector3(...stretch)).multiplyScalar(h);pos.setXYZ(i,v.x,v.y,v.z);maxR=Math.max(maxR,v.length())}
 for(let i=0;i<n;i++){pos.setXYZ(i,pos.getX(i)/maxR*1.04,pos.getY(i)/maxR*1.04,pos.getZ(i)/maxR*1.04)}
 g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();return g}
// fine regolith grain: object-space fractal noise perturbs the normal and the albedo in the shader
const GLSL_NOISE='float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}float gr(vec3 p){return .6*vn(p*6.)+.4*vn(p*15.);}';
const baseMat=()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,metalness:.03});m.onBeforeCompile=sh=>{
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;\n'+GLSL_NOISE).replace('#include <color_fragment>','#include <color_fragment>\nfloat gh=gr(vOP);diffuseColor.rgb*=.8+gh*.4;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 dh=vec2(dFdx(gh),dFdy(gh));vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-gd*.16);}')};return m};
export function makeAsteroid(seed,radius=1){const m=new T.Mesh(asteroidGeometry(seed,5),baseMat());m.scale.setScalar(radius);m.rotation.set(seed*1.7,seed*.9,seed*.4);m.userData.spin=[.15+((seed*37)%10)/40,.2+((seed*53)%10)/35,.08+((seed*17)%10)/60];return m}
