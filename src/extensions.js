import {homes} from './addresses.js';
import {rearLane,rearLevel,doorPoint} from './settlement.js';
import {roads,plazas,stations,decks,junctions,deckLevel} from './districts.js';
import {clamp} from './math.js';

export function addDistricts(add,points){
  const mark=({x,z})=>points.push([x,z]);
  function box(at,a,b,c,d,y,id){
    add([at(a,c),at(b,c),at(b,d),at(a,d)],y,id);
  }
  const streetName=p=>roads.find(r=>r.to===p||r.from===p).name;
  const plain=(x,z)=>({x,z});
  const land=(x,z,u,v,y,id)=>box(plain,x,u,z,v,y,id);
  for(const r of roads){
    const {at,run,half,dx,dz,level,name}=r,start=at(0);
    const clearance=half-.442;
    const length=(x,z)=>(x-start.x)*dx+(z-start.z)*dz;
    const reach=p=>.52+Math.max(0,p.setback-p.half);
    box(at,-reach(r.from),run+reach(r.to),-clearance,clearance,(x,z)=>level(length(x,z)),name);
    mark(at(0));mark(at(run));
    if(run>19)mark(at(run*.5));
  }
  for(const p of plazas){
    const r=p.half-.399;
    const station=stations.find(s=>s.id===p.id);
    if(station)box(station.at,-r,r,13,14.269,p.y,streetName(p));
    else land(p.x-r,p.z-r,p.x+r,p.z+r,p.y,streetName(p));
    mark(p);
  }
  for(const [id,x,z,half] of [['westGate',-78.12,37.55,.67],['lakeGate',-66.1,50.21,.89],
    ['beachGate',86.35,52.1,.67],['terrace',74.92,33.69,.59],
    ['alleyEnd',-23.5,18.4,.465],['bellMouth',29.54,32.4,.57],['netGate',29.1,44.42,.52]]){
    const p=junctions.get(id);
    land(Math.min(p.x,x)-(p.x===x?half*.96:0),Math.min(p.z,z)-(p.z===z?half*.96:0),
      Math.max(p.x,x)+(p.x===x?half*.96:0),Math.max(p.z,z)+(p.z===z?half*.96:0),p.y,streetName(p));
    points.push([x,z]);
  }
  // Keep the two strips on opposite sides of the return guard distinct.
  const {x,low,top}=rearLane;
  land(20.53,1.389,x+.21,2.136,(x,z)=>rearLevel(x),'bellLane');
  land(20.53,1.411,21.33,4.001,low,'bellLane');
  land(20.58,2.908,31.56,3.474,low,'bellLane');
  land(x,1.389,29.99,2.136,top,'highLane');
  points.push([20.94,1.76],[20.94,3.239],[28.65,1.76],[29.5,1.74],[31.11,3.21]);
  land(26.51,32.25,30.44,33.19,3,'square');
  land(25.79,32.44,27.25,38.41,3,'square');
  // Real ground-floor rooms with a narrower neck at each reveal. A path
  // cannot graze a jamb, cut a corner through a workbench, or enter a wall.
  for(const h of homes){
    if(h.shop)continue;
    const at=(u,v)=>doorPoint(h,u,v),level=h.y,deep=h.d;
    const half=Math.min(1.71,h.w/2-2.01);
    box(at,-.382,.382,-2.25,.922,level,h.id);
    box(at,-half,half,-deep+3.144,-1.934,level,h.id);
    box(at,-.68,.68,-deep+2.18,-2.02,level,h.id);
    mark(at(0,.79));mark(at(0,-2.136));mark(at(0,-deep+3.23));
    if(h.wing){
      const u=h.wing*(h.w/2+1.08);
      // Leave shoulder room for the display along the rear wall.
      const back=.968-deep;
      box(at,Math.min(u,0),Math.max(0,u),back,1.24-deep+.352,level,h.id);
      box(at,-.55,.55,back,-deep+2.45,level,h.id);
      mark(at(u,1.24-deep));mark(at(0,1.24-deep));
    }
    if(!h.yard||(!h.street&&!['upper','lower'].includes(h.access)))continue;
    const p=h.yard,low=p.low;
    const y=(x,z)=>low+p.rise*clamp((p.out-((x-h.x)*h.sin+(z-h.z)*h.cos-deep*.5))/p.tread,0,p.steps);
    const end=p.length+(h.access==='upper'?0:h.access==='lower'?.67:.64);
    const width=h.access==='upper'?.43:h.access==='lower'?.445:.558;
    const street=h.street?streetName(junctions.get(h.street)):h.access==='upper'?'highLane':'bellLane';
    box(at,-width,width,.61,end,y,street);
    if(h.access==='upper'){
      add([at(-.42,end-.032),at(.42,end-.032),{x:29.52,z:1.85},{x:28.52,z:1.85}],low,'highLane');
      points.push([29.012,1.72]);
    }
    mark(at(0,p.length));mark(at(0,end-.1));
  }
  for(const s of stations){
    box(s.at,-.83,.83,3.12,13.54,s.level,s.id);
    box(s.at,-2.4,2.4,6.61,9.56,s.deck,s.id);
    box(s.at,-4.29,4.29,2.63,4.22,s.deck,s.id);
    for(const d of [3.6,7.6,11.42,13.6])mark(s.at(0,d));
  }
  for(const p of decks){
    const {x,z,y,d,id}=p;
    const yAt=(x,z)=>deckLevel(p,z);
    land(x-.778,z-.23,x+.778,z+d-.41,yAt,id);
    land(x-3.525,z+1.56,x+3.525,z+d-(id==='willowDeck'?1.25:.49),yAt,id);
    for(const h of [1.92,d*.58,d-.84])mark({x,z:z+h});
  }
  land(21.25,25.82,22.75,29.54,4.44,'tower');
  land(20.11,23.21,23.89,26.65,4.44,'tower');
  points.push([22,29.51],[22,26.22]);
}
