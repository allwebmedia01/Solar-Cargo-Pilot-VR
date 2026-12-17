import {advance,point,lunarPairRadii} from './orbit-model.js';
// Original Space-Mission-VR orbital elements with an exhibition travel scale.
// Keep all orbits in a shared heliocentric frame; Earth is the launch reference.
export const BODY_IDS=['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune'];
export const BODY_TEXTURES=['sun','mercury','venus_atmosphere','earth_daymap','moon','mars','jupiter','saturn','uranus','neptune'];
export const BODY_SIZES=[2.15,.34,.55,.58,lunarPairRadii().moon,.44,1.45,1.19,.88,.85];
export const WORLD_SCALE=6;
export const BODY_SCALE=2.2;
export const ORBIT_SPEED=.075;
export const EPOCH_ANGLES=[.2,2.6,2.7,3.35,1.1,4.1,5.4,1.7,2.5,5.8];
export const HOME=[-21,-8,-8];
export function solarPositions(time=0){
 const p=BODY_IDS.map((id,i)=>point(i,advance(i,EPOCH_ANGLES[i],time,ORBIT_SPEED,false)).map(x=>x*WORLD_SCALE));
 p[4]=p[4].map((v,i)=>v+p[3][i]);
 const earthAtZero=point(3,EPOCH_ANGLES[3]).map(v=>v*WORLD_SCALE);
 return Object.fromEntries(BODY_IDS.map((id,i)=>[id,p[i].map((v,k)=>v-earthAtZero[k]+HOME[k])]));
}
// Delivery framing is an independent rigid rotation + translation, never per-body fake orbits.
export function missionFrame(id,desired,at=0){
 const p=solarPositions(at),earth=p.earth,body=p[id];
 const source=Math.atan2(body[0]-earth[0],body[2]-earth[2]),target=Math.atan2(desired[0]-HOME[0],desired[2]-HOME[2]);
 const yaw=target-source,cos=Math.cos(yaw),sin=Math.sin(yaw);
 const rotate=([x,y,z])=>[x*cos+z*sin,y,-x*sin+z*cos];
 const rotated=rotate(body.map((v,i)=>v-earth[i]));
 // A uniform scale preserves orbit shapes and relative distances; each level gets a playable span.
 const scale=Math.hypot(desired[0]-HOME[0],desired[2]-HOME[2])/Math.max(.01,Math.hypot(rotated[0],rotated[2]));
 const transform=(pos)=>rotate(pos.map((v,i)=>v-earth[i])).map((v,i)=>v*scale+HOME[i]);
 return {yaw,scale,transform};
}
export function motionDelta(id,time,frame){const now=frame.transform(solarPositions(time)[id]),initial=frame.transform(solarPositions(0)[id]);return now.map((v,i)=>v-initial[i])}
