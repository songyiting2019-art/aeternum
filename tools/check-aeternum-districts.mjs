// Run with node tools/check-aeternum-districts.mjs, with no browser or build.
import assert from 'node:assert/strict';
import {addresses,homes,places,floorRise,belfry,stopsForWalk} from '../src/addresses.js';
import {dockEntry,globeLandings} from '../src/framing.js';
import {altitude,zone,route,valid,clear} from '../src/paths.js';
import {doorPoint} from '../src/settlement.js';
import {stations,decks,junctions,roads,deckLevel} from '../src/districts.js';
import {tapDestination} from '../src/directory.js';
import {onLanding,stairPath} from '../src/landings.js';
import {neighbours} from '../src/townsfolk.js';
import {rounds} from '../src/rounds.js';
import {advanceTrain,carPose,boardingCar,dwellTime} from '../src/rail-line.js';
import {passenger} from '../src/passenger.js';
import {cabinPoint} from '../src/coach-path.js';
import {coverMap,overhead} from '../src/shelter.js';
import {waterLevel} from '../src/ripples.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const stats={homes:homes.length,levels:0,stairs:0,addresses:addresses.length,
  routes:0,walkSamples:0,keeperSamples:0,lamps:0,boardings:0,highWater:0};
const cover=coverMap();
// A double tap may select an indoor landmark, but the actual landing
// must have open sky and a walkable connection to the outdoor paths.
const entries=globeLandings();
for(const p of [dockEntry,...entries]){
  const {x,z}=p;
  assert(valid(x,z)&&route(p,dockEntry).length,'unreachable entry '+zone(x,z));
  assert.equal(overhead(cover,x,z),0,'landed under a roof in '+zone(x,z));
}
for(const target of [belfry,...stopsForWalk]){
  const p=entries.find(({center:[x,,z]})=>x===target.x&&z===target.z);
  const station=stations.find(s=>s.id===target.id);
  assert(p&&route(p,target).length,'missing walk to '+target.name);
  if(station){
    assert(dist(p,station.entry)>3&&clear(p,station.entry),target.name+' forecourt');
    const angle=Math.atan2(target.x-p.x,p.z-target.z);
    assert(Math.cos(p.yaw-angle)>.96,target.name+' facing away from entrance');
    assert(clear(p,{x:p.x+3*Math.sin(p.yaw),z:p.z-3*Math.cos(p.yaw)}),target.name+' obstructed approach');
  }else assert.equal(zone(p.x,p.z),'square');
}
stats.outdoorTargets=entries.length;
function tap(from,to,y,dy,place,level=0){
  const x=to.x-from.x,z=to.z-from.z,d=Math.hypot(x,z,dy);
  const ray={origin:{...from,y},direction:{x:x/d,y:dy/d,z:z/d}};
  return tapDestination(ray,place,level);
}
assert.equal(new Set(addresses.map(a=>a.id)).size,addresses.length);
assert.equal(new Set(homes.map(h=>h.rooms.join('/'))).size,homes.length);
for(const h of homes){
  assert.equal(h.levels,h.rooms.length);
  assert(h.rooms.every(Boolean));
  stats.levels+=h.levels;
  const p=h.goal;
  assert.equal(zone(p.x,p.z),h.id);
  assert(Math.abs(altitude(p.x,p.z)-h.y)<.01,h.name);
  if(!h.shop){
    const front=doorPoint(h,0,1.61);
    assert.equal(tap(front,h.front,h.y+1.65,0,'lane').id,h.id,h.name);
    if(h.wing){
      const side=doorPoint(h,(h.w/2+1)*h.wing,-h.d+1.24);
      const entry=doorPoint(h,h.w/2*h.wing,-h.d+1.24);
      assert.equal(tap(side,entry,h.y+1.65,0,'lane').id,h.id,h.name);
    }
  }
  if(h.street){
    const j=junctions.get(h.street),road=roads.find(r=>r.from===j||r.to===j);
    const q=doorPoint(h,0,h.yard.length-.21);
    assert.equal(zone(q.x,q.z),road.name,h.name);
  }
  for(let level=0;level<h.levels;level++){
    assert(overhead(cover,p.x,p.z)>h.y+floorRise(level)+2.5,h.name);
    if(level>0)assert(onLanding(h,p.x,p.z),h.name);
    if(h.levels>1){
      const step=doorPoint(h,h.stair.x,h.stair.z);
      const click=dy=>tap(p,step,h.y+floorRise(level)+1.65,dy,h.id,level).floor;
      assert.equal(click(-1.48),level?level-1:1,h.name+' low tread');
      assert.equal(click(.51),level<h.levels-1?level+1:level-1,h.name+' rail');
    }
    for(const to of new Set([0,level+1,level-1])){
      if(to<0||to===level||to>=h.levels)continue;
      const path=stairPath(h,level,to,p);
      stats.stairs++;
      let prev=path.at(0);
      assert(dist(prev,p)<.01&&Math.abs(prev.y-h.y-floorRise(level))<.01,h.name);
      for(let t=1;t<=Math.ceil(path.duration*60);t++){
        const q=path.at(Math.min(path.duration,t/60));
        assert(dist(prev,q)<.105&&Math.abs(q.y-prev.y)<.11,h.name+' stair gap');
        assert(overhead(cover,q.x,q.z)>q.y+1.8,h.name+' wet staircase');
        prev=q;
      }
      assert(dist(prev,p)<.01&&Math.abs(prev.y-h.y-floorRise(to))<.01,h.name);
    }
  }
}
// The path graph is directional at its start and end. Exercise every order,
// including departures from the interior of the smallest shops.
for(const end of addresses){
  assert.equal(zone(end.x,end.z),end.id);
  for(const start of addresses){
    if(start===end)continue;
    const steps=route(start,end),trip=start.name+' → '+end.name;
    assert.equal(steps.at(-1),end,trip);
    let a=start,prev=altitude(start.x,start.z);
    for(const b of steps){
      assert(clear(a,b),trip);
      const n=Math.ceil(dist(a,b)/.14);
      for(let i=1;i<=n;i++){
        const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=altitude(x,z);
        if(!valid(x,z)||!places[zone(x,z)]||Math.abs(y-prev)>.142)
          assert.fail(trip+' near '+[x,z,prev,y]);
        stats.walkSamples++;prev=y;
      }
      a=b;
    }
    stats.routes++;
  }
}
for(const [r,round] of rounds.entries()){
  assert.equal(round.stops.length,[13,8][r]);
  for(const stop of round.stops){
    const wick=round.at(stop.ignite);
    assert(wick.raise>.99&&wick.index===stop.index);
    assert(Math.hypot(wick.x-stop.lamp,wick.z-stop.lampZ)<1.33);
    stats.lamps++;
  }
  let prev=null;
  for(let j=0;j<=Math.ceil(30*round.duration);j++){
    const t=j/30,p=round.at(t);
    for(let a=0;a<6.283;a+=Math.PI/4)
      assert(valid(p.x+.24*Math.cos(a),p.z+.24*Math.sin(a)),[r,t,p.x,p.z].join(' '));
    if(prev){
      assert(Math.abs(prev.y-p.y)<.125);
      assert(dist(prev,p)<.093,'Jump on route '+r+' at '+t);
      assert(Math.cos(p.yaw-prev.yaw)>.92,'Abrupt turn on route '+r+' at '+t);
    }
    prev=p;
    for(const n of neighbours)assert(dist(n.route(t),p)>.755);
    stats.keeperSamples++;
  }
  const last=round.at(round.duration);
  assert.equal(zone(last.x,last.z),decks[r].id);
}
for(const [i,s] of stations.entries()){
  const car=carPose(s.stop,boardingCar),door=cabinPoint(car,0,1.6,1.564);
  assert(dist(door,s.at(0,1.6))<.1&&Math.abs(door.y-s.deck)<.044);
  for(const d of [3.68,7.79,9.42]){
    const p=s.at(0,d);
    assert(overhead(cover,p.x,p.z)>s.deck+3.2);
  }
  for(const mode of ['next','same','opening','reduce']){
    const st={wound:false,track:s.stop-238,door:0,dwell:0,atStation:-1};
    const canvas={style:{}},trip=passenger(st,canvas,mode==='reduce');
    let p={...s.at(0,3.688),yaw:-s.yaw,pitch:0};
    const tick=()=>{
      const prev=st.track;
      advanceTrain(st,1/60);
      if(st.crossing)assert(st.track===prev&&st.door>.97);
      p=trip.update(p,1/60,0,0,true)||p;
      assert(Number.isFinite(p.x+p.yaw+p.pitch+p.z));
      const body=carPose(st.track,boardingCar);
      if(st.riding||st.crossing){
        const x=p.x-body.x,z=p.z-body.z;
        const u=x*Math.cos(body.yaw)-z*Math.sin(body.yaw);
        const v=x*Math.sin(body.yaw)+z*Math.cos(body.yaw);
        if(v>.46&&Math.abs(u)>.58)assert(Math.abs(Math.abs(u)-1.312)<.13,'crossed a seat');
        if(st.riding&&!st.crossing)assert(Math.abs(v)<1.02&&Math.abs(u)<2.6);
      }
    };
    const until=fn=>{
      for(let n=0;n<6000&&!fn();n++)tick();
      assert(fn(),s.name+' '+mode);
    };
    const request=()=>trip.request(s.id,p,()=>assert.fail('not at platform'));
    request();tick();
    assert(st.wound&&trip.waiting);
    request();assert(!trip.waiting&&!canvas.style.opacity);
    request();until(()=>st.riding);
    assert.equal(st.atStation,i);
    stats.boardings++;
    trip.changeView(p.yaw,p.pitch);
    for(let j=0;j<64;j++)tick();
    assert.equal(trip.tourLabel(),'看车厢');
    if(mode==='same'){
      st.dwell=1.351;request();
    }else{
      until(()=>st.atStation<0);
      if(mode==='opening'){
        until(()=>st.atStation>=0&&st.dwell>dwellTime-.4);
        assert.equal(trip.action(),'本站下车');
      }
      request();assert.equal(trip.action(),'取消下车');
      request();assert.notEqual(trip.action(),'取消下车');request();
    }
    until(()=>!st.riding&&!st.crossing);
    assert.equal(zone(p.x,p.z),stations[mode==='same'?i:1-i].id);
    const mark=st.track;until(()=>st.track>mark+.52);
  }
}
const bath=decks[1];
assert(overhead(cover,bath.x,bath.z+3)>bath.y+3);
let crest=0,trough=0;
for(let j=0;j<360*15;j++){
  const t=j/15,exposed=waterLevel(17,143,t,1);
  crest=Math.max(crest,exposed);trough=Math.min(trough,exposed);
  for(let dx=-4;dx<=4;dx+=.5){
    const z=bath.z+bath.d-.55,y=waterLevel(bath.x+dx,z,t,1);
    stats.highWater=Math.max(y,stats.highWater);
    assert(y<deckLevel(bath,z)-.04);
  }
}
assert(crest>.28&&trough<-.28);
console.log('PASS districts',stats);
