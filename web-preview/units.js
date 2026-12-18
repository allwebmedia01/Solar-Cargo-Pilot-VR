// Display helpers for real astronomical distances (kilometres, Thai units).
export function formatKm(km){
 km=Math.max(0,km);
 if(km>=1e9)return (km/1e9).toFixed(2)+' พันล้าน กม.';
 if(km>=1e6){const v=km/1e6;return (v>=100?Math.round(v):v>=10?v.toFixed(1):v.toFixed(2))+' ล้าน กม.'}
 return Math.round(km).toLocaleString('en-US')+' กม.'
}
// Light travel time at c = 299,792 km/s, shown in the most natural unit.
export function formatLight(km){
 const s=km/299792;
 return s<60?s.toFixed(1)+' วินาที':s<3600?(s/60).toFixed(s<600?1:0)+' นาที':(s/3600).toFixed(1)+' ชั่วโมง'
}
