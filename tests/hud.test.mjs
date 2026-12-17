import test from 'node:test';import assert from 'node:assert/strict';import {HUD,hudScale} from '../web-preview/hud.js';
test('dashboard preserves a clear central windshield',()=>{for(const [key,p] of Object.entries(HUD)){const width=p.w??.71;assert(Math.abs(p.x)-width/2>=.50,key);assert(p.y<0,key);assert(p.z<0,key)}});
test('layout adapts on narrow screens',()=>{assert.equal(hudScale(1.8),1);assert(hudScale(.8)<1);assert(hudScale(.1)>=.45)});
