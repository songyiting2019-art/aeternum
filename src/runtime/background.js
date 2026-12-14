// A single, on-demand producer for deterministic, immutable batches.
// A job that reaches its visibility boundary early can be completed locally.
// Its eventual reply is still acknowledged but must not replace the result.
export function background(url){
  const jobs=new Map();
  let next=0,timer,worker,disabled=!globalThis.Worker;
  function stop(){
    clearTimeout(timer);
    worker?.terminate();
    worker=null;
  }
  function fail(error){
    stop();
    disabled=true;
    console.warn('后台准备失败，将在主线程生成几何。',url.href,error.message||error);
    for(const finish of jobs.values())finish(undefined);
    jobs.clear();
  }
  function deadline(){
    clearTimeout(timer);
    timer=jobs.size?setTimeout(()=>fail(Error('Worker timed out')),8000):setTimeout(stop,3000);
  }
  function start(){
    worker=new Worker(url,{type:'module'});
    worker.onerror=worker.onmessageerror=fail;
    worker.onmessage=({data:{id,result}})=>{
      const finish=jobs.get(id);
      if(!finish)return;
      jobs.delete(id);
      deadline();
      finish(result);
    };
  }
  return (input,finish)=>{
    if(disabled)return false;
    try{
      if(!worker)start();
      const id=next++;
      worker.postMessage({id,input});
      jobs.set(id,finish);
      deadline();
      return true;
    }catch(error){fail(error);return false;}
  };
}
