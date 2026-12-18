// Shared orbit-spacing setting (0 normal, 1 wide, 2 widest). Separate module so it is never stale-cached.
let level=0;
export const ORBIT_SPREAD_LEVELS=['ปกติ','กว้าง','กว้างมาก'];
export const setOrbitSpread=n=>{level=[0,1,2].includes(n)?n:0};
export const getOrbitSpread=()=>level;
