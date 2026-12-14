import {homes,local,homeById,places} from './addresses.js';
import {altitude,valid} from './paths.js';
import {desk,shops} from './layout.js';
import {stations} from './districts.js';
import {dockAction} from './waterside.js';

// A tap belongs to a house only when the ray actually crosses the exterior
// side of its door or its sign. Aiming through a window never enters it.
function doorHit({origin,direction}){
  let best=16,id='';
  for(const h of homes){
    if(h.shop)continue;
    const {u,v}=local(h,origin.x,origin.z);
    const du=direction.x*h.cos-direction.z*h.sin,dv=direction.x*h.sin+direction.z*h.cos;
    const test=(a,b,da,db)=>{
      if(b<0||db>=-.002)return;
      const d=-b/db;
      if(d<best&&Math.abs(a+d*da)<1.08&&Math.abs(origin.y+d*direction.y-h.y-1.58)<1.58){
        best=d;id=h.id;
      }
    };
    test(u,v,du,dv);
    const bread=h.rooms[0]==='bread',panel=bread?2.01:.362;
    if(v>panel&&dv<-.002){
      const d=(panel-v)/dv,y=origin.y+d*direction.y-h.y;
      if(d<best&&Math.abs(u+d*du)<(h.name.length>5?1.64:1.36)&&Math.abs(y-(bread?3.27:3.617))<.392){
        best=d;id=h.id;
      }
    }
    if(h.wing)test(v+h.d-1.24,u*h.wing-h.w/2,dv,du*h.wing);
  }
  for(const s of stations){
    const u=(origin.x-s.x)*s.cos-(origin.z-s.z)*s.sin;
    const v=(origin.x-s.x)*s.sin+(origin.z-s.z)*s.cos-10.34;
    const dv=direction.x*s.sin+direction.z*s.cos;
    if(v<0||dv>=-.001)continue;
    const d=-v/dv;
    const x=Math.abs(u+d*(direction.x*s.cos-direction.z*s.sin));
    const y=origin.y+d*direction.y-s.deck;
    if(d<best&&x<4.42&&y>(x<1.96?-1.26:0)&&y<6.518-.529*x){
      best=d;id=s.id;
    }
  }
  return id;
}

// Resolve a tap once. A stair, a marked entrance and the ground behind
// them can overlap on screen but must never start two walks.
export function tapDestination(ray,place,level,target){
  const {origin,direction}=ray,{x,z}=origin;
  const building=homeById.get(place);
  if(building&&building.levels>1){
    const a=local(building,x,z),v=local(building,x+direction.x,z+direction.z);
    const du=v.u-a.u,dv=v.v-a.v,step=building.stair;
    const d=((step.x-a.u)*du+(step.z-a.v)*dv)/(du*du+dv*dv);
    if(d>0&&Math.hypot(a.u+du*d-step.x,a.v+dv*d-step.z)<1.21&&
        Math.abs(direction.y*d+.167)<1.7){
      // At an intermediate landing a tap on the low treads leads down.
      // Measure height at the stair, independent of tap distance or FOV.
      const up=!level||level<building.levels-1&&direction.y*d>-.952;
      return {floor:level+(up?1:-1)};
    }
  }
  if(level){
    if(direction.y>-.076)return;
    const p=ray.at(-1.65/direction.y,target);
    return {x:p.x,z:p.z};
  }
  if(!building){const id=doorHit(ray);if(id)return {id};}
  if(place==='lane'||place==='quay'){
    for(const s of shops){
      const d=(s.x-origin.x)/direction.x;
      if(d>0&&d<29&&Math.abs(origin.z+d*direction.z-s.z)<5.2&&Math.abs(origin.y+d*direction.y-s.y-2.6)<2.74){
        return {id:s.id};
      }
    }
  }
  if(direction.y>=-.018)return;
  for(let d=.5;d<108;d+=.12){
    const p=ray.at(d,target);
    if(p.y<=altitude(p.x,p.z)&&valid(p.x,p.z))return {x:p.x,z:p.z};
  }
}

const $=id=>document.getElementById(id);
export function paceControl(){
  const speed=$('speed'),label=$('pace').querySelector('output');
  let rate=1;
  function update(){
    rate=speed.valueAsNumber;
    label.value=rate+'×';
    speed.setAttribute('aria-valuetext',rate+' 倍');
    speed.style.setProperty('--progress',100*(rate-speed.min)/(speed.max-speed.min)+'%');
  }
  speed.oninput=update;
  update();
  return ()=>rate;
}

export function showLocation(state,train,{x,z,yaw,place,destination,moving,guiding,found,touch,holdHint}){
  const desc=train.description()||places[place]+(state.onStairs?' · 旋梯':state.level?' · '+(state.level+1)+' 楼':'');
  if($('place').textContent!==desc)$('place').textContent=desc;
  const tourText=moving?'停下':state.riding&&!train.interrupted?train.tourLabel():'带路';
  const button=$('guide');
  if(button.lastElementChild.textContent!==tourText){
    button.lastElementChild.textContent=tourText;
    button.querySelector('use').setAttribute('href',moving?'#stop':'#walk');
  }
  const showPace=!$('pace').hidden;
  if(showPace!==guiding){
    $('pace').hidden=!guiding;
    document.body.classList.toggle('guiding',guiding);
  }
  const ready=!moving&&!state.onStairs&&!state.crossing;
  const seat=$('coachView');
  const canLook=ready&&state.riding&&train.interrupted;
  if(seat.hidden===canLook)seat.hidden=!canLook;
  if(!seat.hidden&&seat.textContent!==train.tourLabel())seat.textContent=train.tourLabel();
  const pace=$('pace').querySelector('label'),unit=train.guided?'速度':'步速';
  if(pace.textContent!==unit){
    pace.textContent=unit;
    $('speed').setAttribute('aria-label','带路'+unit);
  }
  const building=homeById.get(place);
  const canClimb=ready&&building?.levels>1&&local(building,x,z).v<-.7;
  $('stairs').hidden=!canClimb;
  $('up').hidden=!canClimb||state.level>=building.levels-1;
  $('down').hidden=!canClimb||!state.level;
  let action='',label='';
  if(ready&&!state.level){
    const afloat=dockAction(state.boat,place,x,z,yaw);
    if(afloat){
      action='board';label=afloat;
    }else if(place==='willowDeck'){
      action='fish';label='钓鱼';
    }else if(train.canBoard(place)){
      action='train';label=train.action(place);
    }else if(place==='cafe'){
      action=place;label=state.lamps?'熄灭灯串':'点亮灯串';
    }else if(place==='clock'){
      action=place;label=state.wound?'暂停列车':'上紧发条';
    }else if(place==='square'&&Math.hypot(x-22,z-42)<12&&state.flight>=19){
      action=place;label='放飞白鸽';
    }else if(found&&place==='study'&&Math.hypot(x-desk.x,z-desk.z)<5){
      action=place;
    }
  }
  if($('action').textContent!==label)$('action').textContent=label;
  $('action').hidden=!label;
  if(!holdHint){
    let hint='';
    if(guiding||state.crossing)hint='';
    else if(state.onStairs)hint=touch?'摇杆向前下楼 · 向后上楼':'W 下楼 · S 上楼 · 拖动环顾';
    else if(train.waiting)hint='请在站台候车 · 车门开启后自动上车';
    else if(state.riding)hint=train.coachLabel;
    else if(destination)hint=train.approaching?'正前往站台':'正走向'+places[destination];
    if($('hint').textContent!==hint)$('hint').textContent=hint;
  }
  return action;
}
