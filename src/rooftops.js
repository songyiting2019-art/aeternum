import {T,V,PI,TAU,mat} from './atelier.js';
import {pitched,chimneyStack} from './roof.js';
import {limestone} from './cutstone.js';

const gold=0xd2a050,bronze=0x835031,slate=0x254754,verdigris=0x28716d;
const hips=['host','wash','tea','herbal','jam','hat','glass','wood','map','oar','signal'];
const steps=['press','clay','books','archive','loom','post'];
const dormers=['bread','light','cider','sail','art','lodge','tailor','fire'];
export function skyline(h){
  const {w,d,rooms:[job],seed}=h;
  const dome=job==='stars',hip=hips.includes(job)||dome,stepped=steps.includes(job);
  const chalet=['lodge','fire','grain','sail','net'].includes(job);
  const g=hip?w*(dome?.155:.276+.051*(seed%3)):
    chalet?w*.305:w*(.38+.055*(seed%4));
  return {job,g,hip,dome,stepped,dormer:dormers.includes(job)};
}

// A gable raised in brick steps. The tile ends are bedded into the
// parapet, with stone caps continuing across both sides of each riser.
function parapets(b,w,d,h,g,paint,wood){
  for(const s of [-1,1]){
    const z=s>0?.139:-d-.139,reach=w/2+.278;
    const face=z+.274*s;
    for(let j=-4;j<=4;j++){
      const x=j*reach*2/9,r=2*reach/9;
      const rise=g+.631-(Math.max(0,Math.abs(j)-.56)*2*g/9);
      b.box(x,h+rise/2-.017,z,r+.004,rise+.034,.488,paint,mat.inner);
      b.box(x,h+rise-.148,z,r+.03,.109,.541,wood,mat.wood);
      b.box(x,h+rise+.022,z,r+.131,.17,.634,limestone,mat.stone,null,.022);
      if(j%2===0){
        b.box(x,h+rise-.378,face,.169,.168,.08,gold,mat.brass,[0,0,PI/4]);
        b.box(x,h+rise*.422,face,.109,rise*.768,.092,wood,mat.wood);
      }
    }
    for(let j=-1;j<=1;j++){
      const x=j*1.12,y=h+.228+g*(j?.29:.41);
      for(const [r,offset,c,m] of [[.463,.036,wood,mat.wood],[.336,.109,0xfbbc6b,mat.pane??mat.lit]]){
        b.cyl(x,y,face+s*offset,r,r,.136,c,m,18,[PI/2,0,0]);
        b.box(x,(y+h+.235)/2,face+s*offset,r*2,y-h-.201,.136,c,m);
      }
      b.box(x,(h+y+.444)/2,face+.207*s,.066,y-h+.078,.092,wood,mat.wood);
      b.box(x,y-.158,face+.205*s,.746,.067,.09,wood,mat.wood);
      b.box(x,h+.188,face+.175*s,1.011,.146,.457,limestone,mat.stone);
    }
    b.box(0,h+.018,z,w+.546,.167,.629,wood,mat.wood);
    b.oval(0,h+g+.918,z,.203,.273,.203,gold,mat.brass);
  }
}
function dormer(b,x,y,z,s,height,roof,timber){
  const save=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeRotationY(s*PI/2).setPosition(x,y,z));
  const wall=0xffdea9;
  b.box(0,height*.491,-.743,1.582,height+.073,1.608,wall,mat.inner);
  b.face([[-.79,height,0],[.79,height,0],[0,height+.91,0]],wall,mat.inner);
  b.box(0,height*.566,.095,1.049,.917,.143,timber,mat.wood);
  b.box(0,height*.566,.173,.871,.741,.051,0xffbe6e,mat.pane??mat.lit);
  b.box(0,height*.566,.225,.069,.839,.071,timber,mat.wood);
  b.box(0,height*.566+.066,.225,1.017,.067,.076,timber,mat.wood);
  b.box(0,height*.566-.511,.124,1.361,.145,.451,limestone,mat.stone);
  pitched(b,0,height,-.917,1.612,.922,1.707,roof,timber,limestone);
  b.basis.copy(save);
}

// Folded, standing-seam copper. All four panels are attached to the same
// ridge. Divide each by its actual length so the seams align at the hips.
function hipPlan(w,d,flat){
  const a=w*.5+.486,v=d*.5+.484;
  const ridge=flat?.019:Math.max(.679,v-.746*a);
  return {a,v,ridge};
}
function foldedRoof(b,h,g,w,d,c,wood,flat){
  const {a,v,ridge}=hipPlan(w,d,flat),z=-d/2,y=h+.121;
  const edge=[[-a,v], [a,v],[a,-v],[-a,-v]].map(([x,dz])=>new V(x,y,z+dz));
  const point=p=>new V(0,h+g,z+(p.z>z?ridge:-ridge));
  for(let k=0;k<4;k++){
    const l=edge[k],r=edge[(k+1)%4],p=point(l),q=point(r);
    const triangle=k%2===0;
    const face=triangle?[l,r,p]:[l,r,q,p];
    b.face(face.map(v=>v.toArray()),c,mat.roof);
    b.face(face.reverse().map(v=>v.toArray()),wood,mat.wood);
    b.beam(l,p,.101,c,mat.brass,9);
    b.beam(l,r,.153,wood,mat.wood,8);
    const low=new V(0,-.126,0);
    b.beam(l.clone().add(low),r.clone().add(low),.056,limestone,mat.wood,8);
    const n=Math.ceil(l.distanceTo(r)/.731);
    for(let j=1;j<n;j++){
      const start=l.clone().lerp(r,j/n),end=p.clone().lerp(q,j/n);
      b.beam(start,end,.035,c,mat.brass,6);
    }
  }
  b.beam(point(edge[0]),point(edge[2]),.14,c,mat.brass);
  b.box(0,h-.016,z,w+.633,.205,d+.629,wood,mat.wood);
}
function lantern(b,y,z,r,roof,wood){
  b.cyl(0,y-.593,z,r,r,1.361,wood,mat.wood,8);
  b.cyl(0,y+.619,z,r*.894,r*.894,1.185,0xffb756,mat.pane??mat.lit,8);
  for(let k=0;k<8;k++){
    const a=k*PI/4;
    b.cyl(r*.884*Math.sin(a),y+.624,z+r*.884*Math.cos(a),.065,.083,1.269,wood,mat.wood,6);
  }
  for(const v of [.065,.824,1.24])b.cyl(0,y+v,z,r,r,.105,bronze,mat.brass,8);
  b.cyl(0,y+1.751,z,r*.36,r*1.28,1.026,roof,mat.roof,8);
  b.cyl(0,y+2.636,z,.071,r*.385,.821,roof,mat.brass,8);
  b.oval(0,y+3.068,z,.167,.214,.167,gold,mat.brass);
}
function dome(b,h,z){
  const R=3.025;
  b.cyl(0,h+.793,z,R,R,1.776,slate,mat.brass,32);
  for(const y of [.215,.413,1.646])b.cyl(0,h+y,z,R+.114,R+.143,.102,gold,mat.brass,32);
  for(let k=0;k<16;k++){
    const a=k*PI/8;
    b.box(Math.sin(a)*R,h+1.015,z+Math.cos(a)*R,.862,.826,.107,0xf8c47b,mat.pane??mat.lit,[0,a,0]);
    b.box(Math.sin(a)*R,h+1.015,z+Math.cos(a)*R,.065,.908,.156,slate,mat.brass,[0,a,0]);
  }
  const at=(a,v)=>new V(R*Math.cos(v)*Math.sin(a),h+1.693+R*Math.sin(v),z+R*Math.cos(v)*Math.cos(a));
  b.part(new T.SphereGeometry(R,40,18,0,TAU,0,PI/2),mat.brass,verdigris,0,h+1.69,z);
  for(let j=0;j<12;j++)for(let k=0;k<9;k++){
    const a=j*PI/6;
    b.beam(at(a,PI*k/18),at(a,PI*(k+1)/18),.048,gold,mat.brass,7);
  }
  const start=new V(0,h+2.131,z),dir=new V(.447,.511,.733).normalize();
  for(const [a,d,w,c] of [[1.066,3.23,.802,slate],[2.89,5.191,.426,bronze],[3.15,3.62,.546,gold],
      [3.94,4.121,.483,gold],[4.679,5.427,.594,slate],[5.276,5.531,.636,gold],[5.53,5.552,.521,0x125665]]){
    b.beam(start.clone().addScaledVector(dir,a),start.clone().addScaledVector(dir,d),w,c,mat.brass,20);
  }
}
export function cladding(b,home,h,style,roof,wood,paint){
  const {w,d,seed}=home,{g,hip,stepped,job}=style;
  if(hip){
    const cover=style.dome?slate:job==='glass'?verdigris:roof;
    foldedRoof(b,h,g,w,d,cover,wood,style.dome);
    if(style.dome)dome(b,h+.524,-d*.5);
    if(['host','herbal','glass','signal'].includes(job))lantern(b,h+g,-d/2,job==='glass'?1.19:.863,cover,wood);
  }else{
    const depth=d-(stepped?1.484:0);
    pitched(b,0,h,-d/2,w,g,depth,roof,wood,limestone,true);
    mat.art?.tile(b,0,h,-d/2,w,g,depth,roof);
    if(stepped)parapets(b,w,d,h,g,paint,wood);
    if(style.dormer){
      const s=seed%2?-1:1;
      for(const side of [-1,1])dormer(b,w*.332*s,h+g*.309,-d*(.5+side*.218),s,1.531,roof,wood);
    }
  }
}
export function flueStack(b,h,style,y){
  const {w,d,seed}=h,{hip,g,dome}=style;
  if(dome)return null;
  const x=w*.236*(seed%2?1:-1);
  let z=-d*.7;
  let roof=u=>y+g*(1-2*Math.abs(u)/w)+.188;
  if(hip){
    const {a,v,ridge}=hipPlan(w,d,false);
    // Keep the flashing wholly on one face. On shallow roofs its
    // uphill corner used to straddle the diagonal standing seam.
    const end=ridge+(Math.abs(x)-.536)*(v-ridge)/a;
    z=-d/2-Math.min(d*.2,end-.739);
    roof=u=>y+g-(g-.121)*Math.abs(u)/a;
  }
  const top=chimneyStack(b,x,y,g,z,roof);
  return new V(x,top,z).applyMatrix4(b.basis);
}
