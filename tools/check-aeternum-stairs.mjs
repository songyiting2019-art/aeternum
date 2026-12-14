// Run with node tools/check-aeternum-stairs.mjs. Sample the same automatic
// controller as the walk, including the exact instant free look takes over.
import assert from 'node:assert/strict';
import {homes,floorRise,local} from '../src/addresses.js';
import {doorPoint} from '../src/settlement.js';
import {altitude,zone,valid} from '../src/paths.js';
import {stairPath,stairController,onLanding} from '../src/landings.js';

const houses=homes.filter(h=>h.levels>1);
const stats={houses:houses.length,flights:0,guided:0,runs:0,frames:0,resumes:0};
const frames=[[1/60],[1/30],[1/120],[.016,.019,.042,.008,.085,.017,.034]];
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);
const eps=1e-7;
function trips(h,from,to,guided){
  const name=h.name+' '+from+' → '+to;
  const starts=[h.goal,
    {...doorPoint(h,0,-1.52),yaw:-h.yaw+Math.PI-.01,pitch:1.36},
    {...doorPoint(h,.39,-3.05),yaw:-h.yaw-3*Math.PI+.01,pitch:-1.36},
    {...doorPoint(h,0,h.shop?-6.53:-h.d+2.55),yaw:-h.yaw+1.12,pitch:-.5}];
  if(!from&&h.wing)starts.push({...doorPoint(h,h.wing*(h.w/2+.96),1.24-h.d),
    yaw:-h.yaw-h.wing*Math.PI/2,pitch:.21});
  const near=h.shop&&{...doorPoint(h,from?1.66:2.02,h.stair.z),yaw:-h.yaw+1.3,pitch:-.18};
  if(near)starts.push(near);
  for(const start of starts){
    if(from)assert(onLanding(h,start.x,start.z),name);
    else{
      assert(valid(start.x,start.z)&&zone(start.x,start.z)===h.id,name);
      assert(Math.abs(altitude(start.x,start.z)-h.y)<eps);
    }
    const path=stairPath(h,from,to,start);
    const source={...start,y:h.y+floorRise(from)};
    const goal={...h.goal,y:h.y+floorRise(to)};
    const {yaw,pitch}=start;
    const finish=(state,at)=>{
      assert.equal(state.level,to);
      assert.equal(state.upstairs,to?h.id:'');
      assert.equal(state.onStairs,null);
      assert(gap(goal,at)<eps&&at.yaw===yaw,name+' landing');
      assert(at.pitch===pitch&&!at.aim,name+' secondary aim');
      assert.equal(at.upper,Number(to>0));
    };
    for(const cadence of frames){
      const state={},stairs=stairController(state,false);
      state.level=from;state.upstairs=from?h.id:'';
      stairs.begin(h,to,start,guided);
      assert.equal(stairs.locked,!guided);
      let p=state.onStairs,elapsed=0,i=0;
      assert(gap(p,source)<eps&&Math.abs(p.yaw-start.yaw)<eps&&Math.abs(p.pitch-start.pitch)<eps,
        name+' snapped to initial pose');
      while(state.onStairs){
        const dt=cadence[i++%cadence.length];
        elapsed+=dt;
        assert(elapsed<path.duration+.086,name+' stalled');
        const q=stairs.advance(dt,p.yaw,p.pitch);
        const sample=path.at(elapsed);
        assert(gap(q,sample)<eps&&Math.abs(q.yaw-sample.yaw)<eps&&Math.abs(q.pitch-sample.pitch)<eps,
          name+' frame-rate dependence');
        assert((q.y-p.y)*Math.sign(to-from)>=-eps,name+' height reversed');
        if(start===near&&Math.abs(q.y-source.y)<eps)
          assert(local(h,q.x,q.z).u>=local(h,p.x,p.z).u-eps,name+' backed away from stair');
        assert(gap(q,p)<=3.62*dt+eps,name+' position jump');
        // A smooth 360° turn used to pass both the rate and landing checks.
        assert.equal(q.yaw,yaw,name+' turned with the stairs');
        assert.equal(q.pitch,pitch,name+' tilted with the stairs');
        assert(Math.abs(q.upper-p.upper)<=.65*dt+eps,name+' lighting jump');
        if(!state.onStairs)assert(gap(p,q)<.003,name+' did not settle');
        p=q;
      }
      finish(state,p);
      assert(!stairs.locked);
      stats.runs++;stats.frames+=i;
    }
    // Reduced motion skips the walk and preserves the same view.
    const state={},stairs=stairController(state,true);
    state.level=from;state.upstairs=from?h.id:'';
    stairs.begin(h,to,start,guided);
    finish(state,stairs.advance(1/60,start.yaw,start.pitch));
  }
}
function lookAround(h,k){
  const state={},stairs=stairController(state,false);
  state.level=k;state.upstairs=h.id;
  stairs.begin(h,0,h.goal,true);
  let p=state.onStairs;
  const dt=1/60;
  for(let i=0;i<190;i++)p=stairs.advance(dt,p.yaw,p.pitch);
  const tread=p;
  p=stairs.advance(dt,p.yaw+Math.PI+.02,.58,0);
  assert.equal(gap(tread,p),0);
  for(let i=0;i<1200&&state.onStairs;i++){
    // Move the view again while walking, and keep it through the landing.
    const yaw=p.yaw+(i===15?.85:0),pitch=p.pitch-(i===15?.49:0);
    const q=stairs.advance(dt,yaw,pitch,1);
    assert.equal(q.yaw,yaw,h.name+' lost manual heading');
    assert.equal(q.pitch,pitch,h.name+' lost manual pitch');
    if(i===15)assert(gap(tread,q)>.01,h.name+' waited to refocus');
    p=q;
  }
  assert(!state.onStairs&&state.level===0,h.name+' failed to resume');
  stats.resumes++;
}
for(const h of houses)for(let k=1;k<h.levels;k++){
  trips(h,k-1,k,false);trips(h,k,k-1,false);stats.flights+=2;
  trips(h,k,0,true);stats.guided++;
  lookAround(h,k);
}
console.log('PASS',stats,'no automatic yaw or pitch');
