import {missionFrame,motionDelta,BODY_IDS,BODY_SIZES,DELIVERY_BODY_SCALE} from './solar-world-model.js';
// Fictional compressed flight courses using the original observatory's orbit motion.
export const COURSES={
 moon:{name:'ดวงจันทร์',label:'EASY',level:1,points:[[0,0,-42],[1,0,-78],[0,0,-110]],planet:[0,-5,-122],radius:16,speed:2.4,seconds:120,gateRadius:5,auto:true,assist:true},
 mars:{name:'ดาวอังคาร',label:'NORMAL',level:2,points:[[2,0,-42],[8,3,-85],[-7,1,-130],[4,-2,-175],[0,0,-220]],planet:[0,-5,-250],radius:19,speed:2.5,seconds:180,gateRadius:3.8,auto:false,assist:false},
 saturn:{name:'ดาวเสาร์',label:'HARD',level:3,points:[[0,2,-42],[-11,4,-90],[11,-3,-140],[-9,-4,-190],[8,4,-240],[-4,0,-290],[0,0,-340]],planet:[0,-15,-405],radius:23,speed:2.8,seconds:240,gateRadius:3.1,auto:false,assist:false,station:true}
};
export const PICKUP=[0,0,-17];
export const LAUNCH=[-10,-5,-12];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function segmentDistance(a,b,p){const d=b.map((v,i)=>v-a[i]),l=d.reduce((s,v)=>s+v*v,0);const t=l?clamp(d.reduce((s,v,i)=>s+v*(p[i]-a[i]),0)/l,0,1):0;return dist(mix(a,b,t),p)}
export class Delivery{
 constructor(){this.reset()}
 reset(){this.phase='idle';this.id=null;this.course=null;this.time=0;this.score=0;this.hull=3;this.index=0;this.items=[];this.hazards=[];this.shield=0;this.boost=0;this.cooldown=0;this.cargo=false;this.releaseTime=0;this.result=null;this.last=[0,0,0];this.dropFrom=null;this.hits=0;this.frame=null;this.shift=[0,0,0];this.orbitalTime=0}
 start(id){if(!COURSES[id])return false;this.reset();this.id=id;this.course={...COURSES[id],radius:BODY_SIZES[BODY_IDS.indexOf(id)]*DELIVERY_BODY_SCALE};this.frame=missionFrame(id,this.course.planet);this.phase='pickup';const p=this.course.points;
  this.items=p.slice(0,-1).map((a,i)=>({id:i,type:this.course.level===1?'star':this.course.level===2?['star','shield'][i%2]:['star','shield','boost'][i%3],pos:mix(a,p[i+1],.46).map((v,k)=>k===0?v+(this.course.level===1?0:i%2?-3:3):v),taken:false}));
  this.hazards=p.slice(0,-1).flatMap((a,i)=>Array.from({length:this.course.level===1?0:this.course.level===3?3:1},(_,j)=>({id:i*3+j,base:mix(a,p[i+1],.68).map((v,k)=>k===0?v+(j===0?0:j===1?5:-5):k===1?v+(j===1?2:-1):v),radius:1.1+this.course.level*.18,offset:i*1.7+j*2.1})));
  return true
 }
 get target(){if(this.phase==='pickup')return this.capsulePos;if(this.phase==='route'||this.phase==='drop')return this.gatePos(Math.min(this.index,this.course.points.length-1));return null}
 offset(p,weight=1){return p.map((v,i)=>v+this.shift[i]*weight)}
 gatePos(i){return this.offset(this.course.points[i],(i+1)/this.course.points.length)}
 get planetPos(){return this.offset(this.course.planet)}
 itemPos(item){return this.offset(item.pos,(item.id+1.46)/this.course.points.length)}
 get capsulePos(){return mix(LAUNCH,PICKUP,clamp(this.time/2.5,0,1))}
 get remaining(){return Math.max(0,Math.ceil((this.course?.seconds||0)-this.time))}
 get ready(){return this.phase==='drop'&&dist(this.last,this.target)<=6}
 get stars(){return this.result==='complete'?(this.hits===0?3:this.hull>=2?2:1):0}
 get multiplier(){return this.boost>0?1.45:1}
 hazardPos(h){return this.offset([h.base[0]+Math.sin(this.time*(this.course.level===3?1.5:.45)+h.offset)*2.2,h.base[1]+Math.cos(this.time*(this.course.level===3?1.2:.38)+h.offset)*1.1,h.base[2]],(Math.floor(h.id/3)+1.68)/this.course.points.length)}
 get dropTarget(){if(this.course.station){const gate=this.gatePos(this.course.points.length-1);return [gate[0],gate[1],gate[2]-6]}const c=this.planetPos,p=this.dropFrom||this.course.points.at(-1),d=p.map((v,i)=>v-c[i]),l=Math.hypot(...d)||1;return c.map((v,i)=>v+d[i]/l*(this.course.radius+.18))}
 get droppingPos(){const t=clamp(this.releaseTime/2.6,0,1);return mix(this.dropFrom||this.last,this.dropTarget,t*t)}
 release(){if(!this.ready||!this.cargo)return false;this.dropFrom=[...this.last];this.phase='releasing';this.releaseTime=0;this.cargo=false;return true}
 update(dt,pos){const events=[];if(!this.course||['idle','result'].includes(this.phase))return events;dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const prev=this.last;this.last=[...pos];
 this.orbitalTime+=dt;this.shift=motionDelta(this.id,this.orbitalTime,this.frame);
 if(this.phase==='releasing'){this.releaseTime+=dt;if(this.releaseTime>=2.6){this.phase='result';this.result='complete';this.score+=500+this.hull*50+this.remaining;events.push('complete')}return events}
 this.time+=dt;this.cooldown=Math.max(0,this.cooldown-dt);this.boost=Math.max(0,this.boost-dt);
 if(this.time>=this.course.seconds){this.phase='result';this.result='timeout';return ['timeout']}
 if(this.phase==='pickup'){if(this.time>=2.5&&segmentDistance(prev,pos,this.capsulePos)<=2.8){this.cargo=true;this.phase='route';this.score+=100;events.push('pickup')}return events}
 if(this.phase==='route'){const target=this.target;if(segmentDistance(prev,pos,target)<=this.course.gateRadius){this.index++;this.score+=100;events.push('gate');if(this.index===this.course.points.length){this.phase='drop';events.push('dropReady');if(this.course.auto&&this.release()){events.push('release');return events}}}}
 for(const item of this.items){if(!item.taken&&segmentDistance(prev,pos,this.itemPos(item))<2.2){item.taken=true;this.score+=50;if(item.type==='shield')this.shield=1;if(item.type==='boost')this.boost=8;events.push(item.type)}}
 if(this.cooldown===0){for(const h of this.hazards){if(segmentDistance(prev,pos,this.hazardPos(h))<h.radius+.65){this.cooldown=2;this.hits++;if(this.shield){this.shield=0;events.push('shieldHit')}else{this.hull--;events.push('hit');if(this.hull<=0){this.phase='result';this.result='crash';events.push('crash')}}break}}}
 return events
 }
}
