import {raceScore} from './score.js?v=16';
import {missionFrame,solarPositions,BODY_IDS,BODY_SIZES,DELIVERY_BODY_SCALE} from './solar-world-model.js';
import {safePoint,safePath,safeStep,clearSegment,clearPoint,routePoint} from './route-planner.js?v=12';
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
 reset(){Object.assign(this,{phase:'idle',id:null,course:null,time:0,penalty:0,countdown:3,delivered:0,index:0,gatesPassed:0,items:[],hazards:[],pods:[],serial:0,boost:0,shield:0,cooldown:0,cargo:false,releaseTime:0,result:null,last:[0,0,0],dropFrom:null,hits:0,frame:null,orbitalTime:0,epoch:0,warp:null,split:[],slow:0,crashAge:0,crashAt:null,orbitRate:1})}
 start(id,epoch=0){if(!COURSES[id])return false;this.reset();this.id=id;this.course={...COURSES[id],radius:BODY_SIZES[BODY_IDS.indexOf(id)]*DELIVERY_BODY_SCALE};this.epoch=epoch;this.orbitalTime=epoch;this.frame=missionFrame(id,this.course.planet,epoch);this.phase='countdown';return true}
 get worldPositions(){if(this.worldCache?.time===this.orbitalTime&&this.worldCache.frame===this.frame)return this.worldCache.positions;const p=solarPositions(this.orbitalTime),positions=Object.fromEntries(BODY_IDS.map(id=>[id,this.frame.transform(p[id])]));this.worldCache={time:this.orbitalTime,frame:this.frame,positions};return positions}
 get bodies(){const p=this.worldPositions;return {earth:p.earth,destination:p[this.id]}}
 get spheres(){if(this.sphereCache?.positions===this.worldPositions)return this.sphereCache.spheres;const p=this.worldPositions,spheres=BODY_IDS.map((id,i)=>({id,center:p[id],radius:BODY_SIZES[i]*DELIVERY_BODY_SCALE*(id==='sun'?1.20:id==='saturn'?2.25:1.035)+1.25}));this.sphereCache={positions:p,spheres};return spheres}
 get gateSpheres(){return this.spheres.map(s=>({...s,radius:s.radius+this.course.gateRadius+1}))}
 safeMotion(a,b){return safeStep(a,b,this.spheres)}
 isClear(p){return clearPoint(p,this.spheres)}
 canTravel(a,b){return clearSegment(a,b,this.spheres)}
 comfortMotion(a,b){if(this.isClear(a))return this.safeMotion(a,b);const inside=this.spheres.filter(s=>dist(a,s.center)<s.radius);return inside.every(s=>dist(b,s.center)>dist(a,s.center))&&this.spheres.filter(s=>!inside.includes(s)).every(s=>segmentDistance(a,b,s.center)>=s.radius)?b:a}
 bodyContact(p){return BODY_IDS.some((id,i)=>dist(p,this.worldPositions[id])<BODY_SIZES[i]*DELIVERY_BODY_SCALE+.25)}
 crash(pos){this.hits++;this.crashAge=0;this.crashAt=[...pos];this.phase='crashing';this.result='crash';this.cargo=false;this.warp=null;this.boost=0;return ['crash']}
 get goal(){if(this.phase==='pickup'||this.phase==='return')return this.pickupPod?.pos||this.launchOrigin();if(this.phase==='route'||this.phase==='drop')return this.gatePos(Math.min(this.index,this.course.points.length-1));return null}
 get guidance(){const goal=this.goal;if(!goal)return [];const start=safePoint(this.last,this.spheres),end=safePoint(goal,this.spheres);const key=[this.orbitalTime,this.phase,this.index,...start,...end].join('|');if(this.guidanceCache?.key===key)return this.guidanceCache.path;const path=safePath(start,end,this.spheres);this.guidanceCache={key,path};return path}
 routePath(){let path=this.guidance.slice();if(!path.length||this.phase!=='route')return path;for(let i=this.index+1;i<this.course.points.length;i++){const segment=safePath(path.at(-1),this.gatePos(i),this.spheres);if(!segment.length)break;path.push(...segment.slice(1))}return path}
 get planetPos(){return this.bodies.destination}
 get earthPos(){return this.bodies.earth}
 get elapsed(){return this.time+this.penalty}
 get score(){return raceScore({delivered:this.delivered,gates:this.gatesPassed,elapsed:this.elapsed,level:this.course?.level,result:this.result})}
 get multiplier(){return (this.boost>0?1.5:1)*(this.slow>0?.55:1)}
 get target(){const path=this.guidance;return path[1]||path[0]||null}
 get pickupPod(){let best=null,near=Infinity;for(const p of this.pods){if(!clearPoint(p.pos,this.spheres))continue;const d=dist(p.pos,this.last);if(d<near){near=d;best=p}}return best}
 get capsulePos(){return this.pickupPod?.pos||this.launchOrigin()}
 get ready(){return this.phase==='drop'&&dist(this.last,this.goal)<=this.course.gateRadius+3}
 predictedTarget(dt){if(!this.target)return null;const old=this.orbitalTime;try{this.orbitalTime+=dt*this.orbitRate;return this.target}finally{this.orbitalTime=old}}
 get dropTarget(){const p=this.planetPos,dir=unit(sub(this.gatePos(this.course.points.length-1),p));return add(p,mul(dir,this.course.station?this.course.radius*2.8:this.course.radius+.18))}
 get droppingPos(){return mix(this.dropFrom||this.last,this.dropTarget,clamp(this.releaseTime/2,0,1)**2)}
 launchOrigin(){const e=this.earthPos,dir=unit(sub(this.planetPos,e));return safePoint(add(e,mul(dir,13.5)),this.spheres)}
 spawn(){if(this.pods.length||this.serial>=2||this.serial!==this.delivered||!['pickup','return'].includes(this.phase))return false;const origin=this.launchOrigin(),dir=unit(sub(this.planetPos,this.earthPos));this.pods.push({id:this.serial++,pos:origin,vel:mul(dir,5),age:0});return true}
 gatePos(i){const e=this.earthPos,p=this.planetPos,n=this.course.points.length,dir=unit(sub(p,e)),side=unit([dir[2],0,-dir[0]]),end=add(p,mul(dir,-(this.course.station?this.course.radius*3.3:this.course.radius+9)));const u=(i+1)/n;const start=add(e,mul(dir,22));const b=mix(start,end,u),shape=this.course.points[i];return safePoint(add(add(b,mul(side,shape[0])),[0,shape[1],0]),this.gateSpheres)}
 itemPos(item){const a=this.gatePos(item.segment),b=this.gatePos(item.segment+1),p=routePoint(safePath(a,b,this.spheres),.45)||a;return safePoint(p.map((v,i)=>v+(i===1?item.offset:0)),this.spheres)}
 hazardPos(h){const a=this.gatePos(h.segment),b=this.gatePos(h.segment+1),p=routePoint(safePath(a,b,this.spheres),.68)||a;return safePoint(p.map((v,i)=>v+(i===0?Math.sin(this.time*(this.course.level===3?1.5:.55)+h.id)*5:i===1?Math.cos(this.time+h.id)*2:0)),this.spheres.map(s=>({...s,radius:s.radius+h.radius})))}
 buildLeg(){this.index=0;const count=this.course.points.length-1;this.items=Array.from({length:count},(_,i)=>({id:i,segment:i,type:['boost','warp','random'][(i+this.delivered)%3],offset:i%2?1.4:-1.4,taken:false}));this.hazards=Array.from({length:this.course.level===1?0:count*(this.course.level===3?2:1)},(_,i)=>({id:i,segment:i%count,radius:1.2+this.course.level*.2}))}
 release(){if(!this.ready||!this.cargo)return false;this.dropFrom=[...this.last];this.phase='releasing';this.releaseTime=0;this.cargo=false;return true}
 power(type,events){if(type==='random'){type=['boost','warp'][Math.floor(clamp(this.random(),0,.9999)*2)];events.push('random:'+type)}if(type==='boost')this.boost=8;if(type==='warp'&&this.phase==='route'){const target=this.target;if(target){const delta=sub(target,this.last),l=Math.hypot(...delta);if(l>this.course.gateRadius+2){const candidate=add(this.last,mul(unit(delta),Math.min(l-this.course.gateRadius-1,35)));if(clearSegment(this.last,candidate,this.spheres))this.warp=candidate}}}events.push(type)}
 update(dt,pos,wallDt=dt){const ev=[];if(!this.course||this.phase==='idle')return ev;dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const prevTarget=this.phase==='route'?this.goal:null;const oldHazards=['route','drop'].includes(this.phase)?this.hazards.map(h=>this.hazardPos(h)):[];const oldPods=new Map(this.pods.map(p=>[p.id,[...p.pos]]));this.orbitalTime+=dt*this.orbitRate;const prev=this.last;this.last=[...pos];if(this.phase==='result')return ev;if(this.phase==='crashing'){this.crashAge+=dt;if(this.crashAge>=1.15){this.phase='result';ev.push('gameOver')}return ev}
 if(this.phase==='countdown'){const old=Math.ceil(this.countdown);this.countdown=Math.max(0,this.countdown-dt);if(Math.ceil(this.countdown)!==old)ev.push('countdown');if(this.countdown===0){this.phase='pickup';if(this.spawn())ev.push('launch')}return ev}
 this.time+=clamp(wallDt,0,1);if(this.orbitRate<1&&['pickup','return','route','drop'].includes(this.phase)&&this.bodyContact(pos))return this.crash(pos);this.boost=Math.max(0,this.boost-dt);this.cooldown=Math.max(0,this.cooldown-dt);this.slow=Math.max(0,this.slow-dt);
 for(const p of this.pods){p.age+=dt;const next=add(p.pos,mul(p.vel,dt));const safe=this.safeMotion(p.pos,next);if(dist(safe,next)>.001){const normal=unit(sub(safe,p.pos));p.vel=mul(normal.some(v=>v)?normal:unit(sub(safe,this.earthPos)),5)}p.pos=safe;}
 if(this.phase==='releasing'){this.releaseTime+=dt;if(this.releaseTime>=2){this.delivered++;this.split.push(this.elapsed);ev.push('delivered');if(this.delivered===2){this.phase='result';this.result='complete';ev.push('complete')}else{this.phase='return';this.index=0;this.items=[];this.hazards=[];ev.push('return');if(this.spawn())ev.push('launch')}}return ev}
 if(this.phase==='pickup'||this.phase==='return'){const hit=this.pods.find(p=>clearPoint(p.pos,this.spheres)&&segmentDistance(sub(prev,oldPods.get(p.id)||p.pos),sub(pos,p.pos),[0,0,0])<= (this.course.level===1?5:3.6));if(hit){this.pods=this.pods.filter(p=>p!==hit);this.cargo=true;this.phase='route';this.buildLeg();ev.push('pickup')}return ev}
 if(['route','drop'].includes(this.phase)){for(let i=0;i<this.hazards.length;i++){const h=this.hazards[i],now=this.hazardPos(h);if(segmentDistance(sub(prev,oldHazards[i]||now),sub(pos,now),[0,0,0])<=h.radius+.65){this.hits++;this.crashAge=0;this.crashAt=[...pos];this.phase='crashing';this.result='crash';this.cargo=false;this.warp=null;this.boost=0;ev.push('crash');return ev}}}
 if(this.phase==='route'&&segmentDistance(sub(prev,prevTarget||this.goal),sub(pos,this.goal),[0,0,0])<=this.course.gateRadius){this.index++;this.gatesPassed++;ev.push('gate');if(this.index===this.course.points.length){this.phase='drop';ev.push('dropReady');if(this.course.auto&&this.release()){ev.push('release');return ev}}}
 if(this.phase==='drop'&&this.course.auto&&this.release()){ev.push('release');return ev}
 if(this.phase==='route')for(const item of this.items){if(!item.taken&&segmentDistance(prev,pos,this.itemPos(item))<3){item.taken=true;this.power(item.type,ev)}}
 
 return ev}
}
