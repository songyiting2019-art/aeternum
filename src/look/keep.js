import {T,V,Batch,mat,PI,TAU} from '../atelier.js';
import {fixedInstances} from '../runtime/visibility.js';
import {instanceRanges} from '../batch-areas.js';
import {archRing} from '../vault.js';
import {block,flag,limestone} from '../cutstone.js';
import {turned} from './carving.js';

const gilt=0xd89e4e,slate=0x445276,midnight=0x1d293d,oak=0x663724;
// The exterior is generated first, in keep-local coordinates. At each
// abutment split triangles on the wall centre, preserving the UVs and
// interpolating normals. Only discard the portion inside the reading room.
export function joinKeep(b){
  const planes=[[0,1,-17.43],[0,-1,-2.57],[1,1,6.322],[1,-1,15.413],[2,1,-22.93],[2,-1,-9.993]];
  for(const out of b.parts.values()){
    const {i}=out,indices=[];
    function add(face){
      for(let j=2;j<face.length;j++)indices.push(face[0],face[j-1],face[j]);
    }
    for(let k=0;k<i.length;k+=3){
      let face=[i[k],i[k+1],i[k+2]];
      for(const [axis,side,wall] of planes){
        const dist=a=>side*(out.positions[3*a+axis]-wall);
        if(face.every(v=>dist(v)<=0)){add(face);break;}
        if(face.every(v=>dist(v)>=0))continue;
        const rest=[],outside=[];
        let a=face.at(-1),d=dist(a);
        for(const v of face){
          const r=dist(v);
          if(r*d<0){
            const mid=out.split(a,v,d/(d-r));
            rest.push(mid);outside.push(mid);
          }
          if(r<=0)outside.push(v);
          if(r>=0)rest.push(v);
          a=v;d=r;
        }
        add(outside);
        face=rest;
        if(face.length<3)break;
      }
    }
    out.replaceIndices(indices);
  }
}

function pennon(b,x,y,z){
  const wave=(u,h,w=0)=>[x+u,y+h-.13*u+.117*Math.sin(u*1.49),
    z+w+.294*Math.sin(u*1.762)+.07*h*Math.cos(2.6*u)];
  for(let j=0;j<18;j++){
    const l=j*.19,r=l+.19;
    const edge=t=>.54-.17*t/3.42;
    const p=[wave(l,-edge(l)),wave(r,-edge(r)),wave(r,edge(r)),wave(l,edge(l))];
    b.face(p,0xa61f36,mat.outdoor);b.face(p.reverse(),0x9f2239,mat.outdoor);
    for(const s of [-1,1]){
      const q=[wave(l,-edge(l)+.061,s*.014),wave(r,-edge(r)+.061,s*.014),
        wave(r,-edge(r)+.107,s*.014),wave(l,-edge(l)+.107,s*.014)];
      b.face(s>0?q:q.reverse(),gilt,mat.brass);
    }
  }
  for(const s of [-1,1]){
    const kite=[[.57,0],[.826,-.297],[1.08,0],[.826,.297]].map(([u,v])=>wave(u,v,s*.044));
    b.face(s>0?kite:kite.reverse(),0xf2be64,mat.outdoor);
  }
}

export function turret(b,x,y,z,r){
  const t=r*.57;
  const height=y-6.4;
  // Projecting corbels under the eaves, with a band of blue enamel
  // between the brackets. The vertical ribs stop below each string course.
  const base=r*1.054;
  turned(b,x,6.4,z,[[-1,base+.33],[.47,base+.33],[.58,base+.22],[.74,base+.22],
    [.816,base+.14],[1.04,base+.14],[1.23,base-.02]],0xb39c80,mat.dressed,28);
  const lip=r*1.08;
  b.cyl(x,y-.805,z,lip,lip,.53,0x2a495c,mat.wood,28,null,true);
  for(let drop=0;drop<height-2;drop+=5){
    const rad=r*(1+.055*(drop+1)/(height+1.4)),cy=y-drop;
    const w=drop?.098:.17;
    turned(b,x,cy,z,[[-1.437,rad-.05],[-1.323,rad+w],[-1.234,rad+w],
      [-1.18,rad+w*.7],[-1.123,rad+w*1.18],[-1.02,rad+w*1.18],[-.955,rad-.028]],
      drop?0xdac6a8:0xb9976e,mat.dressed,28);
    if(drop)continue;
    for(let j=0;j<14;j++){
      const a=j*TAU/14,at=d=>[x+d*Math.sin(a),z+d*Math.cos(a)];
      const [u,v]=at(lip);
      b.box(u,y-.61,v,.324,.84,r*.168,flag,mat.dressed,[0,a,0]);
      b.box(u,y-.732,v,.302,.614,r*.194,limestone,mat.dressed,[-.42,a,0]);
      const angle=a+PI/14;
      b.box(x+lip*Math.sin(angle),y-.795,z+lip*Math.cos(angle),.207,.207,.09,gilt,mat.brass,[0,angle,PI/4]);
    }
  }
  // Downturned eaves with successive lips. The cone is one revolved
  // profile with a shallow drip at the base of every slate course.
  const mould=(profile,tint,m=mat.dressed)=>turned(b,x,y,z,profile,tint,m,42);
  mould([[-.56,r],[-.49,r*1.114],[-.382,r*1.124],[-.315,r*1.065],
    [-.163,r*1.114],[-.109,r*1.183],[.018,r*1.192],[.097,r*1.11]],0xcfad86);
  mould([[.04,r*1.14],[.126,r*1.316],[.188,r*1.321],[.226,r*1.282]],gilt,mat.brass);
  const radius=h=>.071+(r*.928-.071)*Math.pow(Math.max(0,(3.33*r-h)/(r*3.33-t)),1.153);
  const course=[[.132,r*1.29],[.221,r*1.317],[.236,r*1.29],[t*.46,r*1.12],
    [t*.93,r*.934],[t,r*.981]];
  const n=Math.ceil(r*2.79/.486);
  for(let j=1;j<=n;j++){
    const h=t+(3.33*r-t)*j/n,rad=radius(h);
    course.push([h-.056,rad],[h-.018,rad+.045],[h,rad+.044]);
  }
  mould(course,slate,mat.roof);
  mould([[t-.086,r*.963],[t,r*.991],[t+.071,r*.953]],midnight,mat.brass);
  for(let j=0;j<14;j++){
    const a=TAU*j/14,u=Math.sin(a),v=Math.cos(a);
    const at=h=>new V(x+u*(radius(h)+.037),y+h,z+v*(radius(h)+.037));
    let p=at(t);
    for(let k=1;k<=5;k++){
      const next=at(t+(3.17*r-t)*k/5);
      b.beam(p,next,.026,j%2?midnight:0x74603e,mat.brass,5,true);p=next;
    }
    b.oval(x+u*r*1.293,y+.148,z+v*r*1.293,.07,.08,.071,gilt,mat.brass);
  }
  const tip=y+3.43*r+1;
  b.cyl(x,tip-1.174,z,.041,.129,2.452,gilt,mat.brass,12);
  b.oval(x,y+3.245*r,z,.242,.31,.242,gilt,mat.brass,null,16);
  b.oval(x,tip+.124,z,.084,.133,.084,gilt,mat.brass,null,12);
  if(r>3)pennon(b,x,tip-.505,z);
}
function tallLight(b){
  const bronze=0x534535;
  // Recess the metal tracery in a full arch of individual voussoirs.
  archRing(b,{x:0,half:.339,spring:.906,rise:.426,depth:.136,count:9},.031,.179);
  b.oval(0,.902,.046,.327,.406,.083,0xffc36b,mat.pane,null,18);
  for(const s of [-1,1]){
    b.box(s*.387,-.054,.101,.135,1.959,.237,flag,mat.dressed);
    b.box(s*.291,-.032,.145,.057,1.926,.076,bronze,mat.wood);
    block(b,s*.384,.907,.107,.186,.116,.308,limestone,.014);
  }
  b.box(0,-.055,.094,.577,1.975,.084,0xffca7b,mat.pane);
  b.box(0,.914,.148,.661,.073,.116,bronze,mat.wood);
  b.box(0,.063,.139,.041,2.418,.076,bronze,mat.wood);
  b.box(0,.279,.146,.646,.051,.079,bronze,mat.wood);
  block(b,0,-1.115,.132,1.059,.176,.371,limestone,.023);
  for(const s of [-1,1]){
    b.box(.302*s,-1.251,.072,.128,.269,.287,flag,mat.dressed,[-.443,0,0]);
    b.box(.148*s,.986,.157,.038,.403,.044,gilt,mat.brass,[0,0,s*.77]);
  }
  b.box(0,1.375,.142,.162,.216,.148,limestone,mat.dressed);
  b.box(0,1.37,.222,.093,.093,.036,gilt,mat.brass,[0,0,PI/4]);
}

// The surrounding wings occlude some of the openings. Keep one full
// stone surround and one pane mesh, with a transform per exposed window.
// Test the sill as well as the apex against the two pitched roofs.
export function towerWindows(parent,slots,towers){
  const transforms=[];
  for(const [x,y,z,a] of slots){
    const blocked=(cx,cz,w,d,h,rise)=>Math.abs(z-cz)<d+.36&&Math.abs(x-cx)<w+.45&&
      y-1.36<h+rise*Math.max(0,1-(Math.abs(x-cx)-.42)/w);
    if(blocked(-10,-16.5,8.25,7.03,15.67,9.32)||blocked(-21,-20,6.1,4.25,17.55,6.11))continue;
    if(towers.some(([u,v,r,h])=>y<7.7+h&&Math.hypot(x-u,z-v)<r-.02))continue;
    transforms.push(new T.Matrix4().makeRotationY(a).setPosition(x,y,z));
  }
  const b=new Batch();
  tallLight(b);
  const counts=new Map([...b.parts].map(([m,out])=>[m,out.elements]));
  // At globe scale the pointed top, dark mullion and pale sill define
  // the window. Keep them in the same material and instance buffers.
  for(const s of [-1,1]){
    b.box(s*.387,-.054,.101,.15,1.959,.23,flag,mat.dressed,null,0);
    b.box(s*.206,1.148,.1,.151,.713,.21,limestone,mat.dressed,[0,0,s*.742],0);
  }
  b.box(0,-1.115,.132,1.059,.176,.371,limestone,mat.dressed,null,0);
  b.face([[-.31,-1.021,.137],[.31,-1.021,.137],[.31,.905,.137],[0,1.311,.137],[-.31,.905,.137]],0xffc36b,mat.pane,
    [[0,0],[1,0],[1,.81],[.5,1],[0,.81]]);
  b.box(0,.06,.15,.056,2.317,.064,0x534535,mat.wood,null,0);
  b.box(0,.279,.15,.69,.067,.07,0x534535,mat.wood,null,0);
  const group=b.build(new T.Group());
  for(const part of group.children){
    const mesh=new T.InstancedMesh(part.geometry,part.material,transforms.length);
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
    instanceRanges(mesh,counts.get(part.material));
    mesh.receiveShadow=true;mesh.castShadow=part.castShadow;
    parent.add(fixedInstances(mesh));
  }
}
// Window bays on the rear half of each flank meet the side wings.
// Recess their bookshelves instead of looking straight into a turret.
export function niche(b,s,z){
  const x=-10+s*7.446;
  b.box(x,10.276,z,.572,5.302,2.64,0xad9479,mat.inner);
  b.at(x-s*.296,7.668,z,-s*PI/2);
  b.box(0,2.293,.012,2.245,4.539,.182,darkWood,mat.wood);
  for(const side of [-1,1]){
    b.box(1.116*side,2.275,.111,.141,4.585,.331,oak,mat.wood);
    b.box(1.116*side,4.557,.101,.241,.17,.425,gilt,mat.brass);
  }
  for(let j=0;j<7;j++){
    const level=.044+j*.625;
    b.box(0,level,.109,2.289,.083,.351,oak,mat.wood);
    const frame=b.basis.clone();
    b.basis.multiply(new T.Matrix4().makeScale(.819,1.097,.769))
      .multiply(new T.Matrix4().makeTranslation(0,0,22.158));
    mat.art.books(b,0,level/1.097,j+Math.round(3*z+s));
    b.basis.copy(frame);
  }
  b.box(0,4.47,.094,2.345,.168,.412,oak,mat.wood);
  b.at();
}
const darkWood=0x382217;
