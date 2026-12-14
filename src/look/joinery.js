import {T,V,PI,mat} from '../atelier.js';
import {block,limestone,flag} from '../cutstone.js';
import {brace,strap} from './carving.js';
import {garden} from './craft.js';

const gilt=0xe2ad5e,iron=0x25363b,walnut=0x68371e,deep=0x321e22;
const tone=(c,v)=>new T.Color(c).multiplyScalar(v);
const shutterColors=[0x255354,0x3a575c,0x873643,0x245e55,0x4b5a71,0x545d37];

// Frames are set INTO the wall. The outer plaster ends at the jamb, a
// splayed reveal leads to the timber rebate, and the glass sits behind it.
function surround(b,x,y,w,h,c,z=-.034,thick=.092){
  const half=w/2,height=h/2;
  for(const s of [-1,1]){
    b.box(x+s*(half-.026),y,z,.094,h+.039,.268,c,mat.wood);
    b.box(x,y+s*(height-.036),z,w-.11,thick,.25,c,mat.wood);
    b.nearby(()=>{
      b.box(x+s*(half-.082),y,z+.038,.037,h-.099,.103,tone(c,.65),mat.wood);
      b.box(x,y+s*(height-.096),z+.038,w-.128,.035,.103,tone(c,.65),mat.wood);
      b.box(x+s*(half+.044),y,z+.101,.05,h+.079,.068,tone(c,1.33),mat.wood);
    });
  }
}
function shutter(b,x,y,w,h,s,color){
  const z=.073,edge=w*.5;
  b.box(x,y,z,w,h,.101,tone(color,.555),mat.wood);
  b.nearby(()=>{
    for(const k of [-1,1]){
      b.box(x+k*(edge-.029),y,z+.052,.058,h,.071,color,mat.wood);
      const yy=y+k*(h/2-.081);
      b.box(x,yy,z+.059,w,.155,.078,color,mat.wood);
      b.box(x-.032*s,yy,z+.108,w*.77,.033,.019,iron,mat.brass);
      b.cyl(x-s*edge,yy,z+.108,.024,.026,.154,gilt,mat.brass,8);
      b.box(x-s*(edge-.072),yy,z+.121,.042,.047,.019,gilt,mat.brass);
    }
    const n=Math.floor((h-.314)/.104),step=(h-.314)/n;
    for(let j=0;j<n;j++){
      const yp=y+(j+.5-n/2)*step;
      const a=(w-.103)/2,y0=yp-step*.454,y1=yp+step*.454;
      const edge=z+.119,back=z+.078;
      b.face([[x-a,y0,edge],[x+a,y0,edge],[x+a,y1,back],[x-a,y1,back]],
        tone(color,j%3?1.28:1.12),mat.wood);
      b.face([[x-a,y0-.023,edge],[x+a,y0-.023,edge],[x+a,y0,edge],[x-a,y0,edge]],
        tone(color,.791),mat.wood);
    }
  });
}
function flowerBox(b,x,y,w,style){
  const tint=style%2?0x934c35:0x325757;
  b.box(x,y,.31,w,.22,.35,tint,mat.wood);
  b.box(x,y+.102,.31,w+.081,.066,.38,tone(tint,1.44),mat.wood);
  b.nearby(()=>{
    for(const s of [-1,1]){
      const u=x+s*w*.35;
      b.box(u,y-.071,.496,.071,.17,.027,iron,mat.brass);
      b.beam(new V(u,y-.399,.015),new V(u,y-.118,.405),.028,iron,mat.brass);
    }
    garden(b,x,y,.31,w-.05);
  });
}
export function casement(b,{x,y,w,h,style,flowers,through},timber,seed){
  const sideColor=seed===18?0x1c4a50:seed===6?0x355b49:
    seed%3===1?shutterColors[(seed+1)%shutterColors.length]:timber;
  const frame=seed%3===2?timber:walnut;
  const head=y+h/2,sill=y-h/2;
  const width=Math.min(.397,w*.248);
  surround(b,x,y,w,h,frame);
  if(through){
    const l=x-w/2,r=x+w/2,z=-.151;
    if(through==='house')mat.art.registerWindow(b,x,y,z,w-.079,h-.074,style);
    else b.face([[l,sill,z],[r,sill,z],[r,head,z],[l,head,z]],0xffffff,mat.glaze);
    // The interior rebate sits behind the distant window backing. Keep
    // it in the street, shadow and light-bake passes, not the tiny globe.
    b.nearby(()=>{
      for(const s of [-1,1]){
        b.box(x+s*(w/2-.04),y,-.246,.136,h+.128,.199,frame,mat.wood);
        b.box(x,y+s*(h/2-.027),-.24,w,.115,.179,frame,mat.wood);
      }
      b.box(x,sill-.023,-.304,w+.28,.105,.307,frame,mat.wood);
    },1);
  }else mat.art.registerWindow(b,x,y,-.111,w-.139,h-.117,style);
  b.box(x,y,-.064,.061,h-.14,.135,frame,mat.wood);
  b.box(x,y+h*.151,-.047,w-.13,.064,.136,frame,mat.wood);
  if((seed+style)%4!==2)b.box(x,y-h*.145,-.056,w-.13,.042,.107,frame,mat.wood);
  block(b,x,head+.116,.052,w+.29,.143,.24,flag,.017);
  block(b,x,sill-.116,.092,w+.332,.146,.434,limestone,.021);
  b.box(x,head+.028,.121,w+.244,.071,.056,tone(frame,.84),mat.wood);
  for(const s of [-1,1]){
    const u=x+s*(w/2+.107+width/2);
    shutter(b,u,y,width,h+.057,s,sideColor);
    b.nearby(()=>{
      const q=x+s*(w/2-.137);
      b.box(q,sill-.253,.039,.133,.136,.236,flag,mat.dressed);
      b.box(q,sill-.318,.04,.119,.141,.169,flag,mat.dressed,[.48,0,0]);
    });
  }
  if(flowers)flowerBox(b,x,sill+.028,w+.187,style);
}
export const lampSide=seed=>seed%2===0?-1:1;
export function wallLantern(b,seed,offset){
  const x=1.131*(offset?-Math.sign(offset):lampSide(seed)),y=2.126,z=.393;
  b.box(x,y+.18,.049,.132,.45,.11,iron,mat.brass);
  b.box(x,y+.488,.24,.05,.047,.502,iron,mat.brass);
  b.beam(new V(x,y+.146,.068),new V(x,y+.48,.361),.018,iron,mat.brass);
  b.cyl(x,y+.341,z,.024,.021,.264,iron,mat.brass,8);
  const id=mat.art.lightAt(b,x,y,z,4.91,null,'porch');
  b.cyl(x,y,z,.141,.094,.341,id,mat.socket,6);
  b.cyl(x,y+.25,z,.034,.207,.155,iron,mat.brass,6);
  b.cyl(x,y+.174,z,.188,.179,.032,gilt,mat.brass,6);
  b.cyl(x,y-.176,z,.121,.076,.087,iron,mat.brass,6);
  b.oval(x,y-.237,z,.027,.045,.027,gilt,mat.brass);
  for(let j=0;j<6;j++){
    const dx=Math.sin(j*PI/3),dz=Math.cos(j*PI/3);
    b.beam(new V(x+.093*dx,y-.172,z+.093*dz),new V(x+.15*dx,y+.18,z+.15*dz),.013,iron,mat.brass);
  }
}
// A rebated panel assembled in mitred rings. The edge steps in, then
// rises towards the field. The lock stays on the solid outer stile.
function raisedPanel(b,x,y,w,h,paint){
  const edge=(inset,z)=>{
    const u=w/2-inset,v=h/2-inset;
    return [[x-u,y-v,z],[x+u,y-v,z],[x+u,y+v,z],[x-u,y+v,z]];
  };
  let last=edge(0,-.004);
  for(const [cut,z,tint] of [[.019,.027,1.48],[.034,.029,1.16],[.044,.006,.471],
    [.057,.006,.368],[.091,.032,1.31]]){
    const next=edge(cut,z);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.face([last[i],last[j],next[j],next[i]],tone(paint,tint),mat.wood);
    }
    last=next;
  }
  b.face(last,tone(paint,.96),mat.wood);
}
const dropRing=new T.TorusGeometry(.092,.015,7,23);
function fittings(b,seed,color){
  const detail=seed%4;
  if(detail===3){
    for(const x of [-.264,.264])for(const y of [.506,1.043])
      raisedPanel(b,x,y,.477,.495,color);
  }else if(detail===1){
    raisedPanel(b,0,.766,1.01,1.036,color);
    // A lozenge set in the wide panel.
    for(const s of [-1,1]){
      for(const q of [-1,1]){
        b.beam(new V(0,.766+.288*s,.049),new V(.193*q,.766,.049),.016,tone(color,1.47),mat.wood);
      }
    }
    b.box(0,.766,.048,.057,.057,.034,gilt,mat.brass,[0,0,PI*.25]);
    for(let j=0;j<4;j++){
      const a=j*PI*.5;
      b.oval(.065*Math.sin(a),.766+.083*Math.cos(a),.035,.017,j%2?.029:.042,.012,
        0xbf8742,mat.brass,[0,0,a]);
    }
  }else for(const s of [-1,1])raisedPanel(b,s*.266,.767,.482,1.024,color);
  if(detail===0||detail===3){
    // A shallow letter flap with rolled edges, hinged under the top rail.
    b.box(0,1.425,.012,.51,.137,.032,iron,mat.brass);
    b.box(0,1.425,.031,.486,.119,.014,0xb68444,mat.brass);
    b.box(0,1.424,.041,.394,.078,.012,deep,mat.wood);
    b.box(0,1.431,.05,.374,.062,.012,gilt,mat.brass,[.114,0,0]);
    b.cyl(0,1.465,.057,.009,.009,.392,gilt,mat.brass,8,[0,0,PI*.5]);
    for(const s of [-1,1])b.cyl(s*.218,1.425,.042,.009,.009,.011,gilt,mat.brass,8,[PI/2,0,0]);
  }else{
    const stud=(y,z,r,c,h)=>b.cyl(0,y,z,r,r,h,c,mat.brass,16,[PI/2,0,0]);
    stud(1.503,.012,.069,iron,.031);
    stud(1.503,.034,.055,gilt,.023);
    stud(1.322,.022,.041,0xb37d3c,.052);
    stud(1.503,.062,.031,0xce904b,.062);
    b.part(dropRing,mat.brass,gilt,0,1.411,.071,1,1,1,[.074,0,0]);
    b.oval(0,1.32,.066,.035,.024,.022,gilt,mat.brass,null,10);
  }
}
function handle(b){
  const x=.603,y=1.071;
  b.box(x,y-.033,.013,.097,.331,.041,0xb27b39,mat.brass);
  for(const dy of [-.176,.123])b.cyl(x,y+dy,.036,.058,.057,.027,gilt,mat.brass,10,[PI/2,0,0]);
  b.cyl(x,y+.058,.048,.07,.078,.042,gilt,mat.brass,16,[PI/2,0,0]);
  b.cyl(x,y+.058,.101,.036,.044,.09,gilt,mat.brass,12,[PI/2,0,0]);
  b.oval(x,y+.058,.148,.066,.061,.061,gilt,mat.brass,null,12);
  b.cyl(x,y-.094,.047,.019,.019,.021,deep,mat.plain,9,[PI/2,0,0]);
  b.box(x,y-.121,.047,.015,.038,.028,deep);
  for(const h of [.372,1.356,2.336]){
    b.cyl(-.718,h,.006,.026,.026,.177,gilt,mat.brass,9);
    b.box(-.649,h,-.008,.139,.048,.036,0x986234,mat.brass);
  }
}
export function entry(b,wood,seed,offset=0){
  const color=[0x77352c,0x77372f,0x134948,0x863439,0x563328,0x26494e][seed%6];
  const jamb=seed%4===0?wood:0x54332a;
  for(const s of [-1,1]){
    b.box(.799*s,1.44,-.032,.184,2.88,.405,jamb,mat.wood);
    b.box(.856*s,1.45,.158,.081,2.741,.112,tone(jamb,1.32),mat.wood);
    block(b,.817*s,.193,.062,.222,.315,.404,flag,.021);
    b.box(.817*s,2.728,.132,.234,.144,.266,jamb,mat.wood);
    b.box(.817*s,2.828,.148,.263,.054,.271,0xb38b55,mat.wood);
    b.nearby(()=>{
      brace(b,.817*s,2.824,.107,.159,jamb);
    });
  }
  b.box(0,2.912,.079,1.955,.175,.467,jamb,mat.wood);
  b.box(0,3.003,.125,2.04,.065,.511,tone(jamb,1.5),mat.wood);
  block(b,0,3.078,.127,2.13,.108,.611,limestone,.017);
  block(b,0,.026,.046,1.559,.083,.414,limestone,.014);
    b.box(-.882,1.364,.217,.081,.217,.034,0x493622,mat.brass);
    b.cyl(-.882,1.37,.254,.032,.037,.042,gilt,mat.brass,12,[PI/2,0,0]);
  wallLantern(b,seed,offset);
}

export function doorLeaf(b,seed,distant=false){
  const color=[0x77352c,0x77372f,0x134948,0x863439,0x563328,0x26494e][seed%6];
  const jamb=0x54332a;
  // Through opening in the top of the leaf, looking into the hallway.
  b.box(0,.854,-.085,1.435,1.643,.164,color,mat.wood);
  b.box(0,2.746,-.085,1.433,.17,.164,color,mat.wood);
  for(const s of [-1,1]){
    b.box(.628*s,2.159,-.085,.177,1.035,.164,color,mat.wood);
  }
  if(distant){
    b.box(0,.836,.016,1.092,1.213,.049,tone(color,.78),mat.wood,null,0);
    b.box(0,2.162,-.098,1.076,.998,.032,0x472f29,mat.wood,null,0);
    b.box(0,2.209,-.025,1.081,.085,.075,jamb,mat.wood,null,0);
    b.box(0,2.159,-.025,.077,1.01,.071,jamb,mat.wood,null,0);
    return;
  }
  b.box(0,.119,.001,1.387,.092,.038,tone(color,.69),mat.wood);
  b.nearby(()=>{
    fittings(b,seed,color);
    if(seed%3===1)for(const y of [.191,1.424])strap(b,-.491,y,.008,.327);
    b.box(0,.141,.027,1.382,.027,.042,gilt,mat.brass);
  },1);
  surround(b,0,2.169,1.138,1.063,color,-.061);
  if(mat.glaze)b.face([[-.527,1.702,-.119],[.527,1.702,-.119],[.527,2.658,-.119],[-.527,2.658,-.119]],0xffffff,mat.glaze);
  const divided=seed%4===0||seed%4===3;
  const top=divided?2.39:2.314;
  b.box(0,top,-.025,1.016,.046,.089,jamb,mat.wood);
  if(divided){
    for(const side of [-1,1])b.box(.197*side,2.503,-.041,.037,.217,.073,jamb,mat.wood);
    if(seed%4===0)b.box(0,2.031,-.044,.041,.686,.079,jamb,mat.wood);
  }else b.box(0,2.176,-.031,.042,.944,.091,jamb,mat.wood);

  handle(b);
  for(const side of [-1,1])b.box(side*.304,.815,-.176,.526,1.103,.042,walnut,mat.wood);
  b.oval(.569,1.121,-.245,.065,.066,.075,gilt,mat.brass,null,10);
}
