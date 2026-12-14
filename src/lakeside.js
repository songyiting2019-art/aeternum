import {willow} from './look/willow.js';
import {tackle} from './tackle.js';
import {V,PI,TAU,T,Batch,mat} from './atelier.js';
import {decks,deckLights} from './districts.js';
import {stone,limestone,tints,ashlar,block,course,dressed,tread} from './cutstone.js';
import {balustrade} from './ironwork.js';
import {lamp} from './castle.js';
import {flowerBed} from './flower-bed.js';

const oak=0x6f3920,cedar=0xaa6539,iron=0x25383a,gilt=0xd6a456,teal=0x1d5452,rope=0xc9a574;
function bench(b,x,z,angle,wide,c){
  const save=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,0,z));
  for(const s of [-1,1]){
    const u=s*wide*.386;
    for(const k of [-1,1])b.box(u,.251,k*.249,.139,.522,.137,c,mat.wood,null,.011);
    b.box(u,.743,-.304,.142,.947,.117,c,mat.wood,[-.126,0,0]);
    b.box(u,.682,.015,.084,.059,.688,gilt,mat.brass);
  }
  for(let k=0;k<4;k++){
    b.box(0,.534,(k-1.5)*.179,wide,.094,.167,cedar,mat.wood,null,.017);
    if(k<3)b.box(0,.773+k*.164,-.324-.024*k,wide,.149,.087,cedar,mat.wood,[-.126,0,0],.021);
  }
  b.basis.copy(save);
}
function cord(b,p,q,weight,thick=.034){
  let a=p;
  for(let k=1;k<=10;k++){
    const t=k*.1,v=p.clone().lerp(q,t);
    v.y-=4*t*(1-t)*weight;
    b.beam(a,v,thick,rope,mat.wood,7);
    a=v;
  }
}
function mooring(b,x,z){
  b.cyl(x,-1.747,z,.151,.196,5.474,oak,mat.wood,11);
  for(const h of [-.051,.814,.961])b.cyl(x,h,z,.174,.183,.11,h>.91?gilt:iron,mat.brass,11);
  for(let k=0;k<4;k++)b.cyl(x,.335+k*.065,z,.174,.174,.059,rope,mat.wood,12);
}
function fishing(b,parent){
  const loop=new T.TorusGeometry(.276,.027,5,18);
  for(let k=0;k<6;k++)b.part(loop,mat.wood,rope,-4.423,.037+k*.048,5.153,1+k*.034,1+k*.034,1,[PI/2,0,.19*k]);
  b.box(4.932,.418,5.799,1.042,.836,.862,teal,mat.wood,null,.051);
  for(let k=0;k<6;k++)b.box(4.932,.082+k*.146,5.799,1.059,.119,.911,cedar,mat.wood);
  for(const s of [-1,1])b.box(4.932+s*.341,.452,5.799,.092,.9,.956,iron,mat.brass);
  b.cyl(4.507,.228,6.947,.277,.193,.46,iron,mat.brass,14);
  b.cyl(4.507,.472,6.947,.293,.275,.055,gilt,mat.brass,14);
  b.cyl(4.507,.499,6.947,.257,.257,.019,0x4b7671,mat.plain,14);
  b.part(loop,mat.brass,iron,4.507,.445,6.947,1,1.32,1);
  return tackle(parent,b.basis);
}
function fishingDeck(b,p,parent,groundAt){
  const {x,z,y,w,d}=p;
  b.at(x,y,z);
  for(const u of [-5.36,-3.241,-1.08,1.08,3.241,5.36])b.box(u,-.281,d/2,.305,.379,d,oak,mat.wood);
  for(const v of [.289,d/2,d-.289]){
    b.box(0,-.447,v,w,.322,.344,oak,mat.wood);
    for(let u=-4.818;u<5;u+=3.212)b.cyl(u,-2.623,v,.146,.188,4.595,oak,mat.wood,10);
  }
  const n=25;
  for(let k=0;k<n;k++){
    const v=(k+.5)*d/n;
    if(mat.art)mat.art.floorboard(b,0,0,v,w,.188,d/n-.014,k);
    else b.box(0,-.094,v,w,.188,d/n-.009,[0xa4683a,0xa86945,0x925936,0xba8354][k%4],mat.wood,null,.012);
    for(const u of [-5.36,-3.24,0,3.24,5.36])b.cyl(u,.002,v,.022,.024,.012,iron,mat.brass,7);
  }
  for(const s of [-1,1]){
    let a;
    for(const [u,v] of [[1.787,.198],[3.842,.198],[5.811,.198],[5.811,2.761],[5.811,5.22],[5.811,7.711],[3.835,7.711]]){
      const p=new V(s*u,.736,v);
      mooring(b,p.x,v);
      if(a)cord(b,a,p,.255);
      a=p;
    }
  }
  bench(b,-4.942,3.351,PI/2,3.171,teal);
  bench(b,4.961,3.059,-PI/2,2.511,teal);
  const bob=fishing(b,parent);willow(b,parent,groundAt);
  b.at();
  return bob;
}
function cupola(b){
  const base=[[-4.094,.719],[4.094,.719],[5.638,2.22],[5.638,5.38],
    [4.094,6.881],[-4.094,6.881],[-5.638,5.38],[-5.638,2.22]];
  const point=(j,r,h)=>[base[j][0]*r,h,(base[j][1]-3.8)*r+3.8];
  const lv=[[1.183,3.672],[1.046,3.836],[.731,4.82],[.539,5.626],[.171,6.023]];
  for(let j=0;j<8;j++){
    const next=(j+1)%8,[x,z]=base[j];
    block(b,x,.196,z,.686,.39,.679,limestone);
    b.cyl(x,1.969,z,.141,.19,3.456,teal,mat.wood,10);
    for(const h of [.424,.517,3.136,3.398])b.cyl(x,h,z,.235,.245,.066,gilt,mat.brass,10);
    b.cyl(x,3.495,z,.341,.15,.538,0x295b59,mat.wood,10);
    for(let i=0;i<lv.length-1;i++){
      const a=point(j,...lv[i]),d=point(j,...lv[i+1]),e=point(next,...lv[i+1]),q=point(next,...lv[i]);
      const tint=i===0?0x2a4c47:i===1?0x327771:0x22515a;
      b.face([a,d,e,q],tint,mat.roof);
      b.face([a,q,e,d],0x855232,mat.wood);
      b.beam(new V(...a),new V(...d),.089,0xc39859,mat.brass);
    }
    for(const [r,y,t,c] of [[1,3.451,.145,teal],[1,3.659,.189,oak],[1.184,3.643,.064,gilt],[.54,5.635,.076,gilt]]){
      b.beam(new V(...point(j,r,y)),new V(...point(next,r,y)),t,c,mat.wood,8);
    }
    const p=new V(...point(j,.814,3.665));
    b.beam(p,new V(.15*p.x,5.77,3.8+(p.z-3.8)*.159),.074,oak,mat.wood);
  }
  b.cyl(0,6.123,3.8,.44,1.217,.257,teal,mat.brass,8);
  b.cyl(0,6.536,3.8,.047,.309,.71,gilt,mat.brass,12);
  b.oval(0,6.941,3.8,.166,.219,.166,gilt,mat.brass);
  b.cyl(0,4.366,3.8,.027,.027,3.377,gilt,mat.brass);
  b.cyl(0,2.896,3.8,.46,.524,.74,mat.art?mat.art.lightAt(b,0,2.896,3.8,6.875,null,'standard'):0xffce73,mat.socket??mat.lit,8);
  for(const y of [2.51,3.299])b.cyl(0,y,3.8,.586,.571,.122,gilt,mat.brass,8);
  b.oval(0,2.379,3.8,.158,.173,.158,gilt,mat.brass,null,12);
}
function pavilion(b,p){
  const {x,y,z,w,d}=p;
  b.at(x,y,z);
  const plan=[[-5.843,0],[5.843,0],[w/2,1.61],[w/2,5.88],[5.843,7.224],[-5.843,7.224],[-w/2,5.88],[-w/2,1.61]];
  stone(b,plan,-5.31,-.105,ashlar);
  stone(b,plan,-.186,0,0xe8c99b,dressed(),.012);
  course(b,[...plan,plan[0]],-.149,.111,-.516,-.216,tints,dressed(),{length:1.137,joint:.007,bevel:.019});
  for(let k=0;k<4;k++){
    const start=7.218+k*.546,width=11.58-k*.586;
    tread(b,0,-.165*(k+1),start+.273,width,.546,-4.31,k);
  }
  tread(b,0,-.825,(9.402+d)*.5,9.214,d-9.402,-3.92,2);
  for(const s of [-1,1]){
    bench(b,s*4.812,3.8,-s*PI/2,2.329,teal);
    const line=plan.slice(s>0?1:5,s>0?5:9);
    const edge=s>0?line:[...line,plan[0]];
    balustrade(b,{height:.833})(edge.map(([u,v])=>new V(u*.981,0,v*.963+.129)));
    b.box(s*6.413,.317,3.83,.891,.635,3.993,teal,mat.wood);
    flowerBed(b,s*6.413,.678,1.892,5.721,.762,711+s,.367);
    if(s===1)for(const v of [.52,7.008])b.box(0,.002,v,7.56,.009,.107,teal,mat.inner);
    b.box(s*3.697,.007,3.764,.119,.013,6.47,teal,mat.inner);
  }
  for(let k=0;k<24;k++){
    const a=k*TAU/24,r=k%2?1.288:1.544;
    b.box(r*Math.sin(a),.008,3.8+r*Math.cos(a),.236,.016,.236,k%2?teal:0xb57440,mat.inner,[0,a+PI/4,0]);
  }
  b.cyl(0,0,3.8,1.073,1.071,.021,0xba8261,mat.inner,32);
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    b.oval(.479*Math.sin(a),.008,3.8+.479*Math.cos(a),.167,.014,.467,limestone,mat.inner,[0,a,0]);
  }
  cupola(b);
  b.at();
}
export function lakeside(b,parent,groundAt){
  const bob=fishingDeck(b,decks[0],parent,groundAt);pavilion(b,decks[1]);
  for(const {x,y,z} of deckLights)lamp(b,parent,x,y,z,1.39);
  return bob;
}
