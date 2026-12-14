import {lookout,overlook,turns} from './hillside.js';
import {smooth} from './math.js';
import {radius,centerY,shellRadius,miniScale,mountDrop,footY} from './globe-size.js';
export {radius,centerY,shellRadius,miniScale,mountDrop,footY};

// Model space uses +Z towards the viewer and a horizontal lake at y = 0.
export const shoreline=Math.sqrt(radius**2-centerY**2);
export const street=-40, ground=3;
// Three level crossings. A whole flight, including both edges of the bottom
// tread, has to meet the same level across the street.
// Changes to this section move the paving, camera and doors together.
export const curb=4.7, upperCrossing=12.8;
export const grade=[[52,ground],[40.2,5.4],[37.8,5.4],[28.2,7.45],[25.8,7.45],
  [20,8.65],[upperCrossing+1.2,10.52],[upperCrossing-1.2,10.52],[6,12.27]];
export const keep={x:-30,y:streetY(20),z:-21};
export function streetY(z){
  if(z>=grade[0][0])return ground;
  for(let k=1;k<grade.length;k++){
    const [start,y]=grade[k-1],[end,top]=grade[k];
    if(z>=end)return y+(top-y)*(start-z)/(start-end);
  }
  return grade.at(-1)[1]+.12*Math.max(0,Math.min(24,-z));
}
export const belfryY=ground+3;
export const lakeBed=-mountDrop-4.26;
export const tabletop=7.45;
export const desk={x:keep.x-8.739,y:keep.y+tabletop+(centerY-footY)*miniScale,z:keep.z-20.351};
// The flat image in the original painted study includes its taller
// background, so the sprite centre is higher than the physical lens.
export const paintedOrbY=keep.y+8.067;
// The candlestick should clear the glass even on a tall phone. Match
// the front of the stand to the last step of the walk through the study.
const portrait=aspect=>smooth(1,.75,aspect);
export const tableView={tilt:.306,portrait,heading:aspect=>.398-.038*portrait(aspect)};
// Front normals face into the street. Local negative Z is inside a shop.
export const shops=[
  {id:'cafe',name:'湖畔咖啡馆',x:-45.6,z:39,y:streetY(39),sign:-1},
  {id:'clock',name:'钟表工坊',x:-34.4,z:27,y:streetY(27),sign:1}
];
// In a street section 'out' is measured from the centre line towards a door.
// The last tread doubles as a level landing in front of the door. Walking
// follows the line between stair noses, not the hillside underneath them.
function stoop(sign,z,out,w,d,levels,seed,steps,rise,tread){
  const foot=curb+.19, run=steps*tread, top=foot+run, low=streetY(z);
  return {x:street+sign*(out+d/2),z,y:low+steps*rise,yaw:-sign*Math.PI/2,w,d,levels,seed,
    porch:{sign,foot,top,out,steps,rise,tread,low,half:1.09}};
}
export const streetHouses=[
  stoop(-1,27,6.75,9.1,10.8,3,8,3,.175,.31),
  stoop(-1,upperCrossing,9.45,9.2,8.2,2,7,10,.18,.318),
  stoop(1,39,6.85,9.25,8.4,2,15,2,.176,.34),
  stoop(1,upperCrossing,8.6,9.15,8.9,3,13,8,.17,.304)
];
export const streetLamps=[19.7,32.98,45.02,55.58];
export const garlands=[22.81,30.44,35.59,42.66,52.6];
// The side entrances from the square use the same stair section, turned to
// face the public space. There must be room to pass the clock footings.
export const squareHouses=[
  {x:11.65,z:27.4,yaw:0,w:7.8,d:8.7,levels:2,seed:6,y:3.36,
    porch:{square:true,foot:0,top:.64,out:1.87,steps:2,rise:.18,tread:.32,low:ground,half:1.08}},
  {x:39.1,z:37.9,yaw:-Math.PI/2,w:8.8,d:9.7,levels:2,seed:29,y:4.36,
    porch:{square:true,foot:0,top:2.48,out:3.74,steps:8,rise:.17,tread:.31,low:ground,half:1.09}}
];
// The house and the viewing terrace share one party wall. Keep the front
// bay centred on the landing, with its two risers entirely on the apron.
export const lookoutHouse={
  x:(overlook.left+overlook.right)/2,z:24.9,yaw:0,w:overlook.right-overlook.left,d:9.8,
  y:overlook.y+.36,levels:2,seed:21,
  porch:{square:true,foot:0,top:.64,out:overlook.back-29.8,steps:2,rise:.18,tread:.32,low:overlook.y,half:1.18}
};
// Each top stone is level, with enough height for the higher end of its
// section of the sloping pavement. The flower soil stays below the sill.
export function porchBed(h,side){
  const {half,sign,out,top,low,square,steps}=h.porch;
  const high=steps>=6,uphill=square||side*sign<0;
  const start=half+(high?.213:0),edge=h.w/2+.065,width=edge-start;
  const near=high?out-top:.084,depth=square?out:out-curb;
  const foot=u=>(square?low:streetY(h.z+sign*side*u))-h.y;
  const base=Math.min(foot(edge),foot(start),low-h.y)-1.42;
  const head=high?(uphill?-.28:-.79):.181,soil=high?head-.037:.166;
  const n=Math.max(1,Math.round(width/.774)),span=width/n;
  const courses=[];
  for(let k=0;k<n;k++){
    const a=start+span*k,c=a+span;
    const road=Math.max(foot(a),foot(c));
    const crown=head+.176*Math.max(0,Math.ceil((road+.107-head)/.176));
    courses.push({a,c,crown});
  }
  return {start,edge,near,depth,base,soil,head,foot,courses};
}
// Alleys join the public pavement to the back lanes. Each runs from a
// sloping mouth to a crossfall-free yard between two parallel walls.
export const alleys=[
  {sign:-1,north:17.4,south:22.45,end:18.78,level:9.02,terrace:streetHouses[1].y},
  {sign:1,north:17.375,south:21.675,end:17.98,level:8.47,terrace:streetHouses[3].y},
  {sign:-1,north:31.55,south:33.675,end:17.78,level:6.38},
  {sign:1,north:32.325,south:34.375,end:15.86,level:6.08}
].map(a=>{
  if(!a.terrace)return a;
  const count=Math.ceil((a.terrace-a.level)/.183),tread=.321,start=9.21;
  return {...a,stair:{start,count,tread,rise:(a.terrace-a.level)/count,width:1.89}};
});
export const destinations=[
  {id:'pier',name:'湖畔栈桥',x:street,z:72},
  ...shops.map(s=>({...s,x:s.x+s.sign*2.83})),
  {id:'square',name:'钟楼广场',x:21,z:49},
  lookout,
  {id:'study',name:'古堡书房',x:desk.x,z:desk.z+2.73}
];

// Shared shore survey for terrain, walkable paths, lights and masonry.
export const quay=[
  [-79,37],[-70,46],[-58,51],[street-5,57],[street+5,57],[-25,57],[-16,53],
  [-6,45],[6,45],[14,48],[22,55],[31,65],[42,72],[55,69],[65,59],turns[0].slice(0,2)
];
export const quayWidth=5; // distance from centre to capstone, along Z
export const spans=quay.slice(1).map(([end,to],i)=>{
  const [start,from]=quay[i],slope=(to-from)/(end-start);
  return {start,from,end,to,slope,arch:start<0&&end>0,landing:start<street&&end>street};
});
export const archZ=spans.find(s=>s.arch).from;
export function quayZ(x){
  const span=spans.find(s=>x>=s.start&&x<=s.end);
  return span?span.from+(x-span.start)*span.slope:null;
}
