import test from 'node:test';import assert from 'node:assert/strict';import {Delivery,COURSES} from '../web-preview/delivery.js';import {DESKTOP_ORBIT_RATE} from '../web-preview/comfort.js';
// Perfect-pursuit bot at a constant speed; rocks removed so only energy and chase difficulty matter.
function fly(id,speed,epoch=0){const d=new Delivery(()=>0);d.start(id,epoch);d.orbitRate=DESKTOP_ORBIT_RATE;let pos=[0,0,0];const dt=.02;
 for(let i=0;i<60000&&d.phase!=='result';i++){
  if(d.phase==='pickup'){const p=d.pickupPod?.pos;if(p)pos=[...p]}
  else if(['route','drop','return'].includes(d.phase)){const g=d.target||d.goal,dx=g.map((x,k)=>x-pos[k]),l=Math.hypot(...dx),s=Math.min(l,speed*dt);if(l>1e-6)pos=pos.map((x,k)=>x+dx[k]/l*s);pos=d.safeMotion(d.last,pos)}
  d.hazards=[];if(d.phase==='drop'&&d.ready&&!d.course.auto)d.release();d.update(dt,pos)}
 return d}
for(const id of Object.keys(COURSES))for(const epoch of [0,40,80])test(`cruise-speed pursuit completes with energy to spare: ${id} @${epoch}`,()=>{const d=fly(id,Math.min(45,COURSES[id].maxSpeed),epoch);assert.equal(d.result,'complete');assert(d.energyRatio>.4,'left '+d.energyRatio)});
for(const id of Object.keys(COURSES).filter(k=>COURSES[k].level>1))test(`holding full boost does not finish comfortably on ${id}`,()=>{const d=fly(id,COURSES[id].maxSpeed);assert(d.result!=='complete'||d.energyRatio<.45,'left '+d.energyRatio)});
test('slower desktop orbit keeps planets catchable by a cruising ship',()=>{for(const id of Object.keys(COURSES)){const a=new Delivery();a.start(id,0);a.orbitRate=DESKTOP_ORBIT_RATE;const b=new Delivery();b.start(id,0);b.orbitRate=DESKTOP_ORBIT_RATE;b.orbitalTime+=10*DESKTOP_ORBIT_RATE;const v=Math.hypot(...a.planetPos.map((x,i)=>x-b.planetPos[i]))/10;assert(v<COURSES[id].speed*.6,id+' target speed '+v)}});
