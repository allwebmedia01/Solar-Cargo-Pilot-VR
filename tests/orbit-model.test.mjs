import assert from 'node:assert/strict';
import {AU,DAYS,radius,advance,point,EARTH_YEAR_SECONDS} from '../web-preview/orbit-model.js';
assert.equal(radius(9,'scientific')/radius(3,'scientific'),AU[9]);
for(const i of [1,2,3,5,6,7,8,9]){assert.ok(radius(i)>0);assert.ok(Number.isFinite(point(i,2)[0]));const initial=.3;assert.ok(Math.abs(advance(i,initial,EARTH_YEAR_SECONDS*DAYS[i]/DAYS[3],1,false)-initial)<1e-10)}
assert.equal(advance(3,.3,5,1,true),.3);assert.equal(advance(3,.3,5,0,false),.3);assert.ok(advance(4,.1,1,1,false)>advance(3,.1,1,1,false));assert.deepEqual(point(0,5),[0,0,0]);
console.log('PASS AU ratios, orbital periods, pause, zero speed, lunar orbit and finite positions');
