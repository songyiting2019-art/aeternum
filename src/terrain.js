import {roadDistance} from './districts.js';
import {hillside,inletArch} from './hillside.js';
import {quayDistance} from './promenade.js';
import {clamp,smooth,mix,random} from './math.js';
import {radius,centerY,shoreline,street,streetY,ground,keep,quayZ,quayWidth} from './layout.js';
import {nearestRail,bridgeWeight,insideTunnel} from './rail-line.js';

const lattice=Float32Array.from({length:65536},random(762));
// The renderer and pedestrian clearance survey must use the same diagonal
// at each cell. A smooth height function alone can miss triangular spikes.
export function groundMesh(sample){
  const pos=[],idx=[],N=268;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    const u=2*i/N-1,v=2*j/N-1;
    const x=shoreline*u*Math.sqrt(1-v*v*.5),z=shoreline*v*Math.sqrt(1-u*u*.5);
    pos.push(x,sample(x,z),z);
    if(i&&j){
      const k=j*(N+1)+i;
      idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1);
    }
  }
  return {pos,idx,columns:N+1};
}
// Locate the rendered triangle under a tree root or retaining wall. The
// inverse disk mapping is only a cell estimate. Test the two real triangles
// and their neighbours so a sharp cut near a corner cannot move the root.
export function groundSampler({pos,columns}){
  const n=columns-1;
  const cell=(a,b)=>Math.floor(n*(.5+.25*(
    Math.sqrt(Math.max(0,2+a*a-b*b+2*Math.SQRT2*a))-
    Math.sqrt(Math.max(0,2+a*a-b*b-2*Math.SQRT2*a)))));
  return (x,z)=>{
    const u=cell(x/shoreline,z/shoreline),v=cell(z/shoreline,x/shoreline);
    for(let i=Math.max(0,u-1);i<=Math.min(n-1,u+1);i++){
      for(let j=Math.max(0,v-1);j<=Math.min(n-1,v+1);j++){
        const p=(j*columns+i)*3,q=p+(columns+1)*3;
        const a=pos[q]-pos[p],b=pos[q+2]-pos[p+2],du=x-pos[p],dv=z-pos[p+2];
        for(const r of [p+3,p+columns*3]){
          const c=pos[r]-pos[p],d=pos[r+2]-pos[p+2],det=a*d-b*c;
          const s=(du*d-dv*c)/det,t=(dv*a-du*b)/det;
          if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)
            return pos[p+1]*(1-s-t)+pos[q+1]*s+pos[r+1]*t;
        }
      }
    }
    throw new RangeError('Outside the modelled valley at '+[x,z]);
  };
}
export function noise(x,z) {
  const a=Math.floor(x),b=Math.floor(z),t=smooth(0,1,x-a),u=smooth(0,1,z-b);
  const i=(a+256*b)&65535;
  return mix(mix(lattice[i],lattice[(i+1)&65535],t),
    mix(lattice[(i+256)&65535],lattice[(i+257)&65535],t),u);
}
function segments(...lines){
  return lines.flatMap(points=>points.slice(1).map(([x,z,h],i)=>{
    const [a,b,y]=points[i],dx=x-a,dz=z-b;
    return {a,b,y,dx,dz,dy:h-y,inv:1/(dx*dx+dz*dz)};
  }));
}
// For ridges the third component is height and falloff is the cross-slope.
// For water and trails it is the half-width and falloff is one.
function profile(lines,x,z,falloff=1,secondary=0){
  let best=-Infinity,lower=-Infinity;
  for(const {a,b,y,dx,dz,dy,inv} of lines){
    const u=x-a,v=z-b,t=clamp((u*dx+v*dz)*inv,0,1);
    const d=Math.sqrt((u-dx*t)**2+(v-dz*t)**2);
    const height=y+dy*t;
    best=Math.max(best,height-d*falloff);
    if(secondary)lower=Math.max(lower,height-d*secondary);
  }
  return secondary?Math.max(best,lower*.72):best;
}
// Draw the divides first. Steep faces fall into a wider apron of scree.
// The fork toward the lake and a lower, distant ridge split the side silhouette.
const ribs=segments(
  [[-112,-69,9],[-87,-79,34],[-71,-77,31],[-59,-86,52],[-44,-82,43],
   [-30,-88,73],[-15,-85,103],[-7,-89,85],[5,-83,85],[18,-91,61],[36,-84,24]],
  [[-15,-85,103],[-20,-72,74],[-12,-65,70],[-5,-58,40],[-14,-40,11]],
  [[5,-83,85],[14,-67,62],[21,-59,66],[31,-54,25],[36,-44,12]],
  [[-30,-88,73],[-46,-108,62],[-39,-115,74],[-59,-119,38],[-65,-110,25]],
  [[-15,-85,103],[-1,-105,74],[-3,-119,62],[15,-135,4]],
  [[38,-115,17],[62,-98,54],[72,-82,69],[79,-71,53],[97,-60,41],[113,-28,8]],
  [[72,-82,69],[63,-70,49],[51,-65,51],[50,-52,22]],
  [[106,-78,23],[88,-91,41],[65,-101,46],[47,-110,21]],
  [[20,-118,21],[3,-127,45],[-19,-122,39],[-42,-115,60],[-68,-104,19]]
);
export const streams=segments(
  [[63,-44,8.2],[56,-34,8.8],[33,-24,5.4],[16,-23,6.6],[3,-14,5.3],
   [-22,-9,5.3],[-42,-12,6.5],[-59,-9,4.9],[-77,-15,5.7],
   [-94,-11,7],[-107,-17,6],[-129,-20,11],[-156,-10,20]],
  [[3,-15,4.8],[-3,-1,4.3],[-1,10,5.1],[-4,24,4.3],[-1,37,5.1],[0,46,5.7],[0,56,8]]
);
// The survey and planted version show the same lanes, including the
// western bridge abutments. Do not paint a path through a relocated home.
export const laneAt=(x,z)=>z>89||z< -53?-10:-roadDistance(x,z);
const westRim=[[-158,7],[-133,19],[-124,44],[-110,53],[-100,66],[-94,60],[-89,44],[-79,42]];
const eastRim=[[71,51],[80,44],[85,63],[92,78],[101,82],[110,71],[113,53],[122,28],[132,34],[145,20],[158,8]];
function bank(rim,x){
  for(let i=1;i<rim.length;i++){
    const [a,b]=rim[i-1],[u,v]=rim[i];
    if(x<=u)return mix(b,v,(x-a)/(u-a));
  }
  return rim.at(-1)[1];
}
const hill=(x,z,a,b,w,d)=>Math.max(0,1-((x-a)/w)**2-((z-b)/d)**2)**2;
// This relief is independent of all building sites. A pair of broken spurs
// projects into the lake, divided by the river and the low market basin.
export function relief(x,z){
  const r=Math.hypot(x,z),a=noise(x*.069,z*.065),b=noise(x*.252,z*.246),f=noise(x*.65,z*.46);
  const rough=(a-.5)*3.4+(b-.5)*1.61+(f-.5)*.69;
  let y=2.3+1.77*noise(x*.027,z*.029)+rough*.61;
  y+=19*hill(x,z,-72,0,61,49)+9*hill(x,z,-109,17,37,37)
     +9*hill(x,z,-22,9,30,35)+14*hill(x,z,-92,-53,57,46)
     +27*hill(x,z,76,4,55,58)+14*hill(x,z,103,34,41,37)
     +8*hill(x,z,29,-2,25,35)+6*hill(x,z,44,22,17,28)
     +13*hill(x,z,-35,-63,78,60)+13*hill(x,z,28,-61,69,38)
     +17*hill(x,z,136,-26,31,53)+13*hill(x,z,-114,-76,33,43);
  if(z<0){
    const u=x+9*(noise(.041*x,.039*z)-.5)+1.6*(b-.5);
    const v=z+11*(noise(.027*x+7,.045*z)-.5)+1.8*(a-.5);
    const face=profile(ribs,u,v,2.79,1.47);
    const fold=Math.abs(2*noise(.126*u,.073*v)-1);
    y=Math.max(y,face+(3.8-fold*9.4+2.2*rough)*smooth(1,28,face));
    const shelf=Math.max(Math.abs(x-63)-11,z+53,-78-z);
    y=Math.max(y,(33+.68*rough)*smooth(9,0,shelf));
    const castle=Math.max(Math.abs(x+43)-20,Math.abs(z+39)-15);
    y=mix(y,keep.y+6.06+rough*.085,smooth(10,0,castle));
  }
  const quay=quayZ(x);
  // Leave the western stretch of the path inland behind a spit. The longer
  // eastern quay reaches directly into deep water.
  const spit=17*Math.max(0,1-((x+68)/14)**2)**2;
  const shore=quay===null?bank(x<0?westRim:eastRim,x)+rough*1.42:quay+quayWidth-.54+spit;
  if(quay!==null&&spit>1&&z>quay+quayWidth)y=mix(y,1.7+rough*.5,smooth(0,5,z-quay-quayWidth));
  const creek=z< -61||z>58?100:-profile(streams,x,z)+rough*.37;
  const inlet=1-hill(x,z,120,42,22,18);
  const bankDepth=Math.min(creek,shore-z);
  const bed=Math.min(bankDepth,inlet*17-4+rough*.56);
  // Broaden the banks at the western inlet. Keep the cliff at the falls.
  const bankSlope=1.05+.27*noise(x*.077,z*.065);
  const shoal=Math.max(0,bankDepth)*bankSlope+1.5+.46*rough;
  if(bankDepth<20)y=mix(y,Math.min(y,shoal),smooth(2,10,-x)*smooth(20,14,bankDepth));
  y=mix(-3.6,y,smooth(-1,3.6,bed));
  if(z>64&&x>48){
    y=Math.max(y,4.7*hill(x,z,80.5,92,9,7)+3.55*hill(x,z,78,88,8,7)+rough*.75-2,
      4.2*hill(x,z,75,96,5,6)+rough*.48-2.1);
  }
  // Merge the outer slopes into the water before reaching the glass.
  y=mix(y,-2.2,smooth(140+rough,153,r));
  const glass=centerY+Math.sqrt(Math.max(0,radius**2-r*r));
  return Math.min(glass-2.4,y);
}

// Build the river spans, track bench and street grades before surveying lots.
// The uncut relief is also used to close the rock above the tunnel bores.
export function baseHeight(x,z){
  let y=relief(x,z);
  const rail=nearestRail(x,z);
  if(rail){
    const {s,offset}=rail;
    const bed=rail.y-.87;
    const influence=smooth(insideTunnel(s)?8:15,3.8,offset);
    const deck=bed+(Math.min(y,bed)-bed)*bridgeWeight(s);
    y=mix(y,deck,influence);
  }
  if(z<0){
    // Preserve the castle court and the clearance under its stone bridge.
    y=mix(y,keep.y+6.04,smooth(5,0,Math.max(Math.abs(x+42)-14,Math.abs(z+39)-14)));
    y=mix(y,Math.min(y,streetY(z)-1),smooth(6,3,Math.abs(x-street))*smooth(-25,-21,z));
  }
  const dock=quayDistance(x,z);
  const square=Math.max(Math.abs(x-23)-11.6,29.3-z,z-53);
  const tower=Math.max(Math.abs(x-22)-5.5,19-z,z-30);
  if(tower<6)y=mix(y,ground+2.5,smooth(6,0,tower));
  y=mix(y,Math.min(y,ground-.2),smooth(5,.1,square));
  if(dock<6)y=mix(y,Math.min(y,ground-.2),smooth(6,.1,dock));
  // The upper stretch has a cut on either side for the two stair approaches.
  // Taper back into the bridge abutment, keeping the creek bed intact.
  const bench=5.65+2.8*smooth(5,10,z)*smooth(20,16,z);
  const d=Math.max(Math.abs(x-street)-bench,z-52,-z);
  if(d<7)y=mix(y,streetY(z)-.25,smooth(7,.1,d)*smooth(-3,0,z));
  const steps=hillside(x,z);
  if(steps){
    y=mix(y,steps.level-.67,steps.weight);
    if(dock<=0)y=Math.min(y,ground-.2);
  }
  if(x>69&&x<86&&z>42&&z<64){
    const {x:u,z:v,half}=inletArch;
    const channel=Math.max(Math.abs(x-u)-half,Math.abs(z-v)-3.93);
    y=mix(y,Math.min(y,-2.48),smooth(2.14,-.18,channel));
  }
  return y;
}
