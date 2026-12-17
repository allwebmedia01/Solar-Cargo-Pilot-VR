import * as THREE from './vendor/three.module.js';
// Display shaders: approximate visual models, not radiative-transfer simulations.
export function createVisualQuality(){
 const ringEntries=new Set(),sunPos=new THREE.Vector3(),centre=new THREE.Vector3(),normal=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();
 // Restore the pre-effects V3.1 surface: source texture is the sole disk color.
 // Corona and prominences are separate meshes; do not replace surface detail.
 function solar(map){return new THREE.MeshBasicMaterial({map,toneMapped:false})}
 function ring(radius,map){const g=new THREE.RingGeometry(radius*1.28,radius*2.25,128,1),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i));uv.setXY(i,(r-radius*1.28)/(radius*.97),.5)}
 const uniforms={map:{value:map},sun:{value:new THREE.Vector3()},center:{value:new THREE.Vector3()},planetRadius:{value:radius},lit:{value:1}};
 const mat=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:'varying vec2 vUv;varying vec3 worldPos;void main(){vUv=uv;worldPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D map;uniform vec3 sun,center;uniform float planetRadius,lit;varying vec2 vUv;varying vec3 worldPos;void main(){vec4 c=texture2D(map,vUv);vec3 ray=normalize(sun-worldPos),o=worldPos-center;float t=-dot(o,ray),d=length(o+max(0.,t)*ray);float shadow=t>0.?smoothstep(planetRadius*.94,planetRadius*1.04,d):1.;float shade=mix(1.,.20+.80*shadow,lit);gl_FragColor=vec4(c.rgb*vec3(1.,.94,.83)*shade,c.a*.88);
 #include <colorspace_fragment>
 }`});const mesh=new THREE.Mesh(g,mat);mesh.rotation.x=-Math.PI/2;mesh.userData.ringRadius=radius;ringEntries.add(mesh);return mesh}
 function linkRingShadow(material,mesh,ringMesh,map){const u={sun:{value:new THREE.Vector3()},center:{value:new THREE.Vector3()},normal:{value:new THREE.Vector3()},radius:{value:1},map:{value:map},lit:{value:1}};mesh.userData.ringShadow=u;mesh.userData.shadowRing=ringMesh;
 material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,{rsSun:u.sun,rsCenter:u.center,rsNormal:u.normal,rsRadius:u.radius,rsMap:u.map,rsLit:u.lit});shader.vertexShader='varying vec3 rsWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nrsWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');shader.fragmentShader='varying vec3 rsWorld;uniform vec3 rsSun,rsCenter,rsNormal;uniform float rsRadius,rsLit;uniform sampler2D rsMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`vec3 rsRay=normalize(rsSun-rsWorld);float rsDen=dot(rsRay,rsNormal);
 if(abs(rsDen)>.0001){float rsT=dot(rsCenter-rsWorld,rsNormal)/rsDen;
 if(rsT>0.){float rr=length(rsWorld+rsT*rsRay-rsCenter)/rsRadius; if(rr>1.28&&rr<2.25){float a=texture2D(rsMap,vec2((rr-1.28)/.97,.5)).a;outgoingLight*=1.-.70*a*rsLit;}}}
 #include <opaque_fragment>`);};material.customProgramCacheKey=()=> 'observatory-ring-shadow-v36';material.needsUpdate=true;
 }
 function update(t,light,real){sunPos.copy(light.position);for(const m of ringEntries){if(!m.parent){ringEntries.delete(m);continue}m.getWorldPosition(centre);m.getWorldScale(scale);const u=m.material.uniforms;u.sun.value.copy(sunPos);u.center.value.copy(centre);u.planetRadius.value=m.userData.ringRadius*scale.x;u.lit.value=real?1:0;
 const sphere=m.parent.children.find(x=>x.userData.shadowRing===m);if(sphere){const sh=sphere.userData.ringShadow;m.getWorldQuaternion(q);normal.set(0,0,1).applyQuaternion(q);sh.sun.value.copy(sunPos);sh.center.value.copy(centre);sh.normal.value.copy(normal);sh.radius.value=u.planetRadius.value;sh.lit.value=u.lit.value}}}
 function dispose(o){ringEntries.delete(o)}
 return {solar,ring,linkRingShadow,update,dispose};
}
// Stable quality hysteresis, adjusted only outside XR to avoid resizing a live headset session.
export function qualityStep(current,fps,slow,fast,cap){slow=fps<40?slow+1:0;fast=fps>57?fast+1:0;let next=current;if(slow>=3){next=Math.max(.8,current-.15);slow=fast=0}else if(fast>=8){next=Math.min(cap,current+.10);slow=fast=0}return {next,slow,fast}}
