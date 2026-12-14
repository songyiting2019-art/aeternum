// The switchback gains 21.2 m. The long runs are broken at level benches.
// Each edge, path and terrain cut uses the very same longitudinal section.
import {clamp,smooth,mix} from './math.js';

export const halfWidth=1.32;
export const overlook={left:66.75,right:75.95,back:32.05,front:35.45,y:24.2};
const first=[70.5,52.1,3], bend=86.35, upperZ=41.6;
const plan=[
  [bend,first[1],[15,14,15]],
  [bend,upperZ,[12,12]],
  [73.5,upperZ,[16,16]],
  [73.5,33.6,[17]]
];
const count=plan.reduce((a,[,,runs])=>a+runs.reduce((n,k)=>n+k,0),0);
const rise=(overlook.y-first[2])/count;
export const turns=[first];
export const lookout={id:'lookout',name:'东坡观景台',x:71.3,z:34.5,y:overlook.y,yaw:-1.61,pitch:-.13};
export const pathsUp=[];
export const flights=[];
// The first run passes over the inlet. The arch and its clear waterway
// share the same spring positions so terrain cannot plug the opening.
export const inletArch={x:77.76,z:first[1],half:4.37,spring:.144,rise:3.33};
let climbed=0;
for(const [i,[x,z,runs]] of plan.entries()){
  const [a,b,low]=turns[i],last=i===plan.length-1;
  const {left,right,back,front}=last?overlook:{
    left:x-halfWidth,right:x+halfWidth,back:z-halfWidth,front:z+halfWidth
  };
  const dx=Math.sign(x-a),dz=Math.sign(z-b);
  const u=a+dx*(i?halfWidth:0),v=b+dz*(i?halfWidth:0);
  const length=Math.hypot(x-u,z-v)-(last?front-z:halfWidth);
  const total=runs.reduce((s,n)=>s+n,0);
  const tread=runs.length>1?.28:length/total;
  const bench=runs.length>1?(length-total*tread)/(runs.length-1):0;
  const slopes=[];
  let start=0;
  for(const n of runs){
    const end=start+n*tread,base=first[2]+rise*climbed;
    climbed+=n;
    slopes.push({start,end,base,top:first[2]+rise*climbed,n,tread,rise});
    start=end+bench;
  }
  const y=slopes.at(-1).top;
  turns.push([x,z,y]);
  flights.push({u,v,dx,dz,low,y,length,left,right,back,front,last,slopes});
  const inset=.57,limit=halfWidth-inset;
  pathsUp.push([left+inset,right-inset,back+inset,front-inset]);
  pathsUp.push(dx?[Math.min(a,x),Math.max(a,x),z-limit,z+limit]:
                  [x-limit,x+limit,Math.min(b,z),Math.max(b,z)]);
}

export function stairLevel(f,d){
  for(const {start,end,base,top} of f.slopes){
    if(d<=start)return base;
    if(d<=end)return mix(base,top,(d-start)/(end-start));
  }
  return f.y;
}

// Project onto the nearest flight or landing. Extend the cut beyond the
// rail, preserving the ground on the far side of each retaining wall.
export function hillside(x,z){
  if(x<62||x>92||z<28||z>58)return null;
  let distance=Infinity,level;
  for(const p of flights){
    const platform=Math.max(p.left-x,x-p.right,p.back-z,z-p.front);
    if(platform<distance){level=p.y;distance=platform;}
    const along=(x-p.u)*p.dx+(z-p.v)*p.dz;
    const across=(x-p.u)*p.dz-(z-p.v)*p.dx;
    const d=Math.max(Math.abs(across)-halfWidth,-along,along-p.length);
    if(d<distance){
      distance=d;level=stairLevel(p,clamp(along,0,p.length));
    }
  }
  return {distance,level,weight:smooth(3.7,.55,distance)};
}
