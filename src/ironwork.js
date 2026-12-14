import {mat,V} from './atelier.js';
import {block,dressed,limestone,ashlar} from './cutstone.js';

const iron=0x243a3c,patina=0x395754,brass=0xd3a152,bronze=0x966738,walnut=0x673928;

// Vertical stanchions sit in cast shoes on the stone, including on an
// incline. One post owns a junction however many rails turn into it.
export function balustrade(b,{height=.88,panel=1.48,wood=false,seat=null}={}){
  const posts=new Set();
  function stanchion({x,y,z}){
    const key=[x,y,z].map(v=>Math.round(v*1000)).join(',');
    if(posts.has(key))return;
    posts.add(key);
    const top=y+height,base=seat?seat(x,z):y;
    // Seat the full shoe inside the raking stone even on its downhill side.
    b.cyl(x,base-.012,z,.091,.103,.14,iron,mat.brass,10);
    b.cyl(x,base+.102,z,.045,.079,.132,patina,mat.brass,10);
    b.cyl(x,(top+base)*.5,z,.039,.049,top-base-.084,iron,mat.brass,10,null,true);
    for(const h of [base+.15,top-.129])b.cyl(x,h,z,.055,.056,.027,brass,mat.brass,10);
    b.cyl(x,top-.032,z,.063,.053,.14,iron,mat.brass,10);
    b.cyl(x,top+.037,z,.046,.069,.04,bronze,mat.brass,10);
    b.oval(x,top+.079,z,.05,.062,.05,brass,mat.brass,null,8);
  }
  function span(a,c){
    const len=Math.hypot(c.x-a.x,c.z-a.z);
    if(len<.008)return;
    const strut=(p,q,r,tint,m=mat.plain,n=6)=>b.beam(p,q,r,tint,m,n,true);
    const point=(u,h)=>new V(a.x+(c.x-a.x)*u,a.y+(c.y-a.y)*u+h,a.z+(c.z-a.z)*u);
    const bar=(h,r,tint,m,n)=>strut(point(0,h),point(1,h),r,tint,m,n);
    const high=height-.16,low=.115;
    bar(low,.021,iron);bar(high,.019,patina);
    bar(height,.044,wood?walnut:bronze,wood?mat.wood:mat.brass,12);
    const count=Math.max(1,Math.ceil(len/.197));
    for(let i=1;i<count;i++){
      const u=i/count;
      strut(point(u,low),point(u,high),.0145,iron);
    }
    if(len<.54)return;
    // One forged lozenge and small brass stud per bay. It follows the
    // incline above the uprights so it never cuts across a step.
    const left=point(.5-.103/len,height-.08),right=point(.5+.103/len,height-.08);
    const up=point(.5,height-.008),down=point(.5,high);
    for(const p of [left,right])for(const q of [up,down])strut(p,q,.012,patina,mat.brass);
    strut(up,down,.009,bronze,mat.brass);
    const center=point(.5,height-.08);
    b.oval(center.x,center.y,center.z,.033,.038,.033,brass,mat.brass);
    if(mat.art&&!wood&&len>.963&&Math.abs(c.y-a.y)<.01){
      b.nearby(()=>mat.art.scrollwork(b,center,Math.atan2(a.z-c.z,c.x-a.x)));
    }
  }
  return (points,firstSocket=false,lastSocket=false)=>{
    for(let k=1;k<points.length;k++){
      const a=points[k-1],c=points[k];
      const n=Math.max(1,Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/panel));
      let end=a;
      if(k!==1||!firstSocket)stanchion(a);
      for(let j=1;j<=n;j++){
        const p=end;
        end=a.clone().lerp(c,j/n);
        if(k!==points.length-1||j!==n||!lastSocket)stanchion(end);
        span(p,end);
      }
    }
  };
}

export function pier(b,x,y,z,width=.64,h=1.09,plinth=.186){
  if(plinth>.245){
    // A higher foot receives the exposed ends of the coping. Its fillet
    // clears both cheek stones where the stair is oblique to the bank.
    block(b,x,y+.054,z,width+.137,.168,width+.137,ashlar,.021);
    block(b,x,y+(plinth+.096)/2,z,width+.106,plinth-.096,width+.106,0xc9b091,.019);
  }else block(b,x,y+.086,z,width+.064,.2,width+.064,ashlar,.022);
  block(b,x,y+(h-.056)/2,z,width-.024,h-.202,width-.024,0xb69b7d,.01,mat.stone);
  block(b,x,y+h-.188,z,width+.024,.091,width+.024,0x977d67,.012);
  block(b,x,y+h-.079,z,width+.131,.158,width+.131,limestone,.029,dressed());
}
