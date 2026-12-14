// Keep the original split until the train has brought us back to the
// east and the entire remaining arc is behind us. Never project the
// east platform onto a fresh circuit when leaving the train.
import {beginTour,walkLeg} from './tour.js';
import {castleWalk,distance,itinerary} from './itinerary.js';

export function townGuide(state,train){
  let lap,walk,last,stage='',paused=false,resized=false;
  function stop(){
    paused=true;
    train.stopGuide();
  }
  function reset(){
    stop();
    lap=walk=last=null;
    stage='';
  }
  function startLeg(p,path,next){
    stage=next;
    walk=walkLeg(p,path,next);
    last=p;
  }
  function resume(p,rate){
    paused=false;
    // If control was handed over in a doorway, wait for both feet to
    // land. The passenger may also have chosen to get off manually.
    if(stage==='rail'){
      const {boarding,alighting}=itinerary();
      if(state.riding||distance(p,boarding)<1e-6){
        train.guideEast(rate);
        return;
      }
      if(distance(p,alighting)<1e-6){
        startLeg(p,lap.fromEast,'east');
        return;
      }
    }
    // Looking around preserves the circuit. Walking to a new starting
    // point and asking again gives that spot its own complete lap.
    if(walk&&distance(p,last)<1e-6){
      walk.resume(p);
      resized=true;
      return;
    }
    walk=null;
    lap=beginTour(p);
    if(!lap)return;
    startLeg(p,lap.toWest,'west');
  }
  function step(p,goal,dt,rate){
    if(!lap||paused)resume(p,rate);
    if(!lap)return;
    if(stage==='rail'){
      const pose=train.update(p,dt,0,0,true);
      if(!pose)throw Error('列车没有接到乘客');
      if(train.guided)state.railRate=rate;
      else startLeg(pose,lap.fromEast,'east');
      return pose;
    }
    if(resized){walk.reframe(goal);resized=false;}
    const pose=walk.step(dt,rate);
    last=pose;
    if(!walk.finished)return pose;
    if(stage==='west'){
      walk=null;
      stage='rail';
      train.guideEast(rate);
    }else if(stage==='east'){
      startLeg(pose,castleWalk(pose,goal),'castle');
    }else{
      reset();
      return {...pose,finished:true};
    }
    return pose;
  }
  return {stop,reset,step,resize(){resized=true;}};
}
