import test from 'node:test';import assert from 'node:assert/strict';import {Navigation,approachPose} from '../web-preview/navigation.js';import {Flight} from '../web-preview/flight.js';
test('pilot really translates in all three axes and can reverse',()=>{const n=new Navigation();n.update(.1,{x:1,y:1,z:1});assert(n.x>0&&n.y>0&&n.z<0);n.update(.1,{x:-1,y:-1,z:-1});assert(Math.hypot(n.x,n.y,n.z)<1e-9)});
test('movement follows view heading and speed',()=>{const n=new Navigation();n.setSpeed(3.2);n.update(.1,{z:1,heading:Math.PI/2});assert(n.x<-.3);assert(Math.abs(n.z)<1e-9)});
test('bounded motion and reset',()=>{const n=new Navigation();for(let i=0;i<1000;i++)n.update(.1,{x:1,y:1,z:1});assert.equal(n.x,12);assert.equal(n.y,6);assert.equal(n.z,-12);n.reset();assert.deepEqual([n.x,n.y,n.z],[0,0,0])});
test('docking translates the rig while destination stays fixed',()=>{const flight=new Flight().start(0);const initial=approachPose(flight);assert.equal(initial.z,6);let done=false;for(let i=0;i<1000&&!done;i++)done=flight.update(.016);assert(done);const end=approachPose(flight);assert.equal(end.z,-10);assert(Math.abs(end.x)<.2);assert(Math.abs(end.y)<.2)});

test('forward follows yaw and pitch of the ship',()=>{const n=new Navigation();n.setOrientation(Math.PI/2,Math.PI/4);n.update(.1,{z:1});assert(n.x<-.1&&n.y>.1);assert(Math.abs(n.z)<1e-9);n.reset();n.setOrientation(0,-Math.PI/4);n.update(.1,{z:1});assert(n.y<-.1&&n.z<-.1)});
test('turning does not move the pilot; reset restores attitude',()=>{const n=new Navigation();n.turn(.1,1,-1);assert(n.yaw>0&&n.pitch<0);assert.deepEqual([n.x,n.y,n.z],[0,0,0]);n.setOrientation(Math.PI,1);assert.equal(n.facingDock,false);n.reset();assert.equal(n.facingDock,true)});

test('delivery course allows long-distance actual flight',()=>{const n=new Navigation();n.setCourse(250,10);for(let i=0;i<150;i++)n.update(.1,{z:1});assert(n.z<-100);n.reset();assert.equal(n.maxSpeed,3.2)});
