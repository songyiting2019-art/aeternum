// No rendering or browser required. Re-run whenever street levels, doors,
// railings, landings or the single walking itinerary change.
import assert from 'node:assert/strict';
import {addresses,homes,places} from '../src/addresses.js';
import {altitude,clear,valid,zone} from '../src/paths.js';
import {plazas,roads} from '../src/districts.js';
import {rounds} from '../src/rounds.js';
import {stairController} from '../src/landings.js';
import {approach,beginTour,onWalk} from '../src/tour.js';
import {townGuide} from '../src/guide.js';
import {passenger} from '../src/passenger.js';
import {advanceTrain} from '../src/rail-line.js';
import {itinerary,castleWalk,distance,between} from '../src/itinerary.js';

import {desk,keep} from '../src/layout.js';
import {deskPose} from '../src/framing.js';
import {deskSecret,touchesCompass} from '../src/reveal.js';

const walk=itinerary(),{length,segments,boarding,alighting,railLength}=walk;
const at=s=>onWalk(s,walk);
const stats={length,railLength,laps:0,connections:0,approachSamples:0,projections:0,crossings:0,frames:0,descents:0,durations:[]};
const dock={x:-40,z:69,yaw:0,pitch:.087};
const near=(p,q,label)=>assert(distance(p,q)<.00002,label);
const name=p=>[p.x.toFixed(3),p.z.toFixed(3)].join(',');
function inspect(a,b){
  assert(clear(a,b),'shortcut across wall '+name(a)+' to '+name(b));
  const n=Math.ceil(distance(a,b)/.092);
  let previous=altitude(a.x,a.z);
  for(let i=1;i<=n;i++){
    const {x,z}=between(a,b,i/n),y=altitude(x,z);
    assert(valid(x,z)&&places[zone(x,z)],'outside street '+name({x,z}));
    assert(Math.abs(y-previous)<.125,'abrupt change of floor '+name({x,z}));
    stats.approachSamples++;previous=y;
  }
}
for(const {a,b} of segments)inspect(a,b);
near(at(0),alighting,'east platform');
near(at(length),boarding,'west platform');
assert.equal(zone(at(0).x,at(0).z),'eastStation');
assert.equal(zone(at(length).x,at(length).z),'westStation');
assert(railLength>200);
assert(!segments.some(({a})=>['gate','study','bridge'].includes(zone(a.x,a.z))));
for(const round of rounds){
  const keeper=round.at(round.duration);
  for(let s=0;s<length;s+=.087)assert(distance(at(s),keeper)>1.2,'keeper on deck');
}
assert.equal(approach({x:22,z:38,yaw:0}),undefined,'fountain is not a road');
function connect(p){
  const path=approach(p,walk);
  assert(path,'no route from '+name(p));
  assert(path.join>=0&&path.join<=length);
  let last=p;
  for(const {a,b} of path.segments){
    near(a,last,'approach gap');inspect(a,b);last=b;
  }
  near(last,at(path.join),'jump at merge');
  stats.connections++;
  return path;
}
for(const p of [...addresses,...plazas,...roads.map(r=>r.at(r.run/2))]){
  const start={yaw:0,pitch:0,...p},path=connect(start),tour=journey(start);
  near(start,tour.step(0,1),'moved at start');
  for(let i=0;i<30*(10+path.length*.54)&&tour.walked<path.length-.1&&!tour.inCar;i++)tour.step(1/30,2);
  assert(tour.walked>=path.length-.1,'stalled on approach from '+name(p));
}
for(let x=-118.21;x<116;x+=1.69)for(let z=-49.37;z<88;z+=1.59){
  if(valid(x,z))connect({x,z,yaw:(x-z)*1.2});
}

// Every point along the arc is a valid start and has a separate walk to the castle.
for(let s=.027;s<length;s+=.53){
  const p=at(s),q=at(s+.1);
  const a=connect({...p,yaw:Math.atan2(q.x-p.x,p.z-q.z)});
  assert(Math.abs(a.join-s)<.001,'wrong projection at '+s);
  for(const {a,b} of castleWalk(p).segments)inspect(a,b);
  stats.projections++;
}
// At the exact intersection the same position must work in both directions.
// Calculate all intersections so a change of street plan cannot skip a case.
const cross=(p,r,q,s)=>(p.x-r.x)*(q.z-s.z)-(p.z-r.z)*(q.x-s.x);
for(let i=0;i<segments.length;i++)for(let j=i+2;j<segments.length;j++){
  const {a,b}=segments[i],{a:c,b:d}=segments[j];
  const det=cross(b,a,d,c);
  if(Math.abs(det)<1e-9)continue;
  const u=cross(c,a,d,c)/det,v=cross(c,a,b,a)/det;
  if(u<=0||u>=1||v<=0||v>=1)continue;
  const p=between(a,b,u);
  for(const [segment,f] of [[segments[i],u],[segments[j],v]]){
    const {a,b,start,end}=segment,yaw=Math.atan2(b.x-a.x,a.z-b.z);
    const path=approach({...p,yaw},walk);
    assert(path.length===0&&Math.abs(path.join-(start+f*(end-start)))<1e-6,'wrong branch at '+name(p));
  }
  stats.crossings++;
}
// Check the tight corner where the lake path meets the folded stair.
for(const [x,z] of [[57.55,68.29],[59.24,66.7],[60.93,65.11]]){
  let p={x,z,yaw:(x-z)*1.2,pitch:0};
  const trip=journey(p);
  for(let i=0;i<160&&trip.walked<26;i++)trip.step(.085,2);
  assert(trip.walked>=26);
}
const entering=journey(dock),leaving=journey({...dock,yaw:Math.PI});
assert(entering.step(.32,1).z<dock.z);
assert.equal(leaving.step(.32,1).z,dock.z);
for(let i=0;i<60;i++)leaving.step(1/30,1);
assert(leaving.step(.02,1).z<dock.z);

// Drive the same timetable, passenger and camera as the browser. Walking
// checks resume only after the door, not across a fictional road between stations.
function journey(start,goal){
  const state={wound:true,track:32,door:0,atStation:-1,dwell:0};
  const train=passenger(state,{style:{}},false),guide=townGuide(state,train);
  const lap=beginTour(start),target=length+lap.approach;
  assert(Math.abs(lap.toWest.length+lap.fromEast.length-target)<1e-6);
  let p=start,inCar=false,walked=0,board,landed=false,closed=false;
  return {get finished(){return p.finished;},get inCar(){return inCar;},get walked(){return walked;},
    step(dt,rate){
      const prev=p,was=inCar;
      advanceTrain(state,dt);
      p=guide.step(p,goal,dt,rate);
      inCar=state.riding||state.crossing;
      if(inCar||was){
        if(!was){
          assert.equal(state.atStation,1);assert.equal(board,undefined,'second train');
          assert(Math.abs(walked-lap.toWest.length)<2,'skipped a stretch before boarding');
          board=state.track;
        }
        if(!inCar){
          assert.equal(state.atStation,0);near(p,alighting,'left train at wrong platform');
          assert(Math.abs(state.track-board-railLength)<.0001);landed=true;
        }
        if(state.crossing)assert(state.door>.97);
        assert(distance(p,prev)<16*dt*rate+.001,'unattached passenger');
      }else{
        walked+=distance(prev,p);
        assert(valid(p.x,p.z)&&clear(prev,p),'invalid step at '+name(p));
        assert(distance(p,prev)<dt*4.27*rate+.0001,'teleport');
        assert(Math.abs(p.yaw-prev.yaw)<=dt*2.89,'sudden turn at '+name(p));
        assert(Math.abs(p.pitch-prev.pitch)<=dt*1.91,'sudden incline at '+name(p));
      }
      if(landed&&!closed&&distance(p,lap.entry)<1e-6&&Math.abs(walked-target)<2)closed=true;
      if(landed&&zone(p.x,p.z)==='study')assert(closed,'early castle from '+name(start));
      if(p.finished){
        assert(board!==undefined&&landed&&closed,'incomplete loop from '+name(start));
        assert(Math.abs(walked-target-castleWalk(lap.entry,goal).length)<2.5);
        stats.laps++;
      }
      return p;
    }};
}
const expected=['pier','quay','willow','willowDeck','willow','quay','orchard','viaduct','orchard',
  'westStation','train','eastStation','highLane','lookout','highLane','bellLane','square','quay',
  'steps','cape','bathsDeck','cape','steps','quay','pier','quay','lane','bridge','gate','study'];
for(let rate=.5;rate<=2;rate+=.25){
  const tour=journey(dock),zones=[];
  let t=0,prev=dock;
  while(t<650&&!tour.finished){
    const dt=[1/60,.085,1/48,1/60,1/30][stats.frames%5],p=tour.step(dt,rate);
    const region=tour.inCar?'train':zone(p.x,p.z);
    if(!tour.inCar&&p.x< -87){
      assert(distance(p,rounds[0].at(t+dt))>.6,'too close to the keeper on the west approach');
    }
    if(zones.at(-1)!==region)zones.push(region);
    prev=p;t+=dt;stats.frames++;
  }
  assert(tour.finished,'stalled');
  near(prev,castleWalk(dock).segments.at(-1).b,'missed final pose');
  assert.deepEqual(zones,expected);
  if(stats.durations.length)assert(t<stats.durations.at(-1).time,'pace must increase');
  stats.durations.push({rate,time:+t.toFixed(2)});
}
const ray=z=>({origin:{x:desk.x,y:keep.y+8.15,z:desk.z+z},direction:{x:0,y:-.683,z:-z}});
assert(touchesCompass(ray(2.4)));
assert(!touchesCompass(ray(6)));
assert(!touchesCompass({...ray(2.4),direction:{x:.7,y:-.683,z:-2.4}}));

// Start anywhere, including inside the library itself. Leave by the front
// door before the town walk, approach the desk only on the final climb.
for(const [width,height] of [[1280,800],[393,852],[852,393],[320,800]]){
  const desk=deskPose(width/height,height);
  for(const p of [desk,boarding,alighting,...addresses]){
    const start={yaw:0,pitch:0,...p},secret=deskSecret(false);
    const tour=journey(start,desk);
    let out=false,arrived=false,q=start;
    const required=new Set(['westStation','train','eastStation','lookout','square','bathsDeck','pier','willowDeck','viaduct']);
    for(let i=0;i<4300&&!tour.finished;i++){
      q=tour.step(.06,2);
      const place=tour.inCar?'train':zone(q.x,q.z);
      required.delete(place);
      if(place!=='study'){assert(!arrived,'left the finale');out=true;}
      if(place==='study'&&out){
        assert(!required.size,'missed '+[...required].join(',')+' from '+name(p));
        arrived=true;
      }
      secret.update(.06,q);
      assert(!secret.found&&secret.lift===0,'early reveal');
    }
    assert(tour.finished&&arrived,'failed to finish from '+name(start));
    near(q,desk,'final framing');
    assert(Math.cos(q.yaw-desk.yaw)>.999999&&q.pitch===desk.pitch);
    secret.update(3,q);assert.equal(secret.lift,0,'just looking at the desk');
    secret.open();
    for(let i=0;i<90&&!secret.ready;i++)secret.update(.03,q);
    assert(secret.ready&&secret.lift===1);
    secret.update(.03,dock);assert(!secret.ready&&!secret.found&&!secret.lift);
  }
}
// Keep the same lap through a look around, even on a crossing, and
// through a rotation or a pause inside the final few metres.
for(const move of [false,true]){
  const state={wound:true,track:32,door:0,atStation:-1,dwell:0};
  const train=passenger(state,{style:{}},false),guide=townGuide(state,train);
  const desktop=deskPose(1.6,800),phone=deskPose(393/852,852);
  let p={...boarding},goal=desktop,rides=0,switched=false,turned=false,closed=false,framed=false;
  let entry=boarding;
  for(let i=0;i<8400&&!p.finished;i++){
    const prev=p,was=state.riding;
    advanceTrain(state,.05);
    p=guide.step(p,goal,.05,2);
    assert(Number.isFinite(p.x+p.z+p.yaw+p.pitch)&&distance(p,prev)<1.61,'invalid handover');
    if(state.riding&&!was)rides++;
    if(state.riding||state.crossing)continue;
    const area=zone(p.x,p.z);
    if(!switched&&rides===1&&area==='square'){
      guide.stop();
      guide.resize();
      switched=true;
      if(move){
        // A new position, even after the last train, starts a full turn.
        p={pitch:0,yaw:0,...addresses.find(q=>q.id==='bathsDeck')};
        entry=beginTour(p).entry;
      }else p={...p,yaw:p.yaw+2.8};
    }
    if(switched&&rides===1+Number(move)&&distance(p,entry)<1e-6)closed=true;
    if(switched&&area==='study'){
      assert(closed,'went to castle before coming back to the starting point');
      if(!turned){
        goal=phone;guide.resize();turned=true;
      }else if(!framed&&distance(p,goal)<.63){
        guide.stop();goal=desktop;framed=true;
      }
    }
  }
  assert(switched&&closed&&framed&&p.finished);
  assert.equal(rides,move?2:1);
  near(p,desktop,'new screen size not honoured');
}

// The same controller used in the browser must freeze on a tread and
// either reverse to the original landing or resume down to street level.
for(const h of homes.filter(h=>h.levels>1))for(let floor=1;floor<h.levels;floor++){
  for(const sign of [-1,1]){
    const state={},stairs=stairController(state,false);
    state.level=floor;state.upstairs=h.id;
    stairs.begin(h,0,h.goal,true);
    let p=h.goal;
    for(let i=0;i<160;i++)p=stairs.advance(1/60,p.yaw,p.pitch,1);
    assert(state.onStairs&&!stairs.locked);
    const stopped=stairs.advance(1,p.yaw,p.pitch,0);
    near(stopped,p,'drift on stair');
    assert.equal(stopped.y,p.y);assert.equal(stopped.yaw,p.yaw);
    for(let n=0;state.onStairs&&n<1200;n++){
      const q=stairs.advance(1/60,p.yaw,p.pitch,sign*2);
      assert.equal(q.yaw,p.yaw,'automatic turn on a guided stair');
      assert.equal(q.pitch,p.pitch,'automatic tilt on a guided stair');
      p=q;
    }
    assert(!state.onStairs,h.name+' stuck');
    assert.equal(state.level,sign<0?floor:0);
    near(p,h.goal,'landing');
    stats.descents++;
  }
}
console.log('PASS',JSON.stringify(stats));
