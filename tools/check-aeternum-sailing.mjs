// Run with node tools/check-aeternum-sailing.mjs. Use both actual valley
// plans. Probe the boat's whole turning circle at each stop, including the
// rocks just beyond the moon steps and the otherwise open river arch.
import assert from 'node:assert/strict';
import {planValley} from '../src/valley-plan.js';
import {groundSampler} from '../src/terrain.js';
import {valid,zone} from '../src/paths.js';
import {roadDistance} from '../src/districts.js';
import {quayDistance} from '../src/promenade.js';
import {shoreline} from '../src/layout.js';
import {berths,boatView,maxSpeed,sailboat,vessels} from '../src/sailing.js';
import {biteWindow,startCast,pull,advanceCast,tacklePose,fishingView} from '../src/fishing.js';

const {hypot,sin,cos,PI,abs}=Math;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const stats={casts:0,collisions:0,turns:0,frames:0};
for(const side of [-1,1]){
  for(const random of [0,.5,.999999])for(const delay of [-.201,-.001,.001,.65,biteWindow-.001,biteWindow+.001]){
    const cast=startCast(side,()=>random);
    assert(cast.biteAt>=2&&cast.biteAt<=6);
    const expected=delay<0?'early':delay<biteWindow?'caught':'late';
    advanceCast(cast,cast.biteAt+delay);pull(cast);
    assert.equal(cast.phase,expected);
    advanceCast(cast,.48);pull(cast);
    assert.equal(cast.phase,expected,'a second press changed the result');
    const pose=tacklePose(side,cast);
    assert.equal(tacklePose(-side,cast).lift,0);
    if(expected==='caught')assert(pose.lift>.92);
    advanceCast(cast,1.44);
    if(expected!=='caught')assert.equal(tacklePose(side,cast).lift,0);
    for(const aspect of [.45,1.6,2.16]){
      const view=fishingView(side,aspect,pose.lift);
      assert(valid(view.x,view.z)&&zone(view.x,view.z)==='willowDeck');
    }
    stats.casts++;
  }
  for(const dt of [.008,.017,1/30,.085]){
    const cast=startCast(side,()=>.41);
    let duration=0;
    while(cast.phase!=='late'){
      const {depth}=tacklePose(side,cast);
      if(cast.phase==='bite'){
        duration+=dt;
        if(cast.since>.14)assert(depth>.37);
      }else assert(depth<.07);
      advanceCast(cast,dt);
    }
    assert(abs(duration-biteWindow)<dt+.00001);
  }
}

for(const detailed of [true,false]){
  const plan=planValley(detailed),at=groundSampler(plan.mesh);
  const boat=sailboat(at,plan);
  const rocks=plan.rocks.filter(([,x,y,z,w,h,d])=>z>40&&y+Math.max(w,h,d)>-.35);
  const reset=(p,angle=p.angle)=>{
    Object.assign(boat,{x:p.x,z:p.z,angle});boat.board();
  };
  for(const [id,port] of berths.entries()){
    const {x,z}=port.landing;
    assert(valid(x,z)&&zone(x,z)===port.id);
    reset(port);
    assert.equal(boat.dockAt(),id);
    assert(!boat.land(1-id)&&boat.aboard);
    assert.deepEqual(boat.land(id),port.landing);
    boat.step(1,1,-1);assert.equal(dist(boat,port),0);
    boat.board();
    for(let i=0;i<100;i++)boat.step(.016,0,-1);
    assert(dist(boat,port)>6.9&&!boat.blocked&&boat.speed>4);
    const speed=boat.speed;
    boat.step(.1,0,0);
    assert(boat.speed>0&&boat.speed<speed);
    for(let i=0;i<70;i++)boat.step(.085,0,0);
    assert.equal(boat.speed,0);
    boat.step(.085,0,1);assert(boat.speed<0);
  }
  for(const p of [{x:-45,z:115},{x:3,z:98},{x:64,z:109},...berths]){
    for(let k=0;k<36;k++){
      reset(p,k*PI/18);
      for(let n=0;n<780&&!boat.blocked;n++){
        const dt=[.085,.016,.043,.071][n%4],last={x:boat.x,z:boat.z};
        boat.step(dt,0,-1);stats.frames++;
        assert(dist(boat,last)<=maxSpeed*dt+.00001);
        assert(hypot(boat.x,boat.z)<shoreline-11.49);
      }
      assert(boat.blocked&&boat.speed===0,'failed to stop '+JSON.stringify([p,k]));
      const {x,z}=boat;
      for(const [,a,,b,w,h,d] of rocks)assert(hypot(x-a,z-b)>5.56+Math.max(w,h,d),'rock');
      // The stationary hull cannot pivot. Sample its sides all the way
      // to the bow instead of assigning it a second full turning circle.
      for(const o of vessels.slice(1))for(let j=-36;j<=36;j++){
        const t=j/36;
        const half=1.404*(1-t*t)**.718*(1-.146*t);
        for(const sign of [-1,1]){
          const u=sign*half*o.scale,v=t*3.76*o.scale;
          const dx=o.x+u*cos(o.angle)+v*sin(o.angle)-x;
          const dz=o.z-u*sin(o.angle)+v*cos(o.angle)-z;
          assert(hypot(dx,dz)>5.7,'anchored boat '+[x,z]);
        }
      }
      for(let j=0;j<48;j++){
        const a=j*PI/24,u=x+5.63*sin(a),v=z+5.63*cos(a);
        assert(at(u,v)<0&&quayDistance(u,v)>.01&&roadDistance(u,v)>.01,'shore '+[p.x,k,u,v]);
        const pose=boatView(boat,{yaw:a,pitch:0},j,true,.46,false);
        assert(Number.isFinite(pose.y)&&pose.y>1);stats.turns++;
      }
      for(let j=0;j<16;j++)boat.step(.05,0,1);
      assert(dist(boat,{x,z})>.33&&!boat.blocked,'cannot reverse '+[x,z]);
      stats.collisions++;
    }
  }
}
console.log('PASS',stats);
