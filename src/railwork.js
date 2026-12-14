import {stationHouses} from './station-house.js';
import {V,PI,mat} from './atelier.js';
import {railPose,railSection,lineLength,spanPlan,stops,tunnels,deckHalf,platformHalf,
        platformInner,platformOuter,platformRise,platformSteps as platformCount} from './rail-line.js';
import {vault} from './vault.js';
import {block,stone,rect,ashlar,flag,limestone,dressed,tints} from './cutstone.js';
import {pitched} from './roof.js';
import {balustrade} from './ironwork.js';
import {parapets,portalLights,tunnelFrames} from './look/rail-masonry.js';

const ink=0x243242,oak=0x663826,brass=0xd69a45,pine=0x175650;
const archCount=21;
const railTop=-.318,subgrade=-1.208;

// Sweep a succession of transverse sections without overlapping end caps.
// Length is measured on the centre line. The two rails stay parallel even
// across the last joint where the closed route comes back to the lake.
function sweep(b,sections,profile,c,m,closed=true){
  let prev;
  for(const p of sections){
    const points=profile.map(([side,y])=>railSection(p,side,y));
    if(prev)for(let i=0;i<points.length-(closed?0:1);i++){
      const j=(i+1)%points.length;
      b.face([prev[i],prev[j],points[j],points[i]],c,m);
    }
    prev=points;
  }
}
const strip=(l,r,b,t)=>[[l,b],[l,t],[r,t],[r,b]];
function track(b){
  const n=Math.ceil(lineLength/1.432),step=lineLength/n;
  const knots=Array.from({length:n+1},(_,j)=>j*step);
  for(const {centers,piers,half} of spanPlan){
    for(const center of centers)for(let i=0;i<=archCount;i++){
      const mark=center-half*Math.cos(PI*i/archCount);
      if(mark>0&&mark<lineLength)knots.push(mark);
    }
    for(const s of piers)knots.push(s);
  }
  const marks=knots.sort((a,c)=>a-c).filter((value,i)=>!i||value-knots[i-1]>.0001);
  const sections=marks.map(railPose);
  sweep(b,sections,strip(-deckHalf,deckHalf,subgrade,railTop),0xb59b7c,mat.stone);
  for(const side of [-1,1]){
    const d=side*.94;
    sweep(b,sections,strip(d-.092,d+.092,-.188,0),ink,mat.brass);
    const edge=side*(deckHalf-.061);
    sweep(b,sections,strip(edge-.128,edge+.128,-.61,-.347),ashlar,dressed());
  }
  for(let i=0;i<n;i++){
    const p=railPose((i+.5)*step);
    b.at(p.x,p.y,p.z,p.yaw);
    b.box(0,-.266,0,.264,.184,3.21,oak,mat.wood,[0,0,p.pitch]);
    for(const side of [-1,1])b.box(0,-.154,side*.94,.221,.069,.44,0x5c5242,mat.brass,[0,0,p.pitch]);
  }
  b.at();
}

// The vault tool builds in a straight section. Apply the track's yaw and
// grade to each vertex, including those at the spring line of a shared pier.
function viaduct(b,{piers,centers,half}){
  const cache=new Map();
  const pose=s=>{
    if(!cache.has(s))cache.set(s,railPose(s));
    return cache.get(s);
  };
  const band={face:(points,c,m)=>b.face(points.map(([s,h,d])=>railSection(pose(s),d,h)),c,m)};
  const spring=-6.2,width=4.39;
  for(const x of centers){
    vault(band,{x,z:0,half,width,spring,rise:4.243,cap:()=>subgrade,
      depth:.459,front:.152,back:.152,count:archCount});
  }
  for(const s of piers){
    const blockAt=(half,depth,base,cap,color,m=mat.stone)=>
      stone(band,rect(s-half,s+half,-depth,depth),base,cap,color,m);
    blockAt(1.1,width/2,spring,subgrade,ashlar);
    blockAt(1.236,2.218,u=>-pose(u).y-1.65,spring,0x99765c);
    blockAt(1.532,2.554,spring-.416,spring+.104,flag,dressed());
    blockAt(1.361,2.361,spring-.697,spring-.416,ashlar,dressed());
    blockAt(1.669,2.559,u=>-pose(u).y-.27,u=>-pose(u).y+1.244,0x866754);
    blockAt(1.692,2.603,u=>-pose(u).y+1.154,u=>-pose(u).y+1.414,flag,dressed());
  }
}

function station(b,s){
  const p=railPose(s),deck=p.y+platformRise;
  const length=2*platformHalf,n=16,step=length/n;
  for(const side of [-1,1])for(let j=0;j<n;j++){
    const mark=s-platformHalf+j*step;
    const points=(lo,hi,gap=0)=>{
      const a=railPose(mark+gap),c=railPose(mark+step-gap);
      return [[a,lo],[a,hi],[c,hi],[c,lo]].map(([q,k])=>{
        const [x,,z]=railSection(q,k*side);
        return [x,z];
      });
    };
    stone(b,points(platformInner,platformOuter),p.y-4.2,deck-.12,ashlar);
    stone(b,points(platformInner+.254,platformOuter+.033,.004),deck-.146,deck,
      tints[(j+2)%5],dressed(),.012);
    stone(b,points(platformInner-.012,platformInner+.247,.004),deck-.182,deck,
      limestone,dressed(),.012);
  }
  for(const side of [-1,1])platformSteps(b,s,side,deck);
  const [x,y,z]=railSection(p,-.244,platformRise-1.01);
  b.at(x,y,z,p.yaw-PI/2);
  pitched(b,0,5.46,0,9.26,2.183,12.95,pine,oak,limestone);
  for(const side of [-1,1]){
    const u=side*3.41;
    for(const end of [-1,1]){
      const v=end*5.32;
      block(b,u,1.119,v,.639,.37,.634,ashlar,.022);
      b.box(u,2.936,v,.358,5.48,.383,oak,mat.wood);
      for(const h of [1.364,5.221])b.box(u,h,v,.496,.154,.512,brass,mat.brass);
      b.beam(new V(u,4.122,v),new V(u,5.512,v-end*1.29),.103,oak,mat.wood,8);
      b.beam(new V(u,4.451,v),new V(side*1.752,5.521,v),.091,oak,mat.wood,8);
      if(side>0){
        b.box(0,5.54,v,7.82,.258,.298,oak,mat.wood);
        b.box(0,6.532,v,.23,1.92,.26,oak,mat.wood);
        for(const dir of [-1,1])b.beam(new V(0,7.472,v),new V(dir*3.71,5.653,v),.133,oak,mat.wood,8);
      }
    }
    b.box(u,5.478,0,.483,.434,12.94,oak,mat.wood);
    b.box(u,4.784,0,.215,1.06,3.48,oak,mat.wood);
    for(const face of [-1,1]){
      b.box(u+.113*face,4.784,0,.041,.883,3.31,pine,mat.wood);
      for(const sy of [-1,1])b.box(u+.14*face,4.784+sy*.362,0,.034,.039,3.17,brass,mat.brass);
      for(const a of [0,PI/4])b.box(u+.14*face,4.784,0,.038,.359,.359,brass,mat.brass,[a,0,0]);
    }
    for(const v of [-3.34,3.34]){
      b.cyl(u,5.033,v,.042,.042,.52,brass,mat.brass,8);
      b.cyl(u,4.442,v,.26,.321,.717,0xffdf83,mat.lit,8);
      b.cyl(u,4.862,v,.081,.399,.21,ink,mat.brass,8);
      b.cyl(u,4.072,v,.338,.188,.138,brass,mat.brass,8);
    }
  }
  b.at();
}

// Each platform returns to the path at the higher end of the cutting.
// Radial joints keep a uniform gap between the steps and the running rail.
function platformSteps(b,s,side,y){
  const dir=railPose(s).pitch>0?1:-1;
  const turn=s+dir*platformHalf;
  const at=(d,r,h)=>new V(...railSection(railPose(turn+dir*d),side*r)).setY(h);
  const point=(d,r)=>{
    const {x,z}=at(d,r,0);
    return [x,z];
  };
  const n=platformCount,run=.35,rise=.17,inside=2.376,outside=4.11;
  for(let j=0;j<n;j++){
    const a=j*run,c=a+run,top=y-(j+1)*rise;
    const shape=[point(a,inside),point(a,outside),point(c,outside),point(c,inside)];
    stone(b,shape,top-1.35,top-.067,ashlar);
    stone(b,shape,top-.093,top,tints[j%5],dressed(),.011);
  }
  const rail=balustrade(b,{height:.884,panel:2.12});
  const edge=[];
  for(let i=0;i<=10;i++)edge.push(at(-2*platformHalf*(1-i/10),outside,y));
  const last=n*run-.155;
  for(const r of [inside,outside]){
    const a=at(-.143,r,y),c=at(last,r,y-n*rise);
    const plan=[point(0,r-.112),point(0,r+.112),point(n*run,r+.112),point(n*run,r-.112)];
    const dx=c.x-a.x,dz=c.z-a.z;
    stone(b,plan,c.y-.52,(x,z)=>a.y+(c.y-a.y)*((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),ashlar,dressed(),.012);
    rail(r===outside&&side<0?[...edge.slice(0,-1),a,c]:[a,c]);
  }
}

function tunnel(b,start,end){
  const n=Math.ceil((end-start)/1.47);
  const sections=Array.from({length:n+1},(_,i)=>railPose(start+(end-start)*i/n));
  const profile=[[-3.28,-1.4]];
  for(let i=0;i<=12;i++){
    const angle=PI*i/12;
    profile.push([-3.28*Math.cos(angle),3.19+3.294*Math.sin(angle)]);
  }
  profile.push([3.28,-1.4]);
  // Face the lining inwards. The surrounding mountain is a separate skin.
  sweep(b,sections,profile.reverse(),0x685246,mat.inner,false);
  if(mat.art)tunnelFrames(b,start,end);
  for(const s of [start,end]){
    const p=railPose(s);
    b.at(p.x,p.y,p.z,p.yaw-PI/2);
    vault(b,{x:0,z:0,half:3.062,width:1.414,spring:3.18,rise:3.134,
      depth:.645,cap:()=>7.421,count:21,front:.231,back:.231});
    for(const side of [-1,1]){
      const x=side*4.296;
      b.box(x,2.31,0,2.468,10.222,1.414,ashlar,mat.stone);
      block(b,side*3.635,3.13,0,1.427,.381,2.015,flag,.021);
      block(b,side*3.39,1.058,0,.652,4.011,1.832,limestone,.017);
      block(b,side*3.407,.18,0,.822,.692,1.982,ashlar,.018);
    }
    for(let i=-5;i<=5;i++)block(b,i*1.027,7.539,0,1.018,.407,1.932,tints[Math.abs(i)%5],.031);
    if(mat.art)portalLights(b,s===start?1:-1);
    b.at();
  }
}

export function railwork(b){
  track(b);
  for(const plan of spanPlan){
    viaduct(b,plan);
    if(mat.art)parapets(b,plan,sweep);
  }
  for(const span of tunnels)tunnel(b,...span);
  for(const s of stops)station(b,s);stationHouses(b);
}
