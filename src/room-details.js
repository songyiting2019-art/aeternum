import {T,PI,mat,V,random} from './atelier.js';
import {tapestry} from './house-motifs.js';
import {jar,bread} from './trades.js';

const walnut=0x53291b,oak=0xa96b3e,brass=0xe0ac50,ivory=0xffdfac;
const bloom=0xffc364,emerald=0x19594d;
const wheel=new T.TorusGeometry(1,.063,7,27);
// A warm pool under the pendant, and small, shielded lights for the
// alcoves. Only the room the visitor occupies uses a moving point light.
function bracket(b,x,y,z,shade,i){
  b.box(x,y,z+.027,.144,.412,.103,walnut,mat.wood,null,.024);
  b.cyl(x,y,z+.084,.097,.097,.063,brass,mat.brass,12,[PI/2,0,0]);
  b.beam(new V(x,y,z+.103),new V(x,y-.103,z+.31),.027,brass,mat.brass);
  b.cyl(x,y+.057,z+.314,.022,.028,.341,brass,mat.brass);
  b.cyl(x,y+.253,z+.314,.119,.197,.274,bloom,mat.lit,i%2?8:15);
  b.cyl(x,y+.121,z+.314,.203,.22,.048,shade,mat.wood,14);
  b.cyl(x,y+.389,z+.314,.141,.144,.021,brass,mat.brass,14);
  b.oval(x,y+.445,z+.316,.038,.079,.038,brass,mat.brass);
}
function rail(b,w,h,c){
  b.box(0,h,.081,w,.101,.155,walnut,mat.wood);
  for(const s of [-1,1]){
    b.box(0,h+s*.061,.092,w-.029,.034,.124,c,mat.wood);
    b.oval(s*w*.485,h,.168,.058,.059,.041,brass,mat.brass);
  }
}
function starChart(b,i){
  const blue=0x243151;
  b.box(0,0,0,1.796,2.856,.049,blue,mat.wood);
  for(const h of [-1.385,1.385])rail(b,1.935,h,brass);
  for(const r of [.263,.411,.607,.764])b.part(wheel,mat.brass,0xc49353,0,.187,.045,r,r,.25);
  const rnd=random(481+i*117);
  for(let j=0;j<52;j++){
    const x=(rnd()-.5)*1.704,y=(rnd()-.5)*2.486,r=rnd()**3*.022+.009;
    b.oval(x,y,.078,r,r,.011,j%4?ivory:bloom,j%4?mat.brass:mat.lit,null,6);
  }
  for(let j=0;j<12;j++){
    const x=.702*Math.sin(j*PI/6),y=.187+.702*Math.cos(j*PI/6);
    b.box(x,y,.091,.054,.054,.016,ivory,mat.brass,[0,0,PI/4]);
  }
}
function flags(b,width,y,c,i){
  const n=9+(i%3)*2;
  const point=t=>new V(width*(t-.5),y-.458*Math.sin(t*PI),.169);
  for(let k=0;k<n;k++){
    const a=point(k/n),d=point((k+1)/n),p=a.clone().lerp(d,.5);
    b.beam(a,d,.014,ivory,mat.wood,5);
    p.y-=k%2?.351:.291;
    b.face([a.toArray(),p.toArray(),d.toArray()],[c,0xb13f33,0x326963,ivory][(i+k)%4],mat.plain);
    if(k%2===0)b.oval(d.x,d.y-.039,d.z,.057,.076,.057,bloom,mat.lit);
  }
}
function brassRails(b,y,c,job,i){
  rail(b,2.066,y,c);
  for(let j=-2;j<=2;j++){
    const x=j*.336;
    b.cyl(x,y-.113,.123,.024,.024,.209,brass,mat.brass,6);
    if(job==='tea'||job==='supper'||job==='jam'){
      b.cyl(x,y-.246,.173,.103,.103,.108,j%2?brass:oak,mat.brass,11,[PI/2,0,0]);
      b.cyl(x,y-.251,.232,.079,.079,.035,0x96613b,mat.brass,11,[PI/2,0,0]);
    }else{
      b.box(x,y-.256,.164,.099,.229+.126*Math.sin(j*13+i),.064,j%2?c:oak,mat.wood,[0,0,j*.061]);
      b.box(x,y-.382,.17,.093,.041,.058,brass,mat.brass);
    }
  }
}
function travelCase(b,c,x,y,z){
  b.box(x,y+.198,z,1.119,.396,.639,0x955127,mat.wood,null,.067);
  b.box(x,y+.24,z,1.14,.043,.663,c,mat.wood);
  for(const s of [-1,1]){
    b.box(x+s*.396,y+.202,z,.079,.419,.65,walnut,mat.wood);
    b.box(x+s*.398,y+.206,z+.331,.094,.102,.029,brass,mat.brass);
    b.box(x+s*.127,y+.187,z+.353,.041,.054,.096,brass,mat.brass);
  }
  b.box(x,y+.187,z+.397,.275,.039,.034,walnut,mat.wood);
  mat.art?.footshade(b,x,y,z,1.483,.978);
}
function knickknacks(b,c,job,i,upper){
  const y=upper?2.033:2.512;
  b.box(0,y,.081,1.629,.091,.301,oak,mat.wood);
  b.box(0,y-.053,.181,1.637,.031,.139,brass,mat.brass);
  for(const s of [-1,1])b.box(s*.66,y-.134,.044,.076,.21,.14,c,mat.wood);
  if(job==='draft'){
    for(let k=-3;k<=3;k++){
      const x=k*.181,h=.334+.087*Math.sin(k+i);
      b.cyl(x,y+.053+h*.5,.115,.069,.071,h,k%2?ivory:0xeeac73,mat.plain,8);
      b.cyl(x,y+h*.6,.115,.077,.077,.036,0x8f2925,mat.plain,8);
    }
  }else for(let k=-2;k<=2;k++){
    if(job==='supper'&&k%2)bread(b,k*.348,y+.048,.115,i+k);
    else jar(b,k*.296,y+.049,.112,.279+.088*Math.sin(i+k),i+3+k,true);
  }
}
export function ornament(b,h,k,i,y,c){
  const {d,w,rooms,stair}=h;
  const upper=k>0,job=rooms[k],ceiling=upper?3.216:4.438;
  const back=-d+.331;
  b.at(0,y,back);
  const pass=h.wing&&!k;
  if(['stars','map'].includes(job)){
    b.at(0,y+(k?1.611:1.852),back+.039);
    starChart(b,i);b.at(0,y,back);
  }else if(['ink','clay','herbal','jam','scent','draft','glass','honey'].includes(job)){
    knickknacks(b,c,job,i,upper);
  }else if(['supper','tea','wood','wash','oar','cider'].includes(job)){
    brassRails(b,upper?2.381:2.657,c,job,i);
  }else if(['twin','sleep'].includes(job)){
    tapestry(b,rooms[0],c);
    rail(b,1.698,2.515,goldTone(i));rail(b,1.698,1.393,goldTone(i));
  }
  if(['toys','nursery','sail','ship','music','art','bread','tailor','hat','light','net'].includes(job))
    flags(b,w-1.074,ceiling-.327,c,i);
  for(const s of [-1,1]){
    const x=s*(w*.239+.993);
    if(h.levels===1||s!==stair.sign||h.shop)bracket(b,x,upper?2.312:2.854,0,c,i);
    if(!upper){
      b.box(x,2.402,.005,.097,3.872,.11,walnut,mat.wood);
      b.box(x,3.673,.025,.17,.264,.12,c,mat.wood);
      b.box(x,3.752,.037,.19,.055,.131,brass,mat.brass);
    }
    if(!pass){
      const r=h.w*.239*s;
      const sill=upper?.573:.971;
      b.box(r,sill,.083,1.549,.101,.369,oak,mat.wood);
      if(mat.art&&s===stair.sign&&h.shop)mat.art.posy(b,r,sill+.05,.193,1.422);
    }
  }
  if(job==='host'||job==='lodge'||job==='twin'||job==='post'){
    const s=stair.sign;
    b.at(-s*(w/2-1.031),y+.009,-d+2.63,-s*1.31);
    travelCase(b,c,0,0,.071);
    if(job!=='twin')travelCase(b,emerald,.084,.412,.091);
  }
}
function goldTone(i){return i%2?0xae854e:0xc9b083;}
