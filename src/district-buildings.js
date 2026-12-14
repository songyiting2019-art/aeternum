import {shopfront} from './shopfronts.js';
import {homes} from './addresses.js';
import {porch,shopApron,alleyPaving,gardenWalk} from './masonry.js';
import {houses,orchard,footing} from './settlement.js';
import {T,TAU,mat,random} from './atelier.js';
import {house,oak} from './architecture.js';
import {planter} from './pavement.js';
import {hasFire} from './chimneys.js';

export function* facades(b,groundAt,sign){
  alleyPaving(b);
  const flues=[];
  for(const [i,h] of houses.entries()){
    const {x,y,z,w,d,yaw,sin,cos,levels,seed,shop}=h;
    // Deep stone footings on the downhill side, shallow on the uphill side.
    const base=footing(h,groundAt);
    b.box(x,(base+y-.02)/2,z,w+.24,y-.02-base,d+.27,0x94705b,mat.stone,[0,yaw,0],mat.art?.048:0);
    if(shop)shopApron(b,h);
    else if(h.porch)porch(b,h);
    else gardenWalk(b,h);
    const sideEntry=h.porch?.steps>=6?h.porch.sign:0;
    const plaster=mat.art&&b.buffer(mat.plaster);
    const start=plaster&&plaster.p.length/3;
    const flue=house(b,x+sin*d/2,y,z+cos*d/2,yaw,w,d,levels,seed,shop,sideEntry,homes[i]);
    if(plaster)mat.art.project(plaster,i,start);
    shopfront(b,homes[i],sign);
    if(flue&&hasFire(homes[i]))flues.push(flue);
    if(i%4===3)yield;
  }
  return flues;
}
export function limeTrees(b,groundAt){
  const clusters=[],rnd=random(649);
  const ball=new T.IcosahedronGeometry(1,1);
  // Trees planted in the square have stone surrounds. At the edges of the
  // town the fruit trees root directly in the slope, in loose family groups.
  for(const [x,z,paved] of orchard){
    const y=paved?3:groundAt(x,z)-.16;
    if(y<.65)continue;
    const h=3.1+rnd()*3.92,autumn=rnd()<.4;
    if(paved)planter(b,x,z,y);
    if(mat.art){
      // Keep the lot sequence independent of the new branching algorithm.
      for(let j=0;j<39;j++)rnd();
      mat.art.trunk(b,{x,y,z,h,paved,autumn},clusters,groundAt);
      continue;
    }
    const bottom=paved?y:y-1.07;
    b.cyl(x,(bottom+y+h*.95)/2,z,.112,.325,y+h*.95-bottom,oak,mat.wood,10);
    for(let j=0;j<13;j++){
      const u=rnd()*TAU,f=rnd()*2.14;
      const shade=(autumn?[0xe39028,0xb74622,0xf4b331]:[0x5a8042,0x7a9b43,0x49693a,0x92a741])[j%(autumn?3:4)];
      const a=x+Math.cos(u)*f,level=y+h+1.2+rnd()*2.6-f,v=z+Math.sin(u)*f;
      b.part(ball,mat.outdoor,shade,a,level,v,1.51,1.61,1.51,[f,u,u]);
    }
  }
  return clusters;
}
