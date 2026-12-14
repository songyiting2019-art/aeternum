import {T,V,PI,mat} from '../atelier.js';

const lathes=new Map();
export function turned(b,x,y,z,profile,tint,material,n=24){
  const key=n+'/'+profile.join(',');
  if(!lathes.has(key)){
    const points=profile.map(([h,r])=>new T.Vector2(r,h));
    const g=new T.LatheGeometry(points,n);
    // LatheGeometry assigns equal length to every strip. Map by actual
    // distance along the moulding instead, even round the underside.
    const uv=g.attributes.uv,arc=[0],len=points.length;
    for(let i=1;i<len;i++)arc.push(arc[i-1]+points[i-1].distanceTo(points[i]));
    for(let k=0;k<uv.count;k++)uv.setY(k,arc[k%len]/arc[len-1]);
    lathes.set(key,g);
  }
  const r=Math.max(...profile.map(p=>p[1]));
  b.part(lathes.get(key),material,tint,x,y,z,1,1,1,null,[2*PI*r/2.6,Math.max(.115,r*.49)]);
}
const gold=0xdaa453,iron=0x293238;
export function brace(b,x,y,z,w,wood){
  b.box(x,y-.061,z+.097,w+.052,.106,.311,wood,mat.wood);
  b.box(x,y-.214,z+.049,w,.291,.153,wood,mat.wood);
  b.box(x,y-.202,z+.139,w,.293,.146,wood,mat.wood,[-.612,0,0]);
  b.cyl(x,y-.15,z+.237,.073,.073,w+.016,wood,mat.wood,12,[0,0,PI/2]);
  b.cyl(x,y-.226,z+.213,.021,.024,.025,gold,mat.brass,9,[PI/2,0,0]);
}
export function strap(b,x,y,z,w){
  b.box(x,y,z,w,.043,.024,iron,mat.brass);
  for(const s of [-1,1]){
    const a=x+w*.43*s;
    b.box(a,y,z+.006,.087,.087,.025,iron,mat.brass,[0,0,PI/4]);
    b.cyl(a,y,z+.024,.021,.023,.018,gold,mat.brass,8,[PI/2,0,0]);
  }
}
export function peg(b,x,y,z,r,c=gold){
  b.cyl(x,y,z,r,r*.927,r*.71,c,mat.brass,9,[PI/2,0,0]);
}
