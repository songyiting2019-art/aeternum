import {T,V,PI,mat} from '../atelier.js';

const cherry=0x8f2427,pin=0xd4a854,rail=0x354139,oak=0x65382b;
const glass=[new T.Color(2.13,1.17,.45),new T.Color(1.83,.872,.298),new T.Color(2.34,1.26,.499)];
// A window recess with a scalloped valance, split clerestory and curtains.
// Keep all the metal work inside the existing coach roof overhang.
export function compartment(b,x,j,side){
  const z=side*1.532;
  const wood=(u,h,w,t,c)=>b.box(x+u,h,z+side*.015,w,t,.045,c,mat.wood);
  b.box(x,2.912,side*1.501,1.143,1.298,.074,glass[j%3],mat.lit);
  wood(0,3.283,1.195,.073,oak);
  wood(0,3.448,.044,.337,oak);
  for(const s of [-1,1]){
    wood(s*.577,2.916,.069,1.431,oak);
    const top=3.241;
    const face=[[.55,top],[.35+.034*((j+1)%3),top],[.501,2.659],[.448,2.251],[.55,2.251]];
    // Split at the tie-back so the lower flare has its own silhouette.
    const sew=points=>{
      const cloth=points.map(([u,y])=>[x+s*u,y,z+side*.012]);
      b.face(side===s?cloth:cloth.reverse(),0xcb7348,mat.lit);
    };
    sew([face[0],face[1],face[2],[.55,2.659]]);
    sew([[.55,2.659],face[2],face[3],face[4]]);
    b.box(x+s*.604,2.929,z+side*.019,.034,1.376,.034,pin,mat.brass);
  }
  b.cyl(x,1.819,side*1.527,.144,.164,.045,pin,mat.brass,14,[side*PI/2,0,0]);
  b.cyl(x,1.819,side*1.555,.096,.102,.032,rail,mat.brass,14,[side*PI/2,0,0]);
  b.box(x,1.819,side*1.574,.101,.101,.022,pin,mat.brass,[0,0,PI/4]);
  for(const s of [-1,1])b.box(x+.344*s,1.819,side*1.538,.372,.027,.021,pin,mat.brass);
}
export function livery(b,x,w,engine){
  for(const s of [-1,1]){
    b.box(x,3.851,s*1.564,w+.151,.077,.073,pin,mat.brass);
    b.box(x,1.427,s*1.45,w,.093,.11,cherry,mat.wood);
    for(const a of [-1,1]){
      b.box(x+a*(w/2-.092),2.629,s*1.457,.148,2.38,.092,oak,mat.wood);
      b.box(x+a*(w/2-.092),2.629,s*1.514,.04,2.38,.036,pin,mat.brass);
      b.cyl(x+a*(w/2-.279),1.841,s*1.472,.052,.065,.096,pin,mat.brass,8,[PI/2,0,0]);
    }
    if(!engine){
      b.box(0,1.137,1.394*s,5.806,.06,.076,pin,mat.brass);
      for(const a of [-1,1])b.box(a*2.967,1.133,1.397*s,.144,.144,.078,pin,mat.brass,[0,0,PI/4]);
    }else{
      b.beam(new V(-1.185,2.627,s*1.207),new V(3.061,2.627,s*1.207),.058,pin,mat.brass,9);
      for(const u of [-.74,.927,2.681])b.box(u,2.623,s*1.115,.09,.135,.257,rail,mat.brass);
      b.cyl(3.31,1.642,.867*s,.213,.181,.21,rail,mat.brass,12,[0,0,-PI/2]);
      b.oval(3.425,1.642,.867*s,.071,.152,.152,glass[1],mat.lit);
    }
  }
  for(const p of [-1,0,1]){
    const u=x+w*.317*p;
    b.cyl(u,4.412,0,.168,.182,.205,rail,mat.brass,12);
    b.cyl(u,4.536,0,.108,.232,.087,pin,mat.brass,12);
  }
}
