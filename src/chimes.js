// A small brass pawl scraping one tooth, and the two contacts as it drops
// into a deep notch. Synthesise once, locally, after the first interaction.
function strike(context,track,seat){
  const rate=context.sampleRate;
  const sound=context.createBuffer(1,Math.ceil(rate*(seat?.24:.062)),rate);
  const samples=sound.getChannelData(0);
  const pitch=track?.834:1;
  let seed=2137,low=0;
  function contact(offset,scale,level,ring){
    const start=Math.round(rate*offset),hz=pitch*scale*Math.PI*2;
    for(let j=start;j<samples.length;j++){
      const t=(j-start)/rate;
      seed=Math.imul(1664525,seed)+1013904223>>>0;
      const noise=seed/2147483648-1;
      low+=(noise-low)*.36;
      const bite=(noise-low)*Math.exp(-t*760)+.47*low*Math.exp(-t*239);
      const wood=Math.sin(hz*424*t)*Math.exp(-t*109);
      const brass=(.38*Math.sin(hz*1492*t)+.19*Math.sin(hz*3319*t)+.12*Math.sin(hz*4783*t))*
        Math.exp(-t*ring);
      samples[j]+=level*(bite+.46*wood+brass)*Math.min(1,t*7500);
    }
  }
  if(seat){
    contact(0,.88,.222,103);
    contact(.047,1.061,.292,33);
  }else contact(0,1.36,.083,135);
  return sound;
}
export function clockwork(){
  let audio,samples,muted=false,last=-1,pending;
  function failed(error){
    if(!muted)console.warn('机械圈声音无法播放',error);
    muted=true;
  }
  function unlock(){
    if(muted)return;
    try{
      if(!audio){
        const Context=window.AudioContext||window.webkitAudioContext;
        audio=new Context({latencyHint:'interactive'});
        samples=[0,1].map(i=>[strike(audio,i,false),strike(audio,i,true)]);
        audio.onstatechange=()=>{
          if(audio.state!=='running'||!pending)return;
          const {i,seat,time}=pending;
          pending=null;
          if(performance.now()-time<115)click(i,seat);
        };
      }
      if(audio.state==='suspended'||audio.state==='interrupted'){
        if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
        audio.resume().catch(error=>{
          if(error.name!=='NotAllowedError')failed(error);
        });
      }
    }catch(error){failed(error);}
  }
  function click(i,seat=false){
    if(!audio||muted||document.hidden)return;
    // A wheel can move the escapement before a user gesture unlocks
    // audio. Never queue old teeth for playback all at once on the first tap.
    if(audio.state!=='running'){
      pending={i,seat,time:performance.now()};return;
    }
    pending=null;
    const now=audio.currentTime;
    if(!seat&&now-last<.031)return;
    last=now;
    const sound=audio.createBufferSource();
    sound.buffer=samples[i][Number(seat)];
    sound.connect(audio.destination);
    sound.onended=()=>sound.disconnect();
    sound.start(now);
  }
  return {unlock,click};
}
