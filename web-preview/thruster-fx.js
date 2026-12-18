import * as T from 'three';
// Seen from inside the cockpit the main engines are behind us, so nothing is drawn for forward thrust.
// Only the retro / braking thrusters at the nose vent: short puffs of cold gas that expand and fade, drifting forward.

const vertexShader=`
attribute float aAge;
attribute float aSize;
varying float vAge;
void main(){
 vAge=aAge;
 vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
 gl_PointSize=clamp(aSize*220.0/max(1.0,-mvPosition.z),1.0,150.0);
 gl_Position=projectionMatrix*mvPosition;
}`;
const fragmentShader=`
 varying float vAge;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){
  vec2 q=gl_PointCoord-vec2(.5);float r=length(q)*2.0;
  float puff=smoothstep(1.0,.15,r);
  float cloud=n(q*5.0+vAge*2.0)*.55+n(q*11.0-vAge*3.0)*.45;     // wispy edges, like condensing vapour
  float a=puff*(.35+.75*cloud)*(1.0-smoothstep(.1,1.0,vAge))*(.55);
  vec3 color=mix(vec3(.92,.96,1.0),vec3(.62,.7,.8),vAge);
  gl_FragColor=vec4(color,a*(1.0-smoothstep(.85,1.0,r)));
 }`;

export class ThrusterVFX{
 constructor(scene,rig){
  this.scene=scene;this.rig=rig;this.capacity=72;this.cursor=0;this.emission=0;
  this.particles=Array.from({length:this.capacity},()=>({age:1,life:1,size:.1,position:new T.Vector3(),velocity:new T.Vector3()}));
  const geometry=new T.BufferGeometry(),positions=new Float32Array(this.capacity*3),ages=new Float32Array(this.capacity).fill(1),sizes=new Float32Array(this.capacity);
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('aAge',new T.BufferAttribute(ages,1));geometry.setAttribute('aSize',new T.BufferAttribute(sizes,1));
  this.points=new T.Points(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));this.points.frustumCulled=false;this.points.renderOrder=3;rig.add(this.points);
  this.fwd=new T.Vector3();this.side=new T.Vector3();this.emitter=new T.Vector3();this.rotation=new T.Quaternion();this.offsets=[-1,1];
 }
 // level / boost are the forward thrust (not drawn); reverse is 0..1 braking thrust
 update(dt,level,boost=false,reverse=0){
  dt=Math.min(.05,Math.max(0,dt));const pos=this.points.geometry.attributes.position,ages=this.points.geometry.attributes.aAge,sizes=this.points.geometry.attributes.aSize;
  for(let i=0;i<this.capacity;i++){
   const p=this.particles[i];if(p.age<p.life){p.age=Math.min(p.life,p.age+dt);p.position.addScaledVector(p.velocity,dt);p.velocity.multiplyScalar(Math.exp(-dt*1.6));}
   const k=p.age>=p.life?1:p.age/p.life;pos.setXYZ(i,p.age>=p.life?0:p.position.x,p.age>=p.life?0:p.position.y,p.age>=p.life?0:p.position.z);ages.setX(i,k);sizes.setX(i,p.size*(.5+1.9*Math.sqrt(k)));
  }
  if(reverse>.05){
   this.emission+=dt*(14+reverse*18);this.fwd.set(0,0,-1);this.side.set(1,0,0);
   while(this.emission>=1){this.emission-=1;const s=this.offsets[this.cursor%2];this.emitter.set(s*.98,-.34,-1.6);const p=this.particles[this.cursor%this.capacity];p.age=0;p.life=.7+Math.random()*.6;p.size=.26+Math.random()*.16;p.position.copy(this.emitter);p.velocity.copy(this.fwd).multiplyScalar(2.2+Math.random()*1.4+reverse*1.2).addScaledVector(this.side,s*(.35+Math.random()*.7));p.velocity.y+=(Math.random()-.5)*.5;this.cursor++}
  }
  pos.needsUpdate=true;ages.needsUpdate=true;sizes.needsUpdate=true;
 }
 dispose(){this.rig.remove(this.points);this.points.geometry.dispose();this.points.material.dispose()}
}
