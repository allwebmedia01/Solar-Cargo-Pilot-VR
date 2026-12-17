// Reward completed cargo and ordered checkpoints; time breaks ties within each level.
export function raceScore({delivered=0,gates=0,elapsed=0,level=1,result=null}={}){
 const cargo=Math.min(2,Math.max(0,Math.floor(delivered)))*1000;
 const checkpoints=Math.max(0,Math.floor(gates))*100;
 const reference=[120,180,240][level-1]||120;
 const timeBonus=result==='complete'&&delivered===2?Math.round(1000*reference/(reference+Math.max(0,elapsed))):0;
 return {cargo,checkpoints,timeBonus,total:cargo+checkpoints+timeBonus}
}
