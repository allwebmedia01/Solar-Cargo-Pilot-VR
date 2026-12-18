import {getOrbitSpread} from './orbit-spread.js';
// Mean orbital elements, approximate NASA planetary fact sheet. Not an ephemeris.
export const AU=[0,.387,.723,1,.00257,1.524,5.20,9.57,19.17,30.18];
export const DAYS=[0,88,224.7,365.2,27.3,687,4331,10747,30589,59800];
const eccentricity=[0,.206,.007,.017,.055,.094,.049,.052,.047,.010];
const inclination=[0,7,3.4,0,5.1,1.8,1.3,2.5,.8,1.8];
export const EARTH_YEAR_SECONDS=120;
// Spread widens the gaps between neighbouring orbits (AU^(.2*level)); Earth stays put and mission frames renormalise.
export function radius(i,mode='exhibition'){return i===4?4.5:mode==='scientific'?25*AU[i]:18*Math.log1p(3*AU[i])*Math.pow(AU[i],.2*getOrbitSpread())}
export function advance(i,angle,dt,speed,paused){return !i||paused?angle:(angle+Math.PI*2*dt*speed*DAYS[3]/(EARTH_YEAR_SECONDS*DAYS[i]))%(Math.PI*2)}
export function point(i,mean,mode='exhibition'){
 if(i===0)return [0,0,0];
 const e=eccentricity[i],a=radius(i,mode),inc=inclination[i]*Math.PI/180;let E=mean;
 for(let j=0;j<6;j++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
 const x=a*(Math.cos(E)-e),z=a*Math.sqrt(1-e*e)*Math.sin(E);
 return [x,z*Math.sin(inc),z*Math.cos(inc)];
}

// Local Earth-Moon teaching frame: physical diameter ratio in both modes.
// Scientific mode also preserves mean separation relative to body size.
export const LUNAR_DIAMETER_RATIO=3475/12756;
export const LUNAR_DISTANCE_KM=384400;
export function lunarPairRadii(mode='exhibition'){
 const earth=mode==='scientific'?radius(4,mode)*12756/(2*LUNAR_DISTANCE_KM):.58;
 return {earth,moon:earth*LUNAR_DIAMETER_RATIO};
}
export function lunarFacing(mean){return -mean}
export function isLunarPair(selected,layer){return selected===4&&(layer===0||layer===3)}
export const OVERVIEW_TILT=Math.PI/6;
