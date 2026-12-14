// Only the end of the tour or a deliberate touch on the compass can
// reveal the secret. Stopping short of the last step must keep it shut.
import {desk,keep,tabletop,shellRadius,miniScale} from './layout.js';
import {clamp,smooth} from './math.js';
import {Batch,mat,T,TAU,V} from './atelier.js';

const disc=.694,bore=.704,depth=.208;
export const wellLining=0x05040a;
const cx=desk.x-keep.x,cz=desk.z-keep.z;
const duration=2.18,unlatched=.24,clear=1.04;

// Integrate a smooth speed ramp so most of the travel runs at a steady
// speed. A short pickup at the slot leaves more time to settle the foot.
function ramp(t,span){
  const u=t/span;
  return span*u*u*u*(1-.5*u);
}
function stroke(t,span,accel,brake){
  if(t<=0)return 0;
  if(t>=span)return 1;
  const run=span-(accel+brake)/2;
  if(t<accel)return ramp(t,accel)/run;
  if(t>span-brake)return 1-ramp(span-t,brake)/run;
  return (t-accel/2)/run;
}
export function carriageHeight(reveal){
  return stroke(reveal*duration-clear,duration-clear,.07,.31);
}
export function touchesCompass({origin,direction}){
  if(direction.y>=0||Math.hypot(origin.x-desk.x,origin.z-desk.z)>4)return false;
  const t=(keep.y+tabletop+.017-origin.y)/direction.y;
  return t>0&&Math.hypot(origin.x+t*direction.x-desk.x,origin.z+t*direction.z-desk.z)<disc;
}

export function deskSecret(reduced){
  let found=false,elapsed=0;
  function reset(){found=false;elapsed=0;}
  return {
    reset,
    open(immediate=false){found=true;if(immediate||reduced)elapsed=duration;},
    close(){found=false;if(reduced)elapsed=0;},
    get ready(){return found&&elapsed===duration;},
    get found(){return found;},
    get lift(){return elapsed/duration;},
    update(dt,{x,z}){
      if(z> -24||Math.abs(x-desk.x)>10){reset();return;}
      elapsed=clamp(elapsed+dt*(found?1:-1.5),0,duration);
    }
  };
}

// Leave an open channel under the veneer all the way to the folio.
// Solid boards or full-width trim here would cut through the sliding lid.
export function deskTop(b,timber){
  const x=-10,z=-20.36;
  b.box(x,7.196,z,4.27,.062,1.51,0x42231a,mat.wood);
  function edging(y,w,h,d,tint,material){
    const rail=.038;
    for(const s of [-1,1]){
      b.box(x,y,z+s*(d-rail)/2,w,h,rail,tint,material);
      b.box(x+s*(w-rail)/2,y,z,rail,h,d-2*rail,tint,material);
    }
  }
  edging(7.26,4.27,.11,1.51,0x42231a,mat.wood);
  edging(7.37,4.46,.158,1.61,timber,mat.wood);
  if(mat.art){
    edging(7.359,4.483,.019,1.628,0xd79d4f,mat.brass);
    edging(7.397,4.481,.039,1.63,0x844425,mat.wood);
    edging(7.434,4.477,.029,1.636,0x512322,mat.wood);
  }
  const w=4.44,d=1.595;
  const panel=new T.Shape();
  panel.moveTo(-w/2,-d/2);panel.lineTo(-w/2,d/2);
  panel.lineTo(w/2,d/2);panel.lineTo(w/2,-d/2);panel.closePath();
  const hole=new T.Path();
  hole.absarc(cx-x,z-cz,bore,0,TAU,false);panel.holes.push(hole);
  const top=new T.ShapeGeometry(panel,48),uv=top.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/w,.5+uv.getY(i)/d);
  top.rotateX(-TAU/4).translate(0,.08,0);
  b.part(top,mat.wood,timber,x,7.37,z,1,1,1,null,[4.46/3,1.61/3]);
}

// A walnut pedestal under the right-hand drawers houses the moving lens.
// Its closed top reads as the compass rose from the book on the desk.
function compartment(room){
  const b=new Batch(),oak=0x613122,trim=0x381a16,gold=0xc68a42;
  b.at(cx,tabletop,cz);
  b.box(0,-.892,0,1.62,.107,1.561,oak,mat.wood);
  b.box(0,-.837,0,1.591,.012,1.538,gold,mat.brass);
  for(const s of [-1,1]){
    b.box(s*.75,-.505,0,.05,.862,1.505,trim,mat.wood);
    b.box(0,-.505,s*.733,1.45,.862,.039,trim,mat.wood);
    b.box(s*.361,-.607,.763,.688,.412,.051,oak,mat.wood);
    b.box(s*.361,-.607,.792,.578,.309,.016,0x4a2119,mat.wood);
    b.oval(s*.089,-.612,.813,.029,.032,.037,gold,mat.brass);
    b.box(s*.767,-.542,0,.073,.588,1.461,oak,mat.wood);
    b.box(s*.811,-.592,0,.026,.398,1.241,trim,mat.wood);
    b.box(s*.827,-.592,0,.026,.329,1.136,oak,mat.wood);
  }
  // Turned brass rim, a gap for the lid, then the dark inner wall.
  const lip=(profile,color,m)=>{
    const ring=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),96);
    b.part(ring,m,color,0,0,0);
  };
  lip([[.724,0],[.718,.005],[bore,.005],[bore,-.019]],0x996134,mat.brass);
  lip([[bore,-.058],[bore,-.071],[.7,-.078],[.7,-.22]],0x19151e,mat.plain);
  lip([[bore,-.062],[.7,-.065],[.7,-.069]],0x724023,mat.brass);
  b.cyl(0,-depth-.005,0,.72,.72,.01,wellLining,mat.lit,96);
  b.build(room,false);
  // A flush seat fills the gap below the turned foot at the upper stop.
  b.cyl(0,-.02,0,.697,.697,.039,0x44211a,mat.wood,96);
  const seat=b.build(room,false);
  seat.position.set(cx,tabletop,cz);
  b.cyl(0,.005,0,disc-.004,disc,.009,0xaa6b35,mat.brass,96);
  b.cyl(0,.011,0,.638,.638,.006,0x202739,mat.plain,96);
  for(const r of [.13,.437,.564]){
    for(let j=0;j<64;j++){
      const a=(j+.5)*TAU/64;
      b.box(Math.sin(a)*r,.015,Math.cos(a)*r,r*.1,.002,.005,gold,mat.brass,[0,a,0]);
    }
  }
  for(let j=0;j<32;j++){
    const a=j*TAU/32,x=Math.sin(a),z=Math.cos(a);
    b.box(x*.598,.016,z*.598,j%4?.009:.026,.004,.045,gold,mat.brass,[0,a,0]);
    if(j%2)continue;
    const len=j%4?.307:j%8?.409:.527;
    const ray=(u,v)=>[x*u+z*v,.017,z*u-x*v];
    b.face([ray(.085,0),ray(.136,-.039),ray(len,0)],0x915731,mat.brass);
    b.face([ray(.085,0),ray(len,0),ray(.136,.039)],0xffda87,mat.brass);
  }
  b.cyl(0,.018,0,.089,.096,.005,gold,mat.brass,32);
  b.cyl(0,.021,0,.075,.076,.005,0x1f4a50,mat.plain,32);
  const plate=b.build(room,false);
  plate.name='compass lid';
  plate.position.set(cx,tabletop,cz);
  plate.visible=false;
  return {plate,seat};
}

// Slide the original assembly out of the desk, including the live world
// reflected in the glass. The outside camera and its shake remain untouched.
// Park the crown just under the dark lining. It can catch the first light
// as soon as the lid clears, without any upward travel behind the lid.
const drop=desk.y-keep.y-tabletop+shellRadius*miniScale+depth;
export function tableLift(room){
  const {plate,seat}=compartment(room);
  const offset={pitch:0,roll:0,shift:new V()};
  const update=(view,motion)=>{
    const {x,z,travel,reveal}=view;
    const hidden=!view.riding&&travel===1&&z<-27&&z> -46&&Math.abs(x-desk.x)<10&&reveal<1;
    const height=hidden?carriageHeight(reveal):1;
    update.concealed=height===0;
    const t=reveal*duration;
    plate.visible=hidden&&t<clear;
    offset.shift.y=-drop*(1-height);
    seat.position.y=tabletop+offset.shift.y;
    seat.visible=offset.shift.y>-depth;
    if(!hidden)return motion;
    plate.rotation.y=TAU/12*smooth(0,.26,t);
    plate.position.y=tabletop-.052*smooth(.09,unlatched,t);
    plate.position.x=cx-(bore+disc+.018)*stroke(t-unlatched,clear-unlatched,.15,.06);
    return offset;
  };
  return update;
}
