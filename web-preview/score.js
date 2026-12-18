// Mission score = cargo + speed (heaviest bonus) + energy saved + route directness. Bonuses need a completed mission.
export const SCORE_MAX={cargo:2000,time:700,energy:300,route:500};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function raceScore({delivered=0,energy=0,efficiency=0,elapsed=0,par=60,result=null}={}){
 const count=Math.min(2,Math.max(0,Math.floor(delivered)));
 const cargo=count*1000;
 const done=result==='complete'&&count===2;
 const time=done?Math.round(SCORE_MAX.time*par/Math.max(par,elapsed,1e-6)):0;
 const saved=done?Math.round(SCORE_MAX.energy*clamp(energy,0,1)):0;
 const route=done?Math.round(SCORE_MAX.route*clamp(efficiency,0,1)):0;
 return {cargo,time,energy:saved,route,total:cargo+time+saved+route}
}
