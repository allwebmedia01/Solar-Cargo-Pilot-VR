import test from 'node:test';import assert from 'node:assert/strict';import {Flight} from '../web-preview/flight.js';
test('assist docks every leg without user input',()=>{for(let leg=0;leg<10;leg++){const f=new Flight().start(leg);let done=false;for(let i=0;i<700&&!done;i++)done=f.update(.016);assert(done);assert.equal(f.percent,100);assert.equal(f.active,false)}});
test('manual steering and braking are required',()=>{const f=new Flight().start(0);f.setAssist(false);for(let i=0;i<1200;i++)assert.equal(f.update(.016),false);assert(f.distance<=.04);for(let i=0;i<60;i++){if(f.update(.016,{x:Math.sign(f.x),y:Math.sign(f.y)}))break}assert.equal(f.active,false)});
test('overspeed cannot dock and braking recovers',()=>{const f=new Flight().start(1);f.setAssist(false);f.x=0;f.y=0;f.speed=1;for(let i=0;i<600;i++)assert.equal(f.update(.016),false);for(let i=0;i<150&&f.active;i++)f.update(.016,{throttle:-1});assert.equal(f.active,false)});
test('reset and time step limits',()=>{const f=new Flight().start(0);f.update(999);assert(f.distance>.95);f.reset();assert.equal(f.active,false);assert.equal(f.update(.1),false)});

test('docking requires ship facing station',()=>{const f=new Flight().start(0);for(let i=0;i<800;i++)assert.equal(f.update(.016,{facing:false}),false);assert(f.active);assert(f.update(.016,{facing:true}))});
