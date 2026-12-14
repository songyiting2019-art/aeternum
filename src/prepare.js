// Start the height field while the browser is decoding the stone, cloth and
// wood textures and compiling Three.js. Do not keep an idle worker around.
function prepare(){
  const query=new URLSearchParams(location.search);
  if(query.get('view')==='base'||query.get('look')==='painted'||!window.Worker)return null;
  return new Promise(resolve=>{
    const worker=new Worker(new URL('./valley-worker.js',import.meta.url),{type:'module'});
    let finishDistrict;
    const stop=()=>{clearTimeout(timer);worker.terminate();};
    const fail=e=>{
      stop();
      console.warn('将在主线程生成'+(finishDistrict?'房屋':'山谷')+'。',e.message||e);
      (finishDistrict??resolve)(null);
    };
    const timer=setTimeout(()=>fail(new Error('后台建模等待超时')),4500);
    worker.onmessage=({data})=>{
      if(data.stage==='terrain'){
        data.plan.district=new Promise(done=>{finishDistrict=done;});
        resolve(data.plan);
      }else if(data.packet&&finishDistrict){
        stop();
        finishDistrict(data.packet);
      }else fail(new Error(data.error||'后台建模没有返回数据'));
    };
    worker.onerror=worker.onmessageerror=fail;
  }).catch(error=>{
    console.warn('将在主线程计算同一份山谷地形。',error);return null;
  });
}
let prepared=prepare();
export function takePlan(){
  const plan=prepared;
  prepared=null;
  return plan;
}

// A full street can take several hundred ms to assemble. Release the
// main thread between batches. A task (rather than rAF) also completes
// when the user switches tabs before the first frame.
function giveWay(){
  if(globalThis.scheduler?.yield)return scheduler.yield();
  return new Promise(resolve=>{
    const {port1,port2}=new MessageChannel();
    port1.onmessage=()=>{port1.close();port2.close();resolve();};
    port2.postMessage(null);
  });
}
export async function buildInSteps(next){
  let start=performance.now();
  for(;;){
    const step=next();
    if(step.done)return step.value;
    if(step.value?.then){
      await step.value;
      start=performance.now();
    }else if(performance.now()-start>=13){
      await giveWay();
      start=performance.now();
    }
  }
}

// A hard failure offers the HTML retry link immediately. CSS reveals it on
// slow connections even if this module itself is missing. Never auto-reload.
const loading=document.getElementById('status');
function retry(message){
  loading.querySelector('span').textContent=message;
  loading.setAttribute('data-failed','');
}
document.getElementById('town-script')?.addEventListener('error',()=>{
  retry('没有成功载入小镇，请检查网络连接。');
});
export function finishLoading(error){
  if(error)retry('没有成功载入小镇，请检查资源和 WebGL 2 支持。');
  else loading.replaceChildren();
}
