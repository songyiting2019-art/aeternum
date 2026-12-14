// Run with node tools/check-aeternum-layout.mjs. All tests use the scene's survey.
import assert from 'node:assert/strict';
import {radius,centerY,shoreline,shops} from '../src/layout.js';
import {houses,orchard,setback,height} from '../src/settlement.js';
import {railPose,railSection,carPose,carCount,lineLength,trackDistance,advanceTrain,nextDistance,stops,stopMarks,dwellTime,
  platformHalf,platformInner} from '../src/rail-line.js';
import {baseHeight,laneAt} from '../src/terrain.js';
import {zone,valid} from '../src/paths.js';
import {quayDistance} from '../src/promenade.js';

// Check the terraces independently. Two roofs that miss one another can
// still leave a buttress in the neighbour's eave, especially on a steep lot.
function outlines(h){
  const {x,z,cos,sin,w,d,yard:p}=h,parts=[];
  function add(kind,u,v,width,depth){
    parts.push({kind,cos,sin,x:x+cos*u+sin*v,z:z-sin*u+cos*v,w:width,d:depth});
  }
  add('eave',0,0,w+1.18,d+2);
  if(!p)return parts;
  if(h.access!=='ledge'){
    add('approach',0,(d+p.length)/2,2*p.half+(p.steps>=6?.46:0),p.length);
    return parts;
  }
  const end=d/2+p.length,outer=-h.exit*p.span;
  add('terrace',0,(d+p.length+.13)/2,2*p.span+.26,p.length+.13);
  add('planter',outer-h.exit*.324,(d+p.length)/2,.82,p.length);
  for(const t of [.036,.354,.667])add('buttress',outer*(1-2*t),end+.048,.62,.644);
  if(h.bank)add('bank wall',h.bank*(w/2+1.56),0,3.14,d+1.58);
  return parts;
}
const lots=houses.map(outlines);
function separate(a,b){
  function reach(h,x,z){
    return h.w*.5*Math.abs(h.cos*x-h.sin*z)+h.d*.5*Math.abs(h.sin*x+h.cos*z);
  }
  return [a,b].some(h=>[[h.cos,-h.sin],[h.sin,h.cos]].some(([x,z])=>
    Math.abs(x*(b.x-a.x)+z*(b.z-a.z))>reach(a,x,z)+reach(b,x,z)+.14));
}
const levels=houses.map(h=>h.y).sort((a,b)=>a-b);
const low=levels[0],high=levels.at(-1);
assert.ok(high-low>22&&levels[Math.floor(levels.length/2)]-low>7,'Check hillside settlement');
for(const [i,h] of houses.entries()){
  const iHouse=i;
  for(let j=i+1;j<houses.length;j++)for(const a of lots[i])for(const b of lots[j]){
    assert.ok(separate(a,b),'Overlap between '+[i,a.kind]+' and '+[j,b.kind]);
  }
  if(h.shop){
    const door=shops.find(s=>s.id===h.shop);
    assert.ok(Math.hypot(h.x+h.sin*h.d/2-door.x,h.z+h.cos*h.d/2-door.z)<.01);
    assert.equal(h.y,door.y);
  }else{
    assert.ok(Math.abs(baseHeight(h.x,h.z)-h.y)<3,'House far from original slope at '+[h.x,h.z]);
  }
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    const x=h.x+(h.cos*h.w*i+h.sin*h.d*j)/10;
    const z=h.z+(h.cos*h.d*j-h.sin*h.w*i)/10;
    const delta=height(x,z)-h.y;
    assert.ok(laneAt(x,z)<=0,'Hillside trail enters building at '+[x,z]);
    assert.ok(trackDistance(x,z)>4.5,'Building too close to rail at '+[x,z]);
    assert.ok(delta>-.9&&delta<.05,'Check foundation at '+[x,z]);
    if(!h.shop&&valid(x,z)){
      const u=h.w*i/10,v=h.d*(j/10-.5);
      const front=Math.abs(u)<.4&&v>=-2.26;
      const side=h.porch?.sign&&h.porch.steps>=6&&Math.abs(v+h.d-1.24)<.36;
      assert.equal(zone(x,z),'house'+iHouse,'Another route cuts through '+iHouse);
      assert.ok(front||side||Math.abs(u)<h.w*.5-.4&&v<-.39&&v> -h.d+.38,'Walk through wall at '+[x,z]);
    }
  }
}
for(const [x,z,planter] of orchard){
  if(!planter)assert.ok(quayDistance(x,z)>1.15,'Tree root on the waterfront coping at '+[x,z]);
  assert.ok(laneAt(x,z)<0,'Tree on hillside trail at '+[x,z]);
  assert.ok(trackDistance(x,z)>6,'Tree too close to rail at '+[x,z]);
  assert.ok(!valid(x,z)&&height(x,z)>1,'Tree on a path or in water at '+[x,z]);
  assert.ok(houses.every(h=>setback(h,x,z)>2),'Tree against a wall at '+[x,z]);
}
for(let s=0;s<lineLength;s+=.25){
  const {x,y,z,yaw,pitch}=railPose(s);
  assert.ok(Math.abs(pitch)<.085&&Math.hypot(x,y-centerY,z)<radius-7,'Check rail grade or rim at '+s);
  for(let side=-2.75;side<=2.75;side+=.25){
    assert.ok(height(x+side*Math.sin(yaw),z+side*Math.cos(yaw))<y-.55,'Track blocked at '+s);
  }
}

// A straight platform can pass a centre check yet foul a coach at either
// end of a bend. Measure the offset over both faces of both platforms.
for(const s of stops)for(const side of [-1,1]){
  for(let j=-80;j<=80;j++){
    const mark=s+j*platformHalf/80;
    const [x,,z]=railSection(railPose(mark),side*platformInner);
    assert.ok(Math.abs(trackDistance(x,z)-platformInner)<.035,'Platform edge off curve '+mark);
    for(let i=-36;i<=36;i++){
      const car=carPose(mark+i*.1,0),u=x-car.x,v=z-car.z;
      const along=u*Math.cos(car.yaw)-v*Math.sin(car.yaw);
      const across=u*Math.sin(car.yaw)+v*Math.cos(car.yaw);
      if(Math.abs(along)<=3.37)assert.ok(Math.abs(across)>1.75,'Coach meets platform '+mark);
    }
  }
}
// Simulate two revolutions, including cars still on the previous side of
// the seam. Check forward travel, turn continuity and actual body spacing.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const consist=head=>Array.from({length:carCount},(_,i)=>carPose(head,i));
let metres=0,frames=0,previous=consist(0),endGap=Infinity;
const timetable={track:0,wound:true,atStation:-1,dwell:0,door:0};
const arrivals=[];
let parked=0;
for(const s of stopMarks)assert.ok(nextDistance(s-4,1)-s<.01,'Train overshot station');
while(metres<2*lineLength){
  assert.ok(frames<10000);
  const was=timetable.dwell;
  advanceTrain(timetable,1/60);
  const next=timetable.track,cars=consist(next);
  if(timetable.dwell>0){
    if(!was)arrivals.push(timetable.atStation);
    else assert.equal(next,metres);
    assert.ok(Math.abs(next%lineLength-stopMarks[timetable.atStation])<1e-5,'Wrong carriage at platform');
    parked++;
  }else if(next===metres)assert.ok(was>0,'Stuck train');
  assert.ok(next>=metres&&next-metres<.25,'Unexpected speed');
  for(const [i,p] of cars.entries()){
    const last=previous[i];
    const forward=(p.x-last.x)*Math.cos(last.yaw)-(p.z-last.z)*Math.sin(last.yaw);
    assert.ok(forward>=-1e-7&&gap(p,last)<.26&&Math.cos(p.yaw-last.yaw)>.999,'Car jump at '+next);
    if(i){
      const ahead=cars[i-1],mid=railPose(next-(i-.5)*7.68);
      const reach=q=>3.37*Math.abs(Math.cos(mid.yaw-q.yaw))+1.6*Math.abs(Math.sin(mid.yaw-q.yaw));
      const separation=(ahead.x-p.x)*Math.cos(mid.yaw)-(ahead.z-p.z)*Math.sin(mid.yaw);
      endGap=Math.min(endGap,separation-reach(ahead)-reach(p));
      assert.ok(Math.abs(gap(p,ahead)-7.6)<.15&&endGap>.12,'Car spacing at '+next);
    }
  }
  previous=cars;metres=next;frames++;
}
const lapSeconds=frames/120;
assert.deepEqual(arrivals,[0,1,0,1]);
assert.ok(Math.abs(parked/60-dwellTime*4)<.1);
assert.ok(lapSeconds>62&&lapSeconds<71,'Check train timing '+lapSeconds);
for(let x=-154;x<=154;x++)for(let z=-154;z<=154;z++){
  if(x*x+z*z>shoreline**2)continue;
  const y=height(x,z);
  assert.ok(Number.isFinite(y)&&y<centerY+Math.sqrt(radius**2-x*x-z*z),'Invalid terrain at '+[x,z]);
}
console.log('Layout OK',{houses:houses.length,low,high,orchard:orchard.length,lineLength,lapSeconds,endGap});
