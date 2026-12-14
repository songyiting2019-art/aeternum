// Independent geometry and timetable regression for the walkable train.
// node tools/check-aeternum-carriages.mjs
import assert from 'node:assert/strict';
import {lineLength,carCount,advanceTrain,carriageLength,carPose,boardingCar} from '../src/rail-line.js';
import {stations} from '../src/districts.js';
import {aislePoint,cabinPoint,centre,vestibule,names} from '../src/coach-path.js';
import {passenger} from '../src/passenger.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const checks={seams:0,walks:0,arrivals:0,shortest:Infinity,steepest:0,walked:0};
for(let s=0;s<lineLength;s+=.381){
  for(let i=2;i<carCount;i++){
    const aft=centre(i),fore=centre(i-1),seam=(aft+fore)/2;
    for(const h of [1.58,3.31])for(const v of [-.43,0,.43]){
      const a=cabinPoint(carPose(s,i),vestibule,v,h);
      const b=cabinPoint(carPose(s,i-1),-vestibule,v,h);
      const d=distance(a,b);
      checks.shortest=Math.min(checks.shortest,d);
      checks.steepest=Math.max(checks.steepest,Math.abs(b.y-a.y)/d);
      assert(d>.52&&d<2.26,'split or inverted gangway');
      assert(Math.abs(a.y-b.y)/d<.105);
      const p=aislePoint(s,seam,v,h);
      assert(Math.abs(distance(a,p)-d/2)<.0001&&Math.abs(distance(b,p)-d/2)<.0001);
      for(const x of [aft+vestibule,seam,fore-vestibule]){
        const g=aislePoint(s,x-.001,v,h),f=aislePoint(s,x+.001,v,h);
        assert(distance(g,f)<.004 && Math.cos(f.yaw-g.yaw)>.99997);
      }
      checks.seams++;
    }
  }
}
for(const fps of [15,60])for(const side of [0,1])for(const destination of [1,2,3,4]){
  const s=stations[side],st={wound:true,track:s.stop,atStation:side,dwell:5.8,door:1};
  const trip=passenger(st,{style:{}},false);
  const request=()=>trip.request(s.id,p,()=>assert.fail('unexpected transfer'));
  const dt=1/fps;
  let p={...s.at(0,3.688),yaw:-s.yaw,pitch:0};
  let furthest=0;
  const tick=(sz=0)=>{
    const before=st.track;
    advanceTrain(st,dt);
    if(st.crossing)assert(st.track===before&&st.door>.97);
    const prev=p;
    p=trip.update(p,dt,0,sz,true)||prev;
    p.y=trip.height??stations[st.atStation]?.deck??p.y;
    if(st.crossing&&prev.y)assert(distance(p,prev)<6*dt,'jump at a gangway');
    const c=carPose(st.track,st.coach);
    const dx=p.x-c.x,dz=p.z-c.z;
    const u=dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw);
    const v=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw);
    const x=centre(st.coach)+u;
    furthest=Math.max(furthest,Math.abs(x));
    if(st.crossing||st.riding){
      assert(Number.isFinite(p.x+p.y+p.z+p.yaw+p.pitch));
      assert(Math.abs(u)<carriageLength*.5+.179,'passenger left carriage');
      if(v>.47&&Math.abs(x)>.572)assert(Math.abs(Math.abs(u)-1.312)<.124,'went through a seat');
      if(st.riding&&!st.crossing)assert(Math.abs(v)<1.015);
      checks.walked++;
    }
  };
  const until=(fn,sz=0,seconds=90)=>{
    for(let n=0;n<fps*seconds&&!fn();n++)tick(sz);
    assert(fn(),[fps,s.name,destination,trip.description(),st.coach].join(' '));
  };
  request();
  until(()=>st.riding);
  until(()=>st.atStation<0);
  const dir=Math.sign(destination-boardingCar);
  if(dir!==0){
    until(()=>st.coach===destination,dir,12);
    for(let j=0;j<1.682*fps;j++)tick(dir);
    assert(furthest>Math.abs(centre(destination))-1);
  }
  assert.equal(trip.coachLabel,names[destination]);checks.walks++;
  request();
  trip.changeView(p.yaw,p.pitch);
  for(let j=0;j<2*fps;j++)tick();
  assert.equal(trip.tourLabel(),'看车厢');
  until(()=>st.crossing);
  assert.equal(st.atStation,1-side);
  // Closing is imminent. A long walk from the last carriage must hold the stop.
  st.dwell=1.34;
  until(()=>!st.riding&&!st.crossing,0,12);
  assert.equal(st.atStation,1-side);
  const platform=stations[1-side].at(0,3.688);
  assert(Math.hypot(p.x-platform.x,p.z-platform.z)<.001);
  until(()=>st.atStation<0,0,3);
  checks.arrivals++;
}
console.log('PASS train',checks);
