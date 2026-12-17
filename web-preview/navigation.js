// Pilot displacement in scene units, not real astronomical distance.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export class Navigation {
 constructor(){this.reset()}
 reset(){this.x=0;this.y=0;this.z=0;this.speed=1.6;this.yaw=0;this.pitch=0;this.bounds={x:[-12,12],y:[-5,6],z:[-12,10]};this.maxSpeed=3.2}
 setOrientation(yaw,pitch){this.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));this.pitch=clamp(pitch,-Math.PI/2+.02,Math.PI/2-.02);return this}
 turn(dt,yawRate,pitchRate){dt=clamp(dt,0,.1);return this.setOrientation(this.yaw+yawRate*dt,this.pitch+pitchRate*dt)}
 get facingDock(){return Math.abs(this.yaw)<.15&&Math.abs(this.pitch)<.15}
 update(dt,{x=0,y=0,z=0,heading=this.yaw,pitch=this.pitch,multiplier=1}={}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const len=Math.max(1,Math.hypot(x,y,z)),s=this.speed*dt/len*Math.max(0,Math.min(1.5,multiplier)),cos=Math.cos(heading),sin=Math.sin(heading),cp=Math.cos(pitch),sp=Math.sin(pitch);
  // Ship-local forward and vertical axes transformed by yaw and pitch.
  const localY=y*cp+z*sp,localZ=y*sp-z*cp;
  this.x=clamp(this.x+(x*cos+localZ*sin)*s,...this.bounds.x);
  this.y=clamp(this.y+localY*s,...this.bounds.y);
  this.z=clamp(this.z+(-x*sin+localZ*cos)*s,...this.bounds.z);
  return this;
 }
 setSpeed(s){this.speed=clamp(s,.8,this.maxSpeed)}
 setCourse(length,speed){this.bounds={x:[-55,55],y:[-35,35],z:[-length,20]};this.maxSpeed=14;this.setSpeed(speed)}
}
// A station is fixed at (0, 0.12, -22). The player rig moves toward it.
export function approachPose(flight){return {x:-flight.x*3.2,y:-flight.y*2.1,z:-10+flight.distance*16}}
