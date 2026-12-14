import {T,PI,TAU,Batch,mat} from '../atelier.js';
import {carCount,lineLength} from '../rail-line.js';
import {gold,light,bronze,steel,black,wine,face,spin,screw,mount} from './clock-metal.js';
import {body} from './rolling-stock.js';

const half=1230,radius=360,straight=2*half,bend=PI*radius;
export const lap=2*(straight+bend),spacing=450,truck=93,gauge=64;
const sides=[-1,1];

// Distance stays unwrapped for the driving wheels, including across the
// return seam. +X is forward, +Z is the visible side of the front straight.
export function railAt(s){
  const u=s-lap*Math.floor(s/lap),back=u>=straight+bend;
  const dir=back?-1:1,t=back?u-straight-bend:u;
  if(t<=straight)return {x:dir*(t-half),z:dir*radius,yaw:back?PI:0};
  const a=(t-straight)/radius;
  return {x:dir*(half+Math.sin(a)*radius),z:dir*Math.cos(a)*radius,yaw:back?PI+a:a};
}

export function poseAt(s){
  const a=railAt(s-truck),b=railAt(s+truck),mid=railAt(s);
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
  const yaw=Math.atan2(a.z-b.z,b.x-a.x);
  // Give the middle driving axle lateral play on the 360 mm curves.
  const play=(mid.x-x)*Math.sin(yaw)+(mid.z-z)*Math.cos(yaw);
  return {x,z,yaw,play};
}

function bed(batch,frame,m){
  // The two rolled rails have a wide foot, a narrow web and a bright crown.
  const rail=[[-8,-15],[-8,-13],[-2,-11],[-2,-5],[-5,-4],[-5,-1],
    [-4,0],[4,0],[5,-1],[5,-4],[2,-5],[2,-11],[8,-13],[8,-15]];
  const b=new Batch();
  for(const side of sides){
    let last;
    const segments=60;
    for(let i=0;i<=2*(segments+1);i++){
      const k=i%(segments+1);
      const start=Math.floor(i/(segments+1))*(straight+bend);
      const s=k?start+straight+bend*(k-1)/segments:start;
      const {x,z,yaw}=railAt(s);
      const section=rail.map(([d,h])=>[x+(d+side*gauge)*Math.sin(yaw),h,z+(d+side*gauge)*Math.cos(yaw)]);
      if(last)for(let j=1;j<rail.length;j++)
        b.face([last[j-1],last[j],section[j],section[j-1]],j===7?light:j<5||j>9?steel:gold,m);
      last=section;
    }
  }
  const count=116;
  for(let i=0;i<count;i++){
    const {x,z,yaw}=railAt(i*lap/count);
    b.at(x,0,z,yaw);
    b.box(0,-20,0,25,10,208,i%3?0x47312b:0x55362b,m,null,1.8);
    for(const s of sides){
      b.box(0,-14.3,gauge*s,17,3.1,32,bronze,m);
      b.cyl(0,-11,78*s,3.3,4.2,4,light,m,6);
    }
  }
  b.build(frame,false);
  // A rebated walnut shelf on the original brackets. The felt and sleepers
  // terminate below the flange, not at the running surface.
  const z=-8.87;
  batch.box(0,2.166,z,3.505,.08,1.065,0x713322,mat.burl,null,.012);
  batch.box(0,2.209,z,3.462,.012,1.035,0x224343,mat.plain,null,.003);
  batch.box(0,2.201,z,3.508,.009,1.068,gold,mat.brass,null,.003);
  batch.box(0,2.14,z,3.51,.006,1.07,bronze,mat.brass);
  batch.box(0,2.17,-8.334,3.46,.032,.009,0x2c1921,mat.wood);
  for(let i=-12;i<=12;i++){
    const x=i*.137;
    batch.box(x,2.171,-8.327,.014,.014,.005,gold,mat.brass,[0,0,PI/4]);
    for(const s of sides)batch.box(x+s*.035,2.171,-8.327,.045,.002,.005,gold,mat.brass);
  }
}

function wheel(b,m,r){
  // Open spokes and a turned tyre with an inner retaining flange.
  spin(b,m,steel,0,0,0,[[-10,r-5],[-10,r+2.6],[-8.3,r+2.6],[-7.4,r],[6,r],
    [8,r-1.5],[8,r-5],[-10,r-5]],32);
  spin(b,m,light,0,0,0,[[7.5,r-.99],[9,r-2],[9,r-3.4],[7.6,r-4.5]],32);
  spin(b,m,wine,0,0,0,[[-6,r-5.6],[-6,r-4],[7,r-4],[8,r-6],[6,r-8],[-6,r-8],[-6,r-5.6]],28);
  for(let j=0;j<5;j++){
    const a=j*PI/5;
    b.box(0,0,0,4.4,2*(r-6),9.5,wine,m,[0,0,a],1.1);
    b.box(0,0,4.7,1.6,2*(r-7),1.8,bronze,m,[0,0,a],.5);
  }
  b.cyl(0,0,0,10.8,11.7,16,bronze,m,24,face);
  b.cyl(0,0,8,8.5,9.9,5,gold,m,20,face);
  b.cyl(0,0,11,6.4,6.4,4,steel,m,8,face);
  screw(b,m,0,0,13.35,4.4,.47);
}

const axle=41,pin=17;
function axles(parent,f,engine){
  const b=new Batch(),m=f.wheel,r=engine?axle:36;
  b.cyl(0,0,0,6,6,gauge*2,black,m,12,face);
  for(const side of sides){
    b.at(0,0,gauge*side,side<0?PI:0);
    if(engine&&side<0)b.basis.multiply(new T.Matrix4().makeRotationZ(PI/2));
    wheel(b,m,r);
    if(engine){
      b.cyl(0,pin,5,6,7,9,bronze,m,12,face);
      b.cyl(0,-pin-2,4,9,10,5,black,m,16,face);
    }
  }
  const first=b.build(parent,false);
  const all=(engine?[-truck,0,truck]:[-truck,truck]).map((x,i)=>{
    const item=i===0?first:first.clone();
    if(i)parent.add(item);
    item.position.set(x,r,0);item.name='axle';
    return item;
  });
  return all;
}

function rods(engine,f){
  return sides.map(side=>{
    const b=new Batch(),z=side*97,m=f.metal;
    b.box(0,0,z,truck*2,9,4.3,light,m,null,1.6);
    b.box(0,0,z+side*2,truck*2,2.7,1.2,bronze,m);
    for(const x of [-truck,0,truck]){
      // The pin slides through the boss of the floating centre driver.
      // The fixed axles use short pins on both sides.
      const inside=x===0&&side<0?58:69;
      b.cyl(x,0,side*(inside+95)/2,3.6,3.6,95-inside,gold,m,12,face);
      b.cyl(x,0,z,8.3,8.3,7.8,bronze,m,20,face);
      b.cyl(x,0,z+side*4.6,5.2,5.2,4,steel,m,6,face);
      b.cyl(x,0,z+side*7,2.9,2.9,2,light,m,12,face);
    }
    const rod=b.build(engine,false);rod.name='coupling rod';return rod;
  });
}

function link(parent,m){
  const b=new Batch();
  b.box(0,55,0,100,6.4,17,black,m,null,2.1);
  b.box(0,58,0,100,3.2,8,gold,m,null,1);
  const bar=b.build(parent,false);bar.name='drawbar';
  return (rear,front)=>{
    const a=rear.position,c=front.position,u=rear.rotation.y,v=front.rotation.y;
    const x=a.x+161*Math.cos(u),z=a.z-161*Math.sin(u);
    const dx=c.x-161*Math.cos(v)-x,dz=c.z+161*Math.sin(v)-z;
    bar.position.set(x+dx*.5,0,z+dz*.5);
    bar.rotation.y=Math.atan2(-dz,dx);bar.scale.x=Math.hypot(dx,dz)/100;
  };
}

export function modelRailway(batch,parent,f){
  const frame=mount(parent,'watchmaker railway',0,2.24,-8.87);
  bed(batch,frame,f.metal);
  const engine=body(frame,f,true),coach=body(frame,f,false);
  const cars=Array.from({length:carCount},(_,i)=>{
    const group=i===0?engine:i===1?coach:coach.clone();
    if(i>1)frame.add(group);
    group.name=i?'saloon '+i:'locomotive';return group;
  });
  const runningGear=cars.map((g,i)=>axles(g,f,i===0)),arms=rods(engine,f);
  const bars=cars.slice(1).map(()=>link(frame,f.metal));
  let last;
  return distance=>{
    if(last===distance)return;
    last=distance;
    // The outdoor odometer makes exactly four circuits of this oval.
    for(let i=0;i<cars.length;i++){
      const s=4*lap*distance/lineLength-spacing*i,car=cars[i];
      const {x,z,yaw,play}=poseAt(s);
      car.position.set(x,0,z);car.rotation.y=yaw;
      const angle=-s/(i?36:axle);
      for(const pair of runningGear[i])pair.rotation.z=angle;
      if(i)bars[i-1](car,cars[i-1]);
      else{
        runningGear[i][1].position.z=play;
        for(let j=0;j<2;j++){
          const a=angle-(j===0?PI/2:0);
          arms[j].position.set(-pin*Math.sin(a),axle+pin*Math.cos(a),0);
        }
      }
    }
  };
}
