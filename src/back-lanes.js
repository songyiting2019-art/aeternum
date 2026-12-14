import {V,PI,mat} from './atelier.js';
import {street,alleys} from './layout.js';
import {highHouse,lowHouse,courtHouse,doorPoint,rearLane,rearLevel} from './settlement.js';
import {stone,course,tread,rect,ashlar,tints,dressed} from './cutstone.js';
import {balustrade} from './ironwork.js';
import {roads,roadPost} from './districts.js';
import {cheek,capRise} from './quay-steps.js';

function at(h,u,v){
  const {x,z}=doorPoint(h,u,v);
  return [x,z];
}
function pavement(b,plan,y){
  stone(b,plan,y-4.7,y-.117,ashlar);
  stone(b,plan,y-.117,y,0xb6a596,mat.paving??mat.stone);
}

// Splay the lower branch to the actual reveal of the house across the alley.
export function creekCourt(b){
  const {half,out,low}=courtHouse.yard;
  const {end,south,north,stair}=alleys.find(a=>a.sign===1&&a.stair);
  const x=street+end;
  const p=[x,north+stair.width+.08],q=[x,south];
  const a=at(courtHouse,-half,out),c=at(courtHouse,half,out);
  pavement(b,[p,a,c,q],low);
  for(const edge of [[p,a],[c,q]])course(b,edge,-.043,.043,low-.112,low+.052,ashlar,dressed(),{bevel:.008});
}

// The bell lane approaches on a diagonal. Carry the actual end of its
// last tread through the whole lower corner before returning to the door.
const bell=roads.find(r=>r.to.id==='turn'),climb=roads.find(r=>r.from.id==='ridge');
export function bellLanding(){
  const {x,z,half,n,run,rest}=rearLane;
  const west=x-2*n*run-rest-1.5,south=z+half;
  const mouth=lowHouse.yard;
  const left=at(lowHouse,mouth.half,mouth.length),right=at(lowHouse,-mouth.half,mouth.length);
  const corner=bell.at(bell.run,bell.half+.05),turn=[left[0],3.707];
  const q=[corner.x,corner.z],r=[corner.x,south],end=corner.z-(west-corner.x)*bell.dx/bell.dz;
  // Each piece must stay convex for the individual pavers to be cut.
  const plans=[[[west,south],r,q,[west,end]],[r,[left[0],south],turn,q],
    [[left[0],south],[right[0],south],right,left]];
  // Wrap the exposed side up to the garden bank, before the path narrows.
  const bank=doorPoint(lowHouse,lowHouse.w/2,0);
  const rim=u=>[u,corner.z-.11+(u-corner.x)*(turn[1]-corner.z)/(turn[0]-corner.x)];
  return {plans,west,guard:[rim(corner.x+.084),rim(bank.x-.24)]};
}

// The upper and lower houses face one another at different levels. The
// landing turns west along the slope, then east below the retaining wall.
export function backLane(b){
  const {x,z,half,n,run,rise,top,low,rest}=rearLane;
  const length=2*n*run+rest,foot=x-length,south=z+half;
  const width=highHouse.yard.half+.213;
  const a=at(highHouse,-width,highHouse.yard.out),c=at(highHouse,width,highHouse.yard.out);
  const ridge=climb.from;
  pavement(b,[a,[ridge.x,c[1]],[ridge.x,south],[x,south]],top);
  const {west,plans,guard}=bellLanding();
  pavement(b,rect(west,foot,z-half,south),low);
  for(const plan of plans)pavement(b,plan,low);
  b.at(x,0,z,-PI/2);
  const profile=dy=>(u,v)=>rearLevel(x-v)+dy;
  const stops=[0,n*run,n*run+rest,length];
  const edge=[];
  for(let i=1;i<stops.length;i++){
    const from=stops[i-1],to=stops[i];
    stone(b,rect(-half,half,from,to),low-3.81,profile(-.137),ashlar);
  }
  edge.push([0,top]);
  for(let i=1;i<=2*n;i++)edge.push([(i-.5)*run+(i>n?rest:0),top-i*rise]);
  edge.push([length,low]);
  for(let i=0;i<edge.length-1;i++){
    const [from,y]=edge[i],to=edge[i+1][0];
    tread(b,0,y,(from+to)/2,2*half-.32,to-from,y-.336,i,i===edge.length-2?0:1);
  }
  const rail=balustrade(b,{height:.816,panel:1.514});
  const cap={length:.744,joint:.007,bevel:.012};
  for(const s of [-1,1]){
    const u=(half-.094)*s,line=stops.map(d=>[u,d]);
    const plan=line.map(([u,v])=>new V(u,profile(.146)(u,v),v));
    course(b,line,-.096,.096,profile(-.28),profile(.069),ashlar);
    course(b,line,-.115,.115,profile(.042),profile(.146),tints,dressed(),cap);
    rail(plan);
  }
  b.at();
  // Carry the parapet around the downhill turn and back into the two
  // existing newels of the upper house instead of doubling their posts.
  const levelGuard=(line,y,intoNewel=false,socket=null)=>{
    course(b,line,-.096,.096,y-.163,y+.069,ashlar);
    course(b,line,-.115,.115,y+.042,y+.146,tints,dressed(),cap);
    const posts=line.map(([u,v])=>new V(u,y+.146,v));
    if(socket)posts[posts.length-1]=socket;
    rail(posts,true,intoNewel);
  };
  const upperToe=s=>at(highHouse,s*(highHouse.yard.half+cheek),highHouse.yard.out);
  const end=upperToe(1),inner=upperToe(-1);
  const far=new V().copy(roadPost(climb,true,1));
  levelGuard([[x,z+half-.094],[ridge.x,z+half-.094]],top,true,far);
  rail([new V(end[0],top+capRise,end[1]),new V().copy(roadPost(climb,true,-1))],true,true);
  levelGuard([[x,z-half+.094],inner],top,true);
  const side=west+.099;
  levelGuard([[foot,z-half+.094],[side,z-half+.094],[side,3.93]],low);
  rail([new V(side,low+.146,3.93),new V().copy(roadPost(bell,false,-1))],true,true);
  levelGuard(guard,low);
  rail([new V().copy(roadPost(bell,false,1)),new V(guard[0][0],low+.146,guard[0][1])],true);
}
