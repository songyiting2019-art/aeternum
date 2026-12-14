// Read only while an actual globe is in reach. Motion never leaves the page.
export function senseMotion(notice,shake){
  const sensor=window.DeviceMotionEvent;
  const capable=isSecureContext&&navigator.maxTouchPoints>0&&!!sensor;
  const permission=capable&&typeof sensor.requestPermission==='function';
  let granted=capable&&!permission,asking=false,available=false,listening=false;
  let gravity=null,pause=0,expire,timer;
  const peaks=[null,null];
  const fallback='来回划动玻璃也能摇雪';
  function say(message){
    clearTimeout(timer);
    if(!available||document.hidden)return;
    notice.textContent=message;
    timer=setTimeout(()=>notice.textContent='',2700);
  }
  // A single bump or slow reorientation is insufficient. The angular and
  // linear paths share a cooldown so one motion causes one burst of snow.
  function reverse(i,x,y,z){
    const n=Math.hypot(x,y,z),threshold=i?8.4:114,now=performance.now();
    if(!Number.isFinite(n))return;
    clearTimeout(expire);
    if(now<pause||n<threshold)return;
    const last=peaks[i];
    if(!last||now-last.time>458){
      peaks[i]={time:now,x,y,z,n};return;
    }
    if(now-last.time<53||x*last.x+y*last.y+z*last.z>-.49*n*last.n)return;
    const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;
    let side=(x-last.x)*Math.cos(angle)-(y-last.y)*Math.sin(angle);
    if(!i&&Math.abs(z-last.z)>Math.abs(side))side=last.z-z;
    const total=n+last.n,power=Math.min(1.32,.66+.185*(total/threshold-2));
    shake(Math.abs(side)>.27*total?Math.sign(side):0,power);
    peaks.fill(null);pause=now+789;
  }
  function sample(e){
    const rate=e.rotationRate;
    if(rate&&[rate.alpha,rate.beta,rate.gamma].some(Number.isFinite)){
      reverse(0,rate.gamma??0,rate.beta??0,rate.alpha??0);
    }
    const finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
    const a=e.acceleration,g=e.accelerationIncludingGravity;
    if(finite(a)){
      reverse(1,a.x,a.y,a.z);
    }else if(finite(g)){
      if(!gravity)gravity={x:g.x,y:g.y,z:g.z};
      reverse(1,g.x-gravity.x,g.y-gravity.y,g.z-gravity.z);
      for(const axis of ['x','y','z'])gravity[axis]+=.102*(g[axis]-gravity[axis]);
    }
  }
  function sync(){
    const active=granted&&available&&!document.hidden;
    if(active===listening)return;
    listening=active;
    peaks.fill(null);gravity=null;clearTimeout(expire);
    if(!active){removeEventListener('devicemotion',sample);return;}
    addEventListener('devicemotion',sample);
  }
  // Some browsers implement requestPermission even though the visitor
  // already granted both sensors. Read those grants without showing a prompt.
  if(permission&&navigator.permissions?.query){
    Promise.all(['gyroscope','accelerometer'].map(name=>navigator.permissions.query({name}))).then(access=>{
      function changed(){
        if(asking)return;
        granted=access.every(status=>status.state==='granted');sync();
      }
      for(const status of access)status.addEventListener('change',changed);
      changed();
    },error=>{
      // Safari versions without these permission descriptors use the
      // activation-gated event API below.
      if(error.name!=='TypeError'&&error.name!=='NotSupportedError')console.warn('无法查询体感授权',error);
    });
  }
  // On permission-gated devices, the release of a deliberate long press
  // is the activation. A double tap to enter must never open a permission sheet.
  async function unlock(){
    if(!available||asking)return;
    if(!capable){say('此处无法读取动作，'+fallback);return;}
    if(granted){say('轻轻来回摇动手机，让雪飞起来');return;}
    asking=true;
    try{granted=await sensor.requestPermission()==='granted';}
    catch(error){console.warn('未能取得动作权限',error);}
    asking=false;
    sync();
    say(granted?'轻轻来回摇动手机，让雪飞起来':'体感未开启，'+fallback);
    if(listening)expire=setTimeout(()=>say('没有收到动作，'+fallback),3800);
  }
  document.addEventListener('visibilitychange',sync);
  return {unlock,update(allowed){
    if(allowed===available)return;
    available=allowed;
    if(!allowed)notice.textContent='';
    sync();
  }};
}
