import {mat,V,TAU} from './atelier.js';
import {floorRise} from './addresses.js';
import {stone} from './cutstone.js';

const oak=0x653521,gilt=0xd1a154;
const cut=1.256;
export function flooring(b,h,k){
  const {w,d,levels,stair}=h,y=k*3.42+1.12;
  function slab(x0,x1,z0,z1){
    if(x1-x0<.016||z1-z0<.016)return;
    b.box((x0+x1)/2,y,(z0+z1)/2,x1-x0,.204,z1-z0,oak,mat.wood,null,.014);
  }
  const l=-w*.5-.11,r=-l,far=-d-.121;
  if(k===levels)slab(l,r,far,.121);
  else{
    const {x,z}=stair;
    slab(l,x-cut,far,.121);slab(x+cut,r,far,.121);
    // Tuck the cross pieces under the 14 mm bevel. Adjacent instance
    // transforms round independently, so an exact butt joint can open at
    // a floorboard seam. Only the ends outside the stairwell overlap.
    const lap=.002;
    slab(x-cut-lap,x+cut+lap,far,z-cut);
    slab(x-cut-lap,x+cut+lap,z+cut,.121);
  }
  // The light bead continues around the eaves, but never across a stairwell.
  b.nearby(()=>{for(const s of [-1,1]){
    b.box(0,y+.076,s>0?.109:-d-.109,w+.302,.049,.14,0xa96f45,mat.wood);
    b.box(s*(w*.5+.105),y+.076,-d*.5,.11,.049,d+.241,0xa96f45,mat.wood);
  }},1);
}
export function spiral(b,h,k,accent){
  const {x,z,sign}=h.stair;
  const height=floorRise(k+1)-floorRise(k);
  const n=Math.ceil(height/.169),rise=height/n;
  const at=(t,r,y)=>new V(x-sign*Math.cos(TAU*t)*r,y,z-Math.sin(TAU*t)*r);
  b.cyl(x,height*.5,z,.111,.16,height,oak,mat.wood,12);
  for(let i=0;i<n;i++){
    const start=i/n,end=(i+1)/n,y=(i+1)*rise;
    const plan=[[start,.11],[end,.11],[end,1.158],[start,1.158]].map(([t,r])=>{
      const p=at(t,r,y);return [p.x,p.z];
    });
    stone(b,plan,y-.097,y,i%2?0x96532d:0xab6737,mat.wood,.009);
    const a=at(start,.943,y-.054),c=at(start,.162,y-.054);
    b.beam(a,c,.018,gilt,mat.brass,8);
    b.cyl(x,y-.03,z,.158,.158,.058,gilt,mat.brass,10);
    if(i<2||i>=n-2)continue;
    const p=at(start,1.111,y),q=at(end,1.111,y+rise);
    b.cyl(p.x,y+.408,p.z,.026,.033,.862,accent,mat.wood,8);
    p.y+=.808;q.y+=.808;
    b.beam(p,q,.057,oak,mat.wood,9);
    b.oval(p.x,p.y,p.z,.059,.059,.059,gilt,mat.brass);
  }
  for(const s of [-1,1]){
    b.box(x+cut*s,height-.116,z,.083,.226,cut*2+.082,accent,mat.wood);
    b.box(x,height-.116,z+cut*s,cut*2,.226,.083,accent,mat.wood);
  }
  // A flat threshold bridges the round last tread to the square opening.
  b.box(x-sign*.889,height-.049,z,.796,.098,.364,oak,mat.wood,null,.007);
  // Continuous upper guard, with the only opening opposite the centre post.
  function rail(dx,dz,bx,bz){
    const n=Math.ceil(Math.hypot(bx-dx,bz-dz)/.283),y=height+.951;
    b.beam(new V(x+dx,y,z+dz),new V(x+bx,y,z+bz),.054,accent,mat.wood,9);
    for(let i=0;i<=n;i++){
      const px=x+dx+(bx-dx)*i/n,pz=z+dz+(bz-dz)*i/n,end=!i||i===n;
      b.cyl(px,y-.477,pz,end?.042:.022,end?.055:.027,.966,oak,mat.wood,8);
      if(end)b.oval(px,y+.055,pz,.068,.071,.068,gilt,mat.brass);
    }
  }
  for(const s of [-1,1]){
    rail(-cut,s*cut,cut,s*cut);
    rail(-sign*cut,s*.53,-sign*cut,s*cut);
  }
  rail(sign*cut,-cut,sign*cut,cut);

}
