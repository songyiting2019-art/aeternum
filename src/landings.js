import {homeById,floorRise,local} from './addresses.js';
import {doorPoint} from './settlement.js';
import {clamp,mix,smooth} from './math.js';

const tau=Math.PI*2;
export function onLanding(h,x,z){
  const {u,v}=local(h,x,z);
  const width=Math.min(1.721,h.w/2-2.01);
  // Match the square well, handrail and visitor's shoulder width.
  const clearance=1.256+.059+.198+.014;
  return (Math.abs(u)<=width&&v<=-1.11&&v>=-h.d+3.21||
    Math.abs(u)<=.56&&v<=-2.13&&v>=-h.d+2.4)&&
    (Math.abs(u-h.stair.x)>clearance||Math.abs(v-h.stair.z)>clearance);
}

// Integral of smoothstep. Blend the velocities on either side of a join
// instead of stopping and restarting on every waypoint. Outside the blend
// the original straight line (or constant-rate spiral) is exact.
function ramp(t,width){
  if(t<=-width)return 0;
  if(t>=width)return t;
  const u=.5+.5*t/width;
  return width*u*u*u*(2-u);
}
const footEase=.44;
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
function crossing(points){
  const spans=points.slice(1).map((p,i)=>distance(points[i],p));
  const length=spans.reduce((a,b)=>a+b,0);
  // Keep the entry and exit easing separate even beside the first tread.
  const span=Math.max(length/3.61,.95);
  const legs=[];
  let end=0;
  for(const [i,d] of spans.entries()){
    if(d<1e-8)continue;
    const start=end;
    end+=span*d/length;
    legs.push({a:points[i],b:points[i+1],start,end});
  }
  return {span,offset(p,t){
    for(const {a,b,start,end} of legs){
      const u=(ramp(t-start,footEase)-ramp(t-end,footEase))/(end-start);
      p.x+=(b.x-a.x)*u;p.z+=(b.z-a.z)*u;
    }
  }};
}

export function stairPath(h,from,to,start){
  const {sign,x:u,z:v}=h.stair,dy=to-from;
  const arc=t=>doorPoint(h,u-sign*Math.cos(t*tau)*.807,v-Math.sin(t*tau)*.807);
  const aisle=Math.max(-h.d+3.471,v+.072);
  const approach=doorPoint(h,0,aisle);
  const enter=arc(0),mid=doorPoint(h,u-sign*1.664,v);
  const origin=local(h,start.x,start.z),points=[start];
  if(!from&&origin.v>=-1.91)points.push(doorPoint(h,0,-2.138));
  if(!from&&h.wing&&origin.v<-h.d+1.61){
    // The side entrance leads straight across the back of the room.
    // Heading for the front aisle here would cut through the open leaf.
    points.push(doorPoint(h,0,-h.d+1.24),mid);
  }else if(h.shop&&origin.u*sign>1e-7&&origin.v< -1.91){
    // The wide shop aisle reaches all the way to the rail. Someone
    // already there can turn onto the flight without backing up first.
    points.push(doorPoint(h,origin.u,v));
    if((u-origin.u)*sign>1.664)points.push(mid);
  }else{
    // Turn on the centreline clear of the rear cabinets. Keep a short
    // approach for someone already standing beside the stairwell.
    const turn=origin.v>=aisle||h.shop?approach:doorPoint(h,0,Math.max(origin.v,-h.d+2.76));
    points.push(turn,mid);
  }
  points.push(enter);

  const walkIn=crossing(points),walkOut=crossing([enter,mid,approach,h.goal]);
  const begin=footEase+walkIn.span,run=Math.abs(dy)*3.59,end=begin+run;
  const duration=end+walkOut.span+footEase;
  const low=floorRise(from),high=floorRise(to);
  // Only the footsteps trace the spiral. Keep the entry view as the
  // reference for an explicit reset, including on a guided descent.
  const yaw=start.yaw??-h.yaw,pitch=start.pitch??-.068;
  return {duration,at(seconds){
    const t=clamp(seconds,0,duration);
    const u=(ramp(t-begin,footEase)-ramp(t-end,footEase))/run;
    const p=arc(dy*u);
    p.x+=start.x-enter.x;p.z+=start.z-enter.z;
    walkIn.offset(p,t-footEase);
    walkOut.offset(p,t-end);

    // The ground floor is taller. Feather the change of slope when
    // passing the middle floor without stopping on a guided descent.
    let rise=mix(low,high,u);
    if(Math.abs(dy)>1){
      const level=from+dy*u;
      rise=floorRise(1)*level+(floorRise(2)-2*floorRise(1))*ramp(level-1,.067);
    }
    const lift=.074*smooth(0,.31,Math.min(Math.abs(rise-low),Math.abs(high-rise)));
    p.y=h.y+rise+lift;
    p.upper=smooth(.12,floorRise(1)-.31,rise);

    p.yaw=yaw;p.pitch=pitch;
    return p;
  }};
}

export function stairController(state,reduce){
  state.level=0;
  let trip=null;
  return {
    // A requested floor change finishes on its normal landing. A guided
    // descent also allows stopping on any tread and walking back up.
    get locked(){return !!trip&&!trip.guided;},
    begin(h,to,start,guided=false){
      if(!h||to===state.level||to<0||to>=h.levels)return;
      const path=stairPath(h,state.level,to,start);
      state.onStairs=path.at(0);
      trip={h,to,guided,path,t:0,resume:.2};
    },
    advance(dt,yaw,pitch,drive=1){
      const {path,h,to,guided}=trip;
      if(!drive){
        trip.resume=0;
        return {...state.onStairs,yaw,pitch};
      }
      trip.resume=Math.min(.2,trip.resume+dt);
      const pace=guided?clamp(drive,-1.4,1.4)*smooth(0,.2,trip.resume):1;
      trip.t=reduce?path.duration:clamp(trip.t+dt*pace,0,path.duration);
      const p=path.at(trip.t);
      if(trip.t===path.duration||drive<0&&trip.t===0){
        if(trip.t===path.duration){
          state.level=to;state.upstairs=to?h.id:'';
        }
        state.onStairs=null;trip=null;
      }else state.onStairs=p;
      // A drag changes the live view, even on the last frame of the walk.
      return {...p,yaw,pitch};
    },
    supports(x,z){return onLanding(homeById.get(state.upstairs),x,z);},
    height(){return homeById.get(state.upstairs).y+floorRise(state.level);},
    reset(){state.level=0;state.upstairs='';state.onStairs=null;trip=null;}
  };
}
