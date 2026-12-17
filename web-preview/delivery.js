import {missionFrame,solarPositions,BODY_IDS,BODY_SIZES,DELIVERY_BODY_SCALE} from './solar-world-model.js';
export const COURSES={
 moon:{name:'ดวงจันทร์',label:'EASY',level:1,points:[[0,0,-42],[1,0,-78],[0,0,-110]],planet:[0,-5,-122],gateRadius:7,auto:true,assist:true,speed:24,maxSpeed:130},
 mars:{name:'ดาวอังคาร',label:'NORMAL',level:2,points:[[2,0,-42],[8,3,-85],[-7,1,-130],[4,-2,-175],[0,0,-220]],planet:[0,-5,-250],gateRadius:5,auto:false,assist:false,speed:28,maxSpeed:100},
 saturn:{name:'ดาวเสาร์',label:'HARD',level:3,points:[[0,2,-42],[-11,4,-90],[11,-3,-140],[-9,-4,-190],[8,4,-240],[-4,0,-290],[0,0,-340]],planet:[0,-15,-405],gateRadius:4,auto:false,assist:false,station:true,speed:32,maxSpeed:115}
};
export const PICKUP=[0,0,-17],LAUNCH=[-10,-5,-12];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),unit=a=>mul(a,1/(Math.hypot(...a)||1));
export function segmentDistance(a,b,p){const d=sub(b,a),l=d.reduce((s,v)=>s+v*v,0);return dist(mix(a,b,l?clamp(d.reduce((s,v,i)=>s+v*(p[i]-a[i]),0)/l,0,1):0),p)}
export class Delivery{
 constructor(random=Math.random){this.random=random;this.reset()}
 reset(){Object.assign(this,{phase:'idle',id:null,course:null,time:0,penalty:0,countdown:3,delivered:0,index:0,items:[],hazards:[],pods:[],serial:0,nextLaunch:0,boost:0,shield:0,cooldown:0,cargo:false,releaseTime:0,result:null,last:[0,0,0],dropFrom:null,hits:0,frame:null,orbitalTime:0,epoch:0,warp:null,split:[],slow:0})}
 start(id,epoch=0){if(!COURSES[id])return false;this.reset();this.id=id;this.course={...COURSES[id],radius:BODY_SIZES[BODY_IDS.indexOf(id)]*DELIVERY_BODY_SCALE};this.epoch=epoch;this.orbitalTime=epoch;this.frame=missionFrame(id,this.course.planet,epoch);this.phase='countdown';return true}
 get bodies(){const p=solarPositions(this.orbitalTime);return {earth:this.frame.transform(p.earth),destination:this.frame.transform(p[this.id])}}
 get planetPos(){return this.bodies.destination}
 get earthPos(){return this.bodies.earth}
 get elapsed(){return this.time+this.penalty}
 get multiplier(){return (this.boost>0?1.5:1)*(this.slow>0?.55:1)}
 get target(){if(this.phase==='pickup'||this.phase==='return')return this.pickupPod?.pos||this.launchOrigin();if(this.phase==='route'||this.phase==='drop')return this.gatePos(Math.min(this.index,this.course.points.length-1));return null}
 get pickupPod(){let best=null,near=Infinity;for(const p of this.pods){if(dist(p.pos,this.earthPos)>45)continue;const d=dist(p.pos,this.last);if(d<near){near=d;best=p}}return best}
 get capsulePos(){return this.pickupPod?.pos||this.launchOrigin()}
 get ready(){return this.phase==='drop'&&dist(this.last,this.target)<=this.course.gateRadius+3}
 predictedTarget(dt){if(!this.target)return null;const old=this.orbitalTime;try{this.orbitalTime+=dt;return this.target}finally{this.orbitalTime=old}}
 get dropTarget(){const p=this.planetPos,e=this.earthPos,dir=unit(sub(e,p));return add(p,mul(dir,this.course.station?this.course.radius*2.8:this.course.radius+.18))}
 get droppingPos(){return mix(this.dropFrom||this.last,this.dropTarget,clamp(this.releaseTime/2,0,1)**2)}
 launchOrigin(){const e=this.earthPos,dir=unit(sub(this.planetPos,e));return add(e,mul(dir,10.8))}
 spawn(){const origin=this.launchOrigin(),dir=unit(sub(this.planetPos,this.earthPos));const side=unit([dir[2],0,-dir[0]]);const vel=add(mul(dir,5),mul(side,Math.sin(this.serial*2.4)*.8));this.pods.push({id:this.serial++,pos:origin,vel,age:0})}
 gatePos(i){const e=this.earthPos,p=this.planetPos,n=this.course.points.length,dir=unit(sub(p,e)),side=unit([dir[2],0,-dir[0]]),end=add(p,mul(dir,-(this.course.station?this.course.radius*3.3:this.course.radius+9)));const u=(i+1)/n;const start=add(e,mul(dir,22));const b=mix(start,end,u),shape=this.course.points[i];return add(add(b,mul(side,shape[0])),[0,shape[1],0])}
 itemPos(item){return mix(this.gatePos(item.segment),this.gatePos(item.segment+1),.45).map((v,i)=>v+(i===1?item.offset:0))}
 hazardPos(h){return mix(this.gatePos(h.segment),this.gatePos(h.segment+1),.68).map((v,i)=>v+(i===0?Math.sin(this.time*(this.course.level===3?1.5:.55)+h.id)*5:i===1?Math.cos(this.time+h.id)*2:0))}
 buildLeg(){this.index=0;const count=this.course.points.length-1;this.items=Array.from({length:count},(_,i)=>({id:i,segment:i,type:['boost','warp','random'][(i+this.delivered)%3],offset:i%2?1.4:-1.4,taken:false}));this.hazards=Array.from({length:this.course.level===1?0:count*(this.course.level===3?2:1)},(_,i)=>({id:i,segment:i%count,radius:1.2+this.course.level*.2}))}
 release(){if(!this.ready||!this.cargo)return false;this.dropFrom=[...this.last];this.phase='releasing';this.releaseTime=0;this.cargo=false;return true}
 power(type,events){if(type==='random'){type=['boost','warp','shield'][Math.floor(clamp(this.random(),0,.9999)*3)];events.push('random:'+type)}if(type==='boost')this.boost=8;if(type==='shield')this.shield=1;if(type==='warp'&&this.phase==='route'){const delta=sub(this.target,this.last),l=Math.hypot(...delta);if(l>this.course.gateRadius+2)this.warp=add(this.last,mul(unit(delta),Math.min(l-this.course.gateRadius-1,35)))}events.push(type)}
 update(dt,pos,wallDt=dt){const ev=[];if(!this.course||this.phase==='idle')return ev;dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const prevTarget=this.target;this.orbitalTime+=dt;const prev=this.last;this.last=[...pos];if(this.phase==='result')return ev;
 if(this.phase==='countdown'){const old=Math.ceil(this.countdown);this.countdown=Math.max(0,this.countdown-dt);if(Math.ceil(this.countdown)!==old)ev.push('countdown');if(this.countdown===0){this.phase='pickup';this.spawn();this.nextLaunch=2.5;ev.push('launch')}return ev}
 this.time+=clamp(wallDt,0,1);this.boost=Math.max(0,this.boost-dt);this.cooldown=Math.max(0,this.cooldown-dt);this.slow=Math.max(0,this.slow-dt);
 this.nextLaunch-=dt;while(this.nextLaunch<=0){this.spawn();this.nextLaunch+=2.5}for(const p of this.pods){p.age+=dt;p.pos=add(p.pos,mul(p.vel,dt))}this.pods=this.pods.filter(p=>p.age<18);
 if(this.phase==='releasing'){this.releaseTime+=dt;if(this.releaseTime>=2){this.delivered++;this.split.push(this.elapsed);ev.push('delivered');if(this.delivered===2){this.phase='result';this.result='complete';ev.push('complete')}else{this.phase='return';this.index=0;this.items=[];this.hazards=[];ev.push('return')}}return ev}
 if(this.phase==='pickup'||this.phase==='return'){const hit=this.pods.find(p=>dist(p.pos,this.earthPos)<=45&&segmentDistance(prev,pos,p.pos)<= (this.course.level===1?5:3.6));if(hit){this.pods=this.pods.filter(p=>p!==hit);this.cargo=true;this.phase='route';this.buildLeg();ev.push('pickup')}return ev}
 if(this.phase==='route'&&segmentDistance(sub(prev,prevTarget||this.target),sub(pos,this.target),[0,0,0])<=this.course.gateRadius){this.index++;ev.push('gate');if(this.index===this.course.points.length){this.phase='drop';ev.push('dropReady');if(this.course.auto&&this.release()){ev.push('release');return ev}}}
 if(this.phase==='drop'&&this.course.auto&&this.release()){ev.push('release');return ev}
 if(this.phase==='route')for(const item of this.items){if(!item.taken&&segmentDistance(prev,pos,this.itemPos(item))<3){item.taken=true;this.power(item.type,ev)}}
 if(this.cooldown===0&&this.phase==='route')for(const h of this.hazards){if(segmentDistance(prev,pos,this.hazardPos(h))<h.radius+.65){this.cooldown=2;this.hits++;if(this.shield){this.shield=0;ev.push('shieldHit')}else{this.penalty+=2;this.slow=2;ev.push('hit')}break}}
 return ev}
}
