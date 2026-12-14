import {T,V,mat,random,PI} from '../atelier.js';
import {boundVolume} from './bindings.js';
import {folio} from './folio.js';
import {turned} from './carving.js';

const gold=0xd79d4f,walnut=0x733822,dark=0x351b16;
const binding=[0x943c2b,0x57603b,0x20485a,0x8f602f,0x773e42,0x62342b,0x205550,0x253447];

// A rounded spine almost hides the page block. Occasionally a loose book
// is laid across two volumes. All fore-edges rest on an actual shelf.
export function books(b,x,y,row){
  const rng=random(Math.abs(Math.round(1712+x*1365+row*923)));
  const face=(l,r,d,u,z,c,m=mat.plain)=>b.face([[l,d,z],[r,d,z],[r,u,z],[l,u,z]],c,m);
  const base=y+.0421;
  let left=x-1.251;
  const stacked=rng()>.67;
  if(stacked){
    let h=base;
    for(let i=0;i<3;i++){
      const u=left+.284+(rng()-.5)*.042,H=.079+rng()*.054,W=.518-i*.041;
      const color=binding[Math.floor(rng()*binding.length)];
      b.box(u,h+H*.5,-22.077,W-.024,H,.367,0xbb905b);
      b.box(u,h+H*.5,-21.883,W,H,.031,color,mat.wood);
      for(const d of [-1,1])face(u+W*d*.313-.008,u+W*d*.313+.008,h,h+H,-21.865,gold);
      h+=H;
    }
    left+=.577;
  }
  const chosen=Math.floor(rng()*8);
  while(left<x+1.155){
    const w=Math.min(x+1.231-left,.113+rng()*.133),h=.291+rng()*.181;
    const color=binding[(chosen+Math.floor(rng()*4))%8];
    const end=left+w,z=-21.94+rng()*.064;
    boundVolume(b,left,base,z+.002,w,h,.307,color,rng);
    left=end+.012;
  }
  b.box(x,y+.017,-21.823,2.515,.037,.03,0x9c582d,mat.wood);
}

function quill(b){
  const x=-10.849,y=7.451,z=-20.623;
  mat.art.footshade(b,x,y,z,.407);
  turned(b,x,y,z,[[0,.119],[.012,.133],[.126,.132],[.179,.068],[.224,.068],[.226,.048],[.151,.04]],0x174349,mat.porcelain,12);
  b.cyl(x,y+.201,z,.077,.079,.038,gold,mat.brass,16);
  const at=(f,d=0)=>new V(x-.315*f-.061*f*f+d,y+.164+f*.748+.103*d,z-.086*f-.073*f*f+.1*d);
  b.beam(at(0),at(.992),.011,gold,mat.brass,9);
  for(let j=0;j<24;j++){
    const f=j/33+.218;
    for(const s of [-1,1]){
      if(s>0&&j===9)continue;
      const w=.089*s*Math.sin((j+1)*PI/25);
      const pts=[at(f),at(f+.027),at(f+.13,w),at(f+.097,w*.95)].map(v=>v.toArray());
      b.face(s<0?pts:pts.reverse(),s<0?0xffe2a2:0xfff1cb,mat.plain);
    }
  }
}

export function writingDesk(b){
  for(const s of [-1,1]){
    const x=-10+s*1.91;
    for(const z of [-20.94,-19.77]){
      mat.art.footshade(b,x,6.501,z,.57);
      turned(b,x,6.49,z,[[0,.089],[.028,.113],[.087,.119],[.094,.086],[.162,.067],
        [.466,.091],[.5,.125],[.557,.117],[.61,.074],[.671,.109],[.772,.133]],walnut,mat.wood,16);
      for(const y of [6.535,7.023])b.cyl(x,y,z,.125,.121,.028,gold,mat.brass,16);
    }
    for(const d of [.53,1.58]){
      const u=-10+d*s;
      // The drawer fronts sit outside the path of the rising brass foot.
      b.box(u,7.184,-19.607,.998,.242,.059,dark,mat.wood);
      b.box(u,7.186,-19.571,.94,.18,.051,walnut,mat.wood);
      b.oval(u,7.18,-19.529,.078,.046,.041,gold,mat.brass,null,12);
    }
  }
  folio(b);quill(b);
}
