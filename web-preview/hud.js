// Ship-local compact dashboard. The windshield center is reserved for the world.
export const HUD={
 station:{x:-1.02,y:-.56,z:-2.35,w:.89,h:.21},
 status:{x:-1.02,y:-.82,z:-2.35,w:.89,h:.17},
 info:{x:-1.02,y:-1.05,z:-2.35,w:.89,h:.16},
 action:{x:1.02,y:-.56,z:-2.35,w:.89,h:.23},
 action2:{x:1.02,y:-.83,z:-2.35,w:.89,h:.22},
 action3:{x:1.02,y:-1.09,z:-2.35,w:.89,h:.19},
 cargoLeft:{x:-.88,y:-.25,z:-2.35},
 cargoRight:{x:.88,y:-.25,z:-2.35},
 radar:{x:-1.03,y:-.26,z:-2.35,w:.40,h:.40},
 flight:{x:1.02,y:-.30,z:-2.35,w:.89,h:.19}
};
export function hudScale(aspect){return Math.min(1,Math.max(.45,aspect/1.35))}
