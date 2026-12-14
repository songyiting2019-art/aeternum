// Use real station, passenger, door and guide controllers, including their
// normal order of updates. Interrupt the ride at every kind of transition.
import assert from 'node:assert/strict';
import {townGuide} from '../src/guide.js';
import {passenger} from '../src/passenger.js';
import {stations} from '../src/districts.js';
import {advanceTrain,wrap,dwellTime,boardingCar,carPose} from '../src/rail-line.js';
import {zone,altitude,clear} from '../src/paths.js';
import {distance} from '../src/itinerary.js';
import {addresses} from '../src/addresses.js';

const [east,west]=stations;
const boarding={...west.platform,yaw:-west.yaw,pitch:.012};
const length=wrap(east.stop-west.stop);
const stats={trips:0,crossings:0,frames:0,handoffs:0,window:0};
function simulate({start=boarding,initial=32,dwell=0,at=-1,reduce=false,rate=1,wound=true}={}){
  const state={wound,track:initial,door:0,dwell,atStation:at};
  const canvas={style:{}},train=passenger(state,canvas,reduce),guide=townGuide(state,train);
  const heights=()=>train.height??altitude(p.x,p.z);
  let p=start,active=true,boarded=false,alighted=false,window=false,firstMark=0;
  const run=()=>wrap(state.track-west.stop);
  function step(dt=1/60,sx=0,sz=0){
    const prev=p,was=state.riding,crossing=state.crossing,y=heights(),speed=state.railRate;
    const track=state.track;
    advanceTrain(state,dt);
    if(crossing)assert.equal(state.track,track,'train left with someone in the doorway');
    if(active)p=guide.step(p,undefined,dt,rate);
    else p=train.update(p,dt,sx,sz,true)||p;
    assert(p&&Number.isFinite(p.x+p.z+p.yaw+p.pitch+heights()));
    assert(train.guided||state.railRate===1,'speed leaked into free mode');
    if(state.crossing||crossing){
      assert(state.door>.97&&state.atStation>=0,'shut door');
      assert(Math.abs(state.track-track)<1e-6);
    }
    if(state.riding&&!was){
      assert.equal(state.atStation,1);assert(!boarded);boarded=true;
      firstMark=state.track;stats.crossings++;
    }
    if(!state.riding&&was){
      assert.equal(state.atStation,0);assert(!alighted);alighted=true;
      assert(Math.abs(state.track-firstMark-length)<1e-6);
      assert(distance(p,east.platform)<.001);stats.crossings++;
    }
    if(!reduce){
      if(!state.riding&&!state.crossing&&!crossing&&!was)assert(clear(prev,p),'through a wall');
      const moved=Math.hypot(distance(p,prev),heights()-y);
      assert(moved<Math.max(rate,speed,1)*dt*17+.0001,'jump of '+moved);
    }
    if(state.riding&&!state.crossing&&state.coach===boardingCar){
      const car=carPose(state.track,boardingCar),dx=p.x-car.x,dz=p.z-car.z;
      const u=dx*Math.cos(car.yaw)-dz*Math.sin(car.yaw),v=dx*Math.sin(car.yaw)+dz*Math.cos(car.yaw);
      assert(Math.abs(v)<1.01,'outside coach');
      if(v>.45)assert(Math.abs(Math.abs(u)-1.312)<.145,'crossed armrest');
      if(v>.77&&run()>90&&run()<158){
        window=true;stats.window++;
        if(active)assert(Math.cos(p.yaw+car.yaw)<-.99,'looking away from the lake');
      }
    }
    stats.frames++;
    return p;
  }
  function until(fn,limit=130,dt=1/60){
    for(let i=0;i<limit/dt&&!fn();i++)step(dt);
    assert(fn(),JSON.stringify({fn:fn.toString(),p,rate,state}));
  }
  function stop(){
    active=false;guide.stop();stats.handoffs++;
    assert(!train.guided&&!train.waiting&&!train.approaching&&!canvas.style.opacity);
    assert.equal(state.railRate,1);
  }
  function finish(dt,checkWindow=true){
    until(()=>!state.riding&&!state.crossing&&zone(p.x,p.z)==='highLane',120,dt);
    assert(boarded&&alighted&&!train.interrupted&&!train.guided);
    if(checkWindow)assert(window,'missed lake window');
    stats.trips++;
  }
  return {state,train,guide,canvas,step,until,stop,finish,run,get p(){return p;},
    resume(){active=true;},setRate(v){rate=v;}};
}

// Include a paused clockmaker, a train just leaving, one already at the
// platform, and one whose doors would otherwise be closing under our feet.
for(const rate of [.5,1,2])for(const dt of [1/60,.085])for(const args of [
  {wound:false},{initial:west.stop+.1},{initial:west.stop-39.5},{initial:east.stop,at:0,dwell:5},
  ...[.02,.53,1.45,2.32,dwellTime].map(dwell=>({initial:west.stop,at:1,dwell})),
  {reduce:true,start:addresses.find(p=>p.id===west.id)}
]){
  const ride=simulate({rate,...args});
  ride.finish(dt);
}
const stages=[
  r=>r.train.waiting&&!!r.canvas.style.opacity,
  r=>r.train.waiting&&Math.abs(r.state.track-west.stop)<8,
  r=>r.state.crossing&&!r.state.riding,
  r=>r.state.riding&&r.state.atStation===1,
  r=>r.state.riding&&r.run()>62,
  r=>r.state.riding&&r.run()>124,
  r=>r.state.riding&&r.run()>199,
  r=>r.state.crossing&&r.state.riding
];
for(const stage of stages){
  const r=simulate({rate:1.5});
  r.until(()=>stage(r));
  const p=r.p;
  r.stop();
  r.until(()=>!r.state.crossing);
  for(let n=0;n<31;n++)r.step();
  if(r.state.riding)assert(r.train.interrupted);
  else if(Math.abs(p.z-west.platform.z)<.01)assert.deepEqual(r.p,p);
  r.resume();r.setRate(.75);r.guide.resize();
  r.finish(1/30,false);
}
{
  const r=simulate();
  r.until(()=>r.state.riding&&r.run()>5);
  r.stop();
  for(let i=0;i<200;i++)r.step(1/60,0,-1);
  assert.equal(r.state.coach,1,'no manual control');
  r.resume();r.setRate(2);
  r.finish(1/60,false);
}
{
  const r=simulate();
  r.until(()=>r.state.riding&&r.run()>32);
  r.stop();
  r.until(()=>r.state.atStation===0&&r.state.door>.99);
  for(let i=0;i<66;i++)r.step();
  assert(r.state.riding&&!r.state.crossing&&r.train.interrupted,'guide kept the reservation');
  r.resume();r.finish(1/60,false);
}
{
  const r=simulate();
  r.until(()=>r.train.waiting);
  r.setRate(2);r.guide.resize();
  r.until(()=>r.state.riding&&r.run()>45);
  r.setRate(.5);r.guide.resize();
  r.until(()=>r.run()>120);
  r.setRate(1.75);r.guide.resize();
  r.finish(1/30);
}
console.log('PASS rail tour',stats);
