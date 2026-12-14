import {passenger} from './passenger.js';
import {waterside} from './waterside.js';
import {addresses,homeById} from './addresses.js';
import {walkingSpeed} from './tour.js';
import {townGuide} from './guide.js';
import {deskSecret,touchesCompass} from './reveal.js';
import {paceControl,tapDestination,showLocation} from './directory.js';
import {stairController} from './landings.js';
import {senseMotion} from './motion.js';
import {gestures,thumbstick} from './touch.js';
import {tracks} from './movement.js';
import {lookout} from './hillside.js';
import {T,V,PI,clamp,mix,smooth} from './atelier.js';
import {shops,street,desk,paintedOrbY,centerY,radius,tableView} from './layout.js';
import {home,framing,startingPose,shortest,orbCenter,orbSize,deskPose,addressView,arrivalView,dockEntry} from './framing.js';
import {valid,route,zone,altitude} from './paths.js';

const $=id=>document.getElementById(id);
export function controls(canvas,camera,state,dials){
  let deskTools=false;
  const preview=new URLSearchParams(location.search),startView=preview.get('view');
  const frame=framing(canvas,camera,startView);
  let x=street,z=69,yaw=0,pitch=.078,opening=0;
  let travel=0,walking=false,loop=0,focus=null,path=[],destination='',aim=null,place='',action='';
  let targetEntry,holdTime=0,guiding=false,time=0;
  const rate=paceControl();
  const held=new Set(),pad=thumbstick($('stick'),()=>{if(busy())return false;stop();});
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const secret=deskSecret(reduce);
  const ray=new T.Raycaster(),target=new V();
  const train=passenger(state,canvas,reduce),stairs=stairController(state,reduce);
  const guide=townGuide(state,train);
  const lake=waterside(state,canvas,camera,reduce,touch);
  const transitioning=()=>!!state.crossing||lake.busy||loop>0||travel!==(walking?1:0);
  const busy=()=>stairs.locked||transitioning();
  const distanceTo=(u,v)=>Math.hypot(x-u,z-v);
  function release(){
    if(guiding&&place==='study')deskTools=true;
    guide.stop();
    guiding=false;path=[];destination='';aim=null;holdTime=0;
  }
  function stop(){
    train.cancel();release();held.clear();pad.reset();
  }
  function startTour(){
    stop();clear();
    guiding=true;action='';
    if(secret.found){guide.reset();secret.close();}
    if(state.level&&!state.onStairs)stairs.begin(homeById.get(place),0,{x,z,yaw,pitch},true);
  }
  const film=()=>document.body.classList.contains('film');
  const canShake=()=>film()&&!busy()&&(!walking||secret.ready&&document.body.classList.contains('at-desk'));
  function shake(direction=0,force=1){
    if(!canShake())return;
    state.shakes++;
    state.shakeImpulse=(direction||(state.shakes%2?1:-1))*force;
    state.shakeBearing=walking?home.heading+Math.atan2(x-desk.x,z-desk.z)-tableView.heading(camera.aspect):frame.heading;
    $('motionMessage').textContent='';
  }
  const motion=senseMotion($('motionMessage'),shake);
  function change(i,n){
    const button=$(i?'weather':'time'),track=tracks[i];
    button.querySelector('span').textContent=track.labels[n];
    button.querySelector('use').setAttribute('href','#'+track.symbols[n]);
  }
  dials.onChange=change;
  function labels(){
    orbCenter.y=film()?desk.y:paintedOrbY;
    document.body.classList.toggle('walking',walking);
    document.body.classList.remove('at-desk');
    deskTools=false;
    if(!walking){
      $('pace').hidden=true;document.body.classList.remove('guiding');
      $('stairs').hidden=true;action='';$('action').hidden=true;$('action').textContent='';
    }
    $('hint').textContent=walking?'':
      touch?'拖动旋转 · 双指缩放 · 双击玻璃入镇':'拖动旋转 · 滚轮缩放 · 双击玻璃入镇';
  }
  let deskView=deskPose();
  function resize(w,h){
    const last=deskView;
    deskView=deskPose(w/h,h);
    if(guiding)guide.resize();
    if(!guiding&&walking&&place==='study'&&!busy()&&distanceTo(last.x,last.z)<.012&&Math.abs(shortest(last.yaw-yaw))<.02){
      ({x,z,yaw,pitch}=deskView);
    }
    frame.resize(w,h);
  }
  function toggle(entry){
    if(busy())return;
    stop();clear();
    frame.zooming.stop();
    const y=lake.camera?.y??train.height??state.onStairs?.y??(state.level?stairs.height():altitude(x,z));
    const enclosed=state.riding||!!state.upstairs;
    walking=!walking;
    stairs.reset();train.reset();guide.reset();secret.reset();
    if(walking){
      targetEntry=entry?addressView(entry):dockEntry;
      ({x,z,yaw,pitch}=targetEntry);
    }else{
      targetEntry={x,z,yaw,pitch,y,enclosed};
      if(lake.active)lake.leave();
    }
    document.body.classList.add('transition');
    labels();
  }
  function guideTo(id,end=id==='study'?deskView:addresses.find(p=>p.id===id)){
    if(!end||busy()||state.level||state.onStairs)return;
    stop();
    path=route({x,z},end);
    if(!path.length){$('hint').textContent='这里走不通，试试挪到路中央';holdTime=2;return;}
    destination=id;
  }
  function activate(side=0){
    if(!walking||busy()||guiding)return;
    if(lake.active||action==='fish'||action==='board'){
      stop();clear();
      lake.actionAt(lake.active?'':action,{x,z,yaw,pitch},side);
      action='';
      return;
    }
    if(!action)return;
    if(action==='train'){
      held.clear();pad.reset();aim=null;
      train.request(place,{x,z,yaw,pitch},guideTo);
      return;
    }
    stop();
    if(action==='cafe')state.lamps=!state.lamps;
    if(action==='square')state.flight=0;
    if(action==='clock')state.wound=!state.wound;
    if(action==='study'){
      if(!secret.ready)return;
      loop=.0001;focus={position:camera.position.clone(),yaw,pitch};
      document.body.classList.add('transition','entering-orb');
      clear();
    }
  }
  function reset(){
    if(busy())return;
    if(lake.active){lake.resetLook();return;}
    stop();
    if(!walking){frame.reset();return;}
    deskTools=false;
    if(state.riding){train.changeView(yaw,pitch,true);return;}
    if(state.onStairs){yaw=state.onStairs.yaw;pitch=state.onStairs.pitch;return;}
    if(homeById.has(place)){yaw=-homeById.get(place).yaw;pitch=-.063;return;}
    if(place==='lookout'){yaw=lookout.yaw;pitch=lookout.pitch;return;}
    const shop=shops.find(s=>s.id===place);
    yaw=shop?shop.sign*PI/2:place==='study'?Math.atan2(desk.x-x,z-desk.z):0;
    pitch=place==='study'?-Math.atan(.36/distanceTo(desk.x,desk.z)):.085;
  }
  $('time').onclick=()=>dials.set(0,state.phase+1);
  $('weather').onclick=()=>dials.set(1,state.climate+1);
  $('outside').onclick=()=>toggle();$('resetView').onclick=reset;
  // Time a strike on contact. A long press must not cast again on release.
  $('action').onpointerdown=e=>{
    if(state.fishing&&!e.currentTarget.disabled&&e.button===0)activate();
  };
  $('action').onclick=e=>{if(!state.fishing||!e.detail)activate();};
  function climb(level){
    if(busy()||!walking||state.onStairs)return;
    const h=homeById.get(place);
    if(!h||level===state.level||level<0||level>=h.levels)return;
    stop();clear();
    stairs.begin(h,level,{x,z,yaw,pitch});
    $('stairs').hidden=true;$('action').hidden=true;
    $('hint').textContent=level>state.level?'沿旋梯上楼':'沿旋梯下楼';
  }
  $('up').onclick=()=>climb(state.level+1);
  $('down').onclick=()=>climb(state.level-1);
  $('coachView').onclick=()=>{if(!busy()&&!guiding)train.changeView(yaw,pitch);};
  $('guide').onclick=()=>{
    if(guiding){stop();return;}
    if(!walking||busy())return;
    if(lake.active){clear();lake.changeView();return;}
    if(state.riding&&!train.interrupted){train.changeView(yaw,pitch);return;}
    if(path.length){stop();return;}
    startTour();
  };
  addEventListener('blur',()=>{held.clear();pad.reset();state.boat.stop();});
  addEventListener('keydown',e=>{
    if(guiding&&state.crossing&&e.code==='Escape'){stop();return;}
    if(busy()||dials.active||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.target===$('speed')&&e.code!=='Escape'&&!/^Key[WASD]$/.test(e.code))return;
    if(!walking&&frame.zooming.key(e))return;
    if(!walking&&e.code==='Escape'){frame.zooming.stop();reset();return;}
    if(e.target===$('zoom'))return;
    if((!walking||action==='study')&&!e.target.closest('a,button')){
      if(e.code==='Enter'&&!e.repeat){if(walking)activate();else toggle();return;}
      if(e.code==='KeyT'||e.code==='KeyR'){
        dials.advance(e.code==='KeyT'?0:1,e.shiftKey?-1:1);return;
      }
      if(!walking&&e.code==='Home'){reset();return;}
    }
    if(e.code==='Space'&&canShake()&&!e.target.closest('a,button')){
      if(!e.repeat)shake();
      e.preventDefault();return;
    }
    if(!walking)return;
    if(state.fishing){
      if(e.code==='Escape')lake.finish();
      if(e.code==='KeyE'||e.code==='Space'&&!e.target.closest('a,#guide')){
        if(!e.repeat)activate();
        e.preventDefault();
      }
      return;
    }
    if(state.boat.aboard&&e.code==='KeyV'&&!e.repeat){$('guide').click();return;}
    if(e.code==='Escape'){
      if(e.repeat)return;
      if(guiding||path.length||train.waiting)stop();else toggle();
    }
    if(e.code==='KeyE'&&!e.repeat)activate();
    if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){
      if(train.approaching||train.waiting)train.cancel();
      release();held.add(e.code);e.preventDefault();
    }
  });
  addEventListener('keyup',e=>held.delete(e.code));
  function tapInside(){
    if(state.riding||lake.active)return;
    if(state.onStairs){if(guiding)stop();return;}
    if(!guiding&&place==='study'&&!secret.found&&touchesCompass(ray.ray)){
      stop();guide.reset();deskTools=false;secret.open();
      aim={yaw:Math.atan2(desk.x-x,z-desk.z),pitch:-Math.atan(.36/distanceTo(desk.x,desk.z))};
      return;
    }
    if(action==='train'&&!train.waiting&&train.hitsEntrance(place,ray.ray)){
      activate();return;
    }
    const side=lake.hit(ray.ray,action);
    if(side){activate(side);return;}
    const hit=tapDestination(ray.ray,place,state.level,target);
    if(!hit)return;
    if(hit.floor!=null)return climb(hit.floor);
    if(hit.id)return guideTo(hit.id);
    if(state.level&&!stairs.supports(hit.x,hit.z))return;
    stop();path=state.level?[hit]:route({x,z},hit);
  }
  const clear=gestures(canvas,dials,{
    // A floor change owns the walk, but the visitor can still look around.
    busy:transitioning,canShake,shake,motion,inside:()=>walking,zooming:frame.zooming,
    press(){
      if(!state.fishing)return false;
      lake.pullLine();return true;
    },
    hit(pt){
      if(walking&&(place!=='study'||guiding||!secret.ready))return null;
      if(film())return dials.hit(pt);
      ray.setFromCamera(pt,camera);
      const center=walking?orbCenter:target.set(0,centerY,0);
      return ray.ray.distanceToPoint(center)<(walking?orbSize*.5:radius)?{kind:'glass'}:null;
    },
    save(){
      const restore=frame.save(),c=yaw,d=pitch;
      return ()=>{restore();yaw=c;pitch=d;};
    },
    turn(dx,dy){
      if(walking){
        if(lake.active){lake.look(dx,dy);return;}
        yaw+=dx*.005;pitch=clamp(pitch-dy*.005,-1.36,1.36);
        train.interrupt();if(train.approaching)train.cancel();
        deskTools=false;release();
      }else{
        frame.turn(dx,dy);
      }
    },
    enter(pt){
      if(!walking)toggle(lake.fromGlobe(pt,time)??frame.landing(pt));
      else if(action==='study')activate();
      else if(place==='study')guideTo('study');
    },
    tap(pt){
      if(!walking){
        frame.reset();
      }else if(action==='study'&&document.body.classList.contains('at-desk')){
        if(secret.ready)deskTools=true;
      }else{
        ray.setFromCamera(pt,camera);tapInside();
      }
    }
  });
  function move(dt){
    const down=(a,b)=>Number(held.has(a)||held.has(b));
    const sx=pad.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
    const sz=pad.y+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
    if(lake.active){
      ({x,z,yaw,pitch}=lake.update(dt,sx,sz,time));
      if(!lake.active){place=zone(x,z);locationLabel(dt);}
      return;
    }
    if(state.onStairs){
      const drive=stairs.locked?1:guiding?rate():clamp(Math.abs(sz)>=Math.abs(sx)?-sz:sx,-1,1);
      const p=stairs.advance(dt,yaw,pitch,drive);
      ({x,z,yaw,pitch}=p);
      // The last sample is the free camera's first pose. Do not spend
      // this frame twice, or start another turn when unlocking the room.
      if(!state.onStairs)place=state.upstairs||zone(x,z);
      if(!stairs.locked)locationLabel(dt);
      return;
    }
    if(guiding){
      let pose;
      try{pose=guide.step({x,z,yaw,pitch},deskView,dt,rate());}
      catch(error){
        // A changed street must not stop rendering or lock the controls.
        console.error(error);stop();
        $('hint').textContent='游览路线中断，仍可自由行走';holdTime=3;
        locationLabel(dt);return;
      }
      if(pose){
        ({x,z,yaw,pitch}=pose);
        if(pose.finished){
          // Leave the camera on the tabletop. Entering the next world
          // is always a separate, deliberate action by the visitor.
          stop();deskTools=false;secret.open();
        }
      }else{
        stop();$('hint').textContent='这里接不上游览路线，请先走到路中间';holdTime=2;
      }
    }else{
      walk(dt,sx,sz);
    }
    place=state.riding?'train':state.upstairs||zone(x,z);
    locationLabel(dt);
  }
  function walk(dt,sx,sz){
    const rail=train.update({x,z,yaw,pitch},dt,sx,sz,!path.length);
    if(rail){
      ({x,z,yaw,pitch}=rail);
      aim=null;
      if(state.crossing)return;
    }
    const speed=rail?0:walkingSpeed*dt/Math.max(1,Math.hypot(sx,sz));
    let dx=(sx*Math.cos(yaw)-sz*Math.sin(yaw))*speed,dz=(sx*Math.sin(yaw)+sz*Math.cos(yaw))*speed;
    if(path.length){
      const end=path[0],a=end.x-x,b=end.z-z,dist=Math.hypot(a,b);
      const step=Math.min(1,dt*(destination?8.3:5.2)/Math.max(.0001,dist));
      dx=a*step;dz=b*step;
      if(destination&&dist>.06){
        yaw+=shortest(Math.atan2(a,-b)-yaw)*Math.min(1,dt*6.8);
        const incline=(altitude(x+dx,z+dz)-altitude(x,z))/Math.max(.001,Math.hypot(dx,dz));
        pitch=mix(pitch,.046+.69*Math.atan(incline),Math.min(1,dt*4.5));
      }
      if(step>=1){
        path.shift();
        if(!path.length&&destination){
          aim=arrivalView(destination,end);
          destination='';
        }
      }
    }
    if(aim){
      yaw+=shortest(aim.yaw-yaw)*Math.min(1,dt*7);
      pitch=mix(pitch,aim.pitch,Math.min(1,dt*7));
      if(Math.abs(shortest(aim.yaw-yaw))+Math.abs(aim.pitch-pitch)<.001)aim=null;
    }
    const supports=state.level?stairs.supports:valid;
    if(rail||supports(x+dx,z+dz)){x+=dx;z+=dz;}
    else if(path.length)stop();
    else{
      if(supports(x+dx,z))x+=dx;
      if(supports(x,z+dz))z+=dz;
    }
  }
  function locationLabel(dt){
    holdTime-=dt;
    secret.update(dt,{x,z});
    action=showLocation(state,train,{x,z,yaw,place,destination,guiding,found:secret.found,moving:guiding||path.length>0,touch,holdHint:holdTime>0});
    if(action!=='study')deskTools=false;
    const atDesk=action==='study'&&!deskTools&&Math.abs(shortest(yaw-Math.atan2(desk.x-x,z-desk.z)))<.72
      &&pitch>-.81&&pitch<.37&&!pad.active;
    document.body.classList.toggle('at-desk',atDesk);
  }
  function enterOrb(dt){
    loop=clamp(loop+(reduce?1:dt/1.78),0,1);
    frame.approach(loop,focus);
    if(loop<1)return true;
    frame.reset();walking=false;travel=loop=0;focus=null;place='';
    document.body.classList.remove('transition','entering-orb');
    toggle();
    return false;
  }
  function update(dt,t){
    time=t;
    if(!walking&&travel===0)frame.zooming.advance(dt);
    motion.update(canShake()&&!dials.active);
    if(loop>0){
      // Keep the eye in the study. Start preparing the known landing once
      // the desk lens has settled, before switching to the outside view.
      if(enterOrb(dt))return {travel:1,opening,x,z,loop,reveal:1,preparing:loop>.21?dockEntry:null};
      dt=0; // Match the mounted globe for one frame before crossing the glass.
    }
    if(walking?travel<1:travel>0){
      travel=clamp(travel+(walking?1:-1)*(reduce?1:dt/2.29),0,1);
      if(travel===(walking?1:0)){canvas.style.opacity='';document.body.classList.remove('transition');}
    }
    if(travel===1)move(dt);
    const near=travel>.7&&Math.abs(x-street)<6&&Math.abs(z+31)<7.3;
    opening=clamp(opening+(near?1:-1)*dt*1.83,0,1);

    const y=lake.camera?.y??train.height??state.onStairs?.y??(state.level?stairs.height():undefined);
    frame.place(walking,travel,targetEntry,x,z,yaw,pitch,y,lake.camera?.fov);
    // The ground-floor walking map does not include the stairwell.
    const house=travel===1&&!lake.active&&homeById.has(place)?place:'';
    return {travel:smooth(.41,.82,travel),arriving:walking&&travel<1,deskTurn:frame.deskTurn,opening,x,z,house,loop,riding:state.riding,
      fishing:!!state.fishing,aboard:state.boat.aboard,reveal:secret.lift};
  }
  if(preview.get('look')!=='painted'&&startView!=='base'){
    const hour=preview.get('hour')||(startView==='watch'?'dusk':'day');
    dials.set(0,hour==='moon'?2:hour==='dusk'?1:0);
    const weather=preview.get('weather');
    if(weather==='rain'||weather==='snow')dials.set(1,weather==='rain'?1:2);
    state.lamps=preview.get('lights')==='on';
    // Start upstream of the tunnel. Keep the normal timetable and speed.
    if(startView==='viaduct')state.track=271;
    const start=startingPose(startView);
    if(start){
      toggle(start);travel=1;
      // This address starts between the leaves of the open doorway.
      if(startView==='library')opening=1;
      // The existing study inspection link starts at the precise end pose.
      if(startView==='study')secret.open(true);
      document.body.classList.remove('transition');
    }
  }
  labels();return {resize,update,labels};
}
