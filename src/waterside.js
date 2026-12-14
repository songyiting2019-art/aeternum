import {V,clamp,smooth,mix} from './atelier.js';
import {decks} from './districts.js';
import {berths,boatView,sailingRadius} from './sailing.js';
import {startCast,advanceCast,pull,settled,tacklePose,fishingView} from './fishing.js';
import {altitude} from './paths.js';
import {shortest,walkingFov} from './framing.js';

const $=id=>document.getElementById(id);
const message={early:'提早了',late:'鱼儿跑了',caught:'钓上了！'};
const point=new V();
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};

export function dockAction(boat,place,x,z,yaw){
  const dock=berths.findIndex(q=>q.id===place);
  if(dock<0)return '';
  // Turning to face the boat from the starting point is enough to board.
  // Leave the first view up the street free of prompts.
  const near=boat.moored===dock&&Math.cos(yaw-Math.atan2(boat.x-x,z-boat.z))>.44;
  if(z<(dock?decks[1].z+3.8:70.32)&&!near)return '';
  return boat.moored===dock?'上船':boat.moored===-1?'回到船上':'';
}

// Select the mast, sail or hull on the glass. The tolerance is measured
// in CSS pixels to keep a miniature boat usable on a narrow phone.
function onGlass(boat,pt,camera){
  camera.updateMatrixWorld();
  const dx=Math.sin(boat.angle),dz=Math.cos(boat.angle);
  for(const [h,length] of [[1.1,5],[3.2,4],[5,3.1],[7,2.4],[9,1.4],[11,.67],[13,.3]]){
    for(let s=-1;s<=1;s+=.5){
      point.set(boat.x+dx*length*s,h,boat.z+dz*length*s).project(camera);
      if(Math.hypot((pt.x-point.x)*innerWidth,(pt.y-point.y)*innerHeight)<30)return true;
    }
  }
  return false;
}

function blendCamera(from,to,u){
  return {x:mix(from.x,to.x,u),z:mix(from.z,to.z,u),
    y:mix(from.y,to.y,u),pitch:mix(from.pitch,to.pitch,u),
    yaw:from.yaw+shortest(to.yaw-from.yaw)*u,
    fov:mix(from.fov,to.fov,u)};
}

export function waterside(state,canvas,camera,reduce,touch){
  const {boat}=state,look={yaw:0,pitch:0};
  const action=$('action'),hint=$('hint'),guide=$('guide'),title=$('place');
  const icon=guide.querySelector('use'),label=guide.querySelector('span');
  let cut=null,zoom=null,saved=null,pose=null,time=0;
  state.fishing=null;
  function layout(mode){
    document.body.classList.toggle('fishing',mode==='fish');
    document.body.classList.toggle('sailing',mode==='boat');
    $('stick').setAttribute('aria-label',mode==='boat'?'驾驶帆船':'移动摇杆');
    if(!mode){
      action.disabled=false;
      hint.removeAttribute('role');
      hint.removeAttribute('data-result');
      pose=null;
    }
  }
  function hud(){
    const cast=state.fishing;
    let button,detail,secondary,glyph,where;
    if(cast){
      const done=settled(cast);
      where=decks[0].name;
      button=done?'再钓一次':'提竿';
      secondary='收竿';glyph='stop';
      detail=done?message[cast.phase]:cast.phase==='bite'?'咬钩了！':
        touch?'浮漂沉下时，轻点水面提竿':'浮漂沉下时，点击水面或按空格提竿';
      const mark=done?cast.phase:cast.phase==='bite'?'bite':'';
      if(hint.dataset.result!==mark)hint.dataset.result=mark;
      const disabled=!!zoom||done&&cast.since<.62;
      if(action.disabled!==disabled)action.disabled=disabled;
    }else if(boat.aboard){
      const port=berths[boat.dockAt()];
      const edge=Math.hypot(boat.x,boat.z)>sailingRadius-3;
      where=port?port.name+'旁':edge?'湖边 · 请转向':boat.blocked?'请转向或倒船':'湖上帆船';
      button=port?'下船':'';
      secondary=boat.first?'船尾视角':'船头视角';glyph='look';
      detail=!port&&Math.abs(boat.speed)<.42?'靠近栈桥或月湾水榭可以下船':'';
      if(action.disabled)action.disabled=false;
    }else return;
    set(title,where);set(hint,detail);set(action,button);
    if(action.hidden===!!button)action.hidden=!button;
    if(label.textContent!==secondary){
      set(label,secondary);
      icon.setAttribute('href','#'+glyph);
    }
  }
  function resetLook(){look.yaw=look.pitch=0;}
  const aboard=()=>boatView(boat,look,time,state.climate===1,camera.aspect,reduce);
  function board(){
    boat.board();resetLook();layout('boat');
    pose=aboard();
    return pose;
  }
  function leave(){
    boat.stop();boat.aboard=false;
    state.fishing=null;cut=zoom=saved=null;
    canvas.style.opacity='';
    layout('');
  }
  // A short optical cut swaps the two viewpoints at its darkest frame.
  // No character, path finding or movement of the camera across the gap.
  function change(atBlack,from,steering=false){
    cut={t:0,swap:atBlack,steering};
    pose=from;
    document.body.classList.add('lake-cut');
  }
  function fish(side,from){
    saved={...from,y:altitude(from.x,from.z),fov:camera.fov};
    state.fishing=startCast(side);
    layout('fish');
    hint.setAttribute('role','status');
    zoom={t:0,back:false};
    pose=saved;hud();
  }
  function finish(){
    if(!state.fishing||zoom)return;
    zoom={t:0,back:true,from:pose,lower:tacklePose(state.fishing.side,state.fishing).lift};
    action.disabled=true;
  }
  function pullLine(){
    const cast=state.fishing;
    if(!cast||zoom||settled(cast))return;
    pull(cast);hud();
  }
  function actionAt(id,from,side){
    if(id==='fish'){
      fish(side||Math.sign(from.x-decks[0].x)||1,from);
    }else if(id==='board'){
      change(board,from);
    }else if(state.fishing){
      if(settled(state.fishing)){
        if(state.fishing.since>=.62){
          const cast=state.fishing;
          state.fishing=startCast(cast.side);
          state.fishing.recast=tacklePose(cast.side,cast).lift;
        }
      }else pullLine();
    }else if(boat.aboard){
      const port=boat.dockAt();
      if(port<0)return;
      boat.stop();
      change(()=>{
        const shore=boat.land(port);
        layout('');
        return shore;
      },pose);
    }
    hud();
  }
  function fishingStep(dt){
    const cast=state.fishing;
    if(!zoom)advanceCast(cast,dt);
    const lift=tacklePose(cast.side,cast).lift;
    const target=fishingView(cast.side,camera.aspect,lift);
    if(!zoom)return target;
    const u=zoom.t=reduce?1:Math.min(1,zoom.t+dt/(zoom.back?.56:.78));
    const back=zoom.back;
    if(back)cast.lower=zoom.lower*(1-smooth(0,.86,u));
    saved.fov=walkingFov(camera.aspect);
    const result=back?blendCamera(zoom.from,saved,smooth(0,1,u)):blendCamera(saved,target,smooth(0,1,u));
    if(u===1){
      zoom=null;
      if(back){state.fishing=saved=null;layout('');}
    }
    return result;
  }
  function update(dt,sx,sz,t){
    time=t;
    if(cut){
      if(cut.steering){boat.step(dt,sx,sz);pose=aboard();}
      cut.t=reduce?1:Math.min(1,cut.t+dt/.396);
      if(cut.swap&&cut.t>=.5){pose=cut.swap();cut.swap=null;}
      canvas.style.opacity=String(smooth(.011,.5,Math.abs(cut.t-.5)));
      if(cut.t===1){
        cut=null;canvas.style.opacity='';
        document.body.classList.remove('lake-cut');
      }
    }else if(state.fishing)pose=fishingStep(dt);
    else{
      boat.step(dt,sx,sz);
      pose=aboard();
    }
    hud();
    return pose;
  }
  return {
    update,leave,actionAt,pullLine,finish,resetLook,
    get active(){return !!(state.fishing||boat.aboard||cut);},
    get busy(){return !!(zoom||cut);},
    get camera(){return this.active?pose:null;},
    fromGlobe(pt,t){
      if(!onGlass(boat,pt,camera))return;
      time=t;
      return board();
    },
    changeView(){
      if(state.fishing){finish();return;}
      change(()=>{
        boat.first=!boat.first;
        resetLook();return aboard();
      },pose,true);
    },
    look(dx,dy){
      look.yaw=shortest(look.yaw+dx*.005);
      look.pitch=clamp(look.pitch-dy*.005,boat.first?-.88:-.72,boat.first?1.09:.3);
    },
    hit(ray,id){
      if(id==='fish'){
        let best=Infinity,side=0;
        for(const s of [-1,1]){
          const bob=tacklePose(s);
          for(const [x,y,z] of [[3.407,1.34,7.4],[2.9,1.57,9.2],[2.41,1.88,10.75],[2.41,.07,bob.z-decks[0].z]]){
            point.set(decks[0].x+s*x,y,decks[0].z+z);
            const d=ray.distanceToPoint(point);
            if(d<.98&&d<best){best=d;side=s;}
          }
        }
        return side;
      }
      if(id==='board'&&boat.moored!==-1){
        for(const y of [1,4,7,10,12]){
          if(ray.distanceToPoint(point.set(boat.x,y,boat.z))<(y>7?2.26:4.48))return 1;
        }
      }
      return 0;
    }
  };
}
