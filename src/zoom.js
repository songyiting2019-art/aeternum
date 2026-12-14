import {clamp,mix} from './math.js';

const min=.65,max=8,range=Math.log(max/min);
const position=z=>Math.log(z/min)/range;

// The track is logarithmic. The same drag doubles the size at either end.
// Keep the control off the desk until the visitor actually needs it.
export function globeZoom(canvas){
  const panel=document.getElementById('magnifier');
  const slider=document.getElementById('zoom');
  const label=document.getElementById('magnification');
  const mouse=matchMedia('(any-pointer:fine)');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const current={zoom:1,offsetX:0,offsetY:0},goal={...current};
  let rim=0,timer,sliding=false,moving=false,displayed;
  function hide(){
    clearTimeout(timer);
    panel.classList.remove('open');
  }
  function show(){
    if(!mouse.matches)return;
    panel.classList.add('open');
    clearTimeout(timer);
    if(!sliding)timer=setTimeout(hide,1600);
  }
  function sync(){
    const z=goal.zoom;
    const fraction=position(z),step=Math.round(fraction*1000);
    if(slider.valueAsNumber!==step)slider.value=step;
    if(z===displayed)return;
    displayed=z;
    const readable=Number(z.toFixed(z<1?2:1));
    label.textContent=readable+'×';
    slider.setAttribute('aria-valuetext',readable+' 倍');
    panel.style.setProperty('--fill',fraction*100+'%');
  }
  panel.style.setProperty('--unity',position(1)*100+'%');
  function settle(){
    Object.assign(current,goal);moving=false;
  }
  function fit(width,z=goal.zoom,y=0,x=0){
    rim=width*.43;
    goal.zoom=z;goal.offsetX=x;goal.offsetY=y;
    settle();sync();hide();
  }
  // Express a chosen roof or boat in pixels of the original view. Use
  // the target for consecutive wheel events, even halfway through easing.
  function pivot(x,y){
    return {x:(goal.offsetX+x-innerWidth/2)/goal.zoom,y:(goal.offsetY+y-innerHeight/2)/goal.zoom};
  }
  function aim(z,x=innerWidth/2,y=innerHeight/2,immediate=false,anchor=pivot(x,y)){
    z=Math.abs(z-1)<1e-8?1:clamp(z,min,max);
    const limit=Math.max(0,z-1)*rim;
    goal.offsetX=clamp(anchor.x*z-(x-innerWidth/2),-limit,limit);
    goal.offsetY=clamp(anchor.y*z-(y-innerHeight/2),-limit,limit);
    goal.zoom=z;
    if(immediate||reduce.matches)settle();
    else moving=true;
    sync();
  }
  // Browsers deliver one pointer at a time. Always re-project the
  // original midpoint, including when both fingers slide together.
  function startPinch(a,b){
    const gap=()=>Math.hypot(a.x-b.x,a.y-b.y);
    const scale=goal.zoom/Math.max(1,gap());
    const anchor=pivot((a.x+b.x)/2,(a.y+b.y)/2);
    return ()=>aim(scale*gap(),(a.x+b.x)/2,(a.y+b.y)/2,true,anchor);
  }
  function advance(dt){
    if(!moving)return;
    const f=1-Math.exp(-22*dt);
    current.zoom=mix(current.zoom,goal.zoom,f);
    current.offsetX=mix(current.offsetX,goal.offsetX,f);
    current.offsetY=mix(current.offsetY,goal.offsetY,f);
    if(Math.abs(goal.zoom-current.zoom)*rim+Math.abs(goal.offsetX-current.offsetX)+
       Math.abs(goal.offsetY-current.offsetY)<.13)settle();
  }
  function wheel(e,overPanel=false){
    if(!e.deltaY)return;
    // Mouse wheels may report lines, pages or pixels. A trackpad pinch
    // arrives as Ctrl+wheel with logarithmic scale in hundredths.
    const gain=e.deltaMode===1?.08:e.deltaMode===2?.36:e.ctrlKey?.01:.0025;
    const factor=Math.exp(clamp(-e.deltaY*gain,-.96,.96));
    if(overPanel)aim(goal.zoom*factor);
    else aim(goal.zoom*factor,e.clientX,e.clientY);
    show();
  }
  function nudge(direction){
    aim(direction?goal.zoom*2**(direction/2):1);
    show();
  }
  slider.oninput=()=>{
    const z=min*Math.exp(range*slider.valueAsNumber/1000);
    aim(Math.abs(z-1)<.025?1:z,undefined,undefined,true);
    show();
  };
  // Move by a useful amount with the arrow keys even at the 1× detent.
  slider.onkeydown=e=>{
    const direction={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
    if(!direction)return;
    e.preventDefault();nudge(direction*.25);
  };
  canvas.addEventListener('focus',()=>{
    if(canvas.matches(':focus-visible')&&!document.body.matches('.walking,.transition'))show();
  });
  panel.querySelector('[data-in]').onclick=()=>nudge(1);
  panel.querySelector('[data-out]').onclick=()=>nudge(-1);
  panel.onwheel=e=>{e.preventDefault();wheel(e,true);};
  panel.onpointerdown=()=>{sliding=true;clearTimeout(timer);};
  panel.onpointermove=show;
  function release(){
    if(!sliding)return;
    sliding=false;show();
  }
  addEventListener('pointerup',release);
  addEventListener('pointercancel',release);
  addEventListener('blur',()=>{sliding=false;hide();});
  return {
    current,advance,fit,wheel,startPinch,
    stop(){
      if(moving){moving=false;Object.assign(goal,current);sync();}
      if(panel.contains(document.activeElement))document.activeElement.blur();
      hide();
    },
    edge(e){
      if(e.clientX>=innerWidth-90&&Math.abs(e.clientY-innerHeight/2)<Math.min(innerHeight*.38,162))show();
    },
    key(e){
      if(e.key==='+'||e.key==='=')nudge(1);
      else if(e.key==='-')nudge(-1);
      else if(e.key==='0')nudge(0);
      else return false;
      e.preventDefault();return true;
    }
  };
}
