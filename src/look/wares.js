import {T,PI,mat} from '../atelier.js';
import {turned} from './carving.js';
import {specimen} from './botany.js';

const honey=0xe1ad56,cream=0xffe7b5,leaf=0x345b38;
const glaze=[0x256364,0x825448,0x2a4c73,0x95664e,0xa84624,0x546644];
const jar=[ [.74,0],[.91,.033],[1,.113],[1,.586],[.963,.652],[.867,.701],
  [.71,.738],[.724,.81],[.863,.838],[.887,.907],[.752,.921] ];
const phial=[ [.638,0],[.865,.023],[.993,.096],[1,.596],[.946,.664],[.734,.72],
  [.381,.758],[.329,.801],[.326,.89],[.441,.893],[.453,.934],[.329,.954] ];
const decanter=[ [.732,0],[.863,.046],[1,.264],[1,.427],[.926,.546],[.58,.656],
  [.256,.714],[.221,.888],[.361,.898],[.372,.944],[.218,.96] ];
const lathe=points=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),14);
const forms=[jar,phial,decanter].map(lathe);

// A burnished heel, rolled lip and stoppers of two different widths.
// The curved paper label lies on the cylindrical part of the vessel.
export function conserve(b,x,y,z,h,i,bottle,colour){
  const k=bottle?(i%3?1:2):0,w=Math.min(.163,h*(bottle?.283:.406));
  b.part(forms[k],mat.porcelain,colour,x,y,z,w,h,w);
  const band=(v,r,t,tint,m)=>b.cyl(x,y+v*h,z,r*w,r*w,h*t,tint,m,14,null,true);
  if(k===2){
    band(.346,1.008,.093,honey,mat.brass);
    band(.21,.974,.018,cream,mat.plain);
    band(.423,1.008,.022,cream,mat.plain);
  }else{
    band(.356,1.009,.321,cream,mat.plain);
    band(.494,1.018,.015,0xae6033,mat.plain);
    band(.221,1.018,.017,0xae6033,mat.plain);
    b.cyl(x,y+.356*h,z+w*1.04,w*.324,w*.364,w*.094,0x862724,mat.plain,10,[PI/2,0,0]);
    b.box(x,y+.356*h,z+w*1.094,w*.229,w*.229,w*.028,honey,mat.brass,[0,0,PI/4]);
  }
  const lip=k?[0,.458,.375][k]:.924;
  band(k?.921:.867,lip,.047,honey,mat.brass);
  b.cyl(x,y+.956*h,z,w*(k?.351:.827),w*(k?.28:.931),h*.097,k?0x965631:honey,k?mat.wood:mat.brass,12);
  if(!k)b.cyl(x,y+h,z,.19*w,.379*w,h*.087,colour,mat.porcelain,10);
}

const foliage=new Map();
function sprout(kind){
  if(!foliage.has(kind))foliage.set(kind,specimen(kind));
  return foliage.get(kind);
}
const palettes=[
  [0xc1373b,0xf59885,0xf4d6a6,0xd05233,0xdfa52c],
  [0x7b529e,0x9787cd,0xeeb8c6,0xf5e5b3,0xbd5261],
  [0xf5b825,0xfc8d31,0xcf5929,0xffc737,0xffeda2],
  [0xf0e6c5,0x9eb2e5,0x79439f,0xfde6cd,0x5167b2]
];
// Use the very same stalks and folded petals as the window boxes. Keep
// them in the disposable furniture batch, out of the permanent plant pool.
export function arrangement(b,x,y,z,i){
  const paint=glaze[i%6];
  mat.art.footshade(b,x,y,z,.574,.529);
  turned(b,x,y,z,[[0,.124],[.019,.149],[.049,.152],[.117,.193],[.221,.212],[.281,.202],
    [.366,.133],[.424,.122],[.482,.16],[.503,.145],[.503,.114],[.389,.099]],paint,mat.porcelain,18);
  for(const [h,r,d] of [[.039,.156,.017],[.183,.21,.017],[.224,.215,.036],[.269,.209,.011],[.482,.162,.014]]){
    b.cyl(x,y+h,z,r,r,d,honey,mat.brass,18,null,true);
  }
  const tints=palettes[i%4];
  b.part(sprout('bush'),mat.leaf,leaf,x,y+.443,z,1.034,1.072,1.044,[0,i*3.52,0]);
  for(let k=0;k<5;k++){
    const a=k*2.39+i*1.771,tilt=.089+.138*k;
    const h=(1.579-.059*k)*(.973+.089*Math.sin(i*1.874+k));
    for(const kind of ['stem','posy']){
      const tint=kind==='stem'?(k%2?0x3c7137:0x779340):tints[k];
      b.part(sprout(kind),mat.leaf,tint,x,y+.392,z,1.177,h,1.16,[0,a,tilt]);
    }
  }
}

export function garland(b,i){
  for(let k=-4;k<=4;k++){
    const x=k*.26,y=2.485+.002*k*k;
    b.part(sprout('vine'),mat.leaf,k%2?leaf:0x798337,x,y,-.271,.883,.648+.053*(k%3),.727,[.09,.7*k,0]);
    if(k%2)continue;
    for(const kind of ['stem','posy']){
      const tint=kind==='stem'?leaf:palettes[i%4][2+k/2];
      b.part(sprout(kind),mat.leaf,tint,x,y-.074,-.285,.758,.714,.715,[.283,.35,3.106-.119*k]);
    }
  }
  b.box(0,2.475,-.351,2.37,.091,.148,0x754027,mat.wood);
}

export function amphora(b,x,y,z,clay,c){
  turned(b,x,y,z,[[0,.198],[.031,.212],[.059,.208],[.134,.291],[.244,.353],[.314,.38],
    [.451,.359],[.546,.295],[.621,.182],[.693,.136],[.758,.139],[.799,.182],
    [.82,.184],[.838,.162],[.824,.135],[.699,.102],[.601,.156],[.53,.22]],clay,mat.porcelain,24);
  for(const [h,r,tint] of [[.062,.229,c],[.249,.364,cream],[.322,.388,c],[.391,.379,cream],
    [.574,.268,c],[.736,.149,honey],[.81,.189,c]]){
    b.cyl(x,y+h,z,r,r,h===.322?.104:.021,tint,mat.porcelain,24,null,true);
  }
  for(let j=0;j<18;j++){
    const a=j*PI/9;
    b.box(x+Math.sin(a)*.388,y+.32,z+Math.cos(a)*.388,.061,.061,.011,cream,mat.porcelain,[0,a,.785]);
  }
  b.cyl(x,y+.531,z,.223,.23,.013,0x391d14,mat.plain,18);
}

export function mantel(b,c,ceiling){
  const dark=0x2f282a,iron=0x513c33;
  b.box(0,1.797,-.061,1.802,.422,.341,c,mat.inner);
  turned(b,0,1.627,-.11,[[0,.346],[.053,.363],[.107,.349],[.27,.236],[.373,.217]],dark,mat.brass,14);
  b.cyl(0,(1.964+ceiling)/2,-.11,.207,.217,ceiling-1.964,dark,mat.brass,14);
  for(const h of [2.011,ceiling-.171])b.cyl(0,h,-.11,.238,.243,.076,iron,mat.brass,14);
  for(const y of [2.316,ceiling-.275]){
    b.cyl(0,y,-.11,.223,.226,.056,honey,mat.brass,14,null,true);
    b.box(0,y,.114,.087,.087,.026,iron,mat.brass,[0,0,PI/4]);
    b.oval(0,y,.133,.023,.023,.018,honey,mat.brass);
  }
  for(const s of [-1,1]){
    turned(b,.726*s,1.631,.219,[[0,.117],[.021,.134],[.05,.092],[.226,.048],
      [.259,.083],[.311,.063],[.367,.118],[.381,.13],[.404,0]],honey,mat.brass,10);
    b.cyl(.726*s,2.116,.219,.063,.065,.192,cream,mat.plain,12);
    b.cyl(.726*s,2.224,.219,.009,.008,.031,dark,mat.plain,6);
  }
  for(const [z,r,t,col,m] of [[.246,.275,.214,iron,mat.wood],[.353,.247,.053,honey,mat.brass],[.39,.211,.026,cream,mat.plain]]){
    b.cyl(0,1.929,z,r,r,t,col,m,24,[PI/2,0,0]);
  }
  b.box(0,1.689,.246,.641,.114,.347,iron,mat.wood);
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    b.box(.168*Math.sin(a),1.929+.168*Math.cos(a),.41,.014,.04,.011,dark,mat.plain,[0,0,-a]);
  }
  for(const a of [-.968,.812])b.box(.057*Math.sin(a),1.929+.057*Math.cos(a),.422,.016,.148,.019,dark,mat.brass,[0,0,-a]);
}
