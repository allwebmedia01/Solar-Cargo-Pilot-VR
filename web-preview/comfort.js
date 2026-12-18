// Comfort profile: no head-driven steering, target-following displacement or inertial drift.
export const COMFORT_ORBIT_RATE=.04;
// Desktop/mobile deliveries: planets drift slowly enough to be caught by a ship at cruise speed.
export const DESKTOP_ORBIT_RATE=.12;
export const COMFORT_CRUISE=16;
export const COMFORT_BOOST=30;
export const COMFORT_LIMIT=36;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export class ComfortFlight{
 constructor(){this.reset()}
 reset(){this.speed=0;this.yawLatch=false;this.pitchLatch=false;this.yr=0;this.pr=0}
 step(dt,input,boost=1){dt=clamp(dt,0,.05);const dead=v=>Math.abs(v||0)>.22?v:0;
 const x=dead(input.x),y=dead(input.y),z=dead(input.z),amount=Math.hypot(x,y,z);
 const target=amount?Math.min(COMFORT_LIMIT,(input.accelerate?COMFORT_BOOST:COMFORT_CRUISE)*Math.min(1.5,boost)):0;
 if(!amount)this.speed=0;else this.speed+=clamp(target-this.speed,-18*dt,12*dt);
 let yaw=0,pitch=0,snap=false;
 if(Math.abs(input.turnX||0)<.3)this.yawLatch=false;
 if(Math.abs(input.turnY||0)<.3)this.pitchLatch=false;
 if(input.smoothTurn){const shape=v=>{const a=Math.abs(v||0);return a<.12?0:Math.sign(v)*Math.pow((a-.12)/.88,1.5)},g=input.turnGain||1,k=1-Math.exp(-dt/.08);this.yr+=(shape(input.turnX)*1.9*g-this.yr)*k;this.pr+=(shape(input.turnY)*1.4*g-this.pr)*k;yaw=this.yr*dt;pitch=this.pr*dt}
 else{this.yr=0;this.pr=0;if(Math.abs(input.turnX||0)>.65&&!this.yawLatch){yaw=Math.sign(input.turnX)*Math.PI/6;this.yawLatch=true;snap=true}if(Math.abs(input.turnY||0)>.65&&!this.pitchLatch){pitch=Math.sign(input.turnY)*Math.PI/12;this.pitchLatch=true;snap=true}}
 return {x,y,z,speed:this.speed,yaw,pitch,snap};
 }
}
