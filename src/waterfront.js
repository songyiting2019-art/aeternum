import {mat,V,PI} from './atelier.js';
import {street,streetY,ground,archZ,curb as streetHalf} from './layout.js';
import {landEdge,westShore,eastShore,sections,archHalf,abutment,lamps,stairGate,
        innerBridge,offset,sliceEdge,willowGate,willowApron} from './promenade.js';
import {stone,course,block,dressed,flag,limestone,bed,ashlar,tints,distance,between} from './cutstone.js';
import {balustrade,pier} from './ironwork.js';
import {vault} from './vault.js';
import {lamp} from './castle.js';
import {westWalk,eastWalk} from './civic.js';
import {houses,shoreHouses} from './settlement.js';
import {joint,capRise} from './quay-steps.js';

const brass=0xb78342,green=0x264a47;
const lampSites=lamps.flat();
const same=(a,c)=>distance(a,c)<.012;
const onBridge=x=>Math.abs(x)<abutment+.36;
const deckTint=()=>mat.art?0xb2a492:0xc0ad97;

function foundations(b){
  const shoulder=5.47,top=ground-.173;
  // The bridge and its shore paving share the exact same two end sections.
  // There are no cantilevered triangle tips or square-ended blocks at turns.
  for(let i=1;i<sections.length;i++){
    const [x,n,s]=sections[i-1],[u,l,r]=sections[i];
    const bridge=x<0&&u>0;
    const plan=[[x,n],[u,l],[u,r],[x,s]];
    if(!bridge)stone(b,plan,-1.35,top,ashlar);
    stone(b,plan,top,ground,deckTint(),mat.paving??mat.stone);
  }
  vault(b,{x:0,z:archZ,half:shoulder,width:2*archHalf,spring:-.106,rise:2.207,cap:()=>top});
  for(const sign of [-1,1]){
    const x=sign*(abutment+shoulder)/2;
    b.box(x,(top-1.35)/2,archZ,abutment-shoulder,top+1.35,archHalf*2,ashlar,mat.stone);
    for(const side of [-1,1]){
      const z=archZ+side*archHalf;
      // Projecting spring blocks and a shoe at the waterline carry the ring.
      block(b,sign*5.875,1.31,z,.66,2.99,.562,0xb69779,.023,mat.stone);
      block(b,sign*5.875,.089,z,.87,.371,.699,0x987b62,.03);
      block(b,sign*5.875,2.633,z,.798,.271,.686,flag,.033);
    }
    // Dressed thresholds run between the two piers, flush with the cobbles.
    for(let i=-3;i<=3;i++){
      const x=sign*abutment,z=archZ+i*.743;
      if(!mat.art){block(b,x,ground-.036,z,.412,.089,.736,i?flag:limestone,.012);continue;}
      block(b,x,ground-.029,z,.294,.101,.735,i?(i%2?0xa59684:0xb3a08b):0x886f58,.016);
      for(const end of [-1,1])b.cyl(x,ground+.021,z+end*.279,.023,.032,.013,brass,mat.brass,10);
      if(i===0){
        b.cyl(x,ground+.021,z,.109,.119,.011,brass,mat.brass,24);
        b.cyl(x,ground+.026,z,.088,.089,.008,green,mat.brass,24);
        for(const a of [0,PI/4])b.box(x,ground+.031,z,.091,.007,.091,brass,mat.brass,[0,a,0]);
      }
    }
  }
}

function medallion(b,x,y,z,angle){
  const ux=Math.sin(angle),uz=Math.cos(angle);
  for(const [d,r,c] of [[0,.132,brass],[.019,.103,green]]){
    b.cyl(x+ux*d,y,z+uz*d,r,r,.027,c,mat.brass,20,[PI/2,angle,0]);
  }
  // Faceted compass rose on the enamel inset. Each ray slopes back to
  // the disk so the highlights change as the visitor crosses the bridge.
  const at=(p,q,d)=>[x+ux*d+uz*p,y+q,z+uz*d-ux*p];
  const rim=i=>{
    const a=i*PI/4,r=i%2?.026:.086;
    return at(r*Math.cos(a),r*Math.sin(a),.032);
  };
  const apex=at(0,0,.064);
  for(let i=0;i<8;i++)b.face([rim(i),rim(i+1),apex],i%2?0xf0be63:brass,mat.brass);
}

// A single swept course goes round each head of the bridge. In the long
// stretches the ironwork stays light enough to look through to the shore.
function parapet(b,parent,edge,inland=false){
  const sign=inland?1:-1;
  const center=offset(edge,sign*.24);
  const main=balustrade(b,{height:.824,panel:1.68});
  const cross=balustrade(b,{height:.603,panel:1.45});
  const columns=new Map();
  const last=center.length-1;
  for(const [i,p] of center.entries()){
    const light=lampSites.some(q=>same(q,p));
    const bridge=Math.abs(Math.abs(edge[i][0])-abutment)<.001;
    if(!light&&!bridge&&i!==0&&i!==last)continue;
    const [x,z]=p,w=bridge?.648:.546,h=bridge?1.369:1.342;
    columns.set(i,w);
    pier(b,x,ground,z,w,h,.319);
    if(light)lamp(b,parent,x,ground+h,z,1.18);
    if(bridge){
      const face=inland?1:-1;
      medallion(b,x,ground+.633,z+face*(w/2-.006),inland?0:PI);
      medallion(b,x,ground+.633,z-face*(w/2-.006),inland?PI:0);
    }
  }
  course(b,edge,-sign*.031,sign*.512,ground-.29,ground+.159,0x957b65);
  course(b,edge,-sign*.065,sign*.546,ground+.136,ground+.254,tints,dressed(),
    {length:.876,joint:.009,bevel:.014});
  // Recessed bed joint and drip under the overhang.
  course(b,edge,-sign*.048,sign*.048,ground-.126,ground+.012,0x82674f,dressed());
  for(let i=1;i<center.length;i++){
    const a=center[i-1],c=center[i],span=distance(a,c);
    const onArch=onBridge(a[0])&&onBridge(c[0]);
    const left=columns.get(i-1)??0,right=columns.get(i)??0;
    const projection=Math.max(Math.abs(a[0]-c[0]),Math.abs(a[1]-c[1]))/span;
    const socket=(from,to,w)=>{
      if(!w)return from;
      const distance=(w-.024)/2/projection;
      const position=d=>{const [x,z]=between(from,to,d/span);return new V(x,ground+1.078,z);};
      b.beam(position(distance-.041),position(distance+.043),.069,green,mat.brass,12);
      b.beam(position(distance+.043),position(distance+.062),.059,brass,mat.brass,12);
      return between(from,to,(distance-.061)/span);
    };
    const p=socket(a,c,left),q=socket(c,a,right);
    if(onArch){
      course(b,[a,c],-.185,.185,ground+.235,ground+.419,ashlar);
      course(b,[a,c],-.222,.222,ground+.385,ground+.475,tints,dressed(),
        {length:.839,joint:.009,bevel:.013});
    }
    const y=ground+(onArch?.475:.254);
    const fence=onArch?cross:main;
    fence([new V(p[0],y,p[1]),new V(q[0],y,q[1])],!!left,!!right);
  }
}
function curb(b,line,returnToStreet=false){
  if(line.length<2)return;
  const level=dy=>returnToStreet?(x,z)=>dy+
    (Math.abs(x-street)<streetHalf+.172?streetY(z):ground):ground+dy;
  course(b,line,-.018,.239,level(returnToStreet?-.82:-.139),level(.067),bed);
  course(b,line,-.033,.254,level(.041),level(capRise),tints,dressed(),
    {length:.718,joint:.008,bevel:.011});
}
// Run each kerb round the full corner into the stair cheek. Its mitre
// and the final flagstone meet the same point on the survey.
function returns(b){
  const [west,willow,fish,point]=shoreHouses;
  function run(left,right){
    const a=typeof left==='number'?{x:left}:joint(left,1);
    const c=typeof right==='number'?{x:right}:joint(right,-1);
    const edge=sliceEdge(landEdge,a.x,c.x);
    if(a.foot)edge.unshift(a.foot);
    if(c.foot)edge.push(c.foot);
    return edge;
  }
  curb(b,run(landEdge[0][0],willow));
  if(mat.art){
    // Carry the coping round the two corners in one piece. Keep the
    // whole return beyond the footpath, even across the sloping courses.
    const x=streetHalf+.117;
    const cafe=houses.find(h=>h.shop==='cafe');
    const home=houses.find(h=>h.porch?.sign===1);
    const left=run(willow,street-x),right=run(street+x,west);
    left.push([street-x,cafe.z+cafe.w/2+.018]);
    right.unshift([street+x,home.z+home.w/2+.065]);
    curb(b,left,true);curb(b,right,true);
  }else{
    curb(b,run(willow,street-streetHalf));
    curb(b,run(street+streetHalf,west));
  }
  curb(b,run(west,innerBridge[0][0]));
  curb(b,westWalk.slice().reverse());
  curb(b,[eastWalk.at(-1),[33.85,43.21]]);
  curb(b,[[33.85,45.65],...eastWalk.slice().reverse().slice(1,-1),...run(eastWalk[0][0],fish)]);
  curb(b,run(fish,point));
  curb(b,run(point,64.5));
}

// Retaining edge at the foot of the east stairs. Carry the top of the wall
// into the gate rather than letting a thin decorative strip run past it.
function eastEnd(b,parent){
  const edge=[...sliceEdge(landEdge,64.5,stairGate[0][0]),stairGate[0]];
  parapet(b,parent,edge,true);
}
// Small flush threshold and fender blocks where the timber deck changes
// material. The stringers are underneath the first board.
function jetty(b){
  for(let i=-3;i<=3;i++)block(b,street+i*.766,2.948,61.826,.758,.157,.344,
    i?flag:limestone,.011);
  for(const s of [-1,1]){
    const x=street+s*2.68;
    block(b,x,1.36,61.989,.505,2.931,.468,ashlar,.018,mat.stone);
    block(b,x,2.727,61.983,.567,.209,.558,0xab8e6f);
  }
}
export function waterfront(b,parent){
  foundations(b);
  const west=westShore[0][0],{left,right}=willowGate,shore=westShore.slice(1);
  parapet(b,parent,[[west,38.99],westShore[1],...sliceEdge(shore,west,left).slice(1)]);
  parapet(b,parent,sliceEdge(shore,right,street-3.14));
  stone(b,willowApron,-1.35,ground-.173,ashlar);
  stone(b,willowApron,ground-.173,ground,deckTint(),mat.paving??mat.stone);
  parapet(b,parent,eastShore);
  parapet(b,parent,innerBridge,true);
  eastEnd(b,parent);
  // The landward curb stops at each entrance. It never runs through an
  // apron, the public square, or the end of the paved street.
  returns(b);
  jetty(b);
}
