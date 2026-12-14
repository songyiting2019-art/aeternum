import {mat,V,PI} from './atelier.js';
import {roads,plazas,roadLights,stationLights,stations,stationStair,postInset as inset,postSide,roadPost} from './districts.js';
import {stone,block,rect,course,dressed,tints,limestone,tread,ashlar,overhang} from './cutstone.js';
import {balustrade} from './ironwork.js';
import {lamp} from './castle.js';
import {vault} from './vault.js';
import {houses} from './settlement.js';
import {flowerBed} from './flower-bed.js';
import {willowPiers} from './promenade.js';

const warm=0xb49b82,iron=0x264241,cedar=0x895233,gold=0xc28d44;
function orchardBridge(b,r){
  const {run,from}=r,y=from.y,span=run/3,half=span*.5-.81;
  // The stair batches run towards local -Z. Rotate the arch section onto
  // this axis. A full arch and two half piers share each spring line.
  const band={face:(p,c,m)=>b.face(p.map(([u,v,w])=>[w,v,-u]),c,m)};
  for(let i=0;i<3;i++){
    vault(band,{x:span*(i+.5),z:0,half,width:r.half*2,spring:y-6.5,rise:5.09,
      depth:.47,front:.103,back:.103,count:23,cap:()=>y-.45});
  }
  for(let i=0;i<=3;i++){
    const start=i?span*i-.81:0,end=i===3?run:span*i+.81;
    const z=-(start+end)/2,d=end-start;
    block(b,0,y*.5-1.84,z,2*r.half,y+2.72,d,warm,.012,mat.stone);
    block(b,0,y-6.68,z,2*r.half+.29,.352,d+.19,limestone);
    block(b,0,y-7.013,z,2*r.half+.12,.321,d+.11,ashlar);
    block(b,0,.09,z,2*r.half+.43,.525,d+.43,ashlar);
    if(i&&i<3)for(const s of [-1,1]){
      const x=s*(r.half+.02);
      b.box(x,5,z,.26,9.95,.802,0xb2977a,mat.stone);
      for(const h of [1.3,8.9])block(b,x,h,z,.372,.222,1.014,limestone);
      b.oval(x,y-2.58,z,.092,.607,.607,iron,mat.brass);
      b.box(x+s*.081,y-2.58,z,.04,.542,.542,gold,mat.brass,[PI/4,0,0]);
    }
  }
}
function flight(b,r){
  const {at,style,dx,dz,half,profile,edge,steps,level,run}=r;
  const p=at(0),wood=style==='wood',arch=style==='arch';
  const width=2*(half-.184);
  b.at(p.x,0,p.z,Math.atan2(-dx,-dz));
  if(arch)orchardBridge(b,r);
  const base=arch?r.from.y-.462:Math.min(r.from.y,r.to.y)-9.31;
  const grade=h=>(u,v)=>level(-v)+h;
  for(let i=1;i<profile.length;i++){
    const start=profile[i-1][0],end=profile[i][0];
    if(!wood)stone(b,rect(-half,half,-end,-start),base,grade(-.156),warm);
    if(!steps&&!wood){
      stone(b,rect(-half,half,-end,-start),grade(-.168),grade(0),0xb5a18a,mat.paving??mat.stone);
    }
    for(const s of [-1,1]){
      const x=(half-.101)*s,line=[[x,-start],[x,-end]];
      if(wood){
        course(b,line,-.086,.086,grade(-.413),grade(-.018),cedar,mat.wood);
        continue;
      }
      course(b,line,-.105,.105,grade(-.306),grade(.083),ashlar);
      course(b,line,-.12,.12,grade(.057),grade(.153),tints,dressed(),{length:.764,joint:.006,bevel:.011});
      course(b,line,-.131,.131,grade(-.44),grade(-.365),ashlar);
    }
  }
  if(steps||wood)for(let i=1;i<edge.length;i++){
    const [start,y]=edge[i-1],end=edge[i][0],n=Math.ceil((end-start)/(wood?.314:.763)),d=(end-start)/n;
    for(let j=0;j<n;j++){
      const z=-start-d*(j+.5);
      if(wood){
        if(mat.art)mat.art.floorboard(b,0,y,z,2*half,.246,d-.01,7*i+j);
        else b.box(0,y-.123,z,2*half,.246,d-.004,[0xad7248,0x985632,0xba8150][(i+j)%3],mat.wood);
        for(const s of [-1,1])b.cyl(s*(half-.32),y,z,.021,.021,.012,gold,mat.brass,8);
      }else{
        const nose=j===0&&i>1&&edge[i-2][1]<y?1:j===n-1&&edge[i][1]<y?-1:0;
        tread(b,0,y,z,width,d,y-.34,i+j,nose);
      }
    }
  }
  for(const s of [-1,1]){
    const x=s*(half-postSide);
    if(wood){
      for(let d=.12;d<=run;d+=1.84){
        const y=level(d);
        b.cyl(x,(y-2.38)/2,-d,.116,.146,y+2.08,cedar,mat.wood,10);
      }
    }
    const fence=balustrade(b,{height:arch?.936:.818,panel:1.68,wood:wood||steps>0});
    if(steps||arch||wood||r.run>5){
      const at=d=>new V(x,level(d)+(wood?.008:.153),-d);
      // Leave the whole cast shoe on its coping. Merge very short end
      // panels at the top or foot instead of doubling up the stanchions.
      const middle=profile.filter(([d])=>d>inset+.218&&d<run-inset-.218);
      fence([at(inset),...middle.map(([d])=>at(d)),at(run-inset)]);
    }
  }
  b.at();
}
function planting(b,p){
  const entrance=houses.find(h=>h.street===p.id);
  const links=p.links.slice();
  if(entrance)links.push([-entrance.sin,-entrance.cos]);
  const y=p.y,w=p.half;
  if(p.id.endsWith('Station')||w<1.1||p.id==='willow')return;
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    if(links.some(([x,z])=>Math.sin(a)*x+Math.cos(a)*z>.24))continue;
    const x=p.x+Math.sin(a)*w,z=p.z+Math.cos(a)*w;
    const span=w*1.66;
    b.at(x,y,z,a);
    block(b,0,-.746,.236,span,2.424,.581,warm,.014,mat.stone);
    for(const h of [.154,.456])block(b,0,h,.23,span+.091,.112,.711,limestone);
    if(Math.cos(x*54+z*67)>-.31){
      flowerBed(b,0,.503,-.014,.485,span-.14,Math.abs(Math.floor(x*13+z)),.36);
    }else{
      for(const r of [-1,1])b.box(0,.542,.212+r*.154,span-.034,.094,.285,cedar,mat.wood);
      for(const s of [-1,1])b.box(s*span*.399,.755,.512,.087,.929,.106,iron,mat.brass);
      for(const h of [.889,1.119])b.box(0,h,.482,span,.155,.087,cedar,mat.wood);
    }
    b.at();
  }
}
// A landing owns all its paving, right to the stair ends. In particular
// the station steps and the street meet at different bearings. Trim the
// bedding and the actual bevelled cobbles to the same planes.
export function landing(p){
  const {half:w,setback:d,links}=p;
  const station=stations.find(s=>s.id===p.id);
  if(!station&&!links.some(([x,z])=>Math.abs(x*z)>.001))return rect(-w,w,-w,w);
  // Extend only the side touched by a cap. Its opposite edge may be
  // shared with a private doorstep and has to stay at the original line.
  let l=-w,r=w,n=-w,s=w;
  for(const [x,z,radius] of links)for(const sign of [-1,1]){
    const offset=sign*(radius+.021);
    const a=x*d-z*offset,c=z*d+x*offset;
    if(x){l=Math.min(l,a);r=Math.max(r,a);}
    if(z){n=Math.min(n,c);s=Math.max(s,c);}
  }
  let shape;
  if(station){
    // Stop at the projecting front lip of the last tread.
    const {start,count,run,edge,back}=stationStair;
    const front=start+(count+.5)*run+overhang;
    shape=rect(station.id==='eastStation'?-2.54:-edge,edge,front,back)
      .map(([u,v])=>{const q=station.at(u,v);return [q.x-p.x,q.z-p.z];});
  }else shape=rect(l,r,n,s);
  for(const [dx,dz] of links){
    const out=[];
    let prev=shape.at(-1),f=d-prev[0]*dx-prev[1]*dz;
    for(const q of shape){
      const g=d-q[0]*dx-q[1]*dz;
      if(f*g<0){
        const t=f/(f-g);
        out.push([prev[0]+(q[0]-prev[0])*t,prev[1]+(q[1]-prev[1])*t]);
      }
      if(g>=0)out.push(q);
      prev=q;f=g;
    }
    shape=out;
  }
  return shape;
}
// Return the timber guards into the actual stone piers of the quay.
// At the midway landing the lantern standard takes the place of a post.
function willowRails(b){
  const upper=roads.find(r=>r.from.id==='lakeGate'),lower=roads.find(r=>r.to.id==='float');
  const standard=roadLights.find(p=>p.node.id==='willow');
  const rail=balustrade(b,{height:.818,wood:true,panel:1.65});
  const shoe=(r,start,side)=>new V().copy(roadPost(r,start,side));
  for(const s of [1,-1]){
    const [x,z]=willowPiers[s>0?0:1];
    rail([new V(x,upper.from.y+.185,z),shoe(upper,true,s)],true,true);
    const a=shoe(upper,false,s),c=shoe(lower,true,s);
    if(Math.abs(standard.x-a.x)<.25){
      const post=new V(standard.x,a.y,standard.z);
      rail([a,post],true,true);rail([post,c],true,true);
    }else rail([a,c],true,true);
  }
}
function balcony(b,p,form){
  const station=stations.find(s=>s.id===p.id);
  if(station){
    // Connect the two existing pairs of end posts, keeping the station
    // clock and beacon visible over a low wrought-iron gallery.
    const street=roads.find(r=>r.to===p);
    const end=street.run-inset;
    const {post,endPost,edge,entry}=stationStair;
    const point=({x,z},h=0)=>new V(x-p.x,h,z-p.z);
    const rail=balustrade(b,{height:.955,panel:1.49,wood:true});
    const corners=form.map(([x,z])=>[station.cos*x-station.sin*z,station.sin*x+station.cos*z]);
    for(const side of [-1,1]){
      const u=side*post,points=[point(station.at(u,endPost))];
      // The east approach replaces one side. A vertex of the street
      // opposite that side belongs to the other railing.
      const corner=corners.find(([x,z])=>Math.abs(x-side*edge)<1e-5&&z>.42);
      if(corner)points.push(point(station.at(u,entry+corner[1]-.16)));
      points.push(point(street.at(end,side*(street.half-postSide)),street.level(end)-p.y+.016));
      rail(points,true,true);
    }
  }else if(p.id==='stationSteps'){
    // Close the ravine side between the long stair and the signal house.
    const run=roads.find(r=>r.from===p&&r.to.id==='signal').run;
    const x=p.setback,z=p.half-.101,line=[[-x,z],[x,z]];
    course(b,line,-.104,.104,-.29,.081,ashlar);
    course(b,line,-.12,.12,.057,.153,tints,dressed(),{length:.764,joint:.006,bevel:.011});
    const rail=balustrade(b,{height:.818,wood:true});
    rail([new V(-x-inset,.153,p.half-postSide),new V(x+run-inset,.153,p.half-postSide)],true);
  }
}
export function lanes(b,parent){
  for(const r of roads)flight(b,r);
  for(const p of plazas){
    const {x,z,y}=p;
    b.at(x,y,z);
    const form=landing(p);
    stone(b,form,-9.14,-.117,ashlar);
    stone(b,form,-.128,0,0xb39d82,mat.paving??mat.stone);
    balcony(b,p,form);
    b.at();planting(b,p);
  }
  willowRails(b);
  for(const {x,z,y} of [...roadLights,...stationLights]){
    block(b,x,y+.076,z,.388,.198,.39,limestone);
    lamp(b,parent,x,y+.174,z,1.405);
  }
}
