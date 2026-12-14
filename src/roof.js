import {mat,PI} from './atelier.js';
import {stone,rect,block,flag,limestone} from './cutstone.js';

// The two slopes, bargeboards and rake trim all have a plumb cut at X=0.
// A half-round ridge covers this joint. Gutter boards finish the eaves.
export function pitched(b,x,y,z,w,g,d,roof,wood,edge,frontage=false){
  const slope=g/(w/2),sec=Math.hypot(1,slope),peak=y+g;
  const reach=w/2+(frontage?.45:.295),over=d/2+(frontage?.81:.575);
  const thick=frontage?.188:.141;
  for(const s of [-1,1]){
    function strip(run,z0,z1,lo,hi,color,material,tiles=false){
      const side=x+s*run;
      const left=Math.min(x,side),right=Math.max(x,side);
      const height=(u,dy)=>peak-slope*Math.abs(u-x)+dy;
      const pts=rect(left,right,z0,z1);
      const top=pts.map(([u,v])=>[u,height(u,hi),v]);
      const bottom=pts.map(([u,v])=>[u,height(u,lo),v]);
      b.face(bottom,color,tiles?mat.wood:material);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        if(pts[i][0]===x&&pts[j][0]===x)continue;
        b.face([bottom[i],top[i],top[j],bottom[j]],color,tiles?mat.wood:material);
      }
      const uv=tiles?pts.map(([u,v])=>[(z1-v)*(mat.art?.59:1)/3,
        (run-Math.abs(u-x))*sec*(mat.art?.59:1)/3]).reverse():null;
      b.face(top.reverse(),color,material,uv);
    }
    strip(reach,z-over,z+over,-thick,thick,roof,mat.roof,true);
    for(const face of [-1,1]){
      const front=z+face*(over+.048);
      strip(reach+.012,front-.093,front+.093,-thick-.032,thick-.009,wood,mat.wood);
      const out=front+face*.105;
      strip(reach+.016,out-.024,out+.024,-thick+.014,-thick+.107,edge,mat.outdoor);
      if(frontage){
        const wall=z+face*d*.5;
        strip(w/2,wall-.13,wall+.13,-.215,.038,wood,mat.wood);
      }
    }
    const eave=peak-slope*reach;
    b.box(x+s*(reach-.026),eave-.108,z,.153,.264,2*over,wood,mat.wood);
    b.box(x+s*(reach+.039),eave+.015,z,.087,.076,2*over,edge,mat.outdoor);
  }
  const len=over+.154,n=Math.ceil(len*2/.871),piece=2*len/n;
  const ridge=peak+thick-.044;
  b.cyl(x,ridge,z,.197,.197,2*len,wood,mat.wood,12,[PI/2,0,0]);
  for(let i=0;i<n;i++){
    const u=z-len+(i+.5)*piece;
    b.cyl(x,ridge,u,.218,.233,piece-.007,roof,mat.roof,12,[PI/2,0,0],true);
  }
  for(const side of [-1,1]){
    b.cyl(x,ridge,z+side*len,.242,.242,.054,wood,mat.wood,16,[PI/2,0,0]);
    b.cyl(x,ridge,z+side*(len+.029),.137,.137,.029,edge,mat.outdoor,12,[PI/2,0,0]);
  }
}

export function chimneyStack(b,x,h,g,z,roof){
  const top=h+g*1.11,base=h+.27*g;
  b.box(x,(base+top)*.5,z,.89,top-base,1.04,0xa05a44,mat.stone,null,.024);
  const course=dy=>u=>roof(u)+dy;
  stone(b,rect(x-.536,x+.536,z-.612,z+.612),course(-.065),course(.104),0x695247,mat.brass);
  stone(b,rect(x-.482,x+.482,z-.562,z+.562),course(.093),course(.222),0x825947,mat.brass);
  block(b,x,top-.184,z,.989,.159,1.15,flag,.02);
  block(b,x,top-.019,z,1.138,.203,1.298,limestone,.024);
  // A recessed charcoal throat with four actual coping stones. The rim
  // height, not the centre of the decorative cap, is the plume origin.
  const rim=top+.328;
  b.box(x,top+.085,z,.873,.018,1.027,0x211a19,mat.plain);
  for(const s of [-1,1]){
    block(b,x+s*.417,rim-.124,z,.166,.248,1.151,flag,.019);
    block(b,x,rim-.124,z+s*.493,.666,.248,.165,flag,.019);
    b.box(x+s*.334,rim-.141,z,.012,.191,.834,0x452f27,mat.plain);
    b.box(x,rim-.141,z+s*.408,.66,.191,.012,0x392826,mat.plain);
  }
  return rim;
}
