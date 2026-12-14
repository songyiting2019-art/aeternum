import {mat,PI} from './atelier.js';
import {dressed,limestone,tints} from './cutstone.js';

const archPoint=({x,half,spring,rise},t,d=0)=>
  [x-(half+d)*Math.cos(t),spring+(rise+d)*Math.sin(t)];

// An arch stone is cut along two rays. Its side faces continue back into
// the arch so that even the keystone is solid from underneath.
export function archRing(b,shape,back,face){
  const {depth=.41,count=31}=shape;
  const side=Math.sign(face-back);
  const point=(t,d)=>archPoint(shape,t,d);
  for(let i=0;i<count;i++){
    const key=i===(count-1)/2,front=face+side*(key?.064:0);
    const a=PI*i/count+.0018,u=PI*(i+1)/count-.0018;
    const outer=key?depth+.095:depth,inner=key?-.036:-.011;
    const xy=[point(a,inner),point(u,inner),point(u,outer),point(a,outer)];
    const surface=xy.map(p=>[...p,front]),bed=xy.map(p=>[...p,back]);
    const c=key?limestone:tints[i%tints.length];
    b.face(side>0?surface:surface.slice().reverse(),c,dressed());
    b.face(side>0?bed.slice().reverse():bed,c,dressed());
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      const q=[bed[j],bed[k],surface[k],surface[j]];
      b.face(side>0?q:q.reverse(),c,dressed());
    }
  }
}

// Masonry above one elliptical opening, in local coordinates. The intrados
// and both spandrels use identical vertices, including at the spring lines.
export function vault(b,shape){
  const {z,width,cap,count=31,front=.103,back=.103,wall=0xb6997e,m=mat.stone}=shape;
  const edge=width*.5;
  for(let i=0;i<count;i++){
    const p=archPoint(shape,PI*i/count),q=archPoint(shape,PI*(i+1)/count);
    const l=[...p,z-edge],r=[...q,z-edge],L=[...p,z+edge],R=[...q,z+edge];
    const left=cap(p[0]),right=cap(q[0]);
    const crown=[p[0],left,z-edge],next=[q[0],right,z-edge];
    const head=[p[0],left,z+edge],end=[q[0],right,z+edge];
    b.face([l,r,R,L],0x8d7966,m);
    b.face([L,R,end,head],wall,m);
    b.face([r,l,crown,next],wall,m);
    b.face([crown,head,end,next],0xae9175,m);
  }
  archRing(b,shape,z+edge-.018,z+edge+front);
  archRing(b,shape,z-edge+.018,z-edge-back);
}
