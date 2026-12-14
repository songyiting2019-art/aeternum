// Kinematics of the clockmaker's display, in the same millimetres as the cuts.
import assert from 'node:assert/strict';
import {T,Batch,assemble} from '../src/atelier.js';
import {carCount,lineLength} from '../src/rail-line.js';
import {modelRailway,lap,truck,gauge,spacing,poseAt} from '../src/look/model-track.js';
import {finishes} from '../src/look/clock-metal.js';
import {cutTeeth,wheels,escapement} from '../src/look/pinions.js';
import {towerWheels} from '../src/look/tower-clock.js';

const {PI,hypot,sin,cos}=Math;
const turn=(g,d)=>g.phase+d*g.speed;
// Measure the clearance of the actual cut outline on both flanks. Only
// segments whose X interval reaches the possible contact region are needed.
function gap(a,b,contours,d){
  const length=a.pitch+b.pitch;
  const theta=Math.atan2(b.y-a.y,b.x-a.x);
  const outline=(j,dx)=>{
    const t=turn(j?b:a,d)-theta,c=cos(t),s=sin(t);
    const line=contours[j].map(([x,y])=>[x*c-y*s+dx,y*c+x*s]);
    return line.flatMap(([x,y],k)=>{
      const [u,v]=line[(k+1)%line.length];
      if(Math.min(x,u)>a.pitch+56||Math.max(x,u)<a.pitch-56)return [];
      return [{x,y,u,v}];
    });
  };
  let min=Infinity;
  const side=({x,y,u,v},p,q)=>(p-x)*(v-y)-(q-y)*(u-x);
  function vertex(x,y,e){
    const a=e.u-e.x,b=e.v-e.y;
    const t=Math.max(0,Math.min(1,((x-e.x)*a+(y-e.y)*b)/(a*a+b*b)));
    min=Math.min(min,hypot(x-e.x-a*t,y-e.y-b*t));
  }
  const left=outline(0,0),right=outline(1,length);
  for(const p of left)for(const q of right){
    if(Math.max(p.y,p.v)+10<Math.min(q.y,q.v)||Math.max(q.y,q.v)+10<Math.min(p.y,p.v))continue;
    assert(side(p,q.x,q.y)*side(p,q.u,q.v)>=0||side(q,p.x,p.y)*side(q,p.u,p.v)>=0,
      'Intersecting teeth at '+a.n+' against '+b.n+' / '+d);
    vertex(p.x,p.y,q);vertex(p.u,p.v,q);vertex(q.x,q.y,p);vertex(q.u,q.v,p);
  }
  return min;
}
for(const g of wheels)assert(g.y-g.pitch-51.8>1275,'Gear hits bench');
function checkPair(a,b,scale=1){
  const pitch=2*PI/(a.speed*a.n),contours=[a,b].map(cutTeeth);
  assert(Math.abs(a.speed*a.n+b.speed*b.n)<1e-12);
  assert(Math.abs(hypot(a.x-b.x,a.y-b.y)/scale-a.pitch-b.pitch)<1e-9);
  // The same pair of periodic outlines repeats after one tooth pitch.
  const clearance=Array.from({length:721},(_,j)=>gap(a,b,contours,pitch*j/720));
  const low=Math.min(...clearance),high=Math.max(...clearance);
  console.log(a.n+'/'+b.n+' teeth, flank clearance (mm)',low*scale,high*scale);
  assert(low*scale>1&&high*scale<5);
}
for(let i=0;i<2;i++)checkPair(wheels[i],wheels[i+1]);
// Convert the tower from scene metres to mm. Its teeth share the workshop
// profile, fitted to the pitch radius of the larger mechanism.
const [main,...followers]=towerWheels().map(g=>({...g,x:1000*g.x,y:1000*g.y,r:1000*g.r}));
for(const gear of followers)checkPair(main,gear,main.r/main.pitch);

// Run the actual meshes through both straights, both semicircles and the
// closing seam. Shadows and surface maps are irrelevant to solid clearance.
const scene=new T.Group();
const {move,drive}=assemble({brass:{},wood:{},burl:{},plain:{},lit:{},porcelain:{},art:{footshade(){}}},()=>{
  const f=finishes();
  return {move:modelRailway(new Batch(),scene,f),drive:escapement(scene,f)};
});
const rail=scene.getObjectByName('watchmaker railway');
const gears=scene.getObjectByName('clock movement');
const cars=Array.from({length:carCount},(_,i)=>rail.getObjectByName(i?'saloon '+i:'locomotive'));
const axes=cars.map(g=>g.children.filter(obj=>obj.name==='axle'));
const rods=cars[0].children.filter(obj=>obj.name==='coupling rod');
const links=rail.children.filter(obj=>obj.name==='drawbar');
assert.deepEqual(axes.map(arr=>arr.length),[3,2,2,2,2]);
assert.equal(links.length,cars.length-1);
assert.equal(rods.length,2);
const unique=new Set();
let faces=0;
scene.traverse(mesh=>{
  if(!mesh.geometry)return;
  const g=mesh.geometry;
  faces+=g.index.count/3;
  if(unique.has(g))return;
  unique.add(g);
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));
  assert(g.index.array.every(i=>i<g.attributes.position.count));
});
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,[a,b]);
const samples=4096;
let maxRailError=0,minGap=Infinity,sidePlay=0;
for(let k=0;k<=samples;k++){
  const step=k/samples,s=step*lap;
  move(step*lineLength/4);
  const pose=poseAt(s);
  close(cars[0].position.x,pose.x);close(cars[0].position.z,pose.z);
  const {x,z,yaw,play}=pose;
  sidePlay=Math.max(sidePlay,Math.abs(play));
  for(const pair of axes[0]){
    const u=pair.position.x;
    assert(Math.abs(u)===truck||u===0);
    for(const sign of [-1,1]){
      const v=pair.position.z+gauge*sign;
      const a=x+u*cos(yaw)+v*sin(yaw),b=z-u*sin(yaw)+v*cos(yaw);
      const actual=hypot(Math.max(0,Math.abs(a)-1230),b);
      maxRailError=Math.max(maxRailError,Math.abs(actual-360-gauge*sign));
    }
  }
  for(let j=0;j<2;j++){
    const angle=axes[0][0].rotation.z-(j?0:PI/2);
    close(rods[j].position.x,-17*sin(angle));
    close(rods[j].position.y,41+17*cos(angle));
  }
  for(let i=1;i<cars.length;i++){
    close(axes[i][0].rotation.z,-(s-spacing*i)/36);
    const bar=links[i-1],prev=cars[i-1],next=cars[i];
    for(const [car,sign] of [[prev,1],[next,-1]]){
      const joint=new T.Vector3(-161*sign,55,0).applyQuaternion(car.quaternion).add(car.position);
      const end=new T.Vector3(50*bar.scale.x*sign,55,0).applyQuaternion(bar.quaternion).add(bar.position);
      close(joint.distanceTo(end),0);
    }
  }
  // Compare neighbouring projections on a separating axis. The envelope
  // includes end platforms, buffers, roof and the full sweep of the rods.
  const a=cars[1].position,angle=Math.atan2(z-a.z,x-a.x);
  const reach=y=>{
    const h=Math.abs(cos(angle+y)),t=Math.abs(sin(angle+y));
    return Math.max(161*h+101*t,170*h+62*t,193*h+68*t,139*h+106*t);
  };
  minGap=Math.min(minGap,hypot(x-a.x,z-a.z)-reach(yaw)-reach(cars[1].rotation.y));
}
assert(maxRailError<3.3&&sidePlay<12&&minGap>12);
console.log('Shelf railway (mm)',{samples:samples+1,maxRailError,sidePlay,minGap,faces});
function at(distance){
  move(distance);drive(distance);
  scene.updateMatrixWorld(true);
  const positions=[];
  for(const group of [rail,gears])group.traverse(o=>positions.push(...o.matrixWorld.elements));
  return positions;
}
const first=at(309.31);
assert.deepEqual(at(309.31),first);
assert.notDeepEqual(at(310),first);
assert.deepEqual(at(309.31),first);
console.log('PASS pause, resume and deterministic resampling');
