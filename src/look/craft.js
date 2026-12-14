import {T,V,PI,mat} from '../atelier.js';

const sunGold=0xd69e50,ivory=0xffebc1,bronze=0x4b3126;
const brassLoop=new T.TorusGeometry(1,.042,6,40);
function wire(b,coords,width,color=sunGold){
  const path=new T.CatmullRomCurve3(coords.map(point=>new V(...point)));
  b.part(new T.TubeGeometry(path,18,width,6,false),mat.brass,color,0,0,0);
}
export function garden(b,x,y,z,w){
  mat.art.plants.box(b,x,y,z,w);
  b.box(x,y+.068,z+.212,w+.06,.022,.023,sunGold,mat.brass);
}
export function shopTrim(b,cafe){
  const face=cafe?0x833346:0x215053;
  for(const side of [-1,1]){
    const x=side*3.10;
    mat.art.lightAt(b,x,1.72,.32,4.87,null,'window',17.2);
    for(const dx of [-1.32,1.32])b.box(x+dx,1.872,.054,.093,2.05,.178,face,mat.wood);
    for(const dx of [-.72,.72])b.box(x+dx,1.847,.012,.038,2.02,.086,face,mat.wood);
    for(const y of [.165,.621])b.box(x,y,.026,2.78,.037,.072,sunGold,mat.brass);
    for(const dx of [-.915,0,.915]){
      b.box(x+dx,.396,.029,.826,.37,.099,face,mat.wood);
      b.box(x+dx,.396,.086,.106,.106,.04,sunGold,mat.brass,[0,0,.785]);
    }
    for(const xp of [1.23,4.64]){
      b.box(side*xp,1.54,.246,.133,2.44,.06,face,mat.wood);
      for(const y of [.388,2.73])b.box(side*xp,y,.017,.326,.051,.536,sunGold,mat.brass);
    }
  }
  for(const x of [-4.66,4.66]){
    b.box(x,3.03,.88,.074,.078,1.83,sunGold,mat.brass,[.31,0,0]);
    wire(b,[[x,2.321,.21],[x,2.698,.7],[x,2.85,1.63]],.039,bronze);
  }
  b.box(0,2.70,1.87,10.66,.029,.048,sunGold,mat.brass);
  if(cafe)coffeeSign(b);
}
// Lake café. The cup and its steam are metal inlay on both sides of the disc.
function coffeeSign(b){
  const x=-4.59,y=4.67,z=1.81;
  b.box(x,5.14,.16,.18,1.53,.28,bronze,mat.wood);
  b.box(x,5.68,1.38,.095,.105,2.72,bronze,mat.wood);
  b.oval(x,5.68,2.74,.098,.098,.13,sunGold,mat.brass);
  wire(b,[[x,4.74,.24],[x,5.29,.46],[x,5.57,.94],[x,5.66,1.56]],.047);
  for(const dir of [-1,1]){
    b.cyl(x,5.4,z+.33*dir,.029,.029,.57,sunGold,mat.brass,9);
    b.oval(x,5.51,z+.33*dir,.058,.067,.058,sunGold,mat.brass);
  }
  b.cyl(x,y,z,.68,.68,.156,sunGold,mat.brass,48,[0,0,PI/2]);
  b.cyl(x,y,z,.625,.625,.163,0x25645c,mat.plain,48,[0,0,PI/2]);
  for(const dir of [-1,1]){
    const side=x+dir*.092;
    b.part(brassLoop,mat.brass,sunGold,side,y,z,.558,.558,.558,[0,PI/2,0]);
    b.cyl(side,y-.044,z,.28,.13,.249,ivory,mat.lit,24);
    b.oval(side,y-.208,z,.113,.031,.339,sunGold,mat.brass);
    b.part(brassLoop,mat.brass,ivory,side,y-.029,z+dir*.265,.098,.079,.1,[0,PI/2,0]);
    for(const d of [-1,0,1]){
      const f=z+d*.109;
      wire(b,[[side,y+.154,f],[side,y+.225,f-.025],[side,y+.31,f+.027],[side,y+.391,f]],.017,ivory);
    }
  }
}
export function shutters(b,x,y,z,side,color){
  for(const sy of [-.86,.85]){
    b.box(x+side*.099,y+sy,z,.24,.092,1.59,sy<0?ivory:color,mat.wood);
  }
  b.box(x+side*.089,y+.24,z,.066,.055,1.285,color,mat.wood);
  for(const dir of [-1,1]){
    const dz=z+dir*.973;
    b.box(x,y,dz,.133,1.668,.375,color,mat.wood);
    for(let n=0;n<8;n++)b.box(x+.08*side,y-.637+n*.176,dz,.047,.117,.303,color,mat.wood,[0,0,.23*side]);
    for(const n of [-.664,.66])b.box(x+.087*side,y+n,dz,.033,.036,.329,sunGold,mat.brass);
  }
}
