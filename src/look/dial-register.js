import {T,V,PI,Batch} from '../atelier.js';
import {tracks,bandRadius} from '../movement.js';

const gold=0xffca71,light=0xffe2a2,shade=0xa05c2b,deep=0x462317;
const z=bandRadius+.83;
const rim=new T.TorusGeometry(1,.137,8,40);
const wire=new T.TorusGeometry(1,.064,6,40);
const ratio=2.76/1.74;

// A chasing tool leaves a broad, slightly domed face between two steep
// bevels. Vary the width along the curve to taper each scroll at its tip.
// Work in the same units on both axes, and bend it round the drum.
function scroll(b,points,metal,color=gold,offset=0){
  const path=new T.CatmullRomCurve3(points.map(([x,y,w])=>new V(x*ratio,y,w)));
  const p=[],index=[],g=new T.BufferGeometry();
  const cut=[[-1,0],[-.86,.48],[-.34,.88],[.56,.72],[1,0]];
  const n=cut.length,steps=points.length*4;
  for(let i=0;i<=steps;i++){
    const {x,y,z:w}=path.getPoint(i/steps),v=path.getTangent(i/steps);
    for(const [s,h] of cut){
      const u=(x-s*w*v.y)/ratio;
      p.push(u,y+s*w*v.x,offset-u*u/(2*z)+w*h*.52);
    }
    if(i===steps)break;
    for(let k=i*n;k<i*n+n-1;k++)index.push(k,k+n,k+1,k+1,k+n,k+n+1);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(index);g.computeVertexNormals();
  b.part(g,metal,color,0,0,0);
}
function cabochon(b,x,y,d,scale,metal,stone){
  const w=scale,h=scale*ratio;
  b.cyl(x,y,d,w*.98,w*1.32,w*.47,deep,metal,32,[PI/2,0,0]);
  b.part(rim,metal,gold,x,y,d+.21*w,w*1.17,h*1.17,w);
  b.part(wire,metal,light,x,y,d+.37*w,w,h,w);
  const cut=(i,r,z)=>[x+r*w*Math.cos(i*PI/6),y+r*h*Math.sin(i*PI/6),d+z*w];
  for(let j=0;j<12;j++){
    const a=cut(j,.96,.331),u=cut(j+.5,.63,.668),next=cut(j+1,.96,.331);
    b.face([a,next,u],j%2?0x27ead6:0x56fff8,stone);
    b.face([u,next,cut(j+1.5,.63,.668)],j%2?0x008994:0x025586,stone);
  }
  b.oval(x,y,d+.565*w,.697*w,.697*h,.423*w,0x07b9cb,stone,null,20);
}
function catchBar(base,i,metal){
  const b=new Batch(),s=i?-1:1;
  b.at(0,.56,z+.13);
  for(const side of [-1,1]){
    const wing=points=>points.map(([x,y,w])=>[side*x,s*y,w]);
    scroll(b,wing([[0,-.31,.64],[1,.12,.49],[2.19,.3,.28],[3.96,.18,.035]]),metal,gold);
    scroll(b,wing([[.15,.49,.24],[1.37,.88,.31],[2.67,.82,.03]]),metal,light);
    scroll(b,wing([[.24,-.11,.19],[1.29,-.55,.29],[2.72,-.57,.025]]),metal,gold);
  }
  b.part(new T.OctahedronGeometry(1),metal,light,0,-s*.13,.23,.82,1.62,.49);
  b.part(new T.OctahedronGeometry(1),metal,deep,0,-s*.13,.49,.59,1.1,.37);
  b.oval(0,-s*.13,.73,.33,.57,.24,0xffec9c,metal,null,10);
  const bar=b.build(base,false);bar.name=i?'weather catch':'clock catch';
  return bar;
}
export function register(base,b,metal){
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.148,metalness:.264,emissive:0x004b55});
  const y=(tracks[0].y+tracks[1].y)/2;
  // Twin open-sided bows are fixed to the case. Only the two outer pawls
  // move vertically, lifted by the teeth in movement.display.
  b.at(0,y+.61,z);
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      const curve=points=>points.map(([x,y,w])=>[s*x,k*y,w]);
      scroll(b,curve([[.39,.23,.42],[2.94,.91,.39],[5.12,2.81,.26],[5.8,5.96,.31],
        [5.25,8.48,.27],[3.42,10.64,.26],[1.43,11.48,.06]]),metal,light);
      scroll(b,curve([[.73,.11,.32],[3.76,.29,.21],[6.36,1.69,.47],[6.82,3.32,.27],
        [6.43,3.58,.19],[6.32,3.04,.08]]),metal,gold,-.05);
      b.oval(6.32*s,3.04*k,-.278,.145,.234,.137,light,metal,null,8);
      scroll(b,curve([[1,.26,.27],[2.76,1.4,.18],[4,1.87,.034]]),metal,gold,.03);
      scroll(b,curve([[5.93,6.02,.04],[6.41,7.64,.41],[5.81,9.23,.05]]),metal,gold);
    }
    scroll(b,[[s,0,.65],[3.12*s,0,.44],[7.51*s,0,.044]],metal,gold,.036);
    b.oval(5.83*s,0,-.12,.21,.336,.173,light,metal,null,10);
    for(const k of [-1,1]){
      b.oval(5.84*s,6.03*k,-.18,.54,.89,.32,shade,metal,null,12);
      b.oval(5.84*s,6.03*k,-.01,.347,.592,.212,light,metal,null,12);
    }
  }
  cabochon(b,0,.16,.097,.873,metal,stone);
  b.at();
  return [catchBar(base,0,metal),catchBar(base,1,metal)];
}
