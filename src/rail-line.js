// Closed cubic B-spline, measured in metres along the rails. Controls are
// [east, south, rail height]. The train runs east over the waterfall viaduct.
import {mix,smooth,clamp} from './math.js';
import {areaIndex} from './runtime/area-index.js';

const controls=[
  [-9,-29,21],[20,-21,21.6],[53,-29,22],[79,-25,22],
  [105,-4,21],[132,-9,20.8],[138,-42,22],[108,-72,23.8],
  [84,-97,25],[48,-113,26],[13,-127,26.6],[-24,-129,26.5],
  [-56,-113,25.5],[-84,-92,24.4],[-115,-86,22],[-124,-55,20.1],
  [-104,-42,18.6],[-80,-51,19],[-61,-67,20.2],[-34,-63,20.2],[-21,-43,20.5]
];
function curve(u){
  const k=Math.floor(u),t=u-k,v=1-t;
  const point=i=>controls[(k+i+controls.length)%controls.length];
  const coord=i=>(point(-1)[i]*v**3+point(0)[i]*(4-6*t*t+3*t**3)
    +point(1)[i]*(4-6*v*v+3*v**3)+point(2)[i]*t**3)/6;
  return {x:coord(0),y:coord(2),z:coord(1)};
}

const knots=[{...curve(0),s:0}];
for(let i=1;i<=controls.length*48;i++){
  const prev=knots.at(-1),p=curve(i/48);
  p.s=prev.s+Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z);
  knots.push(p);
}
export const lineLength=knots.at(-1).s;
export const wrap=s=>s-lineLength*Math.floor(s/lineLength);
function point(s){
  const d=wrap(s);
  let lo=0,hi=knots.length-1;
  while(hi-lo>1){
    const m=(lo+hi)>>1;
    if(knots[m].s<=d)lo=m;else hi=m;
  }
  const a=knots[lo],b=knots[hi],t=(d-a.s)/(b.s-a.s);
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)};
}
function oriented(p,a,b){
  p.yaw=Math.atan2(a.z-b.z,b.x-a.x);
  p.pitch=Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z));
  return p;
}
export const railPose=s=>oriented(point(s),point(s-.65),point(s+.65));

// A rigid body sits between the axle centres, even across the closing seam.
export const carCount=5;
export function carPose(head,index){
  const s=head-index*carriageLength,a=point(s-2.26),b=point(s+2.26);
  return oriented({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2},a,b);
}

// Bucket short chords once. Terrain, tree clearances and abutments all use
// the same projection, including where the start of the line meets its end.
const cells=areaIndex(12);
const steps=Math.ceil(lineLength/2),step=lineLength/steps;
for(let i=0;i<steps;i++){
  const a=point(i*step),b=point((i+1)*step);
  const dx=b.x-a.x,dz=b.z-a.z;
  const segment={...a,dx,dz,s:i*step,inv:1/(dx*dx+dz*dz)};
  cells.add(segment,18);
}
cells.compact();
export function nearestRail(x,z){
  const local=cells.at(x,z);
  if(!local.length)return null;
  let near=16**2,s=null;
  for(const p of local){
    const u=x-p.x,v=z-p.z,t=clamp((u*p.dx+v*p.dz)*p.inv,0,1);
    const d2=(u-t*p.dx)**2+(v-t*p.dz)**2;
    if(d2<near){near=d2;s=p.s+step*t;}
  }
  return s===null?null:{s:wrap(s),offset:Math.sqrt(near),y:point(s).y};
}
export const trackDistance=(x,z)=>nearestRail(x,z)?.offset??Infinity;

// Ranges are chainages along the same closed line, measured from the west
// end of the main viaduct. There is a clear cutting at each tunnel mouth.
export const viaducts=[[0,84],[167,199],[278,314],[448,481]];
export const tunnels=[[222,272],[320,407],[550,580]];
export const stops=[117,521];
// Meter marks on the closed line, shared by the sleeper bed, offset
// platform edges and both reveal faces of every arch.
export const deckHalf=2.325,platformInner=1.929,platformOuter=4.421;
export const platformHalf=6.61,platformRise=1.538,platformSteps=12;
export const carriageLength=7.68,boardingCar=2;
export const stopMarks=stops.map(s=>s+boardingCar*carriageLength);
export const spanPlan=viaducts.map(([start,end])=>{
  const count=Math.round((end-start)/12),len=(end-start)/count;
  const piers=Array.from({length:count+1},(_,i)=>start+i*len);
  const half=len/2-1.1;
  return {start,end,piers,half,centers:piers.slice(1).map(s=>s-len/2)};
});
export function railSection(p,d,h=0){
  return [p.x+Math.sin(p.yaw)*d,p.y+h,p.z+Math.cos(p.yaw)*d];
}
export const insideTunnel=s=>tunnels.some(([a,b])=>wrap(s)>=a&&wrap(s)<=b);
export function bridgeWeight(s){
  for(const [a,b] of viaducts){
    if(s>=a&&s<=b)return smooth(0,9,Math.min(s-a,b-s));
  }
  return 0;
}
// Stopping distance is measured to the centre doors, two car lengths
// behind the engine. The unwrapped odometer also drives the clockmaker.
export const dwellTime=7.6;
export function nextStop(distance){
  let best=Infinity,index=0;
  for(const [i,mark] of stopMarks.entries()){
    const d=wrap(mark-distance);
    if(d>1e-7&&d<best){best=d;index=i;}
  }
  return {distance:best,index};
}
export function nextDistance(distance,dt){
  const to=nextStop(distance).distance;
  const from=Math.min(...stopMarks.map(mark=>wrap(distance-mark)));
  const speed=Math.min(14.6,Math.max(.792,Math.sqrt(6.51*Math.min(to,from))));
  return distance+Math.min(to,speed*dt);
}
export function advanceTrain(state,dt){
  if(!state.wound)return;
  // The guide's speed applies to the moving stock and the passenger
  // together. The lamp rounds, weather and other town clocks keep real time.
  dt*=state.railRate??1;
  if(state.dwell>0){
    const held=state.crossing;
    state.dwell=Math.max(held?1.741:0,state.dwell-dt);
    state.door=smooth(0,.89,Math.min(state.dwell,dwellTime-state.dwell));
    if(state.dwell===0)state.atStation=-1;
    return;
  }
  const {distance,index}=nextStop(state.track);
  const d=nextDistance(state.track,dt);
  if(d-state.track>=distance-1e-7){
    state.dwell=dwellTime;state.door=0;state.atStation=index;
  }
  state.track=d;
}

// The old split-flap indicators round the remaining route to five metres.
// Use the distance to the boarding car, never the distance to the engine.
export function stationNotice(state,index){
  const ivory='#ffe5ab',red='#ff9975',green='#9de9c4';
  if(!state.wound)return ['等待上弦',red];
  if(state.atStation===index){
    if(state.dwell<=1.31)return ['即将发车',red];
    return state.door>.97?['请上车',green]:['正在开门',ivory];
  }
  const d=wrap(stopMarks[index]-state.track);
  if(lineLength-d<24)return ['列车离站',red];
  if(d<48)return ['列车进站',green];
  return ['距站'+Math.round(d/5)*5+'米',ivory];
}
