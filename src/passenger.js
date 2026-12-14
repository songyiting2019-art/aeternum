import {clamp,mix,smooth} from './math.js';
import {stations} from './districts.js';
import {boardingCar,lineLength,nextStop,wrap} from './rail-line.js';

import {names,centre,coachAt,aislePoint,aisleEnd,aisleFront} from './coach-path.js';

const half=Math.PI/2;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const rotate=(p,yaw,pitch,t)=>({yaw:turn(p.yaw,yaw,t),pitch:mix(p.pitch,pitch,t)});
const stationIndex=new Map(stations.map((s,i)=>[s.id,i]));
const west=stationIndex.get('westStation'),east=stationIndex.get('eastStation');
const journeyLength=wrap(stations[east].stop-stations[west].stop);
const opened=(state,i)=>state.atStation===i&&state.door>.97&&state.dwell>1.31;
export function passenger(state,canvas,reduce){
  let order=-1,exit=-1,waiting=-1,crossing=null;
  let u=0,v=0,angle=0,look=null,delay=0,skipped=false;
  let height=null,seated=0;
  let guided=false,interrupted=false,viewStage='';
  const position=()=>{
    const q=aislePoint(state.track,u,v,1.58-(coachAt(u)===1?.162:.446)*seated);
    state.coach=q.index;
    angle=q.yaw;
    height=q.y;
    return q;
  };
  function reset(){
    state.riding=state.crossing=false;order=exit=waiting=-1;
    guided=interrupted=false;state.railRate=1;
    state.coach=boardingCar;u=v=angle=0;
    delay=seated=0;crossing=height=look=null;canvas.style.opacity='';
  }
  reset();
  function cancel(){
    if(delay)canvas.style.opacity='';
    delay=0;order=waiting=-1;
  }
  function guideEast(rate){
    // Reserve the destination by name. A generic "next stop" pressed
    // during the boarding dwell would put us straight back on the west side.
    state.wound=true;state.railRate=rate;
    guided=true;interrupted=false;exit=-1;look=null;viewStage='';
    if(!state.riding)order=west;
  }
  function stopGuide(){
    if(!guided)return;
    // Finish only the footplate crossing if it is already in progress.
    // Never freeze the camera over the gap, or leave the door latched open.
    interrupted=crossing?crossing.boarding:state.riding;
    guided=false;state.railRate=1;look=null;cancel();
  }
  function mode(place){
    if(state.riding)return opened(state,state.atStation)&&state.atStation>=0?'leave':exit<0?'reserve':'cancel';
    if(waiting>=0)return 'cancel';
    if(stationIndex.has(place))return 'board';
    return '';
  }
  function cross(index,boarding,start){
    cancel();
    if(!boarding)interrupted=false;
    const rise=boarding?0:.521*seated;
    const run=boarding?0:Math.max(0,Math.abs(u)-1.8)/3;
    crossing={index,boarding,start,u,v,seated,rise,run,t:0};
    state.crossing=true;exit=-1;look=null;
  }
  function request(place,p,guide){
    const i=stationIndex.get(place);
    const action=mode(place);
    if(action==='leave')return cross(state.atStation,false,p);
    if(action==='cancel'){exit=-1;cancel();return;}
    if(action==='reserve'){
      // During the short opening stroke a request is for the train's
      // current stop. Once the doors start closing it is for the next.
      exit=state.atStation>=0&&state.dwell>1.31?state.atStation:nextStop(state.track).index;
      return;
    }
    if(i===undefined)return;
    const end=stations[i].platform;
    if(Math.hypot(end.x-p.x,end.z-p.z)>.14)guide(place,end);
    order=i;state.wound=true;
  }
  function crossStep(p,dt){
    const {boarding,index,start,rise,run}=crossing;
    const end=stations[index].platform,duration=2.615+rise+run;
    // Stand in the row, walk along the linked aisle to the middle car,
    // then cross the footplate. The timetable holds until everyone is off.
    crossing.t=reduce?1:Math.min(1,crossing.t+dt/duration);
    const time=crossing.t*duration;
    const f=boarding?crossing.t:1-clamp((time-rise-run)/2.615,0,1);
    const along=boarding?smooth(.666,.985,f):1-smooth(rise,rise+run+.845,time);
    const across=smooth(.096,.661,f),stand=rise?1-smooth(0,rise,time):1;
    u=(boarding?-1.865:crossing.u)*along;
    v=boarding?0:crossing.v*along*stand;
    seated=boarding?0:crossing.seated*stand;
    const q=position(),turnIn=boarding?smooth(0,.23,f):smooth(0,.582,time);
    let yaw=turn(start.yaw,(boarding?0:Math.PI)-q.yaw,turnIn);
    if(boarding)yaw=turn(yaw,half-q.yaw,smooth(.653,1,f));
    else if(run>.422){
      const towardDoor=(crossing.u>0?-half:half)-q.yaw;
      const aisleYaw=turn(start.yaw,towardDoor,turnIn);
      yaw=turn(aisleYaw,Math.PI-q.yaw,smooth(.283,.963,time-run-rise));
    }
    const pitch=mix(start.pitch,-.057,turnIn)-.127*Math.sin(Math.PI*across);
    height=mix(end.y,q.y,across);
    const result={x:mix(end.x,q.x,across),z:mix(end.z,q.z,across),yaw,pitch};
    if(crossing.t===1){
      state.crossing=false;state.riding=boarding;
      if(!boarding){height=null;guided=false;state.railRate=1;}
      crossing=null;
    }
    return result;
  }
  function waitingStep(p,dt){
    const i=waiting,s=stations[i];
    if(delay){
      delay=Math.max(0,delay-dt);
      // Waiting at a station skips only the empty part of the timetable.
      // Fade before moving the clock, then watch the full approach.
      if(!skipped&&delay<=.332){
        if(state.atStation!==i){
          state.track+=Math.max(0,(wrap(s.stop-state.track)||lineLength)-39);
          state.atStation=-1;state.dwell=state.door=0;
        }
        skipped=true;
      }
      canvas.style.opacity=delay?String(smooth(0,.307,Math.abs(delay-.332))):'';
    }
    if(opened(state,i)){
      cross(i,true,p);return crossStep(p,dt);
    }
    const approach=guided&&state.atStation!==i?wrap(s.stop-state.track):0;
    // Follow the approaching engine, then settle on the centre doors.
    const pan=.88*smooth(2,23,approach)*(1-smooth(39,57,approach));
    const aim=rotate(p,-s.yaw-pan,.012,1-Math.exp(-dt*5.3));
    if(guided)aim.yaw=p.yaw+clamp(aim.yaw-p.yaw,-1.17*dt,1.17*dt);
    return {...s.platform,...aim};
  }
  function update(p,dt,sx,sz,idle){
    dt*=state.railRate;
    if(crossing)return crossStep(p,dt);
    if(order>=0&&idle){
      const s=stations[order],end=s.platform;
      if(Math.hypot(p.x-end.x,p.z-end.z)>.21){cancel();return;}
      waiting=order;order=-1;
      if(state.atStation===waiting&&state.dwell<1.68)state.dwell=2.146;
      if(state.atStation!==waiting&&(wrap(s.stop-state.track)||lineLength)>40){
        delay=reduce?.019:.664;skipped=false;
      }
    }
    if(waiting>=0){
      if(Math.abs(sx)+Math.abs(sz)>.08){cancel();return;}
      return waitingStep(p,dt);
    }
    if(!state.riding)return;
    let yaw=p.yaw+angle,pitch=p.pitch;
    if(guided){
      if(opened(state,east)){cross(east,false,p);return crossStep(p,dt);}
      // The middle coach clears the tunnel before the long lake viaduct.
      // Work from rail distance so a speed change cannot miss the scenery.
      const from=wrap(state.track-stations[west].stop),left=journeyLength-from;
      if(!reduce&&coachAt(u)===boardingCar&&from<42){
        // While the guard closes the doors, take in the carriage sign
        // and the aisle. Lead the turn to the window as the train pulls out.
        const pan=smooth(0,36,from);
        yaw=turn(yaw,half-.31+.57*pan,1-Math.exp(-dt*1.23));
        pitch=mix(pitch,-.09+.052*pan,1-Math.exp(-dt*1.5));
      }
      if(coachAt(u)===boardingCar&&state.atStation<0&&left>0){
        const next=left<23?'door':from>42?'window':'aisle';
        if(next!==viewStage&&next!=='aisle')changeView(p.yaw,p.pitch,next==='door');
        viewStage=next;
      }
    }
    if(exit>=0&&opened(state,exit)){cross(exit,false,p);return crossStep(p,dt);}
    const rate=dt*1.943/Math.max(1,Math.hypot(sx,sz));
    if(Math.abs(sx)+Math.abs(sz)>.06)look=null;
    if(look){
      // Sit only after reaching the correct row. On the way back to the
      // aisle, stay in that same row until the armrest is clear.
      look.t=reduce?1:Math.min(1,look.t+dt/look.duration);
      const along=look.seat?smooth(0,.52,look.t):smooth(.415,1,look.t);
      const across=look.seat?smooth(.49,1,look.t):smooth(0,.43,look.t);
      u=mix(look.start.u,look.u,along);v=mix(look.start.v,look.v,across);
      seated=mix(look.start.seated,look.seat,across);
      if(!look.free){
        const ease=smooth(0,.918,look.t);
        yaw=turn(look.start.yaw,look.yaw,ease);
        pitch=mix(look.start.pitch,look.pitch,ease);
      }
      if(look.t===1)look=null;
    }else{
      if(Math.abs(sx)+Math.abs(sz)>.06&&seated>.001){
        const to=Math.max(0,seated-dt*2.164);
        v*=to/seated;seated=to;
      }
      if(seated<.012){
        u=clamp(u+rate*(sx*Math.cos(yaw)-sz*Math.sin(yaw)),aisleEnd,aisleFront);
        v=clamp(v+rate*(sx*Math.sin(yaw)+sz*Math.cos(yaw)),-.212,.212);
      }
    }
    const q=position();
    return {x:q.x,z:q.z,yaw:yaw-angle,pitch};
  }
  function changeView(yaw,pitch,resetView=false){
    if(!state.riding)return;
    const byWindow=!resetView&&(guided||(look?!look.seat:seated<.35));
    const mid=centre(coachAt(u));
    look=byWindow?{u:mid+(u>mid?1.312:-1.312),v:.841,yaw:Math.PI,pitch:guided?-.19:-.075,seat:1}:
      {u:guided?0:mid-1.982,v:0,yaw:guided?Math.PI:half,pitch:-.074,seat:0};
    look.start={u,v,seated,yaw:yaw+angle,pitch};
    look.t=0;look.duration=guided?1.86:.764+Math.abs(look.u-u)*.221;
  }
  return {
    update,reset,request,cancel,changeView,guideEast,stopGuide,
    get guided(){return guided;},
    get interrupted(){return interrupted;},
    get waiting(){return waiting>=0;},
    get approaching(){return order>=0;},
    get height(){return height;},
    get coachLabel(){return names[state.coach];},
    get crossing(){return crossing;},
    interrupt(){if(look)look.free=true;},
    canBoard:place=>!!mode(place),
    hitsEntrance(place,{origin,direction}){
      const index=stationIndex.get(place),s=stations[index];
      if(!s||!opened(state,index))return false;
      const d=direction.x*s.sin+direction.z*s.cos;
      if(d>=-.01)return false;
      const t=(1.5-((origin.x-s.x)*s.sin+(origin.z-s.z)*s.cos))/d;
      return t>0&&t<4.4&&Math.abs((origin.x-s.x+t*direction.x)*s.cos-
        (origin.z-s.z+t*direction.z)*s.sin)<.688&&Math.abs(origin.y+t*direction.y-s.deck-1)<1.02;
    },
    action(place){
      const a=mode(place);
      if(a==='board')return !state.wound?'启动列车并候车':opened(state,stationIndex.get(place))?'上车':'候车上车';
      if(a==='leave')return '下车 · '+stations[state.atStation].name;
      if(a==='reserve')return state.atStation>=0&&state.dwell>1.31?'本站下车':'下一站下车';
      if(a==='cancel')return waiting>=0?'取消候车':'取消下车';
      return '';
    },
    tourLabel(){return (look?look.seat:seated>.35)?'看车厢':'看窗外';},
    description(){
      if(crossing)return crossing.boarding?'登上湖畔快车':Math.abs(u)>2?'正返回车门':'走下列车';
      if(guided)return state.riding?'湖畔快车 · 前往东站':'果园西站 · 候车';
      if(!state.riding)return '';
      const i=state.atStation,station=i<0?stations[nextStop(state.track).index]:stations[i];
      return (exit>=0?'预约下车':i>=0?names[state.coach]:'前方到站')+' · '+station.name;
    }
  };
}
