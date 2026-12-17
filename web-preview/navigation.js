// Pilot displacement in scene units, not real astronomical distance.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export class Navigation {
 constructor(){this.reset()}
 reset(){this.x=0;this.y=0;this.z=0;this.speed=1.6}
 update(dt,{x=0,y=0,z=0,heading=0}={}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const len=Math.max(1,Math.hypot(x,y,z)),s=this.speed*dt/len,cos=Math.cos(heading),sin=Math.sin(heading);
  this.x=clamp(this.x+(x*cos-z*sin)*s,-12,12);
  this.y=clamp(this.y+y*s,-5,6);
  this.z=clamp(this.z+(-x*sin-z*cos)*s,-12,10);
  return this;
 }
 setSpeed(s){this.speed=clamp(s,.8,3.2)}
}
// A station is fixed at (0, 0.12, -22). The player rig moves toward it.
export function approachPose(flight){return {x:-flight.x*3.2,y:-flight.y*2.1,z:-10+flight.distance*16}}
