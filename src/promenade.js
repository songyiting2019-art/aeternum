// Finished edges of the waterfront. The face of the masonry, its coping,
// posts and walking limits are surveyed together. At a bend the intersecting
// offset lines share their endpoint instead of crossing two rotated boxes.
import {quay,quayWidth,quayZ,street,archZ} from './layout.js';
import {turns,halfWidth} from './hillside.js';
import {sliceEdge,offset} from './polyline.js';

export const archHalf=3.09, abutment=6;
const n=archZ-archHalf,s=archZ+archHalf;
const [foot,base]=turns[0];
const west=quay[0][0]-1.36;
const nearPier=3.14;
const station=x=>[x,quayZ(x)-quayWidth,quayZ(x)+quayWidth];
const north=(x,z)=>[x,z,quayZ(x)+quayWidth];
// Each record is X, landward edge Z, lakeside edge Z. One continuous face
// crosses the stone vault, including the wider shoulders at either end.
export const sections=[
  [west,35,40.23],[-79,33.66,42],...[-70,-58,-45,street-nearPier,street+nearPier,-35,-25,-16].map(station),
  station(-9.8),[-8.45,42.23,51.91],[-7.23,41.95,49.88],
  [-abutment,n,s],[abutment,n,s],[7.45,n,49.92],[9.2,41.63,51.2],
  ...[11.8,14,22,31,42,55,65].map(station),
  north(67.24,51.21),[68.65,base-2.05,59.42],[foot,base-2.05,56.42]
];

export const landEdge=sections.map(([x,z])=>[x,z]);
export const lakeEdge=sections.map(([x,,z])=>[x,z]);
export function quayDistance(x,z){
  if(z<27||z>82||x<west-5||x>foot+5)return Infinity;
  for(let i=1;i<sections.length;i++){
    const [a,n,s]=sections[i-1],[b,l,r]=sections[i];
    if(x>b&&i<sections.length-1)continue;
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return Math.max(west-x,x-foot,n+(l-n)*t-z,z-s-(r-s)*t);
  }
  return Infinity;
}
export const westEnd=[[west,35],[west,40.23]];
// The angled quay has a square stone return here. The first board of the
// willow jetty starts at its outer edge, clear of both ends of the bank.
export const willowGate={x:-66.1,z:53.456,left:-67.97,right:-64.22};
export const stairGate=[[foot,base-halfWidth],[foot,base+halfWidth]];

export {sliceEdge,offset};

// Curbs turn inwards into stone newels where the stair starts. Return the
// waterside railing into the first posts on either side of the timber pier.
export const westShore=[westEnd[0],...lakeEdge.filter(([x])=>x<=street-nearPier)];
export const eastShore=[...lakeEdge.filter(([x])=>x>=street+nearPier),stairGate[1]];
const {left,right,z}=willowGate;
const gateEdge=sliceEdge(westShore.slice(1),left,right);
export const willowPiers=offset(gateEdge,-.24);
export const willowApron=[...gateEdge,[right,z],[left,z]];
export const innerBridge=sliceEdge(landEdge,-9.8,11.8);
const lanterns=(edge,at)=>offset(edge,-.24).filter((_,i)=>at.includes(edge[i][0]));
export const lamps=[
  lanterns(westShore,[-79,-70,-58,street-nearPier]),
  lanterns(eastShore,[street+nearPier,-25,-16,-abutment]),
  lanterns(eastShore,[abutment,14,22,31,42,55,65,68.65])
];

// Inset both sides independently. A diagonal edge needs a larger setback
// measured along Z to leave the same clearance perpendicular to the rail.
function trim(edge,i){
  const [x,z]=edge[i];
  if(Math.abs(x)===abutment)return 1.15;
  const slope=([u,v])=>Math.abs((z-v)/(x-u));
  const before=i?slope(edge[i-1]):0,after=i+1<edge.length?slope(edge[i+1]):0;
  return 1.13*Math.hypot(1,Math.max(before,after));
}
export const quayPaths=sections.slice(1).map(([u,a,b],i)=>{
  const [x,z,w]=sections[i];
  const start=x===west?west+1.01:x,end=u===foot?foot-.58:u;
  const p=z+trim(landEdge,i),q=w-trim(lakeEdge,i);
  const northSlope=(a+trim(landEdge,i+1)-p)/(u-x),southSlope=(b-trim(lakeEdge,i+1)-q)/(u-x);
  return [start,end,p+(start-x)*northSlope,q+(start-x)*southSlope,northSlope,southSlope];
});
quayPaths.push([foot-1.82,foot,base-.75,base+.75]);
