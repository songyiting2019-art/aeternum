// The itinerary is shared. Only the short approach from the visitor's
// current position is planned at the moment they ask for a guide.
import {altitude,clear,route,valid} from './paths.js';
import {itinerary,between,distance,rounded,measure} from './itinerary.js';
import {clamp,mix,smooth} from './math.js';
import {street} from './layout.js';
import {lookout} from './hillside.js';

export const walkingSpeed=4.26;
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
function sample(segments,s){
  let lo=0,hi=segments.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(segments[mid].end<s)lo=mid+1;else hi=mid;
  }
  const {a,b,start,end}=segments[lo];
  if(start===end)return b;
  return between(a,b,clamp((s-start)/(end-start),0,1));
}
export function onWalk(s,walk=itinerary()){
  return sample(walk.segments,s);
}

// Use the real walking distance. A street directly below a balcony or
// behind a shop wall may be much further on foot than the next corner.
// Query the graph in reverse so it builds one tree for the visitor.
export function approach(p,walk=itinerary()){
  if(!valid(p.x,p.z))return;
  const candidates=[];
  let onRoute;
  for(const {a,b,start,end} of walk.segments){
    const f=clamp(((p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z))/(end-start)**2,0,1);
    const q=between(a,b,f),d=distance(p,q),s=mix(start,end,f);
    const turn=1-Math.cos(bearing(a,b)-(p.yaw??0));
    // At a crossing both lanes can pass through exactly the same spot.
    // Use heading to break that tie, independent of floating point noise.
    if(d<1e-7){
      if(!onRoute||turn<onRoute.turn)onRoute={s,turn};
      continue;
    }
    const bias=.75*turn*smooth(0,.69,d)*smooth(5,1,d);
    candidates.push({q,s,cost:d+bias,bias});
  }
  if(onRoute)return {segments:[],length:0,join:onRoute.s};
  candidates.sort((a,b)=>a.cost-b.cost);
  let best=Infinity,join,steps;
  for(const {q,s,cost,bias} of candidates){
    if(cost>=best)break;
    const path=clear(p,q)?[p,q]:[q,...route(q,p)].reverse();
    if(path.length<2)continue;
    let length=bias;
    for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i]);
    if(length<best){best=length;join=s;steps=path;}
  }
  if(!steps)return;
  // Merge at a shallow angle. Keep the door and stair waypoints if a
  // straight diagonal into the next stretch would cut through a jamb.
  const near=steps.at(-2),gap=distance(near,steps.at(-1));
  for(let lead=Math.min(2.85,gap*2.4);lead>.09;lead*=.5){
    const next=Math.min(walk.length,join+lead),q=onWalk(next,walk);
    if(clear(near,q)&&distance(near,q)>gap*.72){
      join=next;steps[steps.length-1]=q;break;
    }
  }
  const points=rounded(steps.filter((a,i)=>!i||distance(a,steps[i-1])>.00001));
  return {...measure(points),join};
}

function view(p,dir,slope){
  // Look up on the stone bridge. Give the next turn priority on narrow steps.
  let stride=1,yaw=dir,pitch=.018+clamp(.62*Math.atan(slope),-.31,.27);
  if(p.x>66&&p.z<40){
    const terrace=smooth(6,1.8,distance(lookout,p));
    pitch=mix(pitch,lookout.pitch,terrace);
    stride=1-.63*terrace;
  }else if(Math.abs(p.x-street)<3.6){
    const up=smooth(-.1,.74,Math.cos(dir));
    pitch+=up*.123*smooth(14,0,p.z)*smooth(-27,-16,p.z);
    // Face the two open shopfronts briefly, without stopping in the lane.
    yaw+=up*(.34*smooth(6,0,Math.abs(p.z-29))-.38*smooth(6,0,Math.abs(p.z-42)));
    pitch-=.094*smooth(63,75,p.z);
  }else if(p.x>17&&p.x<30&&p.z>30&&p.z<42){
    // The tour now meets the clock tower from the upper lane. Look up
    // across its facade before rounding the fountain towards the lake.
    const glance=smooth(30,26,p.x)*smooth(18,23,p.x)*smooth(30,32.5,p.z)*smooth(38,33,p.z);
    yaw+=.53*glance;
    pitch+=.56*glance;
  }else if(p.z>68){
    pitch-=.103*smooth(68,73,p.z);
  }
  return {yaw,pitch,stride};
}

// Split the walk at the exact projection, even halfway along a bend.
// The first half ends at the west platform. After the ride the second
// half always starts at the east platform and ends at that same point.
export function beginTour(p){
  const walk=itinerary(),path=approach(p,walk);
  if(!path)return;
  const {join}=path,entry=onWalk(join,walk);
  const west=[p,...path.segments.map(q=>q.b)],east=[walk.alighting];
  for(const {b,end} of walk.segments){
    if(end<join)east.push(b);
    if(end>join)west.push(b);
  }
  east.push(entry);
  return {entry,join,approach:path.length,toWest:measure(west),fromEast:measure(east)};
}

export function walkLeg(p,path,stage){
  const {segments}=path,boarding=stage==='west',castle=stage==='castle';
  let end=path.length,last=segments.at(-1)?.b??p;
  if(boarding)last=itinerary().boarding;
  const at=s=>segments.length?sample(segments,s):p;
  let s=0,yaw=p.yaw??0,pitch=p.pitch??0,pace=0,finished=false;
  function advance(dt,rate){
    const here=at(s),before=at(s-.78),next=at(s+1.48),ahead=at(s+2.71);
    const slope=(altitude(next.x,next.z)-altitude(before.x,before.z))/Math.max(.75,distance(before,next));
    const tangent=bearing(before,next),target=view(here,tangent,slope);
    const left=end-s;
    if(boarding&&left<11){
      // Glance past the booking hatch before turning towards the open track.
      const gaze=smooth(4.1,.85,left);
      target.yaw+=delta(last.yaw-target.yaw)*gaze-.48*smooth(3.2,0,Math.abs(left-5.61));
      target.pitch=mix(target.pitch,last.pitch,gaze);
      target.stride=1-.48*smooth(11,4,left);
    }else if(castle&&left<13){
      // The writing desk stays out of sight until the final climb.
      const gaze=smooth(6.4,.76,left);
      target.yaw+=delta(last.yaw-target.yaw)*gaze;
      target.pitch=mix(target.pitch+.112*smooth(13,7,left),last.pitch,gaze);
      target.stride=1-.64*smooth(13,2,left);
    }
    const bend=left<2.71?0:Math.abs(delta(bearing(here,ahead)-bearing(at(s-1.16),at(s+.14))));
    const error=delta(target.yaw-yaw);
    // Ease into straightaways and slow down ahead of steps or a tight bend.
    const speed=walkingSpeed*rate*target.stride*(1-.35*smooth(.07,.52,Math.abs(slope)))*
      (1-.6*smooth(.24,1.58,bend))*smooth(1.06,.15,Math.abs(error));
    pace=mix(pace,speed,1-Math.exp(-dt*6.9));
    const maxTurn=(1.18+.85*rate)*dt;
    yaw+=clamp(error*(1-Math.exp(-dt*6.5)),-maxTurn,maxTurn);
    pitch+=clamp((target.pitch-pitch)*(1-Math.exp(-dt*4.6)),-1.89*dt,1.89*dt);
    s=Math.min(end,s+dt*Math.min(pace,Math.sqrt(5.8*left)));
    if(s<end)return;
    if(!boarding&&!castle)finished=true;
    else if(Math.abs(delta(last.yaw-yaw))+Math.abs(last.pitch-pitch)<.0007){
      yaw+=delta(last.yaw-yaw);pitch=last.pitch;finished=true;
    }
  }
  return {
    resume(p){yaw=p.yaw??0;pitch=p.pitch??0;pace=0;},
    reframe(goal){
      if(!castle||!goal||goal===last)return;
      // A rotation inside the study can change the endpoint by metres.
      // Continue from the current eye if already walking the last segment.
      const tail=segments.at(-1);
      if(s>tail.start){tail.a=at(s);tail.start=s;}
      if(!clear(tail.a,goal))throw Error('书房终点不可到达');
      last=tail.b=goal;
      end=tail.end=tail.start+distance(tail.a,goal);
    },
    get finished(){return finished;},
    step(dt,rate=1){
      // Starting right at the east door closes the lap on disembarking.
      // A zero-length arc has no tangent to turn towards.
      if(!end&&!boarding){finished=true;return {x:p.x,z:p.z,yaw,pitch};}
      const from=s,n=Math.max(1,Math.ceil(dt*60));
      for(let i=0;i<n&&!finished;i++)advance(dt/n,rate);
      // A slow frame at double speed can span the landing between two
      // narrow paths. Visit that corner before moving onto the next leg.
      if(!clear(at(from),at(s))){
        const part=segments.find(q=>q.end>from+1e-8);
        s=part?Math.min(s,part.end):from;
        finished=false;
      }
      return {...at(s),yaw,pitch};
    }
  };
}
