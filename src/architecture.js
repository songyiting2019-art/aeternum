import {skyline,cladding,flueStack} from './rooftops.js';
import {flooring} from './floors.js';
import {T,PI,TAU,Batch,random,mat} from './atelier.js';
import crown from './crown.js';
import {block,limestone,flag} from './cutstone.js';
import {archRing} from './vault.js';
export const oak=0x663826, ink=0x243242, cream=0xffe5b3, brass=0xd69a45, pine=0x175650, ruby=0x9c3236;
const walls=[0xffcf8d,0xffebca,0xe69367,0xe9c08d,0xeab9a5,0xb4d5c8,0xf8d695];
const tiles=[0xa8422d,0xc45936,0x455278,0x365769,0x984134,0x276769,0xb63c24];
const trim=[pine,0x683321,0x712b2f,0x283d51];
const blooms=[0xb62946,0xff7d4e,0xffdddd,0xffb631,0xec4364];
const originalRandom=random(5185),sampleRandom=random(5185);
const sprig=new T.IcosahedronGeometry(1,0);
export function flowers(b,x,y,z,w){
  b.box(x,y,z,w,.29,.38,0x7e412c,mat.wood);
  b.box(x,y+.12,z,w+.1,.09,.42,0xb36b46,mat.wood);
  if(mat.art)return mat.art.garden(b,x,y,z,w);
  const rnd=originalRandom;
  for(let j=0;j<9;j++){
    const u=x+w*(j-4)*.104, v=y+.18+rnd()*.14, f=z+.04+rnd()*.14;
    b.part(sprig,mat.outdoor,0x427142,u,v,f,.2,.17,.19);
    b.part(sprig,mat.outdoor,blooms[j%5],u+.04,v+.08,f+.09,.093,.111,.103);
  }
}
function windowBay(b,x,y,w,h,c,boxes){
  const rnd=mat.art?sampleRandom:originalRandom;
  const sill=y-h*.5,head=y+h*.5,ground=y<3;
  b.box(x,y,.051,w+.211,h+.211,.134,c,mat.wood);
  b.box(x,y,.135,w,h,.04,rnd()<.72?0xffc475:0x7eafa9,mat.pane??mat.lit);
  for(const dy of [sill-.034,head+.034])b.box(x,dy,.158,w+.187,.087,.129,c,mat.wood);
  b.box(x,y,.187,.067,h,.089,c,mat.wood);
  b.box(x,y+.18*h,.187,w,.072,.086,c,mat.wood);
  b.box(x,head+.102,.111,w+.319,.087,.318,c,mat.wood);
  block(b,x,sill-.153,.17,w+.373,.164,.473,limestone,.019);
  for(const s of [-1,1]){
    b.box(x+s*(w*.5+.039),y,.158,.082,h,.13,c,mat.wood);
    const width=w*.213,u=x+s*(w*.5+.121+width/2);
    b.box(u,y,.079,width,h+.066,.11,c,mat.wood);
    if(!ground&&!boxes)continue;
    block(b,x+s*(w*.5-.042),sill-.273,.104,.165,.139,.269,flag,.014);
    for(const side of [-1,1]){
      b.box(u+side*(width-.048)*.5,y,.152,.05,h+.083,.074,c,mat.wood);
      const v=y+side*(h*.5-.043);
      b.box(u,v,.163,width,.148,.078,c,mat.wood);
      b.box(u-s*.02,v,.208,width*.77,.038,.028,0xa17b47,mat.brass);
      b.cyl(u-s*width*.5,v,.191,.027,.027,.139,brass,mat.brass,8);
    }
    for(let j=-5;j<=5;j++){
      b.box(u,y+j*.148,.155,width-.072,.121,.054,c,mat.wood,[.364,0,0]);
    }
  }
  if(boxes)flowers(b,x,y-h*.5-.06,.42,w+.38);
}
// A wall with actual openings and a covered transom. All shops face local +Z.
export function frontage(b,color,accent){
  // Only the surface facing the street receives the exterior light
  // atlas. The room and the reveals are lit by the shop's own lamps.
  function wall(x,y,w,h,back=false){
    const z=back?-10:-.16,d=back?.19:.16;
    if(!mat.art){b.box(x,y,z,w,h,d*2,color,mat.inner);return;}
    const inside=0xffe1b4;
    const frame=v=>[[x-w/2,y-h/2,v],[x+w/2,y-h/2,v],[x+w/2,y+h/2,v],[x-w/2,y+h/2,v]];
    const a=frame(z+d),c=frame(z-d);
    b.face(a,back?inside:color,back?mat.dressed:mat.plaster);
    b.face([...c].reverse(),back?color:inside,back?mat.plaster:mat.dressed);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.face([a[j],a[i],c[i],c[j]],inside,mat.dressed);
    }
  }
  if(mat.art)wall(0,3.659,10.65,1.562);
  else wall(0,3.84,10.65,1.92);
  for(const s of [-1,1]){
    const top=mat.art?2.878:2.94;
    wall(s*1.42,top/2,.64,top);wall(s*4.9,top/2,.84,top);
    if(mat.art)wall(s*3.11,.39,2.74,.78);
    else wall(s*3.1,.39,2.8,.78);
    for(const x of [1.23,4.64]){
      b.box(x*s,1.7,0,.26,3.42,.49,accent,mat.wood);
      for(const y of [.23,2.91])b.box(x*s,y,.03,.38,.24,.53,brass,mat.brass);
    }
    b.box(3.11*s,.79,0,3,.18,.62,oak,mat.wood);
    if(mat.art){
      const l=3.11*s-1.383,r=l+2.766,z=-.024;
      b.face([[l,.86,z],[r,.86,z],[r,2.89,z],[l,2.89,z]],0xffffff,mat.glaze);
    }
    b.box(3.11*s,1.8,0,.08,2,.2,accent,mat.wood);
    if(mat.art)b.box(3.1*s,2.4,0,2.565,.09,.189,accent,mat.wood);
    else b.box(3.11*s,2.4,0,2.9,.09,.22,accent,mat.wood);
    flowers(b,3.1*s,.78,.39,2.93);
    if(!mat.art)b.box(5.16*s,2.29,-5,.31,4.58,10,color,mat.inner);
  }
  b.box(0,3.01,.06,10.6,.29,.55,accent,mat.wood);
  wall(0,2.24,10.64,4.48,true);

  b.box(0,0,-5,10.5,.045,10,0xbc7951,mat.wood);
}
export function house(b,x,y,z,yaw,w,d,levels,seed,shop='',sideEntry=0,home){
  if(mat.art)return mat.art.house(b,x,y,z,yaw,w,d,levels,seed,shop,sideEntry,home);
  const [bright,roof,wood]=[
    walls[seed%walls.length],tiles[(seed*3+1)%tiles.length],
    shop==='clock'?pine:shop?ruby:trim[seed%trim.length]
  ];
  const style=skyline(home),{g}=style,h=levels*3.42+1.18;
  b.at(x,y,z,yaw);
  if(shop){
    frontage(b,bright,wood);
    mat.art?.shopTrim(b,shop==='cafe');
    for(const s of [-1,1]){
      b.box(0,(h+4.42)/2,s>0?-.101:-d+.101,w,h-4.42,.202,bright);
      b.box(s*(w/2-.101),(h+4.42)/2,-d/2,.202,h-4.42,d,bright);
    }
  }else{
    b.box(0,h/2,-d+.11,w,h,.22,bright);
    for(const s of [-1,1]){
      const span=w*.5-.774;
      b.box(s*(.774+span/2),h/2,-.113,span,h,.226,bright);
      b.box(s*(.774+span/2),.39,-.061,span,.89,.317,0x94705b,mat.stone);
      b.box(.793*s,1.45,.087,.138,2.89,.295,wood,mat.wood);
      const u=s*(w/2-.106);
      if(sideEntry!==s)b.box(u,h/2,-d/2,.212,h,d,bright);
      else{
        b.box(u,h*.5,-d+.227,.212,h,.454,bright);
        b.box(u,h*.5,1.012-d*.5,.212,h,d-2.024,bright);
        b.box(u,(2.84+h)/2,-d+1.24,.212,h-2.84,1.589,bright);
      }
    }
    b.box(0,(h+2.83)*.5,-.113,1.55,h-2.83,.226,bright);
    b.box(0,2.91,.078,1.932,.167,.39,wood,mat.wood);
    block(b,0,3.03,.081,2.07,.106,.52,limestone,.019);
    for(const s of [-1,1]) windowBay(b,s*w*.302,2.02,1.58,1.86,wood,false);
  }
  cladding(b,home,h,style,roof,wood,bright);
  for(const s of [-1,1]){
    b.box(s*(w*.5-.12),h/2,0,.23,h,.29,wood,mat.wood);
    for(let j=0;j<2;j++){
      const dz=(j+.5)*d/2;
      for(let k=0;k<levels;k++){
        if(s===sideEntry&&j===1&&k===0){
          // The alley stair arrives beside the house, at the back kitchen door.
          const u=s*w/2,v=1.24-d;
          for(const dir of [-1,1])b.box(u,1.42,v+dir*.788,.347,2.84,.138,wood,mat.wood);
          b.box(u,2.87,v,.37,.183,1.785,wood,mat.wood);
          continue;
        }
        b.box(s*(w/2+.025),2.23+k*3.43,-dz,.14,1.76,1.48,wood);
        b.box(s*(w/2+.106),2.23+k*3.43,-dz,.05,1.48,1.22,0xffc279,mat.pane??mat.lit);
        b.box(s*(w/2+.15),2.23+k*3.43,-dz,.045,1.57,.11,wood);
        if(shop||seed===15||seed===16||seed===5)mat.art?.shutters(b,s*(w/2+.09),2.23+k*3.43,-dz,s,wood);
      }
    }
  }
  if(!style.hip&&!style.stepped){
    const face=new T.Shape();
    face.moveTo(-w/2,0);face.lineTo(w/2,0);face.lineTo(0,g);face.closePath();
    const geo=new T.ExtrudeGeometry(face,{depth:d,bevelEnabled:false});
    b.part(geo,mat.plaster??mat.plain,bright,0,h,-d,1,1,1,null,[.33,.33]);
    b.box(0,h+g*.46,.12,.24,g*.94,.21,wood,mat.wood);
    for(const s of [-1,1])b.box(s*w*.26,h+g*.232,.126,.15,g*.45,.19,wood,mat.wood);
    b.cyl(0,h+g*.355,.21,.83,.83,.19,wood,mat.wood,16,[PI/2,0,0]);
    b.cyl(0,h+g*.355,.32,.6,.6,.12,0xffd181,mat.pane??mat.lit,16,[PI/2,0,0]);
    for(const k of [0,PI/2])b.box(0,h+g*.355,.41,.075,1.3,.11,wood,mat.wood,[0,0,k]);
  }
  for(let j=1;j<=levels;j++){
    flooring(b,home,j);
    if(j===levels)break;
    for(const dir of [-1,0,1]){
      if(shop==='clock'&&j===1&&dir===0)continue;
      windowBay(b,dir*w*.307,j*3.42+2.73,1.31,1.85,wood,(shop||seed%5===0)&&j===1);
    }
  }
  for(const s of [-1,1]){
    for(let level=0;level<levels;level++){
      const height=2.24+level*3.42;
      b.box(s*w*.23,height,-d-.11,1.59,1.98,.24,wood,mat.wood);
      b.box(s*w*.23,height,-d-.25,1.28,1.72,.08,0xffcb73,mat.pane??mat.lit);
      b.box(s*w*.23,height,-d-.33,.084,1.81,.09,wood);
      b.box(s*w*.23,height+.24,-d-.33,1.35,.099,.09,wood);
    }
  }
  const flue=flueStack(b,home,style,h);
  if(shop||seed===8){
    if(!shop)for(const s of [-1,1]){
      const x=s*(w/2-.25);
      b.box(x,3.11,.195,.143,1.19,.141,wood,mat.wood);
      b.beam(new T.Vector3(x,2.66,.196),new T.Vector3(x,2.93,1.69),.055,wood,mat.wood);
    }
    for(let i=0;i<19;i++){
      const u=(i-9)*w/19, c=i%2?cream:wood;
      b.box(u,3.66,.87,w/19+.002,.13,2.07,c,mat.outdoor,[.36,0,0]);
      b.box(u,3.16,1.82,w/19+.002,.35,.1,c);
      b.oval(u,3.01,1.82,w/38,.135,.06,c,mat.plain,null,6);
    }
  }
  b.at();
  return flue;
}
export function dial(b,x,y,z,r,accent=ink){
  if(mat.art)return mat.art.dial(b,x,y,z,r,accent);
  const disc=(depth,scale,tint,m)=>b.cyl(x,y,z+r*depth,r*scale,r*scale,r*.075,tint,m,36,[PI/2,0,0]);
  disc(0,1,brass,mat.brass);disc(.05,.92,accent,mat.plain);disc(.09,.8,0xffe2ab,mat.lit);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    b.box(x+Math.sin(a)*r*.664,y+Math.cos(a)*r*.664,z+r*.138,r*(j%3?.045:.089),r*.16,r*.025,ink,mat.plain,[0,0,-a]);
  }
  for(const [angle,len] of [[-.98,.47],[.86,.625]]){
    b.box(x+r*Math.sin(angle)*len*.5,y+r*Math.cos(angle)*len*.5,z+r*.17,r*.062,len*r,.05,ink,mat.plain,[0,0,-angle]);
  }
  disc(.199,.105,brass,mat.brass);
}
export function bellTower(parent,x,y,z){
  const b=new Batch();
  b.at(x,y,z);
  b.box(0,12.601,0,7.4,18.798,7.4,0xffdcac,mat.stone);
  for(const s of [-1,1]){
    b.box(s*3.741,.271,0,.912,3.662,8.368,0xdfb580,mat.stone);
    b.box(s*2.349,.271,3.784,2.195,3.662,.721,0xdfb580,mat.stone);
    b.box(s*3.499,2.538,0,.412,1.52,7.44,0xffdcac,mat.stone);
    b.box(s*3.799,2.122,0,.931,.271,8.508,0xdfb580,mat.stone);
    b.box(s*3.859,2.34,0,.843,.182,8.587,ink);
    b.box(0,2.122,3.948*s,7.71,.278,.637,0xdfb580,mat.stone);
    b.box(0,2.34,3.948*s,7.82,.184,.703,ink);
    b.box(0,2.427,3.456*s,7.37,1.739,.497,0xffdcac,mat.stone);
  }
  b.box(0,.311,-3.781,7.47,3.742,.732,0xdfb580,mat.stone);
  b.box(0,1.866,3.73,2.79,.994,.612,0xdfb580,mat.stone);
  for(const [level,w,h] of [[3.72,7.81,.36],[12.97,8.1,.67],[14.14,8.43,.48],[21.54,8.6,.85]]){
    b.box(0,level,0,w,h,w,0xdfb580,mat.stone);
    b.box(0,level+h*.5+.06,0,w+.11,.19,w+.11,ink);
  }
  // A portal through the plinth at the top landing. The arched fanlight,
  // timber leaves and lower frame sit forward of the projecting belt course.
  const entry=-1.56;

  for(const [r,front,c,m] of [[1.31,4.325,ink,mat.wood],[1.093,4.425,0xffcd87,mat.pane??mat.lit]]){
    const fan=[];
    for(let i=0;i<=24;i++)fan.push([r*Math.cos(PI*i/24),entry+2.91+r*Math.sin(PI*i/24),front]);
    b.face(fan,c,m);
  }
  archRing(b,{x:0,spring:entry+2.91,half:1.261,rise:1.261,depth:.38,count:17},4.118,4.564);
  for(let k=-5;k<=5;k++){
    const a=k*PI/11;
    if(k%2===0)b.beam(new T.Vector3(0,entry+2.92,4.48),
      new T.Vector3(1.14*Math.sin(a),entry+2.92+1.14*Math.cos(a),4.48),.037,ink,mat.wood);
  }
  for(const s of [-1,1]){
    b.box(s*1.45,entry+1.45,4.34,.37,2.93,.4,cream,mat.stone);
    for(const h of [.16,2.83])b.box(s*1.45,entry+h,4.35,.511,.266,.519,cream,mat.stone);
  }
  b.box(0,entry+2.91,4.49,2.62,.123,.176,brass,mat.brass);
  for(let j=0;j<4;j++){
    b.at(x,y,z,PI*j/2);
    for(const s of [-1,1]){
      b.box(3.48*s,11,3.64,.51,21.9,.43,cream,mat.stone);
      if(mat.art)continue;
      b.box(1.22*s,9.55,3.71,1.37,4.69,.16,pine,mat.wood);
      b.oval(1.22*s,11.85,3.73,.69,.69,.085,pine);
      for(let k=0;k<9;k++)b.box(1.22*s,7.49+k*.48,3.88,1.4,.132,.35,0x367173);
    }
    mat.art?.belfry(b);
    dial(b,0,17.79,3.83,2.82,pine);
  }
  b.at(x,y,z);
  crown.indices.forEach((list,i)=>{
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(crown.vertices,3));
    mesh.setIndex(list);const flat=mesh.toNonIndexed();flat.computeVertexNormals();
    b.part(flat,[mat.outdoor,mat.plain,mat.brass,mat.lit][i],crown.colors[i],0,21.92,0);
  });
  b.build(parent);
}
