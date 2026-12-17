import test from 'node:test';import assert from 'node:assert/strict';import {Delivery,COURSES,segmentDistance} from '../web-preview/delivery.js';
function tick(d,pos,n=1){let e=[];for(let i=0;i<n;i++)e.push(...d.update(.1,pos));return e}
function start(d,id){d.start(id);tick(d,[0,0,0],31);assert.equal(d.phase,'pickup')}
function collect(d){assert(d.pods.length);assert(tick(d,d.pickupPod.pos).includes('pickup'))}
for(const id of Object.keys(COURSES))test('two timed deliveries '+id,()=>{const d=new Delivery(()=>0);start(d,id);for(let j=0;j<2;j++){collect(d);d.items=[];d.hazards=[];for(let i=0;i<d.course.points.length;i++)assert(tick(d,d.gatePos(i)).includes('gate'));if(!d.course.auto)assert(d.release());tick(d,d.last,21);assert.equal(d.delivered,j+1);assert.equal(d.phase,j===0?'return':'result')}assert.equal(d.result,'complete');assert(d.split[1]>d.split[0])});
test('countdown excludes race time; pods drift and keep launching',()=>{const d=new Delivery();d.start('moon');tick(d,[0,0,0],20);assert.equal(d.time,0);assert.equal(d.pods.length,0);tick(d,[0,0,0],11);const p=[...d.pods[0].pos];tick(d,[1000,1000,1000],30);assert.notDeepEqual(d.pods[0].pos,p);assert(d.pods.length>=2)});
test('boost, warp and random work',()=>{const d=new Delivery(()=>.99);start(d,'mars');collect(d);d.last=[100,100,100];const e=[];d.power('boost',e);assert(d.multiplier>1);d.power('warp',e);assert(d.warp);d.power('random',e);assert.equal(d.shield,1);assert(e.includes('random:shield'))});
test('no release before pickup and ordered checkpoints',()=>{const d=new Delivery();start(d,'mars');assert(!d.release());collect(d);assert(!d.release());assert.equal(d.index,0)});
test('segment collision',()=>assert.equal(segmentDistance([0,0,0],[0,0,-10],[0,0,-5]),0));
