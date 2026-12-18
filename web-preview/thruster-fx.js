import * as T from 'three';
// Engine exhaust: a volumetric plume (hot white core -> pale blue -> transparent), flickering turbulence,
// shock diamonds that sharpen with throttle, a bright nozzle bloom, and a few drifting embers.

const sparkVertex=`
attribute float aAge;
attribute float aSize;
varying float vAge;
void main(){
 vAge=aAge;
 vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
 gl_PointSize=clamp(aSize*80.0/max(1.0,-mvPosition.z),1.0,16.0);
 gl_Position=projectionMatrix*mvPosition;
}`;
const sparkFragment=`
 varying float vAge;
 void main(){
  float r=length(gl_PointCoord-vec2(.5));
  float glow=1.0-smoothstep(.0,.5,r);
  float life=1.0-smoothstep(.2,1.0,vAge);
  vec3 color=mix(vec3(1.0,.86,.62),vec3(.35,.5,.8),vAge);
  gl_FragColor=vec4(color,glow*glow*life*.55);
 }`;

const plumeVertex=`
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
void main(){
 vUv=uv;
 vec4 mv=modelViewMatrix*vec4(position,1.0);
 vN=normalize(normalMatrix*normal);
 vV=normalize(-mv.xyz);
 gl_Position=projectionMatrix*mv;
}`;
const plumeFragment=`
uniform float uTime,uPower,uBoost,uWidth,uSeed;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 float u=vUv.y;                       // 0 at nozzle, 1 at the tip
 float ang=vUv.x*6.2831853;
 float t=uTime*(9.0+uPower*8.0)+uSeed;
 float turb=noise(vec2(u*5.0-t,cos(ang)*1.5+sin(ang)*1.5))*.6+noise(vec2(u*11.0-t*1.7,ang*1.2))*.4;
 float len=1.0-smoothstep(.0,1.0,u+(turb-.5)*.25*u);
 float core=pow(len,2.2);
 // shock diamonds: bright bands in the first part of the plume, stronger at high throttle
 float diamonds=pow(.5+.5*sin(u*34.0-t*.35),3.0)*(1.0-u)*(1.0-u)*smoothstep(.0,.08,u)*(.25+.75*uPower)*.9;
 float rim=pow(abs(dot(normalize(vN),normalize(vV))),1.4);   // soft volumetric edge
 float body=(core*1.15+diamonds)*rim*uWidth;
 vec3 hot=vec3(1.0,.97,.9),mid=vec3(.55,.8,1.0),cold=vec3(.22,.38,1.0);
 vec3 col=mix(cold,mid,smoothstep(.0,.55,body));col=mix(col,hot,smoothstep(.5,1.1,body));
 col+=vec3(.9,.55,.25)*uBoost*core*.35*(1.0-uWidth*.4);          // faint warm tint when boosting
 float flick=.9+.1*noise(vec2(uTime*30.0,uSeed));
 float a=clamp(body*(.3+uPower*.4+uBoost*.2)*flick,.0,1.0);
 gl_FragColor=vec4(col*(.65+body*.45),a);
}`;

function glowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,250,235,1)');r.addColorStop(.18,'rgba(190,225,255,.75)');r.addColorStop(.5,'rgba(70,130,255,.22)');r.addColorStop(1,'rgba(40,90,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function plumeMaterial(width,seed){return new T.ShaderMaterial({vertexShader:plumeVertex,fragmentShader:plumeFragment,uniforms:{uTime:{value:0},uPower:{value:0},uBoost:{value:0},uWidth:{value:width},uSeed:{value:seed}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false})}

export class ThrusterVFX{
 constructor(scene,rig){
  this.scene=scene;this.rig=rig;this.capacity=48;this.cursor=0;this.emission=0;this.time=0;
  this.particles=Array.from({length:this.capacity},()=>({age:1,life:1,size:.1,position:new T.Vector3(),velocity:new T.Vector3()}));
  const geometry=new T.BufferGeometry(),positions=new Float32Array(this.capacity*3),ages=new Float32Array(this.capacity).fill(1),sizes=new Float32Array(this.capacity);
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('aAge',new T.BufferAttribute(ages,1));geometry.setAttribute('aSize',new T.BufferAttribute(sizes,1));
  this.points=new T.Points(geometry,new T.ShaderMaterial({vertexShader:sparkVertex,fragmentShader:sparkFragment,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,toneMapped:false}));this.points.frustumCulled=false;this.points.renderOrder=3;scene.add(this.points);
  // two nested plumes per engine: wide soft halo + narrow bright core. The cone widens away from the nozzle like a real exhaust.
  this.jets=[];this.glows=[];this.mats=[];
  const halo=new T.CylinderGeometry(.26,.09,2.4,28,16,true),core=new T.CylinderGeometry(.11,.04,1.8,24,16,true);halo.translate(0,1.2,0);core.translate(0,.9,0);
  const glowTex=glowTexture();this.glowMat=new T.SpriteMaterial({map:glowTex,color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false});
  for(const side of [-1,1]){
   const group=new T.Group();group.position.set(side*.98,-.34,-1.55);group.rotation.x=Math.PI/2;group.visible=false;
   const m1=plumeMaterial(.8,side*3.1),m2=plumeMaterial(1.35,side*7.7);this.mats.push(m1,m2);
   group.add(new T.Mesh(halo,m1),new T.Mesh(core,m2));group.renderOrder=2;this.rig.add(group);this.jets.push(group);
   const glow=new T.Sprite(this.glowMat);glow.position.set(side*.98,-.34,-1.55);glow.renderOrder=4;glow.visible=false;this.rig.add(glow);this.glows.push(glow);
  }
  this.back=new T.Vector3();this.emitter=new T.Vector3();this.rotation=new T.Quaternion();this.offsets=[-1,1];
 }
 update(dt,level,boost=false){
  dt=Math.min(.05,Math.max(0,dt));this.time+=dt;const power=Math.max(0,Math.min(1,level)),pos=this.points.geometry.attributes.position,ages=this.points.geometry.attributes.aAge,sizes=this.points.geometry.attributes.aSize;
  const flick=.94+.06*Math.sin(this.time*47)+.04*Math.sin(this.time*83);
  this.jets.forEach(j=>{j.visible=power>.01;j.scale.set(1,(.5+power*1.0+(boost?.6:0))*flick,1)});
  for(const m of this.mats){m.uniforms.uTime.value=this.time;m.uniforms.uPower.value=power;m.uniforms.uBoost.value=boost?1:0}
  this.glows.forEach(g=>{g.visible=power>.01;g.scale.setScalar((.18+power*.3+(boost?.25:0))*flick)});this.glowMat.opacity=Math.min(1,.35+power*.4+(boost?.15:0));
  for(let i=0;i<this.capacity;i++){
   const p=this.particles[i];if(p.age<p.life){p.age=Math.min(p.life,p.age+dt);p.position.addScaledVector(p.velocity,dt);p.velocity.multiplyScalar(Math.exp(-dt*.35));}
   const k=p.age>=p.life?1:p.age/p.life;pos.setXYZ(i,p.age>=p.life?0:p.position.x,p.age>=p.life?0:p.position.y,p.age>=p.life?0:p.position.z);ages.setX(i,k);sizes.setX(i,p.size*(1+.8*k));
  }
  if(level>.025){
   this.emission+=dt*(8+level*18+(boost?10:0));this.rig.getWorldQuaternion(this.rotation);this.back.set(0,0,1).applyQuaternion(this.rotation).normalize();
   while(this.emission>=1){this.emission-=1;const side=this.offsets[this.cursor%2];this.emitter.set(side*.98,-.34,-1.55);this.rig.localToWorld(this.emitter);const p=this.particles[this.cursor%this.capacity];p.age=0;p.life=.5+Math.random()*.5;p.size=.12+(boost?.12:.06)+Math.random()*.08;p.position.copy(this.emitter).addScaledVector(this.back,.35);p.velocity.copy(this.back).multiplyScalar(3.2+(boost?1.8:0));p.velocity.x+=(Math.random()-.5)*.6;p.velocity.y+=(Math.random()-.5)*.5;this.cursor++;
   }
  }
  pos.needsUpdate=true;ages.needsUpdate=true;sizes.needsUpdate=true;
 }
 dispose(){this.scene.remove(this.points);this.points.geometry.dispose();this.points.material.dispose();for(const j of this.jets){this.rig.remove(j);j.traverse(o=>o.geometry?.dispose())}for(const g of this.glows)this.rig.remove(g);for(const m of this.mats)m.dispose();this.glowMat.map.dispose();this.glowMat.dispose()}
}
