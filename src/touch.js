import {clamp} from './math.js';

export function thumbstick(stick,start){
  const nub=stick.querySelector('i');
  let id=null;
  function reset(){
    id=null;pad.x=pad.y=0;
    stick.classList.remove('held');nub.style.transform='';
  }
  function move(e){
    if(id!==e.pointerId)return;
    const r=stick.getBoundingClientRect(),radius=r.width*.33;
    const x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius;
    const length=Math.max(1,Math.hypot(x,y));
    pad.x=x/length;pad.y=y/length;
    nub.style.transform='translate('+pad.x*radius+'px,'+pad.y*radius+'px)';
  }
  stick.onpointerdown=e=>{
    if(id!==null||start()===false)return;
    id=e.pointerId;stick.setPointerCapture(id);
    stick.classList.add('held');move(e);
  };
  stick.onpointermove=move;
  stick.onlostpointercapture=e=>{if(e.pointerId===id)reset();};
  const pad={x:0,y:0,reset,get active(){return id!==null;}};
  return pad;
}

// All pointing devices use the same projection, including both views of
// the desk. A finger keeps its original drum even if it strays off the band.
export function gestures(canvas,dials,view){
  const touches=new Map();
  let wheel=null;
  let pinch=null,lastTap=null,rocking=null,multiple=false;
  const ndc=e=>({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2});
  function preparePinch(){
    pinch=touches.size===2&&!view.inside()?view.zooming.startPinch(...touches.values()):null;
  }
  function clear(){
    touches.clear();
    lastTap=rocking=wheel=pinch=null;multiple=false;
    dials.cancel();
    canvas.style.cursor='';
  }
  // Two deliberate horizontal reversals distinguish shaking from a turn.
  function gesture(e){
    const r=rocking;
    if(!r||!view.canShake())return;
    const dx=e.clientX-r.x;
    const threshold=clamp(innerWidth*.071,28,64);
    if(e.timeStamp-r.start>796){
      r.start=e.timeStamp;r.legs=r.span=r.dir=0;
      r.x=e.clientX;r.y=e.clientY;r.restore=view.save();
      return;
    }
    if(Math.abs(dx)<threshold||Math.abs(dx)<Math.abs(e.clientY-r.y)*.79)return;
    if(Math.sign(dx)!==r.dir){r.legs++;r.dir=Math.sign(dx);}
    r.span+=Math.abs(dx);
    r.x=e.clientX;r.y=e.clientY;
    if(r.legs===3){
      const rate=1000*r.span/(threshold*Math.max(150,e.timeStamp-r.start));
      r.restore();
      view.shake(r.dir,clamp(.49+.041*rate,.66,1.32));
    }
  }
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(view.busy()||e.button!==0)return;
    if(view.press?.())return;
    wheel=null;
    if(!view.inside())view.zooming.stop();
    canvas.setPointerCapture(e.pointerId);
    const hit=view.hit(ndc(e)),x=e.clientX,y=e.clientY;
    touches.set(e.pointerId,{x,y,sx:x,sy:y,start:e.timeStamp,hit});
    if(touches.size>1){
      dials.cancel();
      multiple=true;preparePinch();lastTap=rocking=null;
    }else if(hit?.kind==='dial'){
      lastTap=null;dials.begin(hit,e);canvas.style.cursor='ew-resize';
    }else if(hit?.kind==='glass'){
      rocking={x,y,start:e.timeStamp,dir:0,legs:0,span:0,restore:view.save()};
    }
  };
  canvas.onpointermove=e=>{
    const g=touches.get(e.pointerId);
    if(!g){
      if(e.pointerType==='mouse'&&!view.busy()&&!touches.size){
        if(!view.inside())view.zooming.edge(e);
        canvas.style.cursor=view.hit(ndc(e))?.kind==='dial'?'ew-resize':'';
      }
      return;
    }
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    g.x=e.clientX;g.y=e.clientY;
    if(dials.active){dials.move(e);return;}
    if(multiple){pinch?.();return;}
    if(rocking?.legs===3)return;
    if(!g.drag&&Math.hypot(g.x-g.sx,g.y-g.sy)<5)return;
    view.turn(g.drag?dx:g.x-g.sx,g.drag?dy:g.y-g.sy);
    g.drag=true;lastTap=null;gesture(e);
  };
  canvas.onpointercancel=clear;
  canvas.onlostpointercapture=e=>{if(touches.has(e.pointerId))clear();};
  canvas.onpointerup=e=>{
    const g=touches.get(e.pointerId);
    if(!g)return;
    touches.delete(e.pointerId);
    if(dials.active){dials.release(e);canvas.style.cursor='';return;}
    if(multiple){preparePinch();if(!touches.size)multiple=false;return;}
    rocking=null;
    if(g.drag||view.busy()||Math.hypot(g.sx-e.clientX,g.sy-e.clientY)>7)return;
    const pt=ndc(e),hit=view.hit(pt);
    if(hit?.kind!=='glass'||g.hit?.kind!=='glass'){
      lastTap=null;
      if(!g.hit&&!hit)view.tap(pt);
      return;
    }
    if(e.timeStamp-g.start>=486&&e.pointerType!=='mouse'&&view.canShake()){
      lastTap=null;view.motion.unlock();return;
    }
    const x=e.clientX,y=e.clientY,t=e.timeStamp;
    if(lastTap&&t-lastTap.t<380&&Math.hypot(lastTap.x-x,lastTap.y-y)<38){
      lastTap=null;view.enter(pt);
    }else lastTap={x,y,t};
  };
  canvas.onwheel=e=>{
    e.preventDefault();
    if(view.busy()||touches.size)return;
    lastTap=null;
    // A zoom can carry a dial under the cursor. Keep each wheel gesture
    // with the object on which it started, including trackpad momentum.
    if(!wheel||e.timeStamp-wheel.t>190||e.ctrlKey!==wheel.pinch||
       Math.hypot(e.clientX-wheel.x,e.clientY-wheel.y)>12){
      const hit=view.hit(ndc(e));
      wheel={x:e.clientX,y:e.clientY,pinch:e.ctrlKey,dial:!e.ctrlKey&&hit?.kind==='dial'?hit:null};
    }
    wheel.t=e.timeStamp;
    if(wheel.dial)dials.wheel(wheel.dial,e);
    else if(!view.inside())view.zooming.wheel(e);
  };
  addEventListener('blur',clear);
  addEventListener('resize',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  return clear;
}
