import {mix,smooth,random} from './math.js';
import {viaducts,railPose,nearestRail,trackDistance} from './rail-line.js';
import {noise,groundSampler} from './terrain.js';

// Work in the plane of each high bridge. U runs along the railway and V
// follows the water downhill. The lake itself fills the three cuttings.
export const ravines=viaducts.slice(1).map(([start,end],i)=>{
  const p=railPose((start+end)/2),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const at=(u,v)=>[p.x+c*u+s*v,p.z-s*u+c*v];
  const bend=v=>i===1?-2.8*Math.sin(.254*v)+.061*v:
    i===0?1.72+2.41*Math.sin(-.29*v):2.64*Math.sin(.265*v);
  return {start,end,p,c,s,at,bend,reach:[14,27,12][i],head:[18,23,15][i]};
});
export const cataract=ravines[1];

function excavate({pos,columns},g){
  const {start,end,p,c,s,bend,head,reach}=g;
  for(let j=0;j<columns*columns*3;j+=3){
    const x=pos[j],z=pos[j+2],u=c*(x-p.x)-s*(z-p.z);
    if(Math.abs(u)>21)continue;
    const v=s*(x-p.x)+c*(z-p.z);
    if(v< -head||v>reach+3)continue;
    const rail=nearestRail(x,z);
    const shoulder=rail?smooth(.7,3.95,Math.min(rail.s-start,end-rail.s)):1;
    if(!shoulder)continue;
    const rim=smooth(20,12,Math.abs(u))*smooth(reach+3,reach-1,v);
    const grit=(noise(.254*x,.285*z)-.5)*2.39+(noise(x*.69,z*.52)-.5)*.956;
    const channel=Math.abs(u-bend(v)+grit*.77);
    const bank=channel-1.82*smooth(2,reach,v)-.68*Math.sin(.686*v);
    const flank=smooth(2.22,16.61,bank);
    const shelf=smooth(6.41,7.78,bank)-smooth(8.1,10.32,bank);
    const bed=-3.06+flank*(p.y+1.54)+shelf*2.011+grit;
    // Two broken ledges under the cataract. The launch lips, water sheets
    // and rock banks all use this frame, with a plunge pool below each lip.
    const lip=g===cataract?Math.max(0,14*smooth(-8,-14,v)+16*smooth(-16,-23,v)):0;
    const w=rim*shoulder*smooth(-head,-head+(g===cataract?3:10),v);
    pos[j+1]=mix(pos[j+1],Math.min(pos[j+1],bed+lip),w);
  }
}

// Cut after scattering the original forest. An edit in a remote gully must
// never change the random sequence, and thus the skyline, across the town.
export function sculptGorges(mesh,forest){
  for(const g of ravines)excavate(mesh,g);
  if(!forest)return;
  const land=groundSampler(mesh);
  const near=(x,z)=>ravines.some(({p})=>Math.abs(p.x-x)<36&&Math.abs(p.z-z)<36);
  forest.grove=forest.grove.filter(t=>{
    const {x,z}=t;
    if(!near(x,z))return true;
    const {p,c,s}=cataract;
    const u=c*(x-p.x)-s*(z-p.z),v=s*(x-p.x)+c*(z-p.z);
    // The two approach cuttings have young trees on the water side.
    // Clear the sight line from the lake to the complete portal.
    if(Math.abs(u)<27&&Math.abs(u)>14&&v>2&&v<12){
      t.h=Math.min(t.h,2.86+.647*(v-2));
    }
    const y=land(x,z);
    if(y>=t.y-.006)return true;
    t.y=y;
    return y>1.09&&Math.hypot(land(x+.5,z)-land(x-.5,z),land(x,z+.5)-land(x,z-.5))<1.29;
  });
  forest.rocks=forest.rocks.filter(([,x,y,z])=>!near(x,z)||land(x,z)>y+.61);
}

// Keep the long view through the centre arch and vary the height of trees
// beside the train. Tuck small groups of saplings into the clefts.
export function cliffTrees(grove,land){
  const rnd=random(71068),hues=[0x17423c,0x3b6551,0x4e723c,0x266457,0x9a6426,0x526742];
  for(const {p,at,bend,reach,head} of ravines){
    for(let i=0;i<137;i++){
      const v=-head+rnd()*(reach+head),side=i%2?1:-1;
      const [x,z]=at(bend(v)+side*(5.04+rnd()*15),v);
      if(x*x+z*z>147**2)continue;
      const y=land(x,z);
      if(y<.65||y>p.y+4)continue;
      let h=2.04+Math.pow(rnd(),2)*(v>0?10:7);
      if(p===cataract.p&&v>2&&v<12&&y>17)h=Math.min(h,p.y-1.18-y);
      if(h<1.76)continue;
      if(trackDistance(x,z)<3.38+.254*h)continue;
      const slope=Math.hypot(land(x-.49,z)-land(x+.49,z),land(x,z-.49)-land(x,z+.49));
      if(slope>1.44||grove.some(t=>(x-t.x)**2+(z-t.z)**2<(.175*(h+t.h)+.27)**2))continue;
      grove.push({x,y,z,h,tint:hues[i%6],angle:rnd()*6.283});
    }
  }
  // Isolated stands on the shoulders and behind the upper waterfall.
  for(const [a,b] of [[-21,13],[-15,16],[18,13],[24,16],[8,-17],[12,-16],[19,-12],[-11,-18]]){
    for(let j=0;j<6;j++){
      const [x,z]=cataract.at(a+7*rnd()-3.5,b+rnd()*5-2.5);
      const y=land(x,z),h=2.23+6.1*rnd();
      if(trackDistance(x,z)<5.77||y<.51||y>37.8)continue;
      if(Math.hypot(land(x+.5,z)-land(x-.5,z),land(x,z+.5)-land(x,z-.5))>2.15)continue;
      if(grove.some(t=>(x-t.x)**2+(z-t.z)**2<(.145*(h+t.h)+.31)**2))continue;
      grove.push({x,y,z,h,tint:hues[Math.floor(6*rnd())],angle:rnd()*6.283});
    }
  }
}
