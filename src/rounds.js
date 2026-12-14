// The station keepers leave their booking halls at dusk. Distances are
// measured on the pavement, including the folded staircase to the inlet.
import {junctions,roadLights,stations,deckLights,stationLights} from './districts.js';
import {altitude} from './paths.js';
import {turns} from './hillside.js';
import {mix,clamp,smooth} from './math.js';

const pace=1.82,work=1.77;
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const path=(x,z)=>({x,z});
function tending(point,lamp){
  const {x,z}=point,dx=lamp.x-x,dz=lamp.z-z;
  const f=clamp(1-.982/Math.hypot(dx,dz),0,.393);
  const y=lamp.y+(deckLights.includes(lamp)?1.39*1.398:.174+1.405*1.398);
  return {x:x+f*dx,z:z+f*dz,lamp:lamp.x,lampY:y,lampZ:lamp.z,turn:Math.atan2(dx,dz)};
}
function guidepost(id){
  if(typeof id!=='string')return id;
  const p=junctions.get(id),socket=roadLights.find(l=>l.node===p);
  return socket?tending(p,socket):path(p.x,p.z);
}
function round(index,end,waypoints){
  const s=stations[index],post=stationLights[index];
  // Start at the bench, keeping the middle of the booking hall free for
  // people walking up to the train. Both stations mirror the same plan.
  const side=index?1:-1;
  const points=[s.at(side*1.796,7.446),s.at(side*.557,9.051),s.at(side*.549,10.56),
    s.at(side*.211,12.688),tending(s.entry,post),...waypoints.map(guidepost),end];
  const segments=[],stops=[];
  // A constant cadence with shorter strides on steps. Sample the grade
  // across each landing too, so the change does not pop on a corner.
  const samples=[];
  let distance=0,clock=0;
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i],direction=bearing(p,q);
    const length=Math.hypot(q.x-p.x,q.z-p.z),count=Math.ceil(length/.182);
    const start=samples.length? samples.length-1:0;
    for(let j=samples.length?1:0;j<=count;j++){
      const f=j/count,x=mix(p.x,q.x,f),z=mix(p.z,q.z,f);
      samples.push({distance:distance+length*f,y:altitude(x,z),step:0});
    }
    segments.push({p,q,length,distance,direction,first:samples[start],last:samples.at(-1)});
    distance+=length;
  }
  for(const [j,sample] of samples.entries()){
    const a=samples[Math.max(0,j-3)],b=samples[Math.min(samples.length-1,j+3)];
    const grade=Math.abs(b.y-a.y)/(b.distance-a.distance);
    sample.stride=mix(1,.607,smooth(.062,.365,grade));
    if(j){
      const prev=samples[j-1];
      sample.step=prev.step+2*(sample.distance-prev.distance)/(sample.stride+prev.stride);
    }
  }
  for(const s of segments){
    const q=s.q;
    s.start=clock;s.arrive=clock+(s.last.step-s.first.step)/pace;
    if(q.lamp!==undefined){
      Object.assign(s,{...q,side:Math.sin(q.turn),ignite:s.arrive+.916,index:stops.length});
      stops.push(s);
    }
    s.leave=s.arrive+(q.lamp!==undefined?work:0);
    clock=s.leave;
  }
  function locate(i,step){
    let lo=0,hi=samples.length-1;
    while(hi-lo>1){
      const k=(lo+hi)>>1;
      if(samples[k].step<=step)lo=k;else hi=k;
    }
    const a=samples[lo],b=samples[hi],f=(step-a.step)/(b.step-a.step);
    const s=segments[i],next=segments[i+1],prev=segments[i-1];
    const u=clamp((mix(a.distance,b.distance,f)-s.distance)/s.length,0,1);
    const x=mix(s.p.x,s.q.x,u),z=mix(s.p.z,s.q.z,u);
    let yaw=s.direction;
    if(next&&s.index==null)yaw+=delta(next.direction-yaw)*.5*smooth(1.014,0,s.length*(1-u));
    if(prev&&prev.index==null)yaw+=delta(prev.direction-yaw)*.5*smooth(1.014,0,s.length*u);
    return {x,z,yaw,y:altitude(x,z),step,speed:mix(a.stride,b.stride,f)};
  }
  function at(t){
    const i=segments.findIndex(s=>s.leave>t);
    if(i<0)return {...locate(segments.length-1,samples.at(-1).step),speed:0,raise:0,index:-1};
    const s=segments[i],next=segments[i+1];
    const duration=s.arrive-s.start;
    const lead=!i||segments[i-1].index!=null?Math.min(.143,duration*.24):0;
    const tail=s.index!=null||!segments[i+1]?Math.min(.158,duration*.24):0;
    const time=clamp(t-s.start,0,duration),left=duration-time;
    // Integrate the short acceleration and braking ramps. Feet stay
    // planted when changing from a walk to lighting a burner.
    const f=(time-(lead&&time<lead?time-.5*time*time/lead:lead/2)-
      (tail&&left<tail?.5*(tail-left)**2/tail:0))/(duration-(lead+tail)*.5);
    const p=locate(i,mix(s.first.step,s.last.step,f));
    let raise=0;
    const speed=p.speed*(lead?Math.min(time/lead,1):1)*(tail?Math.min(left/tail,1):1);
    if(s.index!=null){
      const turn=p.yaw+delta(s.turn-p.yaw)*smooth(s.arrive-.344,s.arrive+.23,t);
      p.yaw=turn+delta(next.direction-turn)*smooth(s.leave-.435,s.leave,t);
      raise=smooth(s.arrive+.127,s.ignite-.034,t)*(1-smooth(s.ignite+.171,s.leave-.064,t));
    }
    return {...p,speed,raise,index:s.index??-1};
  }
  return {stops,at,duration:clock};
}
const west=round(1,path(-66.1,73.952),[
  'stationSteps','post','courier','farBank','abutment','apple','fork','millTop','mill','plum','press','vine','westGate',
  path(-78.12,37.55),path(-66.1,50.21),'lakeGate','willow','float',path(-66.1,69.29),
  tending(path(-69.027,69.457),deckLights[0]),path(-68.977,70.381)
]);
const east=round(0,path(95.11,86.017),[
  'birch','tailor','crest','alpine','chalet','terrace',...turns.slice(1).reverse().map(([x,z])=>path(x,z)),
  'beachGate','cape','salt','baths',path(95,79.842),tending(path(91.866,82.225),deckLights[2]),
  path(92.311,83.472)
]);
export const rounds=[west,east];
export const sideLights=rounds.flatMap(r=>r.stops);
