import {navigator,decompose} from './navigator.js';
import {addDistricts} from './extensions.js';
import {turns,pathsUp,hillside,overlook} from './hillside.js';
import {street,shops,destinations,streetY,streetHouses,squareHouses,lookoutHouse,streetLamps,curb,alleys,ground,quay} from './layout.js';
import {quayPaths} from './promenade.js';
import {bellLevel,laneWest,laneLevel} from './civic.js';
import {doorPoint,shoreHouses,laneHouse,courtHouse,shoreAt} from './settlement.js';
import {clamp,mix} from './math.js';

// A walkable footprint shared by keyboard, touch, tap-to-walk and automatic tours.
// The last two coordinates are the independent slopes of the north and
// south edges. The waterfront narrows smoothly at the bridge abutments.
const paths=[
  ...pathsUp,
  ...streetHouses.map(({z,porch:{sign,out,half}})=>{
    const a=street+sign*3.45,b=street+sign*(out-.56);
    return [Math.min(a,b),Math.max(a,b),z-half+.35,z+half-.35];
  }),
  ...quayPaths,
  [lookoutHouse.x-.78,lookoutHouse.x+.78,lookoutHouse.z+lookoutHouse.d/2+.62,overlook.back+.87],
  [street-2.25,street+2.25,60,82.45],
  [18.7,26,32.68,55],[18.56,30.02,40.2,50.7],
  [10.95,19.8,34.04,35.01],[10.95,12.35,32.34,34.65],
  [25.67,33.65,37.22,38.58],
  [19.22,24.78,29.31,32.86],
  [-44.51,-35.49,20.34,55],[-43.78,-36.22,6.42,20.46],
  [-41.9,-38.1,-24.55,7],[-46.79,-33.21,-29.12,-24.55],
  [-41.11,-38.89,-34,-29.1],[-46.31,-33.69,-40.13,-33.41],
  [-46.31,-42.61,-42.4,-40.1],[-37.39,-33.69,-42.4,-40.1]
];
const addWalk=(corners,y,zone)=>decompose(paths,corners,y,zone);
const entries=[...shoreHouses,laneHouse,courtHouse],frontNodes=[];
for(const h of entries){
  const lane=h===laneHouse,court=h===courtHouse;
  const end=court?h.yard.out+.05:lane?1.91:shoreAt(h,0)+2.67;
  const at=(s,v)=>doorPoint(h,s*(court?.467:lane?.511:.611),v);
  addWalk([at(-1,.61),at(1,.61),at(1,end),at(-1,end)]);
  if(court){
    const {north,south,stair,end:depth}=alleys.find(a=>a.sign>0&&a.stair);
    const x=street+depth-1.16,z=north+stair.width+.59;
    addWalk([{x,z},at(-1,h.yard.out),at(1,h.yard.out),{x,z:south-.67}]);
    frontNodes.push([x,(z+south-.67)*.5]);
  }
  const foot=doorPoint(h,0,end-.11);
  frontNodes.push([foot.x,foot.z]);
}
paths.push([laneWest.x-.13,street-3.51,6.76,7.59]);
addWalk([{x:-59.43,z:8.066},{x:-57.85,z:6.997},{x:-57.85,z:7.61},{x:-59.35,z:8.687}]);
frontNodes.push([-59.29,8.264],[-58.44,7.761],[-57.89,7.3],[-43.61,7.32]);
const alleyNodes=[];
for(const {sign,north,south,end,stair} of alleys){
  function strip(a,b,n,s){
    const lo=street+sign*a,hi=street+sign*b;
    paths.push([Math.min(lo,hi),Math.max(lo,hi),n,s]);
  }
  if(stair){
    // The two paths split before the first newel. Don't let a diagonal
    // shortcut go through the rail or change levels halfway up the flight.
    strip(3.32,stair.start-.47,north+.53,south-.55);
    strip(8,end-.7,north+.53,north+stair.width-.37);
    strip(8,end-.92,north+stair.width+.46,south-.55);
    for(const z of [north+1.04,south-.94]){
      for(const u of [3.38,8.33])alleyNodes.push([street+sign*u,z]);
    }
    alleyNodes.push([street+sign*6.02,(north+south)/2]);
  }else{
    const reach=end-(sign<0?3.02:.51);
    strip(3.32,reach,north+.54,south-.54);
    const middle=(north+south)/2;
    for(const z of [north+.57,south-.57]){
      for(const u of [3.35,4.83])alleyNodes.push([street+sign*u,z]);
    }
    alleyNodes.push([street+sign*6.02,middle]);
  }
}
for(const {x,z,sign} of shops){
  // Flare the outside landing, but leave a shoulder width between
  // the path and the handles of the two fully open door leaves.
  const passage=(a,b,half)=>paths.push([x+Math.min(a*sign,b*sign),x+Math.max(a*sign,b*sign),z-half,z+half]);
  passage(-1.1,-.489,.77);
  passage(-.591,2,.532);
  const cx=x+sign*3.94;
  const reveal=x+sign*1.352,far=cx+sign*2.93;
  paths.push([Math.min(reveal,far),Math.max(reveal,far),z-2.06,z+2.06]);
}
const obstacles=[[22,38,3.09]];
for(const z of streetLamps)for(const s of [-1,1])obstacles.push([street+s*4,z,.59]);
const districtPoints=[];
addDistricts(addWalk,districtPoints);
const waypoints=[
  [street,61],[street,57],[street,53],[street,39],[street,27],[street,19],[street,6],
  [street,-10],[street,-24.9],[street,-28.4],[street,-33.7],[street,-37.52],
  [-44,-38.7],[-36,-38.7],[21,54],[21,47],[18.75,41.52],[25.4,41.52],[18.75,34.29],[25.4,34.29],[22,33.5],
  ...quay,...turns.slice(1),[lookoutHouse.x,overlook.back+.7],
  ...streetHouses.map(({z,porch:{sign}})=>[street+sign*3.55,z]),
  [11.65,34.53],[19.11,34.36],[25.79,37.9],
  ...alleyNodes,...frontNodes,...districtPoints,
  ...shops.flatMap(({x,z,sign})=>[[x-sign*1.43,z],[x+sign*1.76,z]])
].map(([x,z])=>({x,z})).concat(destinations);
export const {valid,route,clear,floor}=navigator(paths,obstacles,waypoints);
export function zone(x,z){
  const p=floor(x,z);
  if(p?.id)return p.id;
  if(x>=overlook.left&&z<=overlook.front)return 'lookout';
  if(x>turns[0][0])return 'steps';
  if(z<-31)return 'study';
  if(z<-24)return 'gate';
  if(z<6)return 'bridge';
  if(z>=61&&Math.abs(x-street)<2.5)return 'pier';
  if((x>=18&&x<=34&&z<=51)||(x>10&&z>=32&&z<=35.1))return 'square';
  // The western quay now bends behind the café. Bound the room on both sides.
  for(const shop of shops){
    const depth=shop.sign*(x-shop.x);
    if(depth>.24&&depth<10&&Math.abs(z-shop.z)<5)return shop.id;
  }
  if(z>6&&z<52&&Math.abs(x-street)<10||x>=-60.75&&x<-44&&z>6&&z<9.5||
    x>-23&&x< -20&&z>19.4&&z<21.6)return 'lane';
  if(alleys.some(a=>z>a.north&&z<a.south&&(x-street)*a.sign>0&&(x-street)*a.sign<a.end))return 'lane';
  return Math.abs(x-street)>5||z>53?'quay':'lane';
}
export function altitude(x,z){
  const p=floor(x,z);
  if(p)return typeof p.y==='function'?p.y(x,z):p.y;
  if(x>=overlook.left&&z<turns[0][1]+2){
    if(z<overlook.back&&Math.abs(x-lookoutHouse.x)<lookoutHouse.porch.half)
      return overlook.y+.36*clamp((overlook.back-z)/lookoutHouse.porch.top,0,1);
    const up=hillside(x,z);
    if(up&&up.distance<=0)return up.level;
  }
  if(z>=62&&Math.abs(x-street)<2.5)return ground+.07;
  if(x>19&&x<25&&z>=29&&z<32.06)return bellLevel(z);
  for(const h of entries){
    const dx=x-h.x,dz=z-h.z;
    const v=dx*h.sin+dz*h.cos-h.d/2;
    if(v<0||v>h.yard.out||Math.abs(dx*h.cos-dz*h.sin)>h.yard.half)continue;
    return h.yard.low+h.yard.rise*clamp((h.yard.out-v)/h.yard.tread,0,h.yard.steps);
  }
  if(x>=-60.75&&x<laneWest.end&&z>=6&&z<9.5)return laneLevel(x,z);
  if(x>-23&&x< -20&&z>19.4&&z<21.6)return courtHouse.yard.low;
  if(z>32&&z<40&&x>=10&&x<34)for(const h of squareHouses){
    const {out,top,half}=h.porch;
    const left=h.yaw===0;
    const along=left?z-h.z:h.x-x,across=left?x-h.x:z-h.z;
    if(Math.abs(across)<half&&along>h.d/2&&along<h.d/2+out)
      return ground+(h.y-ground)*Math.min(1,(h.d/2+out-along)/top);
  }
  if(z>6&&z<52){
    for(const {sign,north,south,end,level,stair} of alleys){
      const u=(x-street)*sign;
      if(z<north||z>south||u<curb||u>end)continue;
      if(stair&&z<north+2&&u>stair.start-.5)
        return level+stair.rise*clamp((u-stair.start)/stair.tread+.5,0,stair.count);
      return mix(streetY(z),level,clamp((u-curb)/2.6,0,1));
    }
    for(const h of streetHouses){
      const {foot,top,out,half,sign,low}=h.porch,u=(x-street)*sign;
      if(u>=3.44&&u<=out&&Math.abs(z-h.z)<half)
        return low+(h.y-low)*Math.max(0,Math.min(1,(u-foot)/(top-foot)));
    }
  }
  if(z>=6&&Math.abs(x-street)>curb){
    for(const shop of shops){
      const depth=shop.sign*(x-shop.x);
      if(depth>=-1&&depth<=10&&Math.abs(z-shop.z)<2.4)return shop.y;
    }
    return ground;
  }
  return streetY(z);
}
