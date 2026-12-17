// Comfortable simulated flight: move the destination, not the player's XR camera.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export class Flight {
 constructor(){this.reset()}
 reset(){this.active=false;this.assist=true;this.x=0;this.y=0;this.distance=1;this.speed=.55;this.aligned=false}
 start(leg=0){this.reset();this.active=true;this.x=leg%2===0?.62:-.62;this.y=leg%3===0?.33:-.28;return this}
 setAssist(value){this.assist=Boolean(value)}
 update(dt,input={}){
  if(!this.active)return false;
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const dx=clamp(input.x||0,-1,1),dy=clamp(input.y||0,-1,1);
  if(this.assist){const ease=1-Math.exp(-3*dt);this.x*=1-ease;this.y*=1-ease;this.speed=.62}
  else{this.x=clamp(this.x-dx*dt*.85,-1,1);this.y=clamp(this.y-dy*dt*.85,-.8,.8);this.speed=clamp(this.speed+(input.throttle||0)*dt*.55,0,1)}
  this.aligned=Math.hypot(this.x,this.y)<.18;
  this.distance=Math.max(.035,this.distance-dt*(.035+.22*this.speed)*(this.aligned?1:.38));
  if(this.distance<=.04&&this.aligned&&this.speed<=.8&&input.facing!==false){this.distance=0;this.active=false;return true}
  return false
 }
 get percent(){return Math.round((1-this.distance)*100)}
}
