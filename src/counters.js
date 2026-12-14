// Bespoke fitted furniture, measured from the inside of the rear wall.
// Everything below eye level stays behind the public aisle and stair entry.
import {PI,T,V,mat} from './atelier.js';
import {jar,bread,bouquet} from './trades.js';
import {fixture,counter} from './furnishings.js';
import {showcase,tart} from './look/patisserie.js';
import {garland,amphora} from './look/wares.js';
import {postal,bell} from './look/domestic.js';

const gold=0xdaa650,walnut=0x632e20,oak=0x9c5630,leaf=0x466734,cream=0xffe5bb;
const dark=0x2c2326,copper=0xad5037,green=0x205b52,blue=0x304768;
const wheel=new T.TorusGeometry(1,.079,6,22);
function resting(b,w,d){
  mat.art?.footshade(b,0,.005,0,w+.524,d+.379);
}
function bakery(b,c,i){
  resting(b,3.366,1.34);
  const w=3.137,rail=mat.art?1.569:1.497;
  counter(b,w,1.037,.85,c,true);
  for(const x of [-1.507,0,1.507]){
    b.box(x,1.333,-.427,.069,1.093,.082,oak,mat.wood);
    b.box(x,(rail+.847)/2,.491,.054,rail-.818,.051,gold,mat.brass);
    b.beam(new V(x,rail-.008,.492),new V(x,1.85,-.418),.033,gold,mat.brass,7);
  }
  // Sloping patisserie case, with an upper tier of pastries lit from behind.
  if(mat.glaze){
    b.face([[-1.514,.848,.493],[1.514,.848,.493],[1.514,rail,.493],[-1.514,rail,.493]],0xffffff,mat.glaze);
    b.face([[-1.514,rail,.493],[1.514,rail,.493],[1.514,1.853,-.426],[-1.514,1.853,-.426]],0xffffff,mat.glaze);
  }
  for(const s of [-1,1]){
    for(const j of [0,1]){
      const z=.227-j*.454,y=.873+(mat.art?.267:.334)*j;
      b.box(s*.761,y,z,1.428,.043,.416,walnut,mat.wood);
      if(j)b.box(s*.761,y-.171,z,1.392,mat.art?.299:.318,.394,c,mat.wood);
      for(let k=-1;k<=1;k++){
        const x=s*.761+.443*k;
        if(!j)bread(b,x,y+(mat.art?.022:.061),z,mat.art?(s>0?3:1+(k===0?1:0)):k+i);
        else if(mat.art)tart(b,x,y+.022,z,s>0?1:0);
        else{
          b.cyl(x,y+.118,z,.169,.149,.177,cream,mat.porcelain??mat.plain,12);
          b.cyl(x,y+.162,z,.172,.172,.043,s<0?0xb03932:walnut,mat.plain,12);
          b.oval(x,y+.234,z,.062,.051,.055,0x9c2520);
          b.oval(x+.063,y+.232,z,.038,.06,.033,leaf,mat.plain,[0,0,-.822]);
        }
      }
    }
    b.box(.742*s,1.751,-.388,1.441,.049,.072,0xffd49a,mat.lit);
  }
  b.box(0,rail,.491,w,.065,.06,gold,mat.brass);
  b.box(0,1.853,-.423,w,.086,.096,walnut,mat.wood);
  for(let j=-4;j<=4;j++){
    const x=.368*j,col=j%2?cream:copper;
    b.box(x,2.883,-.329,.365,.069,.844,col,mat.plain,[.206,0,0]);
    b.box(x,2.753,.073,.365,.186,.058,col);
    b.oval(x,2.657,.073,.182,.131,.029,col);
  }
  for(const s of [-1,1])b.box(s*1.553,2.315,-.54,.072,1.379,.068,oak,mat.wood);
  if(mat.art)showcase(b,c);
}
function reception(b,c,job,i){
  const post=job==='post',w=post?2.54:job==='lodge'?2.928:2.525;
  resting(b,w,1.262);
  const base=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeTranslation(0,0,-.346));
  fixture(b,job,c,i,'shelf');
  b.basis.copy(base).multiply(new T.Matrix4().makeTranslation(0,0,.444));
  counter(b,w,.676,1.124,post?0x832d25:c,true);
  for(const s of [-1,1]){
    b.box(s*(w/2-.137),.577,.281,.123,.863,.165,walnut,mat.wood);
    b.box(s*(w/2-.137),.563,.372,.035,.67,.033,gold,mat.brass);
  }
  if(post){
    for(let j=0;j<3;j++){
      const dx=-.741+.12*j,dy=1.223+j*.207;
      b.box(dx,dy,0,.627-j*.082,.198,.451,0xc99458,mat.plain,null,.021);
      b.box(dx,dy,0,.052,.211,.463,cream);
      b.box(dx,dy,0,.632-j*.082,.214,.046,cream);
    }
    b.box(.634,1.177,0,.534,.11,.443,green,mat.wood);
    b.cyl(.634,1.419,0,.184,.192,.278,gold,mat.brass,16,[PI/2,0,0]);
    b.cyl(.634,1.419,.146,.153,.153,.032,cream,mat.plain,16,[PI/2,0,0]);
    b.box(.614,1.467,.171,.022,.121,.023,dark,mat.wood,[0,0,.388]);
    b.cyl(.634,1.626,0,.297,.146,.121,gold,mat.brass,16);
    if(mat.art)postal(b);
    b.basis.copy(base);
    return;
  }
  b.box(-.112,1.155,0,.71,.057,.47,walnut,mat.wood);
  for(const s of [-1,1]){
    b.box(-.112+s*.151,1.194,.004,.301,.067,.427,cream,mat.plain,[0,0,s*.121]);
    for(let j=-1;j<=2;j++)b.box(-.112+s*.148,1.232,j*.059,.195,.008,.01,oak,mat.plain,[0,0,s*.121]);
  }
  if(mat.art)bell(b,.578,1.126,0,1);
  else{
    b.cyl(.578,1.171,0,.172,.187,.086,walnut,mat.wood);
    b.oval(.578,1.242,0,.145,.113,.145,gold,mat.brass);
    b.cyl(.578,1.381,0,.043,.023,.081,gold,mat.brass);
  }
  if(job==='lodge')bouquet(b,-1.101,1.13,-.03,i);
  else{
    jar(b,-.812,1.127,-.03,.263,i);
    b.cyl(-.875,1.557,-.03,.012,.024,.37,gold,mat.brass,8,[0,0,.351]);
    b.oval(-.954,1.784,-.03,.046,.16,.038,cream,mat.plain,[0,0,.351]);
  }
  b.basis.copy(base);
}
function cider(b,c,i){
  resting(b,3.117,1.057);
  for(const x of [-1.219,1.236]){
    b.box(x,1.193,-.37,.164,2.382,.212,walnut,mat.wood);
    for(const y of [.162,1.229,2.326])b.box(x,y,-.378,.211,.086,.237,gold,mat.brass);
  }
  for(const row of [0,1]){
    const y=.793+row*.999;
    b.box(0,y-.524,0,2.85,.149,.933,oak,mat.wood);
    for(const s of [-1,1]){
      const x=s*.572;
      for(const z of [-.352,.351]){
        b.cyl(x,y,z*.5,.436,.498,.361,oak,mat.wood,18,[PI/2*Math.sign(z),0,0]);
        b.cyl(x,y,z,.461,.461,.062,dark,mat.brass,18,[PI/2,0,0]);
      }
      b.cyl(x,y,.388,.402,.402,.053,row?c:walnut,mat.wood,18,[PI/2,0,0]);
      b.part(wheel,mat.brass,gold,x,y,.417,.382,.382,.281);
      b.cyl(x,y-.165,.488,.053,.049,.196,gold,mat.brass,10,[PI/2,0,0]);
      b.cyl(x,y-.184,.566,.042,.041,.144,gold,mat.brass,10);
      b.box(x,y-.083,.571,.173,.049,.052,walnut,mat.wood);
    }
  }
  for(let j=-2;j<=2;j++)jar(b,j*.373,2.343,-.183,.494,i+3,true);
  b.box(0,2.286,-.154,2.471,.103,.481,oak,mat.wood);
}
function pottery(b,c,i){
  const clay=0xc06a3c;
  resting(b,2.94,1.244);
  b.cyl(-.72,.237,.204,.218,.493,.48,walnut,mat.wood,18);
  b.cyl(-.72,.512,.204,.564,.544,.084,dark,mat.brass,24);
  b.cyl(-.72,.733,.204,.102,.114,.432,gold,mat.brass,12);
  b.cyl(-.72,.957,.204,.479,.474,.106,oak,mat.wood,20);
  const profile=[.201,.271,.337,.365,.337,.303,.234,.152,.144,.189];
  if(mat.art)amphora(b,-.72,1.058,.204,clay,c);
  else for(let j=1;j<profile.length;j++)
    b.cyl(-.72,.958+j*.093,.204,profile[j],profile[j-1],.094,clay,mat.plain,22);
  if(!mat.art)b.cyl(-.72,1.846,.204,.147,.146,.012,dark,mat.plain,22);
  for(const x of [.151,1.339])b.box(x,1.081,-.174,.098,2.16,.514,walnut,mat.wood);
  for(let j=0;j<4;j++){
    b.box(.745,.139+.65*j,-.174,1.348,.089,.644,oak,mat.wood);
    if(j<3)for(const s of [-1,1])jar(b,.746+.236*s,.181+.65*j,-.129,.41+j*.043,i+s+j);
  }
}
function winterGarden(b,c,i){
  const r=i%2?-1:1;
  resting(b,2.77,1.182);
  for(const s of [-1,1]){
    const x=s*1.134;
    b.box(x,1.204,-.349,.107,2.384,.122,green,mat.wood);
    b.oval(x,2.447,-.347,.099,.128,.092,gold,mat.brass);
    for(let j=0;j<5;j++){
      const h=.961+j*.335;
      b.beam(new V(x,h,-.349),new V(0,h+.264,-.35),.024,oak,mat.wood);
    }
  }
  for(let j=0;j<3;j++){
    const x=(j-1)*.839*r,h=.221+j*.436;
    for(const s of [-1,1])b.box(x+s*.296,h*.5,-.114,.076,h,.526,oak,mat.wood);
    b.box(x,h,-.14,.813,.089,.592,c,mat.wood);
    bouquet(b,x,h+.047,-.104,i+j);
  }
  if(mat.art)return garland(b,i);
  for(let k=0;k<12;k++){
    const x=(k*.185-1.04),y=2.355+.14*Math.cos(k*.594+i);
    b.oval(x,y,-.28,.078,.238,.072,k%2?leaf:0x739845,mat.plain,[.34,0,Math.sin(k*1.32)]);
    if(k%3===0)b.oval(x,y,-.221,.124,.128,.109,i%2?0xc95047:0xffc351);
  }
}
export function fitted(b,h,k,y,c,i){
  const job=h.rooms[k],{d,stair:{sign}}=h;
  const at=(dx,z)=>b.at(dx,y,-d+z);
  if(job==='bread'){at(.567,1.145);bakery(b,c,i);}
  else if(['host','post','lodge'].includes(job)){
    at(job==='post'?0:-.832*sign,job==='post'?1.062:1.027);reception(b,c,job,i);
  }else if(job==='cider'){at(.648,1.146);cider(b,c,i);}
  else if(job==='clay'){at(.676,1.121);pottery(b,c,i);}
  else if(job==='floral'||job==='sunroom'&&h.index===30){
    at(-sign*.58,1.163);winterGarden(b,c,i);
  }else return false;
  return true;
}
