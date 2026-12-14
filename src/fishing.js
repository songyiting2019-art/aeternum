import {clamp,mix,smooth} from './math.js';
import {decks} from './districts.js';

const deck=decks[0];
export const biteWindow=1.06;
export function startCast(side,random=Math.random){
  const biteAt=2+4*random(),shade=random();
  return {side,age:0,biteAt,phase:'waiting',since:0,colour:shade*.34+(shade<.5?0:.66)};
}
export function settled(cast){
  return cast.phase!=='waiting'&&cast.phase!=='bite';
}
export function advanceCast(cast,dt){
  cast.age+=dt;
  cast.since+=dt;
  if(settled(cast))return;
  const elapsed=cast.age-cast.biteAt;
  if(elapsed>=biteWindow){
    cast.phase='late';cast.since=elapsed-biteWindow;
  }else if(elapsed>=0){
    cast.phase='bite';cast.since=elapsed;
  }
}
export function pull(cast){
  // Score the bite the player can actually see. Rain, frame rate and
  // small preliminary dips never decide whether the fish gets away.
  if(settled(cast))return;
  cast.phase=cast.phase==='bite'?'caught':'early';
  cast.since=0;
}

export function tacklePose(side,cast){
  const x=deck.x+side*2.41,z=deck.z+11.111;
  if(!cast||cast.side!==side)return {x,z,lift:0,depth:0,ring:-1,splash:0};
  const {phase,age,since,biteAt}=cast;
  const caught=phase==='caught',early=phase==='early';
  const pullUp=smooth(0,.48,since);
  const lift=cast.lower??(caught?pullUp*(1+.061*Math.sin(since*9)*Math.exp(-since)):
    early?pullUp*(1-smooth(.5,1.21,since))*.79:(cast.recast||0)*(1-smooth(0,.42,age)));
  const dip=a=>smooth(0,.127,a)*(1-smooth(.14,.32,a));
  let depth=0;
  if(phase==='waiting')depth=.064*dip(age-biteAt+.93)+.035*dip(age-biteAt+1.41);
  else if(phase==='bite')depth=.39*smooth(0,.128,since);
  else if(phase==='late'||caught)depth=.39*(1-smooth(0,.19,since));
  const ring=phase==='waiting'?(cast.recast?age-.37:-1):caught?since-.079:since;
  const splash=caught?1:phase==='bite'?.55:.32;
  return {x:x+side*.174*lift,z:z-1.36*lift,depth,lift,ring,splash};
}

export function fishingView(side,aspect,lift){
  const x=deck.x+side*1.86,z=deck.z+5.95;
  const pose=tacklePose(side);
  const yaw=Math.atan2(pose.x-x,z-pose.z)-side*.06*lift;
  return {x,z,y:deck.y-.38,yaw,pitch:-.295+.025*lift,
    fov:mix(43,54,clamp((.91-aspect)*2,0,1))};
}
