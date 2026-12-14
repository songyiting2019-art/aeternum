// Run with node tools/check-aeternum-seams.mjs. Walking clearance alone
// misses overlaps at the edges of the path and offsets on distant roofs.
import assert from 'node:assert/strict';
import {T,V,Batch,assemble} from '../src/atelier.js';
import {homes,addresses} from '../src/addresses.js';
import {valid,clear,route} from '../src/paths.js';
import {startingPose} from '../src/framing.js';
import {willowApron} from '../src/promenade.js';
import {bellLanding} from '../src/back-lanes.js';
import {stations,roads,plazas,stationStair} from '../src/districts.js';
import {landing} from '../src/lanes.js';
import {shoreHouses,shoreAt,doorPoint} from '../src/settlement.js';
import {bedBack,bedRun,bedStart,bedEnd,soilHeight,capRise,cheek,capHalf,toeWidth} from '../src/quay-steps.js';
import {skyline,flueStack} from '../src/rooftops.js';
import {vapour} from '../src/look/vapour.js';
import {hearths,hasFire,smokestack,funnel,exhaust} from '../src/chimneys.js';
import {carPose,advanceTrain,insideTunnel,lineLength,railPose,trackDistance} from '../src/rail-line.js';
import {planValley} from '../src/valley-plan.js';
import {groundSampler} from '../src/terrain.js';
import {cliffTrees,ravines} from '../src/gorges.js';

const stats={junctions:0,joins:0,departures:0,bedSamples:0,roofs:0,hearths:0,smokeFrames:0,
  moving:0,stopping:0,platform:0,tunnel:0,maxError:0};
const epsilon=.00001;
const close=(a,b,label)=>assert(Math.abs(a-b)<epsilon,label+' '+a+' vs '+b);

// Every inspection link must be a real walkable place, on either screen
// shape. In particular avoid trapping a visitor against a shop or a pier.
for(const [w,h] of [[1440,896],[393,852]]){
  globalThis.innerWidth=w;globalThis.innerHeight=h;
  for(const id of ['glassSteps','pierLight','plumSmoke']){
    const p=startingPose(id);
    assert(valid(p.x,p.z)&&clear(p,{x:p.x+.32*Math.sin(p.yaw),z:p.z-.32*Math.cos(p.yaw)}),id);
    for(const target of addresses){
      assert(route(p,target).length,id+' to '+target.id);
      stats.departures++;
    }
  }
}

// Convex footprint in local coordinates. Check both sides of every stair
// including the full width of the apron, not just the centre of the path.
function onEdge(poly,u,v,where){
  let nearest=Infinity;
  for(let i=0;i<poly.length;i++){
    const [a,b]=poly[i],[x,z]=poly[(i+1)%poly.length];
    const len=Math.hypot(x-a,z-b);
    assert(len>.001,'degenerate edge '+where);
    const d=((x-a)*(v-b)-(z-b)*(u-a))/len;
    assert(d>-epsilon,'unsupported '+where+' '+[u,v,d]);
    nearest=Math.min(nearest,d);
  }
  close(nearest,0,where+' overlap');
}
for(const p of plazas){
  const poly=landing(p);
  for(const [dx,dz] of p.links)for(const [x,z] of poly){
    assert(x*dx+z*dz<p.setback+epsilon,p.id+' paving past an approach');
  }
  for(const r of roads){
    if(r.from!==p&&r.to!==p)continue;
    for(const k of [-1,0,1]){
      const q=r.at(r.from===p?0:r.run,r.half*k);
      onEdge(poly,q.x-p.x,q.z-p.z,p.id);
    }
    stats.joins++;
  }
  const station=stations.find(s=>s.id===p.id);
  if(station){
    const {start,run,count,half,post}=stationStair;
    assert(post+.103<half,'post beyond tread '+station.name);
    for(const u of [-half,0,half]){
      const q=station.at(u,start+(count+.5)*run+.0195);
      onEdge(poly,q.x-p.x,q.z-p.z,station.name);
    }
  }
  for(const h of homes.filter(h=>h.street===p.id)){
    for(const u of [-h.yard.half,0,h.yard.half]){
      const q=doorPoint(h,u,h.yard.length);
      onEdge(poly,q.x-p.x,q.z-p.z,h.name);
    }
  }
  stats.junctions++;
}

// The two landings which connect new flights to pre-existing, slanted
// paving have no square junction. Sample along the whole joint as well.
for(const [where,poly,start] of [['lakeGate',willowApron,true],['turn',bellLanding().plans[0],false]]){
  const road=roads.find(r=>(start?r.from:r.to).id===where);
  for(let i=-40;i<=40;i++){
    const {x,z}=road.at(start?0:road.run,road.half*i/40);
    onEdge(poly,x,z,where);
  }
  stats.joins++;
}

for(const h of shoreHouses){
  const w=toeWidth(h),a=shoreAt(h,-w),c=shoreAt(h,w);
  for(let i=0;i<=64;i++){
    close(shoreAt(h,w*(i/32-1)),a+(c-a)*i/64,'bend in stair threshold');
  }
  const {out,low,steps,tread,rise,half}=h.yard;
  const inside=bedStart(h);
  assert(inside>half+cheek&&inside<half+cheek+capHalf);
  for(const side of [-1,1])for(let i=0;i<=100;i++)for(const j of [0,1]){
    const t=j?i/100:0,f=j?1:i/100;
    const u=side*(inside+t*(bedEnd(h)-inside));
    const v=bedBack+f*(bedRun(h,u)-bedBack);
    const {x,z}=doorPoint(h,u,v);
    const grass=soilHeight(h,x,z,t,f,low,v);
    const rim=low+capRise+rise*Math.min(steps,Math.max(0,(out-v)/tread));
    assert(grass<rim-.019,h.seed+' grass above the coping');
    stats.bedSamples++;
  }
}

// Measure the actual highest course in the baked batch. Do not predict
// the mouth by repeating the generator's formula for the chimney height.
function topCentre(batch,material){
  const xyz=batch.buffer(material).p;
  const box=new T.Box3(),point=new V();
  let top=-Infinity;
  for(let i=1;i<xyz.length;i+=3)top=Math.max(top,xyz[i]);
  for(let i=0;i<xyz.length;i+=3)if(top-xyz[i+1]<epsilon)box.expandByPoint(point.fromArray(xyz,i));
  assert(!box.isEmpty());
  return box.getCenter(point);
}
const pose=new T.Matrix4(),source=new V(),scale=new V();
function checkThroat(mesh,index,tip){
  mesh.getMatrixAt(index,pose);
  assert(pose.elements.every(Number.isFinite));
  // The zero-height section of the plume, expressed in unit mesh space.
  source.set(0,-.668/1.46,0).applyMatrix4(pose);
  const error=source.distanceTo(tip);
  assert(error<epsilon,mesh.name+' mouth drift '+error);
  stats.maxError=Math.max(stats.maxError,error);
  if(mesh.geometry.hasAttribute('age'))assert.equal(mesh.geometry.attributes.age.getX(index),-1);
  stats.smokeFrames++;
}
for(const detailed of [true,false]){
  const material=()=>new T.MeshStandardMaterial({vertexColors:true});
  const m={stone:material(),brass:material(),plain:material()};
  if(detailed){m.dressed=material();m.art={vapour};}
  assemble(m,()=>{
    const root=new T.Group(),tips=[];
    for(const h of homes){
      const b=new Batch(),style=skyline(h),q=doorPoint(h,0,0);
      b.at(q.x,h.y,q.z,h.yaw);
      const tip=flueStack(b,h,style,h.levels*3.42+1.18);
      if(style.dome){
        assert.equal(tip,null);assert(!hasFire(h));continue;
      }
      assert(tip.distanceTo(topCentre(b,m.dressed??m.stone))<epsilon,h.name);
      if(hasFire(h))tips.push(tip);
      stats.roofs++;
    }
    assert(tips.length>0);
    const smoke=hearths(root,tips),cloud=root.getObjectByName('hearths');
    const per=cloud.count/tips.length;
    assert(Number.isInteger(per));
    for(let k=0;k<=360;k++){
      smoke(k/30);
      tips.forEach((tip,i)=>checkThroat(cloud,i*per,tip));
    }
    stats.hearths+=tips.length;
    const locomotive=new Batch();
    smokestack(locomotive,0x333333,0xffca48);
    const tip=topCentre(locomotive,m.brass);
    assert(tip.distanceTo(funnel)<epsilon,'funnel height');
    const engine=new T.Object3D(),steam=exhaust(root,engine);
    const billows=root.getObjectByName('locomotive exhaust');
    const state={wound:true,track:0,dwell:0,atStation:-1};
    const dt=detailed?1/60:1/30;
    let t=0,last=0;
    while(state.track<lineLength&&t<145){
      t+=dt;
      advanceTrain(state,dt);
      const {x,y,z,yaw,pitch}=carPose(state.track,0);
      engine.position.set(x,y,z);
      engine.rotation.set(0,yaw,pitch,'YXZ');
      engine.updateMatrix();
      steam(t,state);
      const tunnel=insideTunnel(state.track+tip.x);
      if(tunnel||state.dwell){
        if(tunnel)stats.tunnel++;
        else stats.platform++;
        if(detailed&&billows.visible)assert(billows.geometry.attributes.age.getX(0)>=0);
      }else{
        assert(billows.visible);
        checkThroat(billows,0,tip.clone().applyMatrix4(engine.matrix));
        if((state.track-last)/dt<12)stats.stopping++;
        stats.moving++;
      }
      for(let i=0;i<billows.count;i++){
        billows.getMatrixAt(i,pose);
        assert(pose.elements.every(Number.isFinite));
        assert(scale.setFromMatrixScale(pose).lengthSq()>0);
      }
      last=state.track;
    }
    assert(state.track>=lineLength);
    state.wound=false;steam(t+1.9,state);
    assert(!billows.visible,'steam left after an idle jump');
    state.wound=true;steam(0,state);
    checkThroat(billows,0,tip.clone().applyMatrix4(engine.matrix));
  });
}
assert(stats.stopping&&stats.platform&&stats.tunnel);
// The lake must extend through each rear arch. Check the actual triangulated
// slopes after excavation, including both edges of the track and tree roots.
{
  const {mesh,grove}=planValley(),land=groundSampler(mesh);
  const original=grove.length;
  cliffTrees(grove,land);
  assert(grove.length>original);
  for(const [i,{x,y,z,h}] of grove.entries()){
    assert(Math.abs(y-land(x,z))<.007,'Unsupported tree at '+[x,z]);
    if(i>=original)assert(trackDistance(x,z)>3.3+.254*h,'Branches in the train corridor');
  }
  assert.equal(ravines.length,3);
  for(const {start,end,at,bend,reach} of ravines){
    for(let v=-3;v<=reach-3;v+=.1)for(const d of [-.6,0,.6]){
      assert(land(...at(bend(v)+d,v))<0,'Blocked water below span '+start);
    }
    for(let s=start+3;s<end-3;s+=.1){
      const {x,y,z,yaw}=railPose(s);
      for(const d of [-2.2,-1,0,1,2.2]){
        const bank=land(x+d*Math.sin(yaw),z+d*Math.cos(yaw));
        assert(y-bank>.7,'Bank intersects the track at '+s);
      }
    }
  }
  stats.ravines=ravines.length;stats.roots=grove.length;
}
console.log('PASS seams (both looks)',stats);
