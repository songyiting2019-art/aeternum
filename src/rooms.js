import {customPendant} from './house-motifs.js';
import {fitted} from './counters.js';
import {ornament} from './room-details.js';
import {alcoves} from './alcoves.js';
import {dressRoom,picture} from './parlours.js';
import {T,V,PI,TAU,mat,Batch,assemble,buildNow,smooth,mix} from './atelier.js';
import {homes,floorRise,local} from './addresses.js';
import {doorPoint} from './settlement.js';
import {spiral} from './floors.js';
import {fixture,plan,nursery,dining} from './furnishings.js';
import {doorLeaf} from './look/joinery.js';
import {rug} from './look/embroidery.js';
import {flames} from './look/flames.js';

const walnut=0x64341e,gilt=0xdea45a,ivory=0xffdfb0,iron=0x29323a;
const velvet=[0x803134,0x285052,0x3e5668,0x7f4627,0x3c5a40,0x61364c,0x9b5330,0x35516b];
const shade=new T.TorusGeometry(.448,.021,7,22);

function textile(b,w,d,c,i){
  const light=i%3?gilt:ivory;
  b.box(0,.011,0,w,.022,d,c);
  for(const s of [-1,1]){
    for(const e of [.094,.211]){
      b.box(s*(w/2-e),.024,0,.031,.008,d-.16,light);
      b.box(0,.024,s*(d/2-e),w-.16,.008,.031,light);
    }
    for(let j=0;j<18;j++)b.box((j-8.5)*w/18,.009,s*(d*.5+.051),.036,.016,.112,ivory);
    for(const a of [-1,1])b.box(s*(w/2-.351),.026,a*(d/2-.351),.159,.009,.159,light,mat.plain,[0,PI/4,0]);
  }
  for(let k=0;k<3;k++){
    const r=(1.229-.349*k)*Math.min(w/2.4,1);
    b.box(0,.025+k*.005,0,r,.007,r,k%2?c:light,mat.plain,[0,PI/4,0]);
  }
}
function pendant(b,tall,c,i){
  const span=tall?.829:.43,count=3+i%4;
  b.cyl(0,-span*.5,0,.022,.029,span,iron,mat.brass);
  b.cyl(0,-.056,0,.221,.103,.101,c,mat.wood,12);
  b.cyl(0,-span,0,.056,.151,.211,gilt,mat.brass,12);
  for(let k=0;k<count;k++){
    const angle=k*TAU/count,x=.441*Math.sin(angle),z=.441*Math.cos(angle);
    b.beam(new V(0,-span,0),new V(x,-span-.091,z),.023,gilt,mat.brass);
    b.cyl(x,-span+.066,z,.093,.166,.281,0xffc96c,mat.lit,8);
    b.cyl(x,-span-.075,z,.178,.166,.042,c,mat.brass,8);
    b.cyl(x,-span+.209,z,.08,.116,.044,gilt,mat.brass,8);
  }
  b.part(shade,mat.brass,gilt,0,-span-.091,0,1,1,1,[PI/2,0,0]);
  b.oval(0,-span-.174,0,.067,.129,.067,gilt,mat.brass);
}
function shell(b,h,k,c,i){
  const {d,w,stair}=h,ceil=k?3.216:4.438;
  // Beams stop at the landing. A stair hole is open through every finish.
  b.at(0,floorRise(k),0);
  const n=Math.ceil(d/(k?.271+.044*(i%4):.355));
  for(let j=0;j<n;j++){
    const z=-d*(j+.5)/n;
    const plank=(l,r)=>{
      if(r-l<.019)return;
      b.box((l+r)/2,k?-.007:-.027,z,r-l,k?.023:.1,d/n-.006,
        [0x9c5f33,0x935736,0x905228,0x9c572d][(i+j*5)%4],mat.wood);
    };
    const u=w/2-.124;
    if(!k||Math.abs(z-stair.z)>1.251+d/(2*n))plank(-u,u);
    else{plank(-u,stair.x-1.248);plank(stair.x+1.248,u);}
  }
  const v=-d*.43;
  for(const s of [-1,1]){
    const u=s*(w*.5-.263);
    for(const y of [.138,.622,ceil-.117]){
      const cut=h.wing===s&&!k&&y<1?2.225:.196;
      b.box(u,y,-(d-cut+.218)*.5,.142,y<.21?.225:.112,d-cut-.218,c,mat.wood);
    }
    if(k||h.wing!==s)b.box(u,.662,-d*.5,.149,.016,d-.452,gilt,mat.brass);
    for(const z of [-.31,-d+.293])b.box(u,ceil*.5,z,.164,ceil,.172,walnut,mat.wood);
    const y=ceil-.091,z=v+s*1.818;
    if(k===h.levels-1||Math.abs(z-stair.z)>1.394)b.box(0,y,z,w-.421,.173,.189,walnut,mat.wood);
  }
  b.at(0,floorRise(k)+(k?.016:.023),-.412*d);
  const type=h.rooms[k];
  const round=['nursery','supper','tea','stars','sleep','art'].includes(type);
  if(mat.weave){
    const diameter=2.536+.372*(i%3);
    rug(b,0,0,0,round?diameter:2.19+.207*(i%4),round?diameter:d*(.409+.042*(i%4)),c,(round?2:0)+i%2);
  }else if(round){
    const n=type==='nursery'?12:32;
    for(let j=0;j<4;j++){
      const r=(1-j*.102)*(1.268+.186*(i%3));
      b.cyl(0,.006+j*.005,0,r,r,.012,[c,gilt,ivory,c][j],mat.plain,n);
    }
    for(let j=0;j<12;j++){
      const a=TAU*j/12;
      b.box(.624*Math.sin(a),.031,.624*Math.cos(a),.167,.012,.161,j%2?ivory:gilt,mat.plain,[0,.785+a,0]);
    }
  }else textile(b,2.19+.207*(i%4),d*(.409+.042*(i%4)),c,i);
  b.at(.164*(i%3-1),floorRise(k)+ceil,v);
  if(!customPendant(b,h,k,i,c))pendant(b,!k,c,i);
}
function furnished(b,h,k,n){
  const type=h.rooms[k],i=n*11+k*3+1,{d,w,stair:{sign}}=h;
  const y=floorRise(k),c=velvet[(i+n%3)%velvet.length];
  b.at(0,y,0);
  if(k<h.levels-1)spiral(b,h,k,c);
  if(h.shop&&!k)return;
  shell(b,h,k,c,i);
  const [back,side,other]=plan(type,i),flip=(n+2*k)%3===0?-1:1;
  dressRoom(b,h,k,i,y,c,s=>s===flip?side:other);
  ornament(b,h,k,i,y,c);
  alcoves(b,h,k,y+(k?.006:.023),c,i);
  // Leave the second entrance clear all the way up to the landing.
  const pass=h.wing&&!k;
  const put=(x,z,a,what,j)=>{
    b.at(x,y+(k?.006:.022),z,a);
    mat.art?.footshade(b,0,.003,0,what==='pot'?1.32:2.97,what==='bed'||what==='meal'?2.039:1.573);
    if(what==='cot')nursery(b,c,j);
    else if(what==='meal')dining(b,c,j);
    else fixture(b,type,c,j,what,k?3.209:4.411);
  };
  const bias=h.levels===1?.328*Math.sin(i):-(.47+.059*(i%4))*sign;
  const bed=type==='sleep'&&n%3!==1;
  const diningRoom=type==='supper'||type==='tea';
  const primary=type==='nursery'?'cot':diningRoom?'meal':bed?'bed':back;
  if(!pass&&!fitted(b,h,k,y+(k?.006:.023),c,i)){
    const offset=diningRoom?1.125:bed?.877:type==='nursery'?1.137:1.011;
    const s=type==='stars'||type==='ship'||type==='books'||type==='art'?-sign*.15:0;
    const x=diningRoom?-.691*sign:type==='nursery'?-.852*sign:bias;
    put(x,-d+offset,s,primary,i);
  }
  for(const s of [-1,1]){
    const main=s===flip,what=main?(bed?'seat':side):other;
    const shift=(i*3+(s>0?2:1))%5;
    const deep=h.shop?2.431:Math.min(d*.5,d-4.66);
    const offset=what==='bed'?1.19:what==='shelf'?.788:1.013;
    const v=Math.min(s===sign&&h.levels>1?deep:d-3.974,2.224+.51*shift);
    put(s*(w*.5-offset),-v,-s*PI/2,what,i+(main?1:4));
    // The gap between side lights is centred on the wall. Keep the
    // picture out of tall cabinets, flues and the stair return.
    if(mat.print&&k&&d>7.16&&what!=='shelf'&&what!=='hearth'&&(s===sign||main)){
      b.at(s*(w*.5-.31),y+(what==='work'?2.411:2.145),-d*.5,-s*PI/2);
      picture(b,c,i+k+(s===sign?0:1));
    }
  }
}
function* floors(parent,h,n){
  const b=new Batch();
  for(let k=0;k<h.levels;k++){
    furnished(b,h,k,n);
    yield;
  }
  const g=b.build(parent,false);
  g.name='interior-'+h.id;
  if(b.hearths)g.add(flames(mat.art.shared,b.hearths));
  g.position.set(h.front.x,h.y,h.front.z);g.rotation.y=h.yaw;
  return g;
}
export function makeInterior(parent,h,n){
  return buildNow(floors(parent,h,n));
}
function movingDoor(parent,closed,h,side){
  const {x,z}=side?doorPoint(h,h.w/2*side,-h.d+1.24):h.front;
  const b=new Batch().at(.718,0,0);
  doorLeaf(b,h.seed);
  const angle=h.yaw+side*PI/2;
  closed.at(x,h.y+.024,z,angle);
  const lo=closed.buffer(mat.wood).i.length;
  doorLeaf(closed,h.seed,true);
  const hi=closed.buffer(mat.wood).i.length;
  const g=b.build(parent,false);
  g.name='door-'+h.id+(side?'-side':'');
  g.position.set(x-.718*Math.cos(angle),h.y+.024,z+.718*Math.sin(angle));
  g.rotation.y=angle;
  g.visible=false;
  return (px,pz,near,open,index,rest)=>{
    const d=Math.hypot(x-px,z-pz),detail=near&&d<24;
    if(detail!==g.visible){
      // Omit these triangles from the single closed-door draw while
      // the high-detail door, including its glass, is in their place.
      g.visible=detail;
      if(detail)index.array.fill(0,lo,hi);
      else index.array.set(rest.subarray(lo,hi),lo);
      index.needsUpdate=true;
    }
    if(detail)g.rotation.y=angle+open*1.607*smooth(4.105,1.968,d);
  };
}
export function interiors(parent,enqueue){
  const palette=mat,cache=new Map(),doors=[];
  // The entire closed town shares one door draw. The individual
  // leaves, hardware and glazed panels are for street-level cameras.
  const closeDoors=new T.Group(),closed=new Batch();
  parent.add(closeDoors);
  for(const h of homes)if(!h.shop){
    doors.push(movingDoor(closeDoors,closed,h,0));
    if(h.wing)doors.push(movingDoor(closeDoors,closed,h,h.wing));
  }
  const farDoors=closed.build(parent,false);
  farDoors.name='street-doors';
  const index=farDoors.children[0].geometry.index,rest=index.array.slice();
  index.setUsage(T.DynamicDrawUsage);
  const pool=new T.Group();
  parent.add(pool);
  const light=new T.PointLight(0xffb263,0,8.1,1.69);pool.add(light);
  // Keep one unfinished household at most. A direct visit can finish that
  // batch synchronously without generating the earlier floors a second time.
  let preparing=null;
  const ahead=26,retain=ahead+6;
  function finish(h,n){
    if(preparing?.h!==h)return makeInterior(parent,h,n);
    const {stages}=preparing;
    preparing=null;
    return buildNow(stages);
  }
  return (state,x,z,inside,arriving,goal)=>{
    pool.visible=false;
    const close=[];
    const detail=inside&&!state.riding;
    // Doors and the moving fill light follow the actual ascent. The
    // integer floor changes only after the visitor has crossed the room.
    const upper=state.onStairs?.upper??Number(!!state.level);
    if(detail||closeDoors.visible){
      for(const animate of doors)animate(x,z,detail,1-upper,index,rest);
      closeDoors.visible=detail;
    }
    let candidate=null,nearest=ahead,evict=null,farthest=retain;
    let keepPreparing=false;
    for(const [n,h] of homes.entries()){
      const distance=detail||arriving?Math.hypot(x-h.x,z-h.z):Infinity;
      const dist=detail?distance:Infinity;
      const g=cache.get(h);
      if(g)g.visible=dist<22;
      const priority=goal?Math.hypot(goal.x-h.x,goal.z-h.z):distance;
      // Allow a turnaround before reclaiming the farthest household.
      // Protect both ends of a trip. Pausing outside the globe alone
      // must not cause a burst of rebuilding on a quick return.
      const range=Math.min(distance,priority);
      if(preparing?.h===h&&range<=ahead)keepPreparing=true;
      if(g&&(detail||arriving||goal)&&range>farthest){
        evict=h;farthest=range;
      }
      if(!g&&dist>=22&&priority<nearest){
        candidate={h,n};
        nearest=priority;
      }
      if(dist>=22)continue;
      if(!g)close.push({h,n,dist});
      if(dist>8.6)continue;
      const {u,v}=local(h,x,z);
      if(Math.abs(u)>=h.w/2||v>=.465||v<=-h.d)continue;
      const level=state.level||0;
      if(!h.shop||upper>0){
        pool.visible=true;
        const y=state.onStairs?state.onStairs.y-h.y:floorRise(level);
        const p=doorPoint(h,.165,-h.d*.43);
        light.position.set(p.x,h.y+y+mix(3.16,2.519,upper),p.z);
        light.intensity=mix(h.shop?0:14.89,9.9,upper)*smooth(.465,-.657,v);
      }
    }
    // Reclaim at most one per frame, even if no new room is requested.
    // Only the geometry is private. Materials and textures are shared.
    if(evict){
      const group=cache.get(evict);
      group.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        o.geometry?.dispose();
      });
      group.removeFromParent();
      cache.delete(evict);
    }
    if(!keepPreparing)preparing=null;
    // Furnish one floor per frame on approach. Keep the old visibility
    // boundary, including the first frame of a direct interior visit.
    if(close.length){
      close.sort((a,b)=>a.dist-b.dist);
      for(const {h,n,dist} of close){
        cache.set(h,assemble(palette,()=>finish(h,n)));
        if(dist>=9.5)break;
      }
    }else if(candidate){
      if(!preparing){
        const {h,n}=candidate;
        preparing={h,stages:floors(parent,h,n)};
      }
      const step=assemble(palette,()=>preparing.stages.next());
      if(!step.done)return;
      step.value.visible=false;
      cache.set(preparing.h,step.value);
      enqueue?.(step.value);
      preparing=null;
    }else preparing=null;
  };
}
