// One survey for the new roads, the ground cut, navigation and the light walk.
// Coordinates on a plan read east, south, height. A junction stays level
// across its full width. Steps start beyond the junction, never inside it.
import {turns,overlook} from './hillside.js';
import {willowGate} from './promenade.js';
import {stops,railPose,platformRise,stopMarks} from './rail-line.js';
import {clamp,mix} from './math.js';
import {areaIndex} from './runtime/area-index.js';

// Station space, measured along the outward normal of the ticket hall.
// Use the same section for feet, stone, gallery and the adjoining road.
export const stationStair={start:10.36,count:7,run:.298,rise:.18,half:1.91,post:1.79,
  endPost:12.791,entry:13.65,edge:1.978,back:15.33};
export const stations=stops.map((s,i)=>{
  const p=railPose(s),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
  const at=(u,d)=>({x:p.x+cos*u+sin*d,z:p.z-sin*u+cos*d});
  const id=i?'westStation':'eastStation',name=i?'果园西站':'云杉东站';
  const {start,run,rise,count,entry}=stationStair;
  const deck=p.y+platformRise,y=deck-count*rise;
  const level=(x,z)=>deck-rise*clamp(((x-p.x)*sin+(z-p.z)*cos-start)/run,0,count);
  return {...p,id,name,s,at,sin,cos,y,deck,level,
    entry:{...at(0,entry),y},platform:{...at(0,3.688),y:deck},stop:stopMarks[i]};
});
export const plazas=[],roads=[],junctions=new Map();
export const postInset=.132,postSide=.103;
export function roadPost(r,start,side){
  const d=start?postInset:r.run-postInset;
  return {...r.at(d,side*(r.half-postSide)),y:r.level(d)+(r.style==='wood'?.008:.153)};
}
// Keep the walking width independent of the length needed for an oblique
// landing. A diagonal stair must clear the whole width of the crossing road.
function point(id,x,z,y,half=1.21,setback=half){
  const p={id,x,z,y,half,setback,links:[]};
  if(half)plazas.push(p);
  junctions.set(id,p);
  return p;
}
function street(name,nodes,style='stone',width=1.12){
  let prev;
  for(const node of nodes){
    const p=typeof node==='string'?junctions.get(node):point(...node);
    if(!p)throw Error('Unknown junction '+node);
    if(prev){
      const len=Math.hypot(p.x-prev.x,p.z-prev.z);
      const dx=(p.x-prev.x)/len,dz=(p.z-prev.z)/len;
      const run=len-p.setback-prev.setback,dy=p.y-prev.y;
      const stairs=Math.abs(dy)>.215;
      const steps=stairs?Math.ceil(Math.abs(dy)/.184):0;
      const rests=Math.max(0,Math.ceil(steps/16)-1);
      if(run<.05||steps*.277+.91*rests>run)throw Error('Short flight '+name+' '+p.id+' '+[run,dy,steps,rests]);
      const tread=steps?Math.min(.345,(run-rests*.91-(prev.id==='ridge'?.99:0))/steps):0;
      const pad=(run-steps*tread-rests*.91)/2;
      const edge=[[0,prev.y]],profile=[[0,prev.y]];
      let a=pad,y=prev.y;
      if(steps){
        if(a>.001)profile.push([a,y]);
        for(let i=0;i<steps;i++){
          if(i&&Math.floor(i*(rests+1)/steps)!==Math.floor((i-1)*(rests+1)/steps)){
            profile.push([a,y],[a+=.91,y]);
          }
          y=prev.y+dy*(i+1)/steps;
          edge.push([a+.5*tread,y]);a+=tread;
        }
        if(pad>.001)profile.push([a,p.y]);
      }
      edge.push([run,p.y]);profile.push([run,p.y]);
      function level(t){
        for(let i=1;i<profile.length;i++){
          const [u,y]=profile[i-1],[v,h]=profile[i];
          if(t<=v)return mix(y,h,clamp((t-u)/(v-u),0,1));
        }
        return p.y;
      }
      const at=(a,r=0)=>({x:prevX+dx*(trim+a)-dz*r,z:prevZ+dz*(trim+a)+dx*r});
      const {x:prevX,z:prevZ,setback:trim}=prev;
      const half=Math.min(width,prev.half||width,p.half||width,prev.id==='ridge'||p.id==='turn'?.806:2);
      const road={name,from:prev,to:p,dx,dz,len,run,half,level,at,style,profile,edge,steps,tread};
      roads.push(road);prev.links.push([dx,dz,half]);p.links.push([-dx,-dz,half]);
    }
    prev=p;
  }
}
const stationNode=i=>{
  const s=stations[i];
  return [s.id,s.entry.x,s.entry.z,s.y,1.29,i?1.068:2.176];
};
// Two connected levels on the west slope. The viaduct spans the open
// stream, so that the water still reads as a continuous inlet from the side.
street('orchard',[
  ['westGate',-80.36,37.55,3,0],['vine',-90.3,37.55,6.24],['press',-96,37.55,6.24],
  ['plum',-101.35,37.55,6.24],['mill',-107.5,37.55,6.24]
]);
street('orchard',['mill',['millTop',-107.5,22.4,12.18]]);
street('orchard',['millTop',['fork',-96,22.4,13.26],['apple',-96,14.35,16.32],['abutment',-96,5.5,16.32]]);
street('orchard',['press','fork']);
street('orchard',['apple',['linden',-85.3,14.35,18.48],['honey',-75.15,14.35,18.48],['apiary',-75.15,20.8,16.86]]);
street('orchard',['millTop',['kiln',-107.5,15.15,15.06]]);
street('viaduct',['abutment',['farBank',-96,-27,16.32]],'arch',1.37);
street('orchard',['farBank',['courier',-89.8,-27,16.32],['post',-89.8,-32.8,16.32],['stationSteps',-81.2,-32.8,18.48,1.04,1.374],stationNode(1)]);
street('orchard',['stationSteps',['signal',-78.1,-32.8,18.48]]);
// Short cut to the last house on the high side of the craft street.
street('lane',[['alleyEnd',-22.02,18.40,11.88,0],['alleyBend',-20.6,18.4,11.88,.94],['print',-20.6,10.52,11.88,1.03]],'stone',.91);

// Start between the clock tower and the east row. Pass behind the square
// and climb the existing return stair before continuing up the ridge.
street('bellLane',[['bellMouth',29.54,27.98,3,0],['fig',29.54,18.25,6.96],
  ['maple',21.49,18.25,6.3,1.04],['ink',21.49,13.45,6.3,1.04],['turn',20.98,3.993,10.93,0]],'stone',1.02);
street('highLane',[['ridge',29.994,1.749,13.48,0],['rose',44.97,1.749,20.38],
  ['violet',54.55,1.749,20.38],['loom',55.5,10.27,22.72],['spruce',66.12,10.27,27.04],
  ['pines',68.98,10.27,27.04],['fir',68.98,16.89,27.04],['crest',85.42,16.89,27.76]]);
street('highLane',['crest',['tailor',85.42,11.65,26.32],['birch',85.42,3.32,24.34,1.21,1.314],stationNode(0)]);
street('highLane',[['terrace',overlook.right,33.69,overlook.y,0],['chalet',85.42,33.69,24.2],
  ['alpine',85.42,25.72,26.32],'crest']);
// Cut the branch *at* the first level turn. Both sets of stair noses
// terminate before this shared stone, giving the player room to turn.
const [ex,ez,ey]=turns[1];
street('cape',[
  ['beachGate',ex+1.32,ez,ey,0],['cape',95,ez,10.43,1.39],['salt',95,66.62,4.13,1.38],
  ['baths',95,76.27,1.07,0]
],'stone',1.28);
street('cape',['cape',['boatHouse',95,44.74,13.13]]);
street('fisher',[['netGate',33.85,44.42,3,0],['cord',47.57,44.42,8.76],
  ['flax',51.29,44.42,8.76],['sail',60.98,44.42,10.38]],'stone',1);
street('willow',[['lakeGate',willowGate.x,willowGate.z,3,0],['willow',-66.1,60.5,1.92,1.35],
  ['float',-66.1,67.2,.84,0]],'wood',1.32);

export const willowTree={x:-70.55,z:61.22};
export const decks=[
  {id:'willowDeck',name:'垂柳钓台',x:-66.1,z:67.2,y:.84,w:12,d:7.92,u:0,v:2.32,yaw:2.59,pitch:-.085},
  {id:'bathsDeck',name:'月湾水榭',x:95,z:76.27,y:1.07,w:15,d:10.8,u:2.94,v:9.66,yaw:-1.038,pitch:.13}
];
export function deckLevel(p,z){
  if(p.id==='willowDeck')return p.y;
  return p.y-.165*clamp((z-p.z-7.218)/.546+.5,0,5);
}
export const roadLights=[];
// On each landing, put the lantern on an outside corner, leaving every
// junction clear for someone turning onto an intersecting path.
for(const p of plazas){
  if(p.id.endsWith('Station')||['alleyBend','turn','ink','pines','salt','plum','signal','stationSteps','flax','boatHouse'].includes(p.id))continue;
  const k=p.half-.214;
  const [sx,sz]=[{x:-1,z:1},{x:1,z:-1},{x:1,z:1},{x:-1,z:-1}].sort((a,b)=>{
    const score=v=>Math.max(...p.links.map(([dx,dz])=>dx*v.x+dz*v.z));
    return score(a)-score(b);
  }).map(v=>[v.x,v.z])[0];
  roadLights.push({x:p.x+sx*k,z:p.z+sz*k,y:p.y,node:p});
}

// Fronts meet the adjacent junction on its centre line. The height at
// the foot of the private flight always comes from the public landing.
export const lots={
  print:   [-90,7.68,8.05,2,22,2,1.33],
  apiary:  [-90,7.86,8.32,2,31,3,1.52],
  fork:    [-90,9.11,8.71,2,11,9,1.64],
  linden:  [0,8.22,7.17,1,27,2,1.31],
  kiln:    [0,8.55,9.21,2,30,8,1.37],
  millTop: [90,8.67,7.61,1,2,4,1.61],
  plum:    [180,8.74,8.77,1,19,2,2.43],
  ink:     [90,8.18,8.69,3,9,1,1.36],
  sail:    [0,7.63,7.41,1,32,6,1.115],
  flax:    [0,8.51,7.62,1,10,6,1.17],
  rose:    [180,8.64,8.27,3,33,3,1.53],
  loom:    [180,8.25,8.45,2,34,1,1.51],
  pines:   [-90,8.74,8.03,3,11,10,1.75],
  spruce:  [0,9.14,8.32,2,38,4,1.15],
  violet:  [0,8.63,8.23,2,25,1,1.18],
  tailor:  [-90,8.24,9.24,2,39,4,2.19],
  chalet:  [-90,9.12,9.62,2,7,1,1.82],
  boatHouse:[-90,7.64,8.32,1,14,7,1.33],
  post:    [90,7.12,7.63,1,10,1,1.63],
  signal:  [-90,7.86,7.71,1,21,1,1.62]
};
export function row(id){
  const a=junctions.get(id),[bearing,w,d,levels,seed,risers,land]=lots[id];
  const yaw=bearing*Math.PI/180,front=land+risers*.31,span=d/2+front+a.half;
  return {x:a.x-Math.sin(yaw)*span,z:a.z-Math.cos(yaw)*span,yaw,
    y:a.y+risers*.17,w,d,levels,seed,risers,access:'row',frontSetback:front,street:id};
}
const cells=areaIndex(8);
function bin(x0,x1,z0,z1,fn){
  cells.addBounds(fn,x0-6,x1+6,z0-6,z1+6);
}
for(const {x,z,y,half:w,setback} of plazas){
  const half=Math.max(w,setback);
  bin(x-half,x+half,z-half,z+half,(a,b,visit)=>visit(Math.max(Math.abs(a-x),Math.abs(b-z))-half,y));
}
for(const r of roads){
  const {dx,dz,half,run,at,level,style}=r,a=at(0),b=at(run);
  bin(Math.min(a.x,b.x)-half,Math.max(a.x,b.x)+half,Math.min(a.z,b.z)-half,Math.max(a.z,b.z)+half,(x,z,visit)=>{
    const d=(x-a.x)*dx+(z-a.z)*dz,w=Math.abs((z-a.z)*dx-(x-a.x)*dz);
    visit(Math.max(-d,d-run,w-half),level(d),style);
  });
}
for(const {x,z,w,d,y} of decks){
  bin(x-w/2,x+w/2,z,z+d,(a,b,visit)=>visit(Math.max(Math.abs(x-a)-w/2,z-b,b-z-d),y));
}
for(const {x,z,sin,cos,y} of stations){
  bin(x-14,x+14,z-4,z+16,(a,b,visit)=>{
    const u=(a-x)*cos-(b-z)*sin,v=(a-x)*sin+(b-z)*cos;
    visit(Math.max(Math.abs(u)-7,3.65-v,v-13.35),y,'station');
  });
}
cells.compact();
export function gradeCut(x,z,y){
  if(x>16.36&&x<27.67&&z>18.91&&z<29.59)y=Math.min(y,4.07);
  const parts=cells.at(x,z);
  if(!parts.length)return y;
  for(const shape of parts)shape(x,z,(d,level,type)=>{
    const buffer=type==='station'?.275:.56;
    if(d<1.51)y=Math.min(y,level-buffer);
    else if(d<3.21)y=Math.min(y,level-buffer+(d-1.51)**2*2.7);
  });
  return y;
}
export function nearRoad(x,z,r){
  const parts=cells.at(x,z);
  if(!parts.length)return false;
  let near=false;
  for(const shape of parts){
    shape(x,z,d=>{if(d<r)near=true;});
    if(near)return true;
  }
  return false;
}

export function roadDistance(x,z){
  let min=10;
  for(const shape of cells.at(x,z))shape(x,z,(d,y,type)=>{if(type!=='arch')min=Math.min(min,d);});
  return min;
}

export const deckLights=[
  {x:-70.113,z:68.689,y:.84},{x:-61.722,z:68.009,y:.84},
  {x:90.889,z:82.815,y:1.07},{x:100.157,z:82.659,y:1.07}
];

export const stationLights=stations.map((s,i)=>({...s.at(i?-1.241:1.244,13.553),y:s.y}));
