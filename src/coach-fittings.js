import {V,mat,PI} from './atelier.js';
import {trunk} from './station-house.js';

const walnut=0x56251b,pin=0xd29b47,cream=0xffdc9c,red=0x9b3428,ink=0x203e41;
function pigeonholes(b,x,z,n,m){
  const w=.301*n,h=.249*m,y=1.872,d=.28;
  b.box(x,y+h/2,z,.091,h+.081,w,ink,mat.wood);
  for(let j=0;j<=m;j++){
    const yy=y+j*.249;
    b.box(x-.126,yy,z,d,.037,w+.063,walnut,mat.wood);
    if(j<m)for(let k=0;k<n;k++){
      const zz=z+(k+.5-n/2)*.301;
      const a=(j*7+k*3)%5;
      if(a===0)continue;
      b.box(x-.137,yy+.037+.014*a,zz,.245,.031+.028*a,.231,cream,mat.plain,[.024*a,0,0]);
      if(a>2)b.box(x-.263,yy+.054,zz,.012,.105,.031,red,mat.plain);
    }
  }
  for(let k=0;k<=n;k++)b.box(x-.111,y+h/2,z+(k-n/2)*.301,.256,h,.037,walnut,mat.wood);
}
export function bulkhead(b,index,s,c){
  const x=s*3.163;
  if(index===4&&s<0){
    // Clear rear lookout with a curved brass handrail below the sightline.
    b.box(x,1.896,0,.19,.723,2.879,red,mat.wood);
    if(mat.glaze)b.face([[x,2.184,-1.391],[x,2.184,1.391],[x,3.754,1.391],[x,3.754,-1.391]],0xffffff,mat.glaze);
    for(const y of [2.223,3.429,3.749])b.box(x,y,0,.237,.076,2.923,walnut,mat.wood);
    for(const z of [-1.346,-.797,.797,1.346])b.box(x,2.937,z,.179,1.613,.072,walnut,mat.wood);
    b.cyl(x+.253,2.363,0,.032,.032,2.467,pin,mat.brass,10,[PI/2,0,0]);
    for(const z of [-1.231,1.231])b.beam(new V(x,2.197,z),new V(x+.253,2.366,z),.031,pin,mat.brass,9);
    return;
  }
  if(index===1&&s>0){
    b.box(x,2.661,0,.193,2.297,2.871,red,mat.wood);
    pigeonholes(b,3.027,0,8,6);
    b.box(2.864,1.812,0,.509,.089,2.533,walnut,mat.wood);
    for(const z of [-1,0,1])b.box(2.873,1.693,z,.379,.231,.114,ink,mat.wood);
    return;
  }
  for(const k of [-1,1]){
    b.box(x,2.661,k*1.013,.193,2.297,.866,red,mat.wood);
    b.box(s*3.046,2.617,k*.998,.061,1.856,.681,walnut,mat.wood);
    b.box(s*3.013,2.728,k*.998,.041,1.442,.539,c,mat.wood);
    b.box(s*3.034,2.635,k*.603,.154,2.152,.117,pin,mat.brass);
    b.box(s*2.987,2.694,k*.997,.041,.227,.227,pin,mat.brass,[PI/4,0,0]);
    b.cyl(s*2.95,2.267,k*.684,.026,.026,.563,pin,mat.brass,9);
  }
  b.box(x,3.726,0,.226,.181,1.311,walnut,mat.wood);
  b.box(s*3.046,3.625,0,.139,.083,1.343,pin,mat.brass);
  b.box(s*3.127,1.583,0,.246,.047,1.235,pin,mat.brass);
}
export function mail(b,s,side,c){
  // Leave a gap at the first positive-side window for a standing visitor.
  if(side<0){
    trunk(b,s*1.312,1.584,side*.911,.913,.454,.679,0xbd7a45);
    trunk(b,s*1.292,2.068,side*.894,.757,.382,.582,ink);
  }
  const x=s*2.286,z=side*.901;
  trunk(b,x,1.584,z,.921,.482,.671,c);
  for(let k=0;k<(s===side?1:3);k++){
    const y=2.201+.189*k;
    b.box(x,y,z,.605,.179,.471,k%2?0xbf8151:0xecbe7e,mat.plain,null,.017);
    b.box(x,y,z,.036,.185,.48,cream,mat.plain);
    b.box(x,y,z,.612,.187,.027,cream,mat.plain);
    b.oval(x+.128,y+.091,z+.056,.043,.008,.041,red,mat.plain);
  }
}
export function lookout(b,s,side,c){
  for(const u of [1.312,2.443]){
    const x=s*u,z=side*.855;
    b.cyl(x,1.754,z,.083,.129,.332,pin,mat.brass,12);
    b.cyl(x,1.611,z,.195,.217,.048,ink,mat.wood,16);
    b.cyl(x,1.951,z,.274,.258,.089,walnut,mat.wood,20);
    b.oval(x,2.012,z,.278,.104,.264,c,mat.plain,null,16);
  }
  b.box(s*1.903,2.238,side*1.207,2.368,.074,.37,0xb67c42,mat.wood,null,.02);
  if(s===side){
    b.box(s*1.895,2.287,side*1.196,.351,.026,.238,cream,mat.plain,[0,.143*s,0]);
    b.box(s*1.865,2.312,side*1.213,.383,.021,.268,ink,mat.wood,[0,.143*s,0]);
    b.cyl(s*1.891,2.332,side*1.194,.057,.057,.012,pin,mat.brass,16);
  }else for(const k of [-1,1]){
    b.cyl(s*1.889+.072*k,2.346,side*1.168,.067,.051,.275,ink,mat.wood,12,[PI/2,0,0]);
    b.cyl(s*1.889+.072*k,2.343,side*1.054,.055,.055,.036,pin,mat.brass,12,[PI/2,0,0]);
  }
}
export function tea(b,s,side){
  const x=s*1.917,z=side*.963;
  const china=mat.porcelain??mat.plain;
  b.cyl(x,1.882,z,.046,.127,.646,pin,mat.brass,10);
  b.cyl(x,2.207,z,.365,.329,.071,walnut,mat.wood,20);
  b.cyl(x,2.248,z,.349,.349,.019,cream,mat.plain,20);
  if(side===s){
    b.oval(x,2.366,z,.151,.107,.122,0x588380,china,null,14);
    b.cyl(x,2.457,z,.073,.091,.06,pin,mat.brass,12);
    b.cyl(x-.139,2.393,z,.028,.052,.162,0x588380,china,10,[0,0,.817]);
    b.oval(x+.137,2.384,z,.077,.058,.022,pin,mat.brass);
  }else{
    b.cyl(x,2.369,z,.044,.079,.226,0x426159,china,14);
    for(let j=-1;j<=1;j++){
      const a=new V(x+j*.083,2.614+.073*(j===0),z+.033*j);
      b.beam(new V(x,2.461,z),a,.009,0x426159,mat.wood,6);
      b.oval(a.x,a.y,a.z,.063,.054,.059,j===0?cream:0xbd3939,mat.plain);
    }
  }
  for(const k of [-1,1]){
    b.cyl(x+k*.139,2.272,z-side*.171,.083,.072,.022,cream,china,12);
    b.cyl(x+k*.139,2.325,z-side*.171,.064,.041,.092,cream,china,12);
    b.cyl(x+k*.139,2.372,z-side*.171,.056,.056,.004,0x753b23,mat.plain,12);
  }
}
