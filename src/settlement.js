import {hillside,overlook} from './hillside.js';
import {quayDistance,landEdge} from './promenade.js';
import {laneWest,laneLevel} from './civic.js';
import {shops,street,streetY,streetHouses,squareHouses,lookoutHouse,alleys,quayZ,quayWidth} from './layout.js';
import {baseHeight} from './terrain.js';
import {trackDistance} from './rail-line.js';
import {mix,smooth,clamp} from './math.js';
import {areaIndex} from './runtime/area-index.js';

import {row,nearRoad,gradeCut} from './districts.js';

// Keep the street and the two original return stairs. The new houses
// look onto the stepped lanes. Leave the southern point for the bathers.
const plots=[
  [-15.2,36.6,22,8.4,8.6,3,18,9,'quay'],[-16.6,23,-117,7.6,7.8,2,14,2,'court'],
  row('print'),{x:-65.85,z:32.73,yaw:0,w:8.32,d:7.51,levels:2,seed:12,risers:14,y:5.52,access:'quay'},
  row('apiary'),[-63.7,4.5,48,7.8,8,3,5,1,'lane'],
  row('fork'),row('linden'),row('kiln'),row('millTop'),row('plum'),
  squareHouses[0],row('ink'),[29.3,10.4,165,9.8,9.6,2,26,1,'lower'],squareHouses[1],
  [41.3,53.4,-24,9.6,8.4,2,23,7,'quay'],[54.8,52.7,23,8.8,9.5,2,28,6,'quay'],
  row('sail'),row('flax'),row('rose'),row('loom'),lookoutHouse,row('pines'),row('spruce'),row('violet'),
  [34,-6.45,-37,7.3,8.2,1,17,6,'upper'],row('tailor'),row('chalet'),row('boatHouse'),
  row('post'),row('signal')
];
export const houses=[
  ...shops.map(({id,x,z,y,sign},i)=>({x:x+sign*5,z,y,yaw:-sign*Math.PI/2,
    w:10.65,d:10,levels:2+i,seed:i?14:9,shop:id})),
  ...streetHouses,
  ...plots.map(plot=>{
    if(!Array.isArray(plot))return plot;
    const [x,z,degrees,w,d,levels,seed,risers,access,exit,bank,terraceHalf]=plot;
    return {x,z,yaw:degrees*Math.PI/180,w,d,levels,seed,risers,access,exit,bank,terraceHalf};
  })
].map((h,index)=>{
  const sin=Math.sin(h.yaw),cos=Math.cos(h.yaw);
  // Median across a 3x3 footprint resists a single corner over a bank.
  const samples=[];
  for(const u of [-.4,0,.4])for(const v of [-.4,0,.4]){
    samples.push(baseHeight(h.x+h.w*u*cos+h.d*v*sin,h.z-h.w*u*sin+h.d*v*cos));
  }
  const y=h.y??(h.access==='court'?8.81:Math.round((samples.sort((a,b)=>a-b)[4]+.2)*10)/10);
  const house={...h,sin,cos,y,index};
  if(h.risers)house.yard=frontWalk(house);
  return house;
});

export function doorPoint(h,u,v){
  return {x:h.x+h.cos*u+h.sin*(h.d/2+v),z:h.z-h.sin*u+h.cos*(h.d/2+v)};
}
// A footing must reach the lowest visible edge of the cut, including the
// corners of a rotated foundation. Sample the same mesh as the tree roots.
export function footing(h,groundAt){
  let lowest=h.y-1.82;
  const w=h.w/2+.12,d=h.d/2+.135;
  const n=Math.ceil(Math.max(w,d)/.08);
  for(let i=-n;i<=n;i++)for(const s of [-1,1]){
    for(const [u,v] of [[s*w,d*i/n],[w*i/n,s*d]]){
      const {x,z}=doorPoint(h,u,v-h.d/2);
      lowest=Math.min(lowest,groundAt(x,z)-.61);
    }
  }
  return lowest;
}
function frontWalk(h){
  const quay=h.access==='quay',ledge=h.access==='ledge',court=h.access==='court';
  const steps=h.risers,tread=.31,top=steps*tread;
  const low=quay?3:h.y-steps*.17;
  const foot=court||h.access==='upper'?0:ledge?1.31:h.access==='lane'?.035:.76;
  const out=h.frontSetback??(top+(court?.9:h.access==='upper'?2.26:1.08));
  let length=h.frontSetback?out:out+foot;
  if(quay){
    length=Math.max(shoreAt(h,-.965),shoreAt(h,.965));
  }
  // Narrow the ledge above the fishermen's houses to clear the roof below.
  const span=ledge?(h.terraceHalf??h.w*.404):1.05;
  return {steps,tread,top,foot:0,out,length,low,rise:(h.y-low)/steps,half:court?.81:.965,span};
}
// Intersect a local paving joint with the actual landward edge. Using the
// survey instead of the centre line also works at a flared bridge end.
export function shoreAt(h,u){
  const p=doorPoint(h,u,0);
  for(let i=1;i<landEdge.length;i++){
    const [x,z]=landEdge[i-1],[a,c]=landEdge[i];
    const slope=(c-z)/(a-x);
    const v=(z+slope*(p.x-x)-p.z)/(h.cos-slope*h.sin);
    const at=p.x+h.sin*v;
    if(v>0&&at>=x-1e-8&&at<=a+1e-8)return v;
  }
  throw new RangeError('No quay in front of house '+h.seed);
}
export const shoreHouses=houses.filter(h=>h.access==='quay');
export const laneHouse=houses.find(h=>h.access==='lane');
export const courtHouse=houses.find(h=>h.access==='court');
export const highHouse=houses.find(h=>h.access==='upper');
export const lowHouse=houses.find(h=>h.access==='lower');
const upper=highHouse.yard.low,lower=lowHouse.yard.low;
const streetApproaches=[courtHouse,...shoreHouses,lowHouse,highHouse,...houses.filter(h=>h.street)];
export const rearLane={x:doorPoint(highHouse,-highHouse.yard.half-.213,highHouse.yard.out).x,
  z:1.749,top:upper,low:lower,half:.825,
  n:9,rise:(upper-lower)/18,run:.31,rest:1.075};
export function rearLevel(x){
  const {top,n,rise,run,rest}=rearLane;
  const d=rearLane.x-x;
  return top-rise*(clamp(d/run,0,n)+clamp((d-n*run-rest)/run,0,n));
}
// End of the paving where it meets unpaved ground. Keep at least one whole
// triangle of level earth on the far side, including at a rotated side exit.
export const gardenExits=houses.filter(h=>h.yard&&(!h.access||h.access==='ledge')).map(h=>{
  const {span,length,low}=h.yard;
  const ledge=h.access==='ledge';
  const p=doorPoint(h,ledge?span*h.exit:0,ledge?length-.655:length);
  return {...p,h,low,dx:ledge?h.cos*h.exit:h.sin,dz:ledge?-h.sin*h.exit:h.cos};
});

// The shaded path at the back of the two ridge houses has stairs and a
// hairpin. A trunk outside the foundations can still spread over the steps.
// Apply the same clearance to the young firs and the older, seeded forest.
export function clearOfGardens(x,z,r){
  if(nearRoad(x,z,r+.54))return false;
  const foot=rearLane.x-2*rearLane.n*rearLane.run-rearLane.rest;
  if(x>foot-1.69-r&&x<32.12+r&&z>-.34-r&&z<4.12+r)return false;
  if(gardenExits.some(a=>Math.hypot(x-a.x,z-a.z)<r+.99))return false;
  return !houses.some(a=>{
    if(!a.yard||Math.abs(x-a.x)>18||Math.abs(z-a.z)>18)return false;
    const dx=x-a.x,dz=z-a.z,u=dx*a.cos-dz*a.sin,v=dx*a.sin+dz*a.cos-a.d/2;
    return v>0&&v<a.yard.length+r&&Math.abs(u)<a.yard.span+r;
  });
}

// Distance to the rotated footprint. This also controls the cut into the
// hillside, so relocating a building takes its foundation and clearing with it.
export function setback(h,x,z){
  const dx=x-h.x,dz=z-h.z;
  return Math.max(Math.abs(dx*h.cos-dz*h.sin)-h.w/2,Math.abs(dx*h.sin+dz*h.cos)-h.d/2);
}

// A third value marks a street tree in a stone planter.
const trees=[
  [13.8,37,1],[28.78,35.4,1],[29.24,30.6,1],
  // The two trees behind the café are set back into the soil to
  // leave the flare of each trunk behind the full-width coping.
  [-49.22,48.65],[-54.16,46.44],[-60.4,43.25],[-25.5,49.5],[-10,42],[-21.5,5],[-75,32],
  [-73,12],[-78.25,4.25],[-83,-1.75],[-72,-29.5],[-87.5,-38],[-105,-33],
  [-98,25],[-102,22],[-104,27],[-111,32.5],[-108,35],[-114,39],
  [8.75,37.25],[35.75,15.75],[44,1.5],[55.75,5.75],[30,55.8],[48,47],[57.5,32.5],
  [78,25],[83.5,33.5],[98.25,50],[86.5,58.25],[106,62],[95.5,53.1],[103,57]
];

export const orchard=trees.filter(([x,z,paved])=>paved?x<20:!nearRoad(x,z,1.78)&&houses.every(h=>setback(h,x,z)>2.1));

const lots=areaIndex(12),paths=areaIndex(8);
const margin=16;
for(const h of houses)lots.add(h,margin);
for(const path of gardenExits)paths.add(path,4);
lots.compact();
paths.compact();

// Apply local cut and fill only around a lot. The raw terrain remains
// independently viewable. Leave the slope of the adjoining street intact.
export function height(x,z,nearby=lots.at(x,z)){
  const y=lotHeight(x,z,nearby);
  // A retaining wall has two elevations. Only the mesh excavates below
  // the foundations to keep the triangles out of the lower street.
  if(nearby.some(h=>Math.abs(x-h.x)<8&&Math.abs(z-h.z)<8&&setback(h,x,z)<.14))return y;
  return gradeCut(x,z,y);
}
function lotHeight(x,z,nearby){
  const base=baseHeight(x,z);
  if(z< -47||z>78||x< -127||x>119)return base;
  let nearest=5,total=0,level=0;
  for(const h of nearby){
    if(Math.abs(x-h.x)>13||Math.abs(z-h.z)>13)continue;
    const d=setback(h,x,z);
    if(d>=5)continue;
    const w=smooth(5,0,d)/(.025+Math.max(0,d)**3);
    nearest=Math.min(d,nearest);total+=w;level+=h.y*w;
  }
  if(!total)return pathCut(base,x,z);
  let amount=smooth(5,.52,nearest);
  if(z>=6&&z<53)amount*=smooth(4.68,5.55,Math.abs(x-street));
  const quay=quayZ(x);
  if(quay!==null)amount*=smooth(quayWidth-.45,quayWidth+1,Math.abs(z-quay));
  amount*=smooth(0,1.6,Math.max(Math.abs(x-23)-8.35,30-z,z-52));
  amount*=smooth(4.15,5.7,trackDistance(x,z));
  const steps=hillside(x,z);
  if(steps)amount*=smooth(.36,.95,steps.distance);
  let y=mix(base,level/total-.22,amount);
  // Cut below the built surfaces. The grid spacing reaches 1.15 m, so
  // leave a margin under the edges, including the side walls of each flight.
  const u=Math.abs(x-street);
  if(u<19&&z>5&&z<48){
    if(u<5.56)y=Math.min(y,streetY(z)-.37);
    for(const h of streetHouses){
      const {sign,out}=h.porch;
      if(sign*(x-street)<0||u>out||Math.abs(z-h.z)>h.w/2+.7)continue;
      const limit=Math.min(h.y-.35,streetY(z)-.37);
      y=Math.min(y,mix(limit,h.y-.22,smooth(out-1.25,out,u)));
    }
    for(const a of alleys){
      if(a.sign*(x-street)>0&&u<a.end+.4&&z>a.north+.01&&z<a.south-.01)
        y=Math.min(y,a.level-.5,streetY(z)-.4);
    }
  }
  if(x>7.1&&x<16.7&&z>31.8&&z<36)y=Math.min(y,2.73);
  if(x>29.3&&x<34.25&&z>32.9&&z<42.9)y=Math.min(y,2.68+(1.47*smooth(32.65,34.25,x)));
  return pathCut(y,x,z);
}
function pathCut(y,x,z){
  if(x>=29.7&&x<34.1&&z>42.46&&z<45.68)y=Math.min(y,2.61);
  if(x>19.84&&x<31.98&&z>.34&&z<2.575)y=Math.min(y,rearLevel(x)-.32);
  if(x>19.84&&x<32.4&&z>=2.575&&z<4.28)y=Math.min(y,rearLane.low-.29);
  if(x>laneWest.x-2.8&&x<laneWest.end&&z>laneWest.n-.3&&z<laneWest.s+1.2)
    y=Math.min(y,laneLevel(x,z)-.24);
  for(const h of streetApproaches){
    const u=(x-h.x)*h.cos-(z-h.z)*h.sin,v=(x-h.x)*h.sin+(z-h.z)*h.cos-h.d/2;
    const {out,tread,steps,low,rise,length}=h.yard;
    if(v>0&&v<length+.8&&Math.abs(u)<1.32)
      y=Math.min(y,low+rise*clamp((out-v)/tread,0,steps)-.16);
  }
  return y;
}

// Terrain is sampled on a 1.15 m triangulated grid. The two vertices next
// to a vertical retaining wall cannot carry two elevations, so continue the
// excavation one cell under the solid masonry, not into the open alley.
export function terrainVertex(x,z){
  const nearby=lots.at(x,z);
  let y=height(x,z,nearby),cut=Infinity,wallLimit=Infinity;
  for(const h of nearby){
    if(Math.abs(x-h.x)>margin||Math.abs(z-h.z)>margin)continue;
    // Earth brought in for an upper garden must not bury the next house.
    // Retain the rock further out, leaving one full cell along every wall.
    const distance=setback(h,x,z);
    if(distance<2.07){
      const verge=h.y-.255+Math.max(0,distance-1.27)**2*5.4;
      wallLimit=Math.min(wallLimit,verge);
    }
    if(!h.yard)continue;
    const dx=x-h.x,dz=z-h.z,v=dx*h.sin+dz*h.cos-h.d/2;
    const u=dx*h.cos-dz*h.sin,lateral=Math.abs(u);
    if(h.bank&&v> -h.d-2.5&&v<2.5){
      const wall=u*h.bank-h.w/2;
      if(wall>-.46&&wall<4.3){
        const support=mix(h.y-.39,2.62,smooth(.02,2.62,wall));
        const reach=smooth(4.12,3.12,wall)*smooth(2.5,.52,Math.max(v,-v-h.d));
        cut=Math.min(cut,mix(y,support,reach));
      }
    }
    const {out,length,span,low,rise,tread,steps}=h.yard;
    const ledge=h.access==='ledge',width=ledge?span:1.13;
    // Back the two raised beds into the same excavation as the crosswalk.
    // A ground vertex under the wall can otherwise poke through the soil.
    if(ledge&&v> -1.46&&v<out+.49&&lateral<span+1.51)
      cut=Math.min(cut,low+.14);
    if(v<-.85||v>length+2.35||lateral>width+1.85)continue;
    const edge=Math.max(lateral-width,v-length,-v);
    const clearance=mix(.354,.119,smooth(out-.12,out+.91,v));
    const limit=ledge&&v>out-1.53?low-.147:low+rise*clamp((out-v)/tread,0,steps)-clearance;
    cut=Math.min(cut,mix(y,limit,smooth(1.82,1.18,edge)));
  }
  y=Math.min(y,cut);
  let nearest=2.65,grade=y;
  for(const a of paths.at(x,z)){
    const dx=x-a.x,dz=z-a.z;
    if(Math.abs(dx)>4||Math.abs(dz)>4)continue;
    const ahead=dx*a.dx+dz*a.dz,across=dz*a.dx-dx*a.dz;
    const distance=Math.max(Math.abs(across)-.46,Math.abs(ahead-.43)-.43);
    if(distance<nearest){nearest=distance;grade=a.low-.127;}
  }
  y=mix(y,grade,smooth(2.65,1.34,nearest));
  // Two houses north of the tower meet on a stepped lane instead of a
  // steep strip of grass. Excavate the high flight and lower return separately.
  if(x>20&&x<31.98&&z>-.24&&z<3.38)y=Math.min(y,rearLevel(x)-.71);
  if(x>20&&x<32.5&&z>1.39&&z<5.26)y=Math.min(y,rearLane.low-.39);
  const u=Math.abs(x-street);
  if(x>6.5&&x<16.9&&z>30.45&&z<36.99)y=Math.min(y,2.66);
  if(x>10.6&&x<35.15&&z>26.73&&z<52.5||
     x>18&&x<32.4&&z>=52.5&&z<56.12)
    y=Math.min(y,2.54);
  if(x>laneWest.x-2.95&&x<laneWest.end+.91&&z>laneWest.n-1.25&&z<laneWest.s+1.29)
    y=Math.min(y,laneLevel(x,z)-.43);
  if(u<20.1&&z>6&&z<46){
    for(const a of alleys){
      if((x-street)*a.sign<0||u>a.end+1.21||z<a.north-1.2||z>a.south+1.2)continue;
      const bed=Math.min(a.level,streetY(z))-.51;
      y=Math.min(y,bed);
    }
    if(u<5.84)y=Math.min(y,streetY(z)-.42);
  }
  // Keep steep banks out of the actual triangles at the narrow inside bend.
  if(quayDistance(x,z)<2.27)y=Math.min(y,2.67);
  if(x>=overlook.left-1&&x<=overlook.right+1&&z>=28.87&&z<=overlook.back+.4)
    y=Math.min(y,overlook.y-.57);
  const stair=hillside(x,z);
  if(stair&&stair.distance<1.19)y=Math.min(y,stair.level-1.19);
  return gradeCut(x,z,Math.min(y,wallLimit));
}
