import {T,V,mat,PI,TAU} from '../atelier.js';
import {archRing} from '../vault.js';
import {block,limestone,ashlar,flag,tints} from '../cutstone.js';
import {heraldry} from './heraldry.js';

const bronze=0x7d522e,gilt=0xd5a055,ivory=0xead5ad,lead=0x2c302e,teal=0x134847;
const ringGeometry=new Map();
function bead(b,x,y,z,r,s,c,m=mat.brass){
  const name=[r,s].join('/');
  if(!ringGeometry.has(name)){
    ringGeometry.set(name,new T.TorusGeometry(r,s,7,r>1?60:24));
  }
  b.part(ringGeometry.get(name),m,c,x,y,z,1,1,1,null,[TAU*r/2.4,TAU*s/2.4]);
}

// The lead is in the glass plane, inside the thickness of the wall. The
// upper lights have lozenge panes, the lower lights stay clear for the view.
function libraryWindow(b,x){
  b.at(x,7.717,-10);
  const dark=0x44332b;
  b.face([[-1.095,0,.023],[1.095,0,.023],[1.095,4.794,.023],[-1.095,4.794,.023]],0xffffff,mat.glaze);
  for(const s of [-1,1]){
    b.box(s*1.055,2.383,.017,.105,4.78,.218,dark,mat.wood);
    b.box(s*.538,1.79,.042,.037,3.555,.039,lead,mat.brass);
    for(let j=0;j<8;j++){
      block(b,s*1.248,.298+j*.601,.414,.32,.594,.286,tints[(j+(s+1))%5],.016);
    }
    b.cyl(s*1.121,2.401,.51,.067,.077,4.797,ashlar,mat.dressed,12);
    for(const y of [.116,3.54,4.702])block(b,s*1.233,y,.442,.464,.166,.461,ivory,.024);
    const u=s*.536;
    for(const t of [-1,1]){
      const y=4.117+t*.553;
      for(const d of [-1,1]){
        b.beam(new V(u,y,.055),new V(u+d*.507,4.117,.055),.021,bronze,mat.brass);
      }
    }
    b.oval(u,4.117,.06,.118,.161,.047,gilt,mat.brass,[0,0,.17*s],12);
    b.box(u,4.117,.063,.141,.141,.092,teal,mat.brass,[0,0,PI/4]);
    block(b,s*.826,-.369,.51,.242,.415,.383,ashlar,.013);
    b.box(s*.826,-.325,.651,.201,.369,.211,flag,mat.dressed,[-.67,0,0]);
  }
  for(const h of [.043,1.715,3.557,4.741])b.box(0,h,.035,2.181,.082,.132,dark,mat.wood);
  block(b,0,-.111,.491,2.972,.206,.698,ivory,.034);
  block(b,0,4.889,.415,2.978,.201,.453,flag,.018);
  block(b,0,5.033,.421,3.082,.118,.591,limestone,.019);
  block(b,0,4.934,.666,.394,.384,.179,ivory,.029);
  b.box(0,4.917,.774,.194,.194,.069,bronze,mat.brass,[0,0,PI/4]);
  b.at();
}

// A copper rose window in the gable, with a recessed dark bed, individual
// radial stone joints and enamelled glass set behind the raised tracery.
function rose(b){
  b.at(-10,18.763,-9.735);
  const disc=(r,z,h,c,m)=>b.cyl(0,0,z,r,r,h,c,m,64,[PI/2,0,0]);
  disc(2.191,.128,.314,ashlar,mat.dressed);
  disc(1.948,.275,.222,0x402c24,mat.wood);
  disc(1.759,.393,.061,teal,mat.brass);
  disc(1.687,.413,.054,0x17283b,mat.wood);
  for(const [radius,small,z,c,m] of [[2.17,.088,.297,limestone,mat.dressed],
    [1.992,.151,.324,flag,mat.dressed],[1.862,.064,.414,ashlar,mat.dressed],
    [1.761,.043,.453,gilt],[1.645,.054,.465,bronze],[.606,.044,.545,gilt],[.422,.06,.577,teal]]){
    bead(b,0,0,z,radius,small,c,m);
  }
  for(let j=0;j<12;j++){
    const a=j*TAU/12,c=Math.cos(a),s=Math.sin(a),t=a+PI/12;
    const jewel=j%2?0xffc263:0x66c2cc;
    const side=j%2?.244:.312;
    b.oval(s*1.12,c*1.12,.452,side,.512,.103,bronze,mat.brass,[0,0,-a],14);
    b.oval(s*1.12,c*1.12,.509,side-.059,.411,.104,jewel,mat.lit,[0,0,-a],14);
    b.box(1.069*s,1.069*c,.607,.028,.882,.023,bronze,mat.brass,[0,0,-a]);
    const x=Math.sin(t),y=Math.cos(t);
    b.box(x*1.06,y*1.06,.505,.061,1.141,.098,0x996333,mat.brass,[0,0,-t]);
    b.cyl(x*1.484,y*1.484,.552,.072,.091,.076,gilt,mat.brass,8,[PI/2,0,0]);
    b.box(x*2.02,y*2.02,.368,.143,.42,.263,ivory,mat.dressed,[0,0,-t]);
  }
  disc(.393,.52,.157,0xffbf63,mat.lit);
  for(let j=0;j<4;j++)b.oval(0,0,.616,.075,.414,.038,gilt,mat.brass,[0,0,j*PI/4]);
  b.oval(0,0,.662,.143,.143,.049,0xfff0b6,mat.lit,null,14);
  b.at();
}
export function portal(b){
  for(const s of [-1,1]){
    libraryWindow(b,-10+4.775*s);
    const x=-10+2.119*s;
    for(const u of [-.225,.225]){
      b.cyl(x+u,8.837,-9.24,.093,.123,3.593,flag,mat.dressed,12);
      for(const y of [7.104,10.543])b.cyl(x+u,y,-9.236,.142,.162,.157,ivory,mat.dressed,12);
    }
    for(let j=0;j<7;j++)block(b,x,7.34+.483*j,-9.21,.273,.474,.174,tints[j%5],.018);
    block(b,x,10.644,-9.477,.945,.163,.873,ashlar,.022);
    block(b,x,10.953,-9.504,1.102,.116,1.009,ivory,.024);
    for(let k=0;k<12;k++){
      const u=.32+.62*k;
      block(b,-10+s*u,15.022,-9.543,.324,.33,.436,tints[k%5],.021);
    }
    // The stepped returns sit outside the standards and below the fascia.
    const corner=-10+7.573*s;
    for(let k=0;k<12;k++)block(b,corner,6.84+k*.679,-9.592,.529,.67,.551,tints[(k+1)%5],.025);
    for(const y of [6.825,8.23,14.464])block(b,corner,y,-9.517,.711,.256,.677,ivory,.024);
    b.box(-10+3.904*s,19.954,-9.53,.196,11.704,.302,flag,mat.dressed,[0,0,.729*s]);
  }
  archRing(b,{x:-10,spring:10.71,half:2.353,rise:2.353,depth:.132,count:35},-9.671,-9.197);
  block(b,-10,15.196,-9.476,16.271,.171,.627,limestone,.024);
  block(b,-10,14.782,-9.567,15.791,.127,.403,ashlar,.019);
  block(b,-10,14.689,-9.572,15.682,.099,.351,ivory,.013);
  rose(b);
  heraldry(b);
}

export function belfry(b){
  for(const s of [-1,1]){
    const x=1.22*s;
    b.box(x,9.529,3.717,1.399,4.658,.176,0x11242e,mat.wood);
    b.cyl(x,11.821,3.731,.698,.698,.128,0x11242e,mat.wood,30,[PI/2,0,0]);
    archRing(b,{x,half:.71,rise:.683,spring:11.82,depth:.204,count:11},3.67,3.992);
    for(const side of [-1,1]){
      block(b,x+side*.805,9.526,3.818,.198,4.598,.314,flag,.021);
      block(b,x+side*.795,11.788,3.868,.304,.135,.416,ivory,.021);
    }
    for(let k=0;k<13;k++){
      const y=7.411+k*.381,w= k===12?1.236:1.379;
      b.box(x,y,3.886,w,.115,.468,k%2?teal:0x225453,mat.wood,[.638,0,0]);
      b.box(x,y-.129,4.07,w,.056,.049,0x4c8272,mat.brass);
    }
    block(b,x,7.153,3.847,1.991,.18,.536,limestone,.029);
    for(let i=0;i<3;i++){
      const y=14.68+3.015*i;
      block(b,s*3.478,y,3.702,.65,.291,.563,ivory,.026);
    }
    for(let j=0;j<6;j++){
      const u=(j+.5)*s*.591;
      block(b,u,20.849,3.857,.289,.374,.433,tints[j%5],.019);
      block(b,u,13.772,3.824,.312,.278,.388,tints[(j+2)%5],.021);
    }
  }
  for(const [y,w,d] of [[12.651,7.988,.281],[14.577,8.371,.374],[20.629,7.821,.382],[21.18,8.671,.592]]){
    block(b,0,y,3.783,w,.137,d,flag,.017);
  }
}

let scrolls;
// One continuous iron scroll on each side of the small compass boss,
// tangent to the lower bar. Only fitted between the truly level sockets.
export function scrollwork(b,center,angle){
  if(!scrolls)scrolls=[-1,1].map(s=>{
    const path=[[.071,.024],[.094,.047],[.147,.053],[.211,.021],[.247,-.043],
      [.301,-.078],[.359,-.066],[.379,-.029],[.361,.002],[.327,-.005],[.328,-.026]];
    const spline=new T.CatmullRomCurve3(path.map(([x,y])=>new V(s*x,y,0)));
    return new T.TubeGeometry(spline,15,.012,5,false);
  });
  for(const geo of scrolls)b.part(geo,mat.brass,teal,center.x,center.y,center.z,1,1,1,[0,angle,0]);
  b.part(ringGeometryForRail(),mat.brass,gilt,center.x,center.y,center.z,1,1,1,[0,angle,0]);
}
function ringGeometryForRail(){
  if(!ringGeometry.has('rail'))ringGeometry.set('rail',new T.TorusGeometry(.072,.0085,5,16));
  return ringGeometry.get('rail');
}
