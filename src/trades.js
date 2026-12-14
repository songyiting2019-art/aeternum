import {T,PI,V,mat} from './atelier.js';
import {arrangement,conserve} from './look/wares.js';
import {pastry} from './look/patisserie.js';
import {cello} from './look/luthier.js';
import {boatModel} from './look/shipwright.js';
import {instrumentModel} from './look/instruments.js';
import {teddy,tailor} from './look/haberdashery.js';
import {handmill,weaver,printing,joinery} from './look/workbench.js';

const oak=0x814529,dark=0x43231e,gold=0xd8a153,paper=0xffe2af,iron=0x283837,ruby=0xa3372c;
const loop=new T.TorusGeometry(1,.075,6,26);
const ink=[0x32233a,0x396452,0xd39631,0x315268,0x9f4838,0xc08155];
const rod=(b,x,y,X,Y,z,r,c)=>b.beam(new V(x,y,z),new V(X,Y,z),r,c,mat.wood,8);

export function jar(b,x,y,z,h,i,bottle=false){
  const c=ink[i%6],m=mat.porcelain??mat.plain,w=Math.min(.157,h*(bottle?.276:.412));
  if(mat.art)return conserve(b,x,y,z,h,i,bottle,c);
  b.cyl(x,y+h*.306,z,w,w*.9,h*.612,c,m,12);
  b.cyl(x,y+h*.683,z,w*(bottle?.379:.791),w,h*.165,c,m,12);
  b.cyl(x,y+h*.825,z,w*(bottle?.402:.913),w*(bottle?.402:.924),h*.15,c,m,12);
  b.cyl(x,y+h*.941,z,w*(bottle?.456:1),w*(bottle?.46:1),h*.117,gold,mat.brass,12);
  b.cyl(x,y+h*.329,z,w*1.005,w*.979,h*.311,paper,m,12);
  b.box(x,y+h*.323,z+w,.063,h*.12,.016,ruby,m,[0,0,.785]);
}
export function bread(b,x,y,z,i){
  if(mat.art)return pastry(b,x,y,z,i);
  b.oval(x,y+.087,z,.254,.127,.145,i%2?0xca7331:0xd78a37,mat.plain,null,14);
  for(let a=-1;a<=1;a++)b.oval(x+a*.108,y+.203-Math.abs(a)*.011,z,.021,.012,.081,paper,mat.plain,[0,.42,0]);
}
function modelBoat(b,sail){
  if(mat.art)return boatModel(b,sail);
  for(let i=0;i<4;i++)b.oval(0,.132+i*.113,0,.854+i*.091,.142,.262+i*.035,[dark,ruby,paper,oak][i],mat.wood,null,20);
  b.oval(0,.54,0,1,.061,.308,dark,mat.wood,null,18);
  for(const x of [-.62,.62])b.box(x,.121,0,.093,.242,.548,oak,mat.wood);
  if(!sail){
    for(const x of [-.4,.15,.62])b.box(x,.621,0,.221,.058,.576,oak,mat.wood);
    for(const k of [-1,1]){
      rod(b,-.86,.485,.85,.882,k*.325,.026,gold);
      b.oval(.907,.895,k*.325,.194,.055,.052,oak,mat.wood,[0,0,.242]);
    }
    return;
  }
  b.cyl(-.128,1.129,0,.022,.044,1.751,oak,mat.wood);
  for(const s of [-1,1]){
    const pts=[[-.126,.7,0],[-.126,1.88,0],[s*(s===1?.906:.93),.661,0]];
    b.face(pts,s===1?paper:0xc75539,mat.sails);
  }
  b.face([[-.13,1.83,0],[-.13,2,0],[.369,1.936,0]],ruby,mat.sails);
}
function music(b,c){
  if(mat.art)return cello(b);
  for(const s of [-1,1]){
    b.oval(s*.108,.391,0,.292,.308,.134,c,mat.wood,null,16);
    b.oval(s*.1,.863,0,.221,.26,.12,c,mat.wood,null,16);
    b.oval(s*.154,.501,.122,.026,.098,.021,dark,mat.wood,[0,0,-s*.194]);
    for(const y of [1.653,1.802])b.oval(s*.095,y,0,.06,.026,.036,gold,mat.brass);
  }
  b.oval(0,.682,0,.264,.311,.13,oak,mat.wood);
  b.box(0,1.29,.079,.126,1.12,.124,dark,mat.wood);
  b.oval(0,1.92,.053,.108,.117,.099,c,mat.wood);
  b.box(0,.472,.145,.202,.048,.07,paper,mat.wood);
  b.box(0,.249,.14,.113,.219,.093,dark,mat.wood);
  for(let k=-1.5;k<=1.5;k++)b.box(.026*k,.961,.172,.007,1.303,.012,gold,mat.brass);
  rod(b,.469,.014,.845,1.73,0,.023,dark);
  rod(b,.489,.014,.865,1.73,.018,.008,paper);
  for(const s of [-1,1])b.box(s*.232,.074,0,.136,.148,.568,oak,mat.wood);
}
function instrument(b,job,c){
  if(mat.art)return instrumentModel(b,job,c);
  if(job==='stars'){
    for(const s of [-1,1])rod(b,.025,1.115,s*.617,0,0,.048,oak);
    b.beam(new V(.025,1.115,0),new V(-.049,0,-.328),.043,oak,mat.wood);
    b.cyl(0,1.233,0,.172,.118,1.86,gold,mat.brass,18,[0,0,1.133]);
    for(const x of [-.8,-.573,.317,.723]){
      const w=x>0?.149:.189;
      b.cyl(x,1.233-.47*x,0,w,w,.099,dark,mat.brass,16,[0,0,1.133]);
    }
    b.oval(0,1.066,.141,.123,.122,.06,c,mat.brass);
  }else if(job==='map'){
    b.cyl(0,.139,0,.112,.436,.278,oak,mat.wood,18);
    b.oval(0,.916,0,.569,.569,.569,0x226272,mat.plain,null,24);
    b.part(loop,mat.brass,gold,0,.916,0,.677,.677,.677,[0,0,.49]);
    b.part(loop,mat.brass,gold,0,.916,0,.59,.59,.59,[1.56,0,.49]);
    for(let i=0;i<21;i++){
      const u=i*2.154,v=i*3.878,r=.544*Math.cos(v);
      b.oval(r*Math.sin(u),.916+.544*Math.sin(v),r*Math.cos(u),.135,.082,.094,0xbd8a43,mat.plain,[v,u,u]);
    }
  }else if(job==='signal'||job==='light'){
    for(let i=-1;i<=1;i++){
      const x=i*.648,height=1.427-(i+1)*.278;
      b.cyl(x,height*.5,0,.03,.06,height,iron,mat.brass,10);
      b.cyl(x,.081,0,.148,.252,.162,iron,mat.brass,14);
      b.cyl(x,height,0,.229,.185,.437,job==='signal'?[0xff4932,0xffbc39,0x7bf6bf][i+1]:0xffd184,mat.lit,8);
      b.cyl(x,height-.244,0,.224,.133,.112,c,mat.brass,8);
      b.cyl(x,height+.327,0,.048,.328,.237,c,mat.brass,8);
      b.part(loop,mat.brass,gold,x,height+.466,0,.089,.089,.089);
      for(const s of [-1,1])rod(b,x+s*.161,height-.217,x+s*.214,height+.217,.091,.018,dark);
    }
  }
}
function mill(b,job,c){
  if(job==='grain'||job==='roast'){
    if(mat.art)return handmill(b,job==='grain',c);
    for(const x of [-.51,.51])b.box(x,.462,0,.149,.919,.486,dark,mat.wood);
    const stone=job==='grain';
    b.cyl(0,.748,0,.639,.639,.624,stone?0xb7a07b:0x9d5831,stone?mat.inner:mat.brass,24,[PI/2,0,0]);
    for(const z of [.34,.356])b.cyl(0,.748,z,z===.34?.452:.218,z===.34?.452:.218,.045,z===.34?oak:dark,mat.wood,24,[PI/2,0,0]);
    rod(b,0,.748,.192,.948,.398,.042,gold);
    b.cyl(.192,.948,.42,.063,.063,.183,dark,mat.wood,10,[PI/2,0,0]);
    b.cyl(0,1.556,0,.478,.187,.461,c,mat.brass,8);
    return;
  }
  for(const s of [-1,1]){
    b.box(.752*s,.755,0,.159,1.51,.26,oak,mat.wood);
    b.box(.752*s,.073,0,.226,.146,.702,dark,mat.wood);
    b.box(0,.814+s*.605,0,1.89,.143,.331,oak,mat.wood);
  }
  if(['sail','net','loom'].includes(job)){
    if(mat.art)return weaver(b,job,c);
    for(let i=-9;i<=9;i++){
      rod(b,i*.071,.217,i*.071,1.448,0,.01,paper);
      if(i<9)rod(b,-.721,.763+i*.062,.721,.763+i*.062,.022,.009,gold);
    }
    if(job!=='net'){
      b.box(0,.651,.038,1.357,.89,.021,job==='sail'?paper:c);
      for(let j=0;j<5;j++)b.box(0,.283+j*.063,.057,1.331,.021,.012,gold);
      for(let i=-2;i<=2;i++)b.box(i*.232,.78,.061,.127,.127,.018,job==='sail'?ruby:paper,mat.plain,[0,0,.785]);
    }
    b.cyl(0,.24,.19,.107,.107,1.82,c,mat.wood,12,[0,0,PI/2]);
  }else{
    b.cyl(0,1.216,0,.063,.063,1.154,iron,mat.brass,10);
    b.box(0,.699,0,1.202,.184,.715,iron,mat.brass);
    b.box(0,.36,.063,1.292,.122,.796,dark,mat.wood);
    b.box(0,.444,.204,.979,.043,.561,paper);
    b.box(0,1.687,0,1.284,.081,.084,gold,mat.brass);
    for(const s of [-1,1])b.oval(s*.611,1.687,0,.093,.093,.093,oak,mat.wood);
    if(mat.art)printing(b);
  }
}
function wearer(b,job,c){
  if(mat.art)return tailor(b,job,c);
  for(const i of job==='tailor'?[0]:[-1,1]){
    const x=.445*i,y=1.163-i*.22;
    b.cyl(x,y*.5,0,.039,.051,y,oak,mat.wood);
    b.cyl(x,.061,0,.119,.277,.122,dark,mat.wood,12);
    if(!i){
      b.oval(0,.894,0,.317,.511,.189,paper,mat.plain);
      b.oval(0,1.202,0,.402,.231,.192,paper,mat.plain);
      b.cyl(0,.584,0,.239,.508,.582,c,mat.plain,18);
      b.cyl(0,.889,0,.266,.259,.094,gold,mat.brass,18);
      b.cyl(0,1.446,0,.104,.147,.225,oak,mat.wood);
      for(let k=1;k<=4;k++)b.oval(0,.89+k*.099,.192,.026,.026,.022,gold,mat.brass);
    }else{
      b.cyl(x,y,0,.439,.457,.054,i>0?c:dark,mat.plain,22);
      b.cyl(x,y+.159,0,.239,.266,i>0?.328:.467,i>0?c:dark,mat.plain,22);
      b.cyl(x,y+.093,0,.273,.273,.104,i>0?paper:ruby,mat.plain,22);
      b.oval(x+.14,y+.121,.245,.09,.091,.073,0xffb42d,mat.plain);
    }
  }
}
export function bouquet(b,x,y,z,i){
  if(mat.art)return arrangement(b,x,y,z,i);
  b.cyl(x,y+.214,z,.222,.153,.428,ink[i%6],mat.porcelain??mat.plain,12);
  b.cyl(x,y+.417,z,.235,.239,.071,gold,mat.brass,12);
  for(let k=0;k<9;k++){
    const a=k*2.431,r=.041*k,xx=x+r*Math.sin(a),zz=z+r*Math.cos(a),yy=y+1.146-.042*k;
    b.beam(new V(x,y+.404,z),new V(xx,yy,zz),.015,0x37582b,mat.plain);
    b.oval((xx+x)*.5,yy-.176,(zz+z)*.5,.061,.202,.069,0x587941,mat.plain,[.59,a,0]);
    b.oval(xx,yy,zz,.121,.126,.127,[0xc54038,0xdf803a,0xffdc97,0xd28190][(k+i)%4],mat.plain);
  }
}
export function bear(b,x,y,z,c){
  b.oval(x,y+.311,z,.242,.31,.189,c,mat.plain);
  b.oval(x,y+.623,z,.248,.219,.217,c,mat.plain);
  b.oval(x,y+.56,z+.161,.143,.102,.118,paper,mat.plain);
  b.oval(x,y+.606,z+.264,.048,.036,.043,dark,mat.plain);
  for(const s of [-1,1]){
    b.oval(x+s*.189,y+.786,z,.109,.102,.077,c,mat.plain);
    b.oval(x+s*.238,y+.373,z,.077,.166,.089,c,mat.plain,[0,0,s*.56]);
    b.oval(x+s*.087,y+.67,z+.19,.026,.026,.024,dark,mat.plain);
    b.oval(x+s*.153,y+.119,z+.122,.129,.113,.153,c,mat.plain);
  }
  if(mat.art)teddy(b,x,y,z,c);
  else b.box(x,y+.415,z+.206,.267,.103,.056,ruby);
}
export function exhibit(b,job,c,i){
  if(['ship','oar'].includes(job))modelBoat(b,job==='ship');
  else if(job==='music')music(b,0xb36a31);
  else if(['map','light','signal','stars'].includes(job))instrument(b,job,c);
  else if(['roast','grain','net','sail','loom','press'].includes(job))mill(b,job,c);
  else if(['hat','tailor'].includes(job))wearer(b,job,c);
  else if(['floral','sunroom'].includes(job)){
    for(let k=-1;k<=1;k++)bouquet(b,k*.691,0,k===0?-.144:.094,i+k+1);
  }else if(['toys','nursery'].includes(job)){
    for(let k=-1;k<=1;k++)bear(b,k*.632,0,k===0?.183:0,[oak,0xce9452,0x805943][k+1]);
  }else if(job==='bread'){
    for(let k=0;k<3;k++){
      b.box(0,.029+k*.424,0,2.036,.058,.833,oak,mat.wood);
      for(let j=-1;j<=1;j++)for(const s of [-1,1])bread(b,j*.617,.068+k*.424,.18*s,k+j);
    }
    for(const s of [-1,1])b.box(s*.918,.417,-.322,.104,.81,.109,oak,mat.wood);
  }else if(job==='wood'){
    if(mat.art){joinery(b);return true;}
    for(let k=0;k<6;k++)b.box((k%2-.5)*.082,.072+k*.142,0,1.46+k*.094,.138,.462,ink[k%3+2],mat.wood);
    b.box(.241,.948,0,.692,.177,.212,oak,mat.wood);
    b.box(.263,1.063,0,.123,.209,.192,iron,mat.brass,[0,0,-.44]);
    b.oval(.051,1.078,0,.094,.113,.073,dark,mat.wood);
  }else if(job==='honey'||job==='jam'||job==='herbal'||job==='scent'||job==='ink'||job==='glass'||job==='clay'){
    for(let k=-2;k<=2;k++){
      const x=k*.397,h=job==='ink'?.36:job==='clay'||job==='glass'?1.091:.722;
      jar(b,x,0,k%2?.15:-.16,h*(.916+.224*Math.sin(i+k*4.103)),job==='honey'?2:job==='jam'?4:job==='clay'?5:job==='ink'?0:i+k+3,['scent','glass','herbal'].includes(job));
    }
  }else return false;
  return true;
}
