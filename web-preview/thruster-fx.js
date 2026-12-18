import * as T from 'three';

const vertexShader=`
attribute float aAge;
attribute float aSize;
varying float vAge;
void main(){
 vAge=aAge;
 vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
 gl_PointSize=clamp(aSize*110.0/max(1.0,-mvPosition.z),1.0,28.0);
 gl_Position=projectionMatrix*mvPosition;
}`;
const fragmentShader=`
 varying float vAge;
 void main(){
  float r=length(gl_PointCoord-vec2(.5));
  float glow=1.0-smoothstep(.08,.5,r);
  float life=1.0-smoothstep(.32,1.0,vAge);
  vec3 color=mix(vec3(.22,.72,1.0),vec3(.50,.65,.73),vAge);
  gl_FragColor=vec4(color,glow*life*(.12+.16*(1.0-vAge)));
 }`;

export class ThrusterVFX{
 constructor(scene,rig){
  this.scene=scene;this.rig=rig;this.capacity=48;this.cursor=0;this.emission=0;
  this.particles=Array.from({length:this.capacity},()=>({age:1,life:1,size:.1,position:new T.Vector3(),velocity:new T.Vector3()}));
  const geometry=new T.BufferGeometry(),positions=new Float32Array(this.capacity*3),ages=new Float32Array(this.capacity).fill(1),sizes=new Float32Array(this.capacity);
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('aAge',new T.BufferAttribute(ages,1));geometry.setAttribute('aSize',new T.BufferAttribute(sizes,1));
  this.points=new T.Points(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,toneMapped:false}));this.points.frustumCulled=false;this.points.renderOrder=3;scene.add(this.points);
  this.back=new T.Vector3();this.emitter=new T.Vector3();this.rotation=new T.Quaternion();this.offsets=[-1,1];
 }
 update(dt,level,boost=false){
  dt=Math.min(.05,Math.max(0,dt));const pos=this.points.geometry.attributes.position,ages=this.points.geometry.attributes.aAge,sizes=this.points.geometry.attributes.aSize;
  for(let i=0;i<this.capacity;i++){
   const p=this.particles[i];if(p.age<p.life){p.age=Math.min(p.life,p.age+dt);p.position.addScaledVector(p.velocity,dt);p.velocity.multiplyScalar(Math.exp(-dt*.35));}
   const k=p.age>=p.life?1:p.age/p.life;pos.setXYZ(i,p.age>=p.life?0:p.position.x,p.age>=p.life?0:p.position.y,p.age>=p.life?0:p.position.z);ages.setX(i,k);sizes.setX(i,p.size*(1+.8*k));
  }
  if(level>.025){
   this.emission+=dt*(12+level*28+(boost?12:0));this.rig.getWorldQuaternion(this.rotation);this.back.set(0,0,1).applyQuaternion(this.rotation).normalize();
   while(this.emission>=1){this.emission-=1;const side=this.offsets[this.cursor%2];this.emitter.set(side*1.25,-.42,-2.05);this.rig.localToWorld(this.emitter);const p=this.particles[this.cursor%this.capacity];p.age=0;p.life=.42+Math.random()*.35;p.size=.10+(boost?.13:.07)+Math.random()*.07;p.position.copy(this.emitter).addScaledVector(this.back,-.08);p.velocity.copy(this.back).multiplyScalar(1.8+(boost?1.2:0));p.velocity.x+=(Math.random()-.5)*.85;p.velocity.y+=(Math.random()-.5)*.65;this.cursor++;
   }
  }
  pos.needsUpdate=true;ages.needsUpdate=true;sizes.needsUpdate=true;
 }
 dispose(){this.scene.remove(this.points);this.points.geometry.dispose();this.points.material.dispose()}
}