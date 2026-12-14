import {V,mat} from './atelier.js';
import {flights,halfWidth,inletArch,stairLevel,hillside} from './hillside.js';
import {block,tread,stone,course,rect,ashlar,flag,tints,dressed} from './cutstone.js';
import {balustrade,pier} from './ironwork.js';
import {lamp} from './castle.js';
import {vault} from './vault.js';

const rim=.248,post=halfWidth-rim/2;
const wall=0xae8d6d;
const upper=y=>y+.153;

// Let the water through under the lower stair. Both abutments extend down
// through the bank, even when the ground falls away beside the first riser.
function causeway(b){
  const {u,v,low,y,length}=flights[0];
  const {x,half}=inletArch;
  const cap=a=>low-1.019+(y-low)*(a-u)/length;
  vault(b,{...inletArch,width:2*halfWidth,cap,depth:.446,count:25});
  for(const [l,r] of [[u,x-half],[x+half,u+length]]){
    stone(b,rect(l,r,v-halfWidth,v+halfWidth),-2.32,cap,wall);
    const dx=l===u?r-.346:l+.346,h=cap(dx);
    for(const s of [-1,1]){
      const z=v+s*halfWidth;
      block(b,dx,h/2-.81,z,.618,h+1.78,.346,wall,.015,mat.stone);
      block(b,dx,h+.057,z,.74,.242,.437,flag,.019);
      block(b,dx,.1,z,.79,.341,.51,0x9f795d);
    }
  }
}

// Local -Z leads uphill. Each slope ends in a complete level stone apron.
// The slanted side supports are cut to the same profile as the post bases.
function stairRun(b,f,index){
  const {u,v,dx,dz,slopes,length,low,y}=f;
  b.at(u,0,v,Math.atan2(-dx,-dz));
  const profile=(x,z)=>stairLevel(f,-z);
  const underside=index===0?(x,z)=>low-1.019-(y-low)*z/length:Math.max(-1.39,low-9.7);
  const stops=slopes.flatMap(r=>[r.start,r.end]);
  for(let i=1;i<stops.length;i++){
    const start=stops[i-1],end=stops[i];
    stone(b,rect(-halfWidth,halfWidth,-end,-start),underside,(x,z)=>profile(x,z)-.172,wall);
    for(const s of [-1,1]){
      const x=s*post;
      const edge=[[x,-start],[x,-end]];
      course(b,edge,-.114,.114,(x,z)=>profile(x,z)-.388,(x,z)=>profile(x,z)+.068,ashlar);
      course(b,edge,-.139,.139,(x,z)=>profile(x,z)+.052,(x,z)=>upper(profile(x,z)),
        tints,dressed(),{length:.825,joint:.006,bevel:.011});
      course(b,[[s*halfWidth,-start],[s*halfWidth,-end]],-.036,.036,
        (x,z)=>profile(x,z)-.446,(x,z)=>profile(x,z)-.345,flag,dressed());
    }
  }
  // Measure each riser from the midpoint of the line the feet travel.
  // This leaves half a tread on either side of a change in gradient.
  const edges=[[0,f.low]];
  for(const {start,n,base,tread:d,rise} of slopes){
    for(let i=1;i<=n;i++)edges.push([start+(i-.5)*d,base+i*rise]);
  }
  edges.push([length,y]);
  for(let i=0;i<edges.length-1;i++){
    const [start,level]=edges[i],[end]=edges[i+1];
    const n=Math.ceil((end-start)/.77);
    for(let j=0;j<n;j++){
      const d=(end-start)/n;
      tread(b,0,level,-start-d*(j+.5),2*(halfWidth-rim)+.031,d,level-.338,i+j,i&&j===0?1:0);
    }
  }
  b.at();
}
function flagstones(b,{left,right,back,front,y}){
  const w=right-left,d=front-back,nx=Math.round(w/.904),nz=Math.round(d/.628);
  stone(b,rect(left,right,back,front),Math.max(-1.32,y-12.6),y-.029,ashlar);
  for(let j=0;j<nz;j++){
    const shift=j%2*.5;
    for(let i=0;i<nx+shift;i++){
      const a=left+w*Math.max(0,i-shift)/nx,c=left+w*Math.min(nx,i+1-shift)/nx;
      block(b,(a+c)/2,y-.058,back+d*(j+.5)/nz,c-a-.006,.116,d/nz-.006,tints[(i+3*j)%5],.009);
    }
  }
}
function stoneRailBase(b,points,y){
  course(b,points,-.118,.118,y-.068,y+.076,ashlar);
  course(b,points,-.139,.139,y+.055,upper(y),tints,dressed(),{length:.807,joint:.006,bevel:.012});
}

// Exactly one elbow on the inside and one on the outside. The two adjoining
// flights both meet this post; no overlapping posts or open ends in a bend.
function landing(b,parent,f,next,side,rails){
  const {left,right,back,front,y,u,v,dx,dz,length}=f;
  const start=[u+length*dx-side*post*dz,v+length*dz+side*post*dx];
  const at=([x,z])=>new V(x,upper(y),z);
  const points=[start];
  if(!next){
    const x=side<0?left+rim/2:right-rim/2;
    points.push([start[0],front-rim/2],[x,front-rim/2]);
    if(side<0)points.push([x,back]);
  }else{
    const finish=[next.u-side*post*next.dz,next.v+side*post*next.dx];
    points.push(dx?[finish[0],start[1]]:[start[0],finish[1]],finish);
  }
  const outside=!next||Math.sign(dx*next.dz-dz*next.dx)!==side;
  const plan=next?points:points.slice(1);
  if(outside){
    const [x,z]=plan[1];
    const bottom=Math.max(-1.54,y-12.95);
    block(b,x,(bottom+y)/2,z,.663,y-bottom,.663,wall,.019,mat.stone);
    block(b,x,y-.272,z,.703,.168,.703,flag);
    pier(b,x,y,z,.508,1.34);
    lamp(b,parent,x,y+1.34,z,.859);
    // Let the first bend open to the shore and the summit onto the high street.
    if(f===flights[0]){
      stoneRailBase(b,plan.slice(0,2),y);
      rails.pop();
      rails.push(...plan.slice(0,2).map(at));
      return true;
    }
    stoneRailBase(b,plan,y);
    if(!next){
      // The upper rail terminates against the outer cheek of the raised
      // flower bed, not in mid-air at the back edge of the public paving.
      pier(b,x,y,back+.134,.353,1.213);
      block(b,start[0],y+.053,front-rim/2,.293,.2,.294,flag,.013);
    }
  }else{
    const [x,z]=plan[1];
    block(b,x,y+.045,z,.252,.216,.252,flag,.01);
  }
  // Extend the pitch line onto the centre of the corner joint. The short
  // return belongs to the post instead of getting an extra free-standing bar.
  rails.pop();
  if(outside)rails.push(...plan.map(at));
  else rails.push(at(points[1]));
}
function railsAndLights(b,parent){
  // A mitred corner has a different pitch from the straight cheek beside it.
  const fence=balustrade(b,{height:.935,panel:1.43,wood:true,seat:(x,z)=>upper(hillside(x,z).level)});
  for(const side of [-1,1]){
    const line=[];
    for(const [i,f] of flights.entries()){
      const {u,v,dx,dz}=f;
      const at=(d,y)=>new V(u+dx*d-side*post*dz,upper(y),v+dz*d+side*post*dx);
      for(const {start,end,base,top} of f.slopes){
        if(start||i===0)line.push(at(start,base));
        line.push(at(end,top));
      }
      if(landing(b,parent,f,flights[i+1],side,line)){
        fence(line,true,true);
        line.length=0;
        const next=flights[i+1];
        line.push(new V(next.u-side*post*next.dz,upper(f.y),next.v+side*post*next.dx));
      }
    }
    fence(line,true,true);
  }
}
export function hillsideSteps(b,parent){
  causeway(b);
  for(const [i,f] of flights.entries()){
    stairRun(b,f,i);
    flagstones(b,f);
  }
  railsAndLights(b,parent);
}
