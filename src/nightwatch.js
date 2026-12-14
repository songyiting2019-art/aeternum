import {rounds,sideLights} from './rounds.js';
import {street,streetLamps,streetY} from './layout.js';
import {lamps as quayLights} from './promenade.js';
import {clamp,mix,smooth} from './math.js';

// A single patrol, starting beside the pier. The lantern batch and the
// character sample the same timeline, including the pause to raise the wick.
const walkSpeed=1.83,working=1.72;
let last={x:street-2.07,z:56.89,leave:0};
export const patrol=streetLamps.slice().reverse().flatMap((z,row)=>{
  const first=row%2?1:-1;
  return [first,-first].map(side=>{
    const lamp=street+4*side,x=lamp-side*.86;
    const length=Math.hypot(x-last.x,z-last.z);
    const arrive=last.leave+length/walkSpeed;
    const stop={x,z,side,lamp,arrive,ignite:arrive+.916,leave:arrive+working,
      start:last.leave,u:last.x,v:last.z,length};
    last=stop;
    return stop;
  });
});
export const watchLength=last.leave;
export const allStops=[...patrol,...sideLights];
const nightfall=Math.max(watchLength,...rounds.map(r=>r.duration));

// Each side of the street has four matching posts along the waterfront.
// Light them from the pier outwards. The keeper's actual flame stays on
// the pole he touches, the water receives light from the shore above it.
const harbour=[...quayLights[0].slice().reverse(),...quayLights[1]].map(([x,z],i)=>{
  const side=i<quayLights[0].length?-1:1;
  const index=i-(side<0?0:quayLights[0].length);
  return {x,z,source:patrol.filter(stop=>stop.side===side)[index]};
});
export function quayPartner(p){
  return harbour.find(q=>Math.abs(q.x-p.x)<.01&&Math.abs(q.z-p.z)<.01)?.source;
}
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function keeperAt(t){
  const index=patrol.findIndex(stop=>stop.leave>t);
  if(index<0){
    // Ease out of the final lighting pose and into the last foot plant.
    const edge=.29,span=10.65/walkSpeed+edge,u=clamp(t-watchLength,0,span);
    const speed=Math.min(1,u/edge,(span-u)/edge);
    const step=walkSpeed*(u<edge?.5*u*u/edge:u>span-edge?span-edge-.5*(span-u)**2/edge:u-.5*edge);
    const z=last.z-step;
    return {x:last.x,z,y:streetY(z),yaw:Math.PI,step,speed,raise:0,index:-1};
  }
  const s=patrol[index],next=patrol[index+1];
  const f=clamp((t-s.start)/(s.arrive-s.start),0,1);
  // Ease to rest over the last step without skating down the slope.
  const edge=Math.min(.21,.29/(s.arrive-s.start));
  const u=(f<edge?.5*f*f/edge:f>1-edge?1-edge-.5*(1-f)**2/edge:f-.5*edge)/(1-edge);
  const x=mix(s.u,s.x,u),z=mix(s.v,s.z,u),y=streetY(z);
  const stride=clamp(Math.min(f,1-f)/edge,0,1);
  const walk=Math.atan2(s.x-s.u,s.z-s.v),turn=Math.PI*.5*s.side;
  const going=next?Math.atan2(next.x-s.x,next.z-s.z):Math.PI;
  const a=walk+delta(turn-walk)*smooth(s.arrive-.36,s.arrive+.26,t);
  const yaw=a+delta(going-a)*smooth(s.leave-.42,s.leave,t);
  const raise=smooth(s.arrive+.127,s.ignite-.034,t)*(1-smooth(s.ignite+.171,s.leave-.064,t));
  return {x,z,y,yaw,speed:stride,step:u*s.length,raise,index};
}
export function updateWatch(state,dt){
  if(state.phase===0)state.evening=0;
  if(state.phase===1)state.evening=Math.min(nightfall+9,state.evening+dt);
  if(state.phase===2)state.evening=nightfall+9;
}
