// Shared collision geometry for rendering, steering and warp.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const distance=(a,b)=>Math.hypot(...sub(a,b));
const unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const axes=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
export function segmentDistance(a,b,p){const d=sub(b,a),l=dot(d,d);return distance(mix(a,b,l?Math.max(0,Math.min(1,dot(sub(p,a),d)/l)):0),p)}
export const clearSegment=(a,b,spheres)=>spheres.every(s=>segmentDistance(a,b,s.center)>=s.radius-1e-6);
export const clearPoint=(p,spheres)=>clearSegment(p,p,spheres);
export function safePoint(p,spheres){
 let q=[...p];for(let k=0;k<20;k++){let changed=false;for(const s of spheres){const d=distance(q,s.center);if(d<s.radius+.08){q=add(s.center,mul(d>1e-8?unit(sub(q,s.center)):axes[0],s.radius+.15));changed=true}}if(!changed)return q}
 if(clearPoint(q,spheres))return q;
 const candidates=axes.map(a=>{const max=Math.max(0,...spheres.map(s=>dot(sub(s.center,p),a)+s.radius+1));return add(p,mul(a,max))}).filter(p=>clearPoint(p,spheres));
 return candidates.sort((a,b)=>distance(a,p)-distance(b,p))[0]||q
}
const length=p=>p.reduce((sum,v,i)=>sum+(i?distance(p[i-1],v):0),0);
function valid(p,spheres){return p.every((v,i)=>!i||clearSegment(p[i-1],v,spheres))}
export function safePath(a,b,spheres){
 if(!clearPoint(a,spheres)||!clearPoint(b,spheres))return [];
 if(clearSegment(a,b,spheres))return [a,b];
 const blockers=spheres.filter(s=>segmentDistance(a,b,s.center)<s.radius);
 let best=null,bestLen=Infinity;
 for(const axis of axes)for(const list of [blockers,spheres]){
  const level=Math.max(dot(a,axis),dot(b,axis),...list.map(s=>dot(s.center,axis)+s.radius+2));
  const x=add(a,mul(axis,level-dot(a,axis))),y=add(b,mul(axis,level-dot(b,axis)));
  const candidate=[a,x,y,b],n=length(candidate);
  if(n<bestLen&&valid(candidate,spheres)){best=candidate;bestLen=n}
 }
 if(best)return simplify(best,spheres);
 const nodes=[a,b];
 for(const s of spheres)for(const ax of axes){const p=add(s.center,mul(ax,s.radius*1.7+2));if(clearPoint(p,spheres))nodes.push(p)}
 const n=nodes.length,dist=Array(n).fill(Infinity),prev=Array(n).fill(-1),done=Array(n).fill(false);dist[0]=0;
 for(let k=0;k<n;k++){let i=-1;for(let j=0;j<n;j++)if(!done[j]&&(i<0||dist[j]<dist[i]))i=j;if(i<0||!Number.isFinite(dist[i]))break;if(i===1){const out=[];while(i>=0){out.push(nodes[i]);i=prev[i]}return simplify(out.reverse(),spheres)}done[i]=true;for(let j=0;j<n;j++){if(done[j])continue;const cost=dist[i]+distance(nodes[i],nodes[j]);if(cost<dist[j]&&clearSegment(nodes[i],nodes[j],spheres)){dist[j]=cost;prev[j]=i}}}
 return [];
}
function simplify(path,spheres){const out=[path[0]];let i=0;while(i<path.length-1){let j=path.length-1;while(j>i+1&&!clearSegment(path[i],path[j],spheres))j--;out.push(path[j]);i=j}return out}
export function safeStep(a,b,spheres){if(!clearPoint(a,spheres))return safePoint(a,spheres);if(clearSegment(a,b,spheres))return b;let lo=0,hi=1;for(let i=0;i<18;i++){const mid=(lo+hi)/2;if(clearSegment(a,mix(a,b,mid),spheres))lo=mid;else hi=mid}return mix(a,b,Math.max(0,lo-.0001))}
export function routePoint(path,fraction){if(!path.length)return null;let remain=length(path)*fraction;for(let i=1;i<path.length;i++){const l=distance(path[i-1],path[i]);if(remain<=l)return mix(path[i-1],path[i],remain/(l||1));remain-=l}return path.at(-1)}
