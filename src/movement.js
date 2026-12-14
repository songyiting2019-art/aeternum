import {T,V,TAU,clamp} from './atelier.js';
import {centerY,shellRadius,mountDrop} from './globe-size.js';
import {clockwork} from './chimes.js';

export const pitch=TAU/9,bandRadius=57.61;
export const tracks=[
  {key:'phase',y:-12.48,symbols:['sun','dusk','moon'],labels:['白昼','黄昏','月夜']},
  {key:'climate',y:-24.73,symbols:['fair','rain','snow'],labels:['晴朗','落雨','飘雪']}
];
const cycle=n=>((n%3)+3)%3;
const glass=new T.Sphere(new V(0,centerY,0),shellRadius);
const pointer=new T.Raycaster(),local=new T.Ray(),inverse=new T.Matrix4(),v=new V();

// Keep the actual camera used to draw the desk. The town camera alone
// knows nothing about the off-axis lens, its rocking, or the second desk.
function pick(eye,enclosure,base,pt){
  pointer.setFromCamera(pt,eye);
  const from=object=>local.copy(pointer.ray).applyMatrix4(inverse.copy(object.matrixWorld).invert());
  if(from(enclosure).intersectSphere(glass,v)&&v.y>=-4.65-mountDrop)return {kind:'glass'};
  const {origin:o,direction:d}=from(base);
  const a=d.x*d.x+d.z*d.z,b=o.x*d.x+o.z*d.z;
  const det=b*b-a*(o.x*o.x+o.z*o.z-bandRadius*bandRadius);
  if(det<0||b>=0||a<1e-10)return null;
  const near=(-b-Math.sqrt(det))/a;
  if(near<0)return null;
  local.at(near,v);
  if(v.y>-.5||v.y<-37.5)return null;
  if(v.y>-4||v.y<-33.6)return {kind:'stand'};
  const i=v.y>-18.61?0:1,angle=Math.atan2(v.x,v.z);
  const screen=a=>v.set(Math.sin(a)*bandRadius,tracks[i].y,Math.cos(a)*bandRadius)
    .applyMatrix4(base.matrixWorld).project(eye).x;
  const front=Math.atan2(o.x,o.z);
  const pixels=.25*innerWidth*Math.abs(screen(front+pitch)-screen(front-pitch));
  return {kind:'dial',i,angle,pixels:clamp(pixels,42,320)};
}

export function movement(state){
  const rings=tracks.map(({key})=>({at:state[key],goal:state[key],stop:state[key],v:0,seat:false}));
  const chime=clockwork(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let grip,eye,enclosure,mount;
  let wheelId=-1,wheelTime=-1,wheelDelta=0,lastStep=-Infinity;
  function commit(i,step){
    const {key}=tracks[i],n=cycle(step);
    rings[i].stop=step;
    if(state[key]===n)return;
    if(key==='phase'&&n===1)state.evening=0;
    state[key]=n;
    movementState.onChange?.(i,n);
  }
  function set(i,n){
    const r=rings[i];
    r.at=r.goal=n;r.v=0;r.seat=false;
    commit(i,r.at);
  }
  function display(camera,casework,stand){
    eye=camera;enclosure=casework;mount=stand;
    for(let i=0;i<rings.length;i++){
      const a=rings[i].at;
      mount.bands[i].rotation.y=-a*pitch;
      const lift=Math.min(1,Math.abs(a-Math.round(a))*6),teeth=Math.abs(Math.sin(a*Math.PI*5));
      mount.catches[i].position.y=tracks[i].y+(i?-1:1)*(5.52+.629*lift+.246*teeth);
    }
  }
  function hit(pt){
    return eye?pick(eye,enclosure,mount.base,pt):null;
  }
  function travel(i,value){
    const r=rings[i];
    // Five fine teeth per detent. A narrow dead band keeps a finger
    // trembling on the midpoint from repeatedly restarting twilight.
    if(Math.round(value*5)!==Math.round(r.at*5))chime.click(i);
    r.at=value;
    if(Math.abs(value-r.stop)>.544)commit(i,Math.round(value));
  }
  function snap(i,goal,speed=0){
    const r=rings[i];
    r.v=clamp(speed,-3.6,3.6);
    r.goal=goal;r.seat=true;
    if(reduce){
      r.at=goal;r.v=0;r.seat=false;
      commit(i,goal);chime.click(i,true);
    }
  }
  function advance(i,direction){
    chime.unlock();
    snap(i,rings[i].goal+direction);
  }
  function begin(hit,e){
    chime.unlock();
    const {i}=hit,r=rings[i];
    grip={...hit,id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,
      at:r.at,last:r.at,origin:r.goal,drag:false,evening:state.evening};
    r.v=0;r.seat=false;
  }
  function move(e){
    if(!grip||grip.id!==e.pointerId)return;
    const g=grip,r=rings[g.i],dx=e.clientX-g.x;
    if(!g.drag&&Math.hypot(dx,e.clientY-g.y)<5)return;
    g.drag=true;
    const value=g.at-dx/g.pixels,dt=e.timeStamp-g.t;
    if(dt>0)r.v=.36*r.v+.64*(value-g.last)*1000/Math.max(12,dt);
    g.last=value;g.t=e.timeStamp;
    travel(g.i,value);
  }
  function release(e){
    if(!grip||grip.id!==e.pointerId)return;
    chime.unlock();
    move(e);
    const {i,drag,angle,at,origin,t}=grip,r=rings[i];
    grip=null;
    if(!drag){
      const target=Math.round(angle/pitch+at);
      // Tapping the centre advances, either grip turns towards its sign.
      const offset=((target-origin)%9+13)%9-4;
      snap(i,origin+(offset||(angle<-.152?-1:1)));
      return;
    }
    const speed=e.timeStamp-t>88?0:r.v;
    const shift=r.at-at;
    const flick=Math.abs(shift)>.119&&Math.abs(speed)>1.57&&shift*speed>0;
    const goal=Math.round(r.at+clamp(speed*.043,-.185,.185));
    snap(i,goal===origin&&flick?origin+Math.sign(shift):goal,speed);
  }
  function cancel(){
    if(!grip)return;
    const {i,origin,evening}=grip;
    grip=null;set(i,origin);
    // A second finger may have turned a scrub into a pinch. Restore the
    // patrol to where it would have been without the cancelled change.
    if(i===0&&state.phase===1)state.evening=evening;
  }
  function wheel(hit,e){
    const {i}=hit;
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(e.timeStamp-wheelTime>166||wheelId!==i||delta*wheelDelta<0)wheelDelta=0;
    if(wheelId===i&&e.timeStamp-lastStep<145)return;
    wheelDelta+=delta*(e.deltaMode===1?28:e.deltaMode===2?130:1);
    wheelId=i;wheelTime=e.timeStamp;
    if(Math.abs(wheelDelta)<46)return;
    lastStep=e.timeStamp;
    advance(i,Math.sign(wheelDelta));wheelDelta=0;
  }
  // Analytic damped spring. The first crossing of the notch sounds the
  // double click. A tiny rebound remains visible, even at low frame rates.
  function tick(dt){
    if(grip?.i===0)grip.evening+=dt;
    for(let i=0;i<rings.length;i++){
      if(grip?.i===i)continue;
      const r=rings[i],x=r.at-r.goal;
      if(!r.seat&&!x&&!r.v)continue;
      const decay=Math.exp(-15*dt),c=Math.cos(16*dt),s=Math.sin(16*dt);
      const next=decay*(x*c+(r.v+15*x)/16*s);
      r.v=decay*(r.v*c-(481*x+15*r.v)/16*s);
      travel(i,r.goal+next);
      if(r.seat&&(x*next<=0||Math.abs(next)<.016)){
        r.seat=false;
        commit(i,r.goal);chime.click(i,true);
      }
      if(Math.abs(next)<.001&&Math.abs(r.v)<.034){
        r.at=r.goal;r.v=0;
        commit(i,r.goal);
      }
    }
  }
  const movementState={set,advance,tick,hit,display,begin,move,release,cancel,wheel,
    hide(){eye=null;},get active(){return !!grip;}};
  return movementState;
}
